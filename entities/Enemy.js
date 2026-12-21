import * as THREE from 'three';
import { createEnemyModel } from './CharacterModels.js';

export class Enemy {
  constructor(scene, opts) {
    this.scene = scene;
    this.type = opts.type || 'shadowPuff';
    this.name = opts.name || 'Shadow';
    this.isBoss = Boolean(opts.isBoss);
    this.maxHp = opts.hp || 3;
    this.hp = this.maxHp;
    this.speed = opts.speed || 3.4;
    this.aggroRange = opts.aggroRange || 11;
    this.attackRange = opts.attackRange || 1.45;
    this.radius = opts.radius || (this.isBoss ? 1.45 : 0.72);
    this.damage = opts.damage || 1;
    this.chaseOnly = Boolean(opts.chaseOnly);
    this.onDefeat = opts.onDefeat || null;

    this.origin = new THREE.Vector3(opts.x, opts.y || 0, opts.z);
    this.pos = this.origin.clone();
    this.mesh = createEnemyModel(this.type);
    this.mesh.position.copy(this.pos);
    this.scene.add(this.mesh);

    this.active = opts.active ?? true;
    this.mesh.visible = this.active;
    this.defeated = false;
    this.hitFlash = 0;
    this.attackCooldown = 1.2;
    this.phaseLabel = '';
    this.time = Math.random() * 6;
    this.telegraphTimer = 0;
    this.telegraphRing = null;
    this.patrolAngle = Math.random() * Math.PI * 2;
    this.shootTimer = 2.6;

    if (this.isBoss) {
      const ringGeo = new THREE.RingGeometry(2.6, 3.2, 28);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff5a8a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      this.telegraphRing = new THREE.Mesh(ringGeo, ringMat);
      this.telegraphRing.rotation.x = -Math.PI / 2;
      this.telegraphRing.visible = false;
      this.scene.add(this.telegraphRing);
    }
  }

  activate() {
    this.active = true;
    this.mesh.visible = true;
  }

  takeDamage(amount, particles, audio) {
    if (!this.active || this.defeated || this.chaseOnly) return false;
    this.hp -= amount;
    this.hitFlash = 0.16;
    audio.playSfx('hit');
    particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, this.isBoss ? 1.8 : 0.8, 0)), 0xffde70, 12, 4, 0.4, -2);

    if (this.hp <= 0) {
      this.defeated = true;
      this.active = false;
      this.mesh.visible = false;
      if (this.telegraphRing) this.telegraphRing.visible = false;
      audio.playSfx('enemyDefeat');
      particles.emitBurst(this.pos.clone().add(new THREE.Vector3(0, this.isBoss ? 2.0 : 0.9, 0)), 0xffb3d9, this.isBoss ? 48 : 24, this.isBoss ? 8 : 5, 0.9, -1);
      if (this.onDefeat) this.onDefeat(this);
      return true;
    }
    return false;
  }

  update(dt, playerPos, chapter, spawnEnemyBolt, onPlayerHit) {
    if (!this.active || this.defeated) return;
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    const toPlayer = new THREE.Vector3().subVectors(playerPos, this.pos);
    const flatDist = Math.hypot(toPlayer.x, toPlayer.z);

    // Boss phase escalation
    let moveSpeed = this.speed;
    if (this.isBoss) {
      const ratio = this.hp / this.maxHp;
      if (ratio < 0.35) {
        this.phaseLabel = 'Final Phase';
        moveSpeed *= 1.38;
      } else if (ratio < 0.7) {
        this.phaseLabel = 'Phase II';
        moveSpeed *= 1.18;
      } else {
        this.phaseLabel = 'Phase I';
      }
    }

    if (flatDist < this.aggroRange || this.isBoss || this.chaseOnly) {
      const dirX = flatDist > 0.01 ? toPlayer.x / flatDist : 0;
      const dirZ = flatDist > 0.01 ? toPlayer.z / flatDist : 1;
      if (flatDist > this.attackRange * 0.7) {
        this.pos.x += dirX * moveSpeed * dt;
        this.pos.z += dirZ * moveSpeed * dt;
      }
      this.mesh.rotation.y = Math.atan2(dirX, dirZ);

      // Boss ranged orbs & ground telegraph slam
      if (this.isBoss && spawnEnemyBolt) {
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
          const count = this.hp / this.maxHp < 0.5 ? 5 : 3;
          const baseYaw = Math.atan2(dirX, dirZ);
          for (let i = 0; i < count; i++) {
            const spread = (i - (count - 1) / 2) * 0.32;
            const a = baseYaw + spread;
            spawnEnemyBolt(
              new THREE.Vector3(this.pos.x, this.pos.y + 1.5, this.pos.z),
              new THREE.Vector3(Math.sin(a), 0, Math.cos(a)),
              this.damage
            );
          }
          this.shootTimer = this.hp / this.maxHp < 0.4 ? 2.1 : 2.9;
        }
        if (this.telegraphRing) {
          if (flatDist < 4.4) {
            this.telegraphTimer += dt;
            this.telegraphRing.visible = true;
            this.telegraphRing.position.set(this.pos.x, this.pos.y + 0.08, this.pos.z);
            const pulse = 0.8 + (this.telegraphTimer % 1.1) * 0.45;
            this.telegraphRing.scale.set(pulse, pulse, 1);
            if (this.telegraphTimer > 1.1) {
              this.telegraphTimer = 0;
              if (flatDist < 3.5) onPlayerHit(this.damage);
            }
          } else {
            this.telegraphTimer = 0;
            this.telegraphRing.visible = false;
          }
        }
      } else if (this.type === 'wisp' && spawnEnemyBolt && flatDist < 12) {
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
          spawnEnemyBolt(
            new THREE.Vector3(this.pos.x, this.pos.y + 1.2, this.pos.z),
            new THREE.Vector3(dirX, 0, dirZ),
            1
          );
          this.shootTimer = 3.2;
        }
      }
    } else {
      // Gentle patrol near spawn
      this.patrolAngle += dt * 0.6;
      const tx = this.origin.x + Math.cos(this.patrolAngle) * 2.2;
      const tz = this.origin.z + Math.sin(this.patrolAngle) * 2.2;
      this.pos.x += (tx - this.pos.x) * dt * 1.4;
      this.pos.z += (tz - this.pos.z) * dt * 1.4;
    }

    if (chapter && !this.type.includes('eclipse')) {
      const gh = chapter.getGroundHeight(this.pos.x, this.pos.z, this.pos.y + 1);
      this.pos.y = gh.y;
    }

    // Visual bob + hit scale pop
    const bob = this.type === 'wisp' ? Math.sin(this.time * 4) * 0.25 : Math.abs(Math.sin(this.time * 5)) * 0.1;
    this.mesh.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    const s = this.hitFlash > 0 ? 1.16 : 1;
    this.mesh.scale.set(s, s, s);

    // Contact hit check
    if (flatDist < this.radius + 0.52 && Math.abs(playerPos.y - this.pos.y) < 2.2 && this.attackCooldown <= 0) {
      this.attackCooldown = 1.15;
      onPlayerHit(this.damage);
    }
  }

  dispose() {
    this.scene.remove(this.mesh);
    if (this.telegraphRing) this.scene.remove(this.telegraphRing);
  }
}
