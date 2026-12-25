export default function LoadingSpinner({ message = 'Loading…', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-10 ${className}`} role="status" aria-label={message}>
      <div className="loader-square" aria-hidden="true" />
      <p className="text-sm font-grotesk text-[#777770] uppercase tracking-wider">{message}</p>
    </div>
  );
}
