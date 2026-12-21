import * as THREE from 'three';

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.68,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

function makeStarMesh(radius = 0.14, color = 0xffe066) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  geo.center();
  return new THREE.Mesh(geo, mat(color, { emissive: color, emissiveIntensity: 0.65, roughness: 0.25 }));
}

function makeBow(color = 0xf48fb1, scale = 1) {
  const g = new THREE.Group();
  const m = mat(color, { roughness: 0.5 });
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 10, 8), m);
  l.scale.set(1.2, 0.75, 0.55);
  l.position.x = -0.11 * scale;
  const r = l.clone();
  r.position.x = 0.11 * scale;
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.06 * scale, 8, 8), mat(0x6e478c));
  g.add(l, r, c);
  return g;
}

/**
 * Izzy — The white fluffy bunny with pink & purple details, animated ears,
 * cute expressive blinking face, Kuromi-cute star charm, and fluffy tail.
 */
export function createIzzyModel() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const fur = mat(0xfff9fc, { roughness: 0.85 });
  const pink = mat(0xffb7d5, { roughness: 0.7 });
  const purple = mat(0x7c549e, { roughness: 0.55 });
  const plum = mat(0x3a2346, { roughness: 0.4 });
  const eyeMat = mat(0x281833, { roughness: 0.15, metalness: 0.1 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xffa6c9, transparent: true, opacity: 0.68 });

  // Dress / pastel capelet body
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.64, 14), pink);
  skirt.position.y = 0.56;
  skirt.castShadow = true;
  bodyPivot.add(skirt);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.05, 8, 16), purple);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.27;
  bodyPivot.add(trim);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), fur);
  torso.position.y = 0.72;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Cute lavender collar + magical star charm
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), purple);
  collar.rotation.x = Math.PI / 2 + 0.15;
  collar.position.set(0, 0.9, 0.04);
  bodyPivot.add(collar);

  const starCharm = makeStarMesh(0.11, 0xffe066);
  starCharm.position.set(0, 0.83, 0.31);
  bodyPivot.add(starCharm);

  // Fluffy bunny tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), fur);
  tail.position.set(0, 0.44, -0.37);
  tail.castShadow = true;
  bodyPivot.add(tail);

  // Legs / little boots
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.16, 4, 8), fur);
  legL.position.set(-0.16, 0.16, 0.03);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.16;
  bodyPivot.add(legL, legR);

  const shoeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), plum);
  shoeL.scale.set(1, 0.65, 1.3);
  shoeL.position.set(-0.16, 0.07, 0.08);
  const shoeR = shoeL.clone();
  shoeR.position.x = 0.16;
  bodyPivot.add(shoeL, shoeR);

  // Arms
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 4, 8), fur);
  armL.position.set(-0.37, 0.72, 0.04);
  armL.rotation.z = 0.38;
  armL.castShadow = true;
  const armR = armL.clone();
  armR.position.x = 0.37;
  armR.rotation.z = -0.38;
  bodyPivot.add(armL, armR);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.02);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), fur);
  skull.scale.set(1.06, 0.96, 0.98);
  skull.castShadow = true;
  head.add(skull);

  // Cute fluffy cheeks
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), blushMat);
  cheekL.scale.set(1.2, 0.7, 0.4);
  cheekL.position.set(-0.24, -0.08, 0.36);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.24;
  head.add(cheekL, cheekR);

  // Expressive eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), eyeMat);
  eyeL.scale.set(0.88, 1.15, 0.65);
  eyeL.position.set(-0.155, 0.02, 0.385);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.155;
  const shineL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), shineMat);
  shineL.position.set(-0.17, 0.055, 0.425);
  const shineR = shineL.clone();
  shineR.position.set(0.14, 0.055, 0.425);
  head.add(eyeL, eyeR, shineL, shineR);

  // Little pink nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), pink);
  nose.scale.set(1.2, 0.8, 0.8);
  nose.position.set(0, -0.05, 0.415);
  head.add(nose);

  // Long animated bunny ears
  const earLPivot = new THREE.Group();
  earLPivot.position.set(-0.18, 0.35, -0.02);
  const earOuterL = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.48, 6, 10), fur);
  earOuterL.scale.set(1, 1, 0.62);
  earOuterL.position.y = 0.32;
  earOuterL.castShadow = true;
  const earInnerL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.36, 6, 8), pink);
  earInnerL.scale.set(1, 1, 0.5);
  earInnerL.position.set(0, 0.31, 0.045);
  earLPivot.add(earOuterL, earInnerL);
  earLPivot.rotation.z = 0.16;

  // Bow on left ear (Hello Kitty / Kuromi inspired)
  const bow = makeBow(0xf48fb1, 1.05);
  bow.position.set(-0.08, 0.1, 0.12);
  bow.rotation.z = -0.2;
  earLPivot.add(bow);

  const earRPivot = new THREE.Group();
  earRPivot.position.set(0.18, 0.35, -0.02);
  const earOuterR = earOuterL.clone();
  const earInnerR = earInnerL.clone();
  earRPivot.add(earOuterR, earInnerR);
  earRPivot.rotation.z = -0.16;

  head.add(earLPivot, earRPivot);

  // Star Shield aura (hidden by default)
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 16),
    new THREE.MeshBasicMaterial({
      color: 0x9be7ff,
      transparent: true,
      opacity: 0.28,
      wireframe: false,
      depthWrite: false,
    })
  );
  shieldMesh.position.y = 0.85;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.035, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.8 })
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.85;
  shieldRing.visible = false;
  root.add(shieldRing);

  return {
    root,
    bodyPivot,
    head,
    earLPivot,
    earRPivot,
    armL,
    armR,
    legL,
    legR,
    tail,
    starCharm,
    eyeL,
    eyeR,
    shieldMesh,
    shieldRing,
  };
}

