import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
    hx: 0,
    hy: 0.975,
    dir: 'front',
    preferSide: 'left',
    func: 'Mapeo del entorno (SLAM) y detección de obstáculos en 360° para navegar entre estanterías',
    material: 'LiDAR 2D giratorio, láser clase 1; carcasa de policarbonato',
    functions: ['F1', 'S'],
  },
  {
    id: 2,
    name: 'Cámara RGB',
    hx: 0,
    hy: 0.93,
    dir: 'front',
    preferSide: 'right',
    func: 'Apoyo visual a la navegación y detección de personas y obstáculos; sin reconocimiento facial ni almacenamiento de video',
    material: 'Módulo de cámara RGB gran angular',
    functions: ['F1', 'S'],
  },
  {
    id: 3,
    name: 'Micrófonos direccionales',
    hx: 0.2,
    hy: 0.93,
    dir: 'front',
    preferSide: 'right',
    func: 'Captan las consultas por voz para el procesamiento de lenguaje natural',
    material: 'Arreglo de micrófonos MEMS con cancelación de ruido',
    functions: ['F1', 'F2', 'F3'],
  },
  {
    id: 4,
    name: 'Pantalla táctil (interfaz de usuario)',
    hx: 0,
    hy: 0.82,
    dir: 'front',
    preferSide: 'left',
    func: 'Interfaz para buscar libros, solicitar préstamos, consultar y ver recomendaciones',
    material: 'Panel táctil capacitivo de 15.6" con vidrio templado',
    functions: ['F1', 'F2', 'F3', 'F4'],
  },
  {
    id: 5,
    name: 'Altavoces integrados',
    hx: -0.2,
    hy: 0.93,
    dir: 'front',
    preferSide: 'left',
    func: 'Respuestas por voz y avisos audibles',
    material: 'Altavoces de rango completo de 3 W',
    functions: ['F1', 'F3'],
  },
  {
    id: 6,
    name: 'Escáner QR / código de barras',
    hx: 0,
    hy: 0.675,
    dir: 'front',
    preferSide: 'right',
    func: 'Lee el carné institucional y la etiqueta del libro para gestionar el préstamo',
    material: 'Lector óptico 1D/2D',
    functions: ['F4'],
  },
  {
    id: 7,
    name: 'Compartimento / bandeja segura',
    hx: 0,
    hy: 0.52,
    dir: 'front',
    preferSide: 'left',
    func: 'Traslada y entrega ejemplares solicitados sin riesgo de caída',
    material: 'Bandeja de ABS con bordes elevados y antideslizante',
    functions: ['F1', 'F4'],
  },
  {
    id: 8,
    name: 'Antenas RFID (lectura y seguridad)',
    hx: 0.33,
    hy: 0.52,
    dir: 'front',
    preferSide: 'right',
    func: 'Leen las etiquetas RFID de los libros y verifican el estado del ejemplar',
    material: 'Antenas RFID UHF integradas en el marco del compartimento',
    functions: ['F4'],
  },
  {
    id: 9,
    name: 'Carcasa / cuerpo principal',
    hx: -0.25,
    hy: 0.34,
    dir: 'front',
    preferSide: 'left',
    func: 'Protege los componentes internos; diseño vertical con bordes redondeados',
    material: 'ABS/policarbonato ignífugo de alta resistencia',
    functions: ['S'],
  },
  {
    id: 10,
    name: 'Sensores ultrasónicos e infrarrojos',
    hx: 0.3,
    hy: 0.15,
    dir: 'front',
    preferSide: 'right',
    func: 'Detección de proximidad alrededor de la base para evitar colisiones',
    material: '8 sensores ultrasónicos + IR',
    functions: ['F1', 'S'],
  },
  {
    id: 11,
    name: 'Sensores de detección de desniveles',
    hx: 0,
    hy: 0.045,
    dir: 'front',
    preferSide: 'right',
    func: 'Detectan escalones o bordes para evitar caídas del robot',
    material: 'Sensores IR de piso (anti-caídas)',
    functions: ['S'],
  },
  {
    id: 12,
    name: 'Base motriz con tracción diferencial',
    hx: -0.32,
    hy: 0.12,
    dir: 'front',
    preferSide: 'left',
    func: 'Desplazamiento estable y silencioso con bajo centro de gravedad',
    material: '2 motores eléctricos con controlador + ruedas de goma y ruedas locas',
    functions: ['F1', 'S'],
  },
  {
    id: 13,
    name: 'Unidad de cómputo y conectividad',
    hx: 0,
    hy: 0.62,
    dir: 'inside',
    preferSide: 'left',
    func: 'Ejecuta PLN, recomendaciones, SLAM y la API con el sistema de gestión bibliotecaria por red local segura',
    material: 'Computadora embarcada con IA + Wi-Fi cifrado',
    functions: ['F1', 'F2', 'F3', 'F4'],
  },
  {
    id: 14,
    name: 'Batería y sistema de energía',
    hx: 0,
    hy: 0.15,
    dir: 'inside',
    preferSide: 'right',
    func: 'Alimenta el robot durante la jornada; protección de carga',
    material: 'Batería de litio con BMS',
    functions: ['S'],
  },
  {
    id: 15,
    name: 'Botón de parada de emergencia',
    hx: 0,
    hy: 0.75,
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
   REFERENCIAS DOM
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
  labelsVisible: true,
  interiorEnabled: false,
  autoRotate: false,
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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

// Luces de estudio editorial (cálida principal + contraluz cian + relleno ámbar)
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

// Sombras de contacto en el piso (textura radial suave + ShadowMaterial real + aro técnico)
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

// Aro arquitectónico fino sobre el piso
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
   MATERIAL DE LA CARCASA, INTERIORES, BOTÓN 15 Y HALO PULSANTE
   ========================================================================== */

const shellMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xf2f4f7,
  roughness: 0.45,
  metalness: 0.02,
  clearcoat: 0.3,
  clearcoatRoughness: 0.22,
  transparent: false,
  opacity: 1,
});

