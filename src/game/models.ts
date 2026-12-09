import * as THREE from 'three';
import {
  createAnimeFaceTexture,
  createBuildingWallTexture,
  createContactShadowTexture,
  createMagicCircleTexture,
  createWoodTexture,
} from './textures';
import {
  CharacterCustomization,
  HeadgearId,
  JobClass,
  JobTier,
  MountId,
  PetId,
  WingId,
} from './types';

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) {
    sharedShadowTex = createContactShadowTexture();
  }
  return sharedShadowTex;
}

export function createContactShadow(radius = 0.65): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getShadowTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  mesh.renderOrder = 1;
  return mesh;
}

export interface ArticulatedCharacter {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export function buildCharacterMesh(
  custom: CharacterCustomization,
  refineLevel = 0,
  isGoldenBoss = false,
  jobTier?: JobTier,
  rebirthCount = 0
): ArticulatedCharacter {
  const tier: JobTier = custom.jobTier ?? jobTier ?? 1;
  const isReborn = rebirthCount > 0 || tier === 3;

  const root = new THREE.Group();
  root.add(createContactShadow(0.62));

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: custom.skinTone,
    roughness: 0.72,
    metalness: 0.02,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: custom.outfitColor,
    roughness: 0.62,
    metalness: 0.12,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: tier >= 2 ? '#fde047' : '#fbbf24',
    roughness: 0.2,
    metalness: 0.88,
    emissive: isReborn ? '#d97706' : '#000000',
    emissiveIntensity: isReborn ? 0.35 : 0,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#452719',
    roughness: 0.78,
    metalness: 0.08,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: custom.hairColor,
    roughness: 0.45,
    metalness: 0.08,
  });

  // Legs (Bottom-center grounded: feet at y = 0)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.58, 0);
    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.24, 6, 10),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 })
    );
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.3),
      leatherMat
    );
    boot.position.set(0, -0.47, 0.04);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso (Chibi Heroic proportions)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.66, 12),
    outfitMat
  );
  torso.position.y = 0.9;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Belt & Buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12),
    leatherMat
  );
  belt.position.y = 0.66;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.08), trimGoldMat);
  buckle.position.set(0, 0.66, 0.34);
  bodyPivot.add(buckle);

  // Job-specific chest & cape silhouette (+ Class 2 / Rebirth tier enhancements)
  if (custom.job === 'swordsman') {
    const breastplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.38, 0.38),
      new THREE.MeshStandardMaterial({
        color: tier >= 2 ? '#f8fafc' : '#cbd5e1',
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    breastplate.position.y = 0.96;
    breastplate.castShadow = true;
    bodyPivot.add(breastplate);

    // Shoulder pauldrons
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(tier >= 2 ? 0.23 : 0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        trimGoldMat
      );
      pauldron.position.set(side * 0.39, 1.16, 0);
      pauldron.rotation.z = -side * 0.35;
      pauldron.castShadow = true;
      bodyPivot.add(pauldron);
    }

    // Flowing back cape (longer & crimson-gold for Tier 2/3)
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(tier >= 2 ? 0.62 : 0.52, tier >= 2 ? 0.82 : 0.68, 0.06),
      new THREE.MeshStandardMaterial({ color: tier === 3 ? '#7f1d1d' : '#b91c1c', roughness: 0.72 })
    );
    cape.position.set(0, 0.82, -0.26);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    bodyPivot.add(cape);
  } else if (custom.job === 'mage') {
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(tier >= 2 ? 0.52 : 0.46, 0.48, 12, 1, true),
      outfitMat.clone()
    );
    (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    skirt.position.y = 0.56;
    bodyPivot.add(skirt);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(tier >= 2 ? 0.33 : 0.28, 0.065, 8, 16, Math.PI * 1.45),
      trimGoldMat
    );
    collar.position.set(0, 1.22, -0.02);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI * 0.8;
    bodyPivot.add(collar);
  } else if (custom.job === 'archer') {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(tier >= 2 ? 0.21 : 0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      tier >= 2 ? trimGoldMat : leatherMat
    );
    pauldron.position.set(-0.37, 1.14, 0);
    pauldron.rotation.z = 0.35;
    pauldron.castShadow = true;
    bodyPivot.add(pauldron);

    if (tier >= 2) {
      const scarf = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.56, 0.06),
        new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.6 })
      );
      scarf.position.set(-0.14, 0.88, -0.24);
      scarf.rotation.x = 0.2;
      bodyPivot.add(scarf);
    }

    const quiver = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.56, 8),
      leatherMat
    );
    quiver.position.set(0.12, 0.96, -0.32);
    quiver.rotation.z = -0.32;
    quiver.rotation.x = 0.15;
    quiver.castShadow = true;
    bodyPivot.add(quiver);

    const featherMat = new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.5 });
    for (let i = -1; i <= 1; i++) {
      const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), featherMat);
      fletch.position.set(0.2 + i * 0.04, 1.28, -0.34);
      fletch.rotation.z = -0.32;
      bodyPivot.add(fletch);
    }
  } else {
    const stole = new THREE.Mesh(
      new THREE.BoxGeometry(tier >= 2 ? 0.2 : 0.16, 0.58, 0.42),
      new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.55 })
    );
    stole.position.y = 0.9;
    bodyPivot.add(stole);

    const wingL = new THREE.Mesh(
      new THREE.BoxGeometry(tier >= 2 ? 0.36 : 0.28, 0.14, 0.05),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef08a', emissiveIntensity: 0.45 })
    );
    wingL.position.set(-0.24, 1.04, -0.26);
    wingL.rotation.z = 0.35;
    const wingR = wingL.clone();
    wingR.position.x = 0.24;
    wingR.rotation.z = -0.35;
    bodyPivot.add(wingL, wingR);
  }

  // Tier 2 Royal Crest / Mantle trim
  if (tier >= 2) {
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), trimGoldMat);
    crest.position.set(0, 1.08, 0.32);
    bodyPivot.add(crest);
  }

  // Fashion Wings on Back
  if (custom.wings && custom.wings !== 'none') {
    const wingsMesh = buildWingsMesh(custom.wings);
    wingsMesh.position.set(0, 1.02, -0.26);
    bodyPivot.add(wingsMesh);
  }

  // Golden Rebirth Aura around character feet & floating back ring
  if (isReborn) {
    const auraRingMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const feetRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.88, 32), auraRingMat);
    feetRing.rotation.x = -Math.PI / 2;
    feetRing.position.y = 0.05;
    root.add(feetRing);

    const backHalo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 8, 32), auraRingMat);
    backHalo.position.set(0, 1.15, -0.28);
    bodyPivot.add(backHalo);
  }

  // Arms
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 1.12, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 8), outfitMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
    hand.position.y = -0.36;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(-0.39);
  const rightArm = makeArm(0.39);
  bodyPivot.add(leftArm, rightArm);

  // Weapon attached to Right Arm
  const weaponGroup = buildWeaponMesh(custom.job, refineLevel, isGoldenBoss);
  weaponGroup.position.set(0, -0.36, 0.14);
  weaponGroup.rotation.x = Math.PI * 0.38;
  rightArm.add(weaponGroup);

  // Head Group (Stylized Chibi Head)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  bodyPivot.add(headGroup);

  const eyeColor =
    custom.job === 'swordsman'
      ? '#dc2626'
      : custom.job === 'archer'
        ? '#059669'
        : custom.job === 'mage'
          ? '#2563eb'
          : '#10b981';
  const faceTex = createAnimeFaceTexture(custom.skinTone, eyeColor);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.65 });

  const headBase = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), skinMat);
  headBase.castShadow = true;
  headGroup.add(headBase);

  const headBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.62, 0.62),
    [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat]
  );
  headBox.castShadow = true;
  headBase.scale.set(1.02, 0.96, 0.94);
  headBox.scale.set(0.86, 0.86, 0.86);
  headBox.position.z = 0.07;
  headGroup.add(headBox);

  // Hair styles
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCrown.position.y = 0.04;
  hairCrown.castShadow = true;
  hairGroup.add(hairCrown);

  // Bangs
  for (let i = -2; i <= 2; i++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 6), hairMat);
    bang.position.set(i * 0.1, 0.2, 0.34);
    bang.rotation.x = Math.PI * 0.85;
    bang.rotation.z = -i * 0.08;
    hairGroup.add(bang);
  }

  if (custom.hairStyle === 'spiky') {
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 6), hairMat);
      const a = (i / 6) * Math.PI * 2;
      spike.position.set(Math.cos(a) * 0.26, 0.36, Math.sin(a) * 0.22 - 0.04);
      spike.rotation.z = -Math.cos(a) * 0.65;
      spike.rotation.x = Math.sin(a) * 0.5;
      hairGroup.add(spike);
    }
  } else if (custom.hairStyle === 'long') {
    const backMane = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.72, 10), hairMat);
    backMane.position.set(0, -0.24, -0.14);
    backMane.castShadow = true;
    hairGroup.add(backMane);
  } else if (custom.hairStyle === 'twintail') {
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 8), hairMat);
      tail.position.set(side * 0.42, -0.06, -0.08);
      tail.rotation.z = side * 0.35;
      tail.rotation.x = Math.PI;
      tail.castShadow = true;
      hairGroup.add(tail);
    }
  }

  // Headgear
  if (custom.headgear !== 'none') {
    const hgMesh = buildHeadgearMesh(custom.headgear);
    hgMesh.position.y = 0.36;
    headGroup.add(hgMesh);
  }

  return { root, bodyPivot, headGroup, leftArm, rightArm, leftLeg, rightLeg };
}

