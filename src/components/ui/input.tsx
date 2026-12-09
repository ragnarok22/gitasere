import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'min-h-14 w-full min-w-0 border-4 border-ink bg-paper px-4 font-mono text-lg text-ink placeholder:text-ink/60',
        className,
      )}
      {...props}
    />
  );
}
