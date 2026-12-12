import './style.css';
import { CittyGame } from './game/game';

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const loadingOverlay = document.getElementById('loading-overlay')!;
  const loadingBar = document.getElementById('loading-bar')!;
  const loadingStatus = document.getElementById('loading-status')!;
  const hud = document.getElementById('hud')!;
  const controlsBar = document.getElementById('controls-bar')!;
  const coinCount = document.getElementById('coin-count')!;
  const timerDisplay = document.getElementById('timer-display')!;
  const winOverlay = document.getElementById('win-overlay')!;
  const winSummary = document.getElementById('win-summary')!;
  const btnMeow = document.getElementById('btn-meow')!;
  const btnMute = document.getElementById('btn-mute')!;
  const btnReset = document.getElementById('btn-reset')!;
  const btnPlayAgain = document.getElementById('btn-play-again')!;

  const game = new CittyGame(canvas, {
    onCoinsChanged(collected, total) {
      coinCount.textContent = `${collected} / ${total}`;
    },
    onTimerChanged(seconds) {
      timerDisplay.textContent = formatTime(seconds);
    },
    onVictory(seconds, totalCoins) {
      winSummary.textContent = `You collected all ${totalCoins} coins in ${formatTime(seconds)}!`;
      winOverlay.classList.remove('hidden');
    },
  });

  btnMeow.addEventListener('click', () => game.meow());
  btnMute.addEventListener('click', () => {
    const muted = game.toggleMute();
    btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  });
  btnReset.addEventListener('click', () => {
    winOverlay.classList.add('hidden');
    game.resetRun();
  });
  btnPlayAgain.addEventListener('click', () => {
    winOverlay.classList.add('hidden');
    game.resetRun();
  });

  try {
    await game.init((loaded, total) => {
      const pct = Math.round((loaded / total) * 100);
      loadingBar.style.width = `${pct}%`;
      loadingStatus.textContent = `Loading Kenney models (${loaded}/${total})...`;
    });
    loadingOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    controlsBar.classList.remove('hidden');
  } catch (err) {
    console.error(err);
    loadingStatus.textContent =
      'Failed to load 3D assets. Check the browser console for details.';
  }
}

void bootstrap();
