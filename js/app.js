import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildBiblioBot } from './robot.js';

/* ==========================================================================
   DATOS OFICIALES (FUENTE DE VERDAD: SPEC.md)
   ========================================================================== */

const FUNCTIONS = {
  F1: {
    code: 'F1',
    name: 'Búsqueda y localización de libros',
    description:
      'Consulta en tiempo real disponibilidad por título, autor o tema; indica sala, pasillo, estante y nivel, y acompaña físicamente al usuario hasta la estantería.',
    parts: [1, 2, 3, 4, 5, 7, 10, 12, 13],
  },
  F2: {
    code: 'F2',
    name: 'Recomendación de lecturas según intereses',
    description:
      'Sugiere bibliografía complementaria, novedades y títulos relacionados según la temática consultada o el área de estudio.',
    parts: [3, 4, 13],
  },
  F3: {
    code: 'F3',
    name: 'Provisión de información académica',
    description:
      'Responde consultas frecuentes: horarios, normativas de sala, recursos digitales, áreas temáticas y trámites.',
    parts: [3, 4, 5, 13],
  },
  F4: {
    code: 'F4',
    name: 'Facilitación del préstamo de materiales',
    description:
      'Lee el carné y la etiqueta del libro, verifica el estado del ejemplar y canaliza la validación hacia el punto de control bibliotecario.',
    parts: [4, 6, 7, 8, 13],
  },
  S: {
    code: 'S',
    name: 'Seguridad y supervisión humana',
    description:
      'Detección de obstáculos y desniveles, velocidad controlada, parada de emergencia, estabilidad.',
    parts: [1, 2, 9, 10, 11, 12, 14, 15],
  },
};

const PARTS = [
  {
    id: 1,
    name: 'Sensor LiDAR 2D',
    dir: 'front',
    preferSide: 'left',
    func: 'Mapeo del entorno (SLAM) y detección de obstáculos en 360° para navegar entre estanterías',
    material: 'LiDAR 2D giratorio, láser clase 1; carcasa de policarbonato',
    functions: ['F1', 'S'],
  },
  {
    id: 2,
    name: 'Cámara RGB',
    dir: 'front',
    preferSide: 'right',
    func: 'Apoyo visual a la navegación y detección de personas y obstáculos; sin reconocimiento facial ni almacenamiento de video',
    material: 'Módulo de cámara RGB gran angular',
    functions: ['F1', 'S'],
  },
  {
    id: 3,
    name: 'Micrófonos direccionales',
    dir: 'front',
    preferSide: 'right',
    func: 'Captan las consultas por voz para el procesamiento de lenguaje natural',
    material: 'Arreglo de micrófonos MEMS con cancelación de ruido',
    functions: ['F1', 'F2', 'F3'],
  },
  {
    id: 4,
    name: 'Pantalla táctil (interfaz de usuario)',
    dir: 'front',
    preferSide: 'left',
    func: 'Interfaz para buscar libros, solicitar préstamos, consultar y ver recomendaciones',
    material: 'Panel táctil capacitivo de 15.6" con vidrio templado',
    functions: ['F1', 'F2', 'F3', 'F4'],
  },
  {
    id: 5,
    name: 'Altavoces integrados',
    dir: 'front',
    preferSide: 'left',
    func: 'Respuestas por voz y avisos audibles',
    material: 'Altavoces de rango completo de 3 W',
    functions: ['F1', 'F3'],
  },
  {
    id: 6,
    name: 'Escáner QR / código de barras',
    dir: 'front',
    preferSide: 'right',
    func: 'Lee el carné institucional y la etiqueta del libro para gestionar el préstamo',
    material: 'Lector óptico 1D/2D',
    functions: ['F4'],
  },
  {
    id: 7,
    name: 'Compartimento / bandeja segura',
    dir: 'front',
    preferSide: 'left',
    func: 'Traslada y entrega ejemplares solicitados sin riesgo de caída',
    material: 'Bandeja de ABS con bordes elevados y antideslizante',
    functions: ['F1', 'F4'],
  },
  {
    id: 8,
    name: 'Antenas RFID (lectura y seguridad)',
    dir: 'front',
    preferSide: 'right',
    func: 'Leen las etiquetas RFID de los libros y verifican el estado del ejemplar',
    material: 'Antenas RFID UHF integradas en el marco del compartimento',
    functions: ['F4'],
  },
  {
    id: 9,
    name: 'Carcasa / cuerpo principal',
    dir: 'front',
    preferSide: 'left',
    func: 'Protege los componentes internos; diseño vertical con bordes redondeados',
    material: 'ABS/policarbonato ignífugo de alta resistencia',
    functions: ['S'],
  },
  {
    id: 10,
    name: 'Sensores ultrasónicos e infrarrojos',
    dir: 'front',
    preferSide: 'right',
    func: 'Detección de proximidad alrededor de la base para evitar colisiones',
    material: '8 sensores ultrasónicos + IR',
    functions: ['F1', 'S'],
  },
  {
    id: 11,
    name: 'Sensores de detección de desniveles',
    dir: 'front',
    preferSide: 'right',
    func: 'Detectan escalones o bordes para evitar caídas del robot',
    material: 'Sensores IR de piso (anti-caídas)',
    functions: ['S'],
  },
  {
    id: 12,
    name: 'Base motriz con tracción diferencial',
    dir: 'front',
    preferSide: 'left',
    func: 'Desplazamiento estable y silencioso con bajo centro de gravedad',
    material: '2 motores eléctricos con controlador + ruedas de goma y ruedas locas',
    functions: ['F1', 'S'],
  },
  {
    id: 13,
    name: 'Unidad de cómputo y conectividad',
    dir: 'inside',
    preferSide: 'left',
    func: 'Ejecuta PLN, recomendaciones, SLAM y la API con el sistema de gestión bibliotecaria por red local segura',
    material: 'Computadora embarcada con IA + Wi-Fi cifrado',
    functions: ['F1', 'F2', 'F3', 'F4'],
  },
  {
    id: 14,
    name: 'Batería y sistema de energía',
    dir: 'inside',
    preferSide: 'right',
    func: 'Alimenta el robot durante la jornada; protección de carga',
    material: 'Batería de litio con BMS',
    functions: ['S'],
  },
  {
    id: 15,
    name: 'Botón de parada de emergencia',
    dir: 'back',
    preferSide: 'right',
    func: 'Detiene de inmediato el robot (supervisión humana)',
    material: 'Pulsador tipo hongo rojo con enclavamiento',
    functions: ['S'],
  },
];

