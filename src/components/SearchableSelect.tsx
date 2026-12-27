import { useEffect, useMemo, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  name: string;
  value: string;
  options: SelectOption[];
  placeholder: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  emptyMessage?: string;
  align?: 'left' | 'right';
  onChange: (option: SelectOption | null) => void;
}

const MAX_VISIBLE = 80;

export default function SearchableSelect({
  name,
  value,
  options,
  placeholder,
  searchPlaceholder = 'Search exact name…',
  disabled = false,
  emptyMessage = 'No matching results',
  align = 'left',
  onChange,
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, MAX_VISIBLE);

    const exact: SelectOption[] = [];
    const startsWith: SelectOption[] = [];
    const includes: SelectOption[] = [];

    for (const opt of options) {
      const lower = opt.label.toLowerCase();
      if (lower === q) {
        exact.push(opt);
      } else if (lower.startsWith(q)) {
        startsWith.push(opt);
      } else if (lower.includes(q)) {
        includes.push(opt);
      }
      if (exact.length + startsWith.length >= MAX_VISIBLE) break;
    }

    return [...exact, ...startsWith, ...includes].slice(0, MAX_VISIBLE);
  }, [options, query]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);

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

  const handleToggle = () => {
    if (disabled) return;
    if (isOpen) {
      setIsOpen(false);
    } else {
      setQuery('');
      setIsOpen(true);
    }
  };

  const handleSelect = (option: SelectOption) => {
    onChange(option);
    setQuery('');
    setIsOpen(false);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightIndex((prev) => Math.min(prev + 1, Math.max(0, filteredOptions.length - 1)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightIndex((prev) => Math.max(prev - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = filteredOptions[highlightIndex];
      if (chosen) {
        handleSelect(chosen);
      }
    }
  };

  return (
    <div ref={containerRef} className="ss">
      <button
        type="button"
        className={`ss-trigger${selectedOption ? ' has-value' : ''}${isOpen ? ' is-open' : ''}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
      >
        <span className="ss-value">{selectedOption ? selectedOption.label : placeholder}</span>
        <span className="ss-actions">
          {selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={0}
              className="ss-clear"
              aria-label={`Clear ${name}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange(null);
                }
              }}
            >
              ×
            </span>
          )}
          <span className="ss-caret" aria-hidden="true">
            ▾
          </span>
        </span>
      </button>

      {isOpen && (
        <div
          className={`ss-popover${align === 'right' ? ' align-right' : ''}`}
          role="listbox"
          aria-label={placeholder}
        >
          <input
            ref={searchInputRef}
            type="text"
            className="ss-search"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
          <div className="ss-list">
            {filteredOptions.length === 0 ? (
              <div className="ss-empty">{emptyMessage}</div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightIndex;
                return (
                  <button
                    key={`${opt.value}-${opt.label}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`ss-option${isSelected ? ' is-selected' : ''}${isHighlighted ? ' is-highlighted' : ''}`}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => handleSelect(opt)}
                  >
                    {opt.label}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
