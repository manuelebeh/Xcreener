import { clsx } from 'clsx';
import { type ButtonHTMLAttributes, forwardRef } from 'react';
import { focusRingClasses } from '../lib/focusRing';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90 border border-transparent',
  secondary: 'bg-surface text-foreground border border-border hover:opacity-80',
  ghost: 'bg-transparent text-foreground hover:bg-surface border border-transparent',
  destructive: 'bg-destructive text-primary-foreground hover:opacity-90 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm rounded-md',
  md: 'h-10 px-4 text-sm rounded-md',
  lg: 'h-11 px-6 text-base rounded-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', disabled, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      data-variant={variant}
      className={clsx(
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-opacity',
        focusRingClasses,
        'disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        'active:opacity-80',
        'data-[state=error]:border-destructive data-[state=error]:text-destructive',
        'data-[state=success]:border-success data-[state=success]:text-success',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  )
);

Button.displayName = 'Button';