const PARTS_BY_ID = new Map(PARTS.map((p) => [p.id, p]));

const CAMERA_VIEWS = {
  perspectiva: { pos: [1.45, 1.02, 2.38], target: [0, 0.66, 0] },
  frente: { pos: [0, 0.72, 2.75], target: [0, 0.66, 0] },
  perfil: { pos: [2.75, 0.72, 0], target: [0, 0.66, 0] },
  posterior: { pos: [0, 0.72, -2.75], target: [0, 0.66, 0] },
  planta: { pos: [0, 3.05, 0.42], target: [0, 0.6, 0] },
};

const TARGET_HEIGHT = 1.35;
const SVG_NS = 'http://www.w3.org/2000/svg';

/* ==========================================================================
   REFERENCIAS DOM E INSERCIÓN DE BOTONES EN EL DOCK
   ========================================================================== */

const stageEl = document.getElementById('visor-portada');
const canvasEl = document.getElementById('canvas-3d');
const leaderSvgEl = document.getElementById('leader-svg');
const labelsLayerEl = document.getElementById('labels-layer');

const loaderOverlayEl = document.getElementById('loader-overlay');
const loaderBarEl = document.getElementById('loader-bar');
const loaderPercentEl = document.getElementById('loader-percent');
const loaderStatusEl = document.getElementById('loader-status');

const viewButtons = Array.from(document.querySelectorAll('.dock-view-btn'));
const bookmarkTabs = Array.from(document.querySelectorAll('.bookmark-tab'));
const btnEtiquetas = document.getElementById('btn-etiquetas');
const btnInterior = document.getElementById('btn-interior');
const btnGiro = document.getElementById('btn-giro');
const btnFullscreen = document.getElementById('btn-fullscreen');

function createDockButton({ id, label, ariaLabel, paths }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = id;
  btn.className = 'dock-btn';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', ariaLabel);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '17');
  svg.setAttribute('height', '17');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }

  const span = document.createElement('span');
  span.textContent = label;

  btn.appendChild(svg);
  btn.appendChild(span);
  return btn;
}

const inspectionGroupEl = btnInterior ? btnInterior.parentElement : null;

const btnExplotar = createDockButton({
  id: 'btn-explotar',
  label: 'Explotar',
  ariaLabel: 'Activar o desactivar vista explotada',
  paths: [
    'M9 9h6v6H9z',
    'M12 3v3M12 18v3M3 12h3M18 12h3',
    'M10 5l2-2 2 2M10 19l2 2 2-2M5 10l-2 2 2 2M19 10l2 2-2 2',
  ],
});

const btnOriginal = createDockButton({
  id: 'btn-modelo-original',
  label: 'Modelo original',
  ariaLabel: 'Alternar entre modelo reconstruido y modelo original del equipo',
  paths: [
    'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z',
    'M4 7.5l8 4.5 8-4.5M12 12v9',
  ],
});

if (inspectionGroupEl) {
  inspectionGroupEl.insertBefore(btnExplotar, btnGiro || null);
  inspectionGroupEl.insertBefore(btnOriginal, btnFullscreen || null);
}

const fnBannerEl = document.getElementById('function-banner');
const fnBannerCodeEl = document.getElementById('function-banner-code');
const fnBannerTitleEl = document.getElementById('function-banner-title');
const fnBannerDescEl = document.getElementById('function-banner-desc');
const fnBannerClearBtn = document.getElementById('function-banner-clear');

const fichaEl = document.getElementById('ficha-pieza');
const fichaNumEl = document.getElementById('ficha-num');
const fichaNombreEl = document.getElementById('ficha-nombre');
const fichaInternoBadgeEl = document.getElementById('ficha-interno-badge');
const fichaFuncionEl = document.getElementById('ficha-funcion');
const fichaMaterialEl = document.getElementById('ficha-material');
const fichaFuncionesEl = document.getElementById('ficha-funciones');
const fichaInteriorHintEl = document.getElementById('ficha-interior-hint');
const fichaBtnInteriorEl = document.getElementById('ficha-btn-interior');
const fichaCloseBtn = document.getElementById('ficha-close');
const fichaPrevBtn = document.getElementById('ficha-prev');
const fichaNextBtn = document.getElementById('ficha-next');

/* ==========================================================================
   ESTADO GLOBAL Y API DE PRUEBAS window.bb
   ========================================================================== */

const state = {
  ready: false,
  currentView: 'perspectiva',
  labelsVisible: false, // etiquetas apagadas al entrar: el usuario las activa desde el dock
  interiorEnabled: false,
  autoRotate: false,
  exploded: false,
  activeModel: 'reconstruido',
  selectedPartId: null,
  hoveredPartId: null,
  activeFunction: null,
};

/* ==========================================================================
   ESCENA THREE.JS, ILUMINACIÓN, ENTORNO Y SOMBRA DE CONTACTO
   ========================================================================== */