function getRefineAuraColor(refineLevel: number): string | null {
  if (refineLevel >= 15) return '#ef4444'; // +15 Crimson Red Aura
  if (refineLevel >= 10) return '#fbbf24'; // +10..+14 Radiant Gold Aura
  if (refineLevel >= 7) return '#38bdf8';  // +7..+9 Azure Blue Aura
  if (refineLevel >= 4) return '#f59e0b';  // +4..+6 Amber Glow
  return null;
}

function buildWeaponMesh(job: JobClass, refineLevel: number, isGoldenBoss = false): THREE.Group {
  const g = new THREE.Group();
  const auraColor = getRefineAuraColor(refineLevel);
  const metalMat = new THREE.MeshStandardMaterial({
    color: isGoldenBoss ? '#fde047' : refineLevel >= 7 ? '#f8fafc' : '#e2e8f0',
    roughness: isGoldenBoss ? 0.12 : 0.16,
    metalness: 0.92,
    emissive: auraColor ?? (isGoldenBoss ? '#f59e0b' : '#000000'),
    emissiveIntensity: refineLevel >= 15 ? 0.95 : refineLevel >= 10 ? 0.72 : refineLevel >= 7 ? 0.55 : isGoldenBoss ? 0.55 : refineLevel >= 4 ? 0.3 : 0,
  });
  const handleMat = new THREE.MeshStandardMaterial({ color: '#5c3419', roughness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.85 });

  if (job === 'swordsman') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.28, 8), handleMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.08), goldMat);
    guard.position.y = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.03), metalMat);
    blade.position.y = 0.68;
    blade.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 4), metalMat);
    tip.position.y = 1.29;
    tip.rotation.y = Math.PI / 4;
    g.add(hilt, guard, blade, tip);
  } else if (job === 'mage') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.18, 8), handleMat);
    shaft.position.y = 0.45;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 16), goldMat);
    ring.position.y = 1.12;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({
        color: auraColor ?? '#38bdf8',
        emissive: auraColor ?? '#0284c7',
        emissiveIntensity: 0.95,
        roughness: 0.15,
        metalness: 0.4,
      })
    );
    orb.position.y = 1.12;
    g.add(shaft, ring, orb);
  } else if (job === 'archer') {
    const bowWood = new THREE.MeshStandardMaterial({
      color: isGoldenBoss ? '#fbbf24' : refineLevel >= 7 ? '#fef08a' : '#854d0e',
      roughness: isGoldenBoss ? 0.16 : 0.45,
      metalness: isGoldenBoss ? 0.9 : refineLevel >= 5 ? 0.65 : 0.1,
      emissive: auraColor ?? (isGoldenBoss ? '#f59e0b' : '#000000'),
      emissiveIntensity: refineLevel >= 7 ? 0.55 : isGoldenBoss ? 0.45 : 0,
    });
    const bowArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.036, 8, 20, Math.PI * 1.15),
      bowWood
    );
    bowArc.position.set(0, 0.2, 0.12);
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI * 0.575;
    bowArc.castShadow = true;

    const stringMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 1.04, 6),
      new THREE.MeshBasicMaterial({ color: '#e2e8f0' })
    );
    stringMesh.position.set(0, 0.2, -0.02);

    const arrowShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6),
      goldMat
    );
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(0, 0.2, 0.34);

    const arrowTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.14, 5),
      new THREE.MeshStandardMaterial({
        color: auraColor ?? '#34d399',
        emissive: auraColor ?? '#10b981',
        emissiveIntensity: 0.75,
      })
    );
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.set(0, 0.2, 0.72);
    g.add(bowArc, stringMesh, arrowShaft, arrowTip);
  } else {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.12, 8), goldMat);
    shaft.position.y = 0.45;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.05), goldMat);
    crossV.position.y = 1.1;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.05), goldMat);
    crossH.position.y = 1.15;
    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 10),
      new THREE.MeshStandardMaterial({ color: auraColor ?? '#4ade80', emissive: auraColor ?? '#22c55e', emissiveIntensity: 0.9 })
    );
    gem.position.set(0, 1.15, 0.03);
    g.add(shaft, crossV, crossH, gem);
  }

  // +7 Blue, +10 Gold, +15 Red Weapon Aura Sheath & Halo Rings
  if (auraColor && refineLevel >= 7) {
    const sheathMat = new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: refineLevel >= 15 ? 0.52 : refineLevel >= 10 ? 0.42 : 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.08, 1.05, 10, 1, true),
      sheathMat
    );
    auraCylinder.position.y = job === 'archer' ? 0.3 : 0.72;
    g.add(auraCylinder);

    const ringCount = refineLevel >= 15 ? 3 : refineLevel >= 10 ? 2 : 1;
    for (let r = 0; r < ringCount; r++) {
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.16 + r * 0.04, 0.022, 8, 18),
        sheathMat
      );
      auraRing.rotation.x = Math.PI / 2;
      auraRing.position.y = (job === 'archer' ? 0.2 : 0.45) + r * 0.32;
      g.add(auraRing);
    }
  }

  return g;
}

