import * as THREE from 'three';
import { createIzzyModel } from './CharacterModels.js';
import { ABILITIES } from '../data/config.js';

export class Player {
  constructor(scene, particles, audio) {
    this.scene = scene;
    this.particles = particles;
    this.audio = audio;

    this.model = createIzzyModel();
    this.mesh = this.model.root;
    this.scene.add(this.mesh);

    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.facing = 0; // radians
    this.radius = 0.48;

    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.stepTimer = 0;

    this.maxHp = 5;
    this.hp = 5;
    this.energy = 100;
    this.invulnTimer = 0;
    this.shieldTimer = 0;
    this.dashTimer = 0;
    this.dashDir = new THREE.Vector3(0, 0, 1);
    this.senseTimer = 0;
    this.castAnimTimer = 0;
    this.blinkTimer = 2.5;
    this.isBlinking = false;

    this.cooldowns = { bolt: 0, dash: 0, shield: 0, burst: 0, sense: 0 };
    this.checkpoint = new THREE.Vector3(0, 0.2, 0);
    this.animTime = 0;
  }

  setPosition(x, y, z, facing = null) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    if (facing !== null) this.facing = facing;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.facing;
  }

  setCheckpoint(x, y, z) {
    this.checkpoint.set(x, y + 0.1, z);
  }

  respawnAtCheckpoint() {
    this.setPosition(this.checkpoint.x, this.checkpoint.y, this.checkpoint.z);
    this.hp = this.maxHp;
    this.energy = 100;
    this.invulnTimer = 1.6;
    this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xffe484, 24, 4, 0.8, -1);
  }

  update(dt, input, cameraYaw, chapter) {
    this.animTime += dt;

    // Cooldowns & energy regen
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    this.energy = Math.min(100, this.energy + dt * 15);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.castAnimTimer > 0) this.castAnimTimer -= dt;

    // Shield aura
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      this.model.shieldMesh.visible = true;
      this.model.shieldRing.visible = true;
      this.model.shieldRing.rotation.z += dt * 3;
      this.model.shieldMesh.material.opacity = 0.22 + Math.sin(this.animTime * 8) * 0.08;
    } else {
      this.model.shieldMesh.visible = false;
      this.model.shieldRing.visible = false;
    }

    if (this.senseTimer > 0) {
      this.senseTimer -= dt;
    }

    // Movement vector relative to camera yaw
    const move = input.sampleMove();
    const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, move.y)
      .addScaledVector(right, move.x);
    const moveMag = Math.min(1, moveDir.length());
    if (moveMag > 0.01) moveDir.normalize();

    if (input.consumeJump()) {
      this.jumpBuffer = 0.14;
    } else if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vel.x = this.dashDir.x * 16.5;
      this.vel.z = this.dashDir.z * 16.5;
      this.particles.emitTrail(this.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xd9a7ff, 2);
    } else {
      const targetSpeed = moveMag * (move.sprint ? 9.4 : 6.4);
      const accel = this.grounded ? 14 : 8;
      this.vel.x += (moveDir.x * targetSpeed - this.vel.x) * Math.min(1, accel * dt);
      this.vel.z += (moveDir.z * targetSpeed - this.vel.z) * Math.min(1, accel * dt);
    }

    // Smooth turn toward movement
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (moveMag > 0.08 && this.dashTimer <= 0) {
      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += diff * Math.min(1, dt * 13);
    }

    // Gravity & Jump (with coyote time + jump buffer)
    if (this.grounded) {
      this.coyoteTimer = 0.13;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.vel.y = 10.6;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.audio.playSfx('jump');
      this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), 0xffe4f2, 7, 2.2, 0.35, -1);
    }

    this.vel.y -= 25 * dt;
    if (this.vel.y < -24) this.vel.y = -24;

    // Integrate horizontal & resolve colliders
    const nextX = this.pos.x + this.vel.x * dt;
    const nextZ = this.pos.z + this.vel.z * dt;
    const resolved = chapter ? chapter.resolveHorizontal(nextX, nextZ, this.pos.y, this.radius) : { x: nextX, z: nextZ };
    this.pos.x = resolved.x;
    this.pos.z = resolved.z;

    // Vertical & platforms
    const prevGrounded = this.grounded;
    this.pos.y += this.vel.y * dt;
    const groundInfo = chapter ? chapter.getGroundHeight(this.pos.x, this.pos.z, this.pos.y) : { y: 0, platform: null };
    if (this.pos.y <= groundInfo.y && this.vel.y <= 0.2) {
      if (!prevGrounded && this.vel.y < -4) {
        this.audio.playSfx('land');
        this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.08, 0)), 0xffffff, 5, 1.8, 0.3, -1);
      }
      this.pos.y = groundInfo.y;
      this.vel.y = 0;
      this.grounded = true;
      if (groundInfo.platform && groundInfo.platform.onStep) {
        groundInfo.platform.onStep();
      }
    } else if (this.pos.y > groundInfo.y + 0.08) {
      this.grounded = false;
    }

    // Fall safety (void recovery in Chapter 5 or ponds)
    if (this.pos.y < -12) {
      this.takeDamage(1, true);
      this.setPosition(this.checkpoint.x, this.checkpoint.y, this.checkpoint.z);
    }

    // Footsteps
    if (this.grounded && horizSpeed > 1.2) {
      this.stepTimer -= dt * (horizSpeed / 6);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.32;
        this.audio.playSfx('step');
      }
    }

    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.facing;
    this.animate(dt, horizSpeed);

    // Invulnerability blink visibility
    this.mesh.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;
  }

  animate(dt, speed) {
    const t = this.animTime;
    const m = this.model;
    const moving = speed > 0.35;

    // Blink
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.12 : 2.2 + Math.random() * 2.5;
    }
    const eyeScaleY = this.isBlinking ? 0.15 : 1.15;
    m.eyeL.scale.y = eyeScaleY;
    m.eyeR.scale.y = eyeScaleY;

    // Body hop / breathing
    if (!this.grounded) {
      m.bodyPivot.position.y = 0.05;
      m.bodyPivot.rotation.x = THREE.MathUtils.clamp(-this.vel.y * 0.03, -0.25, 0.28);
      m.earLPivot.rotation.x = THREE.MathUtils.clamp(this.vel.y * 0.07, -0.5, 0.65);
      m.earRPivot.rotation.x = m.earLPivot.rotation.x;
    } else if (moving) {
      const freq = 9 + speed * 0.9;
      m.bodyPivot.position.y = Math.abs(Math.sin(t * freq)) * 0.12;
      m.bodyPivot.rotation.x = 0.09;
      m.legL.rotation.x = Math.sin(t * freq) * 0.55;
      m.legR.rotation.x = -Math.sin(t * freq) * 0.55;
      m.armL.rotation.x = -Math.sin(t * freq) * 0.45;
      m.armR.rotation.x = Math.sin(t * freq) * 0.45;
      m.earLPivot.rotation.x = -0.25 - Math.abs(Math.sin(t * freq)) * 0.22;
      m.earRPivot.rotation.x = -0.22 - Math.abs(Math.cos(t * freq)) * 0.22;
      m.tail.position.y = 0.44 + Math.sin(t * freq * 2) * 0.03;
    } else {
      m.bodyPivot.position.y = Math.sin(t * 2.8) * 0.03;
      m.bodyPivot.rotation.x = 0;
      m.legL.rotation.x = 0;
      m.legR.rotation.x = 0;
      m.armL.rotation.x = Math.sin(t * 2.2) * 0.06;
      m.armR.rotation.x = -Math.sin(t * 2.2) * 0.06;
      m.earLPivot.rotation.x = Math.sin(t * 1.9) * 0.08;
      m.earRPivot.rotation.x = Math.sin(t * 1.9 + 0.5) * 0.08;
    }

    if (this.castAnimTimer > 0) {
      m.armR.rotation.x = -1.15;
      m.armL.rotation.x = -0.65;
    }

    // Sparkly star charm gentle twist
    m.starCharm.rotation.y = Math.sin(t * 3) * 0.35;
  }

  canCast(abilityKey) {
    const ab = ABILITIES[abilityKey];
    if (!ab) return false;
    return this.cooldowns[abilityKey] <= 0 && this.energy >= ab.cost;
  }

  spendAbility(abilityKey) {
    const ab = ABILITIES[abilityKey];
    this.cooldowns[abilityKey] = ab.cooldown;
    this.energy = Math.max(0, this.energy - ab.cost);
    this.castAnimTimer = 0.26;
  }

  startDash() {
    this.dashDir.set(Math.sin(this.facing), 0, Math.cos(this.facing)).normalize();
    this.dashTimer = 0.24;
    this.invulnTimer = Math.max(this.invulnTimer, 0.32);
    this.audio.playSfx('dash');
    this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xd9a7ff, 14, 4.2, 0.45, -1);
  }

  activateShield() {
    this.shieldTimer = ABILITIES.shield.duration;
    this.audio.playSfx('shield');
    this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.85, 0)), 0x9be7ff, 16, 3.8, 0.5, 0);
  }

  activateSense() {
    this.senseTimer = ABILITIES.sense.duration;
    this.audio.playSfx('sense');
    this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xb4ffd8, 22, 6.2, 0.75, 0);
  }

  takeDamage(amount = 1, ignoreShield = false) {
    if (this.invulnTimer > 0 && !ignoreShield) return false;
    if (this.shieldTimer > 0 && !ignoreShield) {
      this.shieldTimer = Math.max(0, this.shieldTimer - 1.2);
      this.audio.playSfx('shield');
      this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0x9be7ff, 14, 4.5, 0.4, 0);
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.2;
    this.audio.playSfx('hurt');
    this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xff6b95, 16, 4.2, 0.45, -2);
    return true;
  }

  heal(amount = 1) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xffa6c9, 12, 3.0, 0.5, 0.5);
  }
}
