"use client";

import { usePageReady } from "./entrance";

export default function ErrorPage({ reset }: { reset: () => void }) {
  usePageReady();
  return (
    <main className="route-message">
      <p role="alert">تعذّر تحميل تفاصيل حفل زفافكِ.</p>
      <button className="primary" type="button" onClick={reset}>إعادة المحاولة</button>
    </main>
  );
}