const renderer = new THREE.WebGLRenderer({
  canvas: canvasEl,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 40);
camera.position.set(...CAMERA_VIEWS.perspectiva.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.minDistance = 1.1;
controls.maxDistance = 5.4;
controls.minPolarAngle = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.autoRotate = false;
controls.autoRotateSpeed = 1.15;
controls.target.set(...CAMERA_VIEWS.perspectiva.target);
controls.update();

// Entorno RoomEnvironment con PMREMGenerator
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTexture;
scene.environmentIntensity = 0.72;
pmremGenerator.dispose();

// Luces de estudio editorial (una sola luz con sombras para máximo rendimiento)
const hemiLight = new THREE.HemisphereLight(0xf6f1e7, 0x101d36, 0.45);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff9ee, 1.35);
keyLight.position.set(2.4, 3.8, 2.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 10;
keyLight.shadow.camera.left = -1.4;
keyLight.shadow.camera.right = 1.4;
keyLight.shadow.camera.top = 1.8;
keyLight.shadow.camera.bottom = -0.4;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 4;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x4fd5e8, 0.85);
rimLight.position.set(-2.5, 2.1, -2.2);
scene.add(rimLight);

const warmFill = new THREE.DirectionalLight(0xf1be66, 0.35);
warmFill.position.set(2.2, 0.9, -1.9);
scene.add(warmFill);

// Sombras de contacto en el piso
function createContactShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(4, 9, 20, 0.62)');
  grad.addColorStop(0.45, 'rgba(4, 9, 20, 0.30)');
  grad.addColorStop(0.75, 'rgba(4, 9, 20, 0.08)');
  grad.addColorStop(1, 'rgba(4, 9, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const contactPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(1.55, 1.55),
  new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
  })
);
contactPlane.rotation.x = -Math.PI / 2;
contactPlane.position.y = 0.001;
scene.add(contactPlane);

const shadowReceiver = new THREE.Mesh(
  new THREE.PlaneGeometry(4.5, 4.5),
  new THREE.ShadowMaterial({ color: 0x040914, opacity: 0.28 })
);
shadowReceiver.rotation.x = -Math.PI / 2;
shadowReceiver.position.y = 0.002;
shadowReceiver.receiveShadow = true;
scene.add(shadowReceiver);

const floorRing = new THREE.Mesh(
  new THREE.RingGeometry(0.49, 0.498, 72),
  new THREE.MeshBasicMaterial({
    color: 0x1fb5c9,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
floorRing.rotation.x = -Math.PI / 2;
floorRing.position.y = 0.003;
scene.add(floorRing);

/* ==========================================================================
   MODELO PROCEDURAL RECONSTRUIDO, MODELO ORIGINAL BAJO DEMANDA Y HALO
   ========================================================================== */

let reconstructedRoot = null;
let robotParts = new Map();
const partBasePositions = new Map();
const restAnchors = new Map();
const anchors = new Map(); // id -> { point: Vector3, normal: Vector3 }
const shellMaterials = new Map(); // material -> { transparent, opacity, depthWrite }

let originalRoot = null;
let originalLoadPromise = null;
const originalCeramicMat = new THREE.MeshPhysicalMaterial({
  color: 0xf2f4f7,
  roughness: 0.45,
  metalness: 0.02,
  clearcoat: 0.3,
  clearcoatRoughness: 0.22,
});

const robotCenter = new THREE.Vector3(0, 0.675, 0);

// Halo / anillo pulsante en el ancla de la pieza seleccionada
const haloGroup = new THREE.Group();
haloGroup.visible = false;
haloGroup.renderOrder = 999;

const haloOuterMat = new THREE.MeshBasicMaterial({
  color: 0xe0a33a,
  transparent: true,
  opacity: 0.85,
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false,
});
const haloOuterRing = new THREE.Mesh(new THREE.RingGeometry(0.032, 0.044, 48), haloOuterMat);
haloOuterRing.renderOrder = 999;
haloGroup.add(haloOuterRing);

const haloInnerMat = new THREE.MeshBasicMaterial({
  color: 0x1fb5c9,
  transparent: true,
  opacity: 0.95,
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false,
});
const haloInnerRing = new THREE.Mesh(new THREE.RingGeometry(0.015, 0.022, 36), haloInnerMat);
haloInnerRing.renderOrder = 999;
haloGroup.add(haloInnerRing);

const haloCoreDot = new THREE.Mesh(
  new THREE.CircleGeometry(0.009, 24),
  new THREE.MeshBasicMaterial({
    color: 0xf6f1e7,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
  })
);
haloCoreDot.renderOrder = 1000;
haloGroup.add(haloCoreDot);

scene.add(haloGroup);

function registerShellMaterials(rootGroup) {
  shellMaterials.clear();
  rootGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.userData.isShell) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (mat && !shellMaterials.has(mat)) {
        shellMaterials.set(mat, {
          transparent: mat.transparent,
          opacity: mat.opacity,
          depthWrite: mat.depthWrite,
        });
      }
    }
  });
}

function syncAnchorsFromParts() {
  for (const [id, partGroup] of robotParts) {
    const rest = restAnchors.get(id);
    const basePos = partBasePositions.get(id);
    const anchor = anchors.get(id);
    if (!rest || !basePos || !anchor) continue;

    anchor.point.set(
      rest.point.x + (partGroup.position.x - basePos.x),
      rest.point.y + (partGroup.position.y - basePos.y),
      rest.point.z + (partGroup.position.z - basePos.z)
    );
    anchor.normal.copy(rest.normal);
  }

  if (state.selectedPartId !== null && state.activeModel === 'reconstruido') {
    const activeAnchor = anchors.get(state.selectedPartId);
    if (activeAnchor) {
      haloGroup.position.copy(activeAnchor.point);
    }
  }
}

function applyExplodePositionsImmediate() {
  for (const [id, partGroup] of robotParts) {
    const basePos = partBasePositions.get(id);
    const explodeVec = partGroup.userData.explode;
    if (!basePos || !explodeVec) continue;

    if (state.exploded) {
      partGroup.position.copy(basePos).add(explodeVec);
    } else {
      partGroup.position.copy(basePos);
    }
  }
  syncAnchorsFromParts();
}

/* ==========================================================================
   ETIQUETAS TÉCNICAS (DOM + SVG) Y OCLUSIÓN BARATA POR NORMAL
   ========================================================================== */

const labelItems = new Map(); // id -> { part, btn, svgGroup, polyline, dot }

