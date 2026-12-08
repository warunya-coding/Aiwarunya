import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  addCuteStudioLighting,
  createContactShadowPlane,
  createLabGridTexture,
  createStudioRenderer,
  disposeSceneResources,
  isWebGLSupported,
  scheduleNextFrame,
} from '../threeUtils';
import { buildMascot3D } from '../mascotBuilder';
import type { GraphicsSettings, MascotEmotion, MascotId } from '../../types/app';
import type { RobotArenaState } from '../../engines/blocklyEngine';

export interface Lab3DStatePayload {
  running: boolean;
  mascotEmotion: MascotEmotion;
  // Lab 01 Discovery selected device index
  selectedDeviceIdx?: number;
  // Lab 02 AI Brain
  brainInput?: 'camera' | 'mic' | 'sensor';
  brainPulse?: number;
  // Lab 03 Digital Data
  dataSortedCount?: number;
  // Lab 04 Pixel Art (8x8 RGB hex strings)
  pixelGrid?: string[];
  // Lab 05 Data Cleaning
  cleanProgress?: number;
  // Lab 06 Feature Hunter
  featureObject?: 'apple' | 'banana' | 'orange' | 'pineapple';
  // Lab 07 Classification Factory
  conveyorRunning?: boolean;
  armTargetBin?: 0 | 1 | 2;
  // Lab 08 Smart Farm Automation
  farmMoisture?: number;
  farmTankLevel?: number;
  farmPumpOn?: boolean;
  farmTemp?: number;
  // Lab 09 Decision Tree Forest
  treeHighlightNode?: string;
  // Lab 10 Machine Learning
  mlTrainingPulse?: number;
  mlAccuracy?: number;
  // Lab 11 Computer Vision
  cvObject?: 'apple' | 'banana' | 'leaf' | 'bottle';
  cvLight?: number; // 0.3..1.5
  cvAngle?: number; // degrees
  cvBgColor?: string;
  // Lab 12 Robot Arena
  robotState?: RobotArenaState;
  // Lab 13 Generative AI
  genaiActive?: boolean;
  // Lab 14 Ethics Shield
  ethicsFairness?: number; // 0..100
  // Lab 15 Maker Space
  makerModules?: string[];
}

interface VirtualLab3DSceneProps {
  labId: string;
  mascotId: MascotId;
  labState: Lab3DStatePayload;
  graphics: GraphicsSettings;
  reduceMotion: boolean;
  cameraPreset: 'iso' | 'front' | 'top';
  onObjectClick?: (objectId: string) => void;
  onCaptureCanvasReady?: (getter: () => HTMLCanvasElement | null) => void;
}

