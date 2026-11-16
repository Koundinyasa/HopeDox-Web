/* Lightweight SVG illustrations (no image files needed). Replace with real photography later if you like. */

const PALETTES = {
  day: { skyTop: '#e8f0f2', skyBottom: '#fbe6cb', sun: '#ffe2b0', palace: '#fbf7f0', shade: '#e9dfcf', line: '#d9cbb5', water1: '#d7e5e6', water2: '#b8cfd2', tree: '#6f8f6a', tree2: '#56775a', hill: '#c9d8d0' },
  dusk: { skyTop: 'rgba(255,255,255,0)', skyBottom: 'rgba(255,255,255,0.05)', sun: 'rgba(255,255,255,0.18)', palace: 'rgba(255,255,255,0.92)', shade: 'rgba(255,255,255,0.7)', line: 'rgba(28,74,42,0.25)', water1: 'rgba(255,255,255,0.08)', water2: 'rgba(255,255,255,0.03)', tree: 'rgba(10,40,20,0.35)', tree2: 'rgba(10,40,20,0.45)', hill: 'rgba(255,255,255,0.06)' },
};

function Palace({ p }) {
  return (
    <g>
      {/* far minarets */}
      {[150, 450].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="150" width="10" height="100" fill={p.palace} stroke={p.line} />
          <path d={`M${x - 9} 152 Q${x} 128 ${x + 9} 152 Z`} fill={p.palace} stroke={p.line} />
          <rect x={x - 8} y="185" width="16" height="4" fill={p.shade} />
          <rect x={x - 8} y="220" width="16" height="4" fill={p.shade} />
        </g>
      ))}
      {/* platform */}
      <rect x="120" y="248" width="360" height="14" fill={p.shade} stroke={p.line} />
      {/* main block */}
      <rect x="205" y="168" width="190" height="82" fill={p.palace} stroke={p.line} />
      <path d="M278 250 V205 Q300 176 322 205 V250 Z" fill={p.shade} stroke={p.line} />
      {[222, 352].map((x) => <path key={x} d={`M${x} 236 V214 Q${x + 13} 198 ${x + 26} 214 V236 Z`} fill={p.shade} stroke={p.line} />)}
      {/* drum + main dome */}
      <rect x="250" y="150" width="100" height="20" fill={p.palace} stroke={p.line} />
      <path d="M244 152 C236 104 276 92 300 60 C324 92 364 104 356 152 Z" fill={p.palace} stroke={p.line} />
      <line x1="300" y1="60" x2="300" y2="42" stroke={p.line} strokeWidth="2" />
      <circle cx="300" cy="40" r="3" fill={p.line} />
      {/* side domes */}
      {[222, 378].map((x) => (
        <g key={x}>
          <rect x={x - 14} y="150" width="28" height="18" fill={p.palace} stroke={p.line} />
          <path d={`M${x - 17} 151 Q${x} 118 ${x + 17} 151 Z`} fill={p.palace} stroke={p.line} />
        </g>
      ))}
    </g>
  );
}

