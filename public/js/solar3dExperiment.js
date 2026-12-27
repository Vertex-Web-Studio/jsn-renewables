/**
 * EXPERIMENT: Isolated Reversible Night Solar 3D WebGL Showcase
 * Showcases all 10 requested techniques with live per-feature toggles:
 * 1. High-Poly Mesh       2. Texture Mapping    3. GPU Instancing
 * 4. Night HDRI           5. PBR Materials      6. Emissive Maps
 * 7. Volumetric Lights    8. Planar Reflections 9. Particle System
 * 10. Motion Blur (AfterimagePass)
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';

const stage = document.getElementById('s3dStage');
const host = document.getElementById('s3dCanvasHost');
if (stage && host) {
  let initialized = false;

  const showFallback = (title, msg) => {
    const fb = document.getElementById('s3dFallback');
    const t = document.getElementById('s3dFallbackTitle');
    const m = document.getElementById('s3dFallbackMsg');
    if (t) t.textContent = title;
    if (m) m.textContent = msg;
    fb?.classList.remove('hidden');
    const status = document.getElementById('s3dStatusLabel');
    if (status) status.textContent = 'WebGL Fallback Active';
  };

  const boot = () => {
    if (initialized) return;
    initialized = true;
    try {
      initNightSolarLab();
    } catch (err) {
      showFallback(
        'WebGL 3D showcase could not initialize',
        err?.message || 'Hardware acceleration or WebGL2 is disabled on this device.'
      );
    }
  };

  // Lazy-start when scrolled into view so initial page LCP stays fast
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          boot();
        }
      },
      { rootMargin: '250px 0px' }
    );
    io.observe(stage);
  } else {
    boot();
  }
}

function createSolarTextures(maxAniso) {
  // 1. Monocrystalline Solar Cell Diffuse + Roughness + Emissive Busbar Map
  const size = 512;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dctx = diffCanvas.getContext('2d');

  const grad = dctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#071b3f');
  grad.addColorStop(0.5, '#0b2d63');
  grad.addColorStop(1, '#082047');
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, size, size);

  const cols = 6;
  const rows = 10;
  const cw = size / cols;
  const ch = size / rows;
  dctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  dctx.lineWidth = 2;
  for (let i = 0; i <= cols; i++) {
    dctx.beginPath();
    dctx.moveTo(i * cw, 0);
    dctx.lineTo(i * cw, size);
    dctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    dctx.beginPath();
    dctx.moveTo(0, j * ch);
    dctx.lineTo(size, j * ch);
    dctx.stroke();
  }
  // Micro busbars inside cells
  dctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
  dctx.lineWidth = 1;
  for (let i = 0; i < cols; i++) {
    for (let b = 1; b <= 3; b++) {
      const x = i * cw + (b * cw) / 4;
      dctx.beginPath();
      dctx.moveTo(x, 0);
      dctx.lineTo(x, size);
      dctx.stroke();
    }
  }
  // Diagonal wafer chamfers
  dctx.fillStyle = '#030712';
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = i * cw;
      const y = j * ch;
      dctx.fillRect(x - 2, y - 2, 5, 5);
    }
  }

  const solarMap = new THREE.CanvasTexture(diffCanvas);
  solarMap.colorSpace = THREE.SRGBColorSpace;
  solarMap.anisotropy = Math.min(8, maxAniso);

  // Emissive Energy Conduit Map
  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const ectx = emCanvas.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);
  ectx.strokeStyle = '#38bdf8';
  ectx.lineWidth = 4;
  ectx.strokeRect(4, 4, size - 8, size - 8);
  ectx.strokeStyle = '#0ea5e9';
  ectx.lineWidth = 2.2;
  for (let i = 1; i < cols; i++) {
    ectx.beginPath();
    ectx.moveTo(i * cw, 0);
    ectx.lineTo(i * cw, size);
    ectx.stroke();
  }
  ectx.strokeStyle = '#f59e0b';
  ectx.lineWidth = 2;
  for (let j = 2; j < rows; j += 4) {
    ectx.beginPath();
    ectx.moveTo(0, j * ch);
    ectx.lineTo(size, j * ch);
    ectx.stroke();
  }
  const solarEmissive = new THREE.CanvasTexture(emCanvas);
  solarEmissive.colorSpace = THREE.SRGBColorSpace;

  // Wet Architectural Rooftop Grid Floor Map + Roughness Map
  const flCanvas = document.createElement('canvas');
  flCanvas.width = size;
  flCanvas.height = size;
  const fctx = flCanvas.getContext('2d');
  fctx.fillStyle = '#081224';
  fctx.fillRect(0, 0, size, size);
  fctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  fctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const p = (i * size) / 8;
    fctx.beginPath();
    fctx.moveTo(p, 0);
    fctx.lineTo(p, size);
    fctx.stroke();
    fctx.beginPath();
    fctx.moveTo(0, p);
    fctx.lineTo(size, p);
    fctx.stroke();
  }
  const floorMap = new THREE.CanvasTexture(flCanvas);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(8, 8);
  floorMap.anisotropy = Math.min(8, maxAniso);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#2a2a2a';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const v = 25 + Math.floor(Math.random() * 75);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 6);
  }
  const roughMap = new THREE.CanvasTexture(roughCanvas);
  roughMap.wrapS = roughMap.wrapT = THREE.RepeatWrapping;
  roughMap.repeat.set(6, 6);

  // Building Skyline Windows Emissive Map
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 256;
  winCanvas.height = 512;
  const wctx = winCanvas.getContext('2d');
  wctx.fillStyle = '#030712';
  wctx.fillRect(0, 0, 256, 512);
  for (let y = 12; y < 500; y += 16) {
    for (let x = 10; x < 246; x += 20) {
      if (Math.random() > 0.56) {
        wctx.fillStyle = Math.random() > 0.35 ? '#fbbf24' : '#38bdf8';
        wctx.fillRect(x, y, 10, 7);
      }
    }
  }
  const skylineEmissive = new THREE.CanvasTexture(winCanvas);
  skylineEmissive.colorSpace = THREE.SRGBColorSpace;

  return { solarMap, solarEmissive, floorMap, roughMap, skylineEmissive };
}

function buildNightHdri(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const w = 256;
  const h = 128;
  const supportsFloat =
    renderer.capabilities.isWebGL2 && Boolean(renderer.extensions.get('OES_texture_float_linear'));

  let envTexture;
  if (supportsFloat) {
    const data = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1); // 0 = bottom, 1 = top in DataTexture flipY=false
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const idx = (y * w + x) * 4;
        // Deep night zenith -> cool steel horizon -> faint amber urban glow
        const horizon = Math.exp(-Math.pow((v - 0.52) / 0.14, 2));
        const moonDist = Math.hypot((u - 0.72) * 2.0, (v - 0.78));
        const moonGlow = Math.exp(-Math.pow(moonDist / 0.08, 2)) * 5.2;
        const rimGlow = Math.exp(-Math.pow((u - 0.25) * 1.4, 2)) * Math.exp(-Math.pow((v - 0.50) / 0.11, 2)) * 1.9;

        data[idx] = 0.03 + horizon * 0.16 + moonGlow * 0.78 + rimGlow * 0.95;
        data[idx + 1] = 0.06 + horizon * 0.24 + moonGlow * 0.88 + rimGlow * 0.45;
        data[idx + 2] = 0.16 + horizon * 0.45 + moonGlow * 1.15 + rimGlow * 0.15;
        data[idx + 3] = 1.0;
      }
    }
    envTexture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    envTexture.magFilter = THREE.LinearFilter;
    envTexture.minFilter = THREE.LinearFilter;
    envTexture.needsUpdate = true;
  } else {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#04091a');
    g.addColorStop(0.55, '#0f2854');
    g.addColorStop(0.75, '#1e3a5f');
    g.addColorStop(1, '#050912');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const mg = ctx.createRadialGradient(w * 0.72, h * 0.22, 2, w * 0.72, h * 0.22, 34);
    mg.addColorStop(0, 'rgba(224,242,254,1)');
    mg.addColorStop(0.3, 'rgba(96,165,250,0.45)');
    mg.addColorStop(1, 'rgba(96,165,250,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, w, h);
    envTexture = new THREE.CanvasTexture(c);
    envTexture.colorSpace = THREE.SRGBColorSpace;
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
  }

  const rt = pmrem.fromEquirectangular(envTexture);
  envTexture.dispose();
  pmrem.dispose();
  return rt.texture;
}

function createVolumetricMaterial(colorHex, opacity = 0.22) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edge = pow(abs(dot(vNormalView, viewDir)), 1.6);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.86 + 0.14 * sin(vUv.y * 10.0 - uTime * 1.4);
        float alpha = edge * vertical * uOpacity * shimmer;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}

function initNightSolarLab() {
  const width = host.clientWidth || 960;
  const height = host.clientHeight || 520;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.info.autoReset = false;
  host.innerHTML = '';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040916');
  scene.fog = new THREE.FogExp2('#040916', 0.022);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 180);
  camera.position.set(17, 7.6, 18.5);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 1.3, 0);
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 7;
  controls.maxDistance = 42;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.58;

  // Feature State — all 10 requested techniques active by default
  const state = {
    highPoly: true,
    textures: true,
    instancing: true,
    nightHdri: true,
    pbr: true,
    emissive: true,
    volumetric: true,
    reflections: true,
    particles: true,
    motionBlur: true
  };

  // Post-processing composer (for real Motion Blur / AfterimagePass)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const afterimagePass = new AfterimagePass(0.72);
  composer.addPass(afterimagePass);

  // Night HDRI Environment
  const nightEnvMap = buildNightHdri(renderer);
  scene.environment = nightEnvMap;

  // Procedural Textures
  const textures = createSolarTextures(renderer.capabilities.getMaxAnisotropy());

  // Lights
  const hemi = new THREE.HemisphereLight('#60a5fa', '#0b1629', 0.55);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight('#bae6fd', 1.65);
  moonLight.position.set(16, 22, -14);
  scene.add(moonLight);
  const rimAmber = new THREE.PointLight('#fb923c', 16, 36, 1.5);
  rimAmber.position.set(-10, 5.5, 9);
  scene.add(rimAmber);
  const coreCyan = new THREE.PointLight('#38bdf8', 18, 28, 1.4);
  coreCyan.position.set(0, 3.6, 0);
  scene.add(coreCyan);

  // Glowing Moon Sphere
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 48, 32),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
  );
  moon.position.set(22, 20, -28);
  scene.add(moon);

  // 8. Planar Reflections (Real-time Reflector underneath wet dark glass deck)
  const reflector = new Reflector(new THREE.PlaneGeometry(54, 54), {
    clipBias: 0.004,
    textureWidth: Math.min(1024, Math.max(512, Math.floor(width))),
    textureHeight: Math.min(1024, Math.max(512, Math.floor(height))),
    color: 0x3f5e84
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = -0.02;
  scene.add(reflector);

  // Semi-transparent architectural wet-glass deck overlay
  const floorPbrMat = new THREE.MeshPhysicalMaterial({
    color: '#071428',
    map: textures.floorMap,
    roughnessMap: textures.roughMap,
    roughness: 0.22,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.58,
    envMapIntensity: 1.25
  });
  const floorBasicMat = new THREE.MeshLambertMaterial({
    color: '#09162b',
    map: textures.floorMap,
    transparent: true,
    opacity: 0.94
  });
  const floorDeck = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), floorPbrMat);
  floorDeck.rotation.x = -Math.PI / 2;
  floorDeck.position.y = 0.005;
  scene.add(floorDeck);

  // 1. High-Poly vs Low-Poly Hero Centerpiece (Solar Smart Inverter & Collector Ring)
  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  const hubPbrMat = new THREE.MeshPhysicalMaterial({
    color: '#cbd5e1',
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.6
  });
  const hubFlatMat = new THREE.MeshLambertMaterial({ color: '#94a3b8' });

  const coreEmissiveMat = new THREE.MeshStandardMaterial({
    color: '#0c4a6e',
    emissive: '#38bdf8',
    emissiveIntensity: 2.2,
    metalness: 0.3,
    roughness: 0.2
  });

  const domeHighGeo = new THREE.SphereGeometry(1.55, 64, 40, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeLowGeo = new THREE.SphereGeometry(1.55, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const ringHighGeo = new THREE.TorusKnotGeometry(2.05, 0.13, 180, 24, 2, 3);
  const ringLowGeo = new THREE.TorusKnotGeometry(2.05, 0.13, 24, 5, 2, 3);
  const baseHighGeo = new THREE.CylinderGeometry(2.55, 2.95, 0.65, 72, 4);
  const baseLowGeo = new THREE.CylinderGeometry(2.55, 2.95, 0.65, 8, 1);

  const hubBase = new THREE.Mesh(baseHighGeo, hubPbrMat);
  hubBase.position.y = 0.32;
  const hubDome = new THREE.Mesh(domeHighGeo, hubPbrMat);
  hubDome.position.y = 0.65;
  const hubCoreRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 24, 72), coreEmissiveMat);
  hubCoreRing.rotation.x = Math.PI / 2;
  hubCoreRing.position.y = 0.68;
  const hubSculpture = new THREE.Mesh(ringHighGeo, coreEmissiveMat);
  hubSculpture.position.y = 3.15;
  hubSculpture.scale.setScalar(0.58);

  heroGroup.add(hubBase, hubDome, hubCoreRing, hubSculpture);

  // Materials for Solar Array
  const panelPbrMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: textures.solarMap,
    emissive: '#38bdf8',
    emissiveMap: textures.solarEmissive,
    emissiveIntensity: 0.78,
    metalness: 0.42,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.65
  });
  const panelFlatMat = new THREE.MeshLambertMaterial({
    color: '#1e3a8a',
    map: textures.solarMap
  });
  const framePbrMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.9,
    roughness: 0.28,
    envMapIntensity: 1.4
  });
  const frameFlatMat = new THREE.MeshLambertMaterial({ color: '#64748b' });

  // 3. GPU Instancing (48 Solar Panels + 96 Stanchions) vs Non-Instanced Comparison
  const panelTransforms = [];
  const postTransforms = [];
  const dummy = new THREE.Object3D();

  const cols = 8;
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * 3.15;
      const z = (r - (rows - 1) / 2) * 3.65;
      // Leave plaza open for central smart inverter hub
      if (Math.hypot(x, z) < 4.5) continue;

      dummy.position.set(x, 1.32, z);
      dummy.rotation.set(-0.34, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      panelTransforms.push(dummy.matrix.clone());

      for (const ox of [-0.95, 0.95]) {
        dummy.position.set(x + ox, 0.62, z + 0.15);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postTransforms.push(dummy.matrix.clone());
      }
    }
  }

  const panelGeoHigh = new THREE.BoxGeometry(2.65, 0.08, 1.78, 8, 1, 6);
  const panelGeoLow = new THREE.BoxGeometry(2.65, 0.08, 1.78, 1, 1, 1);
  const postGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.24, 16);

  // Instanced group (only 2 draw calls!)
  const instancedGroup = new THREE.Group();
  const panelInst = new THREE.InstancedMesh(panelGeoHigh, panelPbrMat, panelTransforms.length);
  const postInst = new THREE.InstancedMesh(postGeo, framePbrMat, postTransforms.length);
  panelTransforms.forEach((m, i) => panelInst.setMatrixAt(i, m));
  postTransforms.forEach((m, i) => postInst.setMatrixAt(i, m));
  panelInst.instanceMatrix.needsUpdate = true;
  postInst.instanceMatrix.needsUpdate = true;
  instancedGroup.add(panelInst, postInst);
  scene.add(instancedGroup);

  // Individual meshes group (hidden when GPU Instancing is ON — demonstrates real draw-call spike when OFF!)
  const individualGroup = new THREE.Group();
  individualGroup.visible = false;
  panelTransforms.forEach((m) => {
    const mesh = new THREE.Mesh(panelGeoHigh, panelPbrMat);
    mesh.applyMatrix4(m);
    individualGroup.add(mesh);
  });
  postTransforms.forEach((m) => {
    const mesh = new THREE.Mesh(postGeo, framePbrMat);
    mesh.applyMatrix4(m);
    individualGroup.add(mesh);
  });
  scene.add(individualGroup);

  // Distant Night Skyline with Emissive Windows
  const skylineGroup = new THREE.Group();
  const bldgMat = new THREE.MeshStandardMaterial({
    color: '#071124',
    emissive: '#ffffff',
    emissiveMap: textures.skylineEmissive,
    emissiveIntensity: 0.72,
    roughness: 0.6,
    metalness: 0.3
  });
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 34 + (i % 3) * 4;
    const bh = 5 + ((i * 7) % 13);
    const bw = 2.8 + (i % 4) * 0.85;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.8), bldgMat);
    mesh.position.set(Math.cos(angle) * dist, bh / 2 - 0.1, Math.sin(angle) * dist);
    mesh.lookAt(0, bh / 2 - 0.1, 0);
    skylineGroup.add(mesh);
  }
  scene.add(skylineGroup);

  // 7. Volumetric Light Shafts (Custom GLSL Fresnel Cones)
  const volumetricGroup = new THREE.Group();
  const moonBeamMat = createVolumetricMaterial('#38bdf8', 0.24);
  const warmBeamMat = createVolumetricMaterial('#fb923c', 0.2);

  const mainCone = new THREE.Mesh(new THREE.ConeGeometry(8.5, 22, 48, 1, true), moonBeamMat);
  mainCone.position.set(0, 10.6, 0);
  volumetricGroup.add(mainCone);

  const towerPositions = [
    [-12, 9.5, -10],
    [12, 9.5, -10]
  ];
  towerPositions.forEach(([x, y, z]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(5.2, 18, 32, 1, true), warmBeamMat);
    cone.position.set(x * 0.5, y * 0.52, z * 0.5);
    cone.rotation.z = x > 0 ? 0.35 : -0.35;
    cone.rotation.x = 0.25;
    volumetricGroup.add(cone);
  });
  scene.add(volumetricGroup);

  // 9. Particle System (GPU Photon Energy Particles + Starfield)
  const photonCount = 1400;
  const photonPositions = new Float32Array(photonCount * 3);
  const photonColors = new Float32Array(photonCount * 3);
  const photonSpeeds = new Float32Array(photonCount);
  const cyanCol = new THREE.Color('#38bdf8');
  const goldCol = new THREE.Color('#fbbf24');
  for (let i = 0; i < photonCount; i++) {
    const r = 1.5 + Math.random() * 19;
    const a = Math.random() * Math.PI * 2;
    photonPositions[i * 3] = Math.cos(a) * r;
    photonPositions[i * 3 + 1] = 0.4 + Math.random() * 11;
    photonPositions[i * 3 + 2] = Math.sin(a) * r;
    photonSpeeds[i] = 0.25 + Math.random() * 0.75;
    const c = Math.random() > 0.42 ? cyanCol : goldCol;
    photonColors[i * 3] = c.r;
    photonColors[i * 3 + 1] = c.g;
    photonColors[i * 3 + 2] = c.b;
  }
  const photonGeo = new THREE.BufferGeometry();
  photonGeo.setAttribute('position', new THREE.BufferAttribute(photonPositions, 3));
  photonGeo.setAttribute('color', new THREE.BufferAttribute(photonColors, 3));
  const photons = new THREE.Points(
    photonGeo,
    new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(photons);

  const starCount = 600;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const rad = 64 + Math.random() * 20;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
    starPos[i * 3 + 1] = Math.cos(phi) * rad + 4;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#e0f2fe', size: 0.24, transparent: true, opacity: 0.8 })
  );
  scene.add(stars);

  // Apply Feature Toggles Live
  const applyState = () => {
    // 1. High-poly mesh
    hubBase.geometry = state.highPoly ? baseHighGeo : baseLowGeo;
    hubDome.geometry = state.highPoly ? domeHighGeo : domeLowGeo;
    hubSculpture.geometry = state.highPoly ? ringHighGeo : ringLowGeo;
    panelInst.geometry = state.highPoly ? panelGeoHigh : panelGeoLow;
    individualGroup.children.forEach((child, idx) => {
      if (idx < panelTransforms.length) child.geometry = state.highPoly ? panelGeoHigh : panelGeoLow;
    });

    // 2. Texture mapping
    panelPbrMat.map = state.textures ? textures.solarMap : null;
    panelFlatMat.map = state.textures ? textures.solarMap : null;
    floorPbrMat.map = state.textures ? textures.floorMap : null;
    floorPbrMat.roughnessMap = state.textures ? textures.roughMap : null;
    floorBasicMat.map = state.textures ? textures.floorMap : null;
    panelPbrMat.needsUpdate = true;
    panelFlatMat.needsUpdate = true;
    floorPbrMat.needsUpdate = true;
    floorBasicMat.needsUpdate = true;

    // 3. GPU Instancing
    instancedGroup.visible = state.instancing;
    individualGroup.visible = !state.instancing;

    // 4. Night HDRI
    scene.environment = state.nightHdri ? nightEnvMap : null;

    // 5. PBR Materials
    hubBase.material = state.pbr ? hubPbrMat : hubFlatMat;
    hubDome.material = state.pbr ? hubPbrMat : hubFlatMat;
    floorDeck.material = state.pbr ? floorPbrMat : floorBasicMat;
    panelInst.material = state.pbr ? panelPbrMat : panelFlatMat;
    postInst.material = state.pbr ? framePbrMat : frameFlatMat;
    individualGroup.children.forEach((child, idx) => {
      child.material = idx < panelTransforms.length
        ? (state.pbr ? panelPbrMat : panelFlatMat)
        : (state.pbr ? framePbrMat : frameFlatMat);
    });

    // 6. Emissive Maps
    panelPbrMat.emissiveIntensity = state.emissive ? 0.78 : 0.0;
    coreEmissiveMat.emissiveIntensity = state.emissive ? 2.2 : 0.0;
    bldgMat.emissiveIntensity = state.emissive ? 0.72 : 0.0;

    // 7. Volumetric Lights
    volumetricGroup.visible = state.volumetric;

    // 8. Planar Reflections
    reflector.visible = state.reflections;
    floorPbrMat.opacity = state.reflections ? 0.56 : 0.96;

    // 9. Particle System
    photons.visible = state.particles;
    stars.visible = state.particles;

    // 10. Motion Blur
    afterimagePass.enabled = state.motionBlur;

    // Update UI chips
    const activeCount = Object.values(state).filter(Boolean).length;
    const status = document.getElementById('s3dStatusLabel');
    if (status) status.textContent = `${activeCount}/10 Effects Active`;
    const toggleAllBtn = document.getElementById('s3dToggleAllBtn');
    if (toggleAllBtn) toggleAllBtn.textContent = activeCount === 10 ? 'All 10 On' : `Turn All On (${activeCount}/10)`;
    document.querySelectorAll('[data-s3d-feature]').forEach((btn) => {
      const k = btn.dataset.s3dFeature;
      btn.classList.toggle('is-on', Boolean(state[k]));
    });
  };

  // Wire Controls
  document.querySelectorAll('[data-s3d-feature]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.s3dFeature;
      if (key in state) {
        state[key] = !state[key];
        applyState();
      }
    });
  });

  document.getElementById('s3dToggleAllBtn')?.addEventListener('click', () => {
    const allOn = Object.values(state).every(Boolean);
    Object.keys(state).forEach((k) => {
      state[k] = !allOn;
    });
    applyState();
  });

  const blurSlider = document.getElementById('s3dBlurSlider');
  blurSlider?.addEventListener('input', () => {
    const v = parseFloat(blurSlider.value);
    afterimagePass.uniforms['damp'].value = Number.isFinite(v) ? v : 0.72;
    state.motionBlur = v > 0.01;
    applyState();
  });

  const orbitBtn = document.getElementById('s3dOrbitToggle');
  orbitBtn?.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    orbitBtn.classList.toggle('is-active', controls.autoRotate);
  });

  const camPresets = {
    hero: { pos: [17, 7.6, 18.5], target: [0, 1.3, 0] },
    reflect: { pos: [11.5, 2.25, 13.5], target: [0, 1.8, -2] },
    aerial: { pos: [0.5, 22, 16], target: [0, 0, 0] }
  };
  let targetCamPos = null;
  let targetLookAt = null;
  document.querySelectorAll('[data-s3d-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = camPresets[btn.dataset.s3dCam];
      if (!p) return;
      targetCamPos = new THREE.Vector3(...p.pos);
      targetLookAt = new THREE.Vector3(...p.target);
      document.querySelectorAll('[data-s3d-cam]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
    });
  });

  controls.addEventListener('start', () => {
    targetCamPos = null;
    targetLookAt = null;
  });

  // Resize observer
  const handleResize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  };
  window.addEventListener('resize', handleResize, { passive: true });

  // Animation loop
  const clock = new THREE.Clock();
  const statFps = document.getElementById('s3dStatFps');
  const statDraws = document.getElementById('s3dStatDraws');
  const statTris = document.getElementById('s3dStatTris');
  let frames = 0;
  let lastStatAt = performance.now();

  applyState();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Smooth camera preset transition
    if (targetCamPos && targetLookAt) {
      camera.position.lerp(targetCamPos, 0.07);
      controls.target.lerp(targetLookAt, 0.07);
      if (camera.position.distanceTo(targetCamPos) < 0.08) {
        targetCamPos = null;
        targetLookAt = null;
      }
    }

    // Animate hub sculpture & emissive pulse
    hubSculpture.rotation.y += dt * 0.65;
    hubSculpture.rotation.x = Math.sin(elapsed * 0.6) * 0.25;
    hubSculpture.position.y = 3.1 + Math.sin(elapsed * 1.4) * 0.16;

    if (state.emissive) {
      const pulse = 0.68 + Math.sin(elapsed * 2.2) * 0.22;
      panelPbrMat.emissiveIntensity = pulse;
      coreEmissiveMat.emissiveIntensity = 1.9 + Math.sin(elapsed * 2.8) * 0.5;
    }

    // Animate volumetric shafts
    moonBeamMat.uniforms.uTime.value = elapsed;
    warmBeamMat.uniforms.uTime.value = elapsed;
    volumetricGroup.rotation.y = Math.sin(elapsed * 0.25) * 0.14;

    // Animate rising solar photon particles
    if (state.particles) {
      const posAttr = photonGeo.getAttribute('position');
      for (let i = 0; i < photonCount; i++) {
        let y = posAttr.getY(i) + photonSpeeds[i] * dt * 1.15;
        if (y > 12.2) y = 0.35;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      stars.rotation.y += dt * 0.01;
    }

    controls.update();

    renderer.info.reset();
    if (state.motionBlur) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    // Update live telemetry HUD every 500ms
    frames++;
    const now = performance.now();
    if (now - lastStatAt >= 500) {
      const fps = Math.round((frames * 1000) / (now - lastStatAt));
      if (statFps) statFps.textContent = `${fps} FPS`;
      if (statDraws) statDraws.textContent = `${renderer.info.render.calls} draws`;
      if (statTris) statTris.textContent = `${renderer.info.render.triangles.toLocaleString('en-IN')} tris`;
      frames = 0;
      lastStatAt = now;
    }
  }
  animate();
}
