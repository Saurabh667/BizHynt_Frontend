
import { Check, ChevronDown } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

export default function SelectField({
  value = '',
  onChange,
  options = [],
  placeholder = 'Select option',
  label,
  error,
  required = false,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState(null);

  const ref = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const listId = useId();

  const selectedIndex = options.findIndex(
    (o) => String(o.value) === String(value)
  );

  const selected = options[selectedIndex];

  // Calculate dropdown position relative to viewport
  const updatePosition = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    const maxHeight = Math.min(
      256,
      Math.max(120, Math.max(spaceBelow, spaceAbove) - 16)
    );

    const showAbove =
      spaceBelow < Math.min(256, options.length * 42 + 12) &&
      spaceAbove > spaceBelow;

    setPosition({
      top: showAbove ? rect.top - maxHeight - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  };

  // Position dropdown whenever it opens
  useLayoutEffect(() => {
    if (!open) return;

    updatePosition();

    const handleResize = () => updatePosition();

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, true);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize, true);
    };
  }, [open, options.length]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!open) return;

    const close = (e) => {
      if (
        !buttonRef.current?.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);

    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setActive(selectedIndex >= 0 ? selectedIndex : 0);
    }
  }, [open, selectedIndex]);

  const choose = (i) => {
    const option = options[i];

    if (!option) return;

    onChange?.(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const key = (e) => {
    if (disabled) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }

    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      open ? choose(active) : setOpen(true);
      return;
    }

    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();

      if (!open) {
        setOpen(true);
        return;
      }

      setActive((i) =>
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? Math.max(0, options.length - 1)
            : e.key === 'ArrowDown'
              ? Math.min(options.length - 1, i + 1)
              : Math.max(0, i - 1)
      );
    }
  };

  return (
    <div className={className} ref={ref}>
      {label && (
        <label
          className={`mb-1.5 block text-sm font-medium ${
            error
              ? 'text-red-600 dark:text-red-400'
              : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </label>
      )}

      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-controls={open ? listId : undefined}
          aria-expanded={open}
          aria-invalid={!!error}
          onKeyDown={key}
          onClick={() => !disabled && setOpen((v) => !v)}
          className={`field flex w-full items-center justify-between gap-3 text-left ${
            error ? '!border-red-500 !ring-2 !ring-red-500/10' : ''
          } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          <span
            className={`truncate ${
              selected
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-400'
            }`}
          >
            {selected?.label || placeholder}
          </span>

          <ChevronDown
            size={16}
            className={`shrink-0 text-slate-400 transition ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {/* Dropdown rendered outside parent using Portal */}
      {open &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-activedescendant={
              active >= 0 ? `${listId}-${active}` : undefined
            }
            style={{
              position: 'fixed',
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
              zIndex: 999999,
            }}
            className="overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            {options.length ? (
              options.map((o, i) => (
                <button
                  id={`${listId}-${i}`}
                  type="button"
                  role="option"
                  aria-selected={String(o.value) === String(value)}
                  key={String(o.value)}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                    i === active
                      ? 'bg-slate-50 dark:bg-slate-800'
                      : ''
                  } ${
                    String(o.value) === String(value)
                      ? 'font-medium text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="truncate">{o.label}</span>

                  {String(o.value) === String(value) && (
                    <Check size={15} />
                  )}
                </button>
              ))
            ) : (
              <div className="px-3 py-6 text-center text-sm text-slate-500">
                No options available
              </div>
            )}
          </div>,
          document.body
        )}

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}