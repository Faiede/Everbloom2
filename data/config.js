export const SAVE_KEY = 'something_i_made_save_v1';

export const CHAPTERS = [
  {
    id: 1,
    num: 'Chapter I',
    title: 'The Awakening',
    short: 'Ch. 1 • Meadow',
    subtitle: 'Where a sleepy meadow remembers two distant stars',
    desc: 'Flower meadow, hidden cave, chase escape & the red thread.',
  },
  {
    id: 2,
    num: 'Chapter II',
    title: 'The Little Village',
    short: 'Ch. 2 • Village',
    subtitle: 'Whispers of a stranger wearing too many faces',
    desc: 'Cozy village, conflicting clues, sealed chapel & cellar photo.',
  },
  {
    id: 3,
    num: 'Chapter III',
    title: 'The Whispering Woods',
    short: 'Ch. 3 • Woods',
    subtitle: 'Shadows bend where lanterns dare not linger',
    desc: 'Shifting forest paths, light puzzles, Forest Guardian & Traveller.',
  },
  {
    id: 4,
    num: 'Chapter IV',
    title: 'The Forgotten Kingdom',
    short: 'Ch. 4 • Kingdom',
    subtitle: 'Old crowns keep quiet vows in stone',
    desc: 'Ancient mechanisms, secret rooms, Forgotten King & Guardian.',
  },
  {
    id: 5,
    num: 'Chapter V',
    title: 'The Last Star',
    short: 'Ch. 5 • Last Star',
    subtitle: 'Every path ever taken leads back to the same light',
    desc: 'Floating star world, constellations, final battle & Christmas ending.',
  },
];

export const ABILITIES = {
  bolt: { name: 'Star Bolt', cost: 10, cooldown: 0.38, color: 0xffde70 },
  dash: { name: 'Starlight Dash', cost: 18, cooldown: 1.15, color: 0xd9a7ff },
  shield: { name: 'Star Shield', cost: 28, cooldown: 5.5, duration: 3.4, color: 0x9be7ff },
  burst: { name: 'Celestial Burst', cost: 40, cooldown: 4.5, color: 0xff9ec7 },
  sense: { name: 'Star Sense', cost: 12, cooldown: 3.0, duration: 6.5, color: 0xb4ffd8 },
};

export const ENDING_MESSAGE_LINES = [
  { text: 'Merry Christmas, Izzy. ❤️', cls: 'greeting' },
  { text: "No matter how many worlds we travel, how many paths we take, or how many times we lose each other, I'll always find my way back to you.", cls: 'body' },
  { text: 'You are my favourite part of every story.', cls: 'body' },
  { text: 'Love, Ramens. ♡', cls: 'signature' },
];

// =========================================================================
// PERSONAL ROMANTIC QUESTION PLACEHOLDER
// Replace the string below with the exact question you want to ask Izzy!
// =========================================================================
export const PERSONAL_QUESTION_PLACEHOLDER = "I love you. No matter the distance, I'll always find you. — Ramen ❤️";

export const DEFAULT_SETTINGS = {
  masterVolume: 0.75,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  muted: false,
  quality: 'medium', // 'low' | 'medium' | 'high'
  sensitivity: 1.0,
  touchMode: 'auto', // 'auto' | 'on' | 'off'
  invertY: false,
};

export const DEFAULT_SAVE = {
  version: 1,
  chapter: 1,
  unlockedChapter: 1,
  checkpoint: null,
  maxHp: 5,
  hp: 5,
  stars: 0,
  ribbons: 0,
  memories: [],
  clues: [],
  items: [],
  completedChapters: [],
  endingSeen: false,
  settings: { ...DEFAULT_SETTINGS },
};