const shellMeshes = [];
const anchors = new Map(); // id -> { point: Vector3, normal: Vector3 }
let robotRoot = null;
let robotBox = new THREE.Box3();
let robotCenter = new THREE.Vector3(0, 0.675, 0);

const interiorGroup = new THREE.Group();
interiorGroup.visible = false;
scene.add(interiorGroup);

const emergencyButtonGroup = new THREE.Group();
scene.add(emergencyButtonGroup);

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

/* ==========================================================================
   CONSTRUCCIÓN DE ANCLAS (RAYCASTER), VOLÚMENES INTERNOS Y BOTÓN 15
   ========================================================================== */

const anchorRaycaster = new THREE.Raycaster();

function computeSurfaceAnchor(part, box, size, center) {
  const baseX = center.x + part.hx * size.x;
  const baseY = box.min.y + part.hy * size.y;

  if (part.dir === 'inside') {
    return {
      point: new THREE.Vector3(baseX, baseY, center.z),
      normal: new THREE.Vector3(0, 0, 1),
    };
  }

  const isBack = part.dir === 'back';
  const startZ = isBack ? box.min.z - 1.2 : box.max.z + 1.2;
  const rayDir = new THREE.Vector3(0, 0, isBack ? 1 : -1);

  // Pequeña búsqueda de respaldo si el rayo exacto roza el borde curvo de la malla
  const attempts = [
    [1.0, 0],
    [0.9, 0],
    [0.8, 0],
    [1.0, -0.015],
    [1.0, 0.015],
    [0.7, -0.015],
    [0.7, 0.015],
    [0.5, 0],
  ];

  for (const [hxScale, hyDelta] of attempts) {
    const x = center.x + part.hx * hxScale * size.x;
    const y = THREE.MathUtils.clamp(box.min.y + (part.hy + hyDelta) * size.y, box.min.y + 0.01, box.max.y - 0.005);
    anchorRaycaster.set(new THREE.Vector3(x, y, startZ), rayDir);
    const hits = anchorRaycaster.intersectObjects(shellMeshes, false);
    if (hits.length > 0) {
      const hit = hits[0];
      const normal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
        : new THREE.Vector3(0, 0, isBack ? -1 : 1);
      return { point: hit.point.clone(), normal };
    }
  }

  return {
    point: new THREE.Vector3(baseX, baseY, isBack ? box.min.z : box.max.z),
    normal: new THREE.Vector3(0, 0, isBack ? -1 : 1),
  };
}