function initLabelElements() {
  labelsLayerEl.innerHTML = '';
  leaderSvgEl.innerHTML = '';
  labelItems.clear();

  for (const part of PARTS) {
    const isInternal = part.dir === 'inside';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'part-label is-hidden' + (isInternal ? ' part-label--internal' : '');
    btn.dataset.partId = String(part.id);
    btn.setAttribute(
      'aria-label',
      `Pieza ${part.id}: ${part.name}${isInternal ? ' (componente interno)' : ''}`
    );

    const numSpan = document.createElement('span');
    numSpan.className = 'part-label-num';
    numSpan.textContent = String(part.id);

    const textWrap = document.createElement('span');
    textWrap.className = 'part-label-text';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'part-label-name';
    nameSpan.textContent = part.name;
    textWrap.appendChild(nameSpan);

    if (isInternal) {
      const subSpan = document.createElement('span');
      subSpan.className = 'part-label-sub';
      subSpan.textContent = 'componente interno';
      textWrap.appendChild(subSpan);
    }

    btn.appendChild(numSpan);
    btn.appendChild(textWrap);

    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      selectPart(part.id);
    });
    btn.addEventListener('mouseenter', () => {
      state.hoveredPartId = part.id;
      syncLabelStates();
    });
    btn.addEventListener('mouseleave', () => {
      if (state.hoveredPartId === part.id) {
        state.hoveredPartId = null;
        syncLabelStates();
      }
    });

    labelsLayerEl.appendChild(btn);

    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'leader-group is-hidden');

    const polyline = document.createElementNS(SVG_NS, 'polyline');
    polyline.setAttribute(
      'class',
      'leader-line' + (isInternal ? ' leader-line--internal' : '')
    );

    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('r', isInternal ? '3.5' : '3.8');
    dot.setAttribute(
      'class',
      'leader-dot' + (isInternal ? ' leader-dot--internal' : '')
    );

    g.appendChild(polyline);
    g.appendChild(dot);
    leaderSvgEl.appendChild(g);

    labelItems.set(part.id, { part, btn, svgGroup: g, polyline, dot });
  }
}

function syncLabelStates() {
  const activeFn = state.activeFunction;
  const isSafetyFn = activeFn === 'S';

  for (const [id, item] of labelItems) {
    const isSelected = state.selectedPartId === id;
    const isHovered = state.hoveredPartId === id;
    const matchesFn = activeFn ? item.part.functions.includes(activeFn) : false;

    item.btn.classList.toggle('is-selected', isSelected);
    item.btn.classList.toggle('is-highlighted', Boolean(matchesFn && !isSafetyFn));
    item.btn.classList.toggle('is-safety-highlighted', Boolean(matchesFn && isSafetyFn));

    item.svgGroup.classList.toggle('is-selected', isSelected);
    item.svgGroup.classList.toggle('is-hovered', isHovered);
    item.svgGroup.classList.toggle('is-highlighted', Boolean(matchesFn && !isSafetyFn));
    item.svgGroup.classList.toggle('is-safety-highlighted', Boolean(matchesFn && isSafetyFn));
  }
}

const tmpProj = new THREE.Vector3();
const tmpCenterProj = new THREE.Vector3();
const tmpRayDir = new THREE.Vector3();

function isAnchorOccluded(part, anchorPoint) {
  // Componentes internos (13 y 14) siempre se muestran con borde punteado
  if (part.dir === 'inside') return false;
  // Prueba barata sin raycast: el ancla es visible si su normal mira hacia la cámara.
  const a = anchors.get(part.id);
  const n = a && a.normal ? a.normal : null;
  if (!n) return false;
  tmpRayDir.copy(camera.position).sub(anchorPoint).normalize();
  return n.dot(tmpRayDir) < -0.08;
}

function distributeColumn(entries, minY, maxY, gap) {
  if (entries.length === 0) return;
  entries.sort((a, b) => a.ay - b.ay);

  const totalCardsH = entries.reduce((sum, e) => sum + e.h, 0);
  const available = Math.max(80, maxY - minY);
  const effGap =
    entries.length > 1
      ? Math.min(gap, Math.max(2, (available - totalCardsH) / (entries.length - 1)))
      : 0;

  for (let i = 0; i < entries.length; i++) {
    const desiredTop = entries[i].ay - entries[i].h / 2;
    if (i === 0) {
      entries[i].y = Math.max(minY, desiredTop);
    } else {
      const prevBottom = entries[i - 1].y + entries[i - 1].h + effGap;
      entries[i].y = Math.max(desiredTop, prevBottom);
    }
  }

  const last = entries[entries.length - 1];
  if (last.y + last.h > maxY) {
    last.y = maxY - last.h;
    for (let i = entries.length - 2; i >= 0; i--) {
      const maxTop = entries[i + 1].y - entries[i].h - effGap;
      if (entries[i].y > maxTop) {
        entries[i].y = maxTop;
      }
    }
  }

  if (entries[0].y < minY) {
    entries[0].y = minY;
    for (let i = 1; i < entries.length; i++) {
      const prevBottom = entries[i - 1].y + entries[i - 1].h + effGap;
      if (entries[i].y < prevBottom) {
        entries[i].y = prevBottom;
      }
    }
  }
}

