export function MemoraLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Eco Bird logo"
    >
      <defs>
        <linearGradient id="memoraGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#memoraGrad)" fillOpacity="0.16" />
      <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="9.25" stroke="url(#memoraGrad)" strokeOpacity="0.55" strokeWidth="1.5" />
      <circle cx="11" cy="12" r="2.3" fill="#22D3EE" />
      <circle cx="25" cy="12" r="2.3" fill="#8B5CF6" />
      <circle cx="18" cy="24" r="2.5" fill="#F8FAFC" />
      <circle cx="18" cy="15.5" r="2" fill="#6366F1" />
      <path
        d="M11 12L18 15.5L25 12M11 12L18 24M25 12L18 24M18 15.5V24"
        stroke="url(#memoraGrad)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
