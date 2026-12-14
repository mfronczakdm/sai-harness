import { JSX } from 'react';

// Decorative down arrow of the Micro-LAM bands (drawn in code, R26: decoration is not content). 100 x 50 as measured.
export const MicroLamArrow = ({ className = '' }: { className?: string }): JSX.Element => (
  <svg
    className={`ml-arrow ${className}`}
    width="100"
    height="50"
    viewBox="0 0 100 50"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M8 8 L50 42 L92 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="square" />
  </svg>
);