export function buildWingsMesh(wingId: WingId): THREE.Group {
  const g = new THREE.Group();
  if (wingId === 'none') return g;

  const isDevil = wingId === 'devil_wings';
  const isValkyrie = wingId === 'valkyrie_wings';
  const isFlame = wingId === 'flame_wings';

  const mainColor = isDevil
    ? '#4c0519'
    : isValkyrie
      ? '#fef08a'
      : isFlame
        ? '#f97316'
        : '#f8fafc';
  const emissiveColor = isDevil
    ? '#be123c'
    : isValkyrie
      ? '#f59e0b'
      : isFlame
        ? '#ef4444'
        : '#bae6fd';

  const wingMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    emissive: emissiveColor,
    emissiveIntensity: isFlame || isValkyrie ? 0.65 : 0.35,
    roughness: 0.3,
    metalness: isValkyrie ? 0.5 : 0.15,
  });

  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.05), wingMat);
    upper.position.set(side * 0.42, 0.18, 0);
    upper.rotation.z = side * 0.38;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.05), wingMat);
    mid.position.set(side * 0.36, -0.02, 0.02);
    mid.rotation.z = side * 0.15;
    const lower = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), wingMat);
    lower.position.set(side * 0.42, -0.22, 0);
    lower.rotation.z = side * 2.4;
    wing.rotation.y = side * -0.28;
    wing.add(upper, mid, lower);
    g.add(wing);
  }
  return g;
}

