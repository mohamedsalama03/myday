import Image from "next/image";

export function HallLogo({ loading = false }: { loading?: boolean }) {
  return (
    <Image
      src="/my-day-logo.jpeg"
      alt={loading ? "" : "قاعة ماي داي للمناسبات"}
      width={557}
      height={632}
      className={loading ? "brand-mark" : "hall-logo mx-auto h-auto"}
      unoptimized
      preload
    />
  );
}

export function LoadingRule() {
  return <span className="brand-rule" aria-hidden="true"><span /></span>;
}

// This action must work even if the Next.js bundles failed to download.
export function ReloadPage() {
  return (
    <form action="/" method="get">
      <button className="reload-page" type="submit">إعادة تحميل الصفحة</button>
    </form>
  );
}

export function BrandedLoader() {
  return (
    <div className="brand-loader" role="status" aria-live="polite" aria-atomic="true">
      <div className="brand-lockup">
        <HallLogo loading />
        <div className="brand-caption">
          <LoadingRule />
          <span className="brand-message">لحظات ونبدأ</span>
        </div>
      </div>
    </div>
  );
}
