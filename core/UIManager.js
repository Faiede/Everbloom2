import { CHAPTERS, ABILITIES, ENDING_MESSAGE_LINES, PERSONAL_QUESTION_PLACEHOLDER } from '../data/config.js';
import { drawScratchedKittenPhoto } from './Materials.js';

export class UIManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.dialogueQueue = [];
    this.dialogueDone = null;
    this.dialogueOpen = false;
    this.toastTimer = null;
    this.endingTimers = [];
    this.activeTab = 'items';

    this.els = {
      mainMenu: document.getElementById('main-menu'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnChapters: document.getElementById('btn-chapters'),
      btnMenuSettings: document.getElementById('btn-menu-settings'),

      chapterCard: document.getElementById('chapter-card'),
      chapterCardNum: document.getElementById('chapter-card-num'),
      chapterCardTitle: document.getElementById('chapter-card-title'),
      chapterCardSub: document.getElementById('chapter-card-sub'),

      hud: document.getElementById('hud'),
      hearts: document.getElementById('hud-hearts'),
      energyFill: document.getElementById('hud-energy-fill'),
      stars: document.getElementById('hud-stars'),
      ribbons: document.getElementById('hud-ribbons'),
      memories: document.getElementById('hud-memories'),
      compassArrow: document.getElementById('compass-arrow'),
      compassLabel: document.getElementById('compass-label'),
      compassDist: document.getElementById('compass-dist'),
      bossBar: document.getElementById('boss-bar'),
      bossName: document.getElementById('boss-name'),
      bossPhase: document.getElementById('boss-phase'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      chapterLabel: document.getElementById('hud-chapter-label'),
      questText: document.getElementById('hud-quest-text'),
      toast: document.getElementById('hud-toast'),
      interactPrompt: document.getElementById('btn-interact-prompt'),
      interactLabel: document.getElementById('interact-label'),
      touchInteract: document.getElementById('touch-interact'),
      screenFlash: document.getElementById('screen-flash'),
      senseVignette: document.getElementById('sense-vignette'),

      dialogueBox: document.getElementById('dialogue-box'),
      dialogueSpeaker: document.getElementById('dialogue-speaker'),
      dialogueTag: document.getElementById('dialogue-tag'),
      dialogueText: document.getElementById('dialogue-text'),
      dialogueNext: document.getElementById('btn-dialogue-next'),

      artifactModal: document.getElementById('artifact-modal'),
      artifactTitle: document.getElementById('artifact-title'),
      artifactCanvas: document.getElementById('artifact-canvas'),
      artifactCaption: document.getElementById('artifact-caption'),

      bagModal: document.getElementById('bag-modal'),
      bagContent: document.getElementById('bag-content'),

      pauseMenu: document.getElementById('pause-menu'),
      pauseChapterInfo: document.getElementById('pause-chapter-info'),

      chaptersModal: document.getElementById('chapters-modal'),
      chaptersList: document.getElementById('chapters-list'),

      settingsModal: document.getElementById('settings-modal'),
      gameOverModal: document.getElementById('gameover-modal'),

      endingOverlay: document.getElementById('ending-overlay'),
      endingLetter: document.getElementById('ending-letter'),
      endingTitleBlock: document.getElementById('ending-title-block'),
      endingPlaceholder: document.getElementById('ending-question-placeholder'),
      endingQuestionText: document.getElementById('ending-question-text'),
      endingSkip: document.getElementById('btn-ending-skip'),
    };

    this.bindUI();
  }

  bindUI() {
    this.els.btnNewGame.addEventListener('click', () => this.cb.onNewGame());
    this.els.btnContinue.addEventListener('click', () => this.cb.onContinue());
    this.els.btnChapters.addEventListener('click', () => this.showChapters(this.cb.getSave()));
    this.els.btnMenuSettings.addEventListener('click', () => this.showSettings(this.cb.getSave().settings));

    document.getElementById('btn-hud-bag').addEventListener('click', () => this.cb.onToggleBag());
    document.getElementById('btn-hud-mute').addEventListener('click', () => this.cb.onToggleMute());
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.cb.onTogglePause());

    this.els.dialogueNext.addEventListener('click', () => this.advanceDialogue());
    this.els.dialogueBox.addEventListener('click', (e) => {
      if (e.target.id === 'dialogue-box' || e.target.closest('.dialogue-card')) {
        if (!e.target.closest('button')) this.advanceDialogue();
      }
    });

    const closeArtifact = () => {
      this.els.artifactModal.classList.add('hidden');
      this.els.artifactModal.classList.remove('active');
      if (this.artifactDone) {
        const fn = this.artifactDone;
        this.artifactDone = null;
        fn();
      }
    };
    document.getElementById('btn-artifact-close').addEventListener('click', closeArtifact);
    document.getElementById('btn-artifact-ok').addEventListener('click', closeArtifact);

    document.getElementById('btn-bag-close').addEventListener('click', () => this.hideBag());
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        this.activeTab = b.dataset.tab;
        this.renderBagTab(this.cb.getSave(), this.cb.getCurrentQuest());
      });
    });

    document.getElementById('btn-resume').addEventListener('click', () => this.cb.onResume());
    document.getElementById('btn-save-now').addEventListener('click', () => this.cb.onSaveNow());
    document.getElementById('btn-restart-cp').addEventListener('click', () => this.cb.onRespawn());
    document.getElementById('btn-pause-chapters').addEventListener('click', () => this.showChapters(this.cb.getSave()));
    document.getElementById('btn-pause-settings').addEventListener('click', () => this.showSettings(this.cb.getSave().settings));
    document.getElementById('btn-main-menu').addEventListener('click', () => this.cb.onReturnToMenu());

    document.getElementById('btn-chapters-close').addEventListener('click', () => this.hideModal(this.els.chaptersModal));
    document.getElementById('btn-unlock-all').addEventListener('click', () => {
      this.cb.onUnlockAllChapters();
      this.showChapters(this.cb.getSave());
    });

    document.getElementById('btn-settings-close').addEventListener('click', () => this.hideModal(this.els.settingsModal));

    const bindSetting = (id, key, transform = (v) => v) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const val = el.type === 'checkbox' ? el.checked : transform(el.value);
        this.cb.onSettingChange(key, val);
      });
      el.addEventListener('change', () => {
        const val = el.type === 'checkbox' ? el.checked : transform(el.value);
        this.cb.onSettingChange(key, val);
      });
    };
    bindSetting('set-volume', 'masterVolume', (v) => Number(v) / 100);
    bindSetting('set-music', 'musicVolume', (v) => Number(v) / 100);
    bindSetting('set-sfx', 'sfxVolume', (v) => Number(v) / 100);
    bindSetting('set-mute', 'muted');
    bindSetting('set-quality', 'quality');
    bindSetting('set-sens', 'sensitivity', (v) => Number(v) / 100);
    bindSetting('set-touch', 'touchMode');
    bindSetting('set-invert-y', 'invertY');

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.cb.onResetSave();
      this.hideModal(this.els.settingsModal);
    });

    document.getElementById('btn-retry-cp').addEventListener('click', () => this.cb.onRespawn());
    document.getElementById('btn-go-menu').addEventListener('click', () => this.cb.onReturnToMenu());

    document.getElementById('btn-ending-replay').addEventListener('click', () => this.playEndingSequence());
    document.getElementById('btn-ending-menu').addEventListener('click', () => this.cb.onReturnToMenu());
    this.els.endingSkip.addEventListener('click', () => this.revealAllEnding());
  }

  showModal(el) {
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('active'));
  }

  hideModal(el) {
    el.classList.remove('active');
    el.classList.add('hidden');
  }

  showMainMenu(hasSave) {
    this.dialogueQueue = [];
    this.dialogueDone = null;
    this.dialogueOpen = false;
    this.els.dialogueBox.classList.add('hidden');
    this.els.hud.classList.add('hidden');
    this.hideModal(this.els.pauseMenu);
    this.hideModal(this.els.gameOverModal);
    this.hideModal(this.els.endingOverlay);
    this.els.btnContinue.classList.toggle('hidden', !hasSave);
    this.showModal(this.els.mainMenu);
  }

  hideMainMenu() {
    this.hideModal(this.els.mainMenu);
    this.els.hud.classList.remove('hidden');
  }

  showChapterCard(chapterId, durationMs = 2600) {
    const ch = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
    this.els.chapterCardNum.textContent = ch.num;
    this.els.chapterCardTitle.textContent = ch.title;
    this.els.chapterCardSub.textContent = ch.subtitle;
    this.els.chapterLabel.textContent = ch.short;
    this.els.pauseChapterInfo.textContent = `${ch.num} — ${ch.title}`;
    this.showModal(this.els.chapterCard);
    setTimeout(() => {
      this.els.chapterCard.classList.remove('active');
      setTimeout(() => this.els.chapterCard.classList.add('hidden'), 450);
    }, durationMs);
  }

  updateHUD(state) {
    // Hearts
    let hHtml = '';
    for (let i = 0; i < state.maxHp; i++) {
      hHtml += i < state.hp ? '<span class="heart-full">♥</span>' : '<span class="heart-empty">♥</span>';
    }
    this.els.hearts.innerHTML = hHtml;
    this.els.energyFill.style.width = `${Math.max(0, Math.min(100, state.energy))}%`;
    this.els.stars.textContent = `✦ ${state.stars}`;
    this.els.ribbons.textContent = `♡ ${state.ribbons}`;
    this.els.memories.textContent = `◈ ${state.memoriesCount}`;
    this.els.questText.textContent = state.questText || '';

    // Cooldowns on desktop ability bar
    document.querySelectorAll('.ability-slot').forEach((slot) => {
      const ab = slot.dataset.ability;
      const cd = state.cooldowns[ab] || 0;
      const maxCd = ABILITIES[ab]?.cooldown || 1;
      const overlay = slot.querySelector('.ability-cd');
      if (overlay) {
        const pct = Math.max(0, Math.min(1, cd / maxCd));
        overlay.style.transform = `scaleY(${pct})`;
      }
      slot.classList.toggle('cooling', cd > 0.05);
    });

    this.els.senseVignette.classList.toggle('active', Boolean(state.senseActive));

    const muteBtn = document.getElementById('btn-hud-mute');
    if (muteBtn) muteBtn.textContent = state.muted ? '✕' : '♪';
  }

  updateCompass(label, dist, angleDeg) {
    if (!label) {
      this.els.compassLabel.textContent = 'Explore freely';
      this.els.compassDist.textContent = '';
      this.els.compassArrow.style.opacity = '0.3';
      return;
    }
    this.els.compassLabel.textContent = label;
    this.els.compassDist.textContent = dist != null ? `${Math.round(dist)}m` : '';
    this.els.compassArrow.style.opacity = '1';
    this.els.compassArrow.style.transform = `rotate(${angleDeg}deg)`;
  }

  updateBossBar(boss) {
    if (!boss || !boss.active || boss.defeated) {
      this.els.bossBar.classList.add('hidden');
      return;
    }
    this.els.bossBar.classList.remove('hidden');
    this.els.bossName.textContent = boss.name;
    this.els.bossPhase.textContent = boss.phaseLabel || '';
    const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
    this.els.bossHpFill.style.width = `${pct}%`;
  }

  setInteractPrompt(label) {
    if (label) {
      this.els.interactLabel.textContent = label;
      this.els.interactPrompt.classList.remove('hidden');
      this.els.touchInteract.classList.remove('hidden');
    } else {
      this.els.interactPrompt.classList.add('hidden');
      this.els.touchInteract.classList.add('hidden');
    }
  }

  showToast(msg, ms = 2800) {
    this.els.toast.textContent = msg;
    this.els.toast.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.els.toast.classList.add('hidden');
    }, ms);
  }

  flashScreen(color = 'rgba(255, 110, 140, 0.35)', ms = 180) {
    this.els.screenFlash.style.background = color;
    this.els.screenFlash.style.opacity = '1';
    setTimeout(() => {
      this.els.screenFlash.style.opacity = '0';
    }, ms);
  }

  showDialogue(lines, onDone) {
    if (!lines || lines.length === 0) {
      if (onDone) onDone();
      return;
    }
    this.dialogueQueue = [...lines];
    this.dialogueDone = onDone || null;
    this.dialogueOpen = true;
    this.els.dialogueBox.classList.remove('hidden');
    this.renderCurrentDialogue();
  }

  renderCurrentDialogue() {
    const line = this.dialogueQueue[0];
    if (!line) return;
    this.els.dialogueSpeaker.textContent = line.speaker || '';
    this.els.dialogueTag.textContent = line.tag || '';
    this.els.dialogueTag.classList.toggle('hidden', !line.tag);
    this.els.dialogueText.textContent = line.text;
    this.els.dialogueNext.textContent = this.dialogueQueue.length > 1 ? 'Next ▸' : 'Close ✓';
  }

  advanceDialogue() {
    if (!this.dialogueOpen) return;
    this.dialogueQueue.shift();
    if (this.dialogueQueue.length === 0) {
      this.dialogueOpen = false;
      this.els.dialogueBox.classList.add('hidden');
      const fn = this.dialogueDone;
      this.dialogueDone = null;
      if (fn) fn();
    } else {
      this.cb.onDialogueBlip();
      this.renderCurrentDialogue();
    }
  }

  showScratchedPhoto(title, caption, onDone) {
    this.els.artifactTitle.textContent = title;
    this.els.artifactCaption.textContent = caption;
    drawScratchedKittenPhoto(this.els.artifactCanvas);
    this.artifactDone = onDone || null;
    this.showModal(this.els.artifactModal);
  }

  showBag(save, questText) {
    this.renderBagTab(save, questText);
    this.showModal(this.els.bagModal);
  }

  hideBag() {
    this.hideModal(this.els.bagModal);
  }

  renderBagTab(save, questText) {
    const box = this.els.bagContent;
    if (this.activeTab === 'items') {
      const defaults = [
        { icon: '✦', title: 'Star Fragments', desc: `Collected: ${save.stars}. Warm glowing pieces from another sky.` },
        { icon: '♡', title: 'Keepsake Ribbons', desc: `Collected: ${save.ribbons}. Soft pastel & plum ribbons left along the path.` },
      ];
      const all = [...defaults, ...save.items];
      box.innerHTML = all.map((it) => `
        <div class="bag-entry">
          <div class="bag-entry-icon">${it.icon || '✦'}</div>
          <div>
            <div class="bag-entry-title">${it.title}</div>
            <div class="bag-entry-desc">${it.desc}</div>
          </div>
        </div>
      `).join('');
    } else if (this.activeTab === 'quests') {
      const ch = CHAPTERS.find((c) => c.id === save.chapter) || CHAPTERS[0];
      box.innerHTML = `
        <div class="bag-entry">
          <div class="bag-entry-icon">★</div>
          <div>
            <div class="bag-entry-title">Current — ${ch.num}: ${ch.title}</div>
            <div class="bag-entry-desc">${questText || 'Explore the world.'}</div>
          </div>
        </div>
        ${CHAPTERS.filter((c) => save.completedChapters.includes(c.id)).map((c) => `
          <div class="bag-entry">
            <div class="bag-entry-icon">✓</div>
            <div>
              <div class="bag-entry-title">${c.num}: ${c.title}</div>
              <div class="bag-entry-desc">Completed</div>
            </div>
          </div>
        `).join('')}
      `;
    } else if (this.activeTab === 'memories') {
      if (!save.memories.length) {
        box.innerHTML = '<div class="bag-empty">No memories gathered yet. Use Star Sense to spot hidden echoes.</div>';
        return;
      }
      box.innerHTML = save.memories.map((m) => `
        <div class="bag-entry">
          <div class="bag-entry-icon">◈</div>
          <div>
            <div class="bag-entry-title">${m.title}</div>
            <div class="bag-entry-desc">${m.text}</div>
          </div>
        </div>
      `).join('');
    } else if (this.activeTab === 'clues') {
      if (!save.clues.length) {
        box.innerHTML = '<div class="bag-empty">Talk to villagers and inspect secrets to collect clues about Ramens.</div>';
        return;
      }
      box.innerHTML = save.clues.map((c) => `
        <div class="bag-entry">
          <div class="bag-entry-icon">?</div>
          <div>
            <div class="bag-entry-title">${c.title}</div>
            <div class="bag-entry-desc">${c.text}</div>
          </div>
        </div>
      `).join('');
    }
  }

  showChapters(save) {
    this.els.chaptersList.innerHTML = CHAPTERS.map((ch) => {
      const unlocked = ch.id <= save.unlockedChapter;
      const done = save.completedChapters.includes(ch.id);
      return `
        <button class="chapter-row" data-ch="${ch.id}" type="button" ${unlocked ? '' : 'disabled'}>
          <div>
            <div class="chapter-row-title">${ch.num} — ${ch.title} ${done ? '♡' : ''}</div>
            <div class="chapter-row-desc">${unlocked ? ch.desc : 'Complete previous chapter to unlock'}</div>
          </div>
          <span>${unlocked ? '▸' : '🔒'}</span>
        </button>
      `;
    }).join('');

    this.els.chaptersList.querySelectorAll('.chapter-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = Number(btn.dataset.ch);
        this.hideModal(this.els.chaptersModal);
        this.hideModal(this.els.pauseMenu);
        this.cb.onSelectChapter(ch);
      });
    });

    this.showModal(this.els.chaptersModal);
  }

  showSettings(settings) {
    document.getElementById('set-volume').value = Math.round(settings.masterVolume * 100);
    document.getElementById('set-music').value = Math.round(settings.musicVolume * 100);
    document.getElementById('set-sfx').value = Math.round(settings.sfxVolume * 100);
    document.getElementById('set-mute').checked = settings.muted;
    document.getElementById('set-quality').value = settings.quality;
    document.getElementById('set-sens').value = Math.round(settings.sensitivity * 100);
    document.getElementById('set-touch').value = settings.touchMode;
    document.getElementById('set-invert-y').checked = settings.invertY;
    this.showModal(this.els.settingsModal);
  }

  showPause() { this.showModal(this.els.pauseMenu); }
  hidePause() { this.hideModal(this.els.pauseMenu); }
  showGameOver() { this.showModal(this.els.gameOverModal); }
  hideGameOver() { this.hideModal(this.els.gameOverModal); }

  clearEndingTimers() {
    this.endingTimers.forEach((t) => clearTimeout(t));
    this.endingTimers = [];
  }

  playEndingSequence() {
    this.clearEndingTimers();
    this.els.hud.classList.add('hidden');
    this.els.endingLetter.innerHTML = '';
    this.els.endingTitleBlock.classList.add('hidden');
    this.els.endingPlaceholder.classList.add('hidden');
    this.els.endingQuestionText.textContent = PERSONAL_QUESTION_PLACEHOLDER;
    this.els.endingSkip.classList.remove('hidden');
    this.showModal(this.els.endingOverlay);

    const lineEls = ENDING_MESSAGE_LINES.map((item) => {
      const p = document.createElement('p');
      p.className = `ending-line ${item.cls}`;
      p.textContent = item.text;
      this.els.endingLetter.appendChild(p);
      return p;
    });

    let t = 900;
    lineEls.forEach((el, idx) => {
      this.endingTimers.push(setTimeout(() => {
        el.classList.add('shown');
      }, t));
      t += idx === 1 ? 4200 : 2500;
    });

    this.endingTimers.push(setTimeout(() => {
      this.els.endingTitleBlock.classList.remove('hidden');
    }, t + 600));

    this.endingTimers.push(setTimeout(() => {
      this.els.endingPlaceholder.classList.remove('hidden');
      this.els.endingSkip.classList.add('hidden');
    }, t + 3200));
  }

  revealAllEnding() {
    this.clearEndingTimers();
    this.els.endingLetter.querySelectorAll('.ending-line').forEach((el) => el.classList.add('shown'));
    this.els.endingTitleBlock.classList.remove('hidden');
    this.els.endingPlaceholder.classList.remove('hidden');
    this.els.endingSkip.classList.add('hidden');
  }
}