/**
 * Ramens — The ginger/orange kitten with purple & red details.
 * disguise: 'kitten' | 'stranger' | 'traveller' | 'guardian'
 */
export function createRamensModel(disguise = 'kitten') {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const ginger = mat(0xf29446, { roughness: 0.78 });
  const gingerDark = mat(0xc76428, { roughness: 0.75 });
  const cream = mat(0xfff1dc, { roughness: 0.85 });
  const purple = mat(0x5d377a, { roughness: 0.6 });
  const red = mat(0xd93f5d, { roughness: 0.55 });
  const eyeMat = mat(0x3a2414, { roughness: 0.15 });
  const amberMat = mat(0xffc94d, { emissive: 0xffa726, emissiveIntensity: 0.45 });

  // Torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), ginger);
  torso.position.y = 0.58;
  torso.scale.set(0.95, 1.12, 0.92);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), cream);
  belly.position.set(0, 0.56, 0.17);
  bodyPivot.add(belly);

  // Legs
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 4, 8), ginger);
  legL.position.set(-0.14, 0.16, 0.04);
  const legR = legL.clone();
  legR.position.x = 0.14;
  bodyPivot.add(legL, legR);

  // Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.4, -0.26);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 5, 8), ginger);
  tailMesh.position.set(0, 0.22, -0.14);
  tailMesh.rotation.x = -0.7;
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), red);
  tailTip.position.set(0, 0.39, -0.3);
  tailPivot.add(tailMesh, tailTip);
  bodyPivot.add(tailPivot);

  // Signature purple & red scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 8, 16), purple);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.84;
  bodyPivot.add(scarf);
  const scarfEnd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.05), red);
  scarfEnd.position.set(0.18, 0.64, 0.23);
  scarfEnd.rotation.z = 0.18;
  bodyPivot.add(scarfEnd);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.04);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), ginger);
  skull.scale.set(1.06, 0.94, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Forehead stripes
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.08), gingerDark);
  stripe.position.set(0, 0.2, 0.31);
  head.add(stripe);

  // Pointy cat ears
  const earGeo = new THREE.ConeGeometry(0.14, 0.28, 6);
  const earL = new THREE.Mesh(earGeo, ginger);
  earL.position.set(-0.22, 0.3, 0);
  earL.rotation.z = 0.25;
  const earR = earL.clone();
  earR.position.x = 0.22;
  earR.rotation.z = -0.25;
  const innerL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 6), mat(0xffb8c4));
  innerL.position.set(-0.22, 0.29, 0.05);
  innerL.rotation.z = 0.25;
  const innerR = innerL.clone();
  innerR.position.x = 0.22;
  innerR.rotation.z = -0.25;
  head.add(earL, earR, innerL, innerR);

  // Eyes (warm amber glow for disguises)
  const useAmber = disguise !== 'kitten';
  const eMat = useAmber ? amberMat : eyeMat;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), eMat);
  eyeL.position.set(-0.14, 0.02, 0.32);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  head.add(eyeL, eyeR);

  if (!useAmber) {
    const sL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sL.position.set(-0.155, 0.045, 0.36);
    const sR = sL.clone();
    sR.position.set(0.125, 0.045, 0.36);
    head.add(sL, sR);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), red);
  nose.position.set(0, -0.04, 0.345);
  head.add(nose);

  // Disguise layers
  const disguiseGroup = new THREE.Group();
  root.add(disguiseGroup);

  if (disguise === 'stranger') {
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.15, 14), purple);
    cloak.position.y = 0.62;
    cloak.castShadow = true;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), purple);
    hood.position.set(0, 1.16, -0.02);
    hood.rotation.x = -0.25;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 18), red);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.08;
    disguiseGroup.add(cloak, hood, hem);
  } else if (disguise === 'traveller') {
    const coat = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.85, 12), mat(0x523966));
    coat.position.y = 0.48;
    coat.castShadow = true;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.06, 16), purple);
    brim.position.y = 1.4;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.55, 12), mat(0x422a54));
    crown.position.y = 1.68;
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 8, 16), red);
    hatBand.rotation.x = Math.PI / 2;
    hatBand.position.y = 1.45;
    // Glowing traveller lantern
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      mat(0xffe17d, { emissive: 0xffc857, emissiveIntensity: 1.2 })
    );
    lantern.position.set(-0.5, 0.82, 0.35);
    disguiseGroup.add(coat, brim, crown, hatBand, lantern);
  } else if (disguise === 'guardian') {
    const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.28, 8), mat(0x3a2452));
    mantle.position.y = 0.68;
    mantle.castShadow = true;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 16), mat(0xffd670, { emissive: 0xffc14d, emissiveIntensity: 0.4 }));
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.1;
    // Floating star halo
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 24), mat(0xffde70, { emissive: 0xffd050, emissiveIntensity: 0.9 }));
    halo.position.set(0, 1.55, -0.18);
    // Stylish mask with glowing eyes
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.12), mat(0xf6f0ff));
    mask.position.set(0, 1.15, 0.34);
    const mAccent = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), red);
    mAccent.position.set(0, 1.25, 0.4);
    disguiseGroup.add(mantle, trim, halo, mask, mAccent);
  }

  return { root, bodyPivot, head, tailPivot, disguiseGroup };
}