export const VirtualLab3DScene: React.FC<VirtualLab3DSceneProps> = ({
  labId,
  mascotId,
  labState,
  graphics,
  reduceMotion,
  cameraPreset,
  onObjectClick,
  onCaptureCanvasReady,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<Lab3DStatePayload>(labState);
  const onClickRef = useRef(onObjectClick);
  const presetRef = useRef(cameraPreset);
  const reduceMotionRef = useRef(reduceMotion);

  stateRef.current = labState;
  onClickRef.current = onObjectClick;
  presetRef.current = cameraPreset;
  reduceMotionRef.current = reduceMotion;

  const canRender3D = isWebGLSupported() && !graphics.use2DFallback;

  useEffect(() => {
    if (!canRender3D || !mountRef.current) return;
    const container = mountRef.current;

    const scene = new THREE.Scene();
    const { renderer, isSoftwareGl, pmremEnv } = createStudioRenderer(container, graphics.quality);
    scene.environment = pmremEnv;

    const skyMap: Record<string, number> = {
      lab01: 0xdbeafe,
      lab08: 0xdcfce7,
      lab09: 0xd1fae5,
      lab11: 0xf3e8ff,
      lab12: 0xe0e7ff,
      lab13: 0xfce7f3,
      lab14: 0xcffafe,
      lab15: 0xede9fe,
    };
    addCuteStudioLighting(scene, skyMap[labId] ?? 0xe0f2fe, 0xbae6fd, 16, isSoftwareGl);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    if (onCaptureCanvasReady) {
      onCaptureCanvasReady(() => {
        renderer.render(scene, camera);
        return renderer.domElement;
      });
    }

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      150,
    );
    camera.position.set(7.5, 6.2, 8.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 1.2, 0);

    // === Stylized Interactive Lab Floor & Workbench Base ===
    const floorTex = createLabGridTexture(renderer, '#fffdf5', '#bae6fd');
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.2, 0.45, 32),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65, metalness: 0.05 }),
    );
    floor.position.y = -0.22;
    floor.receiveShadow = true;
    scene.add(floor);

    // Resident 3D Mascot beside the workbench!
    const mascot = buildMascot3D(mascotId, 0.85);
    mascot.group.position.set(-4.6, 0, 2.2);
    mascot.group.rotation.y = 0.65;
    scene.add(mascot.group);
    const mShadow = createContactShadowPlane(0.95);
    mShadow.position.set(-4.6, 0.02, 2.2);
    scene.add(mShadow);

    const clickables: THREE.Object3D[] = [];
    const dynamicUpdaters: Array<(elapsed: number, st: Lab3DStatePayload) => void> = [];

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.35, metalness: 0.1 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.28, metalness: 0.3 });
    const skyMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.25 });
    const mintMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.4, metalness: 0.1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.25, metalness: 0.45 });
    const coralMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.35, metalness: 0.15 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.4 });

    // Helper: Cute 3D Workbench Table
    const buildWorkbench = (w = 5.4, d = 3.2) => {
      const grp = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), whiteMat);
      top.position.y = 1.05;
      top.castShadow = true;
      top.receiveShadow = true;
      grp.add(top);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, d + 0.08), skyMat);
      trim.position.y = 0.92;
      grp.add(trim);
      const legGeo = new THREE.CylinderGeometry(0.12, 0.14, 1.0, 12);
      [[-w / 2 + 0.35, -d / 2 + 0.35], [w / 2 - 0.35, -d / 2 + 0.35], [-w / 2 + 0.35, d / 2 - 0.35], [w / 2 - 0.35, d / 2 - 0.35]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, blueMat);
        leg.position.set(lx, 0.5, lz);
        grp.add(leg);
      });
      scene.add(grp);
      return grp;
    };

    // === LAB-SPECIFIC INTERACTIVE 3D SCENES (ALL 15 LABS) ===
    if (labId === 'lab01') {
      // LAB 01: AI Discovery Smart City (5 clickable composite devices)
      const devices = [
        { id: 'dev_0', x: -2.8, z: -1.4, color: 0x38bdf8, shape: 'camera' },
        { id: 'dev_1', x: 0, z: -1.8, color: 0xf59e0b, shape: 'fan' },
        { id: 'dev_2', x: 2.8, z: -1.2, color: 0xa78bfa, shape: 'speaker' },
        { id: 'dev_3', x: -1.5, z: 1.5, color: 0x34d399, shape: 'vacuum' },
        { id: 'dev_4', x: 1.9, z: 1.6, color: 0xfb7185, shape: 'door' },
      ];
      const rings: THREE.Mesh[] = [];
      devices.forEach((dev, idx) => {
        const g = new THREE.Group();
        g.position.set(dev.x, 0, dev.z);
        scene.add(g);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.3, 16), whiteMat);
        ped.position.y = 0.15;
        g.add(ped);
        const body = new THREE.Mesh(
          dev.shape === 'vacuum' ? new THREE.CylinderGeometry(0.65, 0.65, 0.28, 20) : new THREE.BoxGeometry(0.95, 1.0, 0.75),
          new THREE.MeshStandardMaterial({ color: dev.color, roughness: 0.32, metalness: 0.25 }),
        );
        body.position.y = dev.shape === 'vacuum' ? 0.45 : 0.85;
        body.castShadow = true;
        body.userData = { clickId: dev.id };
        g.add(body);
        clickables.push(body);

        const selRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.02, 0.07, 8, 24),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.7 }),
        );
        selRing.rotation.x = Math.PI / 2;
        selRing.position.y = 0.12;
        selRing.visible = idx === 0;
        g.add(selRing);
        rings.push(selRing);
      });
      dynamicUpdaters.push((elapsed, st) => {
        rings.forEach((r, idx) => {
          r.visible = (st.selectedDeviceIdx ?? 0) === idx;
          r.rotation.z = elapsed * 1.5;
        });
      });
    } else if (labId === 'lab02') {
      // LAB 02: AI Brain Lab (Input -> Glowing Brain Process -> Output Tubes + Traveling Pulses)
      buildWorkbench(6.6, 3.0);
      const inputBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.1), skyMat);
      inputBox.position.set(-2.2, 1.72, 0);
      scene.add(inputBox);
      const brainCore = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.9, 1),
        new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.35 }),
      );
      brainCore.position.set(0, 1.95, 0);
      scene.add(brainCore);
      const outputScreen = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.1), mintMat);
      outputScreen.position.set(2.2, 1.72, 0);
      scene.add(outputScreen);

      const tubeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 12), tubeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, 1.75, 0);
      scene.add(pipe);

      const pulseSphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), goldMat);
      pulseSphere.position.set(-2.2, 1.75, 0);
      scene.add(pulseSphere);

      dynamicUpdaters.push((elapsed, st) => {
        brainCore.rotation.y = elapsed * (st.running ? 2.2 : 0.6);
        brainCore.rotation.x = Math.sin(elapsed) * 0.25;
        const t = st.running ? (elapsed * 0.9) % 1 : 0;
        pulseSphere.position.x = -2.2 + t * 4.4;
        pulseSphere.visible = Boolean(st.running);
      });
    } else if (labId === 'lab04') {
      // LAB 04: 3D Voxel Pixel Art Board (8x8 dynamic color cubes!)
      buildWorkbench(5.2, 4.6);
      const voxels: THREE.Mesh[] = [];
      const voxelMats: THREE.MeshStandardMaterial[] = [];
      const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 4.4), darkMat);
      boardFrame.position.set(0, 1.25, 0);
      scene.add(boardFrame);

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.1 });
          const v = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.46), mat);
          v.position.set((c - 3.5) * 0.5, 1.5, (r - 3.5) * 0.5);
          v.userData = { clickId: `px_${r * 8 + c}` };
          scene.add(v);
          voxels.push(v);
          voxelMats.push(mat);
          clickables.push(v);
        }
      }
      dynamicUpdaters.push((_elapsed, st) => {
        const grid = st.pixelGrid ?? [];
        for (let i = 0; i < 64; i++) {
          const hex = grid[i] || '#ffffff';
          voxelMats[i].color.set(hex);
          voxels[i].scale.y = hex.toLowerCase() === '#ffffff' ? 0.5 : 1.15;
        }
      });
    } else if (labId === 'lab06') {
      // LAB 06: Feature Hunter 360° Fruit Pedestal
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.8, 24), whiteMat);
      pedestal.position.y = 0.4;
      scene.add(pedestal);
      const subjectGroup = new THREE.Group();
      subjectGroup.position.set(0, 1.65, 0);
      scene.add(subjectGroup);

      const mainMesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), coralMat);
      mainMesh.castShadow = true;
      subjectGroup.add(mainMesh);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
      stem.position.y = 1.05;
      subjectGroup.add(stem);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mintMat);
      leaf.scale.set(1.5, 0.4, 0.7);
      leaf.position.set(0.32, 1.12, 0);
      subjectGroup.add(leaf);

      dynamicUpdaters.push((elapsed, st) => {
        subjectGroup.rotation.y = elapsed * 0.9;
        const obj = st.featureObject ?? 'apple';
        const mat = mainMesh.material as THREE.MeshStandardMaterial;
        if (obj === 'apple') {
          mat.color.set('#ef4444');
          mainMesh.scale.set(1, 0.95, 1);
        } else if (obj === 'banana') {
          mat.color.set('#facc15');
          mainMesh.scale.set(0.55, 1.55, 0.55);
        } else if (obj === 'orange') {
          mat.color.set('#f97316');
          mainMesh.scale.set(0.92, 0.92, 0.92);
        } else {
          mat.color.set('#eab308');
          mainMesh.scale.set(0.85, 1.35, 0.85);
        }
      });
    } else if (labId === 'lab07' || labId === 'lab05') {
      // LAB 05 & LAB 07: 3D Conveyor Belt + Scanner Arch + Articulated Robotic Arm + 3 Sorting Bins
      const belt = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 1.8), darkMat);
      belt.position.set(0, 1.0, 0);
      belt.receiveShadow = true;
      scene.add(belt);
      const archL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.0, 0.25), skyMat);
      archL.position.set(-0.6, 2.0, -0.95);
      scene.add(archL);
      const archR = archL.clone();
      archR.position.z = 0.95;
      scene.add(archR);
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 2.2), blueMat);
      archTop.position.set(-0.6, 3.0, 0);
      scene.add(archTop);

      // Articulated Robotic Arm
      const armBase = new THREE.Group();
      armBase.position.set(1.2, 1.2, -1.6);
      scene.add(armBase);
      const armTower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.5, 14), blueMat);
      armTower.position.y = 0.75;
      armBase.add(armTower);
      const armBoom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 2.1), goldMat);
      armBoom.position.set(0, 1.45, 0.9);
      armBase.add(armBoom);

      // 3 Bins
      const binColors = [0xef4444, 0xfacc15, 0x22c55e];
      binColors.forEach((c, idx) => {
        const bin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1.2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
        bin.position.set(0.2 + idx * 1.5, 0.42, 2.2);
        scene.add(bin);
      });

      // Moving items on belt
      const beltItems = [0xef4444, 0xfacc15, 0x22c55e, 0xf97316].map((c, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
        m.position.set(-3 + i * 1.7, 1.5, 0);
        m.castShadow = true;
        scene.add(m);
        return m;
      });

      dynamicUpdaters.push((elapsed, st) => {
        const active = st.running || st.conveyorRunning;
        beltItems.forEach((item, idx) => {
          const x = active ? (((elapsed * 1.6 + idx * 1.8) % 6.8) - 3.4) : (-2.6 + idx * 1.6);
          item.position.x = x;
        });
        const targetAngle = ((st.armTargetBin ?? 1) - 1) * 0.45;
        armBase.rotation.y = active ? targetAngle + Math.sin(elapsed * 3) * 0.25 : targetAngle;
      });
    } else if (labId === 'lab08') {
      // LAB 08: 4-Zone 3D Smart Farm (Soil beds, Plants, Water Tank with dynamic level, Pump, Pipes, Sprinklers!)
      const soilMats: THREE.MeshStandardMaterial[] = [];
      const plantGroups: THREE.Group[] = [];
      const waterDrops: THREE.Mesh[] = [];

      const zoneCoords = [[-2.1, -1.3], [0.8, -1.3], [-2.1, 1.4], [0.8, 1.4]];
      zoneCoords.forEach(([zx, zz]) => {
        const soilMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
        soilMats.push(soilMat);
        const bed = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 2.0), soilMat);
        bed.position.set(zx, 0.18, zz);
        bed.receiveShadow = true;
        scene.add(bed);

        const plant = new THREE.Group();
        plant.position.set(zx, 0.35, zz);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.9, 8), mintMat);
        stem.position.y = 0.45;
        plant.add(stem);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 }));
        crown.position.y = 1.05;
        crown.castShadow = true;
        plant.add(crown);
        scene.add(plant);
        plantGroups.push(plant);

        // Sprinkler spray ring
        const spray = new THREE.Mesh(
          new THREE.ConeGeometry(0.95, 1.2, 14, 1, true),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48, side: THREE.DoubleSide }),
        );
        spray.position.set(zx, 1.6, zz);
        spray.visible = false;
        scene.add(spray);
        waterDrops.push(spray);
      });

      // Water Tank on right side
      const tankShell = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 2.8, 20),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.38, roughness: 0.15, depthWrite: false }),
      );
      tankShell.position.set(3.8, 1.45, -0.8);
      tankShell.renderOrder = 3;
      scene.add(tankShell);

      const tankWater = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.5, 20),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, metalness: 0.1 }),
      );
      tankWater.position.set(3.8, 1.35, -0.8);
      scene.add(tankWater);

      // Pump Box
      const pumpMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.5 });
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.9), pumpMat);
      pump.position.set(3.8, 0.45, 1.2);
      scene.add(pump);

      dynamicUpdaters.push((elapsed, st) => {
        const moisture = st.farmMoisture ?? 45;
        const tank = Math.max(0.05, (st.farmTankLevel ?? 70) / 100);
        const pumpOn = Boolean(st.farmPumpOn);

        tankWater.scale.y = tank;
        tankWater.position.y = 0.15 + tank * 1.25;

        pumpMat.color.set(pumpOn ? '#22c55e' : '#64748b');
        pumpMat.emissive.set(pumpOn ? '#16a34a' : '#000000');
        pumpMat.emissiveIntensity = pumpOn ? 0.5 : 0;

        // Soil darkens smoothly when moist!
        const wetColor = new THREE.Color(0x451a03);
        const dryColor = new THREE.Color(0xb45309);
        const mix = Math.max(0, Math.min(1, moisture / 100));
        soilMats.forEach((m) => m.color.copy(dryColor).lerp(wetColor, mix));

        const plantHealth = 0.75 + Math.min(1, moisture / 65) * 0.35;
        plantGroups.forEach((p, idx) => {
          p.scale.setScalar(plantHealth);
          p.rotation.z = Math.sin(elapsed * 2 + idx) * (pumpOn ? 0.08 : 0.02);
        });

        waterDrops.forEach((sp, idx) => {
          sp.visible = pumpOn;
          sp.rotation.y = elapsed * 5 + idx;
        });
      });
    } else if (labId === 'lab09') {
      // LAB 09: 3D Decision Tree Forest (Root, 2 Mid Nodes, 4 Leaf Nodes + Glowing Path)
      const nodeCoords: Record<string, [number, number, number]> = {
        root: [0, 3.6, 0],
        yes_1: [-2.4, 2.0, 0],
        no_1: [2.4, 2.0, 0],
        leaf_watermelon: [-3.6, 0.5, 0],
        leaf_pineapple: [-1.2, 0.5, 0],
        leaf_apple: [1.2, 0.5, 0],
        leaf_banana: [3.6, 0.5, 0],
      };
      const nodeMeshes: Record<string, THREE.Mesh> = {};
      Object.entries(nodeCoords).forEach(([id, [x, y, z]]) => {
        const isLeaf = id.startsWith('leaf_');
        const mat = new THREE.MeshStandardMaterial({
          color: isLeaf ? 0x34d399 : 0x38bdf8,
          roughness: 0.32,
          metalness: 0.15,
        });
        const m = new THREE.Mesh(isLeaf ? new THREE.OctahedronGeometry(0.48, 0) : new THREE.SphereGeometry(0.55, 18, 16), mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        scene.add(m);
        nodeMeshes[id] = m;
      });

      const edges: Array<[string, string]> = [
        ['root', 'yes_1'], ['root', 'no_1'],
        ['yes_1', 'leaf_watermelon'], ['yes_1', 'leaf_pineapple'],
        ['no_1', 'leaf_apple'], ['no_1', 'leaf_banana'],
      ];
      const branchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
      edges.forEach(([a, b]) => {
        const curve = new THREE.LineCurve3(new THREE.Vector3(...nodeCoords[a]), new THREE.Vector3(...nodeCoords[b]));
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.08, 8, false), branchMat));
      });

      const walker = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), goldMat);
      walker.position.set(0, 4.3, 0);
      scene.add(walker);

      dynamicUpdaters.push((elapsed, st) => {
        const activeId = st.treeHighlightNode ?? 'root';
        Object.entries(nodeMeshes).forEach(([id, mesh]) => {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const isHl = id === activeId;
          mat.emissive.set(isHl ? '#facc15' : '#000000');
          mat.emissiveIntensity = isHl ? 0.75 : 0;
        });
        const target = nodeCoords[activeId] ?? nodeCoords.root;
        walker.position.x = THREE.MathUtils.lerp(walker.position.x, target[0], 0.15);
        walker.position.y = THREE.MathUtils.lerp(walker.position.y, target[1] + 0.75 + Math.sin(elapsed * 4) * 0.08, 0.15);
      });
    } else if (labId === 'lab11') {
      // LAB 11: Computer Vision 3D Camera Rig + Dynamic Lighting + Background Backdrop + Subject
      const backdropMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.75 });
      const backdrop = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 0.2), backdropMat);
      backdrop.position.set(0, 2.1, -2.5);
      scene.add(backdrop);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.7, 20), whiteMat);
      pedestal.position.set(0, 0.35, -0.5);
      scene.add(pedestal);

      const subjGroup = new THREE.Group();
      subjGroup.position.set(0, 1.45, -0.5);
      scene.add(subjGroup);
      const subjMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.08 });
      const subjMesh = new THREE.Mesh(new THREE.SphereGeometry(0.75, 22, 16), subjMat);
      subjMesh.castShadow = true;
      subjGroup.add(subjMesh);

      // Camera Rig on foreground tripod
      const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.8), darkMat);
      camHead.position.set(0, 1.5, 3.2);
      scene.add(camHead);
      const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.35, 16), skyMat);
      camLens.rotation.x = Math.PI / 2;
      camLens.position.set(0, 1.5, 2.75);
      scene.add(camLens);

      const studioSpot = new THREE.PointLight(0xffffff, 2.0, 16);
      studioSpot.position.set(0, 4.5, 1.8);
      scene.add(studioSpot);

      dynamicUpdaters.push((_elapsed, st) => {
        const obj = st.cvObject ?? 'apple';
        const angleRad = THREE.MathUtils.degToRad(st.cvAngle ?? 0);
        subjGroup.rotation.y = angleRad;
        studioSpot.intensity = (st.cvLight ?? 1.0) * 2.2;
        if (st.cvBgColor) backdropMat.color.set(st.cvBgColor);
        if (obj === 'apple') {
          subjMat.color.set('#ef4444');
          subjMesh.scale.set(1, 0.95, 1);
        } else if (obj === 'banana') {
          subjMat.color.set('#facc15');
          subjMesh.scale.set(0.48, 1.5, 0.48);
        } else if (obj === 'leaf') {
          subjMat.color.set('#22c55e');
          subjMesh.scale.set(1.2, 0.25, 0.8);
        } else {
          subjMat.color.set('#38bdf8');
          subjMesh.scale.set(0.55, 1.45, 0.55);
        }
      });
    } else if (labId === 'lab12') {
      // LAB 12: 5x5 3D Programmable Robot Arena!
      const cellSize = 1.35;
      const offset = -((5 - 1) * cellSize) / 2;
      for (let gx = 0; gx < 5; gx++) {
        for (let gz = 0; gz < 5; gz++) {
          const isGoal = gx === 2 && gz === 2;
          const tile = new THREE.Mesh(
            new THREE.BoxGeometry(cellSize - 0.08, 0.16, cellSize - 0.08),
            new THREE.MeshStandardMaterial({
              color: isGoal ? 0x34d399 : (gx + gz) % 2 === 0 ? 0xf8fafc : 0xe0f2fe,
              roughness: 0.55,
            }),
          );
          tile.position.set(offset + gx * cellSize, 0.08, offset + gz * cellSize);
          tile.receiveShadow = true;
          scene.add(tile);
        }
      }
      // Obstacles
      [[1, 3], [2, 1], [3, 3]].forEach(([ox, oz]) => {
        const obs = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), coralMat);
        obs.position.set(offset + ox * cellSize, 0.64, offset + oz * cellSize);
        obs.castShadow = true;
        scene.add(obs);
      });
      // Collectible Recycle Bottle
      const itemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 12), goldMat);
      itemMesh.position.set(offset + 0 * cellSize, 0.56, offset + 2 * cellSize);
      scene.add(itemMesh);

      // Cute Programmable 3D Robot
      const robot = buildMascot3D('trainy', 0.65);
      robot.group.position.set(offset + 0 * cellSize, 0.16, offset + 4 * cellSize);
      scene.add(robot.group);

      dynamicUpdaters.push((elapsed, st) => {
        const rs = st.robotState;
        if (!rs) return;
        const tx = offset + rs.x * cellSize;
        const tz = offset + rs.z * cellSize;
        robot.group.position.x = THREE.MathUtils.lerp(robot.group.position.x, tx, 0.18);
        robot.group.position.z = THREE.MathUtils.lerp(robot.group.position.z, tz, 0.18);
        const dirAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
        robot.group.rotation.y = dirAngles[rs.dir];
        robot.update(elapsed, rs.missionSuccess ? 'celebrating' : 'idle');

        const firstItem = rs.items[0];
        if (firstItem) {
          itemMesh.visible = !firstItem.collected || Boolean(rs.carryingItem);
          if (rs.carryingItem) {
            itemMesh.position.set(robot.group.position.x, 1.9, robot.group.position.z);
          } else {
            itemMesh.position.set(offset + firstItem.x * cellSize, 0.56 + Math.sin(elapsed * 3) * 0.08, offset + firstItem.z * cellSize);
          }
        }
      });
    } else {
      // LAB 03, 10, 13, 14, 15: Holographic AI Core & Interactive Modules Workbench
      buildWorkbench(5.8, 3.4);
      const coreMat = new THREE.MeshStandardMaterial({
        color: labId === 'lab14' ? 0x06b6d4 : labId === 'lab13' ? 0xec4899 : labId === 'lab03' ? 0x34d399 : 0x2563eb,
        emissive: labId === 'lab14' ? 0x0891b2 : labId === 'lab13' ? 0xdb2777 : 0x2563eb,
        emissiveIntensity: 0.48,
        roughness: 0.22,
        metalness: 0.35,
      });
      const core = new THREE.Mesh(
        labId === 'lab14' ? new THREE.CylinderGeometry(1.1, 0.9, 0.22, 6) : new THREE.OctahedronGeometry(0.95, 0),
        coreMat,
      );
      core.position.set(0, 2.25, 0);
      if (labId === 'lab14') core.rotation.x = Math.PI / 2;
      scene.add(core);

      const orbiters: THREE.Mesh[] = [];
      const orbColors = [0x38bdf8, 0x34d399, 0xfde047, 0xfb7185];
      for (let i = 0; i < 4; i++) {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.45, 0.45),
          new THREE.MeshStandardMaterial({ color: orbColors[i], roughness: 0.35, metalness: 0.2 }),
        );
        cube.userData = { clickId: `mod_${i}` };
        scene.add(cube);
        orbiters.push(cube);
        clickables.push(cube);
      }

      dynamicUpdaters.push((elapsed, st) => {
        const speed = st.running || st.genaiActive ? 2.4 : 0.7;
        core.rotation.y = elapsed * speed;
        orbiters.forEach((o, i) => {
          const ang = elapsed * speed + (i * Math.PI) / 2;
          o.position.set(Math.cos(ang) * 1.9, 1.9 + Math.sin(elapsed * 2 + i) * 0.2, Math.sin(ang) * 1.3);
          o.rotation.y = elapsed * 1.5;
        });
      });
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0 && onClickRef.current) {
        const cid = hits[0].object.userData.clickId as string;
        if (cid) onClickRef.current(cid);
      }
    };
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const clock = new THREE.Clock();
    const targetCamPos = new THREE.Vector3(7.5, 6.2, 8.8);
    let userDragging = false;
    controls.addEventListener('start', () => {
      userDragging = true;
    });

    let lastPreset = presetRef.current;
    let disposed = false;
    let handleId = 0;
    let handleIsTimeout = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = reduceMotionRef.current ? 0.4 : clock.getElapsedTime();

      if (presetRef.current !== lastPreset) {
        lastPreset = presetRef.current;
        userDragging = false;
        if (lastPreset === 'front') targetCamPos.set(0, 4.2, 10.5);
        else if (lastPreset === 'top') targetCamPos.set(0, 12.2, 3.2);
        else targetCamPos.set(7.5, 6.2, 8.8);
      }

      if (!userDragging) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 4, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 4, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 4, dt);
      }

      const curState = stateRef.current;
      mascot.update(elapsed, curState.mascotEmotion);
      dynamicUpdaters.forEach((fn) => fn(elapsed, curState));

      controls.update();
      renderer.render(scene, camera);

      scheduleNextFrame(renderer, isSoftwareGl, tick, (id, isTimeout) => {
        handleId = id;
        handleIsTimeout = isTimeout;
      });
    };
    tick();

    return () => {
      disposed = true;
      if (handleIsTimeout) clearTimeout(handleId);
      else cancelAnimationFrame(handleId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      disposeSceneResources(scene);
      pmremEnv.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canRender3D, labId, mascotId, graphics.quality]);

  if (!canRender3D) {
    return (
      <div className="w-full h-full rounded-2xl bg-gradient-to-br from-sky-50 via-white to-indigo-50 border border-sky-200 p-6 flex flex-col items-center justify-center text-center">
        <div className="text-lg font-display font-bold text-[#1E3A8A]">โหมดห้องทดลอง 2 มิติ (ประหยัดทรัพยากร)</div>
        <p className="text-sm text-slate-600 mt-1 max-w-md">
          การทดลอง ระบบคำนวณ Machine Learning, Smart Farm และบล็อกคำสั่งยังคงทำงานครบถ้วน 100% สามารถปรับตัวแปรจากแผงควบคุมด้านขวาได้ทันที
        </p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-label={`ห้องทดลองสามมิติ ${labId}`} />;
};
