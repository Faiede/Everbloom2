import * as THREE from 'three';
import { ChapterBase } from './ChapterBase.js';
import { getGrassTexture, getCobbleTexture, getScratchedPhotoTexture } from '../core/Materials.js';
import { createTree, createLamp, createCottage, createFlowerField, stdMat } from '../entities/WorldObjects.js';
import { createVillagerModel } from '../entities/CharacterModels.js';
import { DIALOGUES } from '../data/dialogues.js';

export class Chapter2 extends ChapterBase {
  constructor(engine) {
    super(2, engine);
    this.musicTheme = 'village';
    this.ambientMode = 'village';
    this.boundsRadius = 38;
    this.spawn.set(0, 0, 22);

    this.cluesTalked = new Set();
    this.lanternOrder = [];
    this.chapelOpen = false;
    this.photoFound = false;

    this.build();
  }

  build() {
    this.setSky(0xffe9f2, 0xf7e3ef, 28, 82, 0xfff4f8, 0.9, 0xffe4c4, 1.25);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(42, 40),
      stdMat(0xffffff, { map: getGrassTexture('village', 8), roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Cobblestone plaza
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(12.5, 28),
      stdMat(0xffffff, { map: getCobbleTexture('#f2e6f5', 4), roughness: 0.85 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.03;
    plaza.receiveShadow = true;
    this.group.add(plaza);

    // Central pastel fountain
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, 0.65, 16), stdMat(0xf5eaf8));
    fBase.position.y = 0.32;
    const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.68, 16), stdMat(0x88d4f2, { transparent: true, opacity: 0.86 }));
    fWater.position.y = 0.33;
    const fSpire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.0, 8), stdMat(0xffd0e6));
    fSpire.position.y = 1.4;
    this.group.add(fBase, fWater, fSpire);
    this.addCircleCollider(0, 0, 2.7, 3);
    this.addSaveLantern(4.5, 0, 14);

    // 5 cozy cottages around the square
    const cottages = [
      { x: -15, z: 6, roof: 0xf48fb1, wall: 0xfff8fc, rot: 1.2 },
      { x: -14, z: -8, roof: 0x9c7bc4, wall: 0xfaf2ff, rot: 1.9 },
      { x: 15, z: 6, roof: 0xffb38a, wall: 0xfffaf0, rot: -1.2 },
      { x: 14, z: -8, roof: 0x7bc9a8, wall: 0xf4fff9, rot: -1.9 },
    ];
    for (const c of cottages) {
      this.group.add(createCottage(c.x, 0, c.z, c.roof, c.wall, c.rot));
      this.addBoxCollider(c.x, c.z, 5.4, 4.6, 5);
    }

    // Sealed Moon Chapel (Kuromi pastel-gothic focal building with open walkthrough into cellar)
    const chapelGroup = new THREE.Group();
    const wallMat = stdMat(0xede2f7, { roughness: 0.8 });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.6, 5.2), wallMat);
    leftWall.position.set(-3.3, 2.3, -21);
    leftWall.castShadow = true;
    const rightWall = leftWall.clone();
    rightWall.position.x = 3.3;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.2, 4), stdMat(0x3b2646, { roughness: 0.6 }));
    roof.position.set(0, 6.1, -21);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.1, 1, 0.9);
    roof.castShadow = true;
    const moonEmblem = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 8, 18), stdMat(0xffe066, { emissive: 0xffd050, emissiveIntensity: 0.9 }));
    moonEmblem.position.set(0, 4.75, -18.2);
    chapelGroup.add(leftWall, rightWall, roof, moonEmblem);
    this.group.add(chapelGroup);

    this.chapelDoor = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.6, 0.35),
      stdMat(0x523166, { emissive: 0x9e63cc, emissiveIntensity: 0.55 })
    );
    this.chapelDoor.position.set(0, 1.8, -18.4);
    this.group.add(this.chapelDoor);
    this.chapelCollider = this.addBoxCollider(0, -18.4, 4.4, 1.0, 4.2);
    this.addBoxCollider(-3.3, -21, 2.4, 5.4, 5);
    this.addBoxCollider(3.3, -21, 2.4, 5.4, 5);

    // Cellar interior right behind the Moon Chapel door!
    const cellarFloor = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.25, 10), stdMat(0x3a2a47));
    cellarFloor.position.set(0, 0.04, -24.5);
    cellarFloor.receiveShadow = true;
    this.group.add(cellarFloor);
    const easelBack = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.9, 0.16), stdMat(0x5c3e68));
    easelBack.position.set(0, 1.65, -27.85);
    const easel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.55, 0.18), stdMat(0xffffff, { map: getScratchedPhotoTexture(), emissive: 0x2e1e36, emissiveIntensity: 0.35 }));
    easel.position.set(0, 1.65, -27.76);
    this.group.add(easelBack, easel);
    this.secretHighlights.push(easel);

    this.interactables.push({
      x: 0, y: 0, z: -26.2, radius: 2.8, label: 'Inspect Photograph', active: false, id: 'photo_spot',
      onInteract: () => {
        if (this.photoFound) return;
        this.photoFound = true;
        this.engine.audio.playSfx('chime');
        this.engine.save.addItem('scratched_photo', 'Scratched Photograph', '▣', 'A ginger kitten in a purple-and-red scarf. Someone scratched out the face.');
        this.engine.save.addClue('ch2_photo', 'The Scratched Photograph', 'The kitten in the photo wears the exact same purple-and-red scarf as the Stranger.');
        this.engine.ui.showScratchedPhoto(
          'A Faded Photograph',
          'A ginger kitten wearing a purple-and-red scarf... its face scratched away. On the back: "always find my way back..."',
          () => {
            this.engine.ui.showDialogue(DIALOGUES.ch2_photo, () => {
              this.engine.save.completeChapter(2);
              this.engine.loadChapter(3);
            });
          }
        );
      },
    });

    // Trees, lamps, flowers
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 27 + (i % 2) * 3.5;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      if (Math.abs(tx) < 6 && tz < -16) continue;
      this.group.add(createTree(tx, 0, tz, 'village', 0.95));
      this.addCircleCollider(tx, tz, 0.55, 4);
    }
    this.group.add(createLamp(-6, 0, 11, 0xffe4a0).mesh);
    this.group.add(createLamp(6, 0, 11, 0xffb7d5).mesh);
    this.group.add(createLamp(-6, 0, -11, 0xd8b9f8, true).mesh);
    this.group.add(createLamp(6, 0, -11, 0xd8b9f8, true).mesh);
    this.group.add(createFlowerField(140, () => {
      const a = Math.random() * Math.PI * 2;
      const r = 13 + Math.random() * 14;
      return { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r };
    }));

    // 5 animal villagers with conflicting clues about Ramens
    const npcs = [
      { id: 'bear', species: 'bear', color: 0xf48fb1, x: -9, z: 6, label: 'Talk to Mallow', dlg: DIALOGUES.npc_bear, clue: ['c_bear', 'Mallow\'s Memory', 'Tall, plum cloak, smelled like cinnamon and rain.'] },
      { id: 'frog', species: 'frog', color: 0x9bd6ff, x: 9, z: 6, label: 'Talk to Pip', dlg: DIALOGUES.npc_frog, clue: ['c_frog', 'Pip\'s Memory', 'Tiny, with a bright red scarf dragging in puddles!'] },
      { id: 'lamb', species: 'lamb', color: 0xd8b9f8, x: -8, z: -5, label: 'Talk to Lula', dlg: DIALOGUES.npc_lamb, clue: ['c_lamb', 'Chapel Order Hint', 'Light the chapel lanterns: Moon (violet), Blossom (pink), then Star (gold).'] },
      { id: 'fox', species: 'fox', color: 0xffb38a, x: 8.5, z: -5, label: 'Talk to Bram', dlg: DIALOGUES.npc_fox, clue: ['c_fox', 'Bram\'s Observation', 'Different shapes, same purple-and-red trim and warm amber eyes.'] },
      { id: 'owl', species: 'owl', color: 0x5d3a78, x: 0, z: -9.5, label: 'Talk to Opal', dlg: DIALOGUES.npc_owl, clue: ['c_owl', 'Archive Note', 'The chapel opens to: Moon → Blossom → Star.'] },
    ];
    npcs.forEach((n) => {
      const m = createVillagerModel(n.species, n.color);
      m.position.set(n.x, 0, n.z);
      m.rotation.y = Math.atan2(-n.x, -n.z);
      this.group.add(m);
      this.addCircleCollider(n.x, n.z, 0.5, 2);
      this.interactables.push({
        x: n.x, y: 0, z: n.z, radius: 2.3, label: n.label, active: true,
        onInteract: () => {
          this.cluesTalked.add(n.id);
          this.engine.save.addClue(n.clue[0], n.clue[1], n.clue[2]);
          this.engine.ui.showDialogue(n.dlg);
          if (this.cluesTalked.size >= 2 && !this.chapelOpen) {
            this.setObjective(0, -15, 'Chapel Lanterns', 'Light the 3 chapel lanterns: Moon (violet), Blossom (pink), Star (gold).');
          }
        },
      });
    });

    // Optional keepsakes
    this.addCollectible({
      x: -19, y: 0, z: 0, kind: 'heart', color: 0xff89bc, secret: true,
      onCollect: () => {
        this.engine.save.data.ribbons++;
        this.engine.ui.showToast('Found a Village Ribbon! ♡');
      },
    });
    this.addCollectible({
      x: 19, y: 0, z: -2, kind: 'star',
      onCollect: () => {
        this.engine.save.data.stars++;
        this.engine.ui.showToast('Found a Star Fragment! ✦');
      },
    });

    // 3-Stage Chapel Lantern Puzzle: Moon (violet) -> Blossom (pink) -> Star (gold)
    const lanternDefs = [
      { id: 'moon', label: 'Moon Lantern (Violet)', x: -4.6, z: -15.2, color: 0xb388ff },
      { id: 'blossom', label: 'Blossom Lantern (Pink)', x: 0, z: -13.4, color: 0xff80ab },
      { id: 'star', label: 'Star Lantern (Gold)', x: 4.6, z: -15.2, color: 0xffd54f },
    ];
    this.puzzleLanterns = {};
    for (const ld of lanternDefs) {
      const l = createLamp(ld.x, 0, ld.z, ld.color, true);
      l.bulb.material.emissiveIntensity = 0.22;
      this.group.add(l.mesh);
      this.puzzleLanterns[ld.id] = l;
      this.interactables.push({
        x: ld.x, y: 0, z: ld.z, radius: 2.3, label: `Light ${ld.label}`, active: true,
        onInteract: () => this.pressLantern(ld.id),
      });
    }

    this.setObjective(-8, -5, 'Ask Villagers', 'Talk to the villagers about the mysterious stranger.');
    setTimeout(() => {
      if (this.engine.currentChapter === this && this.engine.mode === 'playing') {
        this.engine.ui.showDialogue(DIALOGUES.ch2_intro);
      }
    }, 900);
  }

  pressLantern(id) {
    if (this.chapelOpen) return;
    const expected = ['moon', 'blossom', 'star'][this.lanternOrder.length];
    if (id === expected) {
      this.lanternOrder.push(id);
      this.puzzleLanterns[id].bulb.material.emissiveIntensity = 2.2;
      this.engine.audio.playSfx('collect');
      const pos = this.puzzleLanterns[id].mesh.position.clone().add(new THREE.Vector3(0, 2.8, 0));
      this.engine.particles.emitBurst(pos, 0xffe484, 18, 3.8, 0.6, 0);
      this.engine.ui.showToast(`Lit ${this.lanternOrder.length}/3: ${id.toUpperCase()}!`);
      if (this.lanternOrder.length === 3) {
        this.chapelOpen = true;
        this.chapelCollider.active = false;
        this.engine.audio.playSfx('chime');
        this.engine.ui.showDialogue(DIALOGUES.ch2_chapel_open);
        const ps = this.interactables.find((i) => i.id === 'photo_spot');
        if (ps) ps.active = true;
        this.setObjective(0, -26.2, 'Cellar Secret', 'Enter the Moon Chapel and inspect what lies beneath.');
      }
    } else {
      this.lanternOrder = [];
      Object.values(this.puzzleLanterns).forEach((l) => { l.bulb.material.emissiveIntensity = 0.22; });
      this.engine.audio.playSfx('error');
      this.engine.ui.showToast('Wrong order! Hint: Moon → Blossom → Star');
    }
  }

  update(dt, time, player) {
    super.update(dt, time, player);
    if (this.chapelOpen && this.chapelDoor.position.y > -2.5) {
      this.chapelDoor.position.y -= dt * 2.4;
    }
  }
}