function updateLabels() {
  if (!state.ready) return;

  const width = stageEl.clientWidth;
  const height = stageEl.clientHeight;
  if (width === 0 || height === 0) return;

  const isMobile = width < 768;

  if (!state.labelsVisible || state.activeModel !== 'reconstruido') {
    for (const item of labelItems.values()) {
      item.btn.classList.add('is-hidden');
      item.svgGroup.classList.add('is-hidden');
    }
    return;
  }

  tmpCenterProj.copy(robotCenter).project(camera);
  const robotScreenX = (tmpCenterProj.x * 0.5 + 0.5) * width;

  const leftCol = [];
  const rightCol = [];
  const mobilePins = [];

  for (const part of PARTS) {
    const item = labelItems.get(part.id);
    const anchor = anchors.get(part.id);
    if (!item || !anchor) continue;

    if (state.activeFunction && !part.functions.includes(state.activeFunction)) {
      item.btn.classList.add('is-hidden');
      item.svgGroup.classList.add('is-hidden');
      continue;
    }

    tmpProj.copy(anchor.point).project(camera);
    const inFront = tmpProj.z >= -1 && tmpProj.z <= 1;
    const ax = (tmpProj.x * 0.5 + 0.5) * width;
    const ay = (-tmpProj.y * 0.5 + 0.5) * height;
    const inBounds = ax >= -20 && ax <= width + 20 && ay >= -20 && ay <= height + 20;

    if (!inFront || !inBounds || isAnchorOccluded(part, anchor.point)) {
      item.btn.classList.add('is-hidden');
      item.svgGroup.classList.add('is-hidden');
      continue;
    }

    item.btn.classList.remove('is-hidden');

    if (isMobile) {
      item.svgGroup.classList.add('is-hidden');
      mobilePins.push({ item, x: ax, y: ay });
    } else {
      item.svgGroup.classList.remove('is-hidden');
      const dx = ax - robotScreenX;
      let side;
      if (Math.abs(dx) < 12) {
        side = part.preferSide;
      } else {
        side = dx < 0 ? 'left' : 'right';
      }

      const h = part.dir === 'inside' ? 42 : 34;
      const entry = { item, ax, ay, h, y: ay - h / 2 };
      if (side === 'left') {
        leftCol.push(entry);
      } else {
        rightCol.push(entry);
      }
    }
  }

  if (isMobile) {
    const minDist = 28;
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < mobilePins.length; i++) {
        for (let j = i + 1; j < mobilePins.length; j++) {
          const dx = mobilePins[j].x - mobilePins[i].x;
          const dy = mobilePins[j].y - mobilePins[i].y;
          const d = Math.hypot(dx, dy);
          if (d < minDist) {
            const push = (minDist - d) / 2;
            const nx = d > 0.01 ? dx / d : 0;
            const ny = d > 0.01 ? dy / d : 1;
            mobilePins[i].x -= nx * push;
            mobilePins[i].y -= ny * push;
            mobilePins[j].x += nx * push;
            mobilePins[j].y += ny * push;
          }
        }
      }
    }

    for (const pin of mobilePins) {
      const px = THREE.MathUtils.clamp(pin.x, 18, width - 18) - 14;
      const py = THREE.MathUtils.clamp(pin.y, 62, height - 120) - 14;
      pin.item.btn.classList.remove('part-label--right');
      pin.item.btn.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    }
    return;
  }

  const cardWidth = width <= 900 ? 196 : 236;
  const sideMargin = width >= 1200 ? 28 : 16;
  const topMargin = state.activeFunction ? 118 : 82;
  const leftBottomLimit = Math.max(topMargin + 160, height - 270);
  const rightBottomLimit = Math.max(topMargin + 160, height - 110);

  distributeColumn(leftCol, topMargin, leftBottomLimit, 7);
  distributeColumn(rightCol, topMargin, rightBottomLimit, 7);

  const leftCardX = sideMargin;
  const rightCardX = width - sideMargin - cardWidth;

  for (const e of leftCol) {
    e.item.btn.classList.remove('part-label--right');
    e.item.btn.style.transform = `translate3d(${leftCardX.toFixed(1)}px, ${e.y.toFixed(1)}px, 0)`;

    const cardEdgeX = leftCardX + cardWidth;
    const cardMidY = e.y + e.h / 2;
    const elbowX = Math.min(e.ax - 10, cardEdgeX + 20);
    e.item.polyline.setAttribute(
      'points',
      `${e.ax.toFixed(1)},${e.ay.toFixed(1)} ${elbowX.toFixed(1)},${cardMidY.toFixed(1)} ${cardEdgeX.toFixed(1)},${cardMidY.toFixed(1)}`
    );
    e.item.dot.setAttribute('cx', e.ax.toFixed(1));
    e.item.dot.setAttribute('cy', e.ay.toFixed(1));
  }

  for (const e of rightCol) {
    e.item.btn.classList.add('part-label--right');
    e.item.btn.style.transform = `translate3d(${rightCardX.toFixed(1)}px, ${e.y.toFixed(1)}px, 0)`;

    const cardEdgeX = rightCardX;
    const cardMidY = e.y + e.h / 2;
    const elbowX = Math.max(e.ax + 10, cardEdgeX - 20);
    e.item.polyline.setAttribute(
      'points',
      `${e.ax.toFixed(1)},${e.ay.toFixed(1)} ${elbowX.toFixed(1)},${cardMidY.toFixed(1)} ${cardEdgeX.toFixed(1)},${cardMidY.toFixed(1)}`
    );
    e.item.dot.setAttribute('cx', e.ax.toFixed(1));
    e.item.dot.setAttribute('cy', e.ay.toFixed(1));
  }
}

/* ==========================================================================
   TRANSICIONES DE CÁMARA Y ACCIONES INTERACTIVAS
   ========================================================================== */

let camTransition = null;

