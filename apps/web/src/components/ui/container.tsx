import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type ContainerSize = 'default' | 'narrow' | 'wide';

export interface ContainerProps extends ComponentPropsWithoutRef<'div'> {
  size?: ContainerSize | undefined;
  children: ReactNode;
}

const SIZE_CLASSES: Record<ContainerSize, string> = {
  narrow: 'max-w-3xl',
  default: 'max-w-7xl',
  wide: 'max-w-[90rem]',
};

export function Container({
  size = 'default',
  className,
  children,
  ...props
}: Readonly<ContainerProps>): ReactNode {
  return (
    <div
      className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', SIZE_CLASSES[size], className)}
      {...props}
    >
      {children}
    </div>
  );
}
