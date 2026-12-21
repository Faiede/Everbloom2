import * as THREE from 'three';
import { ChapterBase } from './ChapterBase.js';
import { getCobbleTexture } from '../core/Materials.js';
import { createTree, createLamp, stdMat } from '../entities/WorldObjects.js';
import { createRamensModel } from '../entities/CharacterModels.js';
import { DIALOGUES } from '../data/dialogues.js';

export class Chapter4 extends ChapterBase {
  constructor(engine) {
    super(4, engine);
    this.musicTheme = 'kingdom';
    this.ambientMode = 'kingdom';
    this.boundsRadius = 42;
    this.spawn.set(0, 0, 28);

    this.mechanisms = 0;
    this.bridgeRaised = false;
    this.secretOpened = false;
    this.bossStarted = false;

    this.build();
  }

  build() {
    this.setSky(0x2f2547, 0x3b2d59, 20, 72, 0xd8c6f2, 0.78, 0xffe4c4, 1.15);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(46, 40),
      stdMat(0xffffff, { map: getCobbleTexture('#d8cce6', 10), roughness: 0.78 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Grand ruined marble arches framing the boulevard
    for (let i = 0; i < 4; i++) {
      const z = 18 - i * 10;
      const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 7.2, 8), stdMat(0xeae2f5));
      colL.position.set(-7.5, 3.6, z);
      colL.castShadow = true;
      const colR = colL.clone();
      colR.position.x = 7.5;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.45, 6, 20, Math.PI), stdMat(0xd4c2eb));
      arch.position.set(0, 7.0, z);
      this.group.add(colL, colR, arch);
      this.addCircleCollider(-7.5, z, 0.85, 8);
      this.addCircleCollider(7.5, z, 0.85, 8);
    }

    // Castle outer walls & pastel-gothic trees (keep south spawn camera sightline clear!)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tx = Math.cos(a) * 32;
      const tz = Math.sin(a) * 32;
      if (tz > 18 && Math.abs(tx) < 12) continue;
      if (tz < -22 && Math.abs(tx) < 10) continue;
      this.group.add(createTree(tx, 0, tz, 'kingdom', 1.1));
      this.addCircleCollider(tx, tz, 0.65, 4);
    }

    this.addSaveLantern(5.2, 0, 22);
    this.group.add(createLamp(-5, 0, 22, 0xffe49c, true).mesh);
    this.group.add(createLamp(5, 0, 8, 0xd8b9f8, true).mesh);

    // Two Ancient Mechanisms (floating spinning crystal gears on left/right wings)
    this.gears = [];
    const wingDefs = [
      { x: -16, z: 10, label: 'Activate West Gear' },
      { x: 16, z: 10, label: 'Activate East Gear' },
    ];
    wingDefs.forEach((w) => {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.6, 12), stdMat(0xe6dcf2));
      plinth.position.set(w.x, 0.3, w.z);
      const gear = new THREE.Mesh(
        new THREE.TorusGeometry(1.4, 0.25, 6, 8),
        stdMat(0x8d72b5, { emissive: 0x623f99, emissiveIntensity: 0.35 })
      );
      gear.position.set(w.x, 2.4, w.z);
      this.group.add(plinth, gear);
      const entry = { x: w.x, z: w.z, gear, done: false };
      this.gears.push(entry);
      this.interactables.push({
        x: w.x, y: 0, z: w.z, radius: 3.0, label: w.label, active: true,
        onInteract: () => this.activateGear(entry),
      });
    });

    // Hidden Study Room (secret alcove on the far left revealed clearly by Star Sense)
    this.secretDoor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 3.8, 0.8),
      stdMat(0x9b82bd, { emissive: 0xffd070, emissiveIntensity: 0.15, transparent: true, opacity: 0.9 })
    );
    this.secretDoor.position.set(-16, 1.9, -4);
    this.group.add(this.secretDoor);
    this.secretHighlights.push(this.secretDoor);

    this.interactables.push({
      x: -16, y: 0, z: -2.2, radius: 2.8, label: 'Inspect Hidden Study', active: true,
      onInteract: () => {
        if (this.secretOpened) return;
        this.secretOpened = true;
        this.secretDoor.visible = false;
        this.engine.audio.playSfx('chime');
        this.engine.save.addMemory('mem_3', 'Memory III — Three Portraits', 'The Stranger, the Traveller, and the Guardian all share the exact same little pawprint signature.');
        this.engine.save.data.ribbons++;
        this.engine.ui.showDialogue(DIALOGUES.ch4_secret);
      },
    });

    // Royal Barrier sealing the throne courtyard
    this.barrier = new THREE.Mesh(
      new THREE.BoxGeometry(14, 4.6, 0.8),
      stdMat(0xb388eb, { emissive: 0x7c4dff, emissiveIntensity: 0.65, transparent: true, opacity: 0.62 })
    );
    this.barrier.position.set(0, 2.3, -2);
    this.group.add(this.barrier);
    this.barrierCol = this.addBoxCollider(0, -2, 14, 1.2, 5);

    // Stronger kingdom enemies
    this.addEnemy({ type: 'sentinel', name: 'Stone Sentinel', x: -12, y: 0, z: 14, hp: 5, speed: 2.9, aggroRange: 10 });
    this.addEnemy({ type: 'sentinel', name: 'Stone Sentinel', x: 12, y: 0, z: 14, hp: 5, speed: 2.9, aggroRange: 10 });
    this.addEnemy({ type: 'wisp', name: 'Royal Wisp', x: 0, y: 0, z: 10, hp: 4, speed: 2.8, aggroRange: 13 });

    // Multi-stage Forgotten King Boss
    this.king = this.addEnemy({
      type: 'boss_king', name: 'The Forgotten King', x: 0, y: 0, z: -20, hp: 22, speed: 3.2,
      aggroRange: 24, isBoss: true, active: false, damage: 1, radius: 1.65,
      onDefeat: () => {
        this.engine.audio.setMusicTheme('kingdom');
        this.engine.save.data.stars += 4;
        this.guardianModel.root.visible = true;
        this.guardianInteract.active = true;
        this.setObjective(0, -26, 'The Guardian', 'Approach the masked Guardian beyond the fallen crown.');
        this.engine.ui.showToast('The Forgotten King falls silent...');
      },
    });

    // Ramens — The Guardian disguise
    this.guardianModel = createRamensModel('guardian');
    this.guardianModel.root.position.set(0, 0, -26);
    this.guardianModel.root.visible = false;
    this.group.add(this.guardianModel.root);

    this.guardianInteract = {
      x: 0, y: 0, z: -26, radius: 3.4, label: 'Speak to The Guardian', active: false,
      onInteract: () => {
        this.engine.ui.showDialogue(DIALOGUES.ch4_guardian, () => {
          this.engine.save.addClue('ch4_guardian', 'The Guardian\'s Truth', 'Stranger, Traveller, Guardian — all three disguises belong to Ramens.');
          this.engine.save.completeChapter(4);
          this.engine.loadChapter(5);
        });
      },
    };
    this.interactables.push(this.guardianInteract);

    // Optional bonus star behind east wing
    this.addCollectible({
      x: 20, y: 0, z: -6, kind: 'star', secret: true,
      onCollect: () => {
        this.engine.save.data.stars++;
        this.engine.ui.showToast('Found a Royal Star Fragment! ✦');
      },
    });

    this.setObjective(-16, 10, 'West Gear', 'Activate both ancient gears (0/2) to unlock the Throne Courtyard.');
    setTimeout(() => {
      if (this.engine.currentChapter === this && this.engine.mode === 'playing') this.engine.ui.showDialogue(DIALOGUES.ch4_intro);
    }, 900);
  }

  activateGear(entry) {
    if (entry.done) return;
    entry.done = true;
    this.mechanisms++;
    entry.gear.material.color.setHex(0xffe066);
    entry.gear.material.emissive.setHex(0xffc107);
    entry.gear.material.emissiveIntensity = 1.4;
    this.engine.audio.playSfx('chime');
    this.engine.particles.emitBurst(new THREE.Vector3(entry.x, 2.4, entry.z), 0xffe066, 22, 5, 0.7, 0);
    if (this.mechanisms < 2) {
      this.setObjective(16, 10, 'East Gear', 'Activate the second ancient gear (1/2).');
      this.engine.ui.showToast('Ancient gear unlocked! (1/2)');
    } else {
      this.bridgeRaised = true;
      this.barrierCol.active = false;
      this.setObjective(0, -14, 'Throne Courtyard', 'Enter the Throne Courtyard!');
      this.engine.ui.showToast('The Royal Barrier shattered! Enter the courtyard.');
    }
  }

  update(dt, time, player) {
    super.update(dt, time, player);

    this.gears.forEach((g) => {
      g.gear.rotation.z += dt * (g.done ? 2.8 : 0.4);
      g.gear.rotation.y = Math.sin(time + g.x) * 0.25;
    });

    if (this.bridgeRaised && this.barrier.scale.y > 0.02) {
      this.barrier.scale.y = Math.max(0.01, this.barrier.scale.y - dt * 2.2);
      this.barrier.visible = this.barrier.scale.y > 0.03;
    }

    if (this.bridgeRaised && !this.bossStarted && player.pos.z < -7) {
      this.bossStarted = true;
      this.king.activate();
      this.engine.audio.playSfx('bossRoar');
      this.engine.audio.setMusicTheme('boss');
      this.engine.ui.showDialogue(DIALOGUES.ch4_boss_intro);
      this.setObjective(0, -20, 'Forgotten King', 'Defeat The Forgotten King!');
    }

    if (this.guardianModel.root.visible) {
      this.guardianModel.bodyPivot.position.y = Math.sin(time * 2.2) * 0.06;
    }
  }
}
