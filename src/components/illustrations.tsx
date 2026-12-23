/** Dibujos de las secciones. Son decorativos: el texto de al lado ya lo cuenta. */
const frame = { viewBox: "0 0 320 400", "aria-hidden": true, className: "art", preserveAspectRatio: "xMidYMid slice" } as const;

export function SkitArt() {
  return (
    <svg {...frame}>
      <rect width="320" height="400" fill="#ffd3c6" />
      <circle cx="160" cy="205" r="132" fill="#ff8a6b" />
      <path d="M48 400c0-72 48-104 112-104s112 32 112 104Z" fill="#d9300f" />
      <path d="M128 280h64v34a32 32 0 0 1-64 0Z" fill="#e2a27f" />
      <ellipse cx="78" cy="212" rx="16" ry="22" fill="#e2a27f" />
      <ellipse cx="242" cy="212" rx="16" ry="22" fill="#e2a27f" />
      <path d="M78 180c0-56 34-86 82-86s82 30 82 86v32c0 52-36 86-82 86s-82-34-82-86Z" fill="#f4bd9b" />
      <path d="M70 186c-8-74 40-116 98-112 60 4 90 46 82 112-14-30-30-44-52-50-40 20-86 14-104 6-12 12-18 24-24 44Z" fill="#2b1a14" />
      <circle cx="126" cy="206" r="23" fill="#fff" />
      <circle cx="194" cy="206" r="23" fill="#fff" />
      <circle cx="130" cy="208" r="13" fill="#4a2c1f" />
      <circle cx="190" cy="208" r="13" fill="#4a2c1f" />
      <circle cx="135" cy="203" r="4.5" fill="#fff" />
      <circle cx="195" cy="203" r="4.5" fill="#fff" />
      <path d="M100 172q24-16 46-4M174 168q24-12 46 4" fill="none" stroke="#2b1a14" strokeWidth="9" strokeLinecap="round" />
      <path d="M152 232q8 8 16 0" fill="none" stroke="#c77f58" strokeWidth="6" strokeLinecap="round" />
      <path d="M126 252h68c-2 24-16 34-34 34s-32-10-34-34Z" fill="#7a1f12" />
      <path d="M130 252h60v9h-60Z" fill="#fff" />
    </svg>
  );
}

export function WebArt() {
  return (
    <svg {...frame}>
      <rect width="320" height="400" fill="#cfe0ff" />
      <rect x="44" y="96" width="330" height="250" rx="18" fill="#8fb0ee" />
      <rect x="36" y="84" width="330" height="250" rx="18" fill="#fff" />
      <path d="M36 102a18 18 0 0 1 18-18h294a18 18 0 0 1 18 18v18H36Z" fill="#1d1d1f" />
      <circle cx="58" cy="102" r="5" fill="#fff" />
      <circle cx="76" cy="102" r="5" fill="#fff" />
      <circle cx="94" cy="102" r="5" fill="#fff" />
      <rect x="60" y="146" width="190" height="20" rx="6" fill="#1d1d1f" />
      <rect x="60" y="176" width="140" height="20" rx="6" fill="#1d1d1f" />
      <rect x="60" y="214" width="210" height="9" rx="4.5" fill="#b9bcc6" />
      <rect x="60" y="232" width="176" height="9" rx="4.5" fill="#b9bcc6" />
      <rect x="60" y="264" width="132" height="42" rx="21" fill="#d9300f" />
      <path d="m168 280 2 62 16-15 13 28 14-7-13-27 22-3Z" fill="#1d1d1f" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}

export function AnalyticsArt() {
  return (
    <svg {...frame}>
      <rect width="320" height="400" fill="#2a2a2e" />
      <path d="M0 330h320" stroke="#55555c" strokeWidth="3" />
      <rect x="40" y="262" width="44" height="68" rx="8" fill="#6b6b73" />
      <rect x="104" y="226" width="44" height="104" rx="8" fill="#8d8d96" />
      <rect x="168" y="172" width="44" height="158" rx="8" fill="#c9c9cf" />
      <rect x="232" y="104" width="44" height="226" rx="8" fill="#ff6a48" />
      <path d="m62 222 64-34 64-54 60-66" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="62" cy="222" r="9" fill="#fff" />
      <circle cx="126" cy="188" r="9" fill="#fff" />
      <circle cx="190" cy="134" r="9" fill="#fff" />
      <circle cx="250" cy="68" r="12" fill="#fff" />
    </svg>
  );
}

export function SocialArt() {
  return (
    <svg {...frame}>
      <rect width="320" height="400" fill="#ffe08a" />
      <path d="M52 108a28 28 0 0 1 28-28h148a28 28 0 0 1 28 28v64a28 28 0 0 1-28 28h-96l-42 36v-36H80a28 28 0 0 1-28-28Z" fill="#fff" />
      <rect x="82" y="114" width="134" height="12" rx="6" fill="#1d1d1f" />
      <rect x="82" y="140" width="92" height="12" rx="6" fill="#b9bcc6" />
      <path d="M110 268a26 26 0 0 1 26-26h112a26 26 0 0 1 26 26v36a26 26 0 0 1-26 26v32l-38-32h-74a26 26 0 0 1-26-26Z" fill="#1d1d1f" />
      <path d="M192 312c-30-18-36-30-36-40a17 17 0 0 1 36-8 17 17 0 0 1 36 8c0 10-6 22-36 40Z" fill="#ff6a48" />
    </svg>
  );
}
