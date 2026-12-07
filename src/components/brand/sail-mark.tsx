export function SailMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="28" height="28" rx="7" className="fill-accent" />
      <rect x="0.5" y="0.5" width="27" height="27" rx="6.5" fill="none" stroke="rgb(255 255 255 / 0.25)" />
      <g transform="translate(4 4)">
        <path d="M10.5 2.5v12h6z" fill="#fbf3e6" />
        <path d="M9.5 5v9.5H4.5z" fill="#f2dccb" />
        <path d="M3 15.5h14l-1.6 2H4.6z" fill="#fff" />
      </g>
    </svg>
  );
}
