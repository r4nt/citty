import './style.css';
import type * as THREE from 'three';
import { CittyGame, InteractableTarget } from './game/game';
import type { ShardId } from './game/creatures';
import { TouchControls } from './game/touch';
import { getLang, onLangChange, pick, toggleLang, UI_STRINGS } from './i18n/strings';
import { CurriculumPreviewUI } from './ui/curriculumPreview';
import { StoryModalUI } from './ui/storyModal';

async function bootstrap(): Promise<void> {
  const appRoot = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const loadingOverlay = document.getElementById('loading-overlay')!;
  const loadingBar = document.getElementById('loading-bar')!;
  const loadingStatus = document.getElementById('loading-status')!;
  const hud = document.getElementById('hud')!;
  const questBanner = document.getElementById('quest-banner')!;
  const questCollar = document.getElementById('quest-collar')!;
  const questText = document.getElementById('quest-text')!;
  const interactBtn = document.getElementById('interact-btn') as HTMLButtonElement;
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
  let activeInteractable: InteractableTarget | null = null;
  let cityReady = false;
  let story!: StoryModalUI;
  let grimoire!: CurriculumPreviewUI;

  const updateInteractButton = () => {
    if (!activeInteractable || story?.isOpen() || grimoire?.isOpened()) {
      interactBtn.classList.add('hidden');
      return;
    }
    const lang = getLang();
    interactBtn.textContent = `${activeInteractable.icon} ${pick(activeInteractable.label, lang)}`;
    interactBtn.classList.remove('hidden');
  };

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
    onInteractableChanged(target) {
      activeInteractable = target;
      updateInteractButton();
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

  const syncModalPause = () => {
    const paused = Boolean(grimoire?.isOpened() || story?.isOpen());
    game.setInputPaused(paused);
    if (paused) touchControls.reset();
    updateInteractButton();
  };

  const syncCompassObjective = () => {
    if (!cityReady || !story) return;
    const pos = game.getObjectivePositions();
    if (story.phase === 'meet_ollie') {
      game.setCompassObjective(pos.owl);
      return;
    }
    if (story.phase === 'collect_shards') {
      const shardIds: ShardId[] = ['hamlet', 'docks', 'west'];
      let bestTarget: THREE.Vector3 | null = null;
      let bestDist = Infinity;
      for (const sid of shardIds) {
        if (story.collectedShards.has(sid)) continue;
        const target = pos.shards[sid];
        if (!target) continue;
        const d = pos.kitty.distanceTo(target);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = target;
        }
      }
      game.setCompassObjective(bestTarget);
      return;
    }
    if (story.phase === 'coach_lumia') {
      game.setCompassObjective(pos.fountain);
      return;
    }
    if (story.phase === 'boss_ready') {
      game.setCompassObjective(pos.boss);
      return;
    }
    game.setCompassObjective(null);
  };

  grimoire = new CurriculumPreviewUI(appRoot, {
    onOpenChanged() {
      syncModalPause();
    },
    onSoundSuccess() {
      game.playSpellSuccess();
    },
    onSoundClick() {
      game.playUiTick();
    },
    onRestartStory() {
      story.resetStory();
      if (cityReady) {
        game.spawnAtPrologue();
        syncCompassObjective();
        window.setTimeout(() => {
          if (story.phase === 'prologue_woods' && !story.isOpen()) {
            story.openPrologue();
          }
        }, 350);
      }
    },
    getMapSnapshot() {
      return cityReady ? game.getMapSnapshot() : null;
    },
  });

  const syncQuestBanner = () => {
    const lang = getLang();
    const lv = story.phase === 'prologue_woods' ? 0 : grimoire.pacing.collarLevel;
    questCollar.textContent =
      lv === 0
        ? lang === 'de'
          ? 'Halsband Lv. 0'
          : 'Collar Lv. 0'
        : `${pick(UI_STRINGS.collarLabel, lang)} Lv. ${lv} · ✦ ${grimoire.pacing.starlightSparks} · 💎 ${story.collectedShards.size}/3`;
    questText.textContent = pick(story.getObjectiveText(), lang);
    game.scaleMonstersForPower(story.getRecommendedMonsterPower());
    syncCompassObjective();
  };

  story = new StoryModalUI(appRoot, grimoire.pacing, {
    onOpenChanged() {
      syncModalPause();
    },
    onCollarEnchanted(level) {
      game.enchantCollar(level);
      syncQuestBanner();
    },
    onHatChanged(hatId) {
      game.setKittyHat(hatId);
    },
    onDummyCastVisual() {
      game.triggerDummyHitVisual();
    },
    onMonsterDefeated(monsterId, overkill) {
      game.defeatMonster(monsterId, overkill);
      syncQuestBanner();
    },
    onMiniBossHitVisual(shardId) {
      game.triggerMiniBossHitVisual(shardId);
    },
    onMiniBossDefeated(shardId) {
      game.defeatMiniBoss(shardId);
      syncQuestBanner();
    },
    onBossHitVisual() {
      game.triggerBossHitVisual();
    },
    onBossDefeated() {
      game.defeatBoss();
      syncQuestBanner();
    },
    onStoryReset() {
      if (cityReady) game.spawnAtPrologue();
    },
    onStoryUpdated() {
      syncQuestBanner();
      updateInteractButton();
    },
    onSoundSuccess() {
      game.playSpellSuccess();
    },
    onSoundClick() {
      game.playUiTick();
    },
  });

  const triggerInteraction = () => {
    const target = activeInteractable ?? game.getCurrentInteractable();
    if (!target || story.isOpen() || grimoire.isOpened()) return;

    if (target.kind === 'fairy') {
      story.openPrologue();
    } else if (target.kind === 'owl' || target.kind === 'shopkeeper') {
      story.openTeacher(
        target.teacherName ?? { de: 'Lehrer', en: 'Teacher' },
        target.teacherShop ?? { de: 'Citty', en: 'Citty' },
        false,
        target.preferredBranch,
      );
    } else if (target.kind === 'dummy') {
      story.openTeacher(
        target.teacherName ?? { de: 'Übungspuppe', en: 'Training Dummy' },
        target.teacherShop ?? { de: 'Citty', en: 'Citty' },
        true,
        target.preferredBranch,
      );
    } else if (target.kind === 'npc') {
      if (target.npcAction === 'hat-shop') {
        story.openHatShop();
      } else if (target.npcAction === 'teach') {
        story.openTeacher(
          target.teacherName ?? { de: 'Lehrer', en: 'Teacher' },
          target.teacherShop ?? { de: 'Citty', en: 'Citty' },
          false,
          target.preferredBranch,
        );
      } else if (target.npcAction === 'study-hub') {
        if (story.phase === 'coach_lumia' || (story.collectedShards.size >= 3 && !story.lumiaCoached)) {
          story.openCoachLumia();
        } else {
          story.openNpcChat(
            '🐾',
            target.teacherName ?? { de: 'Toby', en: 'Toby' },
            target.npcDialogue ?? { de: 'Wuff!', en: 'Woof!' },
          );
        }
      } else {
        story.openNpcChat(
          target.icon,
          target.teacherName ?? { de: 'Bewohner', en: 'Townsperson' },
          target.npcDialogue ?? { de: 'Hallo!', en: 'Hello!' },
        );
      }
    } else if (target.kind === 'monster' && target.monsterId && target.monsterName) {
      story.openMonsterBattle(target.monsterId, target.monsterName, target.monsterLife ?? 3);
    } else if (target.kind === 'miniboss' && target.shardId && target.monsterName) {
      story.openMiniBossBattle(target.shardId, target.monsterName);
    } else if (target.kind === 'boss') {
      story.openBossBattle();
    }
  };

  interactBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerInteraction();
  });

  const syncLangButtons = () => {
    const lang = getLang();
    btnGrimoire.textContent = `✦ ${pick(UI_STRINGS.grimoireBtn, lang)}`;
    btnLang.textContent = lang.toUpperCase();
    syncQuestBanner();
    updateInteractButton();
  };
  syncLangButtons();
  onLangChange(syncLangButtons);

  btnGrimoire.addEventListener('click', () => {
    if (story.isOpen()) return;
    if (grimoire.isOpened()) grimoire.close();
    else grimoire.open();
  });
  btnLang.addEventListener('click', () => toggleLang());

  window.addEventListener('keydown', (e) => {
    if (story.isOpen() || grimoire.isOpened()) return;
    if (e.code === 'KeyG') {
      e.preventDefault();
      grimoire.open();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (activeInteractable) {
        e.preventDefault();
        triggerInteraction();
      }
    }
  });

  btnMeow.addEventListener('click', () => game.meow());
  btnMute.addEventListener('click', () => {
    const muted = game.toggleMute();
    btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  });
  btnHome.addEventListener('click', () => {
    touchControls.reset();
    if (story.phase === 'prologue_woods' || story.phase === 'meet_ollie') {
      game.spawnAtPrologue();
    } else {
      game.resetPosition();
    }
    syncCompassObjective();
  });

  try {
    await game.init((loaded, total) => {
      const pct = Math.round((loaded / total) * 100);
      loadingBar.style.width = `${pct}%`;
      loadingStatus.textContent = `Loading Retro Fantasy models (${loaded}/${total})...`;
    });
    cityReady = true;

    // Restore saved story, collar, 3D hat & defeated shard guardians on returning visits!
    if (story.phase !== 'prologue_woods') {
      game.enchantCollar(Math.max(1, grimoire.pacing.collarLevel));
      game.setKittyHat(grimoire.pacing.equippedHat);
      game.syncSavedDefeats(story.collectedShards, story.phase === 'chapter1_complete');
      if (story.phase !== 'meet_ollie') {
        game.resetPosition();
      }
    }

    loadingOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    questBanner.classList.remove('hidden');
    controlsBar.classList.remove('hidden');
    touchControlsEl.classList.remove('hidden');
    syncQuestBanner();

    // Keep nearest-shard compass refreshed gently as kitty explores Midnight Citty
    window.setInterval(syncCompassObjective, 700);

    // Launch Prologue automatically only on a fresh story!
    window.setTimeout(() => {
      if (story.phase === 'prologue_woods' && !story.isOpen() && !grimoire.isOpened()) {
        story.openPrologue();
      }
    }, 550);
  } catch (err) {
    console.error(err);
    loadingStatus.textContent =
      'Failed to load 3D assets. Check the browser console for details.';
  }
}

void bootstrap();
