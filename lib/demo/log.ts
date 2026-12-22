import type {
  ActivityCategory,
  ActivityEvent,
  ActivityResult,
  ActorType,
  AdminRole,
  AppNotification,
  AuditRecord,
  NotificationType,
  Profile,
} from "../types";
import { getDb } from "./store";

let counters: { event: number; notification: number } | null = null;

function nextEventId() {
  const db = getDb();
  if (!counters) {
    const maxEvt = db.activity.reduce((m, e) => Math.max(m, Number(e.id.replace(/\D/g, "")) || 0), 200000);
    const maxNtf = db.notifications.reduce((m, n) => Math.max(m, Number(n.id.replace(/\D/g, "")) || 0), 9000);
    counters = { event: maxEvt, notification: maxNtf };
  }
  counters.event += 1;
  return { eventId: `EVT-${counters.event}`, notifId: `ntf_${String(++counters.notification).padStart(4, "0")}` };
}

export function resetLogCounters() {
  counters = null;
}

export interface ActivityInput {
  userId: string | null;
  actorName: string;
  actorType: ActorType;
  category: ActivityCategory;
  action: string;
  description: string;
  relatedRef?: string | null;
  result?: ActivityResult;
  ip?: string;
  device?: string;
  browser?: string;
}

export function logActivity(input: ActivityInput): ActivityEvent {
  const db = getDb();
  const { eventId } = nextEventId();
  const event: ActivityEvent = {
    id: eventId,
    userId: input.userId,
    actorName: input.actorName,
    actorType: input.actorType,
    category: input.category,
    action: input.action,
    description: input.description,
    ip: input.ip ?? "102.89.34.112",
    device: input.device ?? "This device",
    browser: input.browser ?? "Chrome 131",
    sessionId: `sess_${Math.random().toString(36).slice(2, 12)}`,
    relatedRef: input.relatedRef ?? null,
    result: input.result ?? "success",
    createdAt: new Date().toISOString(),
  };
  db.activity.unshift(event);
  if (db.activity.length > 2500) db.activity.length = 2500;
  return event;
}

export interface NotificationInput {
  userId: string;
  audience: "customer" | "admin";
  title: string;
  body: string;
  type: NotificationType;
  href?: string;
}

export function pushNotification(input: NotificationInput): AppNotification {
  const db = getDb();
  const { notifId } = nextEventId();
  const n: AppNotification = {
    id: notifId,
    userId: input.userId,
    audience: input.audience,
    title: input.title,
    body: input.body,
    type: input.type,
    read: false,
    createdAt: new Date().toISOString(),
    href: input.href,
  };
  db.notifications.unshift(n);
  return n;
}

function hashChain(prev: string, input: string) {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const combined = prev + input;
  let h = 2166136261;
  for (let i = 0; i < combined.length; i++) {
    h ^= combined.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0")).slice(0, 16);
}

export interface AuditInput {
  admin: Profile;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  summary: string;
  before?: string | null;
  after?: string | null;
}

export function logAudit(input: AuditInput): AuditRecord {
  const db = getDb();
  const seq = db.audit.reduce((m, a) => Math.max(m, a.seq), 0) + 1;
  const prevHash = db.audit.length ? db.audit[db.audit.length - 1].hash : "genesis";
  const createdAt = new Date().toISOString();
  const hash = hashChain(prevHash, `${seq}|${input.action}|${input.targetId}|${createdAt}`);
  const record: AuditRecord = {
    id: `AUD-${String(7000 + seq + (db.audit[0]?.id.startsWith("AUD-007") ? 0 : 0)).padStart(6, "0")}`,
    seq,
    adminId: input.admin.id,
    adminName: input.admin.fullName,
    adminRole: input.admin.role as AdminRole,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    targetLabel: input.targetLabel,
    summary: input.summary,
    before: input.before ?? null,
    after: input.after ?? null,
    ip: "102.89.34.112",
    createdAt,
    hash,
  };
  db.audit.push(record);
  return record;
}

/** Log a staff/customer activity row for the acting admin as well as an audit row. */
export function logAdminAction(admin: Profile, input: Omit<AuditInput, "admin">) {
  logAudit({ ...input, admin });
  logActivity({
    userId: admin.id,
    actorName: admin.fullName,
    actorType: "admin",
    category: "admin",
    action: input.action,
    description: input.summary,
    relatedRef: input.targetLabel,
  });
}
