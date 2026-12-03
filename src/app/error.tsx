"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
      <div className="text-6xl">🦜</div>
      <h1 className="mt-3 text-2xl font-extrabold">حدث خطأ غير متوقع</h1>
      <p className="mt-1 text-muted">لا تقلق — بياناتك محفوظة. أعد المحاولة.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="btn3d mt-5 rounded-2xl border-brand-dark bg-brand px-6 py-3 text-white"
      >
        إعادة المحاولة
      </button>
    </div>
  );
}
