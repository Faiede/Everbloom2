import * as THREE from 'three';
import { Enemy } from '../entities/Enemy.js';
import { createSaveLantern, createStarCollectible, createHeartCrystal, stdMat } from '../entities/WorldObjects.js';

export class ChapterBase {
  constructor(id, engine) {
    this.id = id;
    this.engine = engine;
    this.scene = engine.scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.colliders = []; // { type: 'circle', x, z, r, maxY } or { type: 'box', minX, maxX, minZ, maxZ, maxY }
    this.platforms = []; // { minX, maxX, minZ, maxZ, y, mesh?, active: true, onStep?, update? }
    this.collectibles = [];
    this.interactables = [];
    this.enemies = [];
    this.saveLanterns = [];
    this.secretHighlights = []; // meshes revealed brightly during Star Sense
    this.animated = [];
    this.questText = '';
    this.objectivePos = null;
    this.objectiveLabel = '';
    this.hasFloor = true;
    this.boundsRadius = 46;
    this.spawn = new THREE.Vector3(0, 0, 0);
    this.activeBoss = null;
    this.musicTheme = 'meadow';
    this.ambientMode = 'petals';
    this.time = 0;
  }

  addBoxCollider(cx, cz, w, d, maxY = 5) {
    const c = {
      type: 'box',
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      maxY,
      active: true,
    };
    this.colliders.push(c);
    return c;
  }

  addCircleCollider(x, z, r, maxY = 5) {
    const c = { type: 'circle', x, z, r, maxY, active: true };
    this.colliders.push(c);
    return c;
  }