export function buildHeadgearMesh(id: HeadgearId): THREE.Group {
  const g = new THREE.Group();
  if (id === 'poring_hat') {
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#ff7ea5', roughness: 0.28, metalness: 0.05 })
    );
    body.scale.set(1.1, 0.85, 1.1);
    body.position.y = 0.14;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: '#ff7ea5', roughness: 0.28 })
    );
    tip.position.y = 0.39;
    g.add(body, tip);
  } else if (id === 'cat_ears') {
    const earMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
    const innerMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.55 });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 4), earMat);
      ear.position.set(side * 0.22, 0.06, 0.04);
      ear.rotation.z = -side * 0.3;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 4), innerMat);
      inner.position.set(side * 0.22, 0.06, 0.07);
      inner.rotation.z = -side * 0.3;
      g.add(ear, inner);
    }
  } else if (id === 'crown') {
    const gold = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.18, metalness: 0.9 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.14, 10), gold);
    base.position.y = 0.08;
    g.add(base);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 5), gold);
      spike.position.set(Math.cos(a) * 0.21, 0.21, Math.sin(a) * 0.21);
      g.add(spike);
    }
  } else if (id === 'ribbon') {
    const ribMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45 });
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 6), ribMat);
      loop.position.set(side * 0.15, 0.08, 0.04);
      loop.rotation.z = side * Math.PI * 0.45;
      g.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), ribMat);
    knot.position.set(0, 0.08, 0.05);
    g.add(knot);
  } else if (id === 'angel_halo') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.035, 10, 24),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#facc15',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.25;
    g.add(halo);
  } else if (id === 'devil_horns') {
    const hornMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.35, metalness: 0.2 });
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), hornMat);
      horn.position.set(side * 0.2, 0.1, 0.04);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = 0.2;
      g.add(horn);
    }
  }
  return g;
}

