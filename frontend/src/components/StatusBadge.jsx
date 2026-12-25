export default function StatusBadge({ status, size = 'sm' }) {
  const isPublished = status === 'published';
  const base =
    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[10px] font-grotesk font-semibold uppercase tracking-wider border';
  const published = 'bg-[#E7F7C4] text-[#3B5B0E] border-[#C9E68B]';
  const draft = 'bg-[#F3F3EC] text-[#5B5B56] border-[#D8D8D1]';

  return (
    <span className={`${base} ${isPublished ? published : draft}`} title={status}>
      {isPublished ? 'Published' : 'Draft'}
    </span>
  );
}
