import { getClassColor } from '../../utils/class-colors.js';

interface IconDef {
  fill: 'color' | 'none';
  render: (color: string) => React.ReactNode;
}

const ICONS = {
  sword: {
    fill: 'color',
    render: () => (
      <>
        <path d="M13.5 1L5 9.5L6.5 11L15 2.5V1H13.5Z" />
        <path d="M4.5 10L3 8.5L1 10.5L2 11L1 12L2.5 13.5L3.5 12.5L4 13.5L6 11.5L4.5 10Z" />
      </>
    ),
  },
  axe: {
    fill: 'color',
    render: (c) => (
      <>
        <path d="M14 2L8 8M14 2H11M14 2V5" stroke={c} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 5C7.5 3.5 5 3 3 4C2 5 1.5 7.5 3 9L9 5Z" />
        <line x1="7" y1="9" x2="2" y2="14" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  spear: {
    fill: 'color',
    render: (c) => (
      <>
        <path d="M14 2L10 3L13 6L14 2Z" />
        <line x1="12" y1="4" x2="2" y2="14" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  shield: {
    fill: 'none',
    render: (c) => (
      <>
        <path d="M8 1L3 3V7C3 10.5 5.5 13.5 8 15C10.5 13.5 13 10.5 13 7V3L8 1Z" stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M8 5V10M6 7.5H10" stroke={c} strokeWidth="1.2" strokeLinecap="round" />
      </>
    ),
  },
  shuriken: {
    fill: 'color',
    render: (c) => (
      <>
        <path d="M8 1L9.5 6.5H8V1ZM15 8L9.5 6.5V8H15ZM8 15L6.5 9.5H8V15ZM1 8L6.5 9.5V8H1Z" />
        <circle cx="8" cy="8" r="1.5" fill={c} />
      </>
    ),
  },
  bow: {
    fill: 'none',
    render: (c) => (
      <>
        <path d="M3 2C3 2 2 8 3 14" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="3" y1="2" x2="3" y2="14" stroke={c} strokeWidth="0.8" />
        <line x1="3" y1="8" x2="14" y2="3" stroke={c} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M13 2L14 3L13 4" fill={c} />
      </>
    ),
  },
  crossbow: {
    fill: 'none',
    render: (c) => (
      <>
        <line x1="2" y1="8" x2="14" y2="8" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4 4C2.5 5.5 2.5 10.5 4 12" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="4" y1="4" x2="4" y2="12" stroke={c} strokeWidth="0.8" />
        <path d="M13 7L14 8L13 9" fill={c} />
      </>
    ),
  },
  gun: {
    fill: 'color',
    render: () => (
      <>
        <rect x="1" y="6" width="12" height="3" rx="1" />
        <rect x="10" y="9" width="2" height="4" rx="0.5" />
        <rect x="13" y="6.5" width="2" height="2" rx="0.5" />
      </>
    ),
  },
  fist: {
    fill: 'color',
    render: () => (
      <path d="M4 10V6.5C4 6 4.5 5.5 5 5.5C5.5 5.5 6 6 6 6.5V4C6 3.5 6.5 3 7 3C7.5 3 8 3.5 8 4V3.5C8 3 8.5 2.5 9 2.5C9.5 2.5 10 3 10 3.5V4C10 3.5 10.5 3 11 3C11.5 3 12 3.5 12 4V9C12 11.5 10.5 13 8 13C5.5 13 4 11.5 4 10Z" />
    ),
  },
  dagger: {
    fill: 'color',
    render: () => (
      <>
        <path d="M13 1L6 8L7 9L14 2L13 1Z" />
        <path d="M6 8L5 9L3 8L2 9L4 11L3 12L4 13L5 12L7 14L8 13L7 11L9 9L8 8L6 8Z" />
      </>
    ),
  },
  staffLightning: {
    fill: 'none',
    render: (c) => (
      <>
        <line x1="4" y1="2" x2="4" y2="14" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="4" cy="2.5" r="1.5" fill={c} />
        <path d="M9 4L7 8H10L8 12" stroke={c} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  staffCross: {
    fill: 'none',
    render: (c) => (
      <>
        <line x1="4" y1="2" x2="4" y2="14" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="4" cy="2.5" r="1.5" fill={c} />
        <path d="M10 5V9M8 7H12" stroke={c} strokeWidth="1.3" strokeLinecap="round" />
      </>
    ),
  },
} satisfies Record<string, IconDef>;

const CLASS_ICON_KEY: Record<string, keyof typeof ICONS> = {
  Hero: 'sword',
  'Hero (Axe)': 'axe',
  'Hero (ST)': 'sword',
  'Dark Knight': 'spear',
  Paladin: 'shield',
  'Paladin (BW)': 'shield',
  'Night Lord': 'shuriken',
  Bowmaster: 'bow',
  Marksman: 'crossbow',
  Corsair: 'gun',
  Buccaneer: 'fist',
  Shadower: 'dagger',
  'Archmage I/L': 'staffLightning',
  'Archmage F/P': 'staffLightning',
  Bishop: 'staffCross',
};

export function ClassIcon({ className, size = 16 }: { className: string; size?: number }) {
  const key = CLASS_ICON_KEY[className];
  if (!key) return null;
  const icon = ICONS[key];
  const color = getClassColor(className);
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill={icon.fill === 'color' ? color : 'none'} xmlns="http://www.w3.org/2000/svg">
      {icon.render(color)}
    </svg>
  );
}
