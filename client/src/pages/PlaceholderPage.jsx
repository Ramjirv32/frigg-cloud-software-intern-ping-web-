export default function PlaceholderPage({ title, phase }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-800 bg-surface/50 p-10 text-center">
      <h1 className="text-xl font-semibold text-slate-200">{title}</h1>
      <p className="mt-2 text-sm text-slate-400">Scheduled for {phase}.</p>
    </div>
  );
}
