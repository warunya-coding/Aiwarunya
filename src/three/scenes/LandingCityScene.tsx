import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  addCuteStudioLighting,
  createContactShadowPlane,
  createStudioRenderer,
  disposeSceneResources,
  isWebGLSupported,
  scheduleNextFrame,
} from '../threeUtils';
import { buildMascot3D } from '../mascotBuilder';
import type { GraphicsSettings } from '../../types/app';

interface LandingCitySceneProps {
  crystalsCollected: number; // 0..36 — illuminates the central AI Academy tower!
  graphics: GraphicsSettings;
  reduceMotion: boolean;
  onSelectWorld: (worldIndex: 0 | 1 | 2) => void;
}

export const LandingCityScene: React.FC<LandingCitySceneProps> = ({
  crystalsCollected,
  graphics,
  reduceMotion,
  onSelectWorld,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const crystalsRef = useRef(crystalsCollected);
  const reduceMotionRef = useRef(reduceMotion);
  const onSelectRef = useRef(onSelectWorld);

  crystalsRef.current = crystalsCollected;
  reduceMotionRef.current = reduceMotion;
  onSelectRef.current = onSelectWorld;

  const canRender3D = isWebGLSupported() && !graphics.use2DFallback;

  useEffect(() => {
    if (!canRender3D || !mountRef.current) return;
    const container = mountRef.current;

    const scene = new THREE.Scene();
    const { renderer, isSoftwareGl, pmremEnv } = createStudioRenderer(container, graphics.quality);
    scene.environment = pmremEnv;
    addCuteStudioLighting(scene, 0xdbeafe, 0xbae6fd, 22, isSoftwareGl);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 1200) / (container.clientHeight || 680),
      0.1,
      200,
    );
    camera.position.set(0, 7.8, 17.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 11;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.target.set(0, 1.4, 0);

    // === Central Futuristic AI Academy Floating Island (Composite Multi-Part) ===
    const academyGroup = new THREE.Group();
    academyGroup.position.set(0, 0.2, -3.5);
    scene.add(academyGroup);

    // Tapered floating rock base + lush grass cap
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.05 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.68, metalness: 0.02 });
    const whiteArchMat = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.35, metalness: 0.12 });
    const blueRoofMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.25, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.22, metalness: 0.55 });

    const centerRock = new THREE.Mesh(new THREE.ConeGeometry(5.2, 4.2, 10), rockMat);
    centerRock.rotation.x = Math.PI;
    centerRock.position.y = -2.1;
    academyGroup.add(centerRock);

    const centerGrass = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 4.9, 0.65, 24), grassMat);
    centerGrass.position.y = 0.15;
    centerGrass.receiveShadow = true;
    academyGroup.add(centerGrass);

    // Academy Dome Hall (Composite 6 parts)
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 1.8, 20), whiteArchMat);
    domeBase.position.y = 1.3;
    domeBase.castShadow = true;
    academyGroup.add(domeBase);

    const domeCap = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      blueRoofMat,
    );
    domeCap.position.y = 2.2;
    domeCap.castShadow = true;
    academyGroup.add(domeCap);

    const domeArch = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.18, 12, 24, Math.PI), goldMat);
    domeArch.position.set(0, 0.6, 2.55);
    academyGroup.add(domeArch);

    // Central AI Energy Crystal (brightness scales with collected crystals 0..36)
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.6,
      roughness: 0.15,
      metalness: 0.3,
    });
    const centralCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
    centralCrystal.position.set(0, 5.4, 0);
    academyGroup.add(centralCrystal);

    const crystalHalo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 10, 32), goldMat);
    crystalHalo.rotation.x = Math.PI * 0.42;
    crystalHalo.position.set(0, 5.4, 0);
    academyGroup.add(crystalHalo);

    // === 3 Clickable Floating World Islands ===
    const clickables: THREE.Object3D[] = [];
    const islandGroups: THREE.Group[] = [];
    const worldSpecs = [
      { idx: 0 as const, x: -5.8, y: 0.3, z: 2.2, topColor: 0x34d399, accent: 0x38bdf8, roof: 0x0284c7 },
      { idx: 1 as const, x: 0.0, y: 0.9, z: 3.4, topColor: 0xfde047, accent: 0x2563eb, roof: 0xd97706 },
      { idx: 2 as const, x: 5.8, y: 0.5, z: 2.0, topColor: 0xa78bfa, accent: 0x38bdf8, roof: 0x7c3aed },
    ];

    worldSpecs.forEach((w) => {
      const grp = new THREE.Group();
      grp.position.set(w.x, w.y, w.z);
      scene.add(grp);
      islandGroups.push(grp);

      const rock = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.4, 8), rockMat);
      rock.rotation.x = Math.PI;
      rock.position.y = -1.2;
      grp.add(rock);

      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.2, 0.45, 20),
        new THREE.MeshStandardMaterial({ color: w.topColor, roughness: 0.62, metalness: 0.05 }),
      );
      top.position.y = 0.1;
      top.receiveShadow = true;
      grp.add(top);

      // Cute landmark building per world
      const bldg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.1, 1.35, 12),
        whiteArchMat,
      );
      bldg.position.set(0, 0.95, 0);
      bldg.castShadow = true;
      grp.add(bldg);

      const roof = new THREE.Mesh(
        w.idx === 2 ? new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55) : new THREE.ConeGeometry(1.18, 0.9, 12),
        new THREE.MeshStandardMaterial({ color: w.roof, roughness: 0.3, metalness: 0.28 }),
      );
      roof.position.set(0, w.idx === 2 ? 1.55 : 2.0, 0);
      roof.castShadow = true;
      grp.add(roof);

      // Mini stylized tree or satellite dish beside building
      if (w.idx === 0) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }));
        trunk.position.set(-1.3, 0.7, 0.6);
        grp.add(trunk);
        const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 }));
        foliage.position.set(-1.3, 1.35, 0.6);
        grp.add(foliage);
      } else if (w.idx === 1) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 10, 16, Math.PI), goldMat);
        arch.position.set(0, 0.4, 1.2);
        grp.add(arch);
      } else {
        const dish = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.5 }));
        dish.position.set(1.25, 1.1, 0.3);
        dish.rotation.z = -0.5;
        grp.add(dish);
      }

      // Click proxy sphere for reliable raycasting
      const hitProxy = new THREE.Mesh(
        new THREE.CylinderGeometry(2.5, 2.5, 3.2, 12),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitProxy.position.y = 1.0;
      hitProxy.userData = { worldIdx: w.idx };
      grp.add(hitProxy);
      clickables.push(hitProxy);
    });

    // === Energy Bridges connecting Academy to 3 Worlds ===
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      roughness: 0.2,
      transparent: true,
      opacity: 0.72,
    });
    worldSpecs.forEach((w) => {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.8, -1.8),
        new THREE.Vector3(w.x * 0.5, 1.6, (w.z - 1.8) * 0.5),
        new THREE.Vector3(w.x, w.y + 0.3, w.z),
      );
      const bridge = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.11, 8, false), bridgeMat);
      scene.add(bridge);
    });

    // === Cute Flying Shuttle ===
    const shuttle = new THREE.Group();
    const shuttleBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 8, 14), whiteArchMat);
    shuttleBody.rotation.z = Math.PI / 2;
    shuttle.add(shuttleBody);
    const shuttleWindow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.1 }));
    shuttleWindow.position.set(0.2, 0.14, 0);
    shuttle.add(shuttleWindow);
    const shuttleFin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.08), new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.35 }));
    shuttleFin.position.set(-0.45, 0.22, 0);
    shuttle.add(shuttleFin);
    scene.add(shuttle);

    // === Friendly AIBOT Mascot on Foreground Platform ===
    const aibot = buildMascot3D('aibot', 0.95);
    aibot.group.position.set(-3.4, 0.35, 6.2);
    aibot.group.rotation.y = 0.4;
    scene.add(aibot.group);
    const aibotShadow = createContactShadowPlane(1.1);
    aibotShadow.position.set(-3.4, 0.36, 6.2);
    scene.add(aibotShadow);

    // Instanced puffy clouds
    const cloudCount = 24;
    const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
    const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < cloudCount; i++) {
      const ang = (i / cloudCount) * Math.PI * 2;
      const rad = 14 + (i % 4) * 3.5;
      dummy.position.set(Math.cos(ang) * rad, -2 + (i % 5) * 2.1, Math.sin(ang) * rad - 4);
      const sx = 1.4 + (i % 3) * 0.6;
      dummy.scale.set(sx, sx * 0.55, sx * 0.8);
      dummy.updateMatrix();
      clouds.setMatrixAt(i, dummy.matrix);
    }
    clouds.computeBoundingSphere();
    scene.add(clouds);

    // Raycasting for clicking 3 World Islands
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const updatePointer = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    let lastHoverTs = 0;
    const onPointerMove = (ev: MouseEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 60) return;
      lastHoverTs = now;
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
        const idx = hits[0].object.userData.worldIdx as 0 | 1 | 2;
        onSelectRef.current(idx);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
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

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let disposed = false;
    let handleId = 0;
    let handleIsTimeout = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = reduceMotionRef.current ? 0.5 : clock.getElapsedTime();

      // Update Crystal Glow proportionally to collected crystals (0..36)
      const ratio = Math.min(1, Math.max(0.15, crystalsRef.current / 36));
      crystalMat.emissiveIntensity = 0.45 + ratio * 1.45;
      centralCrystal.rotation.y = elapsed * 0.9;
      centralCrystal.position.y = 5.4 + Math.sin(elapsed * 2) * 0.2;
      crystalHalo.rotation.z = elapsed * 0.6;

      // Gentle floating islands
      islandGroups.forEach((grp, idx) => {
        grp.position.y = worldSpecs[idx].y + Math.sin(elapsed * 1.3 + idx * 1.8) * 0.16;
      });

      // Orbiting Shuttle
      const sAng = elapsed * 0.42;
      shuttle.position.set(Math.cos(sAng) * 9.5, 4.6 + Math.sin(elapsed * 1.6) * 0.4, Math.sin(sAng) * 6.5 - 1);
      shuttle.rotation.y = -sAng + Math.PI / 2;

      aibot.update(elapsed, 'waving');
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      disposeSceneResources(scene);
      pmremEnv.dispose();
      renderer.dispose();
    };
  }, [canRender3D, graphics.quality]);

  if (!canRender3D) {
    return (
      <div className="relative w-full h-full overflow-hidden rounded-3xl bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-50 flex items-center justify-center">
        <img
          src="/assets/aistudio/____________________AI_3D_8230b94f.png"
          alt="เมือง AI สามมิติ AI ADVENTURE & VIRTUAL LAB 3D"
          className="w-full h-full object-cover opacity-90"
        />
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-label="ฉากเมือง AI สามมิติแบบโต้ตอบได้" />;
};
