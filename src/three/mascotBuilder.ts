import * as THREE from 'three';
import type { MascotEmotion, MascotId } from '../types/app';
import { MASCOTS } from '../data/mascots';

export interface MascotRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  accentProp: THREE.Object3D;
  update: (elapsed: number, emotion: MascotEmotion) => void;
}

/**
 * Builds a composite 10-part procedural cute Chibi 3D Robot Mascot grounded at y = 0.
 * Varied roughness (>=0.25 delta) & metalness between matte ceramic shell, glossy visor, and brushed accents.
 */
export function buildMascot3D(mascotId: MascotId, scale = 1): MascotRig {
  const info = MASCOTS[mascotId];
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(info.primaryColor),
    roughness: 0.42,
    metalness: 0.08,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(info.secondaryColor),
    roughness: 0.35,
    metalness: 0.18,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(info.accentColor),
    roughness: 0.22,
    metalness: 0.45,
    emissive: new THREE.Color(info.accentColor),
    emissiveIntensity: 0.28,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.35,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: mascotId === 'pixi' ? 0xfb7185 : mascotId === 'logic' ? 0xfde047 : 0x38bdf8,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });

  // 1. Rounded Hover Base / Feet (grounded at y=0)
  const leftFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.14, 8, 12), secondaryMat);
  leftFoot.position.set(-0.22, 0.22, 0);
  leftFoot.castShadow = true;
  bodyGroup.add(leftFoot);

  const rightFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.14, 8, 12), secondaryMat);
  rightFoot.position.set(0.22, 0.22, 0);
  rightFoot.castShadow = true;
  bodyGroup.add(rightFoot);

  // 2. Primary Torso Silhouette (Chibi rounded capsule)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.36, 12, 18), primaryMat);
  torso.position.set(0, 0.78, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // 3. Chest Display Panel (secondary trim)
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.12), secondaryMat);
  chestPlate.position.set(0, 0.8, 0.37);
  bodyGroup.add(chestPlate);

  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), accentMat);
  chestCore.rotation.x = Math.PI / 2;
  chestCore.position.set(0, 0.8, 0.42);
  bodyGroup.add(chestCore);

  // 4. Arms (pivoted at shoulder)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.52, 0.92, 0);
  const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 8, 12), secondaryMat);
  leftArmMesh.position.set(0, -0.14, 0);
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.52, 0.92, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 8, 12), secondaryMat);
  rightArmMesh.position.set(0, -0.14, 0);
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  bodyGroup.add(rightArm);

  // 5. Big Cute Chibi Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 0);
  bodyGroup.add(headGroup);

  const headShell = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), primaryMat);
  headShell.scale.set(1.08, 0.94, 0.98);
  headShell.castShadow = true;
  headGroup.add(headShell);

  // Ear headphones
  const earGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16);
  const leftEar = new THREE.Mesh(earGeo, secondaryMat);
  leftEar.rotation.z = Math.PI / 2;
  leftEar.position.set(-0.56, 0, 0);
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, secondaryMat);
  rightEar.rotation.z = Math.PI / 2;
  rightEar.position.set(0.56, 0, 0);
  headGroup.add(rightEar);

  // Glossy LED Face Visor
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.5), visorMat);
  visor.position.set(0, 0, 0.13);
  visor.rotation.y = Math.PI / 2;
  headGroup.add(visor);

  // Eyes (Pixi gets camera lens eye!)
  if (mascotId === 'pixi') {
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 10, 20), accentMat);
    lensRing.position.set(0, 0.02, 0.52);
    headGroup.add(lensRing);
    const lensCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), eyeGlowMat);
    lensCore.position.set(0, 0.02, 0.49);
    headGroup.add(lensCore);
  } else {
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), eyeGlowMat);
    leftEye.position.set(-0.18, 0.04, 0.5);
    headGroup.add(leftEye);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), eyeGlowMat);
    rightEye.position.set(0.18, 0.04, 0.5);
    headGroup.add(rightEye);
  }

  // 6. Signature Mascot Accent Prop (Star antenna, orbiting cubes, lightbulb, shield, etc.)
  const accentProp = new THREE.Group();
  headGroup.add(accentProp);

  if (mascotId === 'aibot') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 10), secondaryMat);
    stalk.position.set(0, 0.58, 0);
    accentProp.add(stalk);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
    star.position.set(0, 0.78, 0);
    accentProp.add(star);
  } else if (mascotId === 'data') {
    for (let i = 0; i < 3; i++) {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), i % 2 === 0 ? accentMat : secondaryMat);
      const angle = (i * Math.PI * 2) / 3;
      cube.position.set(Math.cos(angle) * 0.82, -0.1, Math.sin(angle) * 0.82);
      accentProp.add(cube);
    }
  } else if (mascotId === 'logic') {
    const bulbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 12), secondaryMat);
    bulbBase.position.set(0, 0.54, 0);
    accentProp.add(bulbBase);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), accentMat);
    bulb.position.set(0, 0.72, 0);
    accentProp.add(bulb);
  } else if (mascotId === 'shield') {
    const shieldMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.07, 6), accentMat);
    shieldMesh.rotation.x = Math.PI / 2;
    shieldMesh.position.set(0.68, -0.5, 0.35);
    accentProp.add(shieldMesh);
  } else if (mascotId === 'trainy') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 10, 24), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.62, 0);
    accentProp.add(halo);
  } else {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 16), accentMat);
    beret.position.set(0.08, 0.5, 0);
    beret.rotation.z = -0.2;
    accentProp.add(beret);
  }

  const update = (elapsed: number, emotion: MascotEmotion) => {
    const bobSpeed = emotion === 'celebrating' ? 7 : emotion === 'happy' ? 5 : 2.3;
    const bobAmp = emotion === 'celebrating' ? 0.18 : 0.07;
    bodyGroup.position.y = Math.abs(Math.sin(elapsed * bobSpeed)) * bobAmp;

    if (emotion === 'waving' || emotion === 'guiding') {
      rightArm.rotation.z = 2.2 + Math.sin(elapsed * 8) * 0.35;
      leftArm.rotation.z = -0.25;
      headGroup.rotation.z = Math.sin(elapsed * 2.5) * 0.08;
    } else if (emotion === 'celebrating' || emotion === 'happy') {
      rightArm.rotation.z = 2.5 + Math.sin(elapsed * 10) * 0.25;
      leftArm.rotation.z = -2.5 - Math.sin(elapsed * 10) * 0.25;
      headGroup.rotation.y = Math.sin(elapsed * 4) * 0.2;
    } else if (emotion === 'thinking') {
      rightArm.rotation.z = 1.1;
      leftArm.rotation.z = -0.2;
      headGroup.rotation.z = 0.16;
      headGroup.rotation.y = Math.sin(elapsed * 1.5) * 0.15;
    } else if (emotion === 'talking') {
      rightArm.rotation.z = 0.6 + Math.sin(elapsed * 6) * 0.25;
      leftArm.rotation.z = -0.4 - Math.cos(elapsed * 5) * 0.2;
      headGroup.rotation.x = Math.sin(elapsed * 7) * 0.06;
    } else {
      rightArm.rotation.z = 0.2 + Math.sin(elapsed * 2) * 0.08;
      leftArm.rotation.z = -0.2 - Math.sin(elapsed * 2) * 0.08;
      headGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.12;
      headGroup.rotation.z = 0;
      headGroup.rotation.x = 0;
    }

    accentProp.rotation.y = elapsed * (mascotId === 'data' ? 1.4 : 0.8);
  };

  return { group: root, bodyGroup, headGroup, leftArm, rightArm, accentProp, update };
}
