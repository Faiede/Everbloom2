import * as THREE from 'three';
import { SaveSystem } from '../core/SaveSystem.js';
import { AudioEngine } from '../core/AudioEngine.js';
import { InputManager } from '../core/InputManager.js';
import { ParticleSystem } from '../core/ParticleSystem.js';
import { UIManager } from '../core/UIManager.js';
import { Player } from '../entities/Player.js';
import { ABILITIES } from '../data/config.js';
import { Chapter1 } from '../chapters/Chapter1.js';
import { Chapter2 } from '../chapters/Chapter2.js';
import { Chapter3 } from '../chapters/Chapter3.js';
import { Chapter4 } from '../chapters/Chapter4.js';
import { Chapter5 } from '../chapters/Chapter5.js';

export class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.save = new SaveSystem();
    this.audio = new AudioEngine();
    this.audio.updateSettings(this.save.data.settings);

    this.input = new InputManager(canvas);
    this.input.sensitivity = this.save.data.settings.sensitivity;
    this.input.invertY = this.save.data.settings.invertY;
    this.input.applyTouchMode(this.save.data.settings.touchMode);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 180);

    // Lighting
    this.ambientLight = new THREE.AmbientLight(0xfff4fa, 0.85);
    this.hemiLight = new THREE.HemisphereLight(0xffeaf6, 0x7b6a94, 0.45);
    this.sunLight = new THREE.DirectionalLight(0xfff2d8, 1.3);
    this.sunLight.position.set(14, 24, 16);
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    const sc = 24;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.ambientLight, this.hemiLight, this.sunLight, this.sunLight.target);

    this.particles = new ParticleSystem(this.scene, 300);
    this.player = new Player(this.scene, this.particles, this.audio);

    this.projectiles = [];
    this.enemyBolts = [];
    this.burstRings = [];

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover' | 'ending'
    this.currentChapter = null;
    this.nearestInteract = null;

    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDist = 9.2;
    this.shakeTime = 0;
    this.shakeStrength = 0;
    this.endingTimer = 0;
    this.endingRamens = null;

    this.ui = new UIManager({
      onNewGame: () => this.startNewGame(),
      onContinue: () => this.continueGame(),
      onSelectChapter: (ch) => this.loadChapter(ch, true),
      onToggleBag: () => this.toggleBag(),
      onToggleMute: () => this.toggleMute(),
      onTogglePause: () => this.togglePause(),
      onResume: () => this.resumeGame(),
      onSaveNow: () => {
        this.save.data.checkpoint = { x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z };
        this.save.save();
        this.ui.showToast('Journey saved! ♡');
      },
      onRespawn: () => this.respawn(),
      onReturnToMenu: () => this.returnToMenu(),
      onUnlockAllChapters: () => {
        this.save.data.unlockedChapter = 5;
        this.save.save();
        this.ui.showToast('All 5 chapters unlocked ✦');
      },
      onSettingChange: (key, val) => this.applySetting(key, val),
      onResetSave: () => {
        this.save.reset();
        this.ui.showToast('Saved progress cleared.');
        if (this.mode === 'menu') this.ui.showMainMenu(false);
      },
      onDialogueBlip: () => this.audio.playSfx('talk'),
      getSave: () => this.save.data,
      getCurrentQuest: () => this.currentChapter?.questText || '',
    });

    this.applyQuality(this.save.data.settings.quality);
    window.addEventListener('resize', () => this.handleResize());
    this.handleResize();

    // Load Chapter 1 live behind the main menu!
    this.loadChapter(1, false, true);
    this.ui.showMainMenu(this.save.hasSave());

    this.lastTime = performance.now();
    this.totalTime = 0;
    requestAnimationFrame((t) => this.loop(t));
  }

  handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  applyQuality(q) {
    const dpr = window.devicePixelRatio || 1;
    if (q === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
    } else if (q === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(512, 512);
    }
  }

  applySetting(key, val) {
    this.save.data.settings[key] = val;
    this.save.save();
    if (key === 'quality') this.applyQuality(val);
    if (key === 'sensitivity') this.input.sensitivity = val;
    if (key === 'invertY') this.input.invertY = val;
    if (key === 'touchMode') this.input.applyTouchMode(val);
    this.audio.updateSettings(this.save.data.settings);
  }

  setLighting(ambientColor, ambientInt, sunColor, sunInt) {
    this.ambientLight.color.setHex(ambientColor);
    this.ambientLight.intensity = ambientInt;
    this.sunLight.color.setHex(sunColor);
    this.sunLight.intensity = sunInt;
  }

  clearProjectiles() {
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const b of this.enemyBolts) this.scene.remove(b.mesh);
    for (const r of this.burstRings) this.scene.remove(r.mesh);
    this.projectiles = [];
    this.enemyBolts = [];
    this.burstRings = [];
  }

  loadChapter(id, showCard = true, isMenuBg = false) {
    this.clearProjectiles();
    if (this.currentChapter) {
      this.currentChapter.dispose();
      this.currentChapter = null;
    }

    const classes = { 1: Chapter1, 2: Chapter2, 3: Chapter3, 4: Chapter4, 5: Chapter5 };
    const C = classes[id] || Chapter1;
    this.currentChapter = new C(this);

    const pCount = this.save.data.settings.quality === 'low' ? 75 : this.save.data.settings.quality === 'high' ? 210 : 135;
    this.particles.setAmbientMode(this.currentChapter.ambientMode, pCount);

    this.player.setPosition(this.currentChapter.spawn.x, this.currentChapter.spawn.y, this.currentChapter.spawn.z, Math.PI);
    this.player.setCheckpoint(this.currentChapter.spawn.x, this.currentChapter.spawn.y, this.currentChapter.spawn.z);
    this.player.hp = this.player.maxHp;
    this.player.energy = 100;
    this.camYaw = 0;
    this.camPitch = 0.4;

    if (!isMenuBg) {
      this.save.data.chapter = id;
      this.save.unlockChapter(id);
      this.save.save();
      this.mode = 'playing';
      this.ui.hideMainMenu();
      this.ui.hidePause();
      this.ui.hideGameOver();
      this.ui.hideModal(this.ui.els.endingOverlay);
      this.audio.unlock();
      this.audio.setMusicTheme(this.currentChapter.musicTheme);
      if (showCard) this.ui.showChapterCard(id);
    } else {
      this.audio.setMusicTheme('menu');
    }
  }

  startNewGame() {
    this.audio.unlock();
    this.save.reset();
    this.loadChapter(1, true, false);
  }

  continueGame() {
    this.audio.unlock();
    const ch = this.save.data.chapter || 1;
    this.loadChapter(ch, true, false);
  }

  toggleMute() {
    this.applySetting('muted', !this.save.data.settings.muted);
  }

  toggleBag() {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    if (this.ui.els.bagModal.classList.contains('hidden')) {
      this.ui.showBag(this.save.data, this.currentChapter?.questText);
    } else {
      this.ui.hideBag();
    }
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.ui.showPause();
    } else if (this.mode === 'paused') {
      this.resumeGame();
    }
  }

  resumeGame() {
    this.mode = 'playing';
    this.ui.hidePause();
    this.input.clearQueues();
  }

  respawn() {
    this.player.respawnAtCheckpoint();
    this.ui.hideGameOver();
    this.ui.hidePause();
    this.mode = 'playing';
    if (this.currentChapter?.activeBoss && !this.currentChapter.activeBoss.defeated) {
      this.currentChapter.activeBoss.hp = this.currentChapter.activeBoss.maxHp;
    }
  }

  returnToMenu() {
    this.ui.clearEndingTimers();
    this.ui.hideBag();
    this.ui.hidePause();
    this.ui.hideGameOver();
    this.mode = 'menu';
    this.loadChapter(1, false, true);
    this.ui.showMainMenu(this.save.hasSave());
  }

  startChristmasEnding(ramensObj) {
    this.mode = 'ending';
    this.endingTimer = 0;
    this.endingRamens = ramensObj;
    this.player.setPosition(-0.7, 1.5, -34.2, 0.35);
    if (ramensObj) {
      ramensObj.position.set(0.7, 1.5, -34.2);
      ramensObj.rotation.y = -0.35;
    }
    this.setLighting(0xffd9ea, 0.9, 0xffe4b8, 1.45);
    this.scene.background = new THREE.Color(0x1f193c);
    this.scene.fog = new THREE.Fog(0x2a2050, 22, 95);
    this.particles.setAmbientMode('snow', 280);
    this.audio.setMusicTheme('ending');
    this.ui.playEndingSequence();
  }

  shake(strength = 0.25, duration = 0.22) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  castAbility(ab) {
    if (this.ui.dialogueOpen || !this.player.canCast(ab)) return;
    this.player.spendAbility(ab);

    if (ab === 'bolt') {
      this.audio.playSfx('bolt');
      // Soft auto-aim toward closest active enemy within 18m
      let dir = new THREE.Vector3(Math.sin(this.player.facing), 0, Math.cos(this.player.facing));
      let bestD = 18;
      for (const e of this.currentChapter.enemies) {
        if (!e.active || e.defeated || e.chaseOnly) continue;
        const d = Math.hypot(e.pos.x - this.player.pos.x, e.pos.z - this.player.pos.z);
        if (d < bestD) {
          bestD = d;
          dir.set(e.pos.x - this.player.pos.x, 0, e.pos.z - this.player.pos.z).normalize();
          this.player.facing = Math.atan2(dir.x, dir.z);
        }
      }
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshBasicMaterial({ color: ABILITIES.bolt.color })
      );
      mesh.position.set(this.player.pos.x, this.player.pos.y + 0.95, this.player.pos.z);
      this.scene.add(mesh);
      this.projectiles.push({ mesh, dir, speed: 22, life: 1.5, dmg: 2 });
      this.particles.emitBurst(mesh.position, 0xffe484, 8, 2.5, 0.3, 0);
    } else if (ab === 'dash') {
      this.player.startDash();
    } else if (ab === 'shield') {
      this.player.activateShield();
    } else if (ab === 'burst') {
      this.audio.playSfx('burst');
      this.shake(0.32, 0.25);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 1.35, 28),
        new THREE.MeshBasicMaterial({ color: 0xff9ec7, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(this.player.pos.x, this.player.pos.y + 0.25, this.player.pos.z);
      this.scene.add(ring);
      this.burstRings.push({ mesh: ring, t: 0, maxT: 0.52 });
      this.particles.emitBurst(this.player.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xffa6d0, 32, 8.5, 0.65, -0.5);

      for (const e of this.currentChapter.enemies) {
        if (!e.active || e.defeated) continue;
        const d = Math.hypot(e.pos.x - this.player.pos.x, e.pos.z - this.player.pos.z);
        if (d < 6.8) {
          e.takeDamage(4, this.particles, this.audio);
        }
      }
      if (this.currentChapter.onBoltHit) {
        this.currentChapter.onBoltHit(this.player.pos);
      }
    } else if (ab === 'sense') {
      this.player.activateSense();
      this.ui.showToast('Star Sense pulsing... secrets glow brightly ✦');
      if (this.currentChapter) {
        for (const m of this.currentChapter.secretHighlights) {
          this.particles.emitBurst(m.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xb4ffd8, 12, 2.8, 0.9, 0.4);
        }
      }
    }
  }

  spawnEnemyBolt(origin, dir, dmg = 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5a8a })
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.enemyBolts.push({ mesh, dir: dir.clone().normalize(), speed: 9.5, life: 3.2, dmg });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.dir, p.speed * dt);
      p.mesh.rotation.y += dt * 10;
      let remove = p.life <= 0;

      if (!remove && this.currentChapter) {
        if (this.currentChapter.onBoltHit(p.mesh.position)) {
          remove = true;
        }
        for (const e of this.currentChapter.enemies) {
          if (!e.active || e.defeated) continue;
          const d = Math.hypot(e.pos.x - p.mesh.position.x, e.pos.z - p.mesh.position.z);
          if (d < e.radius + 0.55) {
            e.takeDamage(p.dmg, this.particles, this.audio);
            this.shake(0.14, 0.1);
            remove = true;
            break;
          }
        }
      }
      if (remove) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.enemyBolts.length - 1; i >= 0; i--) {
      const b = this.enemyBolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.dir, b.speed * dt);
      let remove = b.life <= 0;
      const dp = Math.hypot(b.mesh.position.x - this.player.pos.x, b.mesh.position.z - this.player.pos.z);
      if (dp < 0.85 && Math.abs(b.mesh.position.y - (this.player.pos.y + 0.8)) < 1.3) {
        if (this.player.takeDamage(b.dmg)) {
          this.ui.flashScreen('rgba(255, 90, 128, 0.42)', 200);
          this.shake(0.28, 0.22);
        }
        remove = true;
      }
      if (remove) {
        this.scene.remove(b.mesh);
        this.enemyBolts.splice(i, 1);
      }
    }

    for (let i = this.burstRings.length - 1; i >= 0; i--) {
      const r = this.burstRings[i];
      r.t += dt;
      const k = r.t / r.maxT;
      const s = 1 + k * 6.5;
      r.mesh.scale.set(s, s, 1);
      r.mesh.material.opacity = Math.max(0, 1 - k);
      if (r.t >= r.maxT) {
        this.scene.remove(r.mesh);
        this.burstRings.splice(i, 1);
      }
    }
  }

  updateNearestInteract() {
    this.nearestInteract = null;
    if (!this.currentChapter || this.ui.dialogueOpen) {
      this.ui.setInteractPrompt(null);
      return;
    }
    let bestD = Infinity;
    for (const it of this.currentChapter.interactables) {
      if (!it.active) continue;
      const d = Math.hypot(this.player.pos.x - it.x, this.player.pos.z - it.z);
      if (d < it.radius && d < bestD && Math.abs(this.player.pos.y - it.y) < 3.0) {
        bestD = d;
        this.nearestInteract = it;
      }
    }
    this.ui.setInteractPrompt(this.nearestInteract ? this.nearestInteract.label : null);
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.totalTime += dt;

    if (this.mode === 'menu') {
      // Orbit gently around Izzy in the sunlit flower meadow, framed beside the menu card
      const a = this.totalTime * 0.22;
      this.camera.position.set(
        this.player.pos.x + Math.sin(a) * 6.8,
        this.player.pos.y + 3.0,
        this.player.pos.z + Math.cos(a) * 6.8
      );
      this.camera.lookAt(this.player.pos.x - 1.4, this.player.pos.y + 1.0, this.player.pos.z);
      this.player.animate(dt, 0);
      this.particles.update(dt, this.totalTime, this.player.pos);
      if (this.currentChapter) this.currentChapter.update(dt, this.totalTime, this.player);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.mode === 'ending') {
      this.endingTimer += dt;
      // Slow emotional camera pullback framing Izzy, Ramens & Two Stars above the bottom letter
      const pull = Math.min(1, this.endingTimer / 22);
      const dist = THREE.MathUtils.lerp(7.0, 13.8, pull);
      const height = THREE.MathUtils.lerp(2.4, 4.6, pull);
      const sway = Math.sin(this.endingTimer * 0.14) * 1.1;
      this.camera.position.set(sway, 1.5 + height, -34.2 + dist);
      this.camera.lookAt(0, 1.25, -35.6);
      this.player.animate(dt, 0);
      this.particles.update(dt, this.totalTime, new THREE.Vector3(0, 3, -34));
      if (this.currentChapter) {
        this.currentChapter.shrine.starA.rotation.y += dt;
        this.currentChapter.shrine.starB.rotation.y -= dt;
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.input.consumePause()) this.togglePause();
    if (this.input.consumeBag()) this.toggleBag();

    if (this.mode === 'playing') {
      const cam = this.input.consumeCamDelta();
      this.camYaw -= cam.dx;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + cam.dy, 0.16, 1.1);

      if (!this.ui.dialogueOpen) {
        const ab = this.input.consumeAbility();
        if (ab) this.castAbility(ab);

        this.player.update(dt, this.input, this.camYaw, this.currentChapter);

        if (this.input.consumeInteract() && this.nearestInteract) {
          this.nearestInteract.onInteract();
        }
      } else {
        this.input.clearQueues();
        this.player.animate(dt, 0);
      }

      if (this.currentChapter) {
        this.currentChapter.update(dt, this.totalTime, this.player);
        for (const e of this.currentChapter.enemies) {
          e.update(
            dt,
            this.player.pos,
            this.currentChapter,
            (o, d, dmg) => this.spawnEnemyBolt(o, d, dmg),
            (dmg) => {
              if (this.player.takeDamage(dmg)) {
                this.ui.flashScreen('rgba(255, 90, 128, 0.44)', 220);
                this.shake(0.32, 0.22);
                if (this.player.hp <= 0) {
                  this.mode = 'gameover';
                  this.ui.showGameOver();
                }
              }
            }
          );
        }
      }

      this.updateProjectiles(dt);
      this.updateNearestInteract();
      this.particles.update(dt, this.totalTime, this.player.pos);

      // Update directional light frustum around player for crisp mobile shadows
      this.sunLight.position.set(this.player.pos.x + 14, this.player.pos.y + 24, this.player.pos.z + 16);
      this.sunLight.target.position.copy(this.player.pos);

      // Smooth third-person spring camera + shake
      const targetPos = new THREE.Vector3(
        this.player.pos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
        this.player.pos.y + 1.8 + Math.sin(this.camPitch) * this.camDist,
        this.player.pos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist
      );
      this.camera.position.lerp(targetPos, Math.min(1, dt * 10));
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        this.camera.position.x += (Math.random() - 0.5) * this.shakeStrength;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeStrength;
      }
      this.camera.lookAt(this.player.pos.x, this.player.pos.y + 1.25, this.player.pos.z);

      // HUD + Compass + Boss Bar
      this.ui.updateHUD({
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        energy: this.player.energy,
        stars: this.save.data.stars,
        ribbons: this.save.data.ribbons,
        memoriesCount: this.save.data.memories.length,
        questText: this.currentChapter?.questText || '',
        cooldowns: this.player.cooldowns,
        senseActive: this.player.senseTimer > 0,
        muted: this.save.data.settings.muted,
      });

      if (this.currentChapter?.objectivePos) {
        const dx = this.currentChapter.objectivePos.x - this.player.pos.x;
        const dz = this.currentChapter.objectivePos.z - this.player.pos.z;
        const dist = Math.hypot(dx, dz);
        const worldAngle = Math.atan2(-dx, -dz);
        const relDeg = ((this.camYaw - worldAngle) * 180) / Math.PI;
        this.ui.updateCompass(this.currentChapter.objectiveLabel, dist, relDeg);
      } else {
        this.ui.updateCompass('', null, 0);
      }
      this.ui.updateBossBar(this.currentChapter?.activeBoss || null);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