function buildInternalVolumes() {
  interiorGroup.clear();

  const anchor13 = anchors.get(13);
  const anchor14 = anchors.get(14);
  if (!anchor13 || !anchor14) return;

  // Pieza 13: Caja de cómputo y conectividad
  const computeGroup = new THREE.Group();
  computeGroup.position.copy(anchor13.point);

  const computeGeo = new THREE.BoxGeometry(0.18, 0.14, 0.14);
  const computeMat = new THREE.MeshStandardMaterial({
    color: 0x1a3154,
    roughness: 0.35,
    metalness: 0.45,
    emissive: 0x0a2538,
    emissiveIntensity: 0.5,
  });
  const computeMesh = new THREE.Mesh(computeGeo, computeMat);
  computeMesh.userData.partId = 13;
  computeGroup.add(computeMesh);

  const computeEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(computeGeo),
    new THREE.LineBasicMaterial({ color: 0x1fb5c9 })
  );
  computeGroup.add(computeEdges);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.014, 0.008),
    new THREE.MeshBasicMaterial({ color: 0x1fb5c9 })
  );
  ledStrip.position.set(0, 0.035, 0.072);
  ledStrip.userData.partId = 13;
  computeGroup.add(ledStrip);

  interiorGroup.add(computeGroup);

  // Pieza 14: Batería y sistema de energía
  const batteryGroup = new THREE.Group();
  batteryGroup.position.copy(anchor14.point);

  const batteryGeo = new THREE.BoxGeometry(0.24, 0.125, 0.19);
  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0x222938,
    roughness: 0.42,
    metalness: 0.38,
    emissive: 0x261a08,
    emissiveIntensity: 0.35,
  });
  const batteryMesh = new THREE.Mesh(batteryGeo, batteryMat);
  batteryMesh.userData.partId = 14;
  batteryGroup.add(batteryMesh);

  const batteryEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(batteryGeo),
    new THREE.LineBasicMaterial({ color: 0xe0a33a })
  );
  batteryGroup.add(batteryEdges);

  const bmsBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.244, 0.022, 0.194),
    new THREE.MeshStandardMaterial({
      color: 0xe0a33a,
      roughness: 0.35,
      metalness: 0.25,
      emissive: 0x704809,
      emissiveIntensity: 0.4,
    })
  );
  bmsBand.position.y = 0.03;
  bmsBand.userData.partId = 14;
  batteryGroup.add(bmsBand);

  interiorGroup.add(batteryGroup);

  // Ducto vertical de conexión entre energía (14) y cómputo (13)
  const dist = anchor13.point.y - anchor14.point.y;
  if (dist > 0.1) {
    const conduit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, dist, 12),
      new THREE.MeshStandardMaterial({
        color: 0x2c4a6e,
        roughness: 0.5,
        metalness: 0.4,
      })
    );
    conduit.position.set(
      (anchor13.point.x + anchor14.point.x) / 2,
      (anchor13.point.y + anchor14.point.y) / 2,
      (anchor13.point.z + anchor14.point.z) / 2
    );
    interiorGroup.add(conduit);
  }
}

