import * as THREE from 'three';
import { makeStarMesh } from './CharacterModels.js';

export function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.double ? THREE.DoubleSide : THREE.FrontSide,
    map: opts.map ?? null,
  });
}

export function createTree(x, y, z, style = 'pastel', scale = 1) {
  const g = new THREE.Group();
  const trunkColor = style === 'woods' ? 0x3b2c40 : style === 'kingdom' ? 0x6f617f : 0x8f6254;
  const leafColors = {
    pastel: [0xffb7d5, 0xffd1e8, 0xa8e6b8],
    village: [0x8ee0a8, 0xffc4dc, 0xffe4a3],
    woods: [0x2a3f57, 0x3a3260, 0x264852],
    kingdom: [0xd9c2f2, 0xb8a3d8, 0xf7cce4],
  };
  const pal = leafColors[style] || leafColors.pastel;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.42 * scale, 2.5 * scale, 8), stdMat(trunkColor));
  trunk.position.y = 1.25 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const lColor = pal[Math.floor(Math.random() * pal.length)];
  const foliage = new THREE.Group();
  const mainLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 * scale, 1), stdMat(lColor, { roughness: 0.85 }));
  mainLeaf.position.y = 3.0 * scale;
  mainLeaf.scale.set(1.08, 0.92, 1.08);
  mainLeaf.castShadow = true;
  foliage.add(mainLeaf);
  const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 * scale, 0), stdMat(pal[(Math.floor(Math.random() * pal.length))]));
  sub1.position.set(0.85 * scale, 2.6 * scale, 0.4 * scale);
  foliage.add(sub1);
  g.add(foliage);

  g.position.set(x, y, z);
  return g;
}

export function createLamp(x, y, z, color = 0xffe28a, gothic = false) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 3.0, 6), stdMat(gothic ? 0x3a2848 : 0x5d4469));
  pole.position.y = 1.5;
  pole.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 6), stdMat(gothic ? 0x2e1e3a : 0x5d4469));
  cap.position.y = 3.18;
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), stdMat(color, { emissive: color, emissiveIntensity: 1.5 }));
  bulb.position.y = 2.86;
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), stdMat(0xf48fb1));
  bow.position.set(0, 2.25, 0.14);
  g.add(pole, cap, bulb, bow);
  g.position.set(x, y, z);
  return { mesh: g, bulb };
}

export function createCottage(x, y, z, roofColor = 0xf48fb1, wallColor = 0xfff5f8, rotY = 0) {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 4.4), stdMat(wallColor, { roughness: 0.85 }));
  walls.position.y = 1.7;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.6, 4), stdMat(roofColor, { roughness: 0.65 }));
  roof.position.y = 4.6;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.96);
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 0.18), stdMat(0x6d477a));
  door.position.set(0, 0.95, 2.22);
  g.add(door);

  const winMat = stdMat(0xffe99c, { emissive: 0xffd066, emissiveIntensity: 0.85 });
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.15), winMat);
  winL.position.set(-1.55, 1.85, 2.2);
  const winR = winL.clone();
  winR.position.x = 1.55;
  g.add(winL, winR);

  // Cute bow accent on the peak
  const ribbon = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), stdMat(0xffe066, { emissive: 0xffca40, emissiveIntensity: 0.5 }));
  ribbon.position.set(0, 3.65, 2.35);
  g.add(ribbon);

  g.position.set(x, y, z);
  g.rotation.y = rotY;
  return g;
}

export function createFlowerField(count, areaFn, colors = [0xffb7d5, 0xfff0a8, 0xd8b9f8, 0xffffff]) {
  const geo = new THREE.DodecahedronGeometry(0.18, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x221122, emissiveIntensity: 0.12 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const p = areaFn(i);
    dummy.position.set(p.x, p.y + 0.15, p.z);
    const s = 0.7 + Math.random() * 0.8;
    dummy.scale.set(s, s * 0.7, s);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    c.setHex(colors[i % colors.length]);
    inst.setColorAt(i, c);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

export function createStarCollectible(x, y, z, color = 0xffe066) {
  const g = new THREE.Group();
  const star = makeStarMesh(0.46, color);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 16),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  g.add(star, halo);
  g.position.set(x, y + 1.0, z);
  return g;
}

export function createHeartCrystal(x, y, z, color = 0xff7fb0) {
  const g = new THREE.Group();
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    stdMat(color, { emissive: color, emissiveIntensity: 0.85, roughness: 0.2 })
  );
  g.add(crystal);
  g.position.set(x, y + 1.0, z);
  return g;
}

export function createSaveLantern(x, y, z) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.4, 8), stdMat(0xe8dcf5));
  base.position.y = 0.2;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.8, 8), stdMat(0x5b406b));
  post.position.y = 1.1;
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), stdMat(0xffe07d, { emissive: 0xffc857, emissiveIntensity: 1.4 }));
  orb.position.y = 2.15;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 6, 24), stdMat(0xffb7d5, { emissive: 0xff80ab, emissiveIntensity: 0.7 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  g.add(base, post, orb, ring);
  g.position.set(x, y, z);
  return { mesh: g, orb, ring };
}

/**
 * The iconic Two Stars connected by a glowing Crimson Red Thread
 */
export function createRedThreadShrine(x, y, z) {
  const g = new THREE.Group();
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.5, 16), stdMat(0xf4e8f7, { roughness: 0.5 }));
  dais.position.y = 0.25;
  dais.receiveShadow = true;
  g.add(dais);

  const starA = makeStarMesh(0.68, 0xffe484);
  starA.position.set(-1.55, 3.0, 0);
  const starB = makeStarMesh(0.68, 0xff9ec7);
  starB.position.set(1.55, 3.0, 0);
  g.add(starA, starB);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, 2.95, 0),
    new THREE.Vector3(-0.4, 2.15, 0.3),
    new THREE.Vector3(0.4, 2.55, -0.25),
    new THREE.Vector3(1.45, 2.95, 0),
  ]);
  const thread = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.055, 8, false),
    stdMat(0xff3b63, { emissive: 0xe6204e, emissiveIntensity: 1.4, roughness: 0.3 })
  );
  g.add(thread);
  g.position.set(x, y, z);
  return { mesh: g, starA, starB, thread };
}
