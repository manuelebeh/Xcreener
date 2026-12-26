import { useEffect, useState } from 'react';
import { PickerDialog } from '@/shared/components/PickerDialog';
import { listFontFamilies } from '@/tauri/commands';
import { DEFAULT_TOOL_DEFAULTS } from '../annotations/types';

const SYSTEM_DEFAULT = { name: 'System default', value: DEFAULT_TOOL_DEFAULTS.fontFamily };

/** Offered when the installed fonts cannot be listed, as in a plain browser. */
const FALLBACK = ['Arial', 'Courier New', 'Georgia', 'Times New Roman', 'Verdana'];

let cache: Promise<string[]> | null = null;

function loadFamilies(): Promise<string[]> {
  cache ??= listFontFamilies().catch(() => {
    cache = null;
    return FALLBACK;
  });
  return cache;
}

function FontList({ value, onPick }: { value: string; onPick: (fontFamily: string) => void }) {
  const [families, setFamilies] = useState<string[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    void loadFamilies().then((found) => {
      if (!cancelled) {
        setFamilies(found);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const wanted = query.trim().toLowerCase();
  const options = [
    SYSTEM_DEFAULT,
    ...(families ?? []).map((name) => ({ name, value: JSON.stringify(name) })),
  ].filter((option) => option.name.toLowerCase().includes(wanted));

  return (
    <div className="space-y-3">
      <input
        type="search"
        aria-label="Search fonts"
        placeholder={families ? `Search ${families.length} fonts` : 'Loading fonts…'}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="sg-focus-ring h-8 w-full rounded-md border border-border bg-transparent px-2.5 text-xs"
      />
      <div className="grid grid-cols-2 gap-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            className={`sg-focus-ring truncate rounded-md px-2.5 py-1.5 text-left text-base ${
              option.value === value
                ? 'bg-primary/10 text-primary'
                : 'text-foreground hover:bg-foreground/[0.06]'
            }`}
            style={{ fontFamily: option.value }}
            onClick={() => onPick(option.value)}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FontPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (fontFamily: string) => void;
}) {
  const name = value === SYSTEM_DEFAULT.value ? SYSTEM_DEFAULT.name : value.replace(/^"|"$/g, '');

  return (
    <PickerDialog label="Font" value={name} testId="font-picker">
      {(close) => (
        <FontList
          value={value}
          onPick={(fontFamily) => {
            onChange(fontFamily);
            close();
          }}
        />
      )}
    </PickerDialog>
  );
}
