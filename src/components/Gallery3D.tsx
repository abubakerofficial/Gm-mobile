import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { CurrencyCode, ProductItem } from '../types';
import { formatMoney } from '../utils/storeLogic';
import { resolveProductImage } from '../data/panelCatalog';

export interface GalleryRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface GalleryHoverPill {
  visible: boolean;
  x: number;
  y: number;
  productId: string | null;
}

export interface Gallery3DHandle {
  step: (dir: 1 | -1) => void;
  focusProduct: (productId: string) => void;
  stepBack: () => void;
  getFocusedRect: () => GalleryRect | null;
  getFocusedProduct: () => ProductItem | null;
}

interface Gallery3DProps {
  exhibits: ProductItem[];
  currency: CurrencyCode;
  active: boolean; // true when the 3D gallery view is visible (not obscured by list/page/admin)
  onReady: () => void;
  onFocusChange: (focused: ProductItem | null) => void;
  onOpenProduct: (product: ProductItem, sourceRect: GalleryRect | null) => void;
  onHoverPillChange: (pill: GalleryHoverPill) => void;
}

interface Pose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

interface PrintEntry {
  mesh: THREE.Mesh;
  angle: number;
  side: 'outer' | 'inner';
  product: ProductItem;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
}

const R = 18;
const RIN = 12.2;
const H = 6.2;
const PW = 1.36;
const PH = (1.36 * 763) / 567;
const PY = 1.95;
const STEP = (Math.PI * 2) / 36;
const SMALL_MEDIA_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

// Reusable module-scope math helpers (zero GC inside animation loop)
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _lookTarget = new THREE.Vector3();
const _cornerVec = new THREE.Vector3();

function isSmallScreen(): boolean {
  return window.matchMedia(SMALL_MEDIA_QUERY).matches;
}

function isPortraitSmall(): boolean {
  return isSmallScreen() && window.innerHeight > window.innerWidth;
}

function getWalkOffset(): number {
  return isPortraitSmall() ? 0.14 + 0.9 * STEP : 0.14;
}

function getWalkPoseValues() {
  return isPortraitSmall()
    ? { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
    : { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
}

function getFocusPoseValues(side: 'outer' | 'inner') {
  const portrait = isPortraitSmall();
  if (side === 'outer') {
    return portrait
      ? { r: R - 5.2, yaw: Math.PI / 2, y: PY - 1.05, pitch: 0 }
      : { r: R - 4.26, yaw: Math.PI / 2, y: PY - 0.52, pitch: 0 };
  }
  return portrait
    ? { r: RIN + 5.2, yaw: -Math.PI / 2, y: PY - 1.05, pitch: 0 }
    : { r: RIN + 4.26, yaw: -Math.PI / 2, y: PY - 0.52, pitch: 0 };
}

function shortestAngleTarget(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff;
}

function makeVerticalWallTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [pos, col] of stops) {
    grad.addColorStop(pos, col);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const inner = (512 * RIN) / R;
  const grad = ctx.createRadialGradient(512, 512, inner, 512, 512, 512);
  grad.addColorStop(0, '#0E172B');
  grad.addColorStop(0.55, '#15213D');
  grad.addColorStop(1, '#0F192F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.translate(128, 186);
  ctx.scale(1, 1.3);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 206, 130, 1)');
  grad.addColorStop(0.32, 'rgba(255, 206, 130, 0.62)');
  grad.addColorStop(0.66, 'rgba(255, 206, 130, 0.20)');
  grad.addColorStop(1, 'rgba(255, 206, 130, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-140, -180, 280, 420);
  ctx.restore();

  // Vertical mask so light pours downward from top only
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 0, 0, 512);
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.4, 'rgba(255,255,255,1)');
  mask.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  mask.addColorStop(0.9, 'rgba(255,255,255,0)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 32, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(0.25, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function makeCurvedGlowGeometry(rr: number, sign: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(1.75 * PW, 1.6 * PH, 32, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = sign * (rr - Math.sqrt(Math.max(0.01, rr * rr - x * x)));
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function drawMuseumLabel(
  canvas: HTMLCanvasElement,
  product: ProductItem,
  currency: CurrencyCode
) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#F6EEDC';
  ctx.textBaseline = 'alphabetic';

  // Line 1: Brand / Category Header
  ctx.font = '500 54px "Newsreader", Georgia, serif';
  ctx.fillText(product.brand.slice(0, 22), 30, 78);

  // Line 2: Italic Title
  ctx.font = 'italic 400 44px "Newsreader", Georgia, serif';
  let title = product.title;
  if (title.length > 24) {
    const cut = title.slice(0, 23);
    const space = cut.lastIndexOf(' ');
    title = `${(space > 12 ? cut.slice(0, space) : cut).trim()}…`;
  }
  ctx.fillText(title, 30, 146);

  // Line 3: Mono Price · Grade
  ctx.fillStyle = 'rgba(246, 238, 220, 0.72)';
  ctx.font = '400 28px "DM Mono", ui-monospace, monospace';
  const priceText = product.price > 0 ? formatMoney(product.price, currency) : 'ASK RATE';
  const meta = `${priceText} · ${(product.panelType || product.category).toUpperCase()}`.slice(
    0,
    30
  );
  ctx.fillText(meta, 30, 212);
}

function projectMeshRect(
  mesh: THREE.Mesh,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): GalleryRect | null {
  mesh.updateWorldMatrix(true, false);
  const hw = PW / 2;
  const hh = PH / 2;
  const localCorners: [number, number, number][] = [
    [-hw, -hh, 0],
    [hw, -hh, 0],
    [hw, hh, 0],
    [-hw, hh, 0],
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [lx, ly, lz] of localCorners) {
    _cornerVec.set(lx, ly, lz).applyMatrix4(mesh.matrixWorld).project(camera);
    if (_cornerVec.z > 1 || _cornerVec.z < -1) return null;
    const sx = (_cornerVec.x * 0.5 + 0.5) * width;
    const sy = (-_cornerVec.y * 0.5 + 0.5) * height;
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }

  return {
    left: minX,
    top: minY,
    width: Math.max(20, maxX - minX),
    height: Math.max(20, maxY - minY),
  };
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const info = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
  } catch {
    return true;
  }
}