function buildEmergencyButton() {
  emergencyButtonGroup.clear();

  const anchor15 = anchors.get(15);
  if (!anchor15) return;

  const btnRoot = new THREE.Group();
  btnRoot.position.copy(anchor15.point);

  // Alinear el eje +Y local hacia afuera de la parte posterior (-Z)
  const outDir = new THREE.Vector3(0, 0, -1);
  btnRoot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), outDir);

  // Base amarilla de seguridad
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.036, 0.014, 28),
    new THREE.MeshStandardMaterial({
      color: 0xe0a33a,
      roughness: 0.38,
      metalness: 0.1,
    })
  );
  collar.position.y = 0.002;
  collar.userData.partId = 15;
  btnRoot.add(collar);

  // Vástago
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.014, 20),
    new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: 0.5 })
  );
  stem.position.y = 0.014;
  stem.userData.partId = 15;
  btnRoot.add(stem);

  // Pulsador tipo hongo rojo
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.022, 0.018, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0xd92626,
      roughness: 0.26,
      metalness: 0.05,
      clearcoat: 0.5,
      emissive: 0x3b0505,
      emissiveIntensity: 0.35,
    })
  );
  cap.position.y = 0.025;
  cap.userData.partId = 15;
  btnRoot.add(cap);

  // Ajustar el ancla de la pieza 15 a la cara externa del botón rojo
  anchor15.point.addScaledVector(outDir, 0.028);

  emergencyButtonGroup.add(btnRoot);
}

/* ==========================================================================
   ETIQUETAS TÉCNICAS (DOM + SVG) Y PRUEBA DE OCLUSIÓN
   ========================================================================== */

const labelItems = new Map(); // id -> { part, btn, svgGroup, polyline, dot }

