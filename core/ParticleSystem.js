import * as THREE from 'three';
import { getGlowTexture } from './Materials.js';

export class ParticleSystem {
  constructor(scene, maxParticles = 280) {
    this.scene = scene;
    this.max = maxParticles;
    this.particles = [];
    this.cursor = 0;

    this.positions = new Float32Array(this.max * 3);
    this.colors = new Float32Array(this.max * 3);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.42,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    for (let i = 0; i < this.max; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0, y: -999, z: 0,
        vx: 0, vy: 0, vz: 0,
        r: 1, g: 1, b: 1,
        gravity: 0,
      });
      this.positions[i * 3 + 1] = -999;
    }

    // Ambient floating field (petals, fireflies, snow, stars)
    this.ambientPoints = null;
    this.ambientVel = null;
    this.ambientMode = 'petals';
  }

  setAmbientMode(mode, count = 160) {
    this.ambientMode = mode;
    if (this.ambientPoints) {
      this.scene.remove(this.ambientPoints);
      this.ambientPoints.geometry.dispose();
      this.ambientPoints.material.dispose();
      this.ambientPoints = null;
    }
    if (count <= 0) return;

    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const vel = [];

    const paletteMap = {
      petals: [0xffc1dc, 0xffe4f1, 0xfff5d6],
      village: [0xfff0c2, 0xffd0e6, 0xd8c8ff],
      fireflies: [0xffe77d, 0x99ffcf, 0xc3a8ff],
      kingdom: [0xe6d4ff, 0xffd8ea, 0xfff0b0],
      stars: [0xffffff, 0xffde8a, 0xdcb8ff, 0xffa8cc],
      snow: [0xffffff, 0xf2f6ff, 0xffeef8],
    };
    const pal = paletteMap[mode] || paletteMap.petals;
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 1] = 1 + Math.random() * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 70;
      c.setHex(pal[i % pal.length]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      vel.push({
        dx: (Math.random() - 0.5) * (mode === 'snow' ? 0.6 : 0.9),
        dy: mode === 'snow' ? -(1.2 + Math.random() * 1.1) : mode === 'petals' ? -(0.6 + Math.random() * 0.6) : (Math.random() - 0.5) * 0.5,
        dz: (Math.random() - 0.5) * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: mode === 'snow' ? 0.38 : mode === 'fireflies' ? 0.44 : 0.36,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: mode === 'snow' ? 0.95 : 0.85,
      depthWrite: false,
      blending: mode === 'petals' ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    this.ambientPoints = new THREE.Points(geo, mat);
    this.ambientPoints.frustumCulled = false;
    this.ambientVel = vel;
    this.scene.add(this.ambientPoints);
  }

  emitBurst(origin, colorHex = 0xffe484, count = 18, speed = 4.5, life = 0.7, gravity = -2.2) {
    const color = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.max;
      p.active = true;
      p.life = 0;
      p.maxLife = life * (0.65 + Math.random() * 0.65);
      p.x = origin.x + (Math.random() - 0.5) * 0.35;
      p.y = origin.y + (Math.random() - 0.5) * 0.35;
      p.z = origin.z + (Math.random() - 0.5) * 0.35;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI;
      const sp = speed * (0.4 + Math.random() * 0.8);
      p.vx = Math.cos(theta) * Math.cos(phi) * sp;
      p.vy = Math.abs(Math.sin(phi)) * sp + 0.8;
      p.vz = Math.sin(theta) * Math.cos(phi) * sp;
      p.r = color.r;
      p.g = color.g;
      p.b = color.b;
      p.gravity = gravity;
    }
  }

  emitTrail(origin, colorHex = 0xd9a7ff, count = 2) {
    const color = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.max;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.25;
      p.x = origin.x + (Math.random() - 0.5) * 0.3;
      p.y = origin.y + (Math.random() - 0.5) * 0.2;
      p.z = origin.z + (Math.random() - 0.5) * 0.3;
      p.vx = (Math.random() - 0.5) * 0.6;
      p.vy = 0.6 + Math.random() * 0.8;
      p.vz = (Math.random() - 0.5) * 0.6;
      p.r = color.r;
      p.g = color.g;
      p.b = color.b;
      p.gravity = 0.2;
    }
  }

  update(dt, time, focusPos) {
    let dirty = false;
    for (let i = 0; i < this.max; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.positions[i * 3 + 1] = -999;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const fade = 1 - p.life / p.maxLife;
      this.positions[i * 3] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;
      this.colors[i * 3] = p.r * fade;
      this.colors[i * 3 + 1] = p.g * fade;
      this.colors[i * 3 + 2] = p.b * fade;
    }
    if (dirty) {
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.color.needsUpdate = true;
    }

    if (this.ambientPoints && focusPos) {
      const posAttr = this.ambientPoints.geometry.attributes.position;
      const arr = posAttr.array;
      const vels = this.ambientVel;
      for (let i = 0; i < vels.length; i++) {
        const v = vels[i];
        const idx = i * 3;
        arr[idx] += (v.dx + Math.sin(time + v.phase) * 0.55) * dt;
        arr[idx + 1] += v.dy * dt;
        arr[idx + 2] += (v.dz + Math.cos(time * 0.8 + v.phase) * 0.55) * dt;

        if (arr[idx + 1] < focusPos.y - 2) arr[idx + 1] = focusPos.y + 18;
        if (arr[idx + 1] > focusPos.y + 22) arr[idx + 1] = focusPos.y + 1;
        if (arr[idx] - focusPos.x > 35) arr[idx] -= 70;
        if (arr[idx] - focusPos.x < -35) arr[idx] += 70;
        if (arr[idx + 2] - focusPos.z > 35) arr[idx + 2] -= 70;
        if (arr[idx + 2] - focusPos.z < -35) arr[idx + 2] += 70;
      }
      posAttr.needsUpdate = true;
    }
  }
}
