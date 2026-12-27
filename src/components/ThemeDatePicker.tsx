import { useEffect, useMemo, useRef, useState } from 'react';

interface ThemeDatePickerProps {
  name: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  defaultYearOffset?: number;
  allowClear?: boolean;
  align?: 'left' | 'right';
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIsoDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

function toIsoDate(date: Date): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return '';
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export default function ThemeDatePicker({
  name,
  value,
  onChange,
  placeholder = 'Select date',
  required = false,
  disabled = false,
  defaultYearOffset = 0,
  allowClear = false,
  align = 'left',
}: ThemeDatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const todayIso = toIsoDate(today);

  const [isOpen, setIsOpen] = useState(false);
  const initialDate = parseIsoDate(value);
  const [viewYear, setViewYear] = useState<number>(
    initialDate ? initialDate.getFullYear() : today.getFullYear() + defaultYearOffset
  );
  const [viewMonth, setViewMonth] = useState<number>(
    initialDate ? initialDate.getMonth() : today.getMonth()
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [isOpen]);

  const openCalendar = () => {
    if (disabled) return;
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const parsed = parseIsoDate(value);
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    } else {
      setViewYear(today.getFullYear() + defaultYearOffset);
      setViewMonth(today.getMonth());
    }
    setIsOpen(true);
  };

  const currentYear = today.getFullYear();
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear; y >= currentYear - 100; y -= 1) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string; disabled: boolean } | null> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const cellDate = new Date(viewYear, viewMonth, d);
      const iso = toIsoDate(cellDate);
      cells.push({
        day: d,
        iso,
        disabled: cellDate.getTime() > today.getTime(),
      });
    }
    return cells;
  }, [viewYear, viewMonth, today]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear <= currentYear - 100) return;
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    const nextIsFuture =
      viewYear > currentYear || (viewYear === currentYear && viewMonth >= today.getMonth());
    if (nextIsFuture) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const canGoNext =
    viewYear < currentYear || (viewYear === currentYear && viewMonth < today.getMonth());

  return (
    <div ref={containerRef} className="tdp">
      <button
        type="button"
        className={`tdp-trigger${value ? ' has-value' : ''}${isOpen ? ' is-open' : ''}`}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={openCalendar}
      >
        <span>{value ? formatDisplayDate(value) : placeholder}</span>
        <svg
          className="tdp-icon"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="2.5"
            y="4"
            width="15"
            height="13.5"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M2.5 8.2h15" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M6.5 2.4v3M13.5 2.4v3"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Hidden input keeps form naming/serialization consistent */}
      <input type="hidden" name={name} value={value} required={required} />

      {isOpen && (
        <div
          className={`tdp-popover${align === 'right' ? ' align-right' : ''}`}
          role="dialog"
          aria-label={`Choose ${name}`}
        >
          <div className="tdp-head">
            <button
              type="button"
              className="tdp-nav"
              aria-label="Previous month"
              onClick={goPrevMonth}
            >
              ‹
            </button>

            <div className="tdp-selects">
              <select
                aria-label="Month"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
              >
                {MONTHS.map((label, idx) => (
                  <option key={label} value={idx}>
                    {SHORT_MONTHS[idx]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Year"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="tdp-nav"
              aria-label="Next month"
              disabled={!canGoNext}
              onClick={goNextMonth}
            >
              ›
            </button>
          </div>

          <div className="tdp-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="tdp-grid">
            {calendarCells.map((cell, index) => {
              if (!cell) {
                return <span key={`empty-${index}`} className="tdp-empty" />;
              }
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.disabled}
                  className={`tdp-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onChange(cell.iso);
                    setIsOpen(false);
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="tdp-foot">
            {allowClear ? (
              <button
                type="button"
                className="tdp-foot-btn"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
              >
                Clear
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              className="tdp-foot-btn tdp-foot-today"
              onClick={() => {
                onChange(todayIso);
                setIsOpen(false);
              }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
