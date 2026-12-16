import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cairo";
import "@fontsource/noto-naskh-arabic/arabic-600.css";
import "./globals.css";
import "./entrance.css";
import Entrance from "./entrance";

// WebKit can reuse a failed preload on a normal refresh. Only on manual
// recovery, refresh the same-origin entry in the cache before navigating.
// This must run independently of the JavaScript bundle it recovers.
const recoverStartup = `
  document.querySelector(".startup-recovery form")?.addEventListener("submit", async event => {
    const entry = document.querySelector('link[rel="preload"][as="script"][href^="/_next/static/"]');
    if (!entry) return;
    event.preventDefault();
    event.currentTarget.querySelector("button").disabled = true;
    try {
      const response = await fetch(entry.href, {
        cache: "reload", mode: "same-origin", signal: AbortSignal.timeout(3000)
      });
      await response.arrayBuffer();
    } catch {
      // A full navigation can still recover a stale deployment.
    }
    location.reload();
  });
`;

export const metadata: Metadata = {
  title: "تفاصيل حفل زفافكِ | ماي داي",
  icons: { icon: { url: "/my-day-logo.jpeg", type: "image/jpeg" } },
  description: "أخبرينا بتفاصيل حفل زفافكِ وراجعي اختياراتكِ مع قاعة ماي داي.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Entrance>{children}</Entrance>
        <script dangerouslySetInnerHTML={{ __html: recoverStartup }} />
      </body>
    </html>
  );
}