  addPlatform(cx, y, cz, w, d, thickness = 0.6, color = 0xf4e3f7, emissive = 0x000000) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, thickness, d),
      stdMat(color, { emissive, emissiveIntensity: emissive ? 0.25 : 0, roughness: 0.55 })
    );
    mesh.position.set(cx, y - thickness / 2, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.group.add(mesh);
    const plat = {
      cx, cz, y, w, d,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      mesh,
      active: true,
    };
    this.platforms.push(plat);
    return plat;
  }

  addSaveLantern(x, y, z) {
    const lantern = createSaveLantern(x, y, z);
    this.group.add(lantern.mesh);
    const entry = { ...lantern, x, y, z, triggered: false };
    this.saveLanterns.push(entry);
    this.interactables.push({
      x, y, z,
      radius: 2.2,
      label: 'Rest & Save',
      active: true,
      onInteract: () => {
        this.engine.player.setCheckpoint(x, y, z + 1.2);
        this.engine.player.heal(this.engine.player.maxHp);
        this.engine.save.data.checkpoint = { x, y, z: z + 1.2 };
        this.engine.save.save();
        this.engine.audio.playSfx('chime');
        this.engine.particles.emitBurst(new THREE.Vector3(x, y + 1.6, z), 0xffe484, 24, 4, 0.8, 0.5);
        this.engine.ui.showToast('Progress saved at lantern ♡');
      },
    });
    return entry;
  }

  addCollectible({ x, y, z, kind = 'star', color = 0xffe066, secret = false, onCollect }) {
    const mesh = kind === 'heart' || kind === 'memory'
      ? createHeartCrystal(x, y, z, color)
      : createStarCollectible(x, y, z, color);
    this.group.add(mesh);
    const col = { x, y, z, kind, mesh, collected: false, secret, baseY: y + 1.0, onCollect };
    this.collectibles.push(col);
    if (secret) this.secretHighlights.push(mesh);
    return col;
  }

  addEnemy(opts) {
    const enemy = new Enemy(this.group, opts);
    this.enemies.push(enemy);
    if (opts.isBoss) this.activeBoss = enemy;
    return enemy;
  }

  addPortal(x, y, z, label, color, onEnter) {
    const g = new THREE.Group();
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.18, 10, 28, Math.PI),
      stdMat(0xffe6f2, { emissive: color, emissiveIntensity: 0.45 })
    );
    arch.position.y = 1.6;
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(1.62, 24, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    fill.position.y = 1.6;
    g.add(arch, fill);
    g.position.set(x, y, z);
    this.group.add(g);

    const inter = {
      x, y, z,
      radius: 2.6,
      label,
      active: true,
      mesh: g,
      onInteract: onEnter,
    };
    this.interactables.push(inter);
    return inter;
  }

  setSky(bgColor, fogColor, fogNear, fogFar, ambientColor, ambientInt, sunColor, sunInt) {
    this.scene.background = new THREE.Color(bgColor);
    this.scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
    this.engine.setLighting(ambientColor, ambientInt, sunColor, sunInt);
  }

  getBaseHeight(_x, _z) {
    return 0;
  }

  getGroundHeight(x, z, curY) {
    let bestY = this.hasFloor ? this.getBaseHeight(x, z) : -99;
    let bestPlat = null;
    for (const p of this.platforms) {
      if (!p.active) continue;
      if (x >= p.minX - 0.15 && x <= p.maxX + 0.15 && z >= p.minZ - 0.15 && z <= p.maxZ + 0.15) {
        if (curY >= p.y - 0.85 && p.y > bestY) {
          bestY = p.y;
          bestPlat = p;
        }
      }
    }
    return { y: bestY, platform: bestPlat };
  }

  resolveHorizontal(x, z, y, r) {
    let rx = x;
    let rz = z;
    if (this.hasFloor) {
      const dist = Math.hypot(rx, rz);
      if (dist > this.boundsRadius) {
        rx = (rx / dist) * this.boundsRadius;
        rz = (rz / dist) * this.boundsRadius;
      }
    }
    for (const c of this.colliders) {
      if (!c.active || y > c.maxY - 0.2) continue;
      if (c.type === 'circle') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const d = Math.hypot(dx, dz);
        const minD = r + c.r;
        if (d < minD && d > 0.0001) {
          rx = c.x + (dx / d) * minD;
          rz = c.z + (dz / d) * minD;
        }
      } else if (c.type === 'box') {
        const cx = THREE.MathUtils.clamp(rx, c.minX, c.maxX);
        const cz = THREE.MathUtils.clamp(rz, c.minZ, c.maxZ);
        const dx = rx - cx;
        const dz = rz - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < r * r) {
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            rx = cx + (dx / d) * r;
            rz = cz + (dz / d) * r;
          } else {
            const dl = Math.abs(rx - c.minX);
            const dr = Math.abs(c.maxX - rx);
            const dt = Math.abs(rz - c.minZ);
            const db = Math.abs(c.maxZ - rz);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) rx = c.minX - r;
            else if (m === dr) rx = c.maxX + r;
            else if (m === dt) rz = c.minZ - r;
            else rz = c.maxZ + r;
          }
        }
      }
    }
    return { x: rx, z: rz };
  }

  setObjective(x, z, label, questText) {
    this.objectivePos = x !== null ? new THREE.Vector3(x, 0, z) : null;
    this.objectiveLabel = label || '';
    if (questText) this.questText = questText;
  }

  onBoltHit(_pos) {
    return false;
  }

  update(dt, time, player) {
    this.time = time;
    const senseActive = player.senseTimer > 0;

    // Collectibles spin & pickup
    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 1.9;
      c.mesh.position.y = c.baseY + Math.sin(time * 3 + c.x) * 0.16;
      if (c.secret) {
        const s = senseActive ? 1.38 + Math.sin(time * 7) * 0.15 : 1;
        c.mesh.scale.set(s, s, s);
      }
      const d = Math.hypot(player.pos.x - c.x, player.pos.z - c.z);
      if (d < 1.35 && Math.abs(player.pos.y - c.y) < 2.2) {
        c.collected = true;
        c.mesh.visible = false;
        this.engine.audio.playSfx('collect');
        this.engine.particles.emitBurst(new THREE.Vector3(c.x, c.y + 1, c.z), c.kind === 'heart' ? 0xff9ec7 : 0xffe066, 20, 4.5, 0.65, -1);
        if (c.onCollect) c.onCollect();
      }
    }

    for (const l of this.saveLanterns) {
      l.orb.rotation.y += dt * 1.2;
      l.ring.rotation.z += dt * 0.7;
    }

    for (const fn of this.animated) {
      fn(dt, time, player);
    }

    // Secret highlight pulse for Star Sense
    for (const m of this.secretHighlights) {
      if (!m.visible) continue;
      if (senseActive) {
        m.scale.setScalar(1.0 + Math.sin(time * 8) * 0.08 + 0.12);
      }
    }
  }

  dispose() {
    for (const e of this.enemies) e.dispose();
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}
