function showWelcome(docs) {
  if (storage.getSetting('welcomed', docs)) return;
  $('shortcut-option').hidden = !storage.addShortcut;
  $('browser-note').hidden = !storage.browserOnly;
  $('welcome').showModal();
  $('start').focus();
}

async function finishWelcome() {
  $('shortcut-problem').textContent = '';
  if ($('shortcut').checked) {
    try {
      await storage.addShortcut();
    } catch (error) {
      $('shortcut-problem').textContent = error.message;
      return;
    }
    showToast('Shortcut added to your desktop.');
  }
  $('welcome').close();
}

$('start').addEventListener('click', event => {
  event.preventDefault();
  finishWelcome();
});
$('welcome').addEventListener('close', () => storage.setSetting('welcomed', true));

storage.start(receive, setStatus);
