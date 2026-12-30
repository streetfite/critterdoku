export type ThemeId =
  | 'otter'
  | 'fox'
  | 'capybara'
  | 'frog'
  | 'hedgehog'
  | 'bunny'
  | 'owl'
  | 'redpanda'
  | 'bee'
  | 'shiba'
  | 'axolotl'
  | 'koala'
  | 'penguin'
  | 'cat';

export interface ThemeUnlockRule {
  type: 'free' | 'points' | 'points_or_clean' | 'points_or_level' | 'daily_streak_or_points';
  points?: number;
  cleanSolves?: number;
  campaignLevel?: number;
  dailyStreak?: number;
  label: string;
}

export interface ThemeUnlockProgress {
  lifetimePoints: number;
  cleanSolves: number;
  campaignLevel: number;
  bestDailyStreak: number;
}

export interface CritterTheme {
  id: ThemeId;
  name: string;
  critterSingular: string;
  critterPlural: string;
  treatSingular: string;
  treatPlural: string;
  critterEmoji: string;
  treatEmoji: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  tagline: string;
  winLine: string;
  strikeTitle: string;
  strikeLine: string;
  unlock: ThemeUnlockRule;
  critterSvg: string;
  treatSvg: string;
}

export const THEMES: CritterTheme[] = [
  {
    id: 'otter',
    name: 'Otter Cove',
    critterSingular: 'otter',
    critterPlural: 'otters',
    treatSingular: 'shell',
    treatPlural: 'shells',
    critterEmoji: '🦦',
    treatEmoji: '🐚',
    accent: '#E07A5F',
    accentDark: '#C45D42',
    accentSoft: '#FCEAE4',
    tagline: 'One otter in every row. No splashing!',
    winLine: 'Not a single paw out of place.',
    strikeTitle: 'Out of shells!',
    strikeLine: "The otters drifted off on strike. Toss them fresh shells and they'll swim right back.",
    unlock: { type: 'free', label: 'Starter theme' },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <circle cx="15" cy="21" r="7" fill="#8C5D3C"/>
      <circle cx="49" cy="21" r="7" fill="#8C5D3C"/>
      <circle cx="15" cy="21" r="3.6" fill="#E3C1A3"/>
      <circle cx="49" cy="21" r="3.6" fill="#E3C1A3"/>
      <ellipse cx="32" cy="35" rx="22" ry="19" fill="#9E6B47"/>
      <ellipse cx="32" cy="40" rx="15.5" ry="12.5" fill="#F5E4CE"/>
      <g class="critter-eyes">
        <circle cx="24" cy="31" r="3" fill="#2A1D15"/>
        <circle cx="40" cy="31" r="3" fill="#2A1D15"/>
        <circle cx="25" cy="30" r="1.1" fill="#FFF"/>
        <circle cx="41" cy="30" r="1.1" fill="#FFF"/>
      </g>
      <ellipse cx="19" cy="37" rx="3.4" ry="2" fill="#F09D8E" opacity="0.7"/>
      <ellipse cx="45" cy="37" rx="3.4" ry="2" fill="#F09D8E" opacity="0.7"/>
      <ellipse cx="32" cy="35.5" rx="4.6" ry="3.2" fill="#3B271B"/>
      <path d="M27.5 41.5 Q32 45.5 36.5 41.5" stroke="#3B271B" stroke-width="2.1" fill="none" stroke-linecap="round"/>
      <path d="M18 39 L12 38 M18 42 L13 43 M46 39 L52 38 M46 42 L51 43" stroke="#6E472D" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M18 6 C9 6 5 14 7 22 C8.5 27 13 30 18 30 C23 30 27.5 27 29 22 C31 14 27 6 18 6 Z" fill="#F2B8A0" stroke="#C9765B" stroke-width="2"/>
      <path d="M18 7 L18 29 M18 29 L11 11 M18 29 L25 11 M18 29 L8 18 M18 29 L28 18" stroke="#C9765B" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="18" cy="29.5" rx="5.5" ry="2.6" fill="#E3977C"/>
    </svg>`,
  },
  {
    id: 'fox',
    name: 'Fox Hollow',
    critterSingular: 'fox',
    critterPlural: 'foxes',
    treatSingular: 'berry',
    treatPlural: 'berries',
    critterEmoji: '🦊',
    treatEmoji: '🍓',
    accent: '#D96B43',
    accentDark: '#B74F2B',
    accentSoft: '#FDE9DF',
    tagline: 'Clever foxes keep their distance.',
    winLine: 'Sly, cozy, and spotless!',
    strikeTitle: 'Out of berries!',
    strikeLine: 'The foxes trotted back to their den. Refill the berry basket to try again.',
    unlock: { type: 'points', points: 10_000, label: '10,000 pts' },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <polygon points="12,11 26,22 14,32" fill="#D96B43"/>
      <polygon points="52,11 38,22 50,32" fill="#D96B43"/>
      <polygon points="15,15 23,22 16,28" fill="#FCE7D6"/>
      <polygon points="49,15 41,22 48,28" fill="#FCE7D6"/>
      <path d="M12 34 C12 21 22 17 32 17 C42 17 52 21 52 34 C52 46 42 53 32 54 C22 53 12 46 12 34 Z" fill="#E67A4B"/>
      <path d="M13 37 C19 35 26 40 32 54 C21 53 13 46 13 37 Z" fill="#FFF4E8"/>
      <path d="M51 37 C45 35 38 40 32 54 C43 53 51 46 51 37 Z" fill="#FFF4E8"/>
      <g class="critter-eyes">
        <circle cx="24" cy="34" r="2.9" fill="#2A1D15"/>
        <circle cx="40" cy="34" r="2.9" fill="#2A1D15"/>
        <circle cx="25" cy="33" r="1.1" fill="#FFF"/>
        <circle cx="41" cy="33" r="1.1" fill="#FFF"/>
      </g>
      <ellipse cx="32" cy="43" rx="4" ry="3" fill="#2A1D15"/>
      <path d="M28.5 47.5 Q32 50 35.5 47.5" stroke="#2A1D15" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M18 11 C10 11 7 17 9 23 C11 28 15 31 18 31 C21 31 25 28 27 23 C29 17 26 11 18 11 Z" fill="#E85A5A" stroke="#B63A3A" stroke-width="1.8"/>
      <path d="M13 11 Q18 7 23 11 L18 14 Z" fill="#63A864"/>
      <path d="M18 6 L18 11" stroke="#4D874E" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="14" cy="18" r="1.1" fill="#FFE0A3"/>
      <circle cx="21" cy="17" r="1.1" fill="#FFE0A3"/>
      <circle cx="18" cy="22" r="1.1" fill="#FFE0A3"/>
      <circle cx="14" cy="25" r="1.1" fill="#FFE0A3"/>
      <circle cx="22" cy="24" r="1.1" fill="#FFE0A3"/>
    </svg>`,
  },
  {
    id: 'capybara',
    name: 'Capybara Springs',
    critterSingular: 'capybara',
    critterPlural: 'capybaras',
    treatSingular: 'yuzu',
    treatPlural: 'yuzu',
    critterEmoji: '🍊',
    treatEmoji: '🍊',
    accent: '#E39A3B',
    accentDark: '#BF7A22',
    accentSoft: '#FDF1DD',
    tagline: 'Unbothered. Hydrated. In their own lane.',
    winLine: 'Peak hot-spring serenity achieved.',
    strikeTitle: 'Out of yuzu!',
    strikeLine: 'The capybaras sank below the bubbles. Drop in fresh yuzu to lure them up.',
    unlock: { type: 'points', points: 25_000, label: '25,000 pts' },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <circle cx="32" cy="13" r="6.5" fill="#F2AE3D"/>
      <path d="M32 6.5 Q36 4 38 7" stroke="#5A9656" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="16" cy="24" rx="5" ry="6" fill="#8C6245"/>
      <ellipse cx="48" cy="24" rx="5" ry="6" fill="#8C6245"/>
      <rect x="13" y="20" width="38" height="33" rx="16" fill="#A67956"/>
      <ellipse cx="32" cy="41" rx="14" ry="10.5" fill="#C49A76"/>
      <g class="critter-eyes">
        <path d="M20 31 Q24 28.5 28 31" stroke="#2D1E14" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path d="M36 31 Q40 28.5 44 31" stroke="#2D1E14" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      </g>
      <ellipse cx="19" cy="36" rx="3.2" ry="1.9" fill="#E89A8A" opacity="0.6"/>
      <ellipse cx="45" cy="36" rx="3.2" ry="1.9" fill="#E89A8A" opacity="0.6"/>
      <circle cx="28" cy="38" r="1.6" fill="#3B271B"/>
      <circle cx="36" cy="38" r="1.6" fill="#3B271B"/>
      <path d="M32 39 L32 43 M28 44 Q32 46.5 36 44" stroke="#3B271B" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <circle cx="18" cy="20" r="11" fill="#F4B23E" stroke="#C9871E" stroke-width="1.8"/>
      <ellipse cx="14" cy="16" rx="2.5" ry="1.6" fill="#FFE3A8" opacity="0.8"/>
      <path d="M18 9 C19 6 24 6 25 9 C22 11 19 10.5 18 9 Z" fill="#61A35C"/>
      <path d="M18 6 L18 10" stroke="#7A5230" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'frog',
    name: 'Frog Pond',
    critterSingular: 'frog',
    critterPlural: 'frogs',
    treatSingular: 'lily pad',
    treatPlural: 'lily pads',
    critterEmoji: '🐸',
    treatEmoji: '🪷',
    accent: '#5FA878',
    accentDark: '#42855A',
    accentSoft: '#E3F4E8',
    tagline: 'One frog per pad. Plenty of hopping room!',
    winLine: 'Ribbiting deduction!',
    strikeTitle: 'Out of lily pads!',
    strikeLine: 'The frogs splashed under the pond. Lay out fresh lily pads to start again.',
    unlock: { type: 'points', points: 50_000, label: '50,000 pts' },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <circle cx="20" cy="21" r="9.5" fill="#6BB377"/>
      <circle cx="44" cy="21" r="9.5" fill="#6BB377"/>
      <ellipse cx="32" cy="38" rx="22" ry="16" fill="#6BB377"/>
      <ellipse cx="32" cy="43" rx="15" ry="9.5" fill="#D5ECC8"/>
      <circle cx="20" cy="21" r="6" fill="#FFF"/>
      <circle cx="44" cy="21" r="6" fill="#FFF"/>
      <g class="critter-eyes">
        <circle cx="20.5" cy="21" r="3.2" fill="#203024"/>
        <circle cx="43.5" cy="21" r="3.2" fill="#203024"/>
        <circle cx="21.5" cy="19.8" r="1.1" fill="#FFF"/>
        <circle cx="44.5" cy="19.8" r="1.1" fill="#FFF"/>
      </g>
      <ellipse cx="18" cy="36" rx="3.8" ry="2.2" fill="#F29E9E" opacity="0.7"/>
      <ellipse cx="46" cy="36" rx="3.8" ry="2.2" fill="#F29E9E" opacity="0.7"/>
      <path d="M23 36 Q32 43 41 36" stroke="#2D5736" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M18 18 L29 12 A12 11 0 1 1 25 9 Z" fill="#6BB578" stroke="#458552" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M18 18 L11 14 M18 18 L11 23 M18 18 L19 27 M18 18 L26 22" stroke="#4E945B" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'hedgehog',
    name: 'Hedgehog Burrow',
    critterSingular: 'hedgehog',
    critterPlural: 'hedgehogs',
    treatSingular: 'mushroom',
    treatPlural: 'mushrooms',
    critterEmoji: '🦔',
    treatEmoji: '🍄',
    accent: '#A66F52',
    accentDark: '#825239',
    accentSoft: '#F5E9E1',
    tagline: 'Spiky friends need extra elbow room!',
    winLine: 'Sharp logic, zero pokes!',
    strikeTitle: 'Out of mushrooms!',
    strikeLine: 'The hedgehogs curled into cozy balls. Forage fresh mushrooms to coax them out.',
    unlock: { type: 'points', points: 85_000, label: '85,000 pts' },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <!-- Spiky silhouette -->
      <path d="M10 38 L7 29 L14 25 L13 17 L21 17 L25 10 L32 14 L39 10 L43 17 L51 17 L50 25 L57 29 L54 38 C53 47 44 52 32 52 C20 52 11 47 10 38 Z" fill="#7E563E"/>
      <circle cx="17" cy="29" r="5" fill="#C9A281"/>
      <circle cx="47" cy="29" r="5" fill="#C9A281"/>
      <ellipse cx="32" cy="39" rx="18" ry="14" fill="#EBD3BC"/>
      <g class="critter-eyes">
        <circle cx="24" cy="35" r="2.8" fill="#2A1D15"/>
        <circle cx="40" cy="35" r="2.8" fill="#2A1D15"/>
        <circle cx="25" cy="34" r="1" fill="#FFF"/>
        <circle cx="41" cy="34" r="1" fill="#FFF"/>
      </g>
      <ellipse cx="19" cy="40" rx="3" ry="1.8" fill="#F09E93" opacity="0.7"/>
      <ellipse cx="45" cy="40" rx="3" ry="1.8" fill="#F09E93" opacity="0.7"/>
      <circle cx="32" cy="41" r="3.4" fill="#3B271B"/>
      <path d="M28.5 46 Q32 48.5 35.5 46" stroke="#3B271B" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <rect x="14" y="18" width="8" height="12" rx="3.5" fill="#F5E6D3" stroke="#B89B7C" stroke-width="1.6"/>
      <path d="M7 20 C7 10 12 7 18 7 C24 7 29 10 29 20 Z" fill="#DC5D4E" stroke="#A63A2E" stroke-width="1.8"/>
      <circle cx="14" cy="13" r="2" fill="#FFF5E8"/>
      <circle cx="22" cy="12" r="1.7" fill="#FFF5E8"/>
      <circle cx="19" cy="16.5" r="1.5" fill="#FFF5E8"/>
    </svg>`,
  },
  {
    id: 'bunny',
    name: 'Bunny Meadow',
    critterSingular: 'bunny',
    critterPlural: 'bunnies',
    treatSingular: 'carrot',
    treatPlural: 'carrots',
    critterEmoji: '🐰',
    treatEmoji: '🥕',
    accent: '#E3849B',
    accentDark: '#C25F78',
    accentSoft: '#FCECF0',
    tagline: 'Every bunny gets its own clover patch.',
    winLine: 'Hop-tastic puzzle skills!',
    strikeTitle: 'Out of carrots!',
    strikeLine: 'The bunnies hopped into the clover. Grab a fresh bunch of carrots to try again.',
    unlock: { type: 'points', points: 130_000, label: '130,000 pts' },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <ellipse cx="22" cy="17" rx="6.5" ry="13" transform="rotate(-10 22 17)" fill="#F7EFE8" stroke="#D8C8BC" stroke-width="1.6"/>
      <ellipse cx="42" cy="17" rx="6.5" ry="13" transform="rotate(10 42 17)" fill="#F7EFE8" stroke="#D8C8BC" stroke-width="1.6"/>
      <ellipse cx="22" cy="18" rx="3.2" ry="8.5" transform="rotate(-10 22 18)" fill="#F5BAC6"/>
      <ellipse cx="42" cy="18" rx="3.2" ry="8.5" transform="rotate(10 42 18)" fill="#F5BAC6"/>
      <ellipse cx="32" cy="39" rx="20" ry="16.5" fill="#FFF9F4" stroke="#D8C8BC" stroke-width="1.6"/>
      <g class="critter-eyes">
        <circle cx="24" cy="36" r="2.9" fill="#2A1D15"/>
        <circle cx="40" cy="36" r="2.9" fill="#2A1D15"/>
        <circle cx="25" cy="35" r="1.1" fill="#FFF"/>
        <circle cx="41" cy="35" r="1.1" fill="#FFF"/>
      </g>
      <ellipse cx="18.5" cy="41" rx="3.4" ry="2" fill="#F5A6B8" opacity="0.75"/>
      <ellipse cx="45.5" cy="41" rx="3.4" ry="2" fill="#F5A6B8" opacity="0.75"/>
      <polygon points="32,42 29,39 35,39" fill="#E8899F"/>
      <path d="M27.5 44.5 Q30 47 32 44.5 Q34 47 36.5 44.5" stroke="#5A463B" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M23 11 L26 6 M25 13 L30 10 M21 10 L21 5" stroke="#5EA35B" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M24 12 C27 15 24 22 10 29 C8 30 7 29 8 27 C14 14 21 9 24 12 Z" fill="#F28C38" stroke="#C4651A" stroke-width="1.8"/>
      <path d="M18 16 L21 19 M14 21 L16.5 23.5" stroke="#C4651A" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'owl',
    name: 'Owl Perch',
    critterSingular: 'owl',
    critterPlural: 'owls',
    treatSingular: 'acorn',
    treatPlural: 'acorns',
    critterEmoji: '🦉',
    treatEmoji: '🌰',
    accent: '#8B6BA8',
    accentDark: '#6C4F88',
    accentSoft: '#EFE8F7',
    tagline: 'Wise owls never crowd a branch.',
    winLine: 'Hoot-worthy brilliance!',
    strikeTitle: 'Out of acorns!',
    strikeLine: 'The owls fluttered up to the rafters. Gather fresh acorns to call them back.',
    unlock: {
      type: 'points_or_clean',
      points: 200_000,
      cleanSolves: 15,
      label: '15 Clean Solves or 200k pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <polygon points="15,15 24,22 14,27" fill="#7D5E4A"/>
      <polygon points="49,15 40,22 50,27" fill="#7D5E4A"/>
      <ellipse cx="32" cy="35" rx="20" ry="21" fill="#8E6E58"/>
      <ellipse cx="32" cy="43" rx="13" ry="12" fill="#EFE0CC"/>
      <circle cx="23.5" cy="30" r="8.5" fill="#FFF7EB"/>
      <circle cx="40.5" cy="30" r="8.5" fill="#FFF7EB"/>
      <g class="critter-eyes">
        <circle cx="23.5" cy="30" r="4.2" fill="#2A1D15"/>
        <circle cx="40.5" cy="30" r="4.2" fill="#2A1D15"/>
        <circle cx="24.8" cy="28.5" r="1.4" fill="#FFF"/>
        <circle cx="41.8" cy="28.5" r="1.4" fill="#FFF"/>
      </g>
      <polygon points="32,33 28.5,39 35.5,39" fill="#E8A23C"/>
      <path d="M26 45 Q28 48 30 45 M34 45 Q36 48 38 45" stroke="#B6967B" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M11 16 C11 25 14 29 18 31 C22 29 25 25 25 16 Z" fill="#B87A4B" stroke="#7A4C2A" stroke-width="1.8"/>
      <path d="M9 16 C9 10 13 8 18 8 C23 8 27 10 27 16 Z" fill="#784E32" stroke="#573621" stroke-width="1.8"/>
      <path d="M18 5 L18 9" stroke="#573621" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'redpanda',
    name: 'Red Panda Grove',
    critterSingular: 'red panda',
    critterPlural: 'red pandas',
    treatSingular: 'bamboo',
    treatPlural: 'bamboo shoots',
    critterEmoji: '🐼',
    treatEmoji: '🎋',
    accent: '#C95A3A',
    accentDark: '#A14025',
    accentSoft: '#FBE8E2',
    tagline: 'Fluffy tails need wide bamboo lanes.',
    winLine: 'Bamboozled that puzzle cleanly!',
    strikeTitle: 'Out of bamboo!',
    strikeLine: 'The red pandas climbed the canopy for a nap. Bring fresh bamboo to wake them up.',
    unlock: {
      type: 'points_or_level',
      points: 300_000,
      campaignLevel: 25,
      label: 'Level 25 or 300k pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <circle cx="15" cy="19" r="8" fill="#FFF8F0" stroke="#C95A3A" stroke-width="2.5"/>
      <circle cx="49" cy="19" r="8" fill="#FFF8F0" stroke="#C95A3A" stroke-width="2.5"/>
      <ellipse cx="32" cy="36" rx="22" ry="18" fill="#CF5B38"/>
      <!-- White eyebrows & cheeks -->
      <ellipse cx="23" cy="27" rx="4.5" ry="2.6" fill="#FFF8F0"/>
      <ellipse cx="41" cy="27" rx="4.5" ry="2.6" fill="#FFF8F0"/>
      <ellipse cx="18" cy="40" rx="6.5" ry="5" fill="#FFF8F0"/>
      <ellipse cx="46" cy="40" rx="6.5" ry="5" fill="#FFF8F0"/>
      <ellipse cx="32" cy="42" rx="9" ry="7.5" fill="#FFF8F0"/>
      <!-- Tear stripes -->
      <path d="M23 36 L21 44 M41 36 L43 44" stroke="#6E2A17" stroke-width="3.2" stroke-linecap="round"/>
      <g class="critter-eyes">
        <circle cx="24" cy="33" r="2.8" fill="#2A1D15"/>
        <circle cx="40" cy="33" r="2.8" fill="#2A1D15"/>
        <circle cx="25" cy="32" r="1" fill="#FFF"/>
        <circle cx="41" cy="32" r="1" fill="#FFF"/>
      </g>
      <ellipse cx="32" cy="39.5" rx="3.8" ry="2.6" fill="#2A1D15"/>
      <path d="M28.5 44.5 Q32 47 35.5 44.5" stroke="#2A1D15" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <rect x="14.5" y="7" width="7" height="23" rx="3" fill="#78B86A" stroke="#4D8542" stroke-width="1.8"/>
      <path d="M14.5 15 L21.5 15 M14.5 22 L21.5 22" stroke="#4D8542" stroke-width="1.8"/>
      <path d="M21.5 12 C27 9 30 11 28 15 C25 16 22.5 14.5 21.5 12 Z" fill="#63A857" stroke="#4D8542" stroke-width="1.3"/>
      <path d="M14.5 18 C9 16 6 18 8 22 C11 22.5 13.5 20.5 14.5 18 Z" fill="#63A857" stroke="#4D8542" stroke-width="1.3"/>
    </svg>`,
  },
  {
    id: 'bee',
    name: 'Honey Meadow',
    critterSingular: 'bee',
    critterPlural: 'bees',
    treatSingular: 'honey pot',
    treatPlural: 'honey pots',
    critterEmoji: '🐝',
    treatEmoji: '🍯',
    accent: '#DDA132',
    accentDark: '#B8801C',
    accentSoft: '#FDF3D6',
    tagline: 'Busy bees, tidy meadow.',
    winLine: 'Sweet as clover honey!',
    strikeTitle: 'Out of honey pots!',
    strikeLine: 'The bees buzzed off to the hive. Bring fresh honey pots for another round.',
    unlock: {
      type: 'points_or_clean',
      points: 450_000,
      cleanSolves: 35,
      label: '35 Clean Solves or 450k pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <ellipse cx="21" cy="20" rx="9" ry="6" transform="rotate(-25 21 20)" fill="#E6F5FA" stroke="#A6CFD9" stroke-width="1.6"/>
      <ellipse cx="43" cy="20" rx="9" ry="6" transform="rotate(25 43 20)" fill="#E6F5FA" stroke="#A6CFD9" stroke-width="1.6"/>
      <ellipse cx="32" cy="36" rx="20" ry="17" fill="#F5C443"/>
      <path d="M15 30 Q32 34 49 30 M13 38 Q32 42 51 38 M17 46 Q32 49 47 46" stroke="#3B2B1B" stroke-width="3.8" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="29" rx="14" ry="10" fill="#F5C443"/>
      <g class="critter-eyes">
        <circle cx="26" cy="28" r="2.7" fill="#2A1D15"/>
        <circle cx="38" cy="28" r="2.7" fill="#2A1D15"/>
        <circle cx="27" cy="27" r="1" fill="#FFF"/>
        <circle cx="39" cy="27" r="1" fill="#FFF"/>
      </g>
      <ellipse cx="21" cy="32" rx="3" ry="1.8" fill="#F09484" opacity="0.7"/>
      <ellipse cx="43" cy="32" rx="3" ry="1.8" fill="#F09484" opacity="0.7"/>
      <path d="M29 32 Q32 35 35 32" stroke="#2A1D15" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <rect x="9" y="13" width="18" height="17" rx="7" fill="#E89D32" stroke="#B36F16" stroke-width="1.8"/>
      <rect x="11" y="9" width="14" height="5" rx="2.2" fill="#F7C957" stroke="#B36F16" stroke-width="1.6"/>
      <path d="M12 14 Q14 19 16 14 Q19 20 22 14" fill="#F7C957"/>
      <ellipse cx="18" cy="23" rx="4.5" ry="2.5" fill="#FFF1C9" opacity="0.8"/>
    </svg>`,
  },
  {
    id: 'shiba',
    name: 'Shiba Hearth',
    critterSingular: 'shiba',
    critterPlural: 'shibas',
    treatSingular: 'rice ball',
    treatPlural: 'rice balls',
    critterEmoji: '🐕',
    treatEmoji: '🍙',
    accent: '#D88D48',
    accentDark: '#B36C2B',
    accentSoft: '#FDF0E2',
    tagline: 'Much logic. Very space. Wow.',
    winLine: 'Goodest pupper deduction!',
    strikeTitle: 'Out of rice balls!',
    strikeLine: 'The shibas refused to walk another step. Pack fresh rice balls to restart!',
    unlock: {
      type: 'points_or_level',
      points: 650_000,
      campaignLevel: 40,
      label: 'Level 40 or 650k pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <polygon points="13,13 25,22 14,32" fill="#E09A52"/>
      <polygon points="51,13 39,22 50,32" fill="#E09A52"/>
      <polygon points="16,17 22.5,22.5 16.5,28" fill="#F9E1C7"/>
      <polygon points="48,17 41.5,22.5 47.5,28" fill="#F9E1C7"/>
      <ellipse cx="32" cy="36" rx="22" ry="18.5" fill="#E5A25C"/>
      <path d="M13 39 C18 33 25 36 32 34 C39 36 46 33 51 39 C48 49 41 54 32 54 C23 54 16 49 13 39 Z" fill="#FFF7EB"/>
      <circle cx="24" cy="27" r="2.6" fill="#FFF7EB"/>
      <circle cx="40" cy="27" r="2.6" fill="#FFF7EB"/>
      <g class="critter-eyes">
        <circle cx="23.5" cy="34" r="2.8" fill="#2A1D15"/>
        <circle cx="40.5" cy="34" r="2.8" fill="#2A1D15"/>
        <circle cx="24.5" cy="33" r="1" fill="#FFF"/>
        <circle cx="41.5" cy="33" r="1" fill="#FFF"/>
      </g>
      <ellipse cx="18" cy="39" rx="3.4" ry="2" fill="#F29E96" opacity="0.65"/>
      <ellipse cx="46" cy="39" rx="3.4" ry="2" fill="#F29E96" opacity="0.65"/>
      <ellipse cx="32" cy="40" rx="3.8" ry="2.8" fill="#2A1D15"/>
      <path d="M27.5 44.5 Q30 47.5 32 44.5 Q34 47.5 36.5 44.5" stroke="#2A1D15" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M18 7 C23 7 29 20 29 25 C29 28.5 25 30 18 30 C11 30 7 28.5 7 25 C7 20 13 7 18 7 Z" fill="#FFFDF8" stroke="#C9BCAE" stroke-width="1.8"/>
      <path d="M12.5 22 L23.5 22 L24.5 29.5 L11.5 29.5 Z" fill="#323836" rx="2"/>
    </svg>`,
  },
  {
    id: 'axolotl',
    name: 'Axolotl Lagoon',
    critterSingular: 'axolotl',
    critterPlural: 'axolotls',
    treatSingular: 'pearl',
    treatPlural: 'pearls',
    critterEmoji: '🫧',
    treatEmoji: '🫧',
    accent: '#E579A2',
    accentDark: '#C25680',
    accentSoft: '#FDE8F1',
    tagline: 'Smile wide, swim solo.',
    winLine: 'Axo-lotl brainpower right there!',
    strikeTitle: 'Out of pearls!',
    strikeLine: 'The axolotls drifted behind the sea-grass. Drop fresh pearls to try again.',
    unlock: {
      type: 'points_or_clean',
      points: 900_000,
      cleanSolves: 60,
      label: '60 Clean Solves or 900k pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <!-- Frilly gills -->
      <path d="M15 26 L6 19 M13 33 L4 32 M15 40 L7 45" stroke="#E56F9B" stroke-width="5" stroke-linecap="round"/>
      <path d="M49 26 L58 19 M51 33 L60 32 M49 40 L57 45" stroke="#E56F9B" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="20" ry="16.5" fill="#F9C5D7"/>
      <g class="critter-eyes">
        <circle cx="23.5" cy="33" r="3" fill="#2A1D24"/>
        <circle cx="40.5" cy="33" r="3" fill="#2A1D24"/>
        <circle cx="24.5" cy="32" r="1.1" fill="#FFF"/>
        <circle cx="41.5" cy="32" r="1.1" fill="#FFF"/>
      </g>
      <ellipse cx="19" cy="38.5" rx="3.4" ry="2" fill="#E87AA4" opacity="0.55"/>
      <ellipse cx="45" cy="38.5" rx="3.4" ry="2" fill="#E87AA4" opacity="0.55"/>
      <path d="M24 41 Q32 46.5 40 41" stroke="#8C3E5D" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <circle cx="18" cy="18" r="11" fill="#EBF6FA" stroke="#8CB8C9" stroke-width="1.8"/>
      <circle cx="14.5" cy="14" r="3.4" fill="#FFFFFF" opacity="0.9"/>
      <circle cx="22.5" cy="22.5" r="2" fill="#F6C8DC" opacity="0.65"/>
    </svg>`,
  },
  {
    id: 'koala',
    name: 'Koala Canopy',
    critterSingular: 'koala',
    critterPlural: 'koalas',
    treatSingular: 'leaf',
    treatPlural: 'leaves',
    critterEmoji: '🐨',
    treatEmoji: '🌿',
    accent: '#688F82',
    accentDark: '#4B6F63',
    accentSoft: '#E5F1EC',
    tagline: 'Sleepy koalas claim one branch each.',
    winLine: 'Koala-ty puzzle mastery!',
    strikeTitle: 'Out of leaves!',
    strikeLine: 'The koalas dozed off in the treetops. Gather fresh eucalyptus leaves to restart.',
    unlock: {
      type: 'points_or_level',
      points: 1_250_000,
      campaignLevel: 60,
      label: 'Level 60 or 1.25M pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <circle cx="14" cy="26" r="11" fill="#8E969B"/>
      <circle cx="50" cy="26" r="11" fill="#8E969B"/>
      <circle cx="14" cy="26" r="6" fill="#E7E9EB"/>
      <circle cx="50" cy="26" r="6" fill="#E7E9EB"/>
      <ellipse cx="32" cy="37" rx="20" ry="18" fill="#9DA5AA"/>
      <ellipse cx="32" cy="43" rx="11" ry="9" fill="#E9ECEE"/>
      <g class="critter-eyes">
        <circle cx="23" cy="33" r="2.9" fill="#23282B"/>
        <circle cx="41" cy="33" r="2.9" fill="#23282B"/>
        <circle cx="24" cy="32" r="1" fill="#FFF"/>
        <circle cx="42" cy="32" r="1" fill="#FFF"/>
      </g>
      <ellipse cx="32" cy="38" rx="4.5" ry="6.2" fill="#3B4247"/>
      <path d="M28.5 46.5 Q32 49 35.5 46.5" stroke="#3B4247" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <path d="M18 30 L18 8" stroke="#4D7856" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="12" cy="22" rx="5.5" ry="4" transform="rotate(-25 12 22)" fill="#7EB587" stroke="#4D7856" stroke-width="1.5"/>
      <ellipse cx="24" cy="18" rx="5.5" ry="4" transform="rotate(25 24 18)" fill="#7EB587" stroke="#4D7856" stroke-width="1.5"/>
      <ellipse cx="13" cy="13" rx="4.5" ry="3.3" transform="rotate(-20 13 13)" fill="#91C79A" stroke="#4D7856" stroke-width="1.5"/>
    </svg>`,
  },
  {
    id: 'penguin',
    name: 'Penguin Drift',
    critterSingular: 'penguin',
    critterPlural: 'penguins',
    treatSingular: 'fish',
    treatPlural: 'fish',
    critterEmoji: '🐧',
    treatEmoji: '🐟',
    accent: '#4F94B8',
    accentDark: '#357394',
    accentSoft: '#E2F1F9',
    tagline: 'A penguin in every row. No exceptions.',
    winLine: 'Not a single flipper out of place!',
    strikeTitle: 'Out of fish!',
    strikeLine: "The penguins have gone on strike. Feed them fresh fish and they'll reconsider.",
    unlock: {
      type: 'daily_streak_or_points',
      dailyStreak: 7,
      points: 1_600_000,
      label: '7-day Daily Streak or 1.6M pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <ellipse cx="32" cy="35" rx="20" ry="21" fill="#324354"/>
      <path d="M18 39 C18 27 25 23 32 28 C39 23 46 27 46 39 C46 49 40 54 32 54 C24 54 18 49 18 39 Z" fill="#F9FAFB"/>
      <g class="critter-eyes">
        <circle cx="24" cy="30" r="2.9" fill="#18222C"/>
        <circle cx="40" cy="30" r="2.9" fill="#18222C"/>
        <circle cx="25" cy="29" r="1.1" fill="#FFF"/>
        <circle cx="41" cy="29" r="1.1" fill="#FFF"/>
      </g>
      <ellipse cx="20" cy="35" rx="3.2" ry="1.9" fill="#F29E9E" opacity="0.7"/>
      <ellipse cx="44" cy="35" rx="3.2" ry="1.9" fill="#F29E9E" opacity="0.7"/>
      <polygon points="32,39 26.5,33 37.5,33" fill="#F4A23E"/>
      <ellipse cx="24" cy="54" rx="5" ry="2.6" fill="#F4A23E"/>
      <ellipse cx="40" cy="54" rx="5" ry="2.6" fill="#F4A23E"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <polygon points="6,18 13,12 13,24" fill="#F0B143" stroke="#BA7D1A" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="21" cy="18" rx="10" ry="7" fill="#F5C054" stroke="#BA7D1A" stroke-width="1.6"/>
      <circle cx="25.5" cy="16.5" r="1.5" fill="#2A1D15"/>
      <path d="M18 14 Q20 18 18 22" stroke="#BA7D1A" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'cat',
    name: 'Cat Nook',
    critterSingular: 'cat',
    critterPlural: 'cats',
    treatSingular: 'yarn ball',
    treatPlural: 'yarn balls',
    critterEmoji: '🐱',
    treatEmoji: '🧶',
    accent: '#C96B8E',
    accentDark: '#A54E6E',
    accentSoft: '#FAE7EE',
    tagline: 'Aloof cats demand personal space.',
    winLine: 'Purr-fectly solved!',
    strikeTitle: 'Out of yarn balls!',
    strikeLine: 'The cats knocked the board off the table. Roll out fresh yarn to try again.',
    unlock: {
      type: 'daily_streak_or_points',
      dailyStreak: 14,
      points: 2_200_000,
      label: '14-day Daily Streak or 2.2M pts',
    },
    critterSvg: `<svg viewBox="0 0 64 64" class="critter-svg" aria-hidden="true">
      <polygon points="14,12 26,22 14,31" fill="#3B3A42"/>
      <polygon points="50,12 38,22 50,31" fill="#3B3A42"/>
      <polygon points="16.5,16 23.5,22 16.5,27" fill="#F2B4C2"/>
      <polygon points="47.5,16 40.5,22 47.5,27" fill="#F2B4C2"/>
      <ellipse cx="32" cy="36" rx="21" ry="18" fill="#3B3A42"/>
      <path d="M16 43 C20 35 28 36 32 42 C36 36 44 35 48 43 C44 51 38 54 32 54 C26 54 20 51 16 43 Z" fill="#FFF"/>
      <g class="critter-eyes">
        <circle cx="24" cy="32" r="3.1" fill="#F7C957"/>
        <circle cx="40" cy="32" r="3.1" fill="#F7C957"/>
        <circle cx="24" cy="32" r="1.6" fill="#1C1B20"/>
        <circle cx="40" cy="32" r="1.6" fill="#1C1B20"/>
      </g>
      <polygon points="32,40 29,37 35,37" fill="#F29DB0"/>
      <path d="M27.5 42.5 Q30 45 32 42.5 Q34 45 36.5 42.5" stroke="#3B3A42" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </svg>`,
    treatSvg: `<svg viewBox="0 0 36 36" class="treat-svg" aria-hidden="true">
      <circle cx="18" cy="18" r="11" fill="#E37B9E" stroke="#AD4F70" stroke-width="1.8"/>
      <path d="M9 15 Q18 11 27 16 M8 20 Q18 17 28 21 M13 9 Q19 18 15 28 M22 9 Q25 18 20 28" stroke="#AD4F70" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M27 24 Q31 27 29 31" stroke="#E37B9E" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
];

export function getTheme(id: string): CritterTheme {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function isThemeUnlocked(
  theme: CritterTheme,
  progress: ThemeUnlockProgress
): boolean {
  const rule = theme.unlock;
  switch (rule.type) {
    case 'free':
      return true;
    case 'points':
      return progress.lifetimePoints >= (rule.points ?? 0);
    case 'points_or_clean':
      return (
        progress.lifetimePoints >= (rule.points ?? Infinity) ||
        progress.cleanSolves >= (rule.cleanSolves ?? Infinity)
      );
    case 'points_or_level':
      return (
        progress.lifetimePoints >= (rule.points ?? Infinity) ||
        progress.campaignLevel >= (rule.campaignLevel ?? Infinity)
      );
    case 'daily_streak_or_points':
      return (
        progress.bestDailyStreak >= (rule.dailyStreak ?? Infinity) ||
        progress.lifetimePoints >= (rule.points ?? Infinity)
      );
  }
}

/** Returns 0..1 progress fraction toward unlocking a locked theme */
export function getThemeProgressRatio(
  theme: CritterTheme,
  progress: ThemeUnlockProgress
): number {
  const r = theme.unlock;
  const ratios: number[] = [];
  if (r.points) ratios.push(Math.min(1, progress.lifetimePoints / r.points));
  if (r.cleanSolves) ratios.push(Math.min(1, progress.cleanSolves / r.cleanSolves));
  if (r.campaignLevel) ratios.push(Math.min(1, progress.campaignLevel / r.campaignLevel));
  if (r.dailyStreak) ratios.push(Math.min(1, progress.bestDailyStreak / r.dailyStreak));
  return ratios.length ? Math.max(...ratios) : 1;
}
