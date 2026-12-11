/**
 * Standard English-only labeled form field wrapper for Admin forms.
 */
export default function AdminField({
  label,
  helper,
  required = false,
  className = '',
  children,
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
        {label}
        {required && <span className="ml-0.5 text-[#FF6B00]">*</span>}
      </label>
      {children}
      {helper && (
        <p className="mt-1 text-[11px] leading-snug text-slate-500">{helper}</p>
      )}
    </div>
  );
}
