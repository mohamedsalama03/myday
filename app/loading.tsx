import { LoadingRule, ReloadPage } from "./brand";

// App Router's Suspense fallback. The persistent layout owns the full-screen
// logo, so streaming the page never restarts its animation. If the request
// outlasts the entrance, keep a small status and a way to reload.
export default function Loading() {
  return (
    <main className="route-message">
      <LoadingRule />
      <p role="status">جارٍ تحميل تفاصيل حفل زفافكِ…</p>
      <ReloadPage />
    </main>
  );
}
