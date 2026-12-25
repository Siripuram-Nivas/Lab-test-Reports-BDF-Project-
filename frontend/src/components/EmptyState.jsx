export default function EmptyState({ title, description, action, actionLabel, icon: Icon }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && <Icon className="w-12 h-12 text-[#777770] mb-4" aria-hidden="true" />}
      <h3 className="text-lg font-grotesk font-bold text-black mb-2">{title}</h3>
      {description && <p className="text-[#777770] text-sm max-w-xs mb-6">{description}</p>}
      {action && actionLabel && (
        <button className="btn-primary" onClick={action}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