function initLabelElements() {
  labelsLayerEl.innerHTML = '';
  leaderSvgEl.innerHTML = '';
  labelItems.clear();

  for (const part of PARTS) {
    const isInternal = part.dir === 'inside';

    // Botón tarjeta de etiqueta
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

    // Grupo SVG con línea guía y punto ancla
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

// Vectores temporales reutilizados cada cuadro
const tmpProj = new THREE.Vector3();
const tmpCenterProj = new THREE.Vector3();
const tmpRayDir = new THREE.Vector3();
const occlusionRaycaster = new THREE.Raycaster();

function isAnchorOccluded(part, anchorPoint) {
  // Componentes internos (13 y 14) siempre se muestran con borde punteado
  if (part.dir === 'inside') return false;

  tmpRayDir.copy(anchorPoint).sub(camera.position);
  const distToAnchor = tmpRayDir.length();
  if (distToAnchor < 0.001) return false;
  tmpRayDir.divideScalar(distToAnchor);

  occlusionRaycaster.set(camera.position, tmpRayDir);
  occlusionRaycaster.near = 0.05;
  occlusionRaycaster.far = Math.max(0.06, distToAnchor - 0.035);

  const hits = occlusionRaycaster.intersectObjects(shellMeshes, false);
  return hits.length > 0;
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

  // Pasada 1: de arriba hacia abajo evitando encimes
  for (let i = 0; i < entries.length; i++) {
    const desiredTop = entries[i].ay - entries[i].h / 2;
    if (i === 0) {
      entries[i].y = Math.max(minY, desiredTop);
    } else {
      const prevBottom = entries[i - 1].y + entries[i - 1].h + effGap;
      entries[i].y = Math.max(desiredTop, prevBottom);
    }
  }

  // Pasada 2: ajustar dentro del límite inferior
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

  // Salvaguarda superior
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

  if (!state.labelsVisible) {
    for (const item of labelItems.values()) {
      item.btn.classList.add('is-hidden');
      item.svgGroup.classList.add('is-hidden');
    }
    return;
  }

  // Proyectar centro del robot para decidir columna izquierda / derecha
  tmpCenterProj.copy(robotCenter).project(camera);
  const robotScreenX = (tmpCenterProj.x * 0.5 + 0.5) * width;

  const leftCol = [];
  const rightCol = [];
  const mobilePins = [];

  for (const part of PARTS) {
    const item = labelItems.get(part.id);
    const anchor = anchors.get(part.id);
    if (!item || !anchor) continue;

    // Filtro por función activa
    if (state.activeFunction && !part.functions.includes(state.activeFunction)) {
      item.btn.classList.add('is-hidden');
      item.svgGroup.classList.add('is-hidden');
      continue;
    }

    // Proyectar ancla 3D a pantalla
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
    // Separación ligera entre pines numéricos en móvil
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

  // Escritorio: columnas izquierda y derecha con líneas guía SVG
  const cardWidth = width <= 900 ? 196 : 236;
  const sideMargin = width >= 1200 ? 28 : 16;
  const topMargin = state.activeFunction ? 118 : 82;
  const leftBottomLimit = Math.max(topMargin + 160, height - 190);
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

  // Ajustar ligeramente distancia en pantallas muy angostas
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

  shellMaterial.transparent = state.interiorEnabled;
  shellMaterial.opacity = state.interiorEnabled ? 0.25 : 1.0;
  shellMaterial.depthWrite = !state.interiorEnabled;
  shellMaterial.needsUpdate = true;

  interiorGroup.visible = state.interiorEnabled;

  // Actualizar sugerencia en ficha si la pieza seleccionada es interna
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

  // Poblar ficha bibliográfica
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

  // Posicionar halo pulsante en el ancla 3D
  const anchor = anchors.get(part.id);
  if (anchor) {
    haloGroup.position.copy(anchor.point);
    haloGroup.visible = true;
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

    // Al elegir una función se muestran las etiquetas de sus piezas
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

// Exponer API window.bb
window.bb = {
  ready: false,
  instant: false,
  setView,
  setLabels,
  setInterior,
  setAutoRotate,
  selectPart,
  selectFunction,
};

/* ==========================================================================
   INTERACCIÓN DIRECTA SOBRE EL MODELO 3D (CLIC SIN CONFLICTO CON ÓRBITA)
   ========================================================================== */

const pickRaycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownInfo = null;

canvasEl.addEventListener('pointerdown', (ev) => {
  pointerDownInfo = { x: ev.clientX, y: ev.clientY, time: performance.now() };
});

canvasEl.addEventListener('pointerup', (ev) => {
  if (!pointerDownInfo || !state.ready) return;
  const distMoved = Math.hypot(ev.clientX - pointerDownInfo.x, ev.clientY - pointerDownInfo.y);
  const elapsed = performance.now() - pointerDownInfo.time;
  pointerDownInfo = null;

  if (distMoved > 6 || elapsed > 500) return;

  const rect = canvasEl.getBoundingClientRect();
  pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

  pickRaycaster.setFromCamera(pointerNDC, camera);

  // 1. Verificar botón de parada de emergencia (pieza 15)
  const btnHits = pickRaycaster.intersectObjects(emergencyButtonGroup.children, true);
  if (btnHits.length > 0) {
    selectPart(15);
    return;
  }

  // 2. Verificar volúmenes internos si el modo Interior está activo
  if (state.interiorEnabled) {
    const intHits = pickRaycaster.intersectObjects(interiorGroup.children, true);
    for (const hit of intHits) {
      if (hit.object.userData.partId) {
        selectPart(hit.object.userData.partId);
        return;
      }
    }
  }

  // 3. Verificar clic sobre la carcasa -> seleccionar la pieza con ancla más cercana
  const shellHits = pickRaycaster.intersectObjects(shellMeshes, false);
  if (shellHits.length > 0) {
    const hitPoint = shellHits[0].point;
    let bestId = null;
    let bestDist = Infinity;

    for (const part of PARTS) {
      if (part.dir === 'inside' && !state.interiorEnabled) continue;
      if (state.activeFunction && !part.functions.includes(state.activeFunction)) continue;
      const anchor = anchors.get(part.id);
      if (!anchor) continue;
      const d = anchor.point.distanceTo(hitPoint);
      if (d < bestDist) {
        bestDist = d;
        bestId = part.id;
      }
    }

    if (bestId !== null) {
      selectPart(bestId);
    }
  } else if (state.selectedPartId !== null) {
    selectPart(null);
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

// Pantalla completa (Fullscreen API)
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

// Enlaces desde capítulos editoriales al visor 3D
for (const btn of document.querySelectorAll('[data-select-fn]')) {
  btn.addEventListener('click', () => {
    const code = btn.getAttribute('data-select-fn');
    selectFunction(code);
    stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

for (const row of document.querySelectorAll('[data-select-part]')) {
  const activateRow = () => {
    const id = Number(row.getAttribute('data-select-part'));
    const part = PARTS_BY_ID.get(id);
    if (!part) return;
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

// Índice lateral fijo: resaltar capítulo visible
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

function animate(now) {
  requestAnimationFrame(animate);

  if (camTransition) {
    const t = Math.min(1, (now - camTransition.startTime) / camTransition.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
    controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
    if (t >= 1) {
      camTransition = null;
    }
  }

  controls.update();

  // Animación del halo pulsante en la pieza seleccionada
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
   CARGA DEL MODELO GLB CON MESHOPTDECODER
   ========================================================================== */

function updateLoaderProgress(percent, statusText) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  loaderBarEl.style.width = `${clamped}%`;
  loaderPercentEl.textContent = `${clamped}%`;
  if (statusText) {
    loaderStatusEl.textContent = statusText;
  }
}

async function loadModel() {
  handleResize();
  initLabelElements();

  if (MeshoptDecoder.ready) {
    await MeshoptDecoder.ready;
  }

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  loader.load(
    'model/biblio-bot.glb',
    (gltf) => {
      updateLoaderProgress(96, 'Calculando anclajes técnicos…');

      robotRoot = gltf.scene;
      shellMeshes.length = 0;

      robotRoot.traverse((child) => {
        if (child.isMesh) {
          child.material = shellMaterial;
          child.castShadow = true;
          child.receiveShadow = true;
          shellMeshes.push(child);
        }
      });

      // Escalar a 1.35 m exactos y apoyar base en y = 0 centrada en x = 0, z = 0
      robotRoot.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(robotRoot);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const scaleFactor = rawSize.y > 0.001 ? TARGET_HEIGHT / rawSize.y : TARGET_HEIGHT / 1.9;
      robotRoot.scale.setScalar(scaleFactor);
      robotRoot.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(robotRoot);
      const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
      robotRoot.position.x -= scaledCenter.x;
      robotRoot.position.z -= scaledCenter.z;
      robotRoot.position.y -= scaledBox.min.y;
      robotRoot.updateMatrixWorld(true);

      scene.add(robotRoot);

      // Bounding box final escalado y alineado
      robotBox = new THREE.Box3().setFromObject(robotRoot);
      const finalSize = robotBox.getSize(new THREE.Vector3());
      robotCenter = robotBox.getCenter(new THREE.Vector3());

      // Calcular anclajes de las 15 piezas con Raycaster sobre la malla escalada
      anchors.clear();
      for (const part of PARTS) {
        const anchorData = computeSurfaceAnchor(part, robotBox, finalSize, robotCenter);
        anchors.set(part.id, anchorData);
      }

      // Construir volúmenes internos (13 y 14) y botón de emergencia (15)
      buildInternalVolumes();
      buildEmergencyButton();

      // Listo para interacción y pruebas
      state.ready = true;
      window.bb.ready = true;

      syncLabelStates();
      setView('perspectiva');
      renderOnce();

      updateLoaderProgress(100, 'Modelo listo');
      loaderOverlayEl.classList.add('is-hidden');
    },
    (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        const pct = (xhr.loaded / xhr.total) * 92;
        updateLoaderProgress(pct, 'Descargando modelo 3D…');
      } else if (xhr.loaded > 0) {
        const est = Math.min(90, Math.round((1 - Math.exp(-xhr.loaded / 400000)) * 90));
        updateLoaderProgress(est, 'Descargando modelo 3D…');
      }
    },
    () => {
      loaderStatusEl.textContent = 'No se pudo cargar el modelo 3D (model/biblio-bot.glb).';
      loaderPercentEl.textContent = 'Error';
    }
  );
}

loadModel();
requestAnimationFrame(animate);
