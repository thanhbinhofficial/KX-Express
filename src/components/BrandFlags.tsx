export function KxExpressLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 220 72"
      className={className ?? (compact ? 'h-8 w-auto shrink-0' : 'h-11 w-auto shrink-0')}
      role="img"
      aria-label="KX EXPRESS Logo"
    >
      <defs>
        <linearGradient id="kxRingBlue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id="kxRingRed" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>

      {/* Dynamic Oval Transport Swoosh matching modern express carrier emblem */}
      <path
        d="M 22 44 C 16 20, 62 6, 128 8 C 166 9, 198 18, 206 32"
        fill="none"
        stroke="url(#kxRingRed)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M 198 42 C 194 60, 146 68, 86 65 C 44 63, 18 54, 16 40"
        fill="none"
        stroke="url(#kxRingBlue)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Express Delivery Truck Silhouette on Top-Right Arc */}
      <g transform="translate(118, 6)" fill="#FFFFFF">
        <rect x="8" y="4" width="24" height="12" rx="2" />
        <path d="M 33 7 L 41 7 L 45 12 L 45 16 L 33 16 Z" />
        <rect x="35" y="9" width="5" height="3.2" rx="0.6" fill="#0B2D70" />
        <circle cx="15" cy="17.5" r="2.8" fill="#FFFFFF" stroke="#0B2D70" strokeWidth="1.2" />
        <circle cx="38.5" cy="17.5" r="2.8" fill="#FFFFFF" stroke="#0B2D70" strokeWidth="1.2" />
        {/* Speed motion lines */}
        <line x1="0" y1="6.5" x2="6" y2="6.5" stroke="#93C5FD" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="2" y1="10" x2="6.5" y2="10" stroke="#FDBA74" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="-1" y1="13.5" x2="6" y2="13.5" stroke="#93C5FD" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* Bold KX EXPRESS Wordmark */}
      <text
        x="26"
        y="50"
        fill="#FFFFFF"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="31"
        letterSpacing="-0.5"
      >
        KX
      </text>
      <text
        x="81"
        y="50"
        fill="#FFFFFF"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        fontWeight="800"
        fontStyle="italic"
        fontSize="20"
        letterSpacing="0.6"
      >
        EXPRESS
      </text>
    </svg>
  );
}

export function ChinaFlagIcon({ className = 'w-8 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-xs shrink-0`} aria-label="China Flag">
      <rect width="30" height="20" fill="#DE2910" />
      <polygon
        fill="#FFDE00"
        points="5,2.5 5.8,4.9 8.3,4.9 6.3,6.4 7.1,8.8 5,7.3 2.9,8.8 3.7,6.4 1.7,4.9 4.2,4.9"
      />
      <circle cx="10.2" cy="2.6" r="0.85" fill="#FFDE00" />
      <circle cx="12" cy="4.4" r="0.85" fill="#FFDE00" />
      <circle cx="12" cy="7" r="0.85" fill="#FFDE00" />
      <circle cx="10.2" cy="8.9" r="0.85" fill="#FFDE00" />
    </svg>
  );
}

export function CambodiaFlagIcon({ className = 'w-8 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-xs shrink-0`} aria-label="Cambodia Flag">
      <rect width="30" height="5" y="0" fill="#032EA1" />
      <rect width="30" height="10" y="5" fill="#E00025" />
      <rect width="30" height="5" y="15" fill="#032EA1" />
      {/* Angkor Wat crisp white emblem */}
      <g fill="#FFFFFF">
        <rect x="9.5" y="12.2" width="11" height="1.5" />
        <rect x="10.5" y="10.2" width="9" height="2" />
        <polygon points="15,6.3 13.7,10.2 16.3,10.2" />
        <polygon points="12.2,7.5 11.2,10.2 13.2,10.2" />
        <polygon points="17.8,7.5 16.8,10.2 18.8,10.2" />
      </g>
    </svg>
  );
}