function setView(name) {
  const key = String(name || '').trim().toLowerCase();
  const preset = CAMERA_VIEWS[key];
  if (!preset) return;

  state.currentView = key;
  for (const btn of viewButtons) {
    const active = btn.dataset.view === key;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  const aspect = stageEl.clientWidth / Math.max(1, stageEl.clientHeight);
  const distFactor = aspect < 0.72 ? 1.18 : 1.0;

  const endTarget = new THREE.Vector3(...preset.target);
  const endPos = new THREE.Vector3(...preset.pos)
    .sub(endTarget)
    .multiplyScalar(distFactor)
    .add(endTarget);

  if (window.bb.instant) {
    camTransition = null;
    camera.position.copy(endPos);
    controls.target.copy(endTarget);
    controls.update();
    renderOnce();
  } else {
    camTransition = {
      startTime: performance.now(),
      duration: 620,
      startPos: camera.position.clone(),
      endPos,
      startTarget: controls.target.clone(),
      endTarget,
    };
  }
}

function setLabels(bool) {
  state.labelsVisible = Boolean(bool);
  btnEtiquetas.classList.toggle('is-active', state.labelsVisible);
  btnEtiquetas.setAttribute('aria-pressed', String(state.labelsVisible));
  updateLabels();
  if (window.bb.instant) renderOnce();
}

function setInterior(bool) {
  state.interiorEnabled = Boolean(bool);
  btnInterior.classList.toggle('is-active', state.interiorEnabled);
  btnInterior.setAttribute('aria-pressed', String(state.interiorEnabled));

  for (const [mat, orig] of shellMaterials) {
    if (state.interiorEnabled) {
      mat.transparent = true;
      mat.opacity = 0.25;
      mat.depthWrite = false;
    } else {
      mat.transparent = orig.transparent;
      mat.opacity = orig.opacity;
      mat.depthWrite = orig.depthWrite;
    }
    mat.needsUpdate = true;
  }

  originalCeramicMat.transparent = state.interiorEnabled;
  originalCeramicMat.opacity = state.interiorEnabled ? 0.25 : 1.0;
  originalCeramicMat.depthWrite = !state.interiorEnabled;
  originalCeramicMat.needsUpdate = true;

  if (state.selectedPartId) {
    const part = PARTS_BY_ID.get(state.selectedPartId);
    if (part && part.dir === 'inside') {
      fichaInteriorHintEl.hidden = state.interiorEnabled;
    }
  }

  if (window.bb.instant) renderOnce();
}

function setAutoRotate(bool) {
  state.autoRotate = Boolean(bool);
  controls.autoRotate = state.autoRotate;
  btnGiro.classList.toggle('is-active', state.autoRotate);
  btnGiro.setAttribute('aria-pressed', String(state.autoRotate));
}

// Aleja o acerca la cámara para que la vista explotada quepa completa
function zoomForExplode(exploding) {
  const factor = exploding ? 1.45 : 1 / 1.45;
  const lift = exploding ? 0.12 : -0.12;
  const endTarget = controls.target.clone(); endTarget.y += lift;
  const endPos = endTarget.clone().add(camera.position.clone().sub(controls.target).multiplyScalar(factor));
  if (window.bb && window.bb.instant) {
    camTransition = null; camera.position.copy(endPos); controls.target.copy(endTarget); controls.update();
    return;
  }
  camTransition = { startTime: performance.now(), duration: 620, startPos: camera.position.clone(), endPos, startTarget: controls.target.clone(), endTarget };
}

function setExploded(bool) {
  const next = Boolean(bool);
  if (next !== state.exploded) zoomForExplode(next);
  state.exploded = next;
  btnExplotar.classList.toggle('is-active', state.exploded);
  btnExplotar.setAttribute('aria-pressed', String(state.exploded));

  if (window.bb.instant) {
    applyExplodePositionsImmediate();
    renderOnce();
  }
}

async function ensureOriginalModelLoaded() {
  if (originalRoot) return originalRoot;
  if (originalLoadPromise) return originalLoadPromise;

  originalLoadPromise = (async () => {
    try {
      if (MeshoptDecoder.ready) {
        await MeshoptDecoder.ready;
      }
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync('model/biblio-bot.glb');
      const loaded = gltf.scene;

      loaded.traverse((child) => {
        if (child.isMesh) {
          child.material = originalCeramicMat;
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      loaded.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(loaded);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const scaleFactor = rawSize.y > 0.001 ? TARGET_HEIGHT / rawSize.y : TARGET_HEIGHT / 1.9;
      loaded.scale.setScalar(scaleFactor);
      loaded.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(loaded);
      const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
      loaded.position.x -= scaledCenter.x;
      loaded.position.z -= scaledCenter.z;
      loaded.position.y -= scaledBox.min.y;
      loaded.updateMatrixWorld(true);

      loaded.visible = state.activeModel === 'original';
      scene.add(loaded);
      originalRoot = loaded;
      return originalRoot;
    } catch {
      originalLoadPromise = null;
      return null;
    }
  })();

  return originalLoadPromise;
}

function setModel(name) {
  const normalized = String(name || '').trim().toLowerCase();
  const mode = normalized === 'original' ? 'original' : 'reconstruido';
  state.activeModel = mode;

  const isOriginal = mode === 'original';
  btnOriginal.classList.toggle('is-active', isOriginal);
  btnOriginal.setAttribute('aria-pressed', String(isOriginal));

  if (reconstructedRoot) {
    reconstructedRoot.visible = !isOriginal;
  }

  if (isOriginal) {
    haloGroup.visible = false;
    updateLabels();
    if (originalRoot) {
      originalRoot.visible = true;
      if (window.bb.instant) renderOnce();
    } else {
      ensureOriginalModelLoaded().then((loaded) => {
        if (loaded) {
          loaded.visible = state.activeModel === 'original';
          renderOnce();
        }
      });
    }
  } else {
    if (originalRoot) {
      originalRoot.visible = false;
    }
    if (state.selectedPartId !== null) {
      const anchor = anchors.get(state.selectedPartId);
      if (anchor) {
        haloGroup.position.copy(anchor.point);
        haloGroup.visible = true;
      }
    }
    updateLabels();
    if (window.bb.instant) renderOnce();
  }
}

function selectPart(n) {
  if (n === null || n === undefined || n === 0) {
    state.selectedPartId = null;
    fichaEl.hidden = true;
    haloGroup.visible = false;
    syncLabelStates();
    if (window.bb.instant) renderOnce();
    return;
  }

  const num = Number(n);
  const part = PARTS_BY_ID.get(num);
  if (!part) return;

  state.selectedPartId = part.id;

  fichaNumEl.textContent = `N.° ${String(part.id).padStart(2, '0')}`;
  fichaNombreEl.textContent = part.name;
  fichaFuncionEl.textContent = part.func;
  fichaMaterialEl.textContent = part.material;

  const isInternal = part.dir === 'inside';
  fichaInternoBadgeEl.hidden = !isInternal;
  fichaInteriorHintEl.hidden = !(isInternal && !state.interiorEnabled);

  fichaFuncionesEl.innerHTML = '';
  for (const fnCode of part.functions) {
    const fnInfo = FUNCTIONS[fnCode];
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'ficha-fn-chip' + (fnCode === 'S' ? ' ficha-fn-chip--safety' : '');
    chip.textContent = fnInfo ? `${fnCode} · ${fnInfo.name}` : fnCode;
    chip.addEventListener('click', () => selectFunction(fnCode));
    fichaFuncionesEl.appendChild(chip);
  }

  fichaEl.hidden = false;

  const anchor = anchors.get(part.id);
  if (anchor && state.activeModel === 'reconstruido') {
    haloGroup.position.copy(anchor.point);
    haloGroup.visible = true;
  } else {
    haloGroup.visible = false;
  }

  syncLabelStates();
  updateLabels();
  if (window.bb.instant) renderOnce();
}

function selectFunction(code) {
  const normalized = code ? String(code).trim().toUpperCase() : null;
  if (normalized && !FUNCTIONS[normalized]) return;

  state.activeFunction = normalized;

  for (const tab of bookmarkTabs) {
    const active = tab.dataset.fn === normalized;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-pressed', String(active));
  }

  if (normalized) {
    const fn = FUNCTIONS[normalized];
    fnBannerCodeEl.textContent = fn.code;
    fnBannerTitleEl.textContent = fn.name;
    fnBannerDescEl.textContent = fn.description;
    fnBannerEl.classList.toggle('is-safety', normalized === 'S');
    fnBannerEl.hidden = false;

    if (!state.labelsVisible) {
      state.labelsVisible = true;
      btnEtiquetas.classList.add('is-active');
      btnEtiquetas.setAttribute('aria-pressed', 'true');
    }
  } else {
    fnBannerEl.hidden = true;
  }

  syncLabelStates();
  updateLabels();
  if (window.bb.instant) renderOnce();
}

window.bb = {
  ready: false,
  instant: false,
  setView,
  setLabels,
  setInterior,
  setAutoRotate,
  setExploded,
  setModel,
  selectPart,
  selectFunction,
};

/* ==========================================================================
   INTERACCIÓN DIRECTA SOBRE EL MODELO 3D (CLIC SIN CONFLICTO CON ÓRBITA)
   ========================================================================== */

const pickRaycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownInfo = null;

function resolvePartIdFromObject(obj) {
  let curr = obj;
  while (curr) {
    if (curr.userData && curr.userData.partId) {
      return curr.userData.partId;
    }
    curr = curr.parent;
  }
  return null;
}

canvasEl.addEventListener('pointerdown', (ev) => {
  pointerDownInfo = { x: ev.clientX, y: ev.clientY, time: performance.now() };
});

canvasEl.addEventListener('pointerup', (ev) => {
  if (!pointerDownInfo || !state.ready) return;
  const distMoved = Math.hypot(ev.clientX - pointerDownInfo.x, ev.clientY - pointerDownInfo.y);
  const elapsed = performance.now() - pointerDownInfo.time;
  pointerDownInfo = null;

  if (distMoved > 6 || elapsed > 500) return;
  if (state.activeModel !== 'reconstruido' || !reconstructedRoot) return;

  const rect = canvasEl.getBoundingClientRect();
  pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

  pickRaycaster.setFromCamera(pointerNDC, camera);
  const hits = pickRaycaster.intersectObjects(reconstructedRoot.children, true);

  if (hits.length === 0) {
    if (state.selectedPartId !== null) selectPart(null);
    return;
  }

  // Con modo Interior activo, priorizar piezas internas (13 y 14) si el rayo las atraviesa
  if (state.interiorEnabled) {
    for (const hit of hits) {
      const pid = resolvePartIdFromObject(hit.object);
      if (pid === 13 || pid === 14) {
        selectPart(pid);
        return;
      }
    }
  }

  for (const hit of hits) {
    const pid = resolvePartIdFromObject(hit.object);
    if (!pid) continue;
    const part = PARTS_BY_ID.get(pid);
    if (!part) continue;
    if (part.dir === 'inside' && !state.interiorEnabled) continue;
    selectPart(pid);
    return;
  }
});

controls.addEventListener('start', () => {
  camTransition = null;
});

/* ==========================================================================
   EVENTOS DE CONTROLES UI, FULLSCREEN Y NAVEGACIÓN EDITORIAL
   ========================================================================== */

for (const btn of viewButtons) {
  btn.addEventListener('click', () => setView(btn.dataset.view));
}

for (const tab of bookmarkTabs) {
  tab.addEventListener('click', () => {
    const code = tab.dataset.fn;
    selectFunction(state.activeFunction === code ? null : code);
  });
}

fnBannerClearBtn.addEventListener('click', () => selectFunction(null));
btnEtiquetas.addEventListener('click', () => setLabels(!state.labelsVisible));
btnInterior.addEventListener('click', () => setInterior(!state.interiorEnabled));
btnGiro.addEventListener('click', () => setAutoRotate(!state.autoRotate));
btnExplotar.addEventListener('click', () => {
  if (state.activeModel !== 'reconstruido') {
    setModel('reconstruido');
  }
  setExploded(!state.exploded);
});
btnOriginal.addEventListener('click', () => {
  setModel(state.activeModel === 'original' ? 'reconstruido' : 'original');
});

fichaCloseBtn.addEventListener('click', () => selectPart(null));
fichaPrevBtn.addEventListener('click', () => {
  const curr = state.selectedPartId || 1;
  selectPart(curr <= 1 ? PARTS.length : curr - 1);
});
fichaNextBtn.addEventListener('click', () => {
  const curr = state.selectedPartId || 1;
  selectPart(curr >= PARTS.length ? 1 : curr + 1);
});
fichaBtnInteriorEl.addEventListener('click', () => setInterior(true));

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.selectedPartId !== null) {
    selectPart(null);
  }
});

function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function updateFullscreenButton() {
  const active = isFullscreenActive();
  btnFullscreen.classList.toggle('is-active', active);
  btnFullscreen.setAttribute('aria-pressed', String(active));
  const labelSpan = btnFullscreen.querySelector('span');
  if (labelSpan) {
    labelSpan.textContent = active ? 'Salir' : 'Pantalla completa';
  }
}

btnFullscreen.addEventListener('click', async () => {
  try {
    if (!isFullscreenActive()) {
      if (stageEl.requestFullscreen) {
        await stageEl.requestFullscreen();
      } else if (stageEl.webkitRequestFullscreen) {
        stageEl.webkitRequestFullscreen();
      }
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    // Ignorar rechazo de navegador si no está permitido
  }
});

document.addEventListener('fullscreenchange', () => {
  updateFullscreenButton();
  handleResize();
});
document.addEventListener('webkitfullscreenchange', () => {
  updateFullscreenButton();
  handleResize();
});

for (const btn of document.querySelectorAll('[data-select-fn]')) {
  btn.addEventListener('click', () => {
    const code = btn.getAttribute('data-select-fn');
    if (state.activeModel !== 'reconstruido') {
      setModel('reconstruido');
    }
    selectFunction(code);
    stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

for (const row of document.querySelectorAll('[data-select-part]')) {
  const activateRow = () => {
    const id = Number(row.getAttribute('data-select-part'));
    const part = PARTS_BY_ID.get(id);
    if (!part) return;
    if (state.activeModel !== 'reconstruido') {
      setModel('reconstruido');
    }
    if (part.dir === 'inside' && !state.interiorEnabled) {
      setInterior(true);
    }
    if (part.dir === 'back') {
      setView('posterior');
    } else if (state.currentView === 'posterior') {
      setView('perspectiva');
    }
    selectPart(id);
    stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  row.addEventListener('click', activateRow);
  row.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      activateRow();
    }
  });
}

const chapterLinks = Array.from(document.querySelectorAll('[data-chapter-link]'));
const chapterSections = Array.from(document.querySelectorAll('[data-chapter]'));

if ('IntersectionObserver' in window && chapterSections.length > 0) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const activeKey = entry.target.getAttribute('data-chapter');
          for (const link of chapterLinks) {
            link.classList.toggle(
              'is-active',
              link.getAttribute('data-chapter-link') === activeKey
            );
          }
        }
      }
    },
    { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
  );

  for (const section of chapterSections) {
    observer.observe(section);
  }
}