export function buildMonsterMesh(templateId: string, scale = 1): THREE.Group {
  const root = new THREE.Group();
  root.add(createContactShadow(0.65 * scale));

  const model = new THREE.Group();
  model.scale.setScalar(scale);
  root.add(model);

  const eyeBlack = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 });
  const eyeGlowRed = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.0,
  });

  if (templateId === 'poring' || templateId === 'king_poring') {
    const slimeMat = new THREE.MeshPhysicalMaterial({
      color: templateId === 'king_poring' ? '#f43f5e' : '#ff85b3',
      roughness: 0.15,
      metalness: 0.05,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.92,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), slimeMat);
    body.scale.set(1.12, 0.88, 1.05);
    body.position.y = 0.48;
    body.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 8), slimeMat);
    tip.position.y = 1.04;
    model.add(body, tip);

    for (const sx of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeBlack);
      eye.position.set(sx, 0.56, 0.52);
      model.add(eye);
    }
    if (templateId === 'king_poring') {
      const crown = buildHeadgearMesh('crown');
      crown.scale.setScalar(1.3);
      crown.position.y = 1.08;
      model.add(crown);
    }
  } else if (templateId === 'lunatic') {
    const fur = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
    const pink = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), fur);
    body.position.y = 0.45;
    body.scale.set(1, 0.95, 1.2);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), fur);
    head.position.set(0, 0.82, 0.25);
    for (const sx of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), fur);
      ear.position.set(sx, 1.24, 0.18);
      ear.rotation.x = -0.25;
      ear.rotation.z = -sx * 0.6;
      model.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeGlowRed);
      eye.position.set(sx * 0.9, 0.86, 0.53);
      model.add(eye);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), pink);
    tail.position.set(0, 0.42, -0.52);
    model.add(body, head, tail);
  } else if (templateId === 'fabre') {
    const green = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.55 });
    const darkGreen = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.28 - i * 0.03, 12, 10),
        i % 2 === 0 ? green : darkGreen
      );
      seg.position.set(0, 0.28, 0.32 - i * 0.34);
      seg.castShadow = true;
      model.add(seg);
    }
    for (const sx of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeBlack);
      eye.position.set(sx, 0.36, 0.56);
      model.add(eye);
    }
  } else if (templateId === 'spore') {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.34, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.78 })
    );
    stem.position.y = 0.28;
    stem.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 })
    );
    cap.position.y = 0.46;
    cap.castShadow = true;
    model.add(stem, cap);
    for (let i = 0; i < 5; i++) {
      const spot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
      );
      const a = (i / 5) * Math.PI * 2;
      spot.position.set(Math.cos(a) * 0.42, 0.72, Math.sin(a) * 0.42);
      model.add(spot);
    }
    for (const sx of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeBlack);
      eye.position.set(sx, 0.32, 0.29);
      model.add(eye);
    }
  } else if (templateId === 'elder_willow') {
    const bark = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.88 });
    const leaf = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.15, 10), bark);
    trunk.position.y = 0.58;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), leaf);
    crown.position.y = 1.4;
    crown.castShadow = true;
    model.add(trunk, crown);
    for (const sx of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 1 })
      );
      eye.position.set(sx, 0.78, 0.36);
      model.add(eye);
    }
  } else if (templateId === 'wolf' || templateId === 'eddga') {
    const isBoss = templateId === 'eddga';
    const coat = new THREE.MeshStandardMaterial({
      color: isBoss ? '#f59e0b' : '#64748b',
      roughness: 0.72,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: isBoss ? '#1e293b' : '#cbd5e1',
      roughness: 0.75,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.98), coat);
    torso.position.y = 0.62;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.5), coat);
    head.position.set(0, 0.92, 0.56);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), stripeMat);
    snout.position.set(0, 0.84, 0.84);
    model.add(torso, head, snout);
    for (const lx of [-0.2, 0.2]) {
      for (const lz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.14), coat);
        leg.position.set(lx, 0.23, lz);
        model.add(leg);
      }
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlowRed);
      eye.position.set(lx * 0.7, 0.98, 0.81);
      model.add(eye);
    }
    if (isBoss) {
      const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), stripeMat);
      mane.position.set(0, 0.92, 0.44);
      model.add(mane);
    }
  } else if (templateId === 'whisper') {
    const ghost = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.35, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#c4b5fd',
        emissive: '#6d28d9',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    ghost.position.y = 0.85;
    model.add(ghost);
    for (const sx of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeGlowRed);
      eye.position.set(sx, 1.05, 0.26);
      model.add(eye);
    }
  } else {
    // skeleton / abysmal_knight / baphomet
    const isBapho = templateId === 'baphomet';
    const isAbysmal = templateId === 'abysmal_knight';
    const armor = new THREE.MeshStandardMaterial({
      color: isBapho ? '#450a0a' : isAbysmal ? '#312e81' : '#e2e8f0',
      roughness: 0.35,
      metalness: 0.65,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.75, 10), armor);
    torso.position.y = 0.82;
    torso.castShadow = true;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), armor);
    skull.position.y = 1.42;
    skull.castShadow = true;
    const weapon = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.25, 0.06),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.2 })
    );
    weapon.position.set(0.46, 0.92, 0.32);
    weapon.rotation.x = 0.7;
    model.add(torso, skull, weapon);

    for (const sx of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlowRed);
      eye.position.set(sx, 1.45, 0.21);
      model.add(eye);
    }
    if (isBapho || isAbysmal) {
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(0.1, 0.55, 8),
          new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.2 })
        );
        horn.position.set(sx * 0.26, 1.72, 0);
        horn.rotation.z = -sx * 0.55;
        model.add(horn);
      }
    }
  }

  // MVP Boss Golden Halo Ring on ground
  if (templateId === 'king_poring' || templateId === 'eddga' || templateId === 'baphomet') {
    const mvpRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 32),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    mvpRing.rotation.x = -Math.PI / 2;
    mvpRing.position.y = 0.04;
    root.add(mvpRing);
  }

  return root;
}

