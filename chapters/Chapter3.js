import * as THREE from 'three';
import { ChapterBase } from './ChapterBase.js';
import { getGrassTexture } from '../core/Materials.js';
import { createTree, createLamp, stdMat } from '../entities/WorldObjects.js';
import { createRamensModel } from '../entities/CharacterModels.js';
import { DIALOGUES } from '../data/dialogues.js';

export class Chapter3 extends ChapterBase {
  constructor(engine) {
    super(3, engine);
    this.musicTheme = 'woods';
    this.ambientMode = 'fireflies';
    this.boundsRadius = 40;
    this.spawn.set(0, 0, 26);

    this.crystalsLit = 0;
    this.gateOpen = false;
    this.chaseTriggered = false;
    this.bossStarted = false;
    this.bossDefeated = false;
    this.shiftingWallOffset = 0;

    this.build();
  }

  build() {
    // Darker, mysterious, slightly creepy lavender-indigo forest
    this.setSky(0x1b2038, 0x222640, 14, 52, 0x7a85b8, 0.62, 0xb8d4ff, 0.92);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(44, 40),
      stdMat(0xffffff, { map: getGrassTexture('woods', 9), roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Dense mysterious forest ring & twisted grove
    const trees = [
      [-14, 22], [-19, 12], [-16, 2], [-20, -10], [-14, -22],
      [14, 22], [19, 12], [16, 2], [20, -10], [14, -22],
      [-7, 16], [7, 16], [-9, 4], [9, 4], [-10, -16], [10, -16],
      [-18, 20], [18, 20], [-22, -2], [22, -2], [-24, -14], [24, -14],
    ];
    trees.forEach(([tx, tz], i) => {
      const s = 1.15 + (i % 3) * 0.25;
      this.group.add(createTree(tx, 0, tz, 'woods', s));
      this.addCircleCollider(tx, tz, 0.6 * s, 5);
    });

    // Shifting fog-path barrier (moves slowly left/right to make paths change!)
    this.shiftWall = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.0, 1.4),
      stdMat(0x2e2347, { emissive: 0x5c3a8a, emissiveIntensity: 0.35 })
    );
    this.shiftWall.position.set(0, 2.0, 10);
    this.group.add(this.shiftWall);
    this.shiftCollider = this.addBoxCollider(0, 10, 10, 1.4, 4.5);

    // Glowing guide lanterns
    this.group.add(createLamp(-4, 0, 21, 0x99ffcf, true).mesh);
    this.group.add(createLamp(4, 0, 21, 0x99ffcf, true).mesh);
    this.group.add(createLamp(-5, 0, -4, 0xffe484, true).mesh);
    this.group.add(createLamp(5, 0, -4, 0xffe484, true).mesh);
    this.addSaveLantern(5, 0, 18);

    // Light & Shadow crystal puzzle: ignite 3 shadow crystals (via Interact OR Star Bolt!)
    this.crystals = [];
    const cPos = [[-11, 10], [11, 8], [0, 1.5]];
    cPos.forEach(([cx, cz], idx) => {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.85, 0),
        stdMat(0x4b3f66, { emissive: 0x7c4dff, emissiveIntensity: 0.2 })
      );
      mesh.position.set(cx, 1.5, cz);
      this.group.add(mesh);
      this.secretHighlights.push(mesh);
      const entry = { x: cx, z: cz, mesh, lit: false };
      this.crystals.push(entry);
      this.interactables.push({
        x: cx, y: 0, z: cz, radius: 2.6, label: `Awaken Light Crystal ${idx + 1}`, active: true,
        onInteract: () => this.lightCrystal(entry),
      });
    });

    // Shadow gate sealing the Forest Guardian clearing
    this.gateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(12, 4.5, 1.2),
      stdMat(0x28193d, { emissive: 0x8e56b5, emissiveIntensity: 0.5, transparent: true, opacity: 0.92 })
    );
    this.gateMesh.position.set(0, 2.25, -4);
    this.group.add(this.gateMesh);
    this.gateCollider = this.addBoxCollider(0, -4, 12, 1.3, 5);

    // Two Hidden Memories (pulsed brightly by Star Sense)
    this.addCollectible({
      x: -13, y: 0, z: 15, kind: 'memory', color: 0xb4ffd8, secret: true,
      onCollect: () => {
        this.engine.save.addMemory('mem_1', 'Memory I — Warmest Star', 'If we get separated in the dark, count three stars and keep walking toward the warmest one.');
        this.engine.ui.showDialogue(DIALOGUES.ch3_memory_1);
      },
    });
    this.addCollectible({
      x: 13, y: 0, z: 14, kind: 'memory', color: 0xffa6d0, secret: true,
      onCollect: () => {
        this.engine.save.addMemory('mem_2', 'Memory II — Red Thread Scarf', 'I stitched a bit of red thread into my scarf so you could always trace me back.');
        this.engine.ui.showDialogue(DIALOGUES.ch3_memory_2);
      },
    });

    // Enemies patrolling the woods
    this.addEnemy({ type: 'shadowPuff', name: 'Mist Puff', x: -6, y: 0, z: 14, hp: 3, speed: 3.1, aggroRange: 9 });
    this.addEnemy({ type: 'wisp', name: 'Lantern Wisp', x: 7, y: 0, z: 12, hp: 3, speed: 2.5, aggroRange: 12 });
    this.addEnemy({ type: 'shadowPuff', name: 'Thorn Imp', x: 0, y: 0, z: 5, hp: 3, speed: 3.3, aggroRange: 9 });

    // Forest Guardian Arena Ring
    const arena = new THREE.Mesh(
      new THREE.RingGeometry(11.5, 12.4, 32),
      stdMat(0x88ffd0, { emissive: 0x00c88a, emissiveIntensity: 0.45, double: true })
    );
    arena.rotation.x = -Math.PI / 2;
    arena.position.set(0, 0.05, -18);
    this.group.add(arena);

    this.guardian = this.addEnemy({
      type: 'boss_forest', name: 'Forest Guardian', x: 0, y: 0, z: -22, hp: 16, speed: 3.4,
      aggroRange: 20, isBoss: true, active: false, damage: 1, radius: 1.5,
      onDefeat: () => {
        this.bossDefeated = true;
        this.engine.audio.setMusicTheme('woods');
        this.engine.save.data.stars += 3;
        this.traveller.root.visible = true;
        this.travellerInteract.active = true;
        this.setObjective(0, -25, 'The Traveller', 'Speak with the mysterious Traveller in the clearing.');
        this.engine.ui.showToast('Forest Guardian calmed! Someone steps out of the mist...');
      },
    });

    // Ramens — The Traveller disguise
    this.traveller = createRamensModel('traveller');
    this.traveller.root.position.set(0, 0, -25);
    this.traveller.root.visible = false;
    this.group.add(this.traveller.root);

    this.travellerInteract = {
      x: 0, y: 0, z: -25, radius: 3.2, label: 'Speak to The Traveller', active: false,
      onInteract: () => {
        this.engine.ui.showDialogue(DIALOGUES.ch3_traveller, () => {
          this.engine.save.addClue('ch3_traveller', 'The Traveller', 'Wore a wide purple hat, lantern, and the SAME red-and-purple scarf. Called me "little star".');
          this.engine.save.completeChapter(3);
          this.engine.loadChapter(4);
        });
      },
    };
    this.interactables.push(this.travellerInteract);

    this.setObjective(-11, 10, 'Light Crystal', 'Awaken 3 Light Crystals (or shoot them with Star Bolt) to open the grove (0/3).');
    setTimeout(() => {
      if (this.engine.currentChapter === this && this.engine.mode === 'playing') this.engine.ui.showDialogue(DIALOGUES.ch3_intro);
    }, 900);
  }

  lightCrystal(entry) {
    if (entry.lit) return;
    entry.lit = true;
    this.crystalsLit++;
    entry.mesh.material.color.setHex(0xffe484);
    entry.mesh.material.emissive.setHex(0xffc857);
    entry.mesh.material.emissiveIntensity = 1.6;
    this.engine.audio.playSfx('chime');
    this.engine.particles.emitBurst(new THREE.Vector3(entry.x, 1.6, entry.z), 0xffe484, 22, 4.5, 0.7, 0);
    this.engine.ui.showToast(`Light Crystal ${this.crystalsLit}/3 awakened!`);
    if (this.crystalsLit >= 3 && !this.gateOpen) {
      this.gateOpen = true;
      this.gateCollider.active = false;
      this.setObjective(0, -14, 'Enter the Clearing', 'The shadow gate opened! Enter the clearing ahead.');
      this.engine.ui.showDialogue(DIALOGUES.ch3_chase);
    } else {
      const next = this.crystals.find((c) => !c.lit);
      if (next) this.setObjective(next.x, next.z, 'Light Crystal', `Awaken 3 Light Crystals (${this.crystalsLit}/3).`);
    }
  }

  onBoltHit(pos) {
    for (const c of this.crystals) {
      if (!c.lit && Math.hypot(pos.x - c.x, pos.z - c.z) < 1.6) {
        this.lightCrystal(c);
        return true;
      }
    }
    return false;
  }

  update(dt, time, player) {
    super.update(dt, time, player);

    // Shifting path barrier
    const sx = Math.sin(time * 0.65) * 6.5;
    this.shiftWall.position.x = sx;
    this.shiftCollider.minX = sx - 5;
    this.shiftCollider.maxX = sx + 5;

    // Spin crystals
    for (const c of this.crystals) {
      c.mesh.rotation.y += dt * (c.lit ? 2.4 : 0.9);
    }

    if (this.gateOpen && this.gateMesh.position.y < 8) {
      this.gateMesh.position.y += dt * 3.0;
    }

    if (this.gateOpen && !this.bossStarted && player.pos.z < -8) {
      this.bossStarted = true;
      this.guardian.activate();
      this.engine.audio.playSfx('bossRoar');
      this.engine.audio.setMusicTheme('boss');
      this.engine.ui.showDialogue(DIALOGUES.ch3_boss_intro);
      this.setObjective(0, -18, 'Forest Guardian', 'Defeat the Forest Guardian using Star Bolt & Celestial Burst!');
    }

    if (this.traveller.root.visible) {
      this.traveller.bodyPivot.position.y = Math.sin(time * 2.4) * 0.04;
    }
  }
}
