interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-slate-300">{label}</label>}
      <input
        className={`bg-slate-800 border ${
          error ? 'border-red-500' : 'border-slate-600'
        } rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-[#FF6B35] transition-colors ${
          className ?? ''
        }`}
        {...props}
      />
      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  );
}
