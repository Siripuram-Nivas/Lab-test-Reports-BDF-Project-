export default function StatCard({ label, value, sublabel, icon: Icon }) {
  return (
    <div className="card flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-grotesk font-semibold text-[#777770] uppercase tracking-wider">{label}</p>
        {Icon && <Icon className="w-5 h-5 text-[#777770]" />}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-3xl font-grotesk font-bold text-black font-mono text-numeric">{value}</span>
        {sublabel && <span className="text-xs text-[#777770] font-sans">{sublabel}</span>}
      </div>
    </div>
  );
}
