import * as THREE from 'three';
import { createMagicCircleTexture } from './textures';

export interface ActiveVfx {
  group: THREE.Group;
  age: number;
  maxAge: number;
  onUpdate: (dt: number, progress: number) => void;
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m) m.dispose();
      }
    }
  });
}

export class VfxManager {
  private scene: THREE.Scene;
  private active: ActiveVfx[] = [];
  private circleTextures: Record<string, THREE.CanvasTexture> = {};

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  private getCircleTex(color: string): THREE.CanvasTexture {
    if (!this.circleTextures[color]) {
      this.circleTextures[color] = createMagicCircleTexture(color);
    }
    return this.circleTextures[color];
  }

  public update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const fx = this.active[i];
      fx.age += dt;
      const progress = Math.min(1, fx.age / fx.maxAge);
      fx.onUpdate(dt, progress);
      if (fx.age >= fx.maxAge) {
        this.scene.remove(fx.group);
        disposeObject3D(fx.group);
        this.active.splice(i, 1);
      }
    }
  }

  public clearAll(): void {
    for (const fx of this.active) {
      this.scene.remove(fx.group);
      disposeObject3D(fx.group);
    }
    this.active = [];
  }

  public dispose(): void {
    this.clearAll();
    Object.values(this.circleTextures).forEach((t) => t.dispose());
    this.circleTextures = {};
  }

  private addFx(group: THREE.Group, maxAge: number, onUpdate: (dt: number, p: number) => void): void {
    this.scene.add(group);
    this.active.push({ group, age: 0, maxAge, onUpdate });
  }

  public spawnClickRing(x: number, z: number): void {
    const g = new THREE.Group();
    g.position.set(x, 0.05, z);
    const mat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.38, 24), mat);
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    this.addFx(g, 0.45, (_dt, p) => {
      const s = 0.7 + p * 1.4;
      ring.scale.set(s, s, 1);
      mat.opacity = 0.9 * (1 - p);
    });
  }

  public spawnSlashArc(
    pos: THREE.Vector3,
    yaw: number,
    isCrit: boolean,
    color = '#fbbf24',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 1.05, pos.z);
    g.rotation.y = yaw;

    const tiltZ = (Math.random() - 0.5) * 0.65;
    const arcMat = new THREE.MeshBasicMaterial({
      color: isCrit ? '#ff6b00' : color,
      transparent: true,
      opacity: 0.95 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.85, isCrit ? 1.95 : 1.52, 24, 1, -Math.PI * 0.48, Math.PI * 0.96),
      arcMat
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = tiltZ;

    const coreMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.9 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreArc = new THREE.Mesh(
      new THREE.RingGeometry(1.18, isCrit ? 1.68 : 1.38, 22, 1, -Math.PI * 0.42, Math.PI * 0.84),
      coreMat
    );
    coreArc.rotation.x = Math.PI / 2;
    coreArc.rotation.z = tiltZ;
    coreArc.position.y = 0.02;

    g.add(arc, coreArc);

    if (isCrit) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < 4; i++) {
        const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), sparkMat);
        bolt.rotation.z = (i / 4) * Math.PI + 0.3;
        bolt.position.z = 1.1;
        g.add(bolt);
      }
    }

    this.addFx(g, 0.3, (dt, p) => {
      const s = 0.85 + p * 0.68;
      g.scale.setScalar(s);
      g.rotation.y += dt * 2.4;
      arcMat.opacity = (1 - p) * opacityMul;
      coreMat.opacity = Math.max(0, 1 - p * 1.35) * opacityMul;
    });
  }

  public spawnMagnumBreak(pos: THREE.Vector3, opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.1, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ff4500',
      transparent: true,
      opacity: 0.95 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.8, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#f97316'),
      transparent: true,
      opacity: 0.9 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const flames: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const fm = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fbbf24' : '#ef4444',
        transparent: true,
        opacity: 0.9 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 6), fm);
      const a = (i / 8) * Math.PI * 2;
      cone.position.set(Math.cos(a) * 2.4, 0.9, Math.sin(a) * 2.4);
      g.add(cone);
      flames.push(cone);
    }

    this.addFx(g, 0.65, (dt, p) => {
      const s = 0.4 + p * 2.6;
      ring.scale.setScalar(s);
      circle.rotation.z += dt * 3;
      ringMat.opacity = (1 - p) * opacityMul;
      circleMat.opacity = (1 - p) * 0.85 * opacityMul;
      flames.forEach((f, idx) => {
        const a = (idx / 8) * Math.PI * 2 + p * 1.5;
        const r = 1.2 + p * 3.8;
        f.position.set(Math.cos(a) * r, 0.8 + Math.sin(p * Math.PI) * 1.4, Math.sin(a) * r);
        (f.material as THREE.MeshBasicMaterial).opacity = (1 - p) * opacityMul;
      });
    });
  }

  public spawnFireBolt(targetPos: THREE.Vector3, opacityMul = 1): void {
    const g = new THREE.Group();
    const bolts: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 1 ? '#fef08a' : '#f97316',
        transparent: true,
        opacity: 0.95 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 8), mat);
      bolt.rotation.x = Math.PI;
      bolt.position.set(targetPos.x + (i - 1) * 0.7, 9 + i * 2, targetPos.z + (i % 2 === 0 ? 0.4 : -0.4));
      g.add(bolt);
      bolts.push(bolt);
    }

    const impactMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#f97316'),
      transparent: true,
      opacity: 0.9 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const impact = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), impactMat);
    impact.rotation.x = -Math.PI / 2;
    impact.position.set(targetPos.x, 0.08, targetPos.z);
    g.add(impact);

    this.addFx(g, 0.55, (dt, p) => {
      bolts.forEach((b, i) => {
        const localP = Math.min(1, p * 1.4 - i * 0.12);
        if (localP > 0) {
          b.position.y = Math.max(0.5, 9 - localP * 8.5);
        }
        (b.material as THREE.MeshBasicMaterial).opacity = (p > 0.75 ? (1 - p) * 4 : 0.95) * opacityMul;
      });
      impact.rotation.z += dt * 4;
      impactMat.opacity = (1 - p) * opacityMul;
    });
  }

  public spawnArrowProjectile(
    origin: THREE.Vector3,
    targetPos: THREE.Vector3,
    isCrit = false,
    opacityMul = 1,
    elementColor?: string
  ): void {
    const g = new THREE.Group();
    const startX = origin.x;
    const startZ = origin.z;
    const dx = targetPos.x - startX;
    const dz = targetPos.z - startZ;
    const yaw = Math.atan2(dx, dz);

    const baseColor = elementColor || (isCrit ? '#fde047' : '#34d399');
    const arrowGroup = new THREE.Group();
    arrowGroup.position.set(startX, 1.15, startZ);
    arrowGroup.rotation.y = yaw;

    const shaftMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: 0.96 * opacityMul,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 6), shaftMat);
    shaft.rotation.x = Math.PI / 2;

    const tipMat = new THREE.MeshBasicMaterial({
      color: isCrit ? '#f97316' : baseColor,
      transparent: true,
      opacity: opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), tipMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.64;

    const trailMat = new THREE.MeshBasicMaterial({
      color: elementColor || (isCrit ? '#fbbf24' : '#34d399'),
      transparent: true,
      opacity: 0.72 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.95, 6), trailMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.z = -0.95;

    const windRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.03, 6, 16),
      trailMat
    );
    windRing.position.z = 0.22;

    arrowGroup.add(shaft, tip, trail, windRing);
    g.add(arrowGroup);

    const burstMat = new THREE.MeshBasicMaterial({
      color: elementColor || (isCrit ? '#fbbf24' : '#34d399'),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burst = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.85, 16), burstMat);
    burst.rotation.x = -Math.PI / 2;
    burst.position.set(targetPos.x, 0.12, targetPos.z);
    g.add(burst);

    this.addFx(g, 0.28, (_dt, p) => {
      const flyP = Math.min(1, p * 1.45);
      arrowGroup.position.x = THREE.MathUtils.lerp(startX, targetPos.x, flyP);
      arrowGroup.position.z = THREE.MathUtils.lerp(startZ, targetPos.z, flyP);
      arrowGroup.position.y = THREE.MathUtils.lerp(1.15, 0.85, flyP) + Math.sin(flyP * Math.PI) * 0.28;
      if (p > 0.62) {
        const bp = (p - 0.62) / 0.38;
        burst.scale.setScalar(0.7 + bp * 1.1);
        burstMat.opacity = (1 - bp) * 0.85 * opacityMul;
        shaftMat.opacity = (1 - bp) * opacityMul;
        tipMat.opacity = (1 - bp) * opacityMul;
        trailMat.opacity = 0.6 * (1 - bp) * opacityMul;
      }
    });
  }

  public spawnArrowShower(
    center: THREE.Vector3,
    radius: number,
    opacityMul = 1,
    color = '#10b981'
  ): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.08, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex(color),
      transparent: true,
      opacity: 0.9 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const arrows: { mesh: THREE.Mesh; delay: number }[] = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#fde047' : color,
        transparent: true,
        opacity: 0.95 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const arr = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.35, 5), mat);
      arr.rotation.x = Math.PI;
      const a = (i / 18) * Math.PI * 2;
      const r = (0.2 + ((i * 7) % 10) / 10) * radius * 0.85;
      arr.position.set(Math.cos(a) * r, 9.5 + (i % 4) * 1.5, Math.sin(a) * r);
      g.add(arr);
      arrows.push({ mesh: arr, delay: (i % 5) * 0.08 });
    }

    this.addFx(g, 1.0, (dt, p) => {
      circle.rotation.z += dt * 2.5;
      const fade = p > 0.72 ? (1 - p) * 3.5 : 1;
      circleMat.opacity = 0.9 * fade * opacityMul;
      arrows.forEach((a) => {
        const ap = THREE.MathUtils.clamp((p - a.delay) / 0.55, 0, 1);
        a.mesh.position.y = THREE.MathUtils.lerp(10, 0.4, ap);
        (a.mesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.95 * opacityMul;
      });
    });
  }

  public spawnMageFireball(
    origin: THREE.Vector3,
    targetPos: THREE.Vector3,
    isSkill = false,
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    const startX = origin.x;
    const startZ = origin.z;

    const fireball = new THREE.Group();
    fireball.position.set(startX, 1.25, startZ);

    const coreMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(isSkill ? 0.45 : 0.28, 12, 10), coreMat);

    const shellMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.78 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shell = new THREE.Mesh(new THREE.DodecahedronGeometry(isSkill ? 0.68 : 0.44, 0), shellMat);
    fireball.add(core, shell);
    g.add(fireball);

    const boomMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#f97316'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const boomSize = isSkill ? 6.8 : 3.2;
    const boom = new THREE.Mesh(new THREE.PlaneGeometry(boomSize, boomSize), boomMat);
    boom.rotation.x = -Math.PI / 2;
    boom.position.set(targetPos.x, 0.1, targetPos.z);

    const shockMat = new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.4, isSkill ? 2.4 : 1.2, 24), shockMat);
    shock.rotation.x = -Math.PI / 2;
    shock.position.set(targetPos.x, 0.14, targetPos.z);
    const castMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#fb923c'),
      transparent: true,
      opacity: 0.85 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const castCircle = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), castMat);
    castCircle.rotation.x = -Math.PI / 2;
    castCircle.position.set(startX, 0.06, startZ);

    g.add(boom, shock, castCircle);

    this.addFx(g, isSkill ? 0.58 : 0.42, (dt, p) => {
      const flyP = Math.min(1, p * 1.75);
      fireball.position.x = THREE.MathUtils.lerp(startX, targetPos.x, flyP);
      fireball.position.z = THREE.MathUtils.lerp(startZ, targetPos.z, flyP);
      fireball.position.y = THREE.MathUtils.lerp(1.25, 0.85, flyP) + Math.sin(flyP * Math.PI) * 0.45;
      shell.rotation.x += dt * 8;
      shell.rotation.y += dt * 9;
      castCircle.rotation.z += dt * 3.5;
      castMat.opacity = Math.max(0, 1 - p * 2.2) * 0.85 * opacityMul;

      if (flyP >= 0.95) {
        const bp = Math.min(1, (p - 0.54) / 0.46);
        coreMat.opacity = Math.max(0, 1 - bp * 2) * opacityMul;
        shellMat.opacity = Math.max(0, 0.8 * (1 - bp * 1.8)) * opacityMul;
        boomMat.opacity = (1 - bp) * 0.95 * opacityMul;
        boom.rotation.z += dt * 4;
        shock.scale.setScalar(0.6 + bp * 1.4);
        shockMat.opacity = (1 - bp) * 0.9 * opacityMul;
      }
    });
  }

  public spawnStormGust(center: THREE.Vector3, radius: number, opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.08, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#38bdf8'),
      transparent: true,
      opacity: 0.95 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const shards: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#bae6fd' : '#38bdf8',
        transparent: true,
        opacity: 0.88 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
      const a = (i / 16) * Math.PI * 2;
      const r = 1.5 + (i % 3) * (radius * 0.28);
      shard.position.set(Math.cos(a) * r, 0.5 + (i % 4) * 0.8, Math.sin(a) * r);
      shard.scale.set(0.7, 1.8, 0.7);
      g.add(shard);
      shards.push(shard);
    }

    this.addFx(g, 1.35, (dt, p) => {
      circle.rotation.z += dt * 2.2;
      g.rotation.y += dt * 2.8;
      const fade = p > 0.75 ? (1 - p) * 4 : 1;
      circleMat.opacity = 0.9 * fade * opacityMul;
      shards.forEach((s, idx) => {
        s.position.y = 0.5 + Math.abs(Math.sin(p * 8 + idx)) * 2.6;
        s.rotation.y += dt * 5;
        (s.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade * opacityMul;
      });
    });
  }

  public spawnMeteorStorm(center: THREE.Vector3, radius: number, opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.08, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#ef4444'),
      transparent: true,
      opacity: 0.95 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const meteors: { mesh: THREE.Mesh; offsetX: number; offsetZ: number; delay: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const mMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        emissive: '#ef4444',
        emissiveIntensity: 1.4,
        roughness: 0.4,
        transparent: true,
        opacity: opacityMul,
      });
      const meteor = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), mMat);
      const a = (i / 6) * Math.PI * 2;
      const r = i === 0 ? 0 : radius * 0.55;
      const ox = Math.cos(a) * r;
      const oz = Math.sin(a) * r;
      meteor.position.set(ox, 14, oz);
      g.add(meteor);
      meteors.push({ mesh: meteor, offsetX: ox, offsetZ: oz, delay: i * 0.12 });
    }

    const shockMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.4, 28), shockMat);
    shock.rotation.x = -Math.PI / 2;
    g.add(shock);

    this.addFx(g, 1.45, (dt, p) => {
      circle.rotation.z -= dt * 2.4;
      const fade = p > 0.78 ? (1 - p) * 4.5 : 1;
      circleMat.opacity = 0.92 * fade * opacityMul;
      meteors.forEach((m) => {
        const mp = THREE.MathUtils.clamp((p - m.delay * 0.5) / 0.45, 0, 1);
        m.mesh.position.y = THREE.MathUtils.lerp(14, 0.4, mp);
        m.mesh.rotation.x += dt * 7;
        m.mesh.rotation.z += dt * 5;
        (m.mesh.material as THREE.MeshStandardMaterial).opacity = (mp >= 0.98 ? fade : 1) * opacityMul;
      });
      const shockScale = 1 + p * radius * 0.9;
      shock.scale.setScalar(shockScale);
      shockMat.opacity = Math.sin(p * Math.PI) * 0.75 * opacityMul;
    });
  }

  public spawnHealPillar(pos: THREE.Vector3, opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.08, pos.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#4ade80'),
      transparent: true,
      opacity: 0.9 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), circleMat);
    circle.rotation.x = -Math.PI / 2;

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.48 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 5.5, 16, 1, true), beamMat);
    beam.position.y = 2.75;

    g.add(circle, beam);
    this.addFx(g, 0.85, (dt, p) => {
      circle.rotation.z += dt * 2.5;
      beam.scale.set(1 - p * 0.25, 1 + p * 0.3, 1 - p * 0.25);
      beamMat.opacity = 0.55 * (1 - p) * opacityMul;
      circleMat.opacity = 0.9 * (1 - p) * opacityMul;
    });
  }

  public spawnBlessingAura(pos: THREE.Vector3, opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.1, pos.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#facc15'),
      transparent: true,
      opacity: 0.95 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), circleMat);
    circle.rotation.x = -Math.PI / 2;

    const haloMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.95 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.08, 10, 24), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.2;

    g.add(circle, halo);
    this.addFx(g, 1.0, (dt, p) => {
      circle.rotation.z += dt * 3;
      halo.position.y = 2.2 - p * 1.4;
      halo.scale.setScalar(1 + p * 0.5);
      circleMat.opacity = (1 - p) * opacityMul;
      haloMat.opacity = (1 - p) * opacityMul;
    });
  }

  public spawnHolyLight(targetPos: THREE.Vector3, opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(targetPos.x, 0.1, targetPos.z);

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.78 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 12, 16, 1, true), beamMat);
    beam.position.y = 6;

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#fde047'),
      transparent: true,
      opacity: 0.95 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), circleMat);
    circle.rotation.x = -Math.PI / 2;

    g.add(beam, circle);
    this.addFx(g, 0.85, (dt, p) => {
      circle.rotation.z += dt * 4;
      beamMat.opacity = 0.8 * (1 - p) * opacityMul;
      circleMat.opacity = 0.95 * (1 - p) * opacityMul;
    });
  }

  public spawnLevelUpEffect(pos: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.12, pos.z);

    const pillarMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 14, 24, 1, true), pillarMat);
    pillar.position.y = 7;

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.2, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;

    g.add(pillar, ring);
    this.addFx(g, 1.6, (_dt, p) => {
      const s = 1 + p * 3.5;
      ring.scale.setScalar(s);
      pillarMat.opacity = 0.75 * (1 - p);
      ringMat.opacity = 0.95 * (1 - p);
    });
  }

  public spawnMvpExplosion(pos: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.1, pos.z);

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.8, 28, 24, 1, true), beamMat);
    beam.position.y = 14;

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ff9900',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.2, 36), ringMat);
    ring1.rotation.x = -Math.PI / 2;

    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.6, 36), ringMat);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 1.2;

    const sigilMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#fbbf24'),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sigil = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), sigilMat);
    sigil.rotation.x = -Math.PI / 2;

    g.add(beam, ring1, ring2, sigil);
    this.addFx(g, 2.4, (dt, p) => {
      sigil.rotation.z += dt * 2.5;
      ring1.scale.setScalar(1 + p * 9);
      ring2.scale.setScalar(1 + p * 6.5);
      ring2.position.y = 0.5 + p * 6;
      const fade = p > 0.65 ? (1 - p) * 2.85 : 1;
      beamMat.opacity = 0.9 * fade;
      ringMat.opacity = 0.95 * (1 - p);
      sigilMat.opacity = 0.95 * fade;
    });
  }

  public spawnBossCircleTelegraph(x: number, z: number, radius: number, duration: number): void {
    const g = new THREE.Group();
    g.position.set(x, 0.06, z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: '#ff2e2e',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius - 0.3, radius, 48), outerMat);
    outerRing.rotation.x = -Math.PI / 2;

    const baseFillMat = new THREE.MeshBasicMaterial({
      color: '#dc2626',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const baseFill = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), baseFillMat);
    baseFill.rotation.x = -Math.PI / 2;

    const runeMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#ef4444'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const runeCircle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.92, radius * 1.92), runeMat);
    runeCircle.rotation.x = -Math.PI / 2;
    runeCircle.position.y = 0.015;

    const chargeMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const chargeDisk = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), chargeMat);
    chargeDisk.rotation.x = -Math.PI / 2;
    chargeDisk.position.y = 0.02;
    chargeDisk.scale.setScalar(0.05);

    // Rising crimson danger embers swirling around the AoE perimeter
    const sparks: { mesh: THREE.Mesh; angle: number; speed: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const sm = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fbbf24' : '#ef4444',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), sm);
      const a = (i / 6) * Math.PI * 2;
      spark.position.set(Math.cos(a) * radius * 0.92, 0.3, Math.sin(a) * radius * 0.92);
      g.add(spark);
      sparks.push({ mesh: spark, angle: a, speed: 1.8 + (i % 3) * 0.4 });
    }

    g.add(baseFill, runeCircle, chargeDisk, outerRing);
    this.addFx(g, duration, (dt, p) => {
      chargeDisk.scale.setScalar(Math.max(0.05, p));
      runeCircle.rotation.z += dt * 1.4;
      outerMat.opacity = 0.72 + Math.sin(p * 26) * 0.25;
      runeMat.opacity = 0.6 + Math.sin(p * 18) * 0.28;
      chargeMat.opacity = 0.22 + p * 0.4;
      sparks.forEach((s, idx) => {
        s.angle += dt * s.speed;
        const r = radius * (0.94 - p * 0.14);
        s.mesh.position.set(
          Math.cos(s.angle) * r,
          0.25 + ((p * 2.2 + idx * 0.3) % 1) * 1.6,
          Math.sin(s.angle) * r
        );
        s.mesh.rotation.y += dt * 6;
      });
    });
  }

  public spawnBossLineTelegraph(
    originX: number,
    originZ: number,
    yaw: number,
    width: number,
    length: number,
    duration: number
  ): void {
    const g = new THREE.Group();
    g.position.set(originX, 0.06, originZ);
    g.rotation.y = yaw;

    const borderMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bgMat = new THREE.MeshBasicMaterial({
      color: '#991b1b',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sweepMat = new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, length), bgMat);
    bgPlane.rotation.x = -Math.PI / 2;
    bgPlane.position.z = length / 2;

    const sweepPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, length), sweepMat);
    sweepPlane.rotation.x = -Math.PI / 2;
    sweepPlane.position.set(0, 0.01, length / 2);

    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(0.22, length), borderMat);
    sideL.rotation.x = -Math.PI / 2;
    sideL.position.set(-width / 2, 0.02, length / 2);
    const sideR = sideL.clone();
    sideR.position.x = width / 2;

    g.add(bgPlane, sweepPlane, sideL, sideR);
    this.addFx(g, duration, (_dt, p) => {
      sweepPlane.scale.y = Math.max(0.05, p);
      sweepPlane.position.z = (length * p) / 2;
      borderMat.opacity = 0.7 + Math.sin(p * 24) * 0.25;
    });
  }

  public spawnBossDetonation(x: number, z: number, radius: number, color = '#ef4444'): void {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);

    const blastMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.45, radius * 0.78, 12.5, 22, 1, true),
      blastMat
    );
    pillar.position.y = 6.0;

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, radius, 36), ringMat);
    ring.rotation.x = -Math.PI / 2;

    const debris: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const dm = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fbbf24' : color,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), dm);
      const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.6 + Math.random() * 2.5;
      chunk.position.set(Math.cos(ang) * 0.5, 0.4, Math.sin(ang) * 0.5);
      g.add(chunk);
      debris.push({
        mesh: chunk,
        vx: Math.cos(ang) * spd,
        vy: 5.5 + Math.random() * 4.2,
        vz: Math.sin(ang) * spd,
      });
    }

    g.add(pillar, ring);
    this.addFx(g, 0.78, (dt, p) => {
      ring.scale.setScalar(0.5 + p * 0.95);
      pillar.scale.set(1 - p * 0.32, 1 + p * 0.35, 1 - p * 0.32);
      blastMat.opacity = 0.92 * (1 - p);
      ringMat.opacity = 0.95 * (1 - p);
      debris.forEach((d) => {
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.vy -= 13.5 * dt;
        d.mesh.rotation.x += dt * 7;
        (d.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.95;
      });
    });
  }

  public spawnDodgeDashTrail(pos: THREE.Vector3, yaw: number): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.9, pos.z);
    g.rotation.y = yaw;

    const mat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 8, 24), mat);
    g.add(ring);
    this.addFx(g, 0.42, (_dt, p) => {
      ring.scale.setScalar(0.9 + p * 1.1);
      mat.opacity = 0.85 * (1 - p);
    });
  }

  public spawnInstantLootSparkle(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    rarity: 'common' | 'uncommon' | 'rare' | 'mvp'
  ): void {
    const g = new THREE.Group();
    const color =
      rarity === 'mvp'
        ? '#fbbf24'
        : rarity === 'rare'
          ? '#c084fc'
          : rarity === 'uncommon'
            ? '#38bdf8'
            : '#fde047';

    const orbMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(rarity === 'mvp' ? 0.34 : 0.22, 0), orbMat);
    const sx = fromPos.x + (Math.random() - 0.5) * 1.2;
    const sz = fromPos.z + (Math.random() - 0.5) * 1.2;
    orb.position.set(sx, 0.6, sz);
    g.add(orb);

    this.addFx(g, 0.48, (dt, p) => {
      const ease = p * p;
      orb.position.x = THREE.MathUtils.lerp(sx, toPos.x, ease);
      orb.position.z = THREE.MathUtils.lerp(sz, toPos.z, ease);
      orb.position.y = 0.6 + Math.sin(p * Math.PI) * 1.65;
      orb.rotation.y += dt * 10;
      orb.rotation.x += dt * 7;
      orbMat.opacity = p > 0.7 ? (1 - p) * 3.3 : 0.95;
    });
  }

  public spawnCardDropGlow(pos: THREE.Vector3, isMvp = true): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.1, pos.z);
    const col = isMvp ? '#fbbf24' : '#c084fc';

    const beamMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 16, 16, 1, true), beamMat);
    beam.position.y = 8;

    const cardMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.05), cardMat);
    card.position.y = 1.4;

    const ringMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex(col),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), ringMat);
    ring.rotation.x = -Math.PI / 2;

    g.add(beam, card, ring);
    this.addFx(g, 1.9, (dt, p) => {
      card.rotation.y += dt * 5;
      card.position.y = 1.1 + Math.sin(p * Math.PI) * 1.6;
      ring.rotation.z += dt * 3;
      const fade = p > 0.65 ? (1 - p) / 0.35 : 1;
      beamMat.opacity = 0.88 * fade;
      cardMat.opacity = 0.95 * fade;
      ringMat.opacity = 0.95 * fade;
    });
  }

  public spawnLightningStorm(
    center: THREE.Vector3,
    radius: number,
    color = '#a3e635',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.1, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex(color),
      transparent: true,
      opacity: 0.92 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const bolts: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const bm = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fef08a' : color,
        transparent: true,
        opacity: 0.92 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 11, 6), bm);
      const a = (i / 6) * Math.PI * 2;
      const r = i === 0 ? 0 : radius * 0.52;
      bolt.position.set(Math.cos(a) * r, 5.5, Math.sin(a) * r);
      g.add(bolt);
      bolts.push(bolt);
    }

    this.addFx(g, 0.85, (dt, p) => {
      circle.rotation.z += dt * 3.5;
      const fade = 1 - p;
      circleMat.opacity = 0.92 * fade * opacityMul;
      bolts.forEach((b, idx) => {
        b.scale.x = 0.6 + Math.abs(Math.sin(p * 24 + idx)) * 0.8;
        b.scale.z = b.scale.x;
        (b.material as THREE.MeshBasicMaterial).opacity = fade * opacityMul;
      });
    });
  }

  public spawnGravityField(
    center: THREE.Vector3,
    radius: number,
    color = '#e879f9',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.12, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex(color),
      transparent: true,
      opacity: 0.95 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const sphereMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.55 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), sphereMat);
    core.position.y = 1.6;
    g.add(core);

    this.addFx(g, 1.35, (dt, p) => {
      circle.rotation.z -= dt * 3.2;
      core.rotation.y += dt * 6;
      core.rotation.x += dt * 4;
      core.scale.setScalar(0.8 + Math.sin(p * Math.PI) * 0.7);
      const fade = p > 0.7 ? (1 - p) / 0.3 : 1;
      circleMat.opacity = 0.95 * fade * opacityMul;
      sphereMat.opacity = 0.55 * fade * opacityMul;
    });
  }

  public spawnAsuraImpact(targetPos: THREE.Vector3, color = '#fbbf24', opacityMul = 1): void {
    const g = new THREE.Group();
    g.position.set(targetPos.x, 0.12, targetPos.z);

    const pillarMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.1, 14, 20, 1, true), pillarMat);
    pillar.position.y = 7;

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.95 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 2.2, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;

    g.add(pillar, ring);
    this.addFx(g, 0.75, (_dt, p) => {
      ring.scale.setScalar(1 + p * 3.2);
      pillarMat.opacity = 0.9 * (1 - p) * opacityMul;
      ringMat.opacity = 0.95 * (1 - p) * opacityMul;
    });
  }

  public spawnHitBurst(
    pos: THREE.Vector3,
    isCrit = false,
    color = '#fde047',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 1.0, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: isCrit ? '#ff7b00' : color,
      transparent: true,
      opacity: 0.92 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, isCrit ? 0.88 : 0.55, 16),
      ringMat
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    const sparkCount = isCrit ? 6 : 4;
    const sparks: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < sparkCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fef08a' : color,
        transparent: true,
        opacity: 0.95 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const spark = new THREE.Mesh(
        new THREE.BoxGeometry(isCrit ? 0.14 : 0.09, isCrit ? 0.36 : 0.22, isCrit ? 0.14 : 0.09),
        mat
      );
      const ang = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.5;
      const spd = (isCrit ? 4.8 : 3.2) + Math.random() * 1.6;
      spark.rotation.set(Math.random() * 2, ang, Math.random() * 2);
      g.add(spark);
      sparks.push({
        mesh: spark,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 2.4,
        vz: Math.sin(ang) * spd,
      });
    }

    this.addFx(g, isCrit ? 0.32 : 0.22, (dt, p) => {
      ring.scale.setScalar(0.6 + p * (isCrit ? 2.1 : 1.3));
      ringMat.opacity = (1 - p) * 0.9 * opacityMul;
      sparks.forEach((s) => {
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.vy -= 9.5 * dt;
        s.mesh.scale.setScalar(Math.max(0.15, 1 - p * 0.85));
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * opacityMul;
      });
    });
  }

  public spawnWeaponTrailRing(
    pos: THREE.Vector3,
    yaw: number,
    color = '#38bdf8',
    radius = 2.4,
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 1.05, pos.z);
    g.rotation.y = yaw;

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.55, radius, 28, 1, 0, Math.PI * 1.65),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);

    this.addFx(g, 0.36, (dt, p) => {
      g.rotation.y += dt * 18;
      g.scale.setScalar(0.85 + p * 0.55);
      ringMat.opacity = (1 - p) * 0.9 * opacityMul;
    });
  }

  public spawnEarthSpikes(
    center: THREE.Vector3,
    radius = 5.5,
    color = '#d97706',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.05, center.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85 * opacityMul,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.45, radius, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    const spikes: THREE.Mesh[] = [];
    const spikeMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.65,
      transparent: true,
      opacity: 0.95 * opacityMul,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dist = i === 0 ? 0.3 : radius * 0.55;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 5), spikeMat);
      spike.position.set(Math.cos(a) * dist, -0.6, Math.sin(a) * dist);
      spike.rotation.z = Math.cos(a) * 0.14;
      spike.rotation.x = -Math.sin(a) * 0.14;
      g.add(spike);
      spikes.push(spike);
    }

    this.addFx(g, 0.72, (_dt, p) => {
      const rise = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
      spikes.forEach((sp, idx) => {
        sp.position.y = -0.8 + rise * (1.8 + (idx % 2) * 0.4);
      });
      ringMat.opacity = (1 - p) * 0.85 * opacityMul;
      spikeMat.opacity = (1 - p) * 0.95 * opacityMul;
    });
  }

  public spawnPoisonNova(
    center: THREE.Vector3,
    radius = 5.5,
    color = '#a855f7',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.1, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex(color),
      transparent: true,
      opacity: 0.92 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const om = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#c084fc' : '#4ade80',
        transparent: true,
        opacity: 0.9 * opacityMul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), om);
      const a = (i / 6) * Math.PI * 2;
      orb.position.set(Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6);
      g.add(orb);
      orbs.push(orb);
    }

    this.addFx(g, 0.82, (dt, p) => {
      circle.rotation.z += dt * 3;
      circleMat.opacity = (1 - p) * 0.92 * opacityMul;
      orbs.forEach((o, idx) => {
        const a = (idx / 6) * Math.PI * 2 + p * 4;
        const dist = 0.6 + p * radius * 0.9;
        o.position.set(Math.cos(a) * dist, 0.75 + Math.sin(p * Math.PI) * 0.9, Math.sin(a) * dist);
        (o.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9 * opacityMul;
      });
    });
  }

  public spawnSanctuaryZone(
    center: THREE.Vector3,
    radius = 6.2,
    color = '#4ade80',
    opacityMul = 1
  ): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.1, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex(color),
      transparent: true,
      opacity: 0.9 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    g.add(circle);

    const crossMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.88 * opacityMul,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 8, 16, 1, true), crossMat);
    pillar.position.y = 4;
    g.add(pillar);

    this.addFx(g, 1.1, (dt, p) => {
      circle.rotation.z -= dt * 1.8;
      const fade = p > 0.65 ? (1 - p) / 0.35 : 1;
      circleMat.opacity = 0.9 * fade * opacityMul;
      crossMat.opacity = 0.88 * fade * opacityMul;
    });
  }
}
