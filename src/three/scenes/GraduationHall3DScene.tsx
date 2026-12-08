import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  addCuteStudioLighting,
  createStudioRenderer,
  disposeSceneResources,
  isWebGLSupported,
  scheduleNextFrame,
} from '../threeUtils';
import { buildMascot3D, type MascotRig } from '../mascotBuilder';
import type { GraphicsSettings, MascotId } from '../../types/app';

interface GraduationHall3DSceneProps {
  graphics: GraphicsSettings;
  reduceMotion: boolean;
}

export const GraduationHall3DScene: React.FC<GraduationHall3DSceneProps> = ({ graphics, reduceMotion }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canRender3D = isWebGLSupported() && !graphics.use2DFallback;

  useEffect(() => {
    if (!canRender3D || !mountRef.current) return;
    const container = mountRef.current;

    const scene = new THREE.Scene();
    const { renderer, isSoftwareGl, pmremEnv } = createStudioRenderer(container, graphics.quality);
    scene.environment = pmremEnv;
    addCuteStudioLighting(scene, 0xede9fe, 0x38bdf8, 18, isSoftwareGl);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(42, (container.clientWidth || 900) / (container.clientHeight || 420), 0.1, 120);
    camera.position.set(0, 4.6, 11.5);
    camera.lookAt(0, 1.8, 0);

    // Stage floor & blue-purple ceremony carpet
    const stageFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9, 0.6, 32),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.1 }),
    );
    stageFloor.position.y = -0.3;
    stageFloor.receiveShadow = true;
    scene.add(stageFloor);

    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.06, 9.5),
      new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.7 }),
    );
    carpet.position.set(0, 0.03, 1.2);
    scene.add(carpet);

    // Golden Trophy Pedestal (Composite 5 parts)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
    });
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.35, 1.2, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.25 }),
    );
    pedestal.position.set(0, 0.6, -1.2);
    scene.add(pedestal);

    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, 1.6, -1.2);
    scene.add(trophyGroup);

    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.3, 16), goldMat);
    trophyGroup.add(cupBase);
    const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 12), goldMat);
    cupStem.position.y = 0.45;
    trophyGroup.add(cupStem);
    const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.32, 0.9, 20), goldMat);
    cupBowl.position.y = 1.15;
    trophyGroup.add(cupBowl);
    const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), goldMat);
    handleL.position.set(-0.62, 1.15, 0);
    trophyGroup.add(handleL);
    const handleR = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), goldMat);
    handleR.position.set(0.62, 1.15, 0);
    trophyGroup.add(handleR);

    // All 6 AI LAB FRIENDS Cheering on Stage!
    const mascotIds: MascotId[] = ['aibot', 'data', 'pixi', 'logic', 'trainy', 'shield'];
    const rigs: MascotRig[] = mascotIds.map((id, i) => {
      const rig = buildMascot3D(id, 0.72);
      const angle = ((i - 2.5) / 5) * Math.PI * 0.75;
      rig.group.position.set(Math.sin(angle) * 4.8, 0, Math.cos(angle) * 2.4 - 0.5);
      rig.group.lookAt(0, 0.8, 8);
      scene.add(rig.group);
      return rig;
    });

    // Instanced Celebratory Confetti
    const confettiCount = 70;
    const confettiGeo = new THREE.BoxGeometry(0.18, 0.12, 0.04);
    const confettiMat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
    const confetti = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
    const colors = [0x38bdf8, 0xfde047, 0xfb7185, 0x34d399, 0xa78bfa];
    const seeds = Array.from({ length: confettiCount }, (_, i) => ({
      x: (Math.sin(i * 12.7) * 5.8),
      y: 2 + (i % 7) * 0.9,
      z: (Math.cos(i * 7.3) * 3.8),
      speed: 0.7 + (i % 4) * 0.35,
    }));
    const colorObj = new THREE.Color();
    for (let i = 0; i < confettiCount; i++) {
      colorObj.setHex(colors[i % colors.length]);
      confetti.setColorAt(i, colorObj);
    }
    confetti.frustumCulled = false;
    scene.add(confetti);

    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    let disposed = false;
    let handleId = 0;
    let handleIsTimeout = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = reduceMotion ? 0.5 : clock.getElapsedTime();
      trophyGroup.rotation.y = elapsed * 1.1;
      trophyGroup.position.y = 1.65 + Math.sin(elapsed * 2.5) * 0.1;
      rigs.forEach((r, idx) => r.update(elapsed + idx * 0.4, 'celebrating'));

      for (let i = 0; i < confettiCount; i++) {
        const s = seeds[i];
        const y = 7 - ((elapsed * s.speed + s.y) % 6.8);
        dummy.position.set(s.x + Math.sin(elapsed * 2 + i) * 0.25, y, s.z);
        dummy.rotation.set(elapsed * 2 + i, elapsed * 1.5, i);
        dummy.updateMatrix();
        confetti.setMatrixAt(i, dummy.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      scheduleNextFrame(renderer, isSoftwareGl, tick, (id, isTimeout) => {
        handleId = id;
        handleIsTimeout = isTimeout;
      });
    };
    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      if (handleIsTimeout) clearTimeout(handleId);
      else cancelAnimationFrame(handleId);
      window.removeEventListener('resize', onResize);
      disposeSceneResources(scene);
      pmremEnv.dispose();
      renderer.dispose();
    };
  }, [canRender3D, graphics.quality, reduceMotion]);

  if (!canRender3D) {
    return (
      <div className="w-full h-full rounded-2xl bg-gradient-to-br from-indigo-900 via-blue-800 to-purple-800 text-white flex flex-col items-center justify-center p-6">
        <div className="text-4xl font-display font-bold text-amber-300">หอเกียรติยศ AI ACADEMY</div>
        <p className="text-sky-100 mt-2">ทีมมาสคอต AI LAB FRIENDS ทั้ง 6 ตัวขอแสดงความยินดีกับความสำเร็จของคุณ!</p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-label="หอเกียรติยศสามมิติพิธีมอบเกียรติบัตร" />;
};
