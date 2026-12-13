import './style.css';
import { CittyGame } from './game/game';
import { TouchControls } from './game/touch';
import { getLang, onLangChange, pick, toggleLang, UI_STRINGS } from './i18n/strings';
import { CurriculumPreviewUI } from './ui/curriculumPreview';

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
  const districtName = document.getElementById('district-name')!;
  const keeperToast = document.getElementById('keeper-toast')!;
  const keeperSpeaker = document.getElementById('keeper-speaker')!;
  const keeperText = document.getElementById('keeper-text')!;
  const btnGrimoire = document.getElementById('btn-grimoire')!;
  const btnLang = document.getElementById('btn-lang')!;
  const btnMeow = document.getElementById('btn-meow')!;
  const btnMute = document.getElementById('btn-mute')!;
  const btnHome = document.getElementById('btn-home')!;

  let speechTimer = 0;

  const game = new CittyGame(canvas, {
    onDistrictChanged(district) {
      districtName.textContent = district;
    },
    onKeeperSpeech(speaker, text) {
      keeperSpeaker.textContent = speaker;
      keeperText.textContent = `“${text}”`;
      keeperToast.classList.add('visible');
      window.clearTimeout(speechTimer);
      speechTimer = window.setTimeout(() => {
        keeperToast.classList.remove('visible');
      }, 4600);
    },
  });

  const touchControls = new TouchControls(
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

  const grimoire = new CurriculumPreviewUI(appRoot, {
    onOpenChanged(isOpen) {
      if (isOpen) touchControls.reset();
    },
    onSoundSuccess() {
      game.playSpellSuccess();
    },
    onSoundClick() {
      game.playUiTick();
    },
  });

  const syncLangButtons = () => {
    const lang = getLang();
    btnGrimoire.textContent = `✦ ${pick(UI_STRINGS.grimoireBtn, lang)}`;
    btnLang.textContent = lang.toUpperCase();
  };
  syncLangButtons();
  onLangChange(syncLangButtons);

  btnGrimoire.addEventListener('click', () => {
    if (grimoire.isOpened()) grimoire.close();
    else grimoire.open();
  });
  btnLang.addEventListener('click', () => toggleLang());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !grimoire.isOpened()) {
      e.preventDefault();
      grimoire.open();
    }
  });

  btnMeow.addEventListener('click', () => game.meow());
  btnMute.addEventListener('click', () => {
    const muted = game.toggleMute();
    btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  });
  btnHome.addEventListener('click', () => {
    touchControls.reset();
    game.resetPosition();
  });

  try {
    await game.init((loaded, total) => {
      const pct = Math.round((loaded / total) * 100);
      loadingBar.style.width = `${pct}%`;
      loadingStatus.textContent = `Loading Retro Fantasy models (${loaded}/${total})...`;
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
