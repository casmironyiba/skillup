'use client';

import React, { forwardRef } from 'react';
import Link from 'next/link';
import { twMerge } from 'tailwind-merge';

interface LinkerProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
  className?: string;
  Icon?: React.ElementType;
  iconSize?: string; // Tailwind size classes like 'text-xl'
}

const Linker = forwardRef<HTMLAnchorElement, LinkerProps>(
  ({ children, href, className = '', Icon, iconSize = 'text-base', ...rest }, ref) => {
    return (
      <Link href={href}
        ref={ref}
        className={twMerge('inline-flex items-center gap-2', className)}
        {...rest}
      >
        {Icon && <Icon className={twMerge(iconSize)} />}
        {children}
      </Link>
    );
  }
);

Linker.displayName = 'Linker';

export default Linker;

