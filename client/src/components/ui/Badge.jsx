const VARIANT_CLASSES = {
  neutral: 'bg-slate-100 text-slate-700',
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
};

const STATUS_VARIANT = {
  draft: 'neutral',
  published: 'success',
  unpublished: 'warning',
  closed: 'info',
  cancelled: 'danger',
  confirmed: 'success',
};

export default function Badge({ children, variant, status, className = '' }) {
  const resolved = variant || STATUS_VARIANT[status] || 'neutral';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        VARIANT_CLASSES[resolved] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {children || status}
    </span>
  );
}