/* ==========================================================================
   REDIMENSIONAMIENTO Y BUCLE DE RENDERIZADO
   ========================================================================== */

function handleResize() {
  const width = stageEl.clientWidth;
  const height = stageEl.clientHeight;
  if (width === 0 || height === 0) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  leaderSvgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);

  if (state.ready) {
    updateLabels();
    renderer.render(scene, camera);
  }
}

if ('ResizeObserver' in window) {
  const ro = new ResizeObserver(() => handleResize());
  ro.observe(stageEl);
}
window.addEventListener('resize', handleResize);

function renderOnce() {
  if (haloGroup.visible) {
    haloGroup.lookAt(camera.position);
  }
  renderer.render(scene, camera);
  updateLabels();
}

const tmpTargetPos = new THREE.Vector3();
let lastFrameTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (camTransition) {
    const t = Math.min(1, (now - camTransition.startTime) / camTransition.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
    controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
    if (t >= 1) {
      camTransition = null;
    }
  }

  // Animación suave de vista explotada (lerp hacia base + explode)
  if (state.activeModel === 'reconstruido' && robotParts.size > 0) {
    const alpha = 1 - Math.exp(-9 * dt);
    let anyMoved = false;

    for (const [id, partGroup] of robotParts) {
      const basePos = partBasePositions.get(id);
      const explodeVec = partGroup.userData.explode;
      if (!basePos || !explodeVec) continue;

      tmpTargetPos.copy(basePos);
      if (state.exploded) {
        tmpTargetPos.add(explodeVec);
      }

      const distSq = partGroup.position.distanceToSquared(tmpTargetPos);
      if (distSq > 1e-7) {
        if (distSq < 1e-6) {
          partGroup.position.copy(tmpTargetPos);
        } else {
          partGroup.position.lerp(tmpTargetPos, alpha);
        }
        anyMoved = true;
      }
    }

    if (anyMoved) {
      syncAnchorsFromParts();
    }
  }

  controls.update();

  if (haloGroup.visible) {
    haloGroup.lookAt(camera.position);
    const pulse = (Math.sin(now * 0.0055) + 1) * 0.5;
    const outerScale = 0.85 + pulse * 0.55;
    haloOuterRing.scale.setScalar(outerScale);
    haloOuterMat.opacity = 0.92 - pulse * 0.52;
    const innerScale = 0.92 + (1 - pulse) * 0.22;
    haloInnerRing.scale.setScalar(innerScale);
  }

  renderer.render(scene, camera);

  if (state.ready) {
    updateLabels();
  }
}

