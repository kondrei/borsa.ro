'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Input, type InputProps } from './input';

export interface PasswordInputProps extends Omit<InputProps, 'type'> {
  showLabel?: string | undefined;
  hideLabel?: string | undefined;
}

export function PasswordInput({
  showLabel = 'Show password',
  hideLabel = 'Hide password',
  className,
  disabled,
  ...props
}: Readonly<PasswordInputProps>): ReactNode {
  const [isVisible, setIsVisible] = useState(false);

  const toggleLabel = isVisible ? hideLabel : showLabel;

  return (
    <div className="relative">
      <Input
        type={isVisible ? 'text' : 'password'}
        disabled={disabled}
        className={cn('pr-11', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => {
          setIsVisible((prev) => !prev);
        }}
        disabled={disabled}
        aria-label={toggleLabel}
        aria-pressed={isVisible}
        title={toggleLabel}
        className={cn(
          'absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl',
          'text-muted transition-colors hover:text-primary',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
          'disabled:pointer-events-none disabled:opacity-50',
        )}
      >
        {isVisible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
