/**
 * Phaser3 启动入口 — 点击/空格后开始，避免资源未就绪时渲染
 */
(function boot() {
  const TILE = 48;
  const MAP_SIZE = 11;

  function showError(msg) {
    console.error('[Magic Tower]', msg);
    if (window.MagicTowerUI) {
      window.MagicTowerUI.showBootError(msg);
    }
  }

  function startGame() {
    if (window.__magicTowerGame) return;

    if (typeof Phaser === 'undefined') {
      showError('Phaser 引擎加载失败，请检查 js/phaser.min.js');
      return;
    }
    if (typeof MainScene === 'undefined') {
      showError('MainScene 加载失败，请检查脚本引用顺序');
      return;
    }

    try {
      window.__magicTowerGame = new Phaser.Game({
        type: Phaser.AUTO,
        parent: 'phaser-root',
        width: TILE * MAP_SIZE,
        height: TILE * MAP_SIZE,
        backgroundColor: '#0d0a10',
        pixelArt: true,
        scene: MainScene,
        scale: { mode: Phaser.Scale.NONE },
        audio: { disableWebAudio: false },
        render: { antialias: false, pixelArt: true }
      });
    } catch (err) {
      showError('游戏初始化失败: ' + (err && err.message ? err.message : String(err)));
    }
  }

  function setupStartScreen() {
    const overlay = document.getElementById('start-overlay');
    const btn = document.getElementById('start-btn');
    if (!overlay || !btn) {
      startGame();
      return;
    }

    const launch = () => {
      if (overlay.classList.contains('hidden')) return;
      overlay.classList.add('hidden');
      const hint = document.getElementById('audio-hint');
      if (hint) hint.classList.add('hidden');
      startGame();
    };

    btn.addEventListener('click', launch);
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !overlay.classList.contains('hidden')) {
        e.preventDefault();
        launch();
      }
    });
  }

  setupStartScreen();
})();