/* ==========================================================================
   INICIALIZACIÓN CON MODELO PROCEDURAL
   ========================================================================== */

function updateLoaderProgress(percent, statusText) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  loaderBarEl.style.width = `${clamped}%`;
  loaderPercentEl.textContent = `${clamped}%`;
  if (statusText) {
    loaderStatusEl.textContent = statusText;
  }
}

function initModel() {
  handleResize();
  initLabelElements();

  updateLoaderProgress(35, 'Construyendo modelo procedural…');

  const built = buildBiblioBot();
  reconstructedRoot = built.root;
  robotParts = built.parts;

  scene.add(reconstructedRoot);
  reconstructedRoot.updateMatrixWorld(true);

  registerShellMaterials(reconstructedRoot);

  anchors.clear();
  restAnchors.clear();
  partBasePositions.clear();

  for (const [id, partGroup] of robotParts) {
    partBasePositions.set(id, partGroup.position.clone());
    const anchor = partGroup.userData.anchor
      ? partGroup.userData.anchor.clone()
      : new THREE.Vector3(0, 0.675, 0);
    const normal = partGroup.userData.normal
      ? partGroup.userData.normal.clone().normalize()
      : new THREE.Vector3(0, 0, 1);

    restAnchors.set(id, { point: anchor.clone(), normal: normal.clone() });
    anchors.set(id, { point: anchor.clone(), normal: normal.clone() });
  }

  updateLoaderProgress(90, 'Preparando iluminación y anclajes…');

  state.ready = true;
  window.bb.ready = true;

  syncLabelStates();
  setView('perspectiva');
  renderOnce();

  updateLoaderProgress(100, 'Modelo listo');
  loaderOverlayEl.classList.add('is-hidden');
}

initModel();
requestAnimationFrame(animate);