export function buildNpcMarker(type: 'quest_avail' | 'quest_turnin'): THREE.Group {
  const g = new THREE.Group();
  const color = type === 'quest_avail' ? '#facc15' : '#22c55e';
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

  if (type === 'quest_avail') {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.42, 8), mat);
    bar.position.y = 0.25;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat);
    dot.position.y = -0.06;
    g.add(bar, dot);
  } else {
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 16, Math.PI * 1.4), mat);
    top.position.y = 0.28;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), mat);
    stem.position.y = 0.1;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mat);
    dot.position.y = -0.05;
    g.add(top, stem, dot);
  }
  return g;
}

export function buildPronteraFountain(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d6d3c9', roughness: 0.75 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.7 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.75, 16), stoneMat);
  basin.position.y = 0.375;
  basin.receiveShadow = true;
  basin.castShadow = true;

  const waterDisk = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 0.12, 16), waterMat);
  waterDisk.position.y = 0.65;

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 2.5, 12), stoneMat);
  pillar.position.y = 1.45;
  pillar.castShadow = true;

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 0.8, 0.45, 16), stoneMat);
  bowl.position.y = 2.45;
  bowl.castShadow = true;

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), trimMat);
  finial.position.y = 3.25;

  g.add(basin, waterDisk, pillar, bowl, finial);
  return g;
}

