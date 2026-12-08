export interface SkillCatalogItem {
  id: string;
  name: string;
  shortCode: string;
  category: string;
  level: string;
  /** Primary brand hex color (e.g., #F7DF1E for JavaScript, #FF2D20 for Laravel) */
  themeColor: string;
  /** Secondary gradient/accent hex color */
  secondaryColor: string;
  /** Transparent themed card background (RGBA) */
  transparentBg: string;
  /** Transparent hover background (RGBA) */
  transparentBgHover: string;
  /** Border RGBA color */
  borderColor: string;
  /** Box shadow glow RGBA */
  glowColor: string;
  /** 3D text extrusion side-wall color */
  extrudeSideColor: string;
  /** Self-contained crisp SVG Data URI of the official skill logo */
  iconDataUri: string;
}

function svgToDataUri(svgString: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgString.trim())}`;
}

export const SKILLS_CATALOG: SkillCatalogItem[] = [
  {
    id: 'javascript',
    name: 'JavaScript',
    shortCode: 'JS',
    category: 'Core Language · ES2025',
    level: '98%',
    themeColor: '#F7DF1E',
    secondaryColor: '#F59E0B',
    transparentBg: 'rgba(247, 223, 30, 0.17)',
    transparentBgHover: 'rgba(247, 223, 30, 0.28)',
    borderColor: 'rgba(247, 223, 30, 0.55)',
    glowColor: 'rgba(247, 223, 30, 0.38)',
    extrudeSideColor: '#856b00',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <defs>
          <linearGradient id="jsG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF05A"/>
            <stop offset="100%" stop-color="#F7DF1E"/>
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="112" height="112" rx="22" fill="url(#jsG)" stroke="#FFF9B0" stroke-width="3"/>
        <path fill="#111827" d="M67.8 98.6c2.6 4.2 5.9 7.3 11.8 7.3 5 0 8.2-2.5 8.2-5.9 0-4.1-3.3-5.6-8.8-8l-3-1.3c-8.7-3.7-14.5-8.4-14.5-18.3 0-9.1 6.9-16 17.8-16 7.7 0 13.3 2.7 17.3 9.7l-9.5 6.1c-2.1-3.7-4.4-5.2-7.8-5.2-3.6 0-5.8 2.3-5.8 5.2 0 3.6 2.3 5.1 7.5 7.3l3 1.3c10.3 4.4 16.1 8.9 16.1 19.1 0 11-8.6 17-20.1 17-11.3 0-18.5-5.4-22.1-12.4l10.1-5.9zm-38.4 1.1c1.9 3.4 3.6 6.3 7.8 6.3 4 0 6.5-1.6 6.5-7.6V57.2h12.1v41.5c0 12.6-7.4 18.3-18.2 18.3-9.7 0-15.4-5-18.3-11.1l10.1-6.2z"/>
      </svg>
    `),
  },
  {
    id: 'laravel',
    name: 'Laravel',
    shortCode: 'LVL',
    category: 'Backend Framework',
    level: '96%',
    themeColor: '#FF2D20',
    secondaryColor: '#FB7185',
    transparentBg: 'rgba(255, 45, 32, 0.18)',
    transparentBgHover: 'rgba(255, 45, 32, 0.30)',
    borderColor: 'rgba(255, 45, 32, 0.58)',
    glowColor: 'rgba(255, 45, 32, 0.42)',
    extrudeSideColor: '#88110a',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <defs>
          <linearGradient id="larG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FF5E4D"/>
            <stop offset="100%" stop-color="#FF2D20"/>
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#2A0705" fill-opacity="0.72" stroke="url(#larG)" stroke-width="4"/>
        <g fill="none" stroke="url(#larG)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="36,34 56,23 76,34 76,58 56,70 36,58"/>
          <polyline points="36,34 56,46 76,34"/>
          <line x1="56" y1="46" x2="56" y2="70"/>
          <polygon points="76,48 94,38 110,48 110,70 94,80 76,70"/>
          <polyline points="76,48 94,58 110,48"/>
          <line x1="94" y1="58" x2="94" y2="80"/>
          <polygon points="56,70 76,58 94,70 94,94 74,106 56,94"/>
          <polyline points="56,70 74,82 94,70"/>
          <line x1="74" y1="82" x2="74" y2="106"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'php',
    name: 'PHP',
    shortCode: 'PHP',
    category: 'Server-Side Engine',
    level: '95%',
    themeColor: '#8993BE',
    secondaryColor: '#6366F1',
    transparentBg: 'rgba(137, 147, 190, 0.19)',
    transparentBgHover: 'rgba(137, 147, 190, 0.31)',
    borderColor: 'rgba(137, 147, 190, 0.58)',
    glowColor: 'rgba(129, 140, 248, 0.40)',
    extrudeSideColor: '#3f4675',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <defs>
          <linearGradient id="phpG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#A5B4FC"/>
            <stop offset="100%" stop-color="#777BB4"/>
          </linearGradient>
        </defs>
        <ellipse cx="64" cy="64" rx="56" ry="34" fill="url(#phpG)" stroke="#E0E7FF" stroke-width="3.5"/>
        <text x="64" y="75" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-style="italic" font-size="36" fill="#0F172A" stroke="#FFFFFF" stroke-width="1.5">php</text>
      </svg>
    `),
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    shortCode: 'TS',
    category: 'Type-Safe Architecture',
    level: '97%',
    themeColor: '#3178C6',
    secondaryColor: '#38BDF8',
    transparentBg: 'rgba(49, 120, 198, 0.19)',
    transparentBgHover: 'rgba(49, 120, 198, 0.31)',
    borderColor: 'rgba(56, 189, 248, 0.55)',
    glowColor: 'rgba(49, 120, 198, 0.42)',
    extrudeSideColor: '#163e6e',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <defs>
          <linearGradient id="tsG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38BDF8"/>
            <stop offset="100%" stop-color="#2563EB"/>
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="112" height="112" rx="22" fill="url(#tsG)" stroke="#BAE6FD" stroke-width="3"/>
        <text x="64" y="96" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="58" fill="#FFFFFF">TS</text>
      </svg>
    `),
  },
  {
    id: 'react',
    name: 'React.js',
    shortCode: 'RCT',
    category: 'Frontend UI & Fiber',
    level: '98%',
    themeColor: '#61DAFB',
    secondaryColor: '#00F2FE',
    transparentBg: 'rgba(97, 218, 251, 0.16)',
    transparentBgHover: 'rgba(97, 218, 251, 0.28)',
    borderColor: 'rgba(97, 218, 251, 0.55)',
    glowColor: 'rgba(97, 218, 251, 0.38)',
    extrudeSideColor: '#155e75',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#061E2E" fill-opacity="0.8" stroke="#61DAFB" stroke-width="3.5"/>
        <g fill="none" stroke="#61DAFB" stroke-width="5">
          <ellipse cx="64" cy="64" rx="44" ry="17"/>
          <ellipse cx="64" cy="64" rx="44" ry="17" transform="rotate(60 64 64)"/>
          <ellipse cx="64" cy="64" rx="44" ry="17" transform="rotate(120 64 64)"/>
        </g>
        <circle cx="64" cy="64" r="9" fill="#61DAFB"/>
      </svg>
    `),
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    shortCode: 'NODE',
    category: 'Event-Driven Runtime',
    level: '95%',
    themeColor: '#539E43',
    secondaryColor: '#4ADE80',
    transparentBg: 'rgba(74, 222, 128, 0.16)',
    transparentBgHover: 'rgba(74, 222, 128, 0.28)',
    borderColor: 'rgba(74, 222, 128, 0.54)',
    glowColor: 'rgba(74, 222, 128, 0.38)',
    extrudeSideColor: '#166534',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <polygon points="64,10 112,37 112,91 64,118 16,91 16,37" fill="#0D2818" stroke="#4ADE80" stroke-width="4.5"/>
        <text x="64" y="78" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="38" fill="#4ADE80">JS</text>
      </svg>
    `),
  },
  {
    id: 'threejs',
    name: 'Three.js',
    shortCode: '3D',
    category: 'WebGL & GLSL Shaders',
    level: '94%',
    themeColor: '#00E5FF',
    secondaryColor: '#38BDF8',
    transparentBg: 'rgba(0, 229, 255, 0.16)',
    transparentBgHover: 'rgba(0, 229, 255, 0.28)',
    borderColor: 'rgba(0, 229, 255, 0.56)',
    glowColor: 'rgba(0, 229, 255, 0.40)',
    extrudeSideColor: '#0369a1',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#041829" stroke="#00E5FF" stroke-width="3.5"/>
        <g fill="none" stroke="#00E5FF" stroke-width="3.5" stroke-linejoin="round">
          <polygon points="28,22 104,42 46,104"/>
          <polygon points="66,32 75,73 37,63"/>
          <line x1="66" y1="32" x2="46" y2="104"/>
          <line x1="28" y1="22" x2="75" y2="73"/>
          <line x1="104" y1="42" x2="37" y2="63"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    shortCode: 'NEXT',
    category: 'Full-Stack SSR / Edge',
    level: '96%',
    themeColor: '#E2E8F0',
    secondaryColor: '#94A3B8',
    transparentBg: 'rgba(226, 232, 240, 0.14)',
    transparentBgHover: 'rgba(226, 232, 240, 0.24)',
    borderColor: 'rgba(226, 232, 240, 0.52)',
    glowColor: 'rgba(226, 232, 240, 0.34)',
    extrudeSideColor: '#475569',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r="54" fill="#090D16" stroke="#E2E8F0" stroke-width="4"/>
        <path d="M44 88V40h9l42 54h-9L44 40" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <line x1="84" y1="40" x2="84" y2="74" stroke="#38BDF8" stroke-width="7" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'vuejs',
    name: 'Vue.js',
    shortCode: 'VUE',
    category: 'Reactive Frontend',
    level: '93%',
    themeColor: '#42B883',
    secondaryColor: '#34D399',
    transparentBg: 'rgba(66, 184, 131, 0.17)',
    transparentBgHover: 'rgba(66, 184, 131, 0.28)',
    borderColor: 'rgba(66, 184, 131, 0.55)',
    glowColor: 'rgba(66, 184, 131, 0.38)',
    extrudeSideColor: '#065f46',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <polygon points="14,24 38,24 64,70 90,24 114,24 64,110" fill="#42B883" stroke="#A7F3D0" stroke-width="2.5"/>
        <polygon points="38,24 53,24 64,44 75,24 90,24 64,70" fill="#35495E"/>
      </svg>
    `),
  },
  {
    id: 'mysql',
    name: 'MySQL',
    shortCode: 'SQL',
    category: 'Relational Database',
    level: '96%',
    themeColor: '#F29111',
    secondaryColor: '#00758F',
    transparentBg: 'rgba(242, 145, 17, 0.17)',
    transparentBgHover: 'rgba(242, 145, 17, 0.28)',
    borderColor: 'rgba(242, 145, 17, 0.55)',
    glowColor: 'rgba(242, 145, 17, 0.38)',
    extrudeSideColor: '#7c2d12',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#072230" stroke="#F29111" stroke-width="3.5"/>
        <ellipse cx="64" cy="40" rx="34" ry="13" fill="none" stroke="#38BDF8" stroke-width="5"/>
        <path d="M30 40v46c0 7 15 13 34 13s34-6 34-13V40" fill="none" stroke="#F29111" stroke-width="5"/>
        <path d="M30 63c0 7 15 13 34 13s34-6 34-13" fill="none" stroke="#38BDF8" stroke-width="4.5"/>
      </svg>
    `),
  },
  {
    id: 'docker',
    name: 'Docker',
    shortCode: 'DCK',
    category: 'Container Orchestration',
    level: '93%',
    themeColor: '#2496ED',
    secondaryColor: '#60A5FA',
    transparentBg: 'rgba(36, 150, 237, 0.17)',
    transparentBgHover: 'rgba(36, 150, 237, 0.29)',
    borderColor: 'rgba(36, 150, 237, 0.56)',
    glowColor: 'rgba(36, 150, 237, 0.38)',
    extrudeSideColor: '#1e3a8a',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#071C33" stroke="#2496ED" stroke-width="3.5"/>
        <g fill="#2496ED" stroke="#BAE6FD" stroke-width="1.5">
          <rect x="30" y="50" width="13" height="12" rx="2"/>
          <rect x="46" y="50" width="13" height="12" rx="2"/>
          <rect x="62" y="50" width="13" height="12" rx="2"/>
          <rect x="46" y="35" width="13" height="12" rx="2"/>
          <rect x="62" y="35" width="13" height="12" rx="2"/>
          <rect x="62" y="20" width="13" height="12" rx="2"/>
        </g>
        <path d="M20 66h72c6 0 12-4 15-10 4 3 7 9 4 16-4 16-21 26-46 26-26 0-42-11-45-32z" fill="#38BDF8"/>
      </svg>
    `),
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    shortCode: 'TW',
    category: 'Design System & UI',
    level: '98%',
    themeColor: '#06B6D4',
    secondaryColor: '#22D3EE',
    transparentBg: 'rgba(6, 182, 212, 0.17)',
    transparentBgHover: 'rgba(6, 182, 212, 0.28)',
    borderColor: 'rgba(34, 211, 238, 0.55)',
    glowColor: 'rgba(6, 182, 212, 0.38)',
    extrudeSideColor: '#155e75',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#04222C" stroke="#22D3EE" stroke-width="3.5"/>
        <path fill="#22D3EE" d="M64 38c-14 0-22.7 7-26 21 5.2-7 11.3-9.6 18.2-7.8 3.9 1 6.7 3.8 9.8 7 5 5.1 10.9 11 23.9 11 14 0 22.7-7 26-21-5.2 7-11.3 9.6-18.2 7.8-3.9-1-6.7-3.8-9.8-7-5-5.1-10.9-11-23.9-11zM38 69c-14 0-22.7 7-26 21 5.2-7 11.3-9.6 18.2-7.8 3.9 1 6.7 3.8 9.8 7 5 5.1 10.9 11 23.9 11 14 0 22.7-7 26-21-5.2 7-11.3 9.6-18.2 7.8-3.9-1-6.7-3.8-9.8-7-5-5.1-10.9-11-23.9-11z"/>
      </svg>
    `),
  },
  {
    id: 'aws',
    name: 'AWS Cloud',
    shortCode: 'AWS',
    category: 'Cloud Infrastructure',
    level: '92%',
    themeColor: '#FF9900',
    secondaryColor: '#FBBF24',
    transparentBg: 'rgba(255, 153, 0, 0.17)',
    transparentBgHover: 'rgba(255, 153, 0, 0.28)',
    borderColor: 'rgba(255, 153, 0, 0.56)',
    glowColor: 'rgba(255, 153, 0, 0.38)',
    extrudeSideColor: '#78350f',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="8" y="8" width="112" height="112" rx="24" fill="#1F1304" stroke="#FF9900" stroke-width="3.5"/>
        <text x="64" y="66" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="34" fill="#FFFFFF">aws</text>
        <path d="M28 82c22 14 50 14 72 0" fill="none" stroke="#FF9900" stroke-width="6" stroke-linecap="round"/>
        <polyline points="90,76 102,81 96,92" fill="none" stroke="#FF9900" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `),
  },
  {
    id: 'git',
    name: 'Git & CI/CD',
    shortCode: 'GIT',
    category: 'DevOps Automation',
    level: '97%',
    themeColor: '#F05032',
    secondaryColor: '#FB923C',
    transparentBg: 'rgba(240, 80, 50, 0.17)',
    transparentBgHover: 'rgba(240, 80, 50, 0.29)',
    borderColor: 'rgba(240, 80, 50, 0.56)',
    glowColor: 'rgba(240, 80, 50, 0.40)',
    extrudeSideColor: '#7f1d1d',
    iconDataUri: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect x="64" y="12" width="73" height="73" rx="14" transform="rotate(45 64 12)" fill="#2D0A05" stroke="#F05032" stroke-width="4"/>
        <g stroke="#F05032" stroke-width="6" stroke-linecap="round">
          <line x1="48" y1="36" x2="48" y2="88"/>
          <line x1="48" y1="54" x2="80" y2="74"/>
        </g>
        <circle cx="48" cy="40" r="8" fill="#FFEDD5" stroke="#F05032" stroke-width="4"/>
        <circle cx="48" cy="88" r="8" fill="#FFEDD5" stroke="#F05032" stroke-width="4"/>
        <circle cx="80" cy="74" r="8" fill="#FFEDD5" stroke="#F05032" stroke-width="4"/>
      </svg>
    `),
  },
];
