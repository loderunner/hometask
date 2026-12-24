import { type ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

import { tw } from '@/ui/tw';

/** Visual weight of a button. */
export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const base = tw`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 font-extrabold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50`;

const variants: Record<ButtonVariant, string> = {
  primary: tw`bg-ink text-page`,
  secondary: tw`bg-card text-ink inset-ring-2 inset-ring-line`,
  danger: tw`bg-card text-danger inset-ring-2 inset-ring-line`,
};

/** Props of `Button`. */
export type ButtonProps = ComponentProps<'button'> & {
  /** Visual weight. Default: `secondary`. */
  variant?: ButtonVariant;
};

/**
 * A styled `<button>`. Defaults to `type="button"`. `className` is merged over
 * the button styles; `ref` is the `<button>`.
 */
export function Button({
  variant = 'secondary',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={twMerge(base, variants[variant], className)}
      {...props}
    />
  );
}