export function buildMedievalHouse(anisotropy = 4, roofColor = '#b91c1c'): THREE.Group {
  const g = new THREE.Group();
  const wallTex = createBuildingWallTexture(anisotropy);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 5.2), stoneMat);
  foundation.position.y = 0.3;
  foundation.castShadow = true;
  foundation.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.8), wallMat);
  body.position.y = 2.4;
  body.castShadow = true;
  body.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.6, 4), roofMat);
  roof.position.y = 5.45;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.8, 0.2),
    new THREE.MeshStandardMaterial({ color: '#452719', roughness: 0.8 })
  );
  door.position.set(0, 1.3, 2.42);

  g.add(foundation, body, roof, door);
  return g;
}

export function buildFantasyTree(scale = 1, blossom = false): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.88 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;

  const canopyColor = blossom ? '#f9a8d4' : '#22c55e';
  const canopyMat = new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.72 });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), canopyMat);
  c1.position.y = 2.65;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 1), canopyMat);
  c2.position.set(0.65, 2.35, 0.4);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), canopyMat);
  c3.position.set(-0.6, 2.45, -0.35);
  c3.castShadow = true;

  g.add(trunk, c1, c2, c3);
  g.scale.setScalar(scale);
  return g;
}

export function buildWarpPortal(colorHex = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const runeTex = createMagicCircleTexture(colorHex);
  const baseRing = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: runeTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.05;

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.35, 3.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pillar.position.y = 1.65;

  g.add(baseRing, pillar);
  g.userData.ring = baseRing;
  return g;
}

export function buildLootDropMesh(rarity: 'common' | 'uncommon' | 'rare' | 'mvp'): THREE.Group {
  const g = new THREE.Group();
  const color =
    rarity === 'mvp'
      ? '#f59e0b'
      : rarity === 'rare'
        ? '#a855f7'
        : rarity === 'uncommon'
          ? '#38bdf8'
          : '#fde047';

  const box = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.5,
    })
  );
  box.position.y = 0.42;

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.4, 16),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;

  g.add(box, halo);
  return g;
}

export function buildArchedBridge(anisotropy = 4): THREE.Group {
  const g = new THREE.Group();
  const woodTex = createWoodTexture(anisotropy);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4a2c16', roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  // Stone bridge abutments at both ends
  for (const sz of [-4.9, 4.9]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 1.5), stoneMat);
    pier.position.set(0, 0.45, sz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);
  }

  // Arched wooden plank steps (9 segments forming a smooth arc)
  const segments = 9;
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1) - 0.5; // -0.5 .. 0.5
    const z = t * 9.2;
    const archY = 0.42 + Math.cos(t * Math.PI) * 0.52;
    const tilt = Math.sin(t * Math.PI) * 0.17;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.24, 1.08), woodMat);
    plank.position.set(0, archY, z);
    plank.rotation.x = tilt;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }

  // Posts + Handrails + Corner Lanterns
  for (const sx of [-2.85, 2.85]) {
    for (let i = 0; i < 5; i++) {
      const t = i / 4 - 0.5;
      const pz = t * 9.0;
      const py = 0.42 + Math.cos(t * Math.PI) * 0.52;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.35, 8), darkWoodMat);
      post.position.set(sx, py + 0.65, pz);
      post.castShadow = true;
      g.add(post);

      if (i === 0 || i === 4) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternMat);
        cap.position.set(sx, py + 1.4, pz);
        g.add(cap);
      }
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 9.4), darkWoodMat);
    rail.position.set(sx, 1.48, 0);
    g.add(rail);
  }
  return g;
}

export function buildRockCluster(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.85, flatShading: true });

  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat);
  main.position.y = 0.55;
  main.scale.set(1.2, 0.78, 1.0);
  main.castShadow = true;
  main.receiveShadow = true;

  const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rockMat);
  side.position.set(0.75, 0.35, 0.35);
  side.castShadow = true;

  const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), mossMat);
  moss.position.set(-0.45, 0.38, -0.35);
  moss.scale.set(1.2, 0.65, 1.1);

  g.add(main, side, moss);
  g.scale.setScalar(scale);
  return g;
}

