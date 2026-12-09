export default function Spinner({ size = 'md', label = '' }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-2',
    lg: 'h-10 w-10 border-3',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div
        className={`animate-spin rounded-full border-blue-600 border-t-transparent ${
          sizes[size] || sizes.md
        }`}
      />
      {label && <p className="text-sm text-slate-500">{label}</p>}
    </div>
  );
}