/**
 * Cute Animal Crossing-inspired villager NPC models
 */
export function createVillagerModel(species = 'bear', outfitColor = 0xf8bbd0) {
  const g = new THREE.Group();
  const colors = {
    bear: 0xd9a77c,
    frog: 0x8fd694,
    lamb: 0xfff8f2,
    fox: 0xf29f58,
    owl: 0xa68fbc,
  };
  const baseMat = mat(colors[species] || 0xf0c2d8, { roughness: 0.8 });
  const outfitMat = mat(outfitColor, { roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.62, 12), outfitMat);
  body.position.y = 0.42;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), baseMat);
  head.position.y = 0.95;
  head.castShadow = true;
  g.add(head);

  const eyeMat = mat(0x281833);
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  eL.position.set(-0.12, 0.98, 0.3);
  const eR = eL.clone();
  eR.position.x = 0.12;
  g.add(eL, eR);

  if (species === 'bear' || species === 'lamb') {
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), baseMat);
    earL.position.set(-0.26, 1.2, 0);
    const earR = earL.clone();
    earR.position.x = 0.26;
    g.add(earL, earR);
  } else if (species === 'frog') {
    const bL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), baseMat);
    bL.position.set(-0.16, 1.24, 0.08);
    const bR = bL.clone();
    bR.position.x = 0.16;
    g.add(bL, bR);
  } else if (species === 'fox' || species === 'owl') {
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), baseMat);
    earL.position.set(-0.2, 1.25, 0);
    earL.rotation.z = 0.25;
    const earR = earL.clone();
    earR.position.x = 0.2;
    earR.rotation.z = -0.25;
    g.add(earL, earR);
  }

  return g;
}

/**
 * Enemy & Boss Models
 */
