import * as THREE from 'three';
import { ChapterBase } from './ChapterBase.js';
import { getGrassTexture } from '../core/Materials.js';
import { createRedThreadShrine, stdMat } from '../entities/WorldObjects.js';
import { createRamensModel, makeStarMesh } from '../entities/CharacterModels.js';
import { DIALOGUES } from '../data/dialogues.js';

export class Chapter5 extends ChapterBase {
  constructor(engine) {
    super(5, engine);
    this.musicTheme = 'celestial';
    this.ambientMode = 'stars';
    this.hasFloor = false; // Floating celestial platforms in the sky!
    this.boundsRadius = 60;
    this.spawn.set(0, 0.2, 28);

    this.nodesLit = 0;
    this.constellationSolved = false;
    this.collapseWarned = false;
    this.bossStarted = false;
    this.revealed = false;
    this.collapsingTiles = [];
    this.constellationLines = [];

    this.build();
  }

  build() {
    this.setSky(0x16122e, 0x221b48, 30, 120, 0xb8b0ff, 0.78, 0xffe4f0, 1.25);

    // Giant twinkling starfield dome
    const starGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      const r = 58 + Math.random() * 40;
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      sPos[i * 3] = r * Math.sin(p) * Math.cos(t);
      sPos[i * 3 + 1] = Math.abs(r * Math.cos(p)) * 0.75 + 4;
      sPos[i * 3 + 2] = r * Math.sin(p) * Math.sin(t);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff3d4, size: 0.75, sizeAttenuation: true }));
    this.group.add(starField);

    // Dreamy crescent moon backdrop
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(7.5, 24, 24),
      stdMat(0xfff4d4, { emissive: 0xffe4a0, emissiveIntensity: 0.85 })
    );
    moon.position.set(22, 24, -68);
    this.group.add(moon);

    // Island 1: Starting celestial platform
    this.addPlatform(0, 0, 26, 12, 12, 1.4, 0x453b75, 0x6f5ea8);
    this.addSaveLantern(3.8, 0, 28);

    // Stepping bridge to Constellation Island
    this.addPlatform(0, 0.35, 17, 4.4, 4.2, 0.6, 0xd8c6f8, 0xb388eb);

    // Island 2: Constellation Puzzle Plaza
    this.addPlatform(0, 0.6, 6, 16, 15, 1.4, 0xffffff, 0x5c4c99);
    const decal = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 28),
      stdMat(0xffffff, { map: getGrassTexture('celestial', 3), roughness: 0.6 })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(0, 0.63, 6);
    this.group.add(decal);

    // 4 Star Nodes to connect into a heart/diamond constellation
    const nodeCoords = [[-5.2, 6], [0, 1.2], [5.2, 6], [0, 10.8]];
    this.starNodes = [];
    nodeCoords.forEach(([nx, nz], idx) => {
      const orb = makeStarMesh(0.62, 0x9b86c7);
      orb.position.set(nx, 2.2, nz);
      this.group.add(orb);
      const entry = { x: nx, z: nz, orb, lit: false };
      this.starNodes.push(entry);
      this.interactables.push({
        x: nx, y: 0.6, z: nz, radius: 2.5, label: `Light Star Node ${idx + 1}`, active: true,
        onInteract: () => this.lightNode(entry),
      });
    });

    // Dramatic Collapsing Starlight Pathway (becomes visible after constellation is solved!)
    for (let i = 0; i < 4; i++) {
      const z = -4.2 - i * 4.2;
      const x = i % 2 === 0 ? -0.9 : 0.9;
      const tile = this.addPlatform(x, 0.8 + i * 0.2, z, 3.6, 3.2, 0.5, 0xffd0e8, 0xff80ab);
      tile.active = false;
      tile.mesh.visible = false;
      tile.timer = 0;
      tile.stepping = false;
      tile.origY = tile.y;
      tile.onStep = () => {
        if (!tile.stepping) {
          tile.stepping = true;
          if (!this.collapseWarned) {
            this.collapseWarned = true;
            this.engine.ui.showDialogue(DIALOGUES.ch5_collapse);
          }
        }
      };
      this.collapsingTiles.push(tile);
    }

    // Island 3: Central Star Chamber (Final Encounter + Emotional Reveal + Christmas Ending!)
    this.addPlatform(0, 1.5, -31, 24, 24, 2.0, 0x3b3169, 0x735ea8);
    this.addSaveLantern(8.5, 1.5, -22);

    // Iconic Giant Two Stars + Red Thread Shrine overlooking the ending
    this.shrine = createRedThreadShrine(0, 1.5, -38.5);
    this.shrine.mesh.scale.set(1.5, 1.5, 1.5);
    this.group.add(this.shrine.mesh);

    // Final Boss: Eclipse Sovereign
    this.eclipse = this.addEnemy({
      type: 'boss_eclipse', name: 'Eclipse Sovereign', x: 0, y: 1.5, z: -32, hp: 26, speed: 3.5,
      aggroRange: 26, isBoss: true, active: false, damage: 1, radius: 1.85,
      onDefeat: () => {
        this.engine.audio.setMusicTheme('ending');
        this.ramensKitten.root.visible = true;
        this.ramensInteract.active = true;
        this.engine.particles.setAmbientMode('snow', 260);
        this.setObjective(0, -34, 'Ramens', 'Walk up to Ramens under the falling snow.');
        this.engine.ui.showToast('The eclipse broke! Gentle snow begins to fall...');
      },
    });

    // Ramens — True Ginger Kitten form!
    this.ramensKitten = createRamensModel('kitten');
    this.ramensKitten.root.position.set(0.8, 1.5, -34.2);
    this.ramensKitten.root.rotation.y = -0.3;
    this.ramensKitten.root.visible = false;
    this.group.add(this.ramensKitten.root);

    this.ramensInteract = {
      x: 0.8, y: 1.5, z: -34.2, radius: 4.0, label: 'Reunite with Ramens ♡', active: false,
      onInteract: () => {
        if (this.revealed) return;
        this.revealed = true;
        this.engine.save.data.endingSeen = true;
        this.engine.save.completeChapter(5);
        this.engine.ui.showDialogue(DIALOGUES.ch5_reveal, () => {
          this.engine.startChristmasEnding(this.ramensKitten.root);
        });
      },
    };
    this.interactables.push(this.ramensInteract);

    // Final memory fragment on Constellation Island
    this.addCollectible({
      x: -5.8, y: 0.6, z: 10.6, kind: 'memory', color: 0xffd070, secret: true,
      onCollect: () => {
        this.engine.save.addMemory('mem_4', 'Memory IV — The Last Promise', 'Every star we lit brought us back to the same quiet snow.');
        this.engine.ui.showToast('Final Memory Fragment gathered ◈');
      },
    });

    this.setObjective(-5.2, 6, 'Constellation Node', 'Light all 4 Star Nodes (0/4) to weave the constellation.');
    setTimeout(() => {
      if (this.engine.currentChapter === this && this.engine.mode === 'playing') this.engine.ui.showDialogue(DIALOGUES.ch5_intro);
    }, 900);
  }

  lightNode(entry) {
    if (entry.lit) return;
    entry.lit = true;
    this.nodesLit++;
    entry.orb.material.color.setHex(0xffe066);
    entry.orb.material.emissive.setHex(0xffc857);
    entry.orb.material.emissiveIntensity = 1.6;
    this.engine.audio.playSfx('chime');
    this.engine.particles.emitBurst(new THREE.Vector3(entry.x, 2.2, entry.z), 0xffe484, 22, 4.5, 0.7, 0);

    // Draw golden constellation line to previous lit node
    if (this.lastLitPos) {
      const pts = [this.lastLitPos.clone(), new THREE.Vector3(entry.x, 2.2, entry.z)];
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xffe066 })
      );
      this.group.add(line);
      this.constellationLines.push(line);
    }
    this.lastLitPos = new THREE.Vector3(entry.x, 2.2, entry.z);

    if (this.nodesLit >= 4 && !this.constellationSolved) {
      this.constellationSolved = true;
      // Close constellation loop
      const first = this.starNodes[0];
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([this.lastLitPos, new THREE.Vector3(first.x, 2.2, first.z)]),
        new THREE.LineBasicMaterial({ color: 0xff9ec7 })
      );
      this.group.add(line);

      // Reveal the collapsing starlight path
      this.collapsingTiles.forEach((t) => {
        t.active = true;
        t.mesh.visible = true;
      });
      this.engine.ui.showDialogue(DIALOGUES.ch5_constellation_done);
      this.setObjective(0, -24, 'Central Star Chamber', 'Cross the collapsing starlight pathway to the Star Chamber!');
    } else {
      const next = this.starNodes.find((n) => !n.lit);
      if (next) this.setObjective(next.x, next.z, 'Constellation Node', `Light all 4 Star Nodes (${this.nodesLit}/4).`);
      this.engine.ui.showToast(`Star Node ${this.nodesLit}/4 lit ✦`);
    }
  }

  onBoltHit(pos) {
    for (const n of this.starNodes) {
      if (!n.lit && Math.hypot(pos.x - n.x, pos.z - n.z) < 1.8) {
        this.lightNode(n);
        return true;
      }
    }
    return false;
  }

  update(dt, time, player) {
    super.update(dt, time, player);

    this.starNodes.forEach((n) => { n.orb.rotation.y += dt * (n.lit ? 2.2 : 0.8); });
    this.shrine.starA.rotation.y = time * 1.1;
    this.shrine.starB.rotation.y = -time * 1.1;

    // Collapsing pathway logic (gently respawns after a few seconds so player is never soft-locked!)
    for (const tile of this.collapsingTiles) {
      if (tile.stepping) {
        tile.timer += dt;
        if (tile.timer > 0.7 && tile.timer < 3.4) {
          tile.mesh.position.y -= dt * 3.8;
          tile.active = false;
        } else if (tile.timer >= 3.4) {
          // Restore tile softly
          tile.timer = 0;
          tile.stepping = false;
          tile.active = true;
          tile.mesh.position.y = tile.origY - 0.25;
        }
      }
    }

    // Start final encounter when entering Central Star Chamber
    if (this.constellationSolved && !this.bossStarted && player.pos.z < -20) {
      this.bossStarted = true;
      this.playerCheckpointBackup = { x: 0, y: 1.6, z: -22 };
      player.setCheckpoint(0, 1.6, -22);
      this.eclipse.activate();
      this.engine.audio.playSfx('bossRoar');
      this.engine.audio.setMusicTheme('boss');
      this.engine.ui.showDialogue(DIALOGUES.ch5_boss_intro);
      this.setObjective(0, -32, 'Eclipse Sovereign', 'Defeat the Eclipse Sovereign!');
    }

    if (this.ramensKitten.root.visible) {
      this.ramensKitten.bodyPivot.position.y = Math.sin(time * 2.5) * 0.04;
      this.ramensKitten.tailPivot.rotation.z = Math.sin(time * 3.4) * 0.22;
    }
  }
}
