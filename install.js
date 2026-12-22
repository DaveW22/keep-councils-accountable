(() => {
  const section = document.getElementById('install-section');
  const button = document.getElementById('install-now');
  const status = document.getElementById('install-status');
  if (!section || !button || !status) return;
  const displayMode = window.matchMedia('(display-mode: standalone)');
  let promptEvent = null;
  let installed = false;
  const sync = () => {
    section.hidden = installed || displayMode.matches || navigator.standalone === true;
    button.hidden = !promptEvent || section.hidden;
  };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    sync();
  });
  button.addEventListener('click', async () => {
    if (!promptEvent) return;
    const prompt = promptEvent;
    promptEvent = null;
    sync();
    try {
      const result = await prompt.prompt();
      if (result?.outcome === 'accepted') {
        status.textContent = 'Follow your browser’s instructions to finish installation.';
      } else {
        status.textContent = 'You can install Britain Asks later using the instructions below.';
      }
    } catch {
      status.textContent = 'Your browser could not open the installation prompt. Use the instructions below.';
    }
  });
  window.addEventListener('appinstalled', () => { installed = true; promptEvent = null; sync(); });
  if (displayMode.addEventListener) displayMode.addEventListener('change', sync);
  sync();
})();
