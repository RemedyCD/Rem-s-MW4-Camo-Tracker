const storage = {
  active: 0,
  canBackup: true,

  async load() {
    const response = await fetch('data');
    if (!response.ok) throw new Error('load failed');
    return response.json();
  },

  async save(id, doc) {
    this.active++;
    try {
      const response = await fetch(`data/${id}`, { method: 'POST', body: JSON.stringify(doc), keepalive: true });
      if (!response.ok) throw new Error('save failed');
    } finally {
      this.active--;
    }
  },

  settings: {},
  getSetting(name, docs) {
    this.settings = { ...docs.settings, ...this.settings };
    return this.settings[name];
  },
  setSetting(name, value) {
    this.settings[name] = value;
    this.save('settings', this.settings).catch(() => {});
  },

  async addShortcut() {
    const response = await fetch('shortcut', { method: 'POST', body: '{}' });
    if (response.status === 409) throw new Error('Unzip the app into a folder first, then open it and try again.');
    if (!response.ok) throw new Error('The shortcut could not be added. You can untick the box to continue.');
  },

  async start(receive, setStatus) {
    new EventSource('alive');
    try {
      receive(await this.load());
    } catch {
      setStatus('Could not load your saved progress. Close the tracker and open it again.', true);
      return;
    }
    addEventListener('focus', () => {
      if (!this.active) this.load().then(receive).catch(() => {});
    });
  },
};
