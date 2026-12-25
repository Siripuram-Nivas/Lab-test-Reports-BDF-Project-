export default function SearchBar({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <input
        type="search"
        placeholder={placeholder}
        value={value || ''}
        onChange={onChange}
        className="field-input pl-10 w-full"
        aria-label="Search"
      />
    </div>
  );
}
