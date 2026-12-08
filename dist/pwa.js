(() => {
  if (typeof window === 'undefined') return;
  const button = document.querySelector('#install-app');
  const help = document.querySelector('#install-help');
  const offline = document.querySelector('#offline-state');
  const updateBanner = document.querySelector('#pwa-update');
  const standalone = window.matchMedia('(display-mode: standalone)');
  let installPrompt, registration, updating = false;
  const installed = () => standalone.matches || navigator.standalone === true;
  const refreshInstall = () => { button.hidden = installed(); };
  refreshInstall();
  standalone.addEventListener('change', refreshInstall);
  window.addEventListener('appinstalled', () => { installPrompt = null; button.hidden = true; });
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; refreshInstall(); });
  button.addEventListener('click', async () => {
    if (installPrompt) {
      const prompt = installPrompt; installPrompt = null;
      try { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') button.hidden = true; } catch { showHelp(); }
    } else showHelp();
  });
  function showHelp() {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    document.querySelector('#install-instructions').textContent = ios
      ? 'Dans Safari, ouvrez le menu Partager, puis choisissez « Sur l’écran d’accueil » et « Ajouter ».'
      : 'Dans le menu de Chrome ou Edge, choisissez « Installer compil » ou « Installer cette page en tant qu’application ». Si cette option est absente, ouvrez le site dans un navigateur compatible.';
    help.showModal();
  }
  document.querySelector('#close-install').addEventListener('click', () => help.close());
  document.querySelector('#done-install').addEventListener('click', () => help.close());
  const refreshNetwork = () => { offline.hidden = navigator.onLine; };
  refreshNetwork();
  window.addEventListener('online', refreshNetwork); window.addEventListener('offline', refreshNetwork);
  if (!('serviceWorker' in navigator)) return;
  const announceUpdate = () => { if (registration.waiting && navigator.serviceWorker.controller) updateBanner.hidden = false; };
  document.querySelector('#apply-update').addEventListener('click', () => {
    if (!registration?.waiting) return;
    updating = true;
    document.querySelector('#apply-update').disabled = true;
    registration.waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) window.location.reload(); });
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(reg => {
    registration = reg; announceUpdate();
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') announceUpdate(); });
    });
    window.addEventListener('online', () => reg.update().catch(() => {}));
  }).catch(() => { offline.textContent = 'Mode hors connexion indisponible'; offline.hidden = false; });
})();