export const Gallery3D = forwardRef<Gallery3DHandle, Gallery3DProps>(function Gallery3D(
  {
    exhibits,
    currency,
    active,
    onReady,
    onFocusChange,
    onOpenProduct,
    onHoverPillChange,
  },
  ref
) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store latest props in refs so React updates never tear down the WebGL context
  const exhibitsRef = useRef(exhibits);
  const currencyRef = useRef(currency);
  const activeRef = useRef(active);
  const onReadyRef = useRef(onReady);
  const onFocusChangeRef = useRef(onFocusChange);
  const onOpenProductRef = useRef(onOpenProduct);
  const onHoverPillChangeRef = useRef(onHoverPillChange);

  exhibitsRef.current = exhibits;
  currencyRef.current = currency;
  activeRef.current = active;
  onReadyRef.current = onReady;
  onFocusChangeRef.current = onFocusChange;
  onOpenProductRef.current = onOpenProduct;
  onHoverPillChangeRef.current = onHoverPillChange;

  // Imperative actions wired once the scene mounts
  const apiRef = useRef<Gallery3DHandle | null>(null);
  const entriesRef = useRef<PrintEntry[]>([]);

  useImperativeHandle(ref, () => ({
    step: (dir) => apiRef.current?.step(dir),
    focusProduct: (id) => apiRef.current?.focusProduct(id),
    stepBack: () => apiRef.current?.stepBack(),
    getFocusedRect: () => apiRef.current?.getFocusedRect() ?? null,
    getFocusedProduct: () => apiRef.current?.getFocusedProduct() ?? null,
  }));

  // Refresh 3D label textures cleanly if currency or exhibits change
  useEffect(() => {
    const items = exhibitsRef.current;
    for (const entry of entriesRef.current) {
      const updated = items.find((item) => item.id === entry.product.id) || entry.product;
      entry.product = updated;
      drawMuseumLabel(entry.labelCanvas, updated, currency);
      entry.labelTexture.needsUpdate = true;
    }
  }, [exhibits, currency]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      onReadyRef.current();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#17233F');
    scene.fog = new THREE.Fog('#17233F', 10, 46);

    // Reference lights (subtle ambient parity with Wyrmhall spec)
    scene.add(new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55));
    scene.add(new THREE.AmbientLight(0xfff6e6, 0.55));

    const getFov = (w: number, h: number) => (w >= h ? 56 : 70);
    const camera = new THREE.PerspectiveCamera(
      getFov(window.innerWidth, window.innerHeight),
      window.innerWidth / window.innerHeight,
      0.05,
      100
    );

    // Build curved midnight-navy room geometry
    const outerWallTex = makeVerticalWallTexture([
      [0, '#101A30'],
      [0.2, '#192644'],
      [0.6, '#192644'],
      [0.86, '#16223D'],
      [1, '#0E172B'],
    ]);
    const innerPillarTex = makeVerticalWallTexture([
      [0, '#121C33'],
      [0.3, '#1C2A4B'],
      [0.8, '#192644'],
      [1, '#101A2F'],
    ]);
    const floorTex = makeFloorTexture();
    const glowTex = makeGlowTexture();
    const shadowTex = makeShadowTexture();

    const outerWallGeo = new THREE.CylinderGeometry(R, R, H, 160, 1, true);
    const outerWallMat = new THREE.MeshBasicMaterial({
      map: outerWallTex,
      side: THREE.BackSide,
    });
    const outerWall = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    const innerPillarGeo = new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true);
    const innerPillarMat = new THREE.MeshBasicMaterial({
      map: innerPillarTex,
      side: THREE.FrontSide,
    });
    const innerPillar = new THREE.Mesh(innerPillarGeo, innerPillarMat);
    innerPillar.position.y = H / 2;
    scene.add(innerPillar);

    const floorGeo = new THREE.CircleGeometry(R, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceilGeo = new THREE.CircleGeometry(R, 160);
    const ceilMat = new THREE.MeshBasicMaterial({
      color: '#131D35',
      side: THREE.BackSide,
    });
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    scene.add(ceiling);

    // Shared geometries & materials for the 60 framed exhibits (36 outer + 24 inner)
    const outerGlowGeo = makeCurvedGlowGeometry(R - 0.02, 1);
    const innerGlowGeo = makeCurvedGlowGeometry(RIN + 0.02, -1);
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const shadowGeo = new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const frameMat = new THREE.MeshBasicMaterial({ color: '#C9A24A' });

    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

    // Texture loader for the 9 unique studio photos
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const baseExhibits = exhibitsRef.current;
    const printTextures = new Map<string, THREE.Texture>();
    const disposables: Array<{ dispose: () => void }> = [
      outerWallGeo,
      outerWallMat,
      outerWallTex,
      innerPillarGeo,
      innerPillarMat,
      innerPillarTex,
      floorGeo,
      floorMat,
      floorTex,
      ceilGeo,
      ceilMat,
      outerGlowGeo,
      innerGlowGeo,
      glowTex,
      glowMat,
      shadowGeo,
      shadowMat,
      shadowTex,
      frameGeo,
      frameMat,
      printGeo,
      labelGeo,
    ];

    const loadQueue = new Set<string>();
    baseExhibits.forEach((item) => {
      const resolved = resolveProductImage(item.imageUrl);
      if (resolved) loadQueue.add(resolved);
    });

    let loadedCount = 0;
    const totalToLoad = Math.max(1, loadQueue.size);
    let readyFired = false;

    const triggerReady = () => {
      if (readyFired) return;
      readyFired = true;
      void document.fonts.ready.then(() => {
        // Re-draw labels after webfonts load for razor-sharp serif + mono typography
        for (const entry of entriesRef.current) {
          drawMuseumLabel(entry.labelCanvas, entry.product, currencyRef.current);
          entry.labelTexture.needsUpdate = true;
        }
        onReadyRef.current();
        startIntro();
        requestRender();
      });
    };

    const failSafeTimer = window.setTimeout(triggerReady, 1000);

    // Fallback placeholder dark-gold canvas texture while images stream in
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 64;
    fallbackCanvas.height = 84;
    const fctx = fallbackCanvas.getContext('2d')!;
    fctx.fillStyle = '#14213D';
    fctx.fillRect(0, 0, 64, 84);
    const placeholderTex = new THREE.CanvasTexture(fallbackCanvas);
    placeholderTex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(placeholderTex);

    // Create one texture per unique image URL (shared by repeated frames for low VRAM!)
    const urlMaterials = new Map<string, THREE.MeshBasicMaterial>();
    loadQueue.forEach((url) => {
      const mat = new THREE.MeshBasicMaterial({ map: placeholderTex });
      urlMaterials.set(url, mat);
      disposables.push(mat);

      textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.needsUpdate = true;
          printTextures.set(url, tex);
          disposables.push(tex);
          mat.map = tex;
          mat.needsUpdate = true;
          loadedCount += 1;
          requestRender();
          if (loadedCount >= totalToLoad) {
            window.clearTimeout(failSafeTimer);
            triggerReady();
          }
        },
        undefined,
        () => {
          loadedCount += 1;
          if (loadedCount >= totalToLoad) {
            window.clearTimeout(failSafeTimer);
            triggerReady();
          }
        }
      );
    });

    const entries: PrintEntry[] = [];
    const printMeshes: THREE.Mesh[] = [];

    // Pre-create one label texture per exhibit (9 labels shared across 60 mounts = super fast on phones!)
    const exhibitLabels = baseExhibits.map((product) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 260;
      drawMuseumLabel(canvas, product, currencyRef.current);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, maxAniso);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      disposables.push(tex, mat);
      return { product, canvas, tex, mat };
    });

    function addFrameMount(angle: number, side: 'outer' | 'inner', exhibitIdx: number) {
      const item = exhibitLabels[exhibitIdx % exhibitLabels.length];
      if (!item) return;

      const group = new THREE.Group();
      const radius = side === 'outer' ? R - 0.02 : RIN + 0.02;
      const gx = radius * Math.cos(angle);
      const gz = radius * Math.sin(angle);
      group.position.set(gx, 0, gz);

      if (side === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(gx * 2, 0, gz * 2);
      }

      // 1. Curved top-down picture-light glow
      const glow = new THREE.Mesh(
        side === 'outer' ? outerGlowGeo : innerGlowGeo,
        glowMat
      );
      glow.position.set(0, PY + 0.276 * PH, 0.005);
      group.add(glow);

      // 2. Soft frame contact shadow
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PY - 0.06, 0.01);
      group.add(shadow);

      // 3. Burnished gold frame box
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      group.add(frame);

      // 4. Product photograph plane
      const imgUrl = resolveProductImage(item.product.imageUrl);
      const pMat = urlMaterials.get(imgUrl) || new THREE.MeshBasicMaterial({ map: placeholderTex });
      const printMesh = new THREE.Mesh(printGeo, pMat);
      printMesh.position.set(0, PY, 0.077);
      printMesh.userData = { entryIndex: entries.length };
      group.add(printMesh);

      // 5. Museum label aligned to print left edge
      const label = new THREE.Mesh(labelGeo, item.mat);
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      group.add(label);

      scene.add(group);
      printMeshes.push(printMesh);
      entries.push({
        mesh: printMesh,
        angle,
        side,
        product: item.product,
        labelCanvas: item.canvas,
        labelTexture: item.tex,
      });
    }

    // Outer (right) wall: 36 prints
    for (let s = 0; s < 36; s += 1) {
      addFrameMount(s * STEP, 'outer', s % Math.max(1, exhibitLabels.length));
    }
    // Inner (left) wall: 24 prints
    for (let k = 0; k < 24; k += 1) {
      addFrameMount(
        (k + 0.5) * ((Math.PI * 2) / 24),
        'inner',
        (k + 4) % Math.max(1, exhibitLabels.length)
      );
    }

    entriesRef.current = entries;

    // Camera pose & animation state
    let walkOffset = getWalkOffset();
    const walkBase = getWalkPoseValues();
    let targetTh = walkOffset;
    const pose: Pose = {
      th: reducedMotion ? walkOffset : walkOffset + 0.16,
      r: reducedMotion ? walkBase.r : walkBase.r - 0.35,
      yaw: walkBase.yaw,
      y: walkBase.y,
      pitch: walkBase.pitch,
    };

    let introActive = false;
    let introStart = 0;
    const introFrom = { th: pose.th, r: pose.r };

    let focusedEntry: PrintEntry | null = null;
    let lastFocusedProductId: string | null = null;

    let glideActive = false;
    let glideStart = 0;
    let glideDuration = 950;
    let glideFrom: Pose = { ...pose };
    let glideTo: Pose = { ...pose };

    function applyCameraPose() {
      const cosTh = Math.cos(pose.th);
      const sinTh = Math.sin(pose.th);
      const px = pose.r * cosTh;
      const pz = pose.r * sinTh;
      camera.position.set(px, pose.y, pz);

      const tx = sinTh;
      const tz = -cosTh;
      const nx = cosTh;
      const nz = sinTh;

      const dx = Math.cos(pose.yaw) * tx + Math.sin(pose.yaw) * nx;
      const dz = Math.cos(pose.yaw) * tz + Math.sin(pose.yaw) * nz;

      _lookTarget.set(px + dx, pose.y + pose.pitch, pz + dz);
      camera.lookAt(_lookTarget);
    }

    function updateSmallScreenPill() {
      if (!focusedEntry || !activeRef.current) {
        onHoverPillChangeRef.current({ visible: false, x: 0, y: 0, productId: null });
        return;
      }
      if (isSmallScreen()) {
        const rect = projectMeshRect(
          focusedEntry.mesh,
          camera,
          window.innerWidth,
          window.innerHeight
        );
        if (rect) {
          onHoverPillChangeRef.current({
            visible: true,
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height * 0.55,
            productId: focusedEntry.product.id,
          });
        }
      }
    }

    function startIntro() {
      if (reducedMotion) {
        const w = getWalkPoseValues();
        pose.th = walkOffset;
        pose.r = w.r;
        pose.yaw = w.yaw;
        pose.y = w.y;
        pose.pitch = w.pitch;
        targetTh = walkOffset;
        applyCameraPose();
        requestRender();
        return;
      }
      introFrom.th = walkOffset + 0.16;
      introFrom.r = getWalkPoseValues().r - 0.35;
      introStart = performance.now();
      introActive = true;
      requestRender();
    }

    function startGlideTo(to: Pose) {
      if (reducedMotion) {
        pose.th = to.th;
        pose.r = to.r;
        pose.yaw = to.yaw;
        pose.y = to.y;
        pose.pitch = to.pitch;
        targetTh = to.th;
        glideActive = false;
        applyCameraPose();
        updateSmallScreenPill();
        requestRender();
        return;
      }
      glideFrom = { ...pose };
      glideTo = { ...to };
      glideStart = performance.now();
      glideDuration = 950;
      glideActive = true;
      requestRender();
    }

    function focusEntry(entry: PrintEntry) {
      introActive = false;
      focusedEntry = entry;
      lastFocusedProductId = entry.product.id;
      const goal = getFocusPoseValues(entry.side);
      const nextTh = shortestAngleTarget(entry.angle, pose.th);
      targetTh = nextTh;
      startGlideTo({
        th: nextTh,
        r: goal.r,
        yaw: goal.yaw,
        y: goal.y,
        pitch: goal.pitch,
      });
      onFocusChangeRef.current(entry.product);
      if (!isSmallScreen()) {
        onHoverPillChangeRef.current({ visible: false, x: 0, y: 0, productId: null });
      }
    }

    function stepBackToWalk() {
      if (!focusedEntry) return;
      focusedEntry = null;
      const goal = getWalkPoseValues();
      const nextTh = pose.th + walkOffset;
      targetTh = nextTh;
      onFocusChangeRef.current(null);
      onHoverPillChangeRef.current({ visible: false, x: 0, y: 0, productId: null });
      startGlideTo({
        th: nextTh,
        r: goal.r,
        yaw: goal.yaw,
        y: goal.y,
        pitch: goal.pitch,
      });
    }

    function stepSlot(dir: 1 | -1) {
      if (focusedEntry) {
        stepBackToWalk();
        return;
      }
      introActive = false;
      glideActive = false;
      targetTh = (Math.round((targetTh - walkOffset) / STEP) - dir) * STEP + walkOffset;
      requestRender();
    }

    // Software-WebGL-safe coalesced render loop (renders on demand when idle!)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function stepFrame() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let stillAnimating = false;

      if (introActive) {
        const t = Math.min(1, (now - introStart) / 1400);
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        const w = getWalkPoseValues();
        pose.th = introFrom.th + (walkOffset - introFrom.th) * eased;
        pose.r = introFrom.r + (w.r - introFrom.r) * eased;
        pose.yaw = w.yaw;
        pose.y = w.y;
        pose.pitch = w.pitch;
        if (t >= 1) {
          introActive = false;
          targetTh = walkOffset;
        } else {
          stillAnimating = true;
        }
      } else if (glideActive) {
        const t = Math.min(1, (now - glideStart) / glideDuration);
        const easeQuart = 1 - Math.pow(1 - t, 4);
        const easeCubic = 1 - Math.pow(1 - t, 3);
        const easeQuad = 1 - Math.pow(1 - t, 2);
        pose.th = glideFrom.th + (glideTo.th - glideFrom.th) * easeQuart;
        pose.yaw = glideFrom.yaw + (glideTo.yaw - glideFrom.yaw) * easeQuad;
        pose.r = glideFrom.r + (glideTo.r - glideFrom.r) * easeCubic;
        pose.y = glideFrom.y + (glideTo.y - glideFrom.y) * easeCubic;
        pose.pitch = glideFrom.pitch + (glideTo.pitch - glideFrom.pitch) * easeCubic;
        if (t >= 1) {
          glideActive = false;
          targetTh = pose.th;
          updateSmallScreenPill();
        } else {
          stillAnimating = true;
        }
      } else {
        const diff = targetTh - pose.th;
        if (Math.abs(diff) > 0.00015) {
          if (reducedMotion) {
            pose.th = targetTh;
          } else {
            pose.th += diff * (1 - Math.exp(-dt / 0.36));
            stillAnimating = true;
          }
        } else {
          pose.th = targetTh;
        }
      }

      applyCameraPose();
      renderer.render(scene, camera);
      if (focusedEntry && stillAnimating) {
        updateSmallScreenPill();
      }

      const finish = () => {
        renderBusy = false;
        if (!disposed && (stillAnimating || renderDirty)) {
          renderDirty = false;
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(finish);
      } else {
        finish();
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      lastTime = performance.now();
      frameId = requestAnimationFrame(stepFrame);
    }

    // Wire imperative handle
    apiRef.current = {
      step: stepSlot,
      focusProduct: (productId: string) => {
        const candidates = entries.filter(
          (e) => e.side === 'outer' && e.product.id === productId
        );
        const list =
          candidates.length > 0
            ? candidates
            : entries.filter((e) => e.product.id === productId);
        if (list.length === 0) return;
        let best = list[0];
        let bestDist = Infinity;
        for (const item of list) {
          const adj = shortestAngleTarget(item.angle, pose.th);
          const dist = Math.abs(adj - pose.th);
          if (dist < bestDist) {
            bestDist = dist;
            best = item;
          }
        }
        focusEntry(best);
      },
      stepBack: stepBackToWalk,
      getFocusedRect: () =>
        focusedEntry
          ? projectMeshRect(
              focusedEntry.mesh,
              camera,
              window.innerWidth,
              window.innerHeight
            )
          : null,
      getFocusedProduct: () => focusedEntry?.product ?? null,
    };

    // Pointer / Touch / Wheel / Keyboard interaction
    let pointerDown = false;
    let dragged = false;
    let startX = 0;
    let startY = 0;
    let startTh = 0;
    let lastHoverTime = 0;
    const canvasEl = renderer.domElement;

    function hitTestPrint(clientX: number, clientY: number): PrintEntry | null {
      const rect = canvasEl.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(printMeshes, false);
      if (hits.length === 0) return null;
      const idx = hits[0].object.userData?.entryIndex;
      return typeof idx === 'number' ? entries[idx] : null;
    }

    const onPointerDown = (e: PointerEvent) => {
      if (!activeRef.current) return;
      pointerDown = true;
      dragged = false;
      startX = e.clientX;
      startY = e.clientY;
      startTh = targetTh;
      canvasEl.style.cursor = 'grabbing';
      try {
        canvasEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeRef.current) return;
      if (pointerDown) {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!dragged && Math.hypot(dx, dy) > 6) {
          dragged = true;
          if (focusedEntry) {
            stepBackToWalk();
            startTh = targetTh;
          }
          introActive = false;
          glideActive = false;
        }
        if (dragged) {
          const factor = isSmallScreen() ? 0.0042 : 0.0022;
          const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          targetTh = startTh + delta * factor;
          requestRender();
        }
        return;
      }

      // Hover cursor & OPEN pill on desktop
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;
      const hit = hitTestPrint(e.clientX, e.clientY);
      canvasEl.style.cursor = hit ? 'pointer' : 'grab';

      if (focusedEntry && hit === focusedEntry && !isSmallScreen()) {
        onHoverPillChangeRef.current({
          visible: true,
          x: e.clientX,
          y: e.clientY,
          productId: focusedEntry.product.id,
        });
      } else if (!isSmallScreen()) {
        onHoverPillChangeRef.current({ visible: false, x: 0, y: 0, productId: null });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDown) return;
      pointerDown = false;
      canvasEl.style.cursor = 'grab';
      try {
        canvasEl.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      if (!activeRef.current || dragged) return;

      const hit = hitTestPrint(e.clientX, e.clientY);
      if (hit) {
        if (focusedEntry && hit === focusedEntry) {
          const rect = projectMeshRect(
            hit.mesh,
            camera,
            window.innerWidth,
            window.innerHeight
          );
          onOpenProductRef.current(hit.product, rect);
        } else {
          focusEntry(hit);
        }
      } else if (focusedEntry) {
        stepBackToWalk();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!activeRef.current) return;
      e.preventDefault();
      if (focusedEntry) {
        stepBackToWalk();
        return;
      }
      introActive = false;
      glideActive = false;
      const mult = e.deltaMode === 1 ? 33 : 1;
      targetTh += -(e.deltaY * mult) * 0.0016;
      requestRender();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeRef.current) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') {
        return;
      }
      if (e.key === 'Escape' && focusedEntry) {
        stepBackToWalk();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepSlot(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepSlot(-1);
      }
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      walkOffset = getWalkOffset();
      camera.fov = getFov(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      if (focusedEntry) {
        const g = getFocusPoseValues(focusedEntry.side);
        pose.r = g.r;
        pose.y = g.y;
        pose.pitch = g.pitch;
        updateSmallScreenPill();
      } else if (!introActive && !glideActive) {
        const g = getWalkPoseValues();
        pose.r = g.r;
        pose.yaw = g.yaw;
        pose.y = g.y;
        pose.pitch = g.pitch;
      }
      requestRender();
    };

    canvasEl.style.cursor = 'grab';
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointercancel', onPointerUp);
    canvasEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    // Paint initial frame immediately
    applyCameraPose();
    renderer.render(scene, camera);

    // Keep linter happy
    void lastFocusedProductId;

    return () => {
      disposed = true;
      window.clearTimeout(failSafeTimer);
      window.clearTimeout(frameId);
      cancelAnimationFrame(frameId);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);
      canvasEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      apiRef.current = null;
      entriesRef.current = [];
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="fixed inset-0 bg-[#17233F] overflow-y-auto pt-24 pb-28 px-5">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-3 gap-4">
          {exhibits.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenProduct(item, null)}
              className="text-left group cursor-pointer"
            >
              <div className="aspect-[3/4] bg-[#15203A] p-2 ring-1 ring-[#C9A24A] overflow-hidden">
                <img
                  src={resolveProductImage(item.imageUrl)}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <p className="mt-2 font-serif-gallery text-sm text-[#F6EEDC] truncate">
                {item.title}
              </p>
              <p className="font-mono-gallery text-xs text-[#F6EEDC]/65 tabular-nums">
                {formatMoney(item.price, currency)}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full touch-none select-none"
      aria-label="GM Mobile 3D Curved Gallery"
    />
  );
});