export function buildFlowerBush(flowerColor = '#f472b6', scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bushMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 });
  const flMat = new THREE.MeshStandardMaterial({ color: flowerColor, roughness: 0.55 });

  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52 - i * 0.06, 1), bushMat);
    puff.position.set((i - 1) * 0.32, 0.36 + (i === 1 ? 0.15 : 0), (i % 2 === 0 ? 1 : -1) * 0.14);
    puff.castShadow = true;
    g.add(puff);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), flMat);
    fl.position.set(Math.cos(a) * 0.42, 0.62 + (i % 2) * 0.14, Math.sin(a) * 0.36);
    g.add(fl);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildLanternPost(): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.75 });
  const glow = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 1.4,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.3, 8), iron);
  base.position.y = 0.15;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.8, 8), iron);
  pole.position.y = 1.55;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), iron);
  arm.position.set(0.32, 2.88, 0);
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glow);
  lamp.position.set(0.6, 2.65, 0);

  g.add(base, pole, arm, lamp);
  return g;
}

export function buildStoneArchRuin(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85, flatShading: true });
  const rune = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.85,
  });

  for (const sx of [-2.2, 2.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 4.2, 8), stone);
    col.position.set(sx, 2.1, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 1.25), stone);
  lintel.position.set(0, 4.45, 0);
  lintel.castShadow = true;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), rune);
  gem.position.set(0, 4.45, 0.65);

  g.add(lintel, gem);
  return g;
}

export function buildPetMesh(petId: PetId): THREE.Group {
  if (petId === 'poring_pet') {
    return buildMonsterMesh('poring', 0.56);
  }
  if (petId === 'lunatic_pet') {
    return buildMonsterMesh('lunatic', 0.58);
  }
  if (petId === 'wolf_pet') {
    return buildMonsterMesh('wolf', 0.54);
  }
  if (petId === 'bapho_jr_pet') {
    return buildMonsterMesh('baphomet', 0.42);
  }
  return new THREE.Group();
}

export function buildMountMesh(mountId: MountId): THREE.Group {
  const g = new THREE.Group();
  if (mountId === 'none') return g;

  if (mountId === 'peco_peco') {
    const featherMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.65 });
    const beakMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), featherMat);
    body.scale.set(0.95, 0.85, 1.35);
    body.position.set(0, 0.72, -0.08);
    body.castShadow = true;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.68, 10), featherMat);
    neck.position.set(0, 1.15, 0.56);
    neck.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), featherMat);
    head.position.set(0, 1.5, 0.7);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.46, 0.96);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 6), beakMat);
    crest.position.set(0, 1.76, 0.66);
    crest.rotation.x = -0.35;

    for (const sx of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.52, 8), beakMat);
      leg.position.set(sx, 0.26, 0);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.65), bellyMat);
      wing.position.set(sx * 2.1, 0.78, -0.1);
      g.add(leg, wing);
    }
    g.add(body, neck, head, beak, crest);
  } else {
    // Battle Wolf Mount
    const furMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 });
    const armorMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.85 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.54, 1.35), furMat);
    torso.position.set(0, 0.66, 0);
    torso.castShadow = true;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.58), armorMat);
    saddle.position.set(0, 0.96, -0.05);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.54), furMat);
    head.position.set(0, 1.0, 0.72);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.34), furMat);
    snout.position.set(0, 0.9, 1.04);
    for (const lx of [-0.24, 0.24]) {
      for (const lz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.15), furMat);
        leg.position.set(lx, 0.25, lz);
        g.add(leg);
      }
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 6, 6),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      eye.position.set(lx * 0.65, 1.08, 0.99);
      g.add(eye);
    }
    g.add(torso, saddle, head, snout);
  }

  return g;
}

export function buildNavArrowMesh(): THREE.Group {
  const g = new THREE.Group();
  const arrowMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 4), arrowMat);
  tip.rotation.x = Math.PI / 2;
  tip.rotation.y = Math.PI / 4;
  tip.position.set(0, 0.16, 1.35);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 24), arrowMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  g.add(tip, ring);
  return g;
}

