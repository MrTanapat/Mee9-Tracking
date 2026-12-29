export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Mee9 <span className="text-lg font-medium text-slate-500">(มีไหน)</span>
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Single-input parcel tracking for Thai couriers — project scaffold is ready.
        </p>
      </div>
    </main>
  );
}
