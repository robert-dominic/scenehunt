import type { ComponentProps } from 'react';

/** The floating card shared by prompts, the offline message and toasts. */
export const Notice = ({ className = '', ...props }: ComponentProps<'div'>) => (
  <div
    className={`notice pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-lg border border-line bg-surface py-2 pr-2 pl-4 shadow-lg shadow-black/25 ${className}`}
    {...props}
  />
);
