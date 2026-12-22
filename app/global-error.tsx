"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("MineCore root error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#091B2E",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: 480, textAlign: "center" }}>
          <p
            style={{
              margin: 0,
              fontSize: 11,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              fontWeight: 700,
              color: "#D9B66F",
            }}
          >
            MineCore
          </p>
          <h1 style={{ margin: "12px 0 0", fontSize: 28, lineHeight: 1.2, fontWeight: 800 }}>
            The application could not start
          </h1>
          <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.6, color: "rgba(255,255,255,0.68)" }}>
            A critical error interrupted the root layout. Reload the page or try again in a moment.
          </p>
          {error.digest && (
            <p style={{ margin: "12px 0 0", fontFamily: "monospace", fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
              Reference: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              minHeight: 44,
              padding: "0 22px",
              borderRadius: 12,
              border: 0,
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 700,
              color: "#102A46",
              background: "linear-gradient(180deg, #E4C583 0%, #B58A4A 100%)",
            }}
          >
            Reload MineCore
          </button>
        </main>
      </body>
    </html>
  );
}
