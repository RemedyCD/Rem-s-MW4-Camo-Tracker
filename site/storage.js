const storage = {
  key: 'mw4-camo-tracker',
  canBackup: true,
  browserOnly: true,

  read() {
    try {
      return JSON.parse(localStorage.getItem(this.key)) ?? {};
    } catch {
      return {};
    }
  },

  async save(id, doc) {
    const docs = { ...this.read(), [id]: doc };
    localStorage.setItem(this.key, JSON.stringify(docs));
    navigator.storage?.persist?.().catch(() => {});
  },

  getSetting(name) {
    return this.read().settings?.[name];
  },
  setSetting(name, value) {
    this.save('settings', { ...this.read().settings, [name]: value }).catch(() => {});
  },

  start(receive) {
    receive(this.read());
    addEventListener('storage', event => {
      if (event.key === this.key) receive(this.read());
    });
  },
};
