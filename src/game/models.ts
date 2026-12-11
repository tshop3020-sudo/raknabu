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
  rebirthCount = 0,
  isCastleLord = false,
  factionRingColor?: string
): ArticulatedCharacter {
  const tier: JobTier = custom.jobTier ?? jobTier ?? 1;
  const isReborn = rebirthCount > 0 || tier === 3;

  const root = new THREE.Group();
  root.add(createContactShadow(0.62));

  if (factionRingColor) {
    const teamRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.94, 28),
      new THREE.MeshBasicMaterial({
        color: factionRingColor,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    teamRing.rotation.x = -Math.PI / 2;
    teamRing.position.y = 0.04;
    root.add(teamRing);
  }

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
  } else if (custom.job === 'monk') {
    // Martial sash & crossed prayer beads collar
    const sash = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.72, 0.44),
      new THREE.MeshStandardMaterial({ color: tier >= 2 ? '#f59e0b' : '#b45309', roughness: 0.5 })
    );
    sash.position.set(0, 0.88, 0.02);
    sash.rotation.z = 0.35;
    bodyPivot.add(sash);

    const beads = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.065, 8, 14),
      trimGoldMat
    );
    beads.position.set(0, 1.2, 0.02);
    beads.rotation.x = Math.PI / 2 + 0.12;
    bodyPivot.add(beads);

    const waistCloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.44, 0.08),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 })
    );
    waistCloth.position.set(0, 0.5, 0.25);
    bodyPivot.add(waistCloth);
  } else if (custom.job === 'assassin') {
    // High stealth muffler scarf + twin shoulder plates
    const scarf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: tier >= 2 ? '#7e22ce' : '#991b1b', roughness: 0.65 })
    );
    scarf.position.set(0, 1.24, 0.02);
    bodyPivot.add(scarf);

    const tailScarf = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.64, 0.05),
      new THREE.MeshStandardMaterial({ color: tier >= 2 ? '#6b21a8' : '#7f1d1d', roughness: 0.68 })
    );
    tailScarf.position.set(0.12, 0.96, -0.25);
    tailScarf.rotation.x = 0.26;
    tailScarf.rotation.z = -0.18;
    bodyPivot.add(tailScarf);

    for (const side of [-1, 1]) {
      const shGuard = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.26, 6),
        leatherMat
      );
      shGuard.position.set(side * 0.38, 1.18, 0);
      shGuard.rotation.z = -side * 1.15;
      bodyPivot.add(shGuard);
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

  // Castle Lord (เจ้าปราสาท) Royal Golden Guild Crest & Pillar Aura
  if (isCastleLord) {
    const lordMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const royalRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 32), lordMat);
    royalRing.rotation.x = -Math.PI / 2;
    royalRing.position.y = 0.06;
    root.add(royalRing);

    const crestMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.9,
      metalness: 0.9,
      roughness: 0.15,
    });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crestMat);
      gem.position.set(Math.cos(a) * 0.78, 1.55, Math.sin(a) * 0.78 - 0.1);
      bodyPivot.add(gem);
    }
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

  // Weapon attached to Right Arm (and Left Arm for dual-wield Monk & Assassin)
  const weaponGroup = buildWeaponMesh(custom.job, refineLevel, isGoldenBoss);
  weaponGroup.position.set(0, -0.36, 0.14);
  weaponGroup.rotation.x = Math.PI * 0.38;
  rightArm.add(weaponGroup);

  if (custom.job === 'monk' || custom.job === 'assassin') {
    const offhandWeapon = buildWeaponMesh(custom.job, refineLevel, isGoldenBoss);
    offhandWeapon.position.set(0, -0.36, 0.14);
    offhandWeapon.rotation.x = Math.PI * 0.38;
    leftArm.add(offhandWeapon);
  }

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
          : custom.job === 'monk'
            ? '#d97706'
            : custom.job === 'assassin'
              ? '#9333ea'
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
  } else if (job === 'monk') {
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.13, 0.24, 10),
      isGoldenBoss ? goldMat : handleMat
    );
    cuff.position.y = 0.06;
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), metalMat);
    fist.position.y = 0.22;
    g.add(cuff, fist);
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.15, 5), isGoldenBoss ? goldMat : metalMat);
      spike.position.set(i * 0.075, 0.38, 0);
      g.add(spike);
    }
  } else if (job === 'assassin') {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), handleMat);
    grip.position.y = 0.08;
    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.88, 0.025), metalMat);
    bladeL.position.set(-0.075, 0.56, 0);
    bladeL.rotation.z = 0.08;
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.88, 0.025), metalMat);
    bladeR.position.set(0.075, 0.56, 0);
    bladeR.rotation.z = -0.08;
    const tipCenter = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), isGoldenBoss ? goldMat : metalMat);
    tipCenter.position.y = 1.05;
    g.add(grip, bladeL, bladeR, tipCenter);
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
    const isKing = templateId === 'king_poring';
    // Volumetric inner glowing jelly core
    const innerCoreMat = new THREE.MeshStandardMaterial({
      color: isKing ? '#fb7185' : '#fda4af',
      emissive: isKing ? '#e11d48' : '#f472b6',
      emissiveIntensity: isKing ? 0.42 : 0.25,
      roughness: 0.28,
    });
    const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), innerCoreMat);
    innerCore.scale.set(1.08, 0.85, 1.02);
    innerCore.position.y = 0.44;

    // Glossy translucent outer jelly shell with clearcoat & specular highlights
    const slimeMat = new THREE.MeshPhysicalMaterial({
      color: isKing ? '#ff477e' : '#ff8ec6',
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.42,
      reflectivity: 0.9,
      transparent: true,
      opacity: 0.72,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 22, 18), slimeMat);
    body.scale.set(1.14, 0.86, 1.08);
    body.position.y = 0.48;
    body.castShadow = true;

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 10), slimeMat);
    tip.position.y = 1.02;

    // Specular highlight droplet on upper-left brow
    const specGloss = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 })
    );
    specGloss.scale.set(1.3, 0.65, 0.8);
    specGloss.position.set(-0.22, 0.78, 0.36);

    model.add(innerCore, body, tip, specGloss);

    // Expressive glossy anime eyes + catchlights + rosy cheeks
    const blushMat = new THREE.MeshBasicMaterial({
      color: '#be185d',
      transparent: true,
      opacity: 0.48,
    });
    const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (const sx of [-0.19, 0.19]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), eyeBlack);
      eye.scale.set(0.9, 1.25, 0.65);
      eye.position.set(sx, 0.56, 0.54);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), whiteMat);
      glint.position.set(sx - 0.018, 0.59, 0.585);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), blushMat);
      blush.scale.set(1.35, 0.65, 0.35);
      blush.position.set(sx * 1.48, 0.46, 0.5);
      model.add(eye, glint, blush);
    }

    if (isKing) {
      // Royal ornate multi-jewel golden crown for King Poring MVP
      const crown = buildHeadgearMesh('crown');
      crown.scale.setScalar(1.45);
      crown.position.y = 1.06;
      const jewelCols = ['#ef4444', '#38bdf8', '#10b981'];
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2;
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.055, 0),
          new THREE.MeshStandardMaterial({
            color: jewelCols[j % jewelCols.length],
            emissive: jewelCols[j % jewelCols.length],
            emissiveIntensity: 0.75,
            roughness: 0.15,
          })
        );
        gem.position.set(Math.cos(a) * 0.34, 1.18, Math.sin(a) * 0.34);
        model.add(gem);
      }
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
  } else if (templateId === 'evil_druid') {
    const robeMat = new THREE.MeshStandardMaterial({ color: '#3b0764', roughness: 0.75 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.75 });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.5, 10, 1, true), robeMat);
    robe.position.y = 0.92;
    robe.castShadow = true;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), robeMat);
    hood.position.set(0, 1.72, 0.05);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.65, 8), new THREE.MeshStandardMaterial({ color: '#451a03' }));
    staff.position.set(0.46, 1.05, 0.25);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), trimMat);
    orb.position.set(0.46, 1.92, 0.25);
    const runeHalo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 24), trimMat);
    runeHalo.rotation.x = Math.PI / 2;
    runeHalo.position.y = 0.28;
    model.add(robe, hood, staff, orb, runeHalo);
    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), trimMat);
      eye.position.set(sx, 1.72, 0.34);
      model.add(eye);
    }
  } else if (templateId === 'raydric' || templateId === 'khalitzburg') {
    const isKhalitz = templateId === 'khalitzburg';
    const plateMat = new THREE.MeshStandardMaterial({
      color: isKhalitz ? '#4c0519' : '#334155',
      roughness: 0.28,
      metalness: 0.82,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: isKhalitz ? '#fbbf24' : '#94a3b8',
      roughness: 0.22,
      metalness: 0.9,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.82, 0.44), plateMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.44), plateMat);
    helm.position.y = 1.62;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 6), goldMat);
    crest.position.set(0, 1.96, -0.05);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.62), goldMat);
    shield.position.set(-0.46, 1.0, 0.16);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.06), goldMat);
    sword.position.set(0.48, 1.1, 0.34);
    sword.rotation.x = 0.72;
    model.add(torso, helm, crest, shield, sword);
    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlowRed);
      eye.position.set(sx, 1.64, 0.23);
      model.add(eye);
    }
  } else if (templateId === 'sniper_cecil' || templateId === 'high_wiz_kathryne' || templateId === 'biolab_assassin') {
    const isCecil = templateId === 'sniper_cecil';
    const isWiz = templateId === 'high_wiz_kathryne';
    const armorMat = new THREE.MeshStandardMaterial({
      color: isCecil ? '#065f46' : isWiz ? '#6b21a8' : '#1e1b4b',
      roughness: 0.45,
      metalness: 0.35,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: isCecil ? '#34d399' : isWiz ? '#f472b6' : '#f43f5e',
      emissive: isCecil ? '#10b981' : isWiz ? '#c026d3' : '#e11d48',
      emissiveIntensity: 0.65,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.78, 10), armorMat);
    torso.position.y = 0.84;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), armorMat);
    head.position.y = 1.45;
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.9, 0.08), armorMat);
    cloak.position.set(0, 0.86, -0.26);
    cloak.rotation.x = 0.2;
    model.add(torso, head, cloak);

    if (isCecil) {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 18, Math.PI * 1.15), accentMat);
      bow.position.set(0.45, 1.0, 0.28);
      bow.rotation.y = Math.PI / 2;
      bow.rotation.z = -Math.PI * 0.575;
      model.add(bow);
    } else if (isWiz) {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.62, 10), armorMat);
      hat.position.y = 1.88;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
      orb.position.set(0.45, 1.45, 0.28);
      model.add(hat, orb);
    } else {
      for (const sx of [-0.42, 0.42]) {
        const katar = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.85, 4), accentMat);
        katar.position.set(sx, 0.92, 0.36);
        katar.rotation.x = Math.PI * 0.42;
        model.add(katar);
      }
    }
    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), accentMat);
      eye.position.set(sx, 1.47, 0.29);
      model.add(eye);
    }
  } else if (templateId === 'dark_lord') {
    const obsidianMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.3, metalness: 0.65 });
    const boneMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 });
    const fireMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#9333ea',
      emissiveIntensity: 1.0,
    });
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 1.35, 12), obsidianMat);
    robe.position.y = 0.72;
    robe.castShadow = true;
    const ribcage = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.58, 0.46), boneMat);
    ribcage.position.y = 1.25;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.46), boneMat);
    skull.position.y = 1.85;
    const crown = buildHeadgearMesh('crown');
    crown.scale.setScalar(1.25);
    crown.position.y = 2.08;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8), obsidianMat);
    staff.position.set(0.68, 1.15, 0.28);
    const staffGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), fireMat);
    staffGem.position.set(0.68, 2.3, 0.28);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 0.08), obsidianMat);
      wing.position.set(sx * 0.72, 1.45, -0.32);
      wing.rotation.z = sx * 0.42;
      model.add(wing);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), fireMat);
      eye.position.set(sx * 0.13, 1.88, 0.24);
      model.add(eye);
    }
    model.add(robe, ribcage, skull, crown, staff, staffGem);
  } else if (templateId === 'lord_knight_seyren') {
    const crimsonPlate = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.2, metalness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#d97706',
      emissiveIntensity: 0.55,
      metalness: 0.92,
      roughness: 0.16,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.96, 0.52), crimsonPlate);
    torso.position.y = 1.04;
    torso.castShadow = true;
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.52, 10), goldMat);
    helm.position.y = 1.82;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.35, 0.08), crimsonPlate);
    cape.position.set(0, 1.0, -0.34);
    cape.rotation.x = 0.2;
    const claymore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.15, 0.07), goldMat);
    claymore.position.set(0.62, 1.25, 0.42);
    claymore.rotation.x = 0.65;
    const auraHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.05, 8, 32),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.85 })
    );
    auraHalo.position.set(0, 1.45, -0.38);
    model.add(torso, helm, cape, claymore, auraHalo);
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat);
      pauldron.position.set(sx * 0.54, 1.42, 0);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 6), goldMat);
      horn.position.set(sx * 0.28, 2.1, 0);
      horn.rotation.z = -sx * 0.45;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeGlowRed);
      eye.position.set(sx * 0.11, 1.84, 0.28);
      model.add(pauldron, horn, eye);
    }
  } else if (templateId === 'woe_barricade') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85, flatShading: true });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.8 });
    const shieldMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.72,
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.1, 1.15), stoneMat);
    wall.position.y = 1.05;
    wall.castShadow = true;
    wall.receiveShadow = true;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.34, 1.3), ironMat);
    beam.position.y = 1.75;
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.28), shieldMat);
    barrier.position.y = 1.2;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), shieldMat);
    core.position.y = 2.45;
    model.add(wall, beam, barrier, core);
    for (let sx = -1.8; sx <= 1.8; sx += 0.9) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 6), ironMat);
      spike.position.set(sx, 2.25, 0.55);
      spike.rotation.x = Math.PI * 0.25;
      model.add(spike);
    }
  } else if (templateId === 'emperium') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5, metalness: 0.2 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.92,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.3,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.94,
    });
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.45, 8), marbleMat);
    base1.position.y = 0.22;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.45, 8), goldMat);
    base2.position.y = 0.65;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), crystalMat);
    crystal.scale.set(0.85, 1.45, 0.85);
    crystal.position.y = 2.35;
    crystal.castShadow = true;
    const halo1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 8, 32), goldMat);
    halo1.rotation.x = Math.PI / 2;
    halo1.position.y = 2.1;
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 8, 32), goldMat);
    halo2.rotation.y = Math.PI / 3;
    halo2.position.y = 2.4;
    model.add(base1, base2, crystal, halo1, halo2);
    const altarRing = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.65, 36),
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    altarRing.rotation.x = -Math.PI / 2;
    altarRing.position.y = 0.05;
    root.add(altarRing);
  } else if (templateId === 'morroc_incarnation') {
    const voidMat = new THREE.MeshStandardMaterial({ color: '#311042', roughness: 0.35, metalness: 0.65 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#ec4899',
      emissive: '#be185d',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 1.15, 8), voidMat);
    torso.position.y = 0.9;
    torso.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
    core.position.set(0, 1.05, 0.25);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), voidMat);
    head.position.y = 1.75;
    for (const sx of [-1, 1]) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 5), crystalMat);
      shard.position.set(sx * 0.62, 1.35, -0.1);
      shard.rotation.z = -sx * 0.4;
      model.add(shard);
    }
    model.add(torso, core, head);
  } else if (templateId === 'valkyrie_guard' || templateId === 'valkyrie_randgris') {
    const isBoss = templateId === 'valkyrie_randgris';
    const whitePlate = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.22, metalness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#d97706',
      emissiveIntensity: isBoss ? 0.65 : 0.35,
      metalness: 0.9,
      roughness: 0.16,
    });
    const cyanGlow = new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#06b6d4',
      emissiveIntensity: 0.95,
    });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.65, 0.95, 12), whitePlate);
    skirt.position.y = 0.55;
    skirt.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.42), goldMat);
    chest.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), whitePlate);
    head.position.y = 1.82;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 24), goldMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.22;
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.35, 8), goldMat);
    spear.position.set(0.62, 1.25, 0.36);
    spear.rotation.x = 0.55;
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 6), cyanGlow);
    spearTip.position.set(0.62, 2.25, 0.95);
    spearTip.rotation.x = 0.55;
    model.add(skirt, chest, head, halo, spear, spearTip);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(isBoss ? 1.25 : 0.85, 0.52, 0.08), whitePlate);
      wing.position.set(sx * (isBoss ? 0.82 : 0.62), 1.48, -0.34);
      wing.rotation.z = sx * 0.38;
      wing.rotation.y = -sx * 0.25;
      const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(isBoss ? 1.15 : 0.75, 0.14, 0.1), goldMat);
      wingTrim.position.set(sx * (isBoss ? 0.82 : 0.62), 1.72, -0.34);
      wingTrim.rotation.z = sx * 0.38;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cyanGlow);
      eye.position.set(sx * 0.1, 1.84, 0.25);
      model.add(wing, wingTrim, eye);
    }
  } else if (templateId === 'satan_morroc') {
    const abyssMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.25, metalness: 0.78 });
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#b91c1c',
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const violetMat = new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#7e22ce',
      emissiveIntensity: 0.95,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.35, 10), abyssMat);
    torso.position.y = 0.95;
    torso.castShadow = true;
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crimsonMat);
    chestCore.position.set(0, 1.22, 0.42);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.52), abyssMat);
    head.position.y = 1.92;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 24), violetMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 2.38;
    model.add(torso, chestCore, head, crown);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 6), crimsonMat);
      horn.position.set(sx * 0.36, 2.35, 0);
      horn.rotation.z = -sx * 0.48;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.65, 0.1), abyssMat);
      wing.position.set(sx * 0.98, 1.58, -0.38);
      wing.rotation.z = sx * 0.44;
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.9, 0.08), violetMat);
      claw.position.set(sx * 0.72, 1.15, 0.45);
      claw.rotation.x = 0.65;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), crimsonMat);
      eye.position.set(sx * 0.13, 1.95, 0.27);
      model.add(horn, wing, claw, eye);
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
  if (
    templateId === 'king_poring' ||
    templateId === 'eddga' ||
    templateId === 'baphomet' ||
    templateId === 'dark_lord' ||
    templateId === 'lord_knight_seyren' ||
    templateId === 'valkyrie_randgris' ||
    templateId === 'satan_morroc'
  ) {
    const mvpRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 32),
      new THREE.MeshBasicMaterial({
        color: templateId === 'satan_morroc' ? '#ef4444' : '#f59e0b',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    mvpRing.rotation.x = -Math.PI / 2;
    mvpRing.position.y = 0.04;
    root.add(mvpRing);
  }

  // Store accurate world head height for crisp above-head damage numbers
  const baseHeadY =
    templateId === 'poring' || templateId === 'king_poring' || templateId === 'spore'
      ? 1.8
      : templateId === 'emperium'
        ? 2.85
        : templateId === 'woe_barricade'
          ? 2.35
          : templateId === 'satan_morroc' || templateId === 'valkyrie_randgris'
            ? 2.75
            : 2.15;
  root.userData.headHeight = baseHeadY * scale;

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
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#a8a295', roughness: 0.82 });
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
  g.add(createContactShadow(1.65));

  const barkMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.88 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 2.25, 8), barkMat);
  trunk.position.y = 1.12;
  trunk.castShadow = true;

  const mainCol = blossom ? '#f9a8d4' : '#22c55e';
  const highCol = blossom ? '#fbcfe8' : '#4ade80';
  const deepCol = blossom ? '#f472b6' : '#16a34a';

  const c1 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.32, 1),
    new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.72 })
  );
  c1.position.y = 2.7;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.96, 1),
    new THREE.MeshStandardMaterial({ color: highCol, roughness: 0.68 })
  );
  c2.position.set(0.68, 2.42, 0.42);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.88, 1),
    new THREE.MeshStandardMaterial({ color: deepCol, roughness: 0.75 })
  );
  c3.position.set(-0.62, 2.48, -0.38);
  c3.castShadow = true;
  const c4 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.74, 1),
    new THREE.MeshStandardMaterial({ color: highCol, roughness: 0.65 })
  );
  c4.position.set(0.05, 3.48, 0.12);
  c4.castShadow = true;

  g.add(trunk, c1, c2, c3, c4);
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
  const moss = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.88, flatShading: true });
  const rune = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.95,
  });

  for (const sx of [-2.2, 2.2]) {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 0.55, 8), stone);
    plinth.position.set(sx, 0.275, 0);
    plinth.receiveShadow = true;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 4.2, 8), stone);
    col.position.set(sx, 2.1, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    const mossPatch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), moss);
    mossPatch.position.set(sx + (sx < 0 ? 0.35 : -0.35), 0.42, 0.35);
    mossPatch.scale.set(1.2, 0.65, 1.0);
    g.add(plinth, col, mossPatch);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 1.25), stone);
  lintel.position.set(0, 4.45, 0);
  lintel.castShadow = true;
  const topMoss = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.05), moss);
  topMoss.position.set(-0.6, 4.92, 0);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), rune);
  gem.position.set(0, 4.45, 0.68);

  g.add(lintel, topMoss, gem);
  return g;
}

