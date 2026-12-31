import './style.css';
import type * as THREE from 'three';
import { createAutoUpdateController } from './game/autoUpdate';
import { recordPlayEvent } from './game/telemetry';
import { CittyGame, InteractableTarget } from './game/game';
import type { CodeLockId, ShardId } from './game/creatures';
import { TouchControls } from './game/touch';
import { getLang, onLangChange, pick, toggleLang, UI_STRINGS } from './i18n/strings';
import { CURRICULUM_SPELLS } from './math/curriculum';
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
  const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement | null;

  let speechTimer = 0;
  let activeInteractable: InteractableTarget | null = null;
  let cityReady = false;
  let story!: StoryModalUI;
  let grimoire!: CurriculumPreviewUI;

  // Auto-update checker: detects fresh deployments via `./version.json` and cache-busts mobile browsers!
  let updateBanner: HTMLButtonElement | null = null;
  const showUpdateBanner = (applyUpdate: () => void, autoApplying: boolean) => {
    if (!updateBanner) {
      updateBanner = document.createElement('button');
      updateBanner.type = 'button';
      updateBanner.className = 'update-banner-btn';
      appRoot.appendChild(updateBanner);
    }
    const lang = getLang();
    updateBanner.textContent = autoApplying
      ? lang === 'de'
        ? '✨ Neue Version gefunden — aktualisiere…'
        : '✨ New version found — updating…'
      : lang === 'de'
        ? '✨ Neue Version verfügbar — Tippen zum Aktualisieren!'
        : '✨ New version available — Tap to update!';
    updateBanner.onclick = () => applyUpdate();
  };

  const appVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
  recordPlayEvent({
    type: 'session_start',
    lang: getLang(),
    isTouch: window.matchMedia?.('(pointer: coarse)')?.matches ?? false,
    viewportW: window.innerWidth,
    viewportH: window.innerHeight,
    appVersion,
  });

  const autoUpdate = createAutoUpdateController({
    currentVersion: appVersion,
    isBusy: () => Boolean(story?.isOpen() || grimoire?.isOpened()),
    onUpdateReady: (_ver, applyUpdate, autoApplying) => {
      showUpdateBanner(applyUpdate, autoApplying);
    },
  });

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
    else autoUpdate.notifyIdle();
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
    if (story.phase === 'ch2_intro' || story.phase === 'ch2_break_codes') {
      const lockIds: CodeLockId[] = ['north', 'docks', 'west'];
      let bestTarget: THREE.Vector3 | null = null;
      let bestDist = Infinity;
      for (const lid of lockIds) {
        if (story.brokenCodeLocks.has(lid)) continue;
        const target = pos.codeLocks[lid];
        if (!target) continue;
        const d = pos.kitty.distanceTo(target);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = target;
        }
      }
      game.setCompassObjective(bestTarget ?? pos.chapter2Boss);
      return;
    }
    if (story.phase === 'ch2_boss_ready') {
      game.setCompassObjective(pos.chapter2Boss);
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
    onJumpChapter(preset) {
      story.jumpToChapter(preset);
    },
    onGradeRangeChanged() {
      syncQuestBanner();
    },
    getMapSnapshot() {
      return cityReady ? game.getMapSnapshot(story.currentChapter) : null;
    },
  });

  const syncQuestBanner = () => {
    const lang = getLang();
    const lv = story.phase === 'prologue_woods' ? 0 : grimoire.pacing.collarLevel;
    const chapProgress =
      story.currentChapter === 2
        ? `🔐 ${story.brokenCodeLocks.size}/3`
        : `💎 ${story.collectedShards.size}/3`;
    questCollar.textContent =
      lv === 0
        ? lang === 'de'
          ? 'Halsband Lv. 0'
          : 'Collar Lv. 0'
        : `${pick(UI_STRINGS.collarLabel, lang)} Lv. ${lv} · ✦ ${grimoire.pacing.starlightSparks} · ${chapProgress}`;
    questText.textContent = pick(story.getObjectiveText(), lang);

    // Allow clicking the quest banner when Chapter 1 is done to launch Chapter 2 right away!
    if (story.phase === 'chapter1_complete') {
      questBanner.classList.add('clickable');
    } else {
      questBanner.classList.remove('clickable');
    }

    game.scaleMonstersForTracks(grimoire.pacing.getTrackPowerMap(CURRICULUM_SPELLS));
    syncCompassObjective();
  };

  questBanner.addEventListener('click', () => {
    if (story.phase === 'chapter1_complete' && !story.isOpen() && !grimoire.isOpened()) {
      story.startChapter2();
    }
  });

  story = new StoryModalUI(appRoot, grimoire.pacing, {
    onOpenChanged() {
      syncModalPause();
    },
    onCollarEnchanted(level) {
      game.enchantCollar(level);
      syncQuestBanner();
    },
    onAppearanceChanged(look) {
      game.setKittyAppearance(look);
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
    onChapter2Started() {
      if (cityReady) {
        game.activateChapter2(story.brokenCodeLocks, false, true);
        game.scaleMonstersForTracks(grimoire.pacing.getTrackPowerMap(CURRICULUM_SPELLS));
      }
      syncQuestBanner();
    },
    onCodeLockBroken(lockId, totalBroken) {
      game.breakCodeLockVisual(lockId, totalBroken);
      syncQuestBanner();
    },
    onChapter2BossHitVisual() {
      game.triggerChapter2BossHitVisual();
    },
    onChapter2BossDefeated() {
      game.defeatChapter2Boss();
      syncQuestBanner();
    },
    onStoryReset() {
      if (cityReady) game.spawnAtPrologue();
    },
    onChapterJumped(preset) {
      if (!cityReady) return;
      if (preset === 'ch1_start') {
        game.spawnAtPrologue();
        window.setTimeout(() => {
          if (story.phase === 'prologue_woods' && !story.isOpen()) story.openPrologue();
        }, 350);
      } else if (preset === 'ch1_boss') {
        game.spawnAtPrologue();
        game.enchantCollar(Math.max(1, grimoire.pacing.collarLevel));
        game.setKittyAppearance(grimoire.pacing.getAppearance());
        game.syncSavedDefeats(story.collectedShards, false);
        game.resetPosition();
      } else {
        // ch2_start or ch2_boss -> teleport to Citadel Square with Chapter 2 active!
        game.resetPosition();
        game.setKittyAppearance(grimoire.pacing.getAppearance());
      }
      syncQuestBanner();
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
        story.openBoutique('hat');
      } else if (target.npcAction === 'teach') {
        story.openTeacher(
          target.teacherName ?? { de: 'Lehrer', en: 'Teacher' },
          target.teacherShop ?? { de: 'Citty', en: 'Citty' },
          false,
          target.preferredBranch,
        );
      } else if (target.npcAction === 'study-hub') {
        if (story.phase === 'coach_lumia' || (story.collectedShards.size >= 3 && !story.lumiaCoached && story.currentChapter === 1)) {
          story.openCoachLumia();
        } else {
          story.openNpcChat(
            '🐾',
            target.teacherName ?? { de: 'Toby', en: 'Toby' },
            story.currentChapter === 2
              ? {
                  de: 'Wuff! Halte durch — knacke alle 3 Runen-Codeschlösser, besiege 3 Monster und befreie Lumia aus Umbras Käfig im Alten Friedhof!',
                  en: 'Woof! Stay brave — crack all 3 Arcane Code-Locks, defeat 3 monsters, and rescue Lumia from Umbra’s cage in the Old Graveyard!',
                }
              : (target.npcDialogue ?? { de: 'Wuff!', en: 'Woof!' }),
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
      story.openMonsterBattle(
        target.monsterId,
        target.monsterName,
        target.monsterLife ?? 3,
        target.monsterArchetype,
      );
    } else if (target.kind === 'miniboss' && target.shardId && target.monsterName) {
      story.openMiniBossBattle(target.shardId, target.monsterName);
    } else if (target.kind === 'codelock' && target.lockId && target.monsterName) {
      story.openCodeLock(target.lockId, target.monsterName);
    } else if (target.kind === 'boss') {
      story.openBossBattle();
    } else if (target.kind === 'boss2') {
      story.openChapter2BossBattle();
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

  if (btnFullscreen) {
    type WebkitFullscreenDoc = Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    type WebkitFullscreenEl = HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const fsDoc = document as WebkitFullscreenDoc;
    const fsTarget = appRoot as WebkitFullscreenEl;
    const fsRoot = document.documentElement as WebkitFullscreenEl;

    const isFullscreenNow = (): boolean =>
      Boolean(document.fullscreenElement || fsDoc.webkitFullscreenElement);

    const syncFullscreenBtn = () => {
      const active = isFullscreenNow();
      btnFullscreen.classList.toggle('active', active);
      btnFullscreen.textContent = active ? '⤡' : '⛶';
      const lang = getLang();
      btnFullscreen.title = active
        ? lang === 'de'
          ? 'Vollbild beenden'
          : 'Exit Fullscreen'
        : lang === 'de'
          ? 'Vollbild'
          : 'Fullscreen';
      // Ensure Three.js canvas & layout sync immediately on fullscreen entry/exit
      window.dispatchEvent(new Event('resize'));
    };

    document.addEventListener('fullscreenchange', syncFullscreenBtn);
    document.addEventListener('webkitfullscreenchange', syncFullscreenBtn);
    onLangChange(syncFullscreenBtn);
    syncFullscreenBtn();

    btnFullscreen.addEventListener('click', async () => {
      const lang = getLang();
      try {
        if (isFullscreenNow()) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (fsDoc.webkitExitFullscreen) await fsDoc.webkitExitFullscreen();
          return;
        }
        const el =
          typeof fsTarget.requestFullscreen === 'function' ||
          typeof fsTarget.webkitRequestFullscreen === 'function'
            ? fsTarget
            : fsRoot;
        if (typeof el.requestFullscreen === 'function') {
          await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
          return;
        }
        if (typeof el.webkitRequestFullscreen === 'function') {
          await el.webkitRequestFullscreen();
          return;
        }
      } catch {
        // Fall through to iOS / unsupported hint below
      }
      const isStandalone =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      keeperSpeaker.textContent = lang === 'de' ? '📱 Vollbild-Tipp' : '📱 Fullscreen Tip';
      keeperText.textContent = isStandalone
        ? lang === 'de'
          ? 'Du spielst bereits im Vollbild-App-Modus!'
          : 'You are already playing in full-screen app mode!'
        : lang === 'de'
          ? 'Auf dem iPhone: Tippe unten in Safari auf Teilen (□↑) → „Zum Home-Bildschirm“, dann startet Citty im echten Vollbild!'
          : 'On iPhone Safari: tap Share (□↑) → “Add to Home Screen” to launch Citty in true full-screen!';
      keeperToast.classList.add('visible');
      window.clearTimeout(speechTimer);
      speechTimer = window.setTimeout(() => {
        keeperToast.classList.remove('visible');
      }, 6000);
    });
  }

  try {
    await game.init((loaded, total) => {
      const pct = Math.round((loaded / total) * 100);
      loadingBar.style.width = `${pct}%`;
      loadingStatus.textContent = `Loading Retro Fantasy models (${loaded}/${total})...`;
    });
    cityReady = true;

    // Restore saved chapter, collar, full 3D appearance & world state on returning visits!
    if (story.phase !== 'prologue_woods') {
      game.enchantCollar(Math.max(1, grimoire.pacing.collarLevel));
      game.setKittyAppearance(grimoire.pacing.getAppearance());
      if (story.currentChapter === 2) {
        game.activateChapter2(
          story.brokenCodeLocks,
          story.phase === 'chapter2_complete',
          false,
        );
      } else {
        game.syncSavedDefeats(story.collectedShards, story.phase === 'chapter1_complete');
      }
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

    window.setInterval(syncCompassObjective, 700);

    window.setTimeout(() => {
      if (story.phase === 'prologue_woods' && !story.isOpen() && !grimoire.isOpened()) {
        story.openPrologue();
      } else if (story.phase === 'ch2_intro' && !story.isOpen() && !grimoire.isOpened()) {
        story.startChapter2();
      }
    }, 550);
  } catch (err) {
    console.error(err);
    loadingStatus.textContent =
      'Failed to load 3D assets. Check the browser console for details.';
  }
}

void bootstrap();
