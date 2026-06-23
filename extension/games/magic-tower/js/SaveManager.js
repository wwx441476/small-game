/**
 * SaveManager — chrome.storage.local / localStorage 存档读写
 */
const SaveManager = {
  STORAGE_KEY: 'magic_tower_save',

  getDefaultSave() {
    return {
      floor: 1,
      player: null,
      floorStates: {},
      unlockedAudio: false
    };
  },

  _useChrome() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  },

  async load() {
    try {
      if (this._useChrome()) {
        const result = await chrome.storage.local.get(this.STORAGE_KEY);
        const data = result[this.STORAGE_KEY];
        if (data) return data;
      } else {
        const raw = localStorage.getItem(this.STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
      return this.getDefaultSave();
    } catch (e) {
      console.warn('读档失败，使用新游戏', e);
      return this.getDefaultSave();
    }
  },

  async save(data) {
    try {
      if (this._useChrome()) {
        await chrome.storage.local.set({ [this.STORAGE_KEY]: data });
      } else {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {
      console.warn('存档失败', e);
    }
  },

  async clear() {
    try {
      if (this._useChrome()) {
        await chrome.storage.local.remove(this.STORAGE_KEY);
      } else {
        localStorage.removeItem(this.STORAGE_KEY);
      }
    } catch (e) {
      console.warn('清档失败', e);
    }
  }
};
