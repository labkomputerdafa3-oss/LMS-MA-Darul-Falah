import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

export function BrandEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="10" fill="#065F46" />
      <path
        d="M24 7L28.2 12.6L35 11.4L33.8 18.2L39.4 22.4L33.8 26.6L35 33.4L28.2 32.2L24 37.8L19.8 32.2L13 33.4L14.2 26.6L8.6 22.4L14.2 18.2L13 11.4L19.8 12.6L24 7Z"
        stroke="#D97706"
        strokeWidth="1.5"
        fill="#047857"
      />
      <path
        d="M15 20.5C15 19.67 15.67 19 16.5 19H22.5C23.33 19 24 19.67 24 20.5V31C24 30.17 23.33 29.5 22.5 29.5H16.5C15.67 29.5 15 28.83 15 28V20.5Z"
        fill="#F8FAFC"
      />
      <path
        d="M33 20.5C33 19.67 32.33 19 31.5 19H25.5C24.67 19 24 19.67 24 20.5V31C24 30.17 24.67 29.5 25.5 29.5H31.5C32.33 29.5 33 28.83 33 28V20.5Z"
        fill="#E2E8F0"
      />
    </svg>
  );
}

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'MA Darul Falah',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white p-6 ${className}`}
      >
        <BookOpen className="w-8 h-8 text-emerald-300 mb-2" />
        <span className="text-sm font-semibold tracking-tight text-emerald-50">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
