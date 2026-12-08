import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GraphicsSettings } from '../types/app';

let cachedSoftwareGl: boolean | null = null;
let cachedWebGLSupported: boolean | null = null;

export function isWebGLSupported(): boolean {
  if (cachedWebGLSupported !== null) return cachedWebGLSupported;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    cachedWebGLSupported = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cachedWebGLSupported = false;
  }
  return cachedWebGLSupported;
}

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = true;
  }
  return cachedSoftwareGl;
}

export function createStudioRenderer(
  container: HTMLElement,
  quality: GraphicsSettings['quality'] = 'auto',
): {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  pmremEnv: THREE.Texture;
} {
  const isSoftwareGl = detectSoftwareGl();
  const effectiveLow = isSoftwareGl || quality === 'low';

  const renderer = new THREE.WebGLRenderer({
    antialias: !effectiveLow,
    powerPreference: 'high-performance',
    alpha: false,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const dprCap = effectiveLow ? 1 : quality === 'medium' ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
  renderer.shadowMap.enabled = !effectiveLow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const pmremEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();

  return { renderer, isSoftwareGl, pmremEnv };
}

export function addCuteStudioLighting(
  scene: THREE.Scene,
  skyHex = 0xe0f2fe,
  groundHex = 0xbae6fd,
  shadowExtent = 18,
  isSoftwareGl = false,
) {
  scene.background = new THREE.Color(skyHex);
  scene.fog = new THREE.FogExp2(skyHex, 0.014);

  const hemi = new THREE.HemisphereLight(0xf0f9ff, groundHex, 1.05);
  hemi.position.set(0, 20, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
  keyLight.position.set(12, 22, 14);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -shadowExtent;
    keyLight.shadow.camera.right = shadowExtent;
    keyLight.shadow.camera.top = shadowExtent;
    keyLight.shadow.camera.bottom = -shadowExtent;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);
}

/**
 * Software-WebGL safe frame scheduler using WebGL2 fenceSync so headless/software GPUs never stall the main thread.
 */
export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  cb: () => void,
  setHandle: (id: number, isTimeout: boolean) => void,
) {
  if (!isSoftwareGl) {
    const rafId = requestAnimationFrame(cb);
    setHandle(rafId, false);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    const t = window.setTimeout(cb, 90);
    setHandle(t, true);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      const t = window.setTimeout(poll, 6);
      setHandle(t, true);
    } else {
      if (sync) gl.deleteSync(sync);
      const t = window.setTimeout(cb, 80);
      setHandle(t, true);
    }
  };
  const t = window.setTimeout(poll, 6);
  setHandle(t, true);
}

/**
 * Procedural floor grid texture (zero external image files)
 */
export function createLabGridTexture(
  renderer: THREE.WebGLRenderer,
  baseColor = '#f8fafc',
  lineColor = '#bae6fd',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.fillStyle = '#38bdf8';
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(128, 128, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function createContactShadowPlane(radius = 2.2): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(30, 58, 138, 0.34)');
  grad.addColorStop(0.6, 'rgba(30, 58, 138, 0.12)');
  grad.addColorStop(1, 'rgba(30, 58, 138, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

export function disposeSceneResources(scene: THREE.Scene) {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.dispose();
      });
    }
  });
}