export function PalaceScene({ variant = 'day', className = '', wide = false }) {
  const p = PALETTES[variant] || PALETTES.day;
  const id = `ps-${variant}`;
  return (
    <svg className={className} viewBox={wide ? '-320 0 920 400' : '0 0 600 400'} preserveAspectRatio={wide ? 'xMidYMid slice' : 'xMidYMax slice'} role="img" aria-label="Illustration of a historic palace beside a lake in India">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="1" stopColor={p.skyBottom} />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.water1} />
          <stop offset="1" stopColor={p.water2} />
        </linearGradient>
      </defs>
      <rect x="-320" width="920" height="262" fill={`url(#${id}-sky)`} />
      <circle cx="470" cy="110" r="46" fill={p.sun} />
      <path d="M-320 228 Q-160 200 0 236 Q120 206 230 230 T600 222 V262 H-320 Z" fill={p.hill} />
      <Palace p={p} />
      {/* trees */}
      <g fill={p.tree}>
        {!wide && <><ellipse cx="60" cy="236" rx="60" ry="30" /><ellipse cx="120" cy="244" rx="40" ry="20" /></>}
        <ellipse cx="545" cy="236" rx="62" ry="30" /><ellipse cx="490" cy="246" rx="36" ry="18" />
      </g>
      <g fill={p.tree2}>{!wide && <ellipse cx="20" cy="250" rx="40" ry="16" />}<ellipse cx="585" cy="250" rx="40" ry="16" /></g>
      <rect x="-320" y="262" width="920" height="138" fill={`url(#${id}-water)`} />
      {/* reflection */}
      <g transform="translate(0 524) scale(1 -1)" opacity="0.22"><Palace p={p} /></g>
      <g stroke="#fff" strokeOpacity="0.5" strokeLinecap="round">
        <line x1="90" y1="300" x2="150" y2="300" /><line x1="380" y1="318" x2="460" y2="318" /><line x1="220" y1="342" x2="300" y2="342" /><line x1="480" y1="360" x2="540" y2="360" />
      </g>
    </svg>
  );
}

export function TravelScene({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Aeroplane flying over the sea at sunset">
      <defs>
        <linearGradient id="ts-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c4a5a" />
          <stop offset=".55" stopColor="#d98b4d" />
          <stop offset="1" stopColor="#f6c27a" />
        </linearGradient>
        <linearGradient id="ts-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9874f" />
          <stop offset="1" stopColor="#2d3f4a" />
        </linearGradient>
      </defs>
      <rect width="600" height="180" fill="url(#ts-sky)" />
      <circle cx="430" cy="172" r="40" fill="#ffe0a3" opacity=".9" />
      <rect y="176" width="600" height="84" fill="url(#ts-sea)" />
      <path d="M0 176 Q80 168 150 176 T330 174 T600 176 V182 H0 Z" fill="#1e2f38" opacity=".55" />
      <g fill="#14222b" transform="translate(300 70) rotate(-8)">
        <path d="M-120 0 Q-120 -9 -100 -9 L90 -7 Q120 -5 128 0 Q120 5 90 7 L-100 9 Q-120 9 -120 0 Z" />
        <path d="M-10 -6 L-60 -62 L-38 -62 L40 -6 Z" />
        <path d="M-10 6 L-40 44 L-22 44 L36 6 Z" />
        <path d="M-110 -6 L-128 -40 L-114 -40 L-88 -6 Z" />
      </g>
      <g stroke="#fff" strokeOpacity=".35" strokeLinecap="round"><line x1="60" y1="210" x2="140" y2="210" /><line x1="380" y1="226" x2="470" y2="226" /></g>
    </svg>
  );
}

export function JourneyScene({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of a smiling senior couple">
      <defs>
        <linearGradient id="js-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3e7d6" />
          <stop offset="1" stopColor="#d7e6da" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="url(#js-bg)" />
      <circle cx="320" cy="60" r="70" fill="#fff" opacity=".35" />
      {/* person 1 */}
      <g transform="translate(150 70)">
        <path d="M-70 190 Q-70 110 0 104 Q70 110 70 190 Z" fill="#8aa7b8" />
        <circle cx="0" cy="58" r="40" fill="#c99a78" />
        <path d="M-42 50 Q-40 6 0 10 Q40 6 42 50 Q30 26 0 28 Q-30 26 -42 50 Z" fill="#e9e6e1" />
        <path d="M-14 72 Q0 84 14 72" stroke="#7a4d35" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* person 2 */}
      <g transform="translate(255 86)">
        <path d="M-64 175 Q-64 102 0 96 Q64 102 64 175 Z" fill="#c9a07c" />
        <circle cx="0" cy="52" r="36" fill="#b8825f" />
        <path d="M-38 46 Q-34 8 0 10 Q34 8 38 46 Q28 28 0 26 Q-28 28 -38 46 Z" fill="#cfcac3" />
        <path d="M-12 66 Q0 76 12 66" stroke="#6a3e2a" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
