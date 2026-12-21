import { SAVE_KEY, DEFAULT_SAVE, DEFAULT_SETTINGS } from '../data/config.js';

export class SaveSystem {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return this.cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        ...this.cloneDefault(),
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        memories: Array.isArray(parsed.memories) ? parsed.memories : [],
        clues: Array.isArray(parsed.clues) ? parsed.clues : [],
        items: Array.isArray(parsed.items) ? parsed.items : [],
        completedChapters: Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [],
      };
    } catch {
      return this.cloneDefault();
    }
  }

  cloneDefault() {
    return {
      ...DEFAULT_SAVE,
      memories: [],
      clues: [],
      items: [],
      completedChapters: [],
      settings: { ...DEFAULT_SETTINGS },
    };
  }

  hasSave() {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    const keptSettings = { ...this.data.settings };
    this.data = this.cloneDefault();
    this.data.settings = keptSettings;
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  }

  addItem(id, title, icon, desc) {
    if (!this.data.items.some((i) => i.id === id)) {
      this.data.items.push({ id, title, icon, desc });
      this.save();
    }
  }

  addMemory(id, title, text) {
    if (!this.data.memories.some((m) => m.id === id)) {
      this.data.memories.push({ id, title, text });
      this.save();
    }
  }

  addClue(id, title, text) {
    if (!this.data.clues.some((c) => c.id === id)) {
      this.data.clues.push({ id, title, text });
      this.save();
    }
  }

  unlockChapter(ch) {
    if (ch > this.data.unlockedChapter) {
      this.data.unlockedChapter = ch;
    }
    this.save();
  }

  completeChapter(ch) {
    if (!this.data.completedChapters.includes(ch)) {
      this.data.completedChapters.push(ch);
    }
    if (ch < 5) {
      this.unlockChapter(ch + 1);
    }
    this.save();
  }
}
