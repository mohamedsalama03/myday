import type { Details } from "./details";

// A successful HTTP response alone does not establish receipt by the hall.
export async function submitDetails(path: string, details: Details & { signature: string }): Promise<boolean> {
  if (!details.signature?.startsWith("data:image/png;base64,iVBORw0KGgo")) {
    throw new Error("التوقيع مطلوب.");
  }
  if (!path.startsWith("/") || new URL(path, window.location.origin).origin !== window.location.origin) {
    throw new Error("مسار الإرسال غير صالح.");
  }

  const response = await fetch(path, {
    method: "POST",
    mode: "same-origin",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) return false;
  const body: unknown = await response.json();
  return typeof body === "object" && body !== null && "received" in body && body.received === true;
}