export function createEnemyModel(type = 'shadowPuff') {
  const g = new THREE.Group();
  const dark = mat(0x2b193d, { roughness: 0.55 });
  const eyeGlow = mat(0xff6b95, { emissive: 0xff3b7a, emissiveIntensity: 1.2 });

  if (type === 'shadowPuff') {
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), dark);
    body.position.y = 0.6;
    body.castShadow = true;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeGlow);
    eL.position.set(-0.18, 0.68, 0.42);
    const eR = eL.clone();
    eR.position.x = 0.18;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 5), mat(0x8e56b5));
    hornL.position.set(-0.28, 1.02, 0);
    hornL.rotation.z = 0.35;
    const hornR = hornL.clone();
    hornR.position.x = 0.28;
    hornR.rotation.z = -0.35;
    g.add(body, eL, eR, hornL, hornR);
  } else if (type === 'wisp') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat(0x7c4dff, { emissive: 0x6200ea, emissiveIntensity: 0.9 }));
    core.position.y = 1.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 6, 18), mat(0xff80ab, { emissive: 0xff4081, emissiveIntensity: 0.8 }));
    ring.position.y = 1.2;
    ring.rotation.x = Math.PI / 3;
    g.add(core, ring);
  } else if (type === 'sentinel') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.7), mat(0x5b4e73, { roughness: 0.4, metalness: 0.4 }));
    body.position.y = 0.85;
    body.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.1), eyeGlow);
    visor.position.set(0, 1.15, 0.35);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 4), mat(0xffd670));
    crown.position.y = 1.62;
    g.add(body, visor, crown);
  } else if (type === 'boss_stalker') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), mat(0x21112e));
    body.position.y = 1.2;
    body.scale.set(1.1, 0.95, 1.2);
    body.castShadow = true;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), eyeGlow);
    eL.position.set(-0.42, 1.45, 1.0);
    const eR = eL.clone();
    eR.position.x = 0.42;
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 5), mat(0x51266e));
      sp.position.set(Math.cos(i * 1.05) * 0.95, 1.9, Math.sin(i * 1.05) * 0.75);
      sp.rotation.z = (Math.random() - 0.5) * 0.8;
      g.add(sp);
    }
    g.add(body, eL, eR);
  } else if (type === 'boss_forest') {
    // Forest Guardian — antlered shadow stag spirit
    const body = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 10), mat(0x23303d));
    body.position.y = 1.45;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), mat(0x1f2838));
    head.position.set(0, 2.8, 0.25);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.2), mat(0xf4ecf7));
    mask.position.set(0, 2.8, 0.82);
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat(0x7bffd1, { emissive: 0x00e5a0, emissiveIntensity: 1.4 }));
    eL.position.set(-0.2, 2.85, 0.94);
    const eR = eL.clone();
    eR.position.x = 0.2;
    const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.5, 6), mat(0x6d5082));
    antL.position.set(-0.68, 3.65, 0.2);
    antL.rotation.z = 0.55;
    const antR = antL.clone();
    antR.position.x = 0.68;
    antR.rotation.z = -0.55;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), mat(0xff80ab, { emissive: 0xff4081, emissiveIntensity: 1.0 }));
    orb.position.set(0, 2.0, 0.95);
    g.add(body, head, mask, eL, eR, antL, antR, orb);
  } else if (type === 'boss_king') {
    // Forgotten King — ancient pastel-gothic automaton monarch
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 2.6, 8), mat(0x4b3f63, { metalness: 0.45, roughness: 0.35 }));
    body.position.y = 1.5;
    body.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat(0xffd54f, { emissive: 0xffb300, emissiveIntensity: 1.2 }));
    core.position.set(0, 1.85, 1.05);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 0.95), mat(0xe6dff0, { roughness: 0.35 }));
    head.position.set(0, 3.25, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.15), eyeGlow);
    visor.position.set(0, 3.25, 0.46);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.1, 8, 6), mat(0xffd670, { emissive: 0xffc107, emissiveIntensity: 0.5 }));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 3.85;
    const gear = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.12, 6, 12), mat(0x9b82bd, { metalness: 0.5 }));
    gear.position.set(0, 2.2, -0.75);
    g.add(body, core, head, visor, crown, gear);
  } else if (type === 'boss_eclipse') {
    // Eclipse Sovereign — celestial final boss
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 1), mat(0x1f1336, { roughness: 0.25, metalness: 0.5 }));
    body.position.y = 2.15;
    body.castShadow = true;
    const halo1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.08, 8, 32), mat(0xff6b95, { emissive: 0xff3b7a, emissiveIntensity: 1.1 }));
    halo1.position.y = 2.15;
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.06, 8, 32), mat(0xffde70, { emissive: 0xffd050, emissiveIntensity: 0.9 }));
    halo2.position.y = 2.15;
    halo2.rotation.x = Math.PI / 3;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), mat(0xfff0f5, { emissive: 0xff4081, emissiveIntensity: 1.4 }));
    eye.position.set(0, 2.25, 1.28);
    g.add(body, halo1, halo2, eye);
  }

  return g;
}

export { makeStarMesh };
