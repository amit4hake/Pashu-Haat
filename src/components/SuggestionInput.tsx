import { useRef, useState } from 'react';

export interface SuggestionOption {
  value: string;
  label?: string;
}

interface SuggestionInputProps {
  id: string;
  value: string;
  onChange: (val: string) => void;
  suggestions: (string | SuggestionOption)[];
  placeholder?: string;
  type?: 'text' | 'number' | 'tel';
  inputMode?: 'text' | 'numeric' | 'tel';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  className?: string;
  isTextarea?: boolean;
  rows?: number;
}

export function SuggestionInput({
  id,
  value,
  onChange,
  suggestions,
  placeholder,
  type = 'text',
  inputMode,
  required,
  minLength,
  maxLength,
  min,
  max,
  className = '',
  isTextarea = false,
  rows = 3,
}: SuggestionInputProps) {
  const [open, setOpen] = useState(false);
  const blurTimer = useRef<number | null>(null);

  const normalized: SuggestionOption[] = suggestions.map((s) =>
    typeof s === 'string' ? { value: s, label: s } : s,
  );

  const query = value.trim().toLowerCase();
  const filtered =
    query.length === 0
      ? normalized
      : normalized.filter(
          (item) =>
            item.value.toLowerCase().includes(query) ||
            (item.label && item.label.toLowerCase().includes(query)),
        );

  const listToShow = filtered.length > 0 ? filtered : normalized;

  const handleFocus = () => {
    if (blurTimer.current) {
      window.clearTimeout(blurTimer.current);
      blurTimer.current = null;
    }
    setOpen(true);
  };

  const handleBlur = () => {
    blurTimer.current = window.setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  return (
    <div className="relative">
      {isTextarea ? (
        <textarea
          id={id}
          rows={rows}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleFocus}
          onClick={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={className}
        />
      ) : (
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleFocus}
          onClick={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          autoComplete="off"
          className={className}
        />
      )}

      {open && listToShow.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1 z-30 max-h-48 overflow-y-auto bg-white border border-stone-200 rounded-lg shadow-lg py-1"
        >
          {listToShow.slice(0, 8).map((item) => (
            <button
              key={`${item.value}_${item.label}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(item.value);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs text-stone-800 hover:bg-[#FDF2FA] hover:text-[#9F2089] transition-colors cursor-pointer flex items-center justify-between gap-2"
            >
              <span className="truncate font-medium">{item.label || item.value}</span>
              {item.label && item.label !== item.value && (
                <span className="font-mono text-[11px] text-stone-400 shrink-0">{item.value}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
