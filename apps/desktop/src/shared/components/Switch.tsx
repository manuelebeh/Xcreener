import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react';

type SwitchProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'className'>;

/** On or off, effective at once. A list of things to pick keeps plain checkboxes. */
export function Switch(props: SwitchProps) {
  return <input type="checkbox" {...props} className="sg-focus-ring app-switch" />;
}

/** An inspector row: what it turns on, then the switch. */
export function SwitchField({ label, title, ...props }: SwitchProps & { label: ReactNode }) {
  const id = useId();
  return (
    <div
      className="flex items-center justify-between gap-2 text-[13px] text-foreground"
      title={title}
    >
      <label htmlFor={id}>{label}</label>
      <Switch {...props} id={id} />
    </div>
  );
}
