// Boot Application
window.addEventListener('DOMContentLoaded', () => {
  AppController.init();
});

// [DEV_BACKDOOR_START]
(() => {
  if (!BUILD.developerMode) return;
  let titleClicks = 0;
  let clickTimer = null;
  const trigger = document.getElementById('game-title-trigger');
  const devBar = document.getElementById('dev-backdoor-bar');

  trigger?.addEventListener('click', () => {
    titleClicks++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { titleClicks = 0; }, 1200);
    if (titleClicks >= 5) {
      titleClicks = 0;
      devBar.classList.toggle('hidden');
      devBar.classList.toggle('flex');
    }
  });

  document.querySelectorAll('[data-dev-lvl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      AppController.devJumpStage(Number(btn.dataset.devLvl));
    });
  });

  document.getElementById('btn-dev-max')?.addEventListener('click', () => {
    AppController.devMaxKoi();
  });
})();
// [DEV_BACKDOOR_END]
