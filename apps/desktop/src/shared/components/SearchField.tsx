import { Icon } from './Icon';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  testId?: string;
}

export function SearchField({ label, placeholder, value, onChange, testId }: SearchFieldProps) {
  return (
    <div className="relative w-64 shrink-0">
      <Icon name="search" className="absolute top-2 left-3 size-4 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="sg-focus-ring w-full rounded-md border border-border bg-surface pr-3 pl-9 text-foreground placeholder:text-muted"
        data-testid={testId}
      />
    </div>
  );
}