export function VietnamFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0`} aria-label="Vietnam Flag">
      <rect width="30" height="20" fill="#DA251D" />
      <polygon
        fill="#FFFF00"
        points="15,4 16.5,8.6 21.3,8.6 17.4,11.4 18.9,16 15,13.1 11.1,16 12.6,11.4 8.7,8.6 13.5,8.6"
      />
    </svg>
  );
}

export function UkFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={`${className} rounded-[2px] shrink-0`} aria-label="English Flag">
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2" />
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.5" />
    </svg>
  );
}

export function ChinaToCambodiaRouteGraphic() {
  return (
    <div
      className="hidden xl:flex items-center gap-2.5 pl-4 ml-2 border-l border-white/15 shrink-0"
      aria-label="China to Cambodia Cargo Route"
    >
      {/* Cargo Plane Icon */}
      <svg viewBox="0 0 36 22" className="w-8 h-5 text-blue-100 shrink-0" aria-hidden="true">
        <path
          d="M2 14 L14 11 L24 4 L27 5 L21 11 L32 10 L34 12 L21 15 L15 20 L12 19 L15 15 L6 16 L3 18 L1 17 Z"
          fill="currentColor"
        />
      </svg>

      <ChinaFlagIcon className="w-9 h-6 ring-1 ring-white/25" />

      {/* Transfer Arrow */}
      <div className="flex items-center text-white/90" aria-hidden="true">
        <svg viewBox="0 0 36 16" className="w-8 h-4">
          <path
            d="M2 8 H29 M23 3 L30 8 L23 13"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <CambodiaFlagIcon className="w-9 h-6 ring-1 ring-white/25" />
    </div>
  );
}

export function SidebarCargoIllustration() {
  return (
    <div className="px-3 pt-2 pb-1 pointer-events-none select-none overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 220 82" className="w-full h-auto opacity-95">
        <defs>
          <linearGradient id="contRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="contBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id="boxCraft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="110" cy="76" rx="100" ry="5" fill="#030E26" opacity="0.55" />

        {/* Back Red Shipping Container */}
        <rect x="46" y="14" width="96" height="58" rx="3" fill="url(#contRed)" />
        <g stroke="#7F1D1D" strokeWidth="2" opacity="0.6">
          <line x1="58" y1="18" x2="58" y2="68" />
          <line x1="70" y1="18" x2="70" y2="68" />
          <line x1="82" y1="18" x2="82" y2="68" />
          <line x1="94" y1="18" x2="94" y2="68" />
          <line x1="106" y1="18" x2="106" y2="68" />
          <line x1="118" y1="18" x2="118" y2="68" />
          <line x1="130" y1="18" x2="130" y2="68" />
        </g>

        {/* Left Blue Shipping Container */}
        <rect x="8" y="28" width="58" height="45" rx="3" fill="url(#contBlue)" />
        <g stroke="#172554" strokeWidth="2" opacity="0.65">
          <line x1="18" y1="32" x2="18" y2="69" />
          <line x1="28" y1="32" x2="28" y2="69" />
          <line x1="38" y1="32" x2="38" y2="69" />
          <line x1="48" y1="32" x2="48" y2="69" />
          <line x1="58" y1="32" x2="58" y2="69" />
        </g>

        {/* Stacked Cargo Boxes */}
        <rect x="52" y="51" width="26" height="23" rx="2" fill="url(#boxCraft)" stroke="#92400E" strokeWidth="1" />
        <rect x="80" y="53" width="24" height="21" rx="2" fill="#D97706" stroke="#92400E" strokeWidth="1" />
        <rect x="64" y="34" width="24" height="19" rx="2" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
        <line x1="76" y1="34" x2="76" y2="41" stroke="#FEF3C7" strokeWidth="3" />

        {/* Mini Forklift Right */}
        <g transform="translate(148, 30)">
          <rect x="0" y="0" width="4" height="40" fill="#CBD5E1" rx="1" />
          <rect x="-12" y="35" width="14" height="3.5" fill="#94A3B8" rx="1" />
          <rect x="6" y="16" width="32" height="22" rx="4" fill="#F59E0B" />
          <path d="M 10 16 L 14 4 L 30 4 L 34 16" fill="none" stroke="#1E293B" strokeWidth="3" />
          <circle cx="14" cy="40" r="6" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="34" cy="40" r="6" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
        </g>
      </svg>
    </div>
  );
}
