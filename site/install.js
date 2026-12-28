let installPrompt;

const isInstalled = () => matchMedia('(display-mode: standalone)').matches;

addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('install').hidden = false;
});
addEventListener('appinstalled', () => {
  $('install').hidden = true;
  keepAllPictures();
});
$('install').addEventListener('click', () => installPrompt?.prompt());

async function keepAllPictures() {
  const registration = await navigator.serviceWorker?.ready;
  registration?.active?.postMessage('keep-all-pictures');
}

navigator.serviceWorker?.register('service-worker.js').then(() => {
  if (isInstalled()) keepAllPictures();
}).catch(() => {});
