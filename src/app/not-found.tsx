import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
      <div className="text-6xl">🦜</div>
      <h1 className="mt-3 text-2xl font-extrabold">الصفحة غير موجودة</h1>
      <p className="mt-1 text-muted">الرابط الذي تبحث عنه غير صحيح أو تم نقله.</p>
      <Link
        href="/"
        className="btn3d mt-5 rounded-2xl border-brand-dark bg-brand px-6 py-3 text-white"
      >
        العودة إلى الرئيسية
      </Link>
    </div>
  );
}
