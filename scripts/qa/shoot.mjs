#!/usr/bin/env node
/**
 * Scroll-state screenshot harness (no Playwright needed).
 * Drives local Chrome over the DevTools Protocol using Node's built-in WebSocket.
 *
 * Usage:
 *   node scripts/qa/shoot.mjs --url http://localhost:3099/ --out /tmp/shots/home \
 *     --w 1440 --h 900 --stops 0,0.25,0.5,0.75,1 --wait 2500
 *   node scripts/qa/shoot.mjs --url http://localhost:3099/ --out /tmp/shots/home-m --w 390 --h 844 --stops 0,0.5,1
 *
 * Each stop is a fraction of the scrollable height; prints the pixel offset,
 * document height and any console errors collected during the run.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import path from "node:path";
import os from "node:os";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : "1"]);
    return acc;
  }, []),
);

const url = args.url ?? "http://localhost:3099/";
const out = args.out ?? path.join(os.tmpdir(), "shots", "shoot");
const width = Number(args.w ?? 1440);
const height = Number(args.h ?? 900);
const pxStops = args.px ? args.px.split(",").map(Number) : null;
const stops = (args.stops ?? "0,0.5,1").split(",").map(Number);
const settle = Number(args.wait ?? 2500);
const port = 9300 + Math.floor(Math.random() * 300);
const chrome = args.chrome ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const profile = path.join(os.tmpdir(), `mc-cdp-${Date.now()}`);

mkdirSync(out, { recursive: true });

const child = spawn(
  chrome,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--disable-gpu",
    "--enable-unsafe-swiftshader",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--window-size=${width},${height}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function target() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome DevTools endpoint did not come up");
}

const wsUrl = await target();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => {
  ws.addEventListener("open", res);
  ws.addEventListener("error", rej);
});

let seq = 0;
const pending = new Map();
const logs = [];
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(msg.error.message));
    else res(msg.result);
    return;
  }
  if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
    logs.push(`[${msg.params.type}] ` + msg.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  }
  if (msg.method === "Runtime.exceptionThrown") {
    logs.push("[exception] " + (msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text));
  }
  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    logs.push("[log] " + msg.params.entry.text);
  }
});

function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}

async function evaluate(expression) {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  return r.result?.value;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
await send("Page.navigate", { url });

// Wait for the load event, then for the settle delay (canvas boot, fonts, idle callbacks).
for (let i = 0; i < 80; i++) {
  const ready = await evaluate("document.readyState").catch(() => null);
  if (ready === "complete") break;
  await sleep(250);
}
await sleep(settle);

const meta = await evaluate(
  "JSON.stringify({ h: document.documentElement.scrollHeight, vh: window.innerHeight, vw: window.innerWidth, sw: document.documentElement.scrollWidth, title: document.title, lenis: document.documentElement.className })",
);
console.log("META", meta);

for (const [i, stop] of stops.entries()) {
  const y = pxStops ? pxStops[i] : Math.round(stop * (JSON.parse(meta).h - height));
  await evaluate(`window.scrollTo(0, ${y}); true`);
  await sleep(1100);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  const file = path.join(out, pxStops ? `y${String(y).padStart(5, "0")}.png` : `s${String(Math.round(stop * 100)).padStart(3, "0")}.png`);
  writeFileSync(file, Buffer.from(shot.data, "base64"));
  console.log("SHOT", stop, y, file);
}

if (logs.length) console.log("CONSOLE\n" + logs.slice(0, 30).join("\n"));

ws.close();
child.kill();
await sleep(300);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {}
process.exit(0);