export function buildWindmill(anisotropy = 4): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88, flatShading: true });
  const wallTex = createBuildingWallTexture(anisotropy);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.68 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.82 });
  const sailClothMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    roughness: 0.75,
    side: THREE.DoubleSide,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.6, 2.4, 10), stoneMat);
  base.position.y = 1.2;
  base.castShadow = true;
  base.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 3.05, 6.2, 10), wallMat);
  body.position.y = 5.4;
  body.castShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.95, 3.1, 10), roofMat);
  roof.position.y = 9.95;
  roof.castShadow = true;

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 10), woodMat);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(0, 7.6, 2.55);

  const sailsGroup = new THREE.Group();
  sailsGroup.position.set(0, 7.6, 2.95);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2 + 0.35;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.9, 0.14), woodMat);
    spar.position.y = 2.45;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.65, 0.05), sailClothMat);
    cloth.position.set(0.62, 2.9, -0.03);
    cloth.castShadow = true;
    blade.add(spar, cloth);
    sailsGroup.add(blade);
  }

  g.add(base, body, roof, hub, sailsGroup);
  g.userData.windmillSails = sailsGroup;
  return g;
}

export function buildVillageTower(anisotropy = 4, roofColor = '#1d4ed8'): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 });
  const wallTex = createBuildingWallTexture(anisotropy);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 4.2), stoneMat);
  base.position.y = 1.1;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.6, 5.2, 3.6), wallMat);
  shaft.position.y = 4.8;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.6, 4), roofMat);
  spire.position.y = 9.2;
  spire.rotation.y = Math.PI / 4;

  g.add(base, shaft, spire);
  return g;
}

export function buildWoodenFence(anisotropy = 4, length = 6): THREE.Group {
  const g = new THREE.Group();
  const woodTex = createWoodTexture(anisotropy);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.84 });

  const postCount = Math.max(2, Math.round(length / 2) + 1);
  for (let i = 0; i < postCount; i++) {
    const px = -length / 2 + (i / (postCount - 1)) * length;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.15, 7), woodMat);
    post.position.set(px, 0.58, 0);
    post.castShadow = true;
    g.add(post);
  }
  for (const ry of [0.42, 0.82]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.11, 0.08), woodMat);
    rail.position.set(0, ry, 0);
    rail.castShadow = true;
    g.add(rail);
  }
  return g;
}

export function buildDistantHill(color = '#4d9c47', radius = 20, height = 8): THREE.Group {
  const g = new THREE.Group();
  const hillMat = new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true });
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hillMat
  );
  mound.scale.set(1.35, height / radius, 1.0);
  mound.receiveShadow = true;
  g.add(mound);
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

