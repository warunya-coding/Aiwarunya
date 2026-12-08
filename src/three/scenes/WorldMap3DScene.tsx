import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  addCuteStudioLighting,
  createStudioRenderer,
  disposeSceneResources,
  isWebGLSupported,
  scheduleNextFrame,
} from '../threeUtils';
import { buildMascot3D } from '../mascotBuilder';
import type { GraphicsSettings, StageProgressRecord, WorldInfo } from '../../types/app';
import { STAGES } from '../../data/stages';

interface WorldMap3DSceneProps {
  world: WorldInfo;
  stagesProgress: Record<number, StageProgressRecord>;
  isStageUnlocked: (id: number) => boolean;
  selectedStageId: number;
  graphics: GraphicsSettings;
  reduceMotion: boolean;
  onSelectStage: (stageId: number) => void;
}

export const WorldMap3DScene: React.FC<WorldMap3DSceneProps> = ({
  world,
  stagesProgress,
  isStageUnlocked,
  selectedStageId,
  graphics,
  reduceMotion,
  onSelectStage,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectStage);
  onSelectRef.current = onSelectStage;

  const worldStages = STAGES.filter((s) => s.worldId === world.id);
  const canRender3D = isWebGLSupported() && !graphics.use2DFallback;

  useEffect(() => {
    if (!canRender3D || !mountRef.current) return;
    const container = mountRef.current;

    const scene = new THREE.Scene();
    const { renderer, isSoftwareGl, pmremEnv } = createStudioRenderer(container, graphics.quality);
    scene.environment = pmremEnv;

    const skyColor = world.id === 'world1' ? 0xdbeafe : world.id === 'world2' ? 0xfef9c3 : 0xede9fe;
    const groundTint = world.id === 'world1' ? 0x34d399 : world.id === 'world2' ? 0xfacc15 : 0x8b5cf6;
    addCuteStudioLighting(scene, skyColor, groundTint, 22, isSoftwareGl);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || 1000) / (container.clientHeight || 540),
      0.1,
      180,
    );
    camera.position.set(0, 12.5, 16.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 9;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 0.5, 0);

    // Main Floating Island Base (Composite)
    const islandGroup = new THREE.Group();
    scene.add(islandGroup);

    const rockBase = new THREE.Mesh(
      new THREE.ConeGeometry(10.2, 6.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.05 }),
    );
    rockBase.rotation.x = Math.PI;
    rockBase.position.y = -3.2;
    islandGroup.add(rockBase);

    const islandTopColor = world.id === 'world1' ? 0x6ee7b7 : world.id === 'world2' ? 0xfde68a : 0xc4b5fd;
    const islandTop = new THREE.Mesh(
      new THREE.CylinderGeometry(10.5, 9.8, 0.9, 28),
      new THREE.MeshStandardMaterial({ color: islandTopColor, roughness: 0.65, metalness: 0.04 }),
    );
    islandTop.position.y = -0.2;
    islandTop.receiveShadow = true;
    islandGroup.add(islandTop);

    // Winding path & 12 clickable stage nodes
    const nodePositions: THREE.Vector3[] = [];
    for (let i = 0; i < 12; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const zigCol = row % 2 === 0 ? col : 3 - col;
      const x = (zigCol - 1.5) * 4.2;
      const z = (row - 1) * 4.1;
      nodePositions.push(new THREE.Vector3(x, 0.32, z));
    }

    // Connecting Glowing Path Tubes
    for (let i = 0; i < nodePositions.length - 1; i++) {
      const st = worldStages[i];
      const unlocked = isStageUnlocked(worldStages[i + 1].id);
      const passed = Boolean(stagesProgress[st.id]?.quizPassed);
      const curve = new THREE.LineCurve3(nodePositions[i], nodePositions[i + 1]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 6, 0.16, 8, false),
        new THREE.MeshStandardMaterial({
          color: passed ? 0xfde047 : unlocked ? 0x38bdf8 : 0x94a3b8,
          emissive: passed ? 0xf59e0b : unlocked ? 0x38bdf8 : 0x000000,
          emissiveIntensity: passed || unlocked ? 0.55 : 0,
          roughness: 0.35,
        }),
      );
      islandGroup.add(tube);
    }

    // 12 Interactive 3D Stage Pedestals
    const clickables: THREE.Object3D[] = [];
    const floatingStars: THREE.Object3D[] = [];

    worldStages.forEach((stage, idx) => {
      const pos = nodePositions[idx];
      const rec = stagesProgress[stage.id];
      const unlocked = isStageUnlocked(stage.id);
      const passed = Boolean(rec?.quizPassed);
      const stars = rec?.stars ?? 0;
      const isSelected = stage.id === selectedStageId;

      const pedGroup = new THREE.Group();
      pedGroup.position.copy(pos);
      islandGroup.add(pedGroup);

      const padColor = passed ? 0x10b981 : unlocked ? 0x2563eb : 0x94a3b8;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.2, 0.42, 16),
        new THREE.MeshStandardMaterial({
          color: padColor,
          roughness: 0.35,
          metalness: 0.2,
          emissive: isSelected ? 0x38bdf8 : 0x000000,
          emissiveIntensity: isSelected ? 0.5 : 0,
        }),
      );
      pad.position.y = 0.2;
      pad.castShadow = true;
      pedGroup.add(pad);

      // Cute Mini Mission Building or Crystal Tower on node
      const tower = new THREE.Mesh(
        idx === 11 ? new THREE.OctahedronGeometry(0.7, 0) : new THREE.CylinderGeometry(0.46, 0.58, 0.85, 10),
        new THREE.MeshStandardMaterial({
          color: passed ? 0xfde047 : unlocked ? 0xfffdf5 : 0xcbd5e1,
          roughness: 0.3,
          metalness: idx === 11 ? 0.45 : 0.15,
        }),
      );
      tower.position.y = idx === 11 ? 1.15 : 0.82;
      tower.castShadow = true;
      pedGroup.add(tower);

      // Selection ring
      if (isSelected) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.32, 0.09, 10, 28),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.8 }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.12;
        pedGroup.add(ring);
      }

      // Earned Stars floating above passed stage
      for (let s = 0; s < stars; s++) {
        const starMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.2, 0),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.6, roughness: 0.2 }),
        );
        starMesh.position.set((s - (stars - 1) / 2) * 0.48, 1.9, 0);
        pedGroup.add(starMesh);
        floatingStars.push(starMesh);
      }

      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 1.3, 2.2, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.y = 1.0;
      proxy.userData = { stageId: stage.id };
      pedGroup.add(proxy);
      clickables.push(proxy);
    });

    // World Mascot Standing on Selected Stage
    const selIdx = Math.max(0, worldStages.findIndex((s) => s.id === selectedStageId));
    const mascotRig = buildMascot3D(world.mascotId, 0.72);
    const mascotPos = nodePositions[selIdx] ?? nodePositions[0];
    mascotRig.group.position.set(mascotPos.x + 1.15, 0.25, mascotPos.z + 0.5);
    islandGroup.add(mascotRig.group);

    // Raycaster
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const updatePointer = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onMove = (ev: MouseEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onClick = (ev: MouseEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const sid = hits[0].object.userData.stageId as number;
        onSelectRef.current(sid);
      }
    };

    renderer.domElement.addEventListener('pointermove', onMove);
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
    let disposed = false;
    let handleId = 0;
    let handleIsTimeout = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = reduceMotion ? 0.4 : clock.getElapsedTime();
      islandGroup.position.y = Math.sin(elapsed * 1.1) * 0.14;
      floatingStars.forEach((st, idx) => {
        st.rotation.y = elapsed * 1.8 + idx;
      });
      mascotRig.update(elapsed, 'guiding');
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
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      disposeSceneResources(scene);
      pmremEnv.dispose();
      renderer.dispose();
    };
  }, [canRender3D, world.id, world.mascotId, selectedStageId, stagesProgress, isStageUnlocked, graphics.quality, reduceMotion]);

  if (!canRender3D) {
    return (
      <div className="w-full h-full rounded-2xl bg-gradient-to-br from-sky-100 via-white to-emerald-50 p-6 flex flex-col items-center justify-center border border-sky-200">
        <p className="font-display text-lg font-bold text-[#1E3A8A] mb-3">
          แผนที่ 2 มิติสำรอง: {world.thaiName} ({world.gradeLabel})
        </p>
        <div className="grid grid-cols-4 gap-3 w-full max-w-2xl">
          {worldStages.map((s) => {
            const unlocked = isStageUnlocked(s.id);
            const passed = Boolean(stagesProgress[s.id]?.quizPassed);
            return (
              <button
                key={s.id}
                onClick={() => onSelectStage(s.id)}
                className={`p-3 rounded-xl text-left border transition-colors ${
                  selectedStageId === s.id
                    ? 'border-[#2563EB] bg-blue-50'
                    : passed
                      ? 'border-emerald-300 bg-emerald-50'
                      : unlocked
                        ? 'border-sky-200 bg-white'
                        : 'border-slate-200 bg-slate-100 opacity-70'
                }`}
              >
                <div className="text-xs font-mono-tabular font-semibold text-slate-500">ด่าน {s.id}</div>
                <div className="text-xs font-bold text-[#1E3A8A] truncate">{s.title}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-label={`แผนที่สามมิติ ${world.thaiName}`} />;
};
