import { X } from 'lucide-react';

export default function ConfirmDialog({ isOpen, title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel', onConfirm, onCancel }) {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        className="card w-full max-w-md mx-4 p-6 z-50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <h3 id="confirm-dialog-title" className="font-grotesk font-bold text-lg text-black mb-2">
          {title}
        </h3>
        <p className="text-[#777770] text-sm mb-6">{description}</p>
        <div className="flex flex-row-reverse gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 text-sm font-grotesk font-semibold text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] transition-colors rounded-none"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-danger"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}
