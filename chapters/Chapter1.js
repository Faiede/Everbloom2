import * as THREE from 'three';
import { ChapterBase } from './ChapterBase.js';
import { getGrassTexture } from '../core/Materials.js';
import { createTree, createLamp, createFlowerField, createRedThreadShrine, stdMat } from '../entities/WorldObjects.js';
import { createRamensModel } from '../entities/CharacterModels.js';
import { DIALOGUES } from '../data/dialogues.js';

export class Chapter1 extends ChapterBase {
  constructor(engine) {
    super(1, engine);
    this.musicTheme = 'meadow';
    this.ambientMode = 'petals';
    this.boundsRadius = 38;
    this.spawn.set(0, 0, 22);

    this.fragmentsFound = 0;
    this.puzzleSolved = false;
    this.caveEntered = false;
    this.chaseActive = false;
    this.strangerSeen = false;
    this.stalker = null;

    this.build();
  }

  build() {
    this.setSky(0xdcf0ff, 0xf2e4f7, 26, 78, 0xfff5fa, 0.88, 0xfff0d4, 1.35);

    // Sunlit meadow ground
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(42, 40),
      stdMat(0xffffff, { map: getGrassTexture('meadow', 8), roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Gentle pastel pond with stepping stones
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 28),
      stdMat(0x88d4f2, { roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.86 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(-10, 0.04, 6);
    this.group.add(pond);

    // Elevated stepping stones leading to fragment #2
    this.addPlatform(-10, 0.55, 11, 2.2, 2.2, 0.4, 0xfce4f0);
    this.addPlatform(-10, 0.95, 7.2, 2.2, 2.2, 0.4, 0xfce4f0);
    this.addPlatform(-10, 1.35, 3.2, 2.6, 2.6, 0.4, 0xffe49c, 0xffe066);

    // Winding cobblestone-pastel path from spawn toward Red Thread Shrine
    for (let i = 0; i < 12; i++) {
      const z = 20 - i * 3.4;
      const x = Math.sin(i * 0.45) * 1.4;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.12, 10), stdMat(0xf7eaf2, { roughness: 0.8 }));
      stone.position.set(x, 0.03, z);
      stone.receiveShadow = true;
      this.group.add(stone);
    }

    // Lush pastel flower field (instanced for mobile speed!)
    const flowers = createFlowerField(220, () => {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 32;
      return { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r };
    });
    this.group.add(flowers);

    // Ring of Animal Crossing pastel trees
    const treeCoords = [
      [-18, 18], [-22, 8], [-20, -6], [-16, -18], [-8, -26],
      [12, -24], [20, -14], [22, 2], [18, 16], [10, 24],
      [-6, 26], [14, -4], [-14, -10], [8, 12], [-18, -14],
    ];
    treeCoords.forEach(([tx, tz], i) => {
      const s = 0.85 + (i % 3) * 0.2;
      this.group.add(createTree(tx, 0, tz, 'pastel', s));
      this.addCircleCollider(tx, tz, 0.55 * s, 4);
    });

    // Cute meadow lamps
    this.group.add(createLamp(3.2, 0, 18, 0xffe49c).mesh);
    this.group.add(createLamp(-3.2, 0, 10, 0xffc6e0).mesh);
    this.group.add(createLamp(3.4, 0, -2, 0xffe49c).mesh);
    this.addSaveLantern(3.8, 0, 14);

    // Three Star Fragments to collect
    const fragPositions = [
      { x: 6, y: 0, z: 12 },
      { x: -10, y: 1.4, z: 3.2 },
      { x: 11, y: 0, z: 4 },
    ];
    this.fragRefs = [];
    const onFrag = () => {
      this.fragmentsFound++;
      this.engine.save.data.stars++;
      this.engine.save.save();
      this.engine.ui.showToast(`Star Fragment ${this.fragmentsFound}/3 gathered ✦`);
      if (this.fragmentsFound >= 3) {
        this.setObjective(12, -6, 'Step on the Petal Pad', 'Step on the glowing petal pad to open the hidden cave!');
      } else {
        const next = this.fragRefs.find((f) => !f.collected);
        if (next) {
          this.setObjective(next.x, next.z, 'Star Fragment', `Collect 3 Star Fragments (${this.fragmentsFound}/3)`);
        }
      }
    };
    fragPositions.forEach((fp) => {
      this.fragRefs.push(this.addCollectible({ x: fp.x, y: fp.y, z: fp.z, kind: 'star', onCollect: onFrag }));
    });

    // Optional keepsake ribbon
    this.addCollectible({
      x: -14, y: 0, z: 15, kind: 'heart', color: 0xff89bc, secret: true,
      onCollect: () => {
        this.engine.save.data.ribbons++;
        this.engine.save.addItem('meadow_ribbon', 'Meadow Silk Ribbon', '♡', 'A soft blush ribbon tied beneath a cherry tree.');
        this.engine.ui.showToast('Found a hidden Keepsake Ribbon! ♡');
      },
    });

    // Small environmental puzzle: step on the golden petal pad after gathering fragments (or anytime!)
    this.pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.9, 0.22, 16),
      stdMat(0xffd0e6, { emissive: 0xff80ab, emissiveIntensity: 0.6 })
    );
    this.pad.position.set(12, 0.1, -6);
    this.group.add(this.pad);

