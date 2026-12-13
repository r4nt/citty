import './style.css';
import { CittyGame } from './game/game';
import { TouchControls } from './game/touch';

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function bootstrap(): Promise<void> {
  const appRoot = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const loadingOverlay = document.getElementById('loading-overlay')!;
  const loadingBar = document.getElementById('loading-bar')!;
  const loadingStatus = document.getElementById('loading-status')!;
  const hud = document.getElementById('hud')!;
  const controlsBar = document.getElementById('controls-bar')!;
  const touchControlsEl = document.getElementById('touch-controls')!;
  const joystickZone = document.getElementById('joystick-zone')!;
  const joystickBase = document.getElementById('joystick-base')!;
  const joystickKnob = document.getElementById('joystick-knob')!;
  const touchJump = document.getElementById('touch-jump') as HTMLButtonElement;
  const touchSprint = document.getElementById('touch-sprint') as HTMLButtonElement;
  const touchMeow = document.getElementById('touch-meow') as HTMLButtonElement;
  const coinCount = document.getElementById('coin-count')!;
  const timerDisplay = document.getElementById('timer-display')!;
  const winOverlay = document.getElementById('win-overlay')!;
  const winSummary = document.getElementById('win-summary')!;
  const btnMeow = document.getElementById('btn-meow')!;
  const btnMute = document.getElementById('btn-mute')!;
  const btnReset = document.getElementById('btn-reset')!;
  const btnPlayAgain = document.getElementById('btn-play-again')!;

  let touchControls: TouchControls | null = null;

  const game = new CittyGame(canvas, {
    onCoinsChanged(collected, total) {
      coinCount.textContent = `${collected} / ${total}`;
    },
    onTimerChanged(seconds) {
      timerDisplay.textContent = formatTime(seconds);
    },
    onVictory(seconds, totalCoins) {
      touchControls?.reset();
      winSummary.textContent = `You collected all ${totalCoins} coins in ${formatTime(seconds)}!`;
      winOverlay.classList.remove('hidden');
    },
  });

  touchControls = new TouchControls(
    {
      appRoot,
      joystickZone,
      joystickBase,
      joystickKnob,
      btnJump: touchJump,
      btnSprint: touchSprint,
      btnMeow: touchMeow,
    },
    {
      onMove: (x, z) => game.setTouchMove(x, z),
      onJump: () => game.triggerJump(),
      onJumpHeldChanged: (held) => game.setTouchJumpHeld(held),
      onSprintChanged: (sprinting) => game.setTouchSprint(sprinting),
      onMeow: () => game.meow(),
    },
  );

  btnMeow.addEventListener('click', () => game.meow());
  btnMute.addEventListener('click', () => {
    const muted = game.toggleMute();
    btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  });
  btnReset.addEventListener('click', () => {
    winOverlay.classList.add('hidden');
    touchControls?.reset();
    game.resetRun();
  });
  btnPlayAgain.addEventListener('click', () => {
    winOverlay.classList.add('hidden');
    touchControls?.reset();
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
    touchControlsEl.classList.remove('hidden');
  } catch (err) {
    console.error(err);
    loadingStatus.textContent =
      'Failed to load 3D assets. Check the browser console for details.';
  }
}

void bootstrap();
