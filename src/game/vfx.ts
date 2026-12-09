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

  public spawnSlashArc(pos: THREE.Vector3, yaw: number, isCrit: boolean, color = '#fbbf24'): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 1.05, pos.z);
    g.rotation.y = yaw;

    const arcMat = new THREE.MeshBasicMaterial({
      color: isCrit ? '#ff6b00' : color,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.85, isCrit ? 1.85 : 1.45, 20, 1, -Math.PI * 0.45, Math.PI * 0.9),
      arcMat
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (Math.random() - 0.5) * 0.6;
    g.add(arc);

    if (isCrit) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 1,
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

    this.addFx(g, 0.28, (_dt, p) => {
      const s = 0.85 + p * 0.65;
      g.scale.setScalar(s);
      arcMat.opacity = 1 - p;
    });
  }

  public spawnMagnumBreak(pos: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.1, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ff4500',
      transparent: true,
      opacity: 0.95,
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
      opacity: 0.9,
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
        opacity: 0.9,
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
      ringMat.opacity = 1 - p;
      circleMat.opacity = (1 - p) * 0.85;
      flames.forEach((f, idx) => {
        const a = (idx / 8) * Math.PI * 2 + p * 1.5;
        const r = 1.2 + p * 3.8;
        f.position.set(Math.cos(a) * r, 0.8 + Math.sin(p * Math.PI) * 1.4, Math.sin(a) * r);
        (f.material as THREE.MeshBasicMaterial).opacity = 1 - p;
      });
    });
  }

  public spawnFireBolt(targetPos: THREE.Vector3): void {
    const g = new THREE.Group();
    const bolts: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 1 ? '#fef08a' : '#f97316',
        transparent: true,
        opacity: 0.95,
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
      opacity: 0.9,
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
        (b.material as THREE.MeshBasicMaterial).opacity = p > 0.75 ? (1 - p) * 4 : 0.95;
      });
      impact.rotation.z += dt * 4;
      impactMat.opacity = 1 - p;
    });
  }

  public spawnStormGust(center: THREE.Vector3, radius: number): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.08, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#38bdf8'),
      transparent: true,
      opacity: 0.95,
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
        opacity: 0.88,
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
      circleMat.opacity = 0.9 * fade;
      shards.forEach((s, idx) => {
        s.position.y = 0.5 + Math.abs(Math.sin(p * 8 + idx)) * 2.6;
        s.rotation.y += dt * 5;
        (s.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      });
    });
  }

  public spawnMeteorStorm(center: THREE.Vector3, radius: number): void {
    const g = new THREE.Group();
    g.position.set(center.x, 0.08, center.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#ef4444'),
      transparent: true,
      opacity: 0.95,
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
        opacity: 1,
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
      circleMat.opacity = 0.92 * fade;
      meteors.forEach((m) => {
        const mp = THREE.MathUtils.clamp((p - m.delay * 0.5) / 0.45, 0, 1);
        m.mesh.position.y = THREE.MathUtils.lerp(14, 0.4, mp);
        m.mesh.rotation.x += dt * 7;
        m.mesh.rotation.z += dt * 5;
        (m.mesh.material as THREE.MeshStandardMaterial).opacity = mp >= 0.98 ? fade : 1;
      });
      const shockScale = 1 + p * radius * 0.9;
      shock.scale.setScalar(shockScale);
      shockMat.opacity = Math.sin(p * Math.PI) * 0.75;
    });
  }

  public spawnHealPillar(pos: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.08, pos.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#4ade80'),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), circleMat);
    circle.rotation.x = -Math.PI / 2;

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.48,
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
      beamMat.opacity = 0.55 * (1 - p);
      circleMat.opacity = 0.9 * (1 - p);
    });
  }

  public spawnBlessingAura(pos: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.1, pos.z);

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#facc15'),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), circleMat);
    circle.rotation.x = -Math.PI / 2;

    const haloMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.95,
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
      circleMat.opacity = 1 - p;
      haloMat.opacity = 1 - p;
    });
  }

  public spawnHolyLight(targetPos: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(targetPos.x, 0.1, targetPos.z);

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 12, 16, 1, true), beamMat);
    beam.position.y = 6;

    const circleMat = new THREE.MeshBasicMaterial({
      map: this.getCircleTex('#fde047'),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), circleMat);
    circle.rotation.x = -Math.PI / 2;

    g.add(beam, circle);
    this.addFx(g, 0.85, (dt, p) => {
      circle.rotation.z += dt * 4;
      beamMat.opacity = 0.8 * (1 - p);
      circleMat.opacity = 0.95 * (1 - p);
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
      color: '#ef4444',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius - 0.25, radius, 40), outerMat);
    outerRing.rotation.x = -Math.PI / 2;

    const baseFillMat = new THREE.MeshBasicMaterial({
      color: '#dc2626',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const baseFill = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), baseFillMat);
    baseFill.rotation.x = -Math.PI / 2;

    const chargeMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const chargeDisk = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), chargeMat);
    chargeDisk.rotation.x = -Math.PI / 2;
    chargeDisk.position.y = 0.01;
    chargeDisk.scale.setScalar(0.05);

    g.add(baseFill, chargeDisk, outerRing);
    this.addFx(g, duration, (_dt, p) => {
      chargeDisk.scale.setScalar(Math.max(0.05, p));
      outerMat.opacity = 0.7 + Math.sin(p * 24) * 0.25;
      chargeMat.opacity = 0.25 + p * 0.35;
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
      new THREE.CylinderGeometry(radius * 0.45, radius * 0.7, 11, 20, 1, true),
      blastMat
    );
    pillar.position.y = 5.5;

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, radius, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;

    g.add(pillar, ring);
    this.addFx(g, 0.72, (_dt, p) => {
      ring.scale.setScalar(0.5 + p * 0.9);
      pillar.scale.set(1 - p * 0.35, 1 + p * 0.35, 1 - p * 0.35);
      blastMat.opacity = 0.92 * (1 - p);
      ringMat.opacity = 0.95 * (1 - p);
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
}