    // Hidden cave alcove blocked by glowing vines
    const caveGroup = new THREE.Group();
    const archRock = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.9, 8, 14, Math.PI), stdMat(0x7c6f8c, { roughness: 0.9 }));
    archRock.position.y = 2.0;
    const caveBack = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.4, 3.2), stdMat(0x3a2c4a));
    caveBack.position.set(0, 2.2, -2.0);
    caveGroup.add(archRock, caveBack);
    caveGroup.position.set(12, 0, -14);
    this.group.add(caveGroup);
    this.addBoxCollider(12, -16.2, 6, 2.8, 5);

    this.vineWall = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 3.5, 0.6),
      stdMat(0x63d69b, { emissive: 0x329c68, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 })
    );
    this.vineWall.position.set(12, 1.75, -12.6);
    this.group.add(this.vineWall);
    this.vineCollider = this.addBoxCollider(12, -12.6, 4.2, 0.8, 4);

    // Two small Shadow Puffs for light introductory combat
    this.addEnemy({
      type: 'shadowPuff', name: 'Bramble Puff', x: 8, y: 0, z: -2, hp: 2, speed: 2.6, aggroRange: 7.5,
      onDefeat: () => {
        this.engine.save.data.stars++;
        this.engine.ui.showToast('Poof! Defeated Bramble Puff ✦');
      },
    });
    this.addEnemy({
      type: 'shadowPuff', name: 'Bramble Puff', x: -7, y: 0, z: -9, hp: 2, speed: 2.8, aggroRange: 7.5,
    });

    // Chase creature (Meadow Stalker) — spawns inside hidden cave
    this.stalker = this.addEnemy({
      type: 'boss_stalker', name: 'Meadow Stalker', x: 12, y: 0, z: -14, hp: 99, speed: 5.1, aggroRange: 40, chaseOnly: true, active: false, damage: 1,
    });

    // Ramens (The Stranger disguise) briefly seen in the distance near the shrine
    this.strangerModel = createRamensModel('stranger');
    this.strangerModel.root.position.set(-1, 0, -21);
    this.strangerModel.root.rotation.y = 0.2;
    this.group.add(this.strangerModel.root);

    // Iconic ending shrine: Two stars connected by a glowing red thread
    this.shrine = createRedThreadShrine(0, 0, -26);
    this.group.add(this.shrine.mesh);

    this.interactables.push({
      x: 0, y: 0, z: -24.5, radius: 3.4, label: 'Touch the Red Thread', active: false,
      id: 'ch1_shrine',
      onInteract: () => this.finishChapter(),
    });

    this.setObjective(6, 12, 'Star Fragment', 'Collect 3 Star Fragments in the meadow (0/3)');

    // Play intro dialogue shortly after start (never over the Main Menu)
    setTimeout(() => {
      if (this.engine.currentChapter === this && this.engine.mode === 'playing') {
        this.engine.ui.showDialogue(DIALOGUES.ch1_intro);
      }
    }, 900);
  }

  finishChapter() {
    this.engine.audio.playSfx('chime');
    this.engine.ui.showDialogue(DIALOGUES.ch1_end_shrine, () => {
      this.engine.save.addClue('ch1_stranger', 'The Cloaked Stranger', 'A hooded figure with amber eyes and a purple-and-red scarf knew my star charm.');
      this.engine.save.completeChapter(1);
      this.engine.loadChapter(2);
    });
  }

  update(dt, time, player) {
    super.update(dt, time, player);

    // Animate shrine stars gently pulsing
    this.shrine.starA.rotation.y = time * 1.1;
    this.shrine.starB.rotation.y = -time * 1.1;
    this.shrine.starA.position.y = 3.0 + Math.sin(time * 2) * 0.14;
    this.shrine.starB.position.y = 3.0 + Math.cos(time * 2) * 0.14;

    // Gentle sway for Stranger
    if (this.strangerModel.root.visible) {
      this.strangerModel.bodyPivot.position.y = Math.sin(time * 2.2) * 0.04;
    }

    // Check petal pad puzzle
    if (!this.puzzleSolved) {
      const dPad = Math.hypot(player.pos.x - 12, player.pos.z - -6);
      if (dPad < 2.0 && this.fragmentsFound >= 3) {
        this.puzzleSolved = true;
        this.vineCollider.active = false;
        this.pad.material.color.setHex(0xffe484);
        this.pad.material.emissive.setHex(0xffd040);
        this.engine.audio.playSfx('chime');
        this.engine.particles.emitBurst(new THREE.Vector3(12, 1.5, -12.6), 0x80ffcb, 26, 5, 0.8, -1);
        this.engine.ui.showDialogue(DIALOGUES.ch1_cave_found);
        this.setObjective(12, -13.2, 'Hidden Cave', 'Explore the hidden cave behind the vines!');
      } else if (dPad < 2.0 && this.fragmentsFound < 3 && Math.floor(time * 2) % 6 === 0) {
        this.engine.ui.showToast(`Gather all 3 Star Fragments first (${this.fragmentsFound}/3)`);
      }
    } else if (this.vineWall.scale.y > 0.05) {
      this.vineWall.scale.y = Math.max(0.01, this.vineWall.scale.y - dt * 1.8);
      this.vineWall.visible = this.vineWall.scale.y > 0.06;
    }

    // Enter cave -> trigger Meadow Stalker chase!
    if (this.puzzleSolved && !this.caveEntered) {
      const dCave = Math.hypot(player.pos.x - 12, player.pos.z - -13.2);
      if (dCave < 2.5) {
        this.caveEntered = true;
        this.chaseActive = true;
        this.stalker.activate();
        this.engine.audio.playSfx('bossRoar');
        this.engine.audio.setMusicTheme('boss');
        this.engine.ui.showDialogue(DIALOGUES.ch1_chase);
        this.setObjective(0, -24.5, 'Sunlit Shrine', 'Escape the Meadow Stalker! Run to the Red Thread Shrine!');
        const shrineInt = this.interactables.find((i) => i.id === 'ch1_shrine');
        if (shrineInt) shrineInt.active = true;
      }
    }

    // Reach shrine -> Stalker vanishes & Stranger speaks
    if (this.chaseActive && !this.strangerSeen) {
      const dShrine = Math.hypot(player.pos.x - 0, player.pos.z - -22);
      if (dShrine < 6.5) {
        this.chaseActive = false;
        this.strangerSeen = true;
        this.stalker.active = false;
        this.stalker.mesh.visible = false;
        this.engine.particles.emitBurst(this.stalker.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xd9a7ff, 28, 6, 0.7, 0);
        this.engine.audio.setMusicTheme('meadow');
        this.engine.ui.showDialogue(DIALOGUES.ch1_stranger, () => {
          this.strangerModel.root.visible = false;
          this.engine.particles.emitBurst(new THREE.Vector3(-1, 1.1, -21), 0xff6b95, 22, 4, 0.7, 0.4);
          this.setObjective(0, -24.5, 'Red Thread Shrine', 'Touch the Two Stars connected by a red thread.');
        });
      }
    }
  }
}
