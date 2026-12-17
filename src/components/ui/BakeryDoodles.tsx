import React from "react";

export function BreadLogoIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 13.5C5 9 9 6 14 6s9 3 9 7.5c0 1.8-.8 3.2-2.2 3.9V21a1.5 1.5 0 0 1-1.5 1.5H8.7A1.5 1.5 0 0 1 7.2 21v-3.6C5.8 16.7 5 15.3 5 13.5Z"
        fill="var(--bakery-pastel)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 10.5l1 3.5M14 9.5v4M17.5 10.5l-1 3.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SparkleDoodle({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2l2.1 6.9L21 11l-6.9 2.1L12 20l-2.1-6.9L3 11l6.9-2.1L12 2z" />
    </svg>
  );
}

export function WheatDoodle({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 24V6" />
      <path d="M14 10c-3 0-5-2-5-4.5C11.5 5.5 14 7 14 10z" />
      <path d="M14 10c3 0 5-2 5-4.5-2.5 0-5 1.5-5 4.5z" />
      <path d="M14 15.5c-3 0-5-2-5-4.5 2.5 0 5 1.5 5 4.5z" />
      <path d="M14 15.5c3 0 5-2 5-4.5-2.5 0-5 1.5-5 4.5z" />
    </svg>
  );
}

export function BagIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 7h12l1 13H5L6 7z" />
      <path d="M9 7V5a3 3 0 0 1 6 0v2" />
    </svg>
  );
}
