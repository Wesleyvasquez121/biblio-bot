import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeScreenTexture, makeLogoTexture } from './colorize.js';

/* ============================================================================
   TABLA GEOMÉTRICA DEL CUERPO (fuente: MEDIDAS_MALLA.md, alto total 1.35 m)
   Cada fila define la sección horizontal en metros: altura y, semiancho rx,
   espalda zBack (z_min), frente zFront (z_max), radios de esquina crF/crB y
   ligera curvatura frontal crownF (incluida dentro de zFront).
   ============================================================================ */

const BODY_RINGS = [
  // Transición inferior sobre el cuello de la base
  { y: 0.264, rx: 0.220, zBack: -0.210, zFront: 0.208, crF: 0.068, crB: 0.068, crownF: 0.008 },
  { y: 0.276, rx: 0.230, zBack: -0.221, zFront: 0.218, crF: 0.068, crB: 0.066, crownF: 0.008 },
  // Torso inferior (y = 0.288 .. 0.588)
  { y: 0.288, rx: 0.229, zBack: -0.220, zFront: 0.217, crF: 0.066, crB: 0.064, crownF: 0.008 },
  { y: 0.313, rx: 0.2265, zBack: -0.215, zFront: 0.214, crF: 0.064, crB: 0.062, crownF: 0.008 },
  { y: 0.338, rx: 0.224, zBack: -0.209, zFront: 0.208, crF: 0.062, crB: 0.060, crownF: 0.007 },
  { y: 0.363, rx: 0.2225, zBack: -0.203, zFront: 0.205, crF: 0.060, crB: 0.058, crownF: 0.007 },
  { y: 0.388, rx: 0.221, zBack: -0.201, zFront: 0.201, crF: 0.058, crB: 0.056, crownF: 0.006 },
  { y: 0.413, rx: 0.2185, zBack: -0.200, zFront: 0.197, crF: 0.056, crB: 0.055, crownF: 0.006 },
  { y: 0.438, rx: 0.2165, zBack: -0.200, zFront: 0.194, crF: 0.054, crB: 0.054, crownF: 0.005 },
  { y: 0.463, rx: 0.2145, zBack: -0.199, zFront: 0.189, crF: 0.052, crB: 0.052, crownF: 0.004 },
  { y: 0.488, rx: 0.213, zBack: -0.199, zFront: 0.186, crF: 0.050, crB: 0.050, crownF: 0.004 },
  { y: 0.512, rx: 0.211, zBack: -0.199, zFront: 0.181, crF: 0.048, crB: 0.048, crownF: 0.003 },
  { y: 0.537, rx: 0.209, zBack: -0.199, zFront: 0.179, crF: 0.046, crB: 0.046, crownF: 0.002 },
  { y: 0.562, rx: 0.208, zBack: -0.199, zFront: 0.168, crF: 0.044, crB: 0.045, crownF: 0.001 },
  { y: 0.588, rx: 0.2065, zBack: -0.199, zFront: 0.156, crF: 0.042, crB: 0.044, crownF: 0.0 },
  // Zona del compartimento (cavidad frontal recortada entre y = 0.600 y y = 0.822)
  { y: 0.600, rx: 0.2058, zBack: -0.198, zFront: 0.146, crF: 0.040, crB: 0.044, crownF: 0.0 },
  { y: 0.637, rx: 0.204, zBack: -0.198, zFront: 0.135, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.662, rx: 0.2025, zBack: -0.198, zFront: 0.131, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.688, rx: 0.2015, zBack: -0.196, zFront: 0.129, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.713, rx: 0.200, zBack: -0.196, zFront: 0.125, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.738, rx: 0.199, zBack: -0.195, zFront: 0.122, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.762, rx: 0.198, zBack: -0.190, zFront: 0.119, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.787, rx: 0.1975, zBack: -0.188, zFront: 0.115, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.812, rx: 0.197, zBack: -0.187, zFront: 0.111, crF: 0.038, crB: 0.044, crownF: 0.0 },
  { y: 0.822, rx: 0.1968, zBack: -0.187, zFront: 0.114, crF: 0.038, crB: 0.044, crownF: 0.0 },
  // Mentón saliente bajo la pantalla y zona del escáner QR (y = 0.838 .. 0.963)
  { y: 0.838, rx: 0.1965, zBack: -0.188, zFront: 0.128, crF: 0.036, crB: 0.044, crownF: 0.0 },
  { y: 0.863, rx: 0.196, zBack: -0.191, zFront: 0.173, crF: 0.034, crB: 0.044, crownF: 0.0 },
  { y: 0.887, rx: 0.1955, zBack: -0.189, zFront: 0.219, crF: 0.032, crB: 0.044, crownF: 0.0 },
  { y: 0.912, rx: 0.194, zBack: -0.187, zFront: 0.240, crF: 0.028, crB: 0.044, crownF: 0.0 },
  { y: 0.938, rx: 0.1925, zBack: -0.186, zFront: 0.248, crF: 0.026, crB: 0.044, crownF: 0.0 },
  { y: 0.963, rx: 0.1905, zBack: -0.187, zFront: 0.260, crF: 0.024, crB: 0.044, crownF: 0.0 },
  // Cuña inclinada de la pantalla (y = 0.988 .. 1.213, ~36.4° respecto a vertical)
  { y: 0.988, rx: 0.189, zBack: -0.190, zFront: 0.252, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.012, rx: 0.1875, zBack: -0.193, zFront: 0.234, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.038, rx: 0.1855, zBack: -0.195, zFront: 0.215, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.062, rx: 0.184, zBack: -0.196, zFront: 0.197, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.087, rx: 0.182, zBack: -0.197, zFront: 0.178, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.113, rx: 0.180, zBack: -0.198, zFront: 0.160, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.137, rx: 0.178, zBack: -0.198, zFront: 0.142, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.163, rx: 0.1765, zBack: -0.198, zFront: 0.123, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.188, rx: 0.175, zBack: -0.198, zFront: 0.104, crF: 0.024, crB: 0.044, crownF: 0.0 },
  { y: 1.213, rx: 0.1725, zBack: -0.198, zFront: 0.086, crF: 0.026, crB: 0.042, crownF: 0.0 },
  // Cabeza plana y más angosta (caja de esquinas redondeadas, y = 1.213 .. 1.295)
  { y: 1.224, rx: 0.162, zBack: -0.187, zFront: 0.056, crF: 0.032, crB: 0.038, crownF: 0.0 },
  { y: 1.238, rx: 0.1555, zBack: -0.180, zFront: 0.045, crF: 0.034, crB: 0.038, crownF: 0.0 },
  { y: 1.262, rx: 0.146, zBack: -0.172, zFront: 0.045, crF: 0.034, crB: 0.038, crownF: 0.0 },
  { y: 1.284, rx: 0.137, zBack: -0.166, zFront: 0.033, crF: 0.032, crB: 0.036, crownF: 0.0 },
  { y: 1.292, rx: 0.130, zBack: -0.160, zFront: 0.025, crF: 0.030, crB: 0.034, crownF: 0.0 },
  { y: 1.295, rx: 0.122, zBack: -0.154, zFront: 0.019, crF: 0.028, crB: 0.032, crownF: 0.0 },
];

// Conteo de segmentos por lado del rectángulo redondeado (104 vértices/anillo)
const SEG_FRONT = 24;
const SEG_CORNER = 8;
const SEG_SIDE = 14;
const SEG_BACK = 20;
const RING_VERTS = SEG_FRONT + SEG_CORNER * 4 + SEG_SIDE * 2 + SEG_BACK;

const COMP_Y_MIN = 0.600;
const COMP_Y_MAX = 0.822;
const COMP_Y_MID = 0.5 * (COMP_Y_MIN + COMP_Y_MAX); // 0.711 m
const COMP_HALF_CUT = 0.130;
const COMP_TILT = Math.atan2(0.142 - 0.111, COMP_Y_MAX - COMP_Y_MIN); // ~7.95°
const SCREEN_TILT = Math.atan2(0.252 - 0.086, 1.213 - 0.988); // ~36.42°

function sampleBodyRing(y) {
  if (y <= BODY_RINGS[0].y) return BODY_RINGS[0];
  const last = BODY_RINGS[BODY_RINGS.length - 1];
  if (y >= last.y) return last;

  for (let i = 0; i < BODY_RINGS.length - 1; i++) {
    const a = BODY_RINGS[i];
    const b = BODY_RINGS[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return {
        y,
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        zBack: THREE.MathUtils.lerp(a.zBack, b.zBack, t),
        zFront: THREE.MathUtils.lerp(a.zFront, b.zFront, t),
        crF: THREE.MathUtils.lerp(a.crF, b.crF, t),
        crB: THREE.MathUtils.lerp(a.crB, b.crB, t),
        crownF: THREE.MathUtils.lerp(a.crownF, b.crownF, t),
      };
    }
  }
  return last;
}

/**
 * Evalúa un punto (x, z) y su normal horizontal aproximada (nx, nz) en la
 * sección de rectángulo redondeado para un índice continuo idx en [0, RING_VERTS).
 * Recorrido antihorario visto desde +Y (+X en el frente) -> normales hacia fuera.
 */
function roundedRectRingEval(ring, rawIdx) {
  const idx = ((rawIdx % RING_VERTS) + RING_VERTS) % RING_VERTS;
  const rx = ring.rx;
  const zBack = ring.zBack;
  const crownF = ring.crownF || 0;
  const zFrontEdge = ring.zFront - crownF;
  const depth = Math.max(0.04, zFrontEdge - zBack);
  const maxR = Math.min(rx * 0.48, depth * 0.45);
  const crF = Math.min(ring.crF, maxR);
  const crB = Math.min(ring.crB, maxR);

  const fx = rx - crF;
  const bx = rx - crB;
  const czF = zFrontEdge - crF;
  const czB = zBack + crB;

  let cursor = 0;

  // 1. Cara frontal (+Z): x de -fx a +fx
  if (idx < cursor + SEG_FRONT) {
    const u = (idx - cursor) / SEG_FRONT;
    const t = u * 2 - 1; // [-1, 1]
    const x = t * fx;
    const z = zFrontEdge + crownF * 0.5 * (1 + Math.cos(Math.PI * t));
    const dzdx = fx > 1e-5 ? (-crownF * 0.5 * Math.PI * Math.sin(Math.PI * t)) / fx : 0;
    const len = Math.hypot(dzdx, 1);
    return { x, z, nx: -dzdx / len, nz: 1 / len };
  }
  cursor += SEG_FRONT;

  // 2. Esquina frontal derecha (+X, +Z)
  if (idx < cursor + SEG_CORNER) {
    const a = ((idx - cursor) / SEG_CORNER) * (Math.PI * 0.5);
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    return { x: fx + crF * sinA, z: czF + crF * cosA, nx: sinA, nz: cosA };
  }
  cursor += SEG_CORNER;

  // 3. Lado derecho (+X): z de czF a czB
  if (idx < cursor + SEG_SIDE) {
    const u = (idx - cursor) / SEG_SIDE;
    return { x: rx, z: THREE.MathUtils.lerp(czF, czB, u), nx: 1, nz: 0 };
  }
  cursor += SEG_SIDE;

  // 4. Esquina trasera derecha (+X, -Z)
  if (idx < cursor + SEG_CORNER) {
    const a = ((idx - cursor) / SEG_CORNER) * (Math.PI * 0.5);
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    return { x: bx + crB * cosA, z: czB - crB * sinA, nx: cosA, nz: -sinA };
  }
  cursor += SEG_CORNER;

  // 5. Espalda (-Z): x de +bx a -bx
  if (idx < cursor + SEG_BACK) {
    const u = (idx - cursor) / SEG_BACK;
    return { x: THREE.MathUtils.lerp(bx, -bx, u), z: zBack, nx: 0, nz: -1 };
  }
  cursor += SEG_BACK;

  // 6. Esquina trasera izquierda (-X, -Z)
  if (idx < cursor + SEG_CORNER) {
    const a = ((idx - cursor) / SEG_CORNER) * (Math.PI * 0.5);
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    return { x: -bx - crB * sinA, z: czB - crB * cosA, nx: -sinA, nz: -cosA };
  }
  cursor += SEG_CORNER;

  // 7. Lado izquierdo (-X): z de czB a czF
  if (idx < cursor + SEG_SIDE) {
    const u = (idx - cursor) / SEG_SIDE;
    return { x: -rx, z: THREE.MathUtils.lerp(czB, czF, u), nx: -1, nz: 0 };
  }
  cursor += SEG_SIDE;

  // 8. Esquina frontal izquierda (-X, +Z)
  const a = ((idx - cursor) / SEG_CORNER) * (Math.PI * 0.5);
  const sinA = Math.sin(a);
  const cosA = Math.cos(a);
  return { x: -fx - crF * cosA, z: czF + crF * sinA, nx: -cosA, nz: sinA };
}

/**
 * Construye el torso + cabeza como un LOFT (BufferGeometry propio) a partir de
 * BODY_RINGS, con normales suavizadas, hueco real del compartimento en el
 * frente y tapas planas separadas arriba (cabeza plana) y abajo.
 */
function createBodyLoftGeometry() {
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringCount = BODY_RINGS.length;
  const yMin = BODY_RINGS[0].y;
  const yMax = BODY_RINGS[ringCount - 1].y;
  const invSpanY = 1 / (yMax - yMin);

  // Anillos laterales del loft
  for (let i = 0; i < ringCount; i++) {
    const ring = BODY_RINGS[i];
    const v = (ring.y - yMin) * invSpanY;
    for (let j = 0; j < RING_VERTS; j++) {
      const p = roundedRectRingEval(ring, j);
      positions.push(p.x, ring.y, p.z);
      uvs.push(j / RING_VERTS, v);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    const r0 = BODY_RINGS[i];
    const r1 = BODY_RINGS[i + 1];
    const yMid = 0.5 * (r0.y + r1.y);
    const inCompY = yMid > COMP_Y_MIN && yMid < COMP_Y_MAX;

    for (let j = 0; j < RING_VERTS; j++) {
      const j2 = (j + 1) % RING_VERTS;

      // Recorte real de la boca del compartimento sobre la cara frontal
      if (inCompY && j < SEG_FRONT) {
        const pMid = roundedRectRingEval(r0, j + 0.5);
        if (Math.abs(pMid.x) < COMP_HALF_CUT) continue;
      }

      const a = i * RING_VERTS + j;
      const b = i * RING_VERTS + j2;
      const c = (i + 1) * RING_VERTS + j2;
      const d = (i + 1) * RING_VERTS + j;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Tapa inferior separada (normal -Y sin deformar los costados)
  const botRing = BODY_RINGS[0];
  const botCapStart = positions.length / 3;
  for (let j = 0; j < RING_VERTS; j++) {
    const p = roundedRectRingEval(botRing, j);
    positions.push(p.x, botRing.y, p.z);
    uvs.push(0.5 + p.x, 0.5 + p.z);
  }
  const botCenterIdx = positions.length / 3;
  positions.push(0, botRing.y, 0.5 * (botRing.zFront + botRing.zBack));
  uvs.push(0.5, 0.5);
  for (let j = 0; j < RING_VERTS; j++) {
    const j2 = (j + 1) % RING_VERTS;
    indices.push(botCenterIdx, botCapStart + j2, botCapStart + j);
  }

  // Tapa superior plana de la cabeza (normal +Y nítida bajo el LiDAR)
  const topRing = BODY_RINGS[ringCount - 1];
  const topCapStart = positions.length / 3;
  for (let j = 0; j < RING_VERTS; j++) {
    const p = roundedRectRingEval(topRing, j);
    positions.push(p.x, topRing.y, p.z);
    uvs.push(0.5 + p.x, 0.5 + p.z);
  }
  const topCenterIdx = positions.length / 3;
  positions.push(0, topRing.y, 0.5 * (topRing.zFront + topRing.zBack));
  uvs.push(0.5, 0.5);
  for (let j = 0; j < RING_VERTS; j++) {
    const j2 = (j + 1) % RING_VERTS;
    indices.push(topCenterIdx, topCapStart + j, topCapStart + j2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Construye un panel adherido a la superficie del loft en coordenadas (s, y),
 * donde s ∈ [0, 1) recorre el perímetro en el mismo sentido que BODY_RINGS.
 */
function createLoftPanelGeometry({
  yMin,
  yMax,
  sStartFn,
  sEndFn,
  offset = 0.0022,
  tuck = -0.0018,
  uSegs = 16,
  vSegs = 14,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    const ring = sampleBodyRing(y);
    const s0 = sStartFn(v);
    const s1 = sEndFn(v);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = THREE.MathUtils.lerp(s0, s1, u);
      const p = roundedRectRingEval(ring, s * RING_VERTS);
      const isBorder = iv === 0 || iv === vSegs || iu === 0 || iu === uSegs;
      const d = isBorder ? tuck : offset;
      positions.push(p.x + p.nx * d, y, p.z + p.nz * d);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw - 0.0005, hh - 0.0005);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function makeRoundedFrameShape(outerW, outerH, outerR, innerW, innerH, innerR) {
  const shape = makeRoundedRectShape(outerW, outerH, outerR);
  const hw = innerW / 2;
  const hh = innerH / 2;
  const r = Math.min(innerR, hw - 0.0005, hh - 0.0005);
  const hole = new THREE.Path();
  hole.moveTo(-hw + r, -hh);
  hole.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  hole.lineTo(-hw, hh - r);
  hole.quadraticCurveTo(-hw, hh, -hw + r, hh);
  hole.lineTo(hw - r, hh);
  hole.quadraticCurveTo(hw, hh, hw, hh - r);
  hole.lineTo(hw, -hh + r);
  hole.quadraticCurveTo(hw, -hh, hw - r, -hh);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

/**
 * Curva cerrada 3D de rectángulo redondeado en el plano XY (z = zOffset)
 * para la tira LED cian continua alrededor del marco del compartimento.
 */
function makeRoundedRectLoopCurve(width, height, radius, zOffset = 0) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw - 0.002, hh - 0.002);
  const pts = [];

  const corners = [
    { cx: hw - r, cy: -hh + r, a0: -Math.PI / 2, a1: 0 },
    { cx: hw - r, cy: hh - r, a0: 0, a1: Math.PI / 2 },
    { cx: -hw + r, cy: hh - r, a0: Math.PI / 2, a1: Math.PI },
    { cx: -hw + r, cy: -hh + r, a0: Math.PI, a1: Math.PI * 1.5 },
  ];

  const arcSteps = 8;
  for (const corner of corners) {
    for (let k = 0; k <= arcSteps; k++) {
      const a = THREE.MathUtils.lerp(corner.a0, corner.a1, k / arcSteps);
      pts.push(new THREE.Vector3(corner.cx + Math.cos(a) * r, corner.cy + Math.sin(a) * r, zOffset));
    }
  }

  return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.1);
}

/**
 * Portada del libro grande azul marino "El mundo de la ciencia" con patrón
 * de constelación/red estelar en la parte inferior (fiel a referencia_foto.webp).
 */
function makeScienceBookCoverTexture() {
  const w = 320;
  const h = 448;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Fondo azul marino profundo con gradiente sutil
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#102850');
  bg.addColorStop(0.55, '#17386B');
  bg.addColorStop(1, '#0C1E3D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Resplandor nebular azul-cian en la zona de la constelación
  const glow = ctx.createRadialGradient(160, 305, 8, 160, 305, 138);
  glow.addColorStop(0, 'rgba(92, 198, 240, 0.34)');
  glow.addColorStop(0.55, 'rgba(42, 118, 188, 0.16)');
  glow.addColorStop(1, 'rgba(12, 30, 61, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 150, w, 298);

  // Polvo estelar tenue
  ctx.fillStyle = 'rgba(220, 238, 255, 0.45)';
  const dust = [
    [38, 210, 1.1], [274, 224, 1.2], [52, 370, 1.0], [268, 360, 1.3],
    [118, 215, 0.9], [212, 206, 1.1], [86, 405, 1.2], [234, 412, 1.0],
    [164, 195, 1.1], [44, 296, 1.0], [282, 292, 1.1], [148, 418, 1.2],
  ];
  for (const [dx, dy, dr] of dust) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Red de constelación (nodos y conexiones)
  const nodes = [
    [160, 302, 4.2],
    [114, 260, 3.0],
    [208, 256, 3.2],
    [90, 314, 2.8],
    [232, 318, 2.9],
    [126, 360, 3.1],
    [198, 362, 3.0],
    [160, 228, 2.6],
    [64, 266, 2.1],
    [256, 268, 2.2],
    [160, 396, 2.4],
    [82, 368, 2.0],
    [244, 372, 2.1],
    [142, 286, 2.0],
    [184, 326, 2.2],
  ];
  const edges = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 13], [0, 14],
    [1, 7], [2, 7], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6], [1, 2],
    [1, 8], [3, 8], [2, 9], [4, 9], [5, 10], [6, 10], [3, 11], [5, 11],
    [4, 12], [6, 12], [13, 1], [13, 7], [14, 4], [14, 6],
  ];

  ctx.strokeStyle = 'rgba(186, 224, 252, 0.42)';
  ctx.lineWidth = 1.25;
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(nodes[a][0], nodes[a][1]);
    ctx.lineTo(nodes[b][0], nodes[b][1]);
    ctx.stroke();
  }

  // Líneas radiales muy finas desde el núcleo
  ctx.strokeStyle = 'rgba(128, 212, 248, 0.22)';
  ctx.lineWidth = 0.9;
  for (let k = 0; k < 14; k++) {
    const ang = (k / 14) * Math.PI * 2 + 0.12;
    const rLen = 78 + (k % 3) * 24;
    ctx.beginPath();
    ctx.moveTo(160, 302);
    ctx.lineTo(160 + Math.cos(ang) * rLen, 302 + Math.sin(ang) * rLen);
    ctx.stroke();
  }

  for (const [nx, ny, nr] of nodes) {
    ctx.fillStyle = 'rgba(135, 220, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(nx, ny, nr * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EAF6FF';
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Marco editorial sutil y título "El mundo de la ciencia"
  ctx.strokeStyle = 'rgba(210, 228, 248, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 16, w - 28, h - 32);

  ctx.fillStyle = '#EEF5FC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 36px Georgia, "Times New Roman", serif';
  ctx.fillText('El mundo', w / 2, 86);
  ctx.font = '500 32px Georgia, "Times New Roman", serif';
  ctx.fillText('de la ciencia', w / 2, 128);

  ctx.strokeStyle = 'rgba(180, 214, 246, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(96, 158);
  ctx.lineTo(224, 158);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Textura de lomo para los libros delgados de pie (verde oliva con franja
 * amarilla, amarillo mostaza y rojo), con etiqueta bibliotecaria inferior.
 */
function makeBookSpineTexture({ baseHex, stripeHex = null, bandHex = '#E5D39A', code = '500' }) {
  const w = 96;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Sombreado cilíndrico suave en los bordes del lomo
  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.22)');
  shade.addColorStop(0.22, 'rgba(255,255,255,0.08)');
  shade.addColorStop(0.8, 'rgba(0,0,0,0.03)');
  shade.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  // Franja vertical amarilla característica del libro verde oliva
  if (stripeHex) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(w * 0.24, 22, w * 0.52, h - 108);
    ctx.fillStyle = baseHex;
    ctx.fillRect(w * 0.36, 46, w * 0.28, h - 168);
  }

  // Bandas horizontales finas de encuadernación
  ctx.fillStyle = bandHex;
  ctx.fillRect(10, 34, w - 20, 6);
  ctx.fillRect(10, 50, w - 20, 3);
  ctx.fillRect(10, h - 98, w - 20, 4);

  // Etiqueta blanca de clasificación bibliotecaria abajo
  ctx.fillStyle = '#F2F4F7';
  ctx.fillRect(16, h - 74, w - 32, 42);
  ctx.fillStyle = '#2B313A';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, w / 2, h - 53);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function baseSurfacePointAndQuat(r, y, theta) {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const pos = new THREE.Vector3(r * sinT, y, r * cosT);
  const normal = new THREE.Vector3(sinT, 0, cosT).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  return { pos, normal, quat };
}

function tagPart(group, partId, { anchor, normal, explode, isShell = false }) {
  group.userData = {
    partId,
    anchor: anchor.clone(),
    normal: normal.clone().normalize(),
    explode: explode.clone(),
    isShell,
  };
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.partId = partId;
      if (isShell) child.userData.isShell = true;
    }
  });
}

function makeSolidMesh(geometry, material, { castShadow = true, receiveShadow = true } = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

export function buildBiblioBot() {
  const root = new THREE.Group();
  root.name = 'biblio-bot-procedural';
  const parts = new Map();

  /* --------------------------------------------------------------------------
     MATERIALES PBR COMPARTIDOS
     Separación estricta entre materiales de carcasa (isShell -> transparentes
     en modo Interior) y materiales funcionales (siempre opacos).
     -------------------------------------------------------------------------- */
  const shellPearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2f4f7,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });
  const shellSideGreyMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0d6df,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
  });
  const shellBaseGreyMat = new THREE.MeshStandardMaterial({
    color: 0xbcc4cf,
    roughness: 0.46,
    metalness: 0.08,
  });
  const shellSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x2a3039,
    roughness: 0.54,
    metalness: 0.14,
  });
  const logoMat = new THREE.MeshStandardMaterial({
    map: makeLogoTexture(),
    transparent: true,
    depthWrite: false,
    roughness: 0.42,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Materiales funcionales compartidos (no se vuelven translúcidos en Interior)
  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x10141b,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 0.88,
    clearcoatRoughness: 0.08,
  });
  const satinBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1a2029,
    roughness: 0.46,
    metalness: 0.16,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    roughness: 0.86,
    metalness: 0.04,
  });
  const metalRimMat = new THREE.MeshStandardMaterial({
    color: 0x677487,
    roughness: 0.32,
    metalness: 0.68,
  });
  const trimGreyMat = new THREE.MeshStandardMaterial({
    color: 0xc2c9d4,
    roughness: 0.48,
    metalness: 0.08,
  });
  const cyanEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x2fd0eb,
    emissive: 0x29c6e0,
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.04,
  });
  const frameWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ebf2,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.32,
    clearcoatRoughness: 0.22,
  });
  const interiorGreyMat = new THREE.MeshStandardMaterial({
    color: 0x5c6470,
    roughness: 0.58,
    metalness: 0.06,
  });
  const trayGreyMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3af,
    roughness: 0.46,
    metalness: 0.08,
  });
  const trayPadMat = new THREE.MeshStandardMaterial({
    color: 0x2b313a,
    roughness: 0.86,
    metalness: 0.02,
  });

  const screenDisplayMat = new THREE.MeshBasicMaterial({
    map: makeScreenTexture(),
    toneMapped: false,
  });

  /* --------------------------------------------------------------------------
     PIEZA 12: Base motriz con tracción diferencial (LatheGeometry, y = 0..0.264)
     Medidas de tabla: base circular Ø≈0.56 m (r=0.280 en y=0.062, r=0.278 en
     y=0.088..0.138, r=0.276 en y=0.163..0.188, r=0.273 en y=0.213, r=0.259 en
     y=0.238, r=0.238 en y=0.263).
     -------------------------------------------------------------------------- */
  const baseGroup = new THREE.Group();
  baseGroup.name = 'part-12-base';

  // Faldón inferior grafito (y = 0.030 .. 0.088)
  const skirtProfile = [
    new THREE.Vector2(0, 0.030),
    new THREE.Vector2(0.258, 0.030),
    new THREE.Vector2(0.268, 0.038),
    new THREE.Vector2(0.280, 0.062),
    new THREE.Vector2(0.278, 0.085),
    new THREE.Vector2(0.270, 0.088),
    new THREE.Vector2(0, 0.088),
  ];
  const skirtMesh = makeSolidMesh(new THREE.LatheGeometry(skirtProfile, 64), shellSkirtMat);
  skirtMesh.userData.isShell = true;
  baseGroup.add(skirtMesh);

  // Banda intermedia gris claro (y = 0.086 .. 0.138)
  const midBandProfile = [
    new THREE.Vector2(0.270, 0.086),
    new THREE.Vector2(0.278, 0.089),
    new THREE.Vector2(0.2785, 0.113),
    new THREE.Vector2(0.2775, 0.136),
    new THREE.Vector2(0.272, 0.139),
  ];
  const midBandMesh = makeSolidMesh(new THREE.LatheGeometry(midBandProfile, 64), shellBaseGreyMat);
  midBandMesh.userData.isShell = true;
  baseGroup.add(midBandMesh);

  // Ranura de separación sutil entre banda gris y banda superior
  const seamRingMesh = makeSolidMesh(
    new THREE.CylinderGeometry(0.274, 0.274, 0.004, 64),
    shellSkirtMat,
    { castShadow: false }
  );
  seamRingMesh.position.y = 0.138;
  seamRingMesh.userData.isShell = true;
  baseGroup.add(seamRingMesh);

  // Banda superior blanco perla con sensores (y = 0.138 .. 0.214)
  const upperBandProfile = [
    new THREE.Vector2(0.272, 0.139),
    new THREE.Vector2(0.276, 0.144),
    new THREE.Vector2(0.2755, 0.163),
    new THREE.Vector2(0.276, 0.188),
    new THREE.Vector2(0.273, 0.213),
    new THREE.Vector2(0.264, 0.228),
  ];
  const upperBandMesh = makeSolidMesh(new THREE.LatheGeometry(upperBandProfile, 64), shellPearlMat);
  upperBandMesh.userData.isShell = true;
  baseGroup.add(upperBandMesh);

  // Hombro superior redondeado en gris claro (y = 0.226 .. 0.258)
  const topDeckProfile = [
    new THREE.Vector2(0.264, 0.226),
    new THREE.Vector2(0.259, 0.238),
    new THREE.Vector2(0.244, 0.252),
    new THREE.Vector2(0.226, 0.257),
    new THREE.Vector2(0, 0.257),
  ];
  const topDeckMesh = makeSolidMesh(new THREE.LatheGeometry(topDeckProfile, 64), shellBaseGreyMat);
  topDeckMesh.userData.isShell = true;
  baseGroup.add(topDeckMesh);

  // Cuello oscuro hundido entre base y torso (y = 0.254 .. 0.268)
  const neckMesh = makeSolidMesh(
    new THREE.CylinderGeometry(0.214, 0.224, 0.016, 56),
    shellSkirtMat,
    { castShadow: false }
  );
  neckMesh.position.y = 0.261;
  neckMesh.userData.isShell = true;
  baseGroup.add(neckMesh);

  // Chasis interno y tren motriz (2 ruedas motrices con dibujo + 2 ruedas locas)
  const chassisPlate = makeSolidMesh(
    new THREE.CylinderGeometry(0.235, 0.235, 0.012, 40),
    satinBlackMat
  );
  chassisPlate.position.y = 0.068;
  baseGroup.add(chassisPlate);

  const driveTireGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.036, 32);
  const driveHubGeo = new THREE.CylinderGeometry(0.023, 0.023, 0.038, 22);
  const treadRingGeo = new THREE.TorusGeometry(0.043, 0.0026, 8, 28);
  for (const side of [-1, 1]) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(side * 0.222, 0.044, -0.008);
    const tire = makeSolidMesh(driveTireGeo, rubberMat);
    tire.rotation.z = Math.PI / 2;
    wheelGroup.add(tire);
    const hub = makeSolidMesh(driveHubGeo, metalRimMat, { castShadow: false });
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);
    for (const tx of [-0.010, 0, 0.010]) {
      const tread = makeSolidMesh(treadRingGeo, satinBlackMat, { castShadow: false });
      tread.rotation.y = Math.PI / 2;
      tread.position.x = tx;
      wheelGroup.add(tread);
    }
    baseGroup.add(wheelGroup);
  }

  const casterWheelGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.020, 22);
  const casterBracketGeo = new THREE.CylinderGeometry(0.015, 0.019, 0.024, 16);
  for (const [cx, cz] of [[0, 0.205], [0, -0.205], [-0.145, 0.148], [0.145, 0.148]]) {
    const caster = new THREE.Group();
    caster.position.set(cx, 0.022, cz);
    const cw = makeSolidMesh(casterWheelGeo, rubberMat);
    cw.rotation.z = Math.PI / 2;
    caster.add(cw);
    const cb = makeSolidMesh(casterBracketGeo, metalRimMat, { castShadow: false });
    cb.position.y = 0.021;
    caster.add(cb);
    baseGroup.add(caster);
  }

  tagPart(baseGroup, 12, {
    anchor: new THREE.Vector3(-0.232, 0.115, 0.154),
    normal: new THREE.Vector3(-0.83, 0.05, 0.55),
    explode: new THREE.Vector3(0, -0.15, 0),
  });
  parts.set(12, baseGroup);
  root.add(baseGroup);

  /* --------------------------------------------------------------------------
     PIEZA 10: Sensores ultrasónicos e infrarrojos
     8 sensores circulares negros con aro cian + 2 sensores ovalados dobles
     sobre la banda superior de la base (y = 0.174, r = 0.276).
     -------------------------------------------------------------------------- */
  const proxGroup = new THREE.Group();
  proxGroup.name = 'part-10-proximity-sensors';

  const circBezelGeo = new THREE.CylinderGeometry(0.0185, 0.0205, 0.009, 26);
  const circRingGeo = new THREE.TorusGeometry(0.0135, 0.0025, 10, 26);
  const circLensGeo = new THREE.CylinderGeometry(0.0102, 0.0102, 0.011, 22);

  // 8 sensores circulares (frente, laterales delanteros, costados y atrás)
  const circularAngles = [0.175, -0.175, 1.08, -1.08, 1.66, -1.66, 2.86, -2.86];
  for (const theta of circularAngles) {
    const { pos, quat } = baseSurfacePointAndQuat(0.2755, 0.174, theta);
    const sensor = new THREE.Group();
    sensor.position.copy(pos);
    sensor.quaternion.copy(quat);

    const bezel = makeSolidMesh(circBezelGeo, satinBlackMat, { castShadow: false });
    bezel.rotation.x = Math.PI / 2;
    sensor.add(bezel);

    const ring = new THREE.Mesh(circRingGeo, cyanEmissiveMat);
    ring.position.z = 0.0044;
    sensor.add(ring);

    const lens = makeSolidMesh(circLensGeo, glossBlackMat, { castShadow: false });
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.0012;
    sensor.add(lens);

    proxGroup.add(sensor);
  }

  // 2 sensores ovalados dobles frontales-laterales (θ = ±0.60 rad)
  const ovalShape = makeRoundedRectShape(0.068, 0.028, 0.014);
  const ovalHousingGeo = new THREE.ExtrudeGeometry(ovalShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 16,
  });
  ovalHousingGeo.translate(0, 0, -0.004);
  const innerOvalLensGeo = new THREE.CylinderGeometry(0.0086, 0.0096, 0.008, 20);
  const innerOvalRimGeo = new THREE.TorusGeometry(0.0098, 0.0014, 8, 22);

  for (const theta of [0.60, -0.60]) {
    const { pos, quat } = baseSurfacePointAndQuat(0.2755, 0.174, theta);
    const oval = new THREE.Group();
    oval.position.copy(pos);
    oval.quaternion.copy(quat);

    const housing = makeSolidMesh(ovalHousingGeo, satinBlackMat, { castShadow: false });
    oval.add(housing);

    for (const lx of [-0.016, 0.016]) {
      const subLens = makeSolidMesh(innerOvalLensGeo, glossBlackMat, { castShadow: false });
      subLens.rotation.x = Math.PI / 2;
      subLens.position.set(lx, 0, 0.0045);
      oval.add(subLens);

      const subRim = makeSolidMesh(innerOvalRimGeo, metalRimMat, { castShadow: false });
      subRim.position.set(lx, 0, 0.0076);
      oval.add(subRim);
    }

    proxGroup.add(oval);
  }

  tagPart(proxGroup, 10, {
    anchor: new THREE.Vector3(0.158, 0.174, 0.233),
    normal: new THREE.Vector3(0.56, 0.08, 0.82),
    explode: new THREE.Vector3(0, 0.02, 0.16),
  });
  parts.set(10, proxGroup);
  root.add(proxGroup);

  /* --------------------------------------------------------------------------
     PIEZA 11: Sensores de detección de desniveles (3 luces cian rectangulares)
     -------------------------------------------------------------------------- */
  const cliffGroup = new THREE.Group();
  cliffGroup.name = 'part-11-cliff-sensors';

  const cliffPodShape = makeRoundedRectShape(0.062, 0.028, 0.008);
  const cliffPodGeo = new THREE.ExtrudeGeometry(cliffPodShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 10,
  });
  cliffPodGeo.translate(0, 0, -0.006);
  const cliffLightGeo = new RoundedBoxGeometry(0.036, 0.010, 0.006, 2, 0.003);

  for (const theta of [0, 0.56, -0.56]) {
    const { pos, quat } = baseSurfacePointAndQuat(0.277, 0.058, theta);
    const cliff = new THREE.Group();
    cliff.position.copy(pos);
    cliff.quaternion.copy(quat);

    const pod = makeSolidMesh(cliffPodGeo, glossBlackMat, { castShadow: false });
    cliff.add(pod);

    const lightBar = new THREE.Mesh(cliffLightGeo, cyanEmissiveMat);
    lightBar.position.z = 0.0088;
    cliff.add(lightBar);

    cliffGroup.add(cliff);
  }

  tagPart(cliffGroup, 11, {
    anchor: new THREE.Vector3(0, 0.058, 0.289),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0, -0.09, 0.20),
  });
  parts.set(11, cliffGroup);
  root.add(cliffGroup);

  /* --------------------------------------------------------------------------
     PIEZA 9: Carcasa / cuerpo principal (LOFT + paneles laterales + logo)
     -------------------------------------------------------------------------- */
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'part-9-shell';

  const torsoMesh = makeSolidMesh(createBodyLoftGeometry(), shellPearlMat);
  bodyGroup.add(torsoMesh);

  // Paneles laterales gris claro con corte diagonal ascendente (como en la foto)
  const rightSidePanelGeo = createLoftPanelGeometry({
    yMin: 0.270,
    yMax: 0.560,
    sStartFn: (v) => THREE.MathUtils.lerp(0.228, 0.390, Math.pow(v, 0.88)),
    sEndFn: (v) => THREE.MathUtils.lerp(0.486, 0.468, v),
    offset: 0.0022,
    tuck: -0.0018,
    uSegs: 16,
    vSegs: 16,
  });
  bodyGroup.add(makeSolidMesh(rightSidePanelGeo, shellSideGreyMat));

  const leftSidePanelGeo = createLoftPanelGeometry({
    yMin: 0.270,
    yMax: 0.560,
    sStartFn: (v) => THREE.MathUtils.lerp(0.745, 0.763, v),
    sEndFn: (v) => THREE.MathUtils.lerp(1.003, 0.841, Math.pow(v, 0.88)),
    offset: 0.0022,
    tuck: -0.0018,
    uSegs: 16,
    vSegs: 16,
  });
  bodyGroup.add(makeSolidMesh(leftSidePanelGeo, shellSideGreyMat));

  // Compuerta técnica posterior sutil en gris claro (coincide con malla_espalda.png)
  const rearHatchGeo = createLoftPanelGeometry({
    yMin: 0.752,
    yMax: 0.838,
    sStartFn: () => 0.556,
    sEndFn: () => 0.675,
    offset: 0.0020,
    tuck: -0.0016,
    uSegs: 12,
    vSegs: 8,
  });
  bodyGroup.add(makeSolidMesh(rearHatchGeo, shellSideGreyMat, { castShadow: false }));

  // Logotipo frontal plano a y ≈ 0.375 m siguiendo la inclinación frontal del torso
  const logoY = 0.375;
  const logoRingA = sampleBodyRing(logoY - 0.03);
  const logoRingB = sampleBodyRing(logoY + 0.03);
  const logoTilt = Math.atan2(logoRingA.zFront - logoRingB.zFront, 0.06);
  const logoZ = sampleBodyRing(logoY).zFront;
  const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.255, 0.128), logoMat);
  logoMesh.name = 'biblio-logo-decal';
  logoMesh.position.set(0, logoY, logoZ + 0.0045);
  logoMesh.rotation.x = -logoTilt;
  bodyGroup.add(logoMesh);

  tagPart(bodyGroup, 9, {
    anchor: new THREE.Vector3(-0.188, 0.460, 0.145),
    normal: new THREE.Vector3(-0.68, 0, 0.73),
    explode: new THREE.Vector3(0, 0.04, -0.14),
    isShell: true,
  });
  parts.set(9, bodyGroup);
  root.add(bodyGroup);

  /* --------------------------------------------------------------------------
     PIEZA 7: Compartimento / bandeja segura + libros fieles a la foto
     Cavidad real (y = 0.600 .. 0.822, fondo en z = -0.040 m según tabla).
     -------------------------------------------------------------------------- */
  const compGroup = new THREE.Group();
  compGroup.name = 'part-7-compartment';

  // Paredes interiores de la cavidad (z: -0.042 .. +0.112)
  const linerShape = makeRoundedFrameShape(0.274, 0.238, 0.030, 0.250, 0.214, 0.024);
  const linerGeo = new THREE.ExtrudeGeometry(linerShape, {
    depth: 0.154,
    bevelEnabled: false,
    curveSegments: 16,
  });
  const linerMesh = makeSolidMesh(linerGeo, interiorGreyMat);
  linerMesh.position.set(0, COMP_Y_MID, -0.042);
  compGroup.add(linerMesh);

  // Pared del fondo en z = -0.040 m (coincide con z_frente_centro = -0.039 m)
  const backWallMesh = makeSolidMesh(
    new RoundedBoxGeometry(0.264, 0.230, 0.016, 2, 0.005),
    interiorGreyMat
  );
  backWallMesh.position.set(0, COMP_Y_MID, -0.046);
  compGroup.add(backWallMesh);

  // Bandeja segura con bordes elevados redondeados y tapete antideslizante
  const trayCenterZ = 0.038;
  const trayBottom = makeSolidMesh(
    new RoundedBoxGeometry(0.236, 0.014, 0.150, 3, 0.005),
    trayGreyMat
  );
  trayBottom.position.set(0, 0.611, trayCenterZ);
  compGroup.add(trayBottom);

  const trayPad = makeSolidMesh(
    new RoundedBoxGeometry(0.214, 0.004, 0.132, 2, 0.002),
    trayPadMat,
    { castShadow: false }
  );
  trayPad.position.set(0, 0.619, trayCenterZ);
  compGroup.add(trayPad);

  const trayRimShape = makeRoundedFrameShape(0.238, 0.152, 0.022, 0.218, 0.132, 0.016);
  const trayRimGeo = new THREE.ExtrudeGeometry(trayRimShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0022,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const trayRim = makeSolidMesh(trayRimGeo, trayGreyMat);
  trayRim.rotation.x = -Math.PI / 2;
  trayRim.position.set(0, 0.616, trayCenterZ);
  compGroup.add(trayRim);

  // Libros fieles a referencia_foto.webp (frente en z ≈ +0.112 m)
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xf0eadb,
    roughness: 0.80,
    metalness: 0.0,
  });

  function createStandingSpineBook({ width, height, depth, baseHex, stripeHex = null, bandHex, code }) {
    const book = new THREE.Group();
    const coverColor = new THREE.Color(baseHex);
    const coverMat = new THREE.MeshStandardMaterial({
      color: coverColor,
      roughness: 0.56,
      metalness: 0.04,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      map: makeBookSpineTexture({ baseHex, stripeHex, bandHex, code }),
      roughness: 0.52,
      metalness: 0.04,
    });

    // [+X, -X, +Y (páginas arriba), -Y, +Z (lomo frontal), -Z (páginas atrás)]
    const mats = [coverMat, coverMat, pagesMat, coverMat, spineMat, pagesMat];
    const body = makeSolidMesh(new THREE.BoxGeometry(width, height, depth), mats);
    body.position.y = height / 2;
    book.add(body);

    // Tapa lateral sutil para relieve de encuadernación
    const boardGeo = new THREE.BoxGeometry(0.0022, height + 0.003, depth + 0.003);
    for (const sx of [-1, 1]) {
      const board = makeSolidMesh(boardGeo, coverMat, { castShadow: false });
      board.position.set(sx * (width / 2 - 0.0005), height / 2, 0);
      book.add(board);
    }

    return book;
  }

  const booksBaseY = 0.621;

  // 1. Libro verde oliva con franja amarilla (izquierda, lomo al frente)
  const bookOlive = createStandingSpineBook({
    width: 0.025,
    height: 0.144,
    depth: 0.110,
    baseHex: '#5E7031',
    stripeHex: '#C9C44B',
    bandHex: '#DDD57A',
    code: '570',
  });
  bookOlive.position.set(-0.088, booksBaseY, 0.052);
  compGroup.add(bookOlive);

  // 2. Libro amarillo mostaza delgado (segundo desde la izquierda)
  const bookMustard = createStandingSpineBook({
    width: 0.015,
    height: 0.147,
    depth: 0.108,
    baseHex: '#D1A032',
    bandHex: '#8C6214',
    code: '530',
  });
  bookMustard.position.set(-0.067, booksBaseY, 0.054);
  compGroup.add(bookMustard);

  // 3. Libro rojo ladrillo (tercero desde la izquierda)
  const bookRed = createStandingSpineBook({
    width: 0.022,
    height: 0.150,
    depth: 0.110,
    baseHex: '#A62D27',
    bandHex: '#E8CFA0',
    code: '510',
  });
  bookRed.position.set(-0.048, booksBaseY, 0.054);
  compGroup.add(bookRed);

  // 4. Libro grande azul marino DE FRENTE con portada "El mundo de la ciencia"
  const scienceBookGroup = new THREE.Group();
  const navyCoverMat = new THREE.MeshStandardMaterial({
    color: 0x132d58,
    roughness: 0.50,
    metalness: 0.06,
  });
  const scienceFrontMat = new THREE.MeshStandardMaterial({
    map: makeScienceBookCoverTexture(),
    roughness: 0.42,
    metalness: 0.06,
  });
  const scienceSpineMat = new THREE.MeshStandardMaterial({
    map: makeBookSpineTexture({
      baseHex: '#132D58',
      bandHex: '#A8C8EC',
      code: '500',
    }),
    roughness: 0.48,
    metalness: 0.06,
  });

  const sciW = 0.112;
  const sciH = 0.152;
  const sciD = 0.026;
  // [+X páginas, -X lomo azul, +Y páginas, -Y tapa, +Z portada frontal, -Z contratapa]
  const sciMats = [pagesMat, scienceSpineMat, pagesMat, navyCoverMat, scienceFrontMat, navyCoverMat];
  const sciBody = makeSolidMesh(new THREE.BoxGeometry(sciW, sciH, sciD), sciMats);
  sciBody.position.y = sciH / 2;
  scienceBookGroup.add(sciBody);

  // Ligero saliente de las tapas delantera y trasera sobre el bloque de hojas
  const sciCoverLip = makeSolidMesh(
    new THREE.BoxGeometry(sciW + 0.002, sciH + 0.003, 0.0025),
    navyCoverMat,
    { castShadow: false }
  );
  sciCoverLip.position.set(0, sciH / 2, -sciD / 2 - 0.0006);
  scienceBookGroup.add(sciCoverLip);

  scienceBookGroup.position.set(0.024, booksBaseY, 0.098);
  compGroup.add(scienceBookGroup);

  tagPart(compGroup, 7, {
    anchor: new THREE.Vector3(0, 0.700, 0.115),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0, 0, 0.20),
  });
  parts.set(7, compGroup);
  root.add(compGroup);

  /* --------------------------------------------------------------------------
     PIEZA 8: Antenas RFID + Marco del compartimento con TIRA LED CIAN CONTINUA
     -------------------------------------------------------------------------- */
  const rfidGroup = new THREE.Group();
  rfidGroup.name = 'part-8-rfid';

  const rfidHolder = new THREE.Group();
  rfidHolder.position.set(0, COMP_Y_MID, 0.128);
  rfidHolder.rotation.x = -COMP_TILT;

  // Marco frontal esculpido blanco/gris claro
  const rfidBezelShape = makeRoundedFrameShape(0.312, 0.266, 0.044, 0.250, 0.214, 0.024);
  const rfidBezelGeo = new THREE.ExtrudeGeometry(rfidBezelShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.0038,
    bevelSize: 0.0038,
    bevelSegments: 3,
    curveSegments: 18,
  });
  rfidBezelGeo.translate(0, 0, -0.006);
  const rfidBezel = makeSolidMesh(rfidBezelGeo, frameWhiteMat);
  rfidHolder.add(rfidBezel);

  // Manguito interior que empalma sin rendijas con el revestimiento de la cavidad
  const rfidSleeveShape = makeRoundedFrameShape(0.264, 0.228, 0.028, 0.250, 0.214, 0.024);
  const rfidSleeveGeo = new THREE.ExtrudeGeometry(rfidSleeveShape, {
    depth: 0.040,
    bevelEnabled: false,
    curveSegments: 16,
  });
  rfidSleeveGeo.translate(0, 0, -0.040);
  const rfidSleeve = makeSolidMesh(rfidSleeveGeo, interiorGreyMat, { castShadow: false });
  rfidHolder.add(rfidSleeve);

  // Tira LED cian continua alrededor de todo el perímetro del marco (tubo emisivo)
  const ledLoopCurve = makeRoundedRectLoopCurve(0.284, 0.242, 0.036, 0.0115);
  const ledLoopMesh = new THREE.Mesh(
    new THREE.TubeGeometry(ledLoopCurve, 96, 0.0038, 10, true),
    cyanEmissiveMat
  );
  rfidHolder.add(ledLoopMesh);

  // Antenas RFID UHF integradas en ambos costados internos del marco
  const rfidCoilGeo = new THREE.BoxGeometry(0.005, 0.155, 0.018);
  for (const side of [-1, 1]) {
    const coil = makeSolidMesh(rfidCoilGeo, metalRimMat, { castShadow: false });
    coil.position.set(side * 0.136, 0, -0.018);
    rfidHolder.add(coil);
  }

  rfidGroup.add(rfidHolder);

  tagPart(rfidGroup, 8, {
    anchor: new THREE.Vector3(0.142, COMP_Y_MID, 0.142),
    normal: new THREE.Vector3(0.26, 0.10, 0.96),
    explode: new THREE.Vector3(0, 0, 0.34),
  });
  parts.set(8, rfidGroup);
  root.add(rfidGroup);

  /* --------------------------------------------------------------------------
     PIEZA 6: Escáner QR / código de barras (bajo el mentón de la pantalla)
     -------------------------------------------------------------------------- */
  const qrGroup = new THREE.Group();
  qrGroup.name = 'part-6-qr-scanner';

  const qrY = 0.916;
  const qrZ = sampleBodyRing(qrY).zFront;
  const qrHolder = new THREE.Group();
  qrHolder.position.set(0, qrY, qrZ - 0.001);
  qrHolder.rotation.x = 0.18; // Leve inclinación hacia abajo para lectura de códigos

  const qrOuterShape = makeRoundedRectShape(0.084, 0.048, 0.012);
  const qrOuterGeo = new THREE.ExtrudeGeometry(qrOuterShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.0028,
    bevelSize: 0.0028,
    bevelSegments: 2,
    curveSegments: 12,
  });
  qrOuterGeo.translate(0, 0, -0.008);
  qrHolder.add(makeSolidMesh(qrOuterGeo, glossBlackMat));

  const qrCyanFrameShape = makeRoundedFrameShape(0.062, 0.032, 0.008, 0.052, 0.022, 0.005);
  const qrCyanFrameGeo = new THREE.ExtrudeGeometry(qrCyanFrameShape, {
    depth: 0.0035,
    bevelEnabled: false,
    curveSegments: 10,
  });
  const qrCyanFrame = new THREE.Mesh(qrCyanFrameGeo, cyanEmissiveMat);
  qrCyanFrame.position.z = 0.0086;
  qrHolder.add(qrCyanFrame);

  const qrWindow = makeSolidMesh(
    new RoundedBoxGeometry(0.050, 0.020, 0.005, 2, 0.002),
    glossBlackMat,
    { castShadow: false }
  );
  qrWindow.position.z = 0.0072;
  qrHolder.add(qrWindow);

  const qrEye = makeSolidMesh(
    new THREE.CylinderGeometry(0.0058, 0.0058, 0.004, 18),
    metalRimMat,
    { castShadow: false }
  );
  qrEye.rotation.x = Math.PI / 2;
  qrEye.position.z = 0.0076;
  qrHolder.add(qrEye);

  qrGroup.add(qrHolder);

  tagPart(qrGroup, 6, {
    anchor: new THREE.Vector3(0, qrY, qrZ + 0.012),
    normal: new THREE.Vector3(0, -0.18, 0.984),
    explode: new THREE.Vector3(0, -0.02, 0.24),
  });
  parts.set(6, qrGroup);
  root.add(qrGroup);

  /* --------------------------------------------------------------------------
     PIEZA 4: Pantalla táctil en cuña inclinada ~36.4° (y = 0.98 .. 1.21 m)
     Usa makeScreenTexture() con MeshBasicMaterial({ toneMapped: false }).
     -------------------------------------------------------------------------- */
  const screenGroup = new THREE.Group();
  screenGroup.name = 'part-4-screen';

  const screenHolder = new THREE.Group();
  // Centrada exactamente sobre el plano inclinado de MEDIDAS_MALLA.md
  screenHolder.position.set(0, 1.097, 0.168);
  screenHolder.rotation.x = -SCREEN_TILT;

  const screenBezelShape = makeRoundedRectShape(0.316, 0.258, 0.018);
  const screenBezelGeo = new THREE.ExtrudeGeometry(screenBezelShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.0032,
    bevelSize: 0.0032,
    bevelSegments: 3,
    curveSegments: 16,
  });
  screenBezelGeo.translate(0, 0, -0.009);
  screenHolder.add(makeSolidMesh(screenBezelGeo, glossBlackMat));

  const screenBackPlate = makeSolidMesh(
    new RoundedBoxGeometry(0.268, 0.212, 0.020, 2, 0.006),
    satinBlackMat
  );
  screenBackPlate.position.z = -0.014;
  screenHolder.add(screenBackPlate);

  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.288, 0.208), screenDisplayMat);
  screenPlane.position.z = 0.0088;
  screenHolder.add(screenPlane);

  screenGroup.add(screenHolder);

  const screenNormal = new THREE.Vector3(0, Math.sin(SCREEN_TILT), Math.cos(SCREEN_TILT));
  tagPart(screenGroup, 4, {
    anchor: new THREE.Vector3(0, 1.102, 0.176),
    normal: screenNormal,
    explode: new THREE.Vector3(0, 0.09, 0.22),
  });
  parts.set(4, screenGroup);
  root.add(screenGroup);

  /* --------------------------------------------------------------------------
     PIEZA 2: Cámara RGB centrada sobre la pantalla (frente de la cabeza)
     -------------------------------------------------------------------------- */
  const camGroup = new THREE.Group();
  camGroup.name = 'part-2-rgb-camera';

  const headFrontY = 1.254;
  const headFrontZ = sampleBodyRing(headFrontY).zFront;

  const camHolder = new THREE.Group();
  camHolder.position.set(0, headFrontY, headFrontZ + 0.001);
  camHolder.rotation.x = -0.08;

  const camPod = makeSolidMesh(
    new THREE.CylinderGeometry(0.022, 0.025, 0.014, 28),
    satinBlackMat
  );
  camPod.rotation.x = Math.PI / 2;
  camHolder.add(camPod);

  const camCyanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.017, 0.0027, 12, 28),
    cyanEmissiveMat
  );
  camCyanRing.position.z = 0.0074;
  camHolder.add(camCyanRing);

  const camInnerBarrel = makeSolidMesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.012, 24),
    glossBlackMat,
    { castShadow: false }
  );
  camInnerBarrel.rotation.x = Math.PI / 2;
  camInnerBarrel.position.z = 0.002;
  camHolder.add(camInnerBarrel);

  const camLens = makeSolidMesh(
    new THREE.SphereGeometry(0.0095, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
    glossBlackMat,
    { castShadow: false }
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = 0.0046;
  camHolder.add(camLens);

  camGroup.add(camHolder);

  tagPart(camGroup, 2, {
    anchor: new THREE.Vector3(0, headFrontY, headFrontZ + 0.012),
    normal: new THREE.Vector3(0, 0.08, 0.997),
    explode: new THREE.Vector3(0, 0.08, 0.18),
  });
  parts.set(2, camGroup);
  root.add(camGroup);

  /* --------------------------------------------------------------------------
     PIEZAS 3 y 5: Micrófonos direccionales (+X) y Altavoces integrados (-X)
     Rejillas circulares perforadas sobre la frente plana de la cabeza.
     -------------------------------------------------------------------------- */
  const grilleRingGeo = new THREE.TorusGeometry(0.0195, 0.0012, 8, 28);
  const grilleDotGeo = new THREE.CylinderGeometry(0.00155, 0.00155, 0.0035, 8);

  function buildPerforatedGrille(xSign) {
    const holder = new THREE.Group();
    const gx = xSign * 0.084;
    const gy = headFrontY;
    const gz = headFrontZ + 0.0008;
    const outNormal = new THREE.Vector3(xSign * 0.06, 0.08, 0.995).normalize();

    holder.position.set(gx, gy, gz);
    holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), outNormal);

    const trim = makeSolidMesh(grilleRingGeo, trimGreyMat, { castShadow: false });
    holder.add(trim);

    const addDot = (dx, dy) => {
      const dot = makeSolidMesh(grilleDotGeo, satinBlackMat, { castShadow: false });
      dot.rotation.x = Math.PI / 2;
      dot.position.set(dx, dy, 0.0004);
      holder.add(dot);
    };

    addDot(0, 0);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      addDot(Math.cos(a) * 0.0062, Math.sin(a) * 0.0062);
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.25;
      addDot(Math.cos(a) * 0.0124, Math.sin(a) * 0.0124);
    }
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      addDot(Math.cos(a) * 0.0168, Math.sin(a) * 0.0168);
    }

    return { holder, pos: holder.position.clone(), normal: outNormal };
  }

  // Pieza 3: Micrófonos direccionales (+X)
  const micsGroup = new THREE.Group();
  micsGroup.name = 'part-3-microphones';
  const micsBuilt = buildPerforatedGrille(1);
  micsGroup.add(micsBuilt.holder);
  tagPart(micsGroup, 3, {
    anchor: micsBuilt.pos.clone().addScaledVector(micsBuilt.normal, 0.004),
    normal: micsBuilt.normal,
    explode: new THREE.Vector3(0.16, 0.08, 0.14),
  });
  parts.set(3, micsGroup);
  root.add(micsGroup);

  // Pieza 5: Altavoces integrados (-X)
  const speakersGroup = new THREE.Group();
  speakersGroup.name = 'part-5-speakers';
  const spkBuilt = buildPerforatedGrille(-1);
  speakersGroup.add(spkBuilt.holder);
  tagPart(speakersGroup, 5, {
    anchor: spkBuilt.pos.clone().addScaledVector(spkBuilt.normal, 0.004),
    normal: spkBuilt.normal,
    explode: new THREE.Vector3(-0.16, 0.08, 0.14),
  });
  parts.set(5, speakersGroup);
  root.add(speakersGroup);

  /* --------------------------------------------------------------------------
     PIEZA 1: Sensor LiDAR 2D (y = 1.294 .. 1.350 m, Ø ≈ 0.13 m)
     -------------------------------------------------------------------------- */
  const lidarGroup = new THREE.Group();
  lidarGroup.name = 'part-1-lidar';

  const lidarZ = -0.028;
  const lidarProfile = [
    new THREE.Vector2(0, 1.294),
    new THREE.Vector2(0.068, 1.294),
    new THREE.Vector2(0.068, 1.304),
    new THREE.Vector2(0.064, 1.307),
    new THREE.Vector2(0.064, 1.343),
    new THREE.Vector2(0.059, 1.349),
    new THREE.Vector2(0.046, 1.350),
    new THREE.Vector2(0, 1.350),
  ];
  const lidarBody = makeSolidMesh(new THREE.LatheGeometry(lidarProfile, 48), glossBlackMat);
  lidarBody.position.z = lidarZ;
  lidarGroup.add(lidarBody);

  // Ventana óptica central satinada
  const lidarOpticBand = makeSolidMesh(
    new THREE.CylinderGeometry(0.0646, 0.0646, 0.022, 48),
    satinBlackMat,
    { castShadow: false }
  );
  lidarOpticBand.position.set(0, 1.326, lidarZ);
  lidarGroup.add(lidarOpticBand);

  // Anillo LED cian característico (más filete superior sutil como en la foto)
  const lidarCyanRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0665, 0.0665, 0.0075, 48),
    cyanEmissiveMat
  );
  lidarCyanRing.position.set(0, 1.310, lidarZ);
  lidarGroup.add(lidarCyanRing);

  const lidarTopAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.0615, 0.0018, 8, 48),
    cyanEmissiveMat
  );
  lidarTopAccent.rotation.x = Math.PI / 2;
  lidarTopAccent.position.set(0, 1.345, lidarZ);
  lidarGroup.add(lidarTopAccent);

  tagPart(lidarGroup, 1, {
    anchor: new THREE.Vector3(0, 1.325, lidarZ + 0.066),
    normal: new THREE.Vector3(0, 0.12, 0.992),
    explode: new THREE.Vector3(0, 0.18, 0),
  });
  parts.set(1, lidarGroup);
  root.add(lidarGroup);

  /* --------------------------------------------------------------------------
     PIEZA 13: Unidad de cómputo y conectividad (componente interno)
     -------------------------------------------------------------------------- */
  const computeGroup = new THREE.Group();
  computeGroup.name = 'part-13-compute';

  const computeCaseMat = new THREE.MeshStandardMaterial({
    color: 0x1a2c47,
    roughness: 0.36,
    metalness: 0.5,
  });
  const heatsinkMat = new THREE.MeshStandardMaterial({
    color: 0x526175,
    roughness: 0.32,
    metalness: 0.72,
  });

  const computeCenter = new THREE.Vector3(0, 0.880, -0.092);
  const computeBox = makeSolidMesh(
    new RoundedBoxGeometry(0.150, 0.092, 0.090, 2, 0.01),
    computeCaseMat
  );
  computeBox.position.copy(computeCenter);
  computeGroup.add(computeBox);

  const finGeo = new THREE.BoxGeometry(0.118, 0.015, 0.005);
  for (let k = -2; k <= 2; k++) {
    const fin = makeSolidMesh(finGeo, heatsinkMat, { castShadow: false });
    fin.position.set(computeCenter.x, computeCenter.y + 0.052, computeCenter.z + k * 0.014);
    computeGroup.add(fin);
  }

  const computeLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.010, 0.006), cyanEmissiveMat);
  computeLed.position.set(computeCenter.x, computeCenter.y + 0.016, computeCenter.z + 0.046);
  computeGroup.add(computeLed);

  const antennaStub = makeSolidMesh(
    new THREE.CylinderGeometry(0.005, 0.006, 0.055, 12),
    satinBlackMat,
    { castShadow: false }
  );
  antennaStub.position.set(computeCenter.x + 0.056, computeCenter.y + 0.068, computeCenter.z - 0.022);
  computeGroup.add(antennaStub);

  const powerConduit = makeSolidMesh(
    new THREE.CylinderGeometry(0.010, 0.010, 0.46, 12),
    metalRimMat,
    { castShadow: false }
  );
  powerConduit.position.set(0, 0.61, -0.108);
  computeGroup.add(powerConduit);

  tagPart(computeGroup, 13, {
    anchor: computeCenter.clone(),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0.28, 0.03, 0),
  });
  parts.set(13, computeGroup);
  root.add(computeGroup);

  /* --------------------------------------------------------------------------
     PIEZA 14: Batería y sistema de energía (bloque azul interno en la base)
     -------------------------------------------------------------------------- */
  const batteryGroup = new THREE.Group();
  batteryGroup.name = 'part-14-battery';

  const batteryBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.36,
    metalness: 0.22,
  });
  const amberBmsMat = new THREE.MeshStandardMaterial({
    color: 0xe0a33a,
    roughness: 0.35,
    metalness: 0.28,
  });

  const batCenter = new THREE.Vector3(0, 0.145, -0.012);
  const batBlock = makeSolidMesh(
    new RoundedBoxGeometry(0.220, 0.105, 0.175, 3, 0.012),
    batteryBlueMat
  );
  batBlock.position.copy(batCenter);
  batteryGroup.add(batBlock);

  const bmsCap = makeSolidMesh(
    new RoundedBoxGeometry(0.180, 0.016, 0.142, 2, 0.005),
    satinBlackMat,
    { castShadow: false }
  );
  bmsCap.position.set(batCenter.x, batCenter.y + 0.056, batCenter.z);
  batteryGroup.add(bmsCap);

  const bmsStrap = makeSolidMesh(
    new THREE.BoxGeometry(0.224, 0.016, 0.179),
    amberBmsMat,
    { castShadow: false }
  );
  bmsStrap.position.set(batCenter.x, batCenter.y + 0.022, batCenter.z);
  batteryGroup.add(bmsStrap);

  const batLed = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.008, 0.006), cyanEmissiveMat);
  batLed.position.set(batCenter.x, batCenter.y - 0.012, batCenter.z + 0.088);
  batteryGroup.add(batLed);

  tagPart(batteryGroup, 14, {
    anchor: batCenter.clone(),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(-0.28, -0.01, 0),
  });
  parts.set(14, batteryGroup);
  root.add(batteryGroup);

  /* --------------------------------------------------------------------------
     PIEZA 15: Botón de parada de emergencia (hongo rojo + base amarilla atrás)
     -------------------------------------------------------------------------- */
  const eStopGroup = new THREE.Group();
  eStopGroup.name = 'part-15-emergency-stop';

  const eStopYellowMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.36,
    metalness: 0.1,
  });
  const eStopRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xd92626,
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.55,
    emissive: 0x3b0505,
    emissiveIntensity: 0.3,
  });

  const eStopY = 1.012;
  const eStopZBack = sampleBodyRing(eStopY).zBack;
  const eStopHolder = new THREE.Group();
  eStopHolder.position.set(0, eStopY, eStopZBack + 0.002);
  eStopHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1));

  const eStopBase = makeSolidMesh(
    new THREE.CylinderGeometry(0.030, 0.034, 0.014, 28),
    eStopYellowMat
  );
  eStopBase.position.y = 0.005;
  eStopHolder.add(eStopBase);

  const eStopStem = makeSolidMesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.014, 20),
    satinBlackMat,
    { castShadow: false }
  );
  eStopStem.position.y = 0.016;
  eStopHolder.add(eStopStem);

  const mushroomProfile = [
    new THREE.Vector2(0, 0.020),
    new THREE.Vector2(0.022, 0.020),
    new THREE.Vector2(0.026, 0.026),
    new THREE.Vector2(0.025, 0.034),
    new THREE.Vector2(0.016, 0.039),
    new THREE.Vector2(0, 0.040),
  ];
  eStopHolder.add(makeSolidMesh(new THREE.LatheGeometry(mushroomProfile, 28), eStopRedMat));
  eStopGroup.add(eStopHolder);

  tagPart(eStopGroup, 15, {
    anchor: new THREE.Vector3(0, eStopY, eStopZBack - 0.038),
    normal: new THREE.Vector3(0, 0, -1),
    explode: new THREE.Vector3(0, 0.03, -0.30),
  });
  parts.set(15, eStopGroup);
  root.add(eStopGroup);

  return { root, parts };
}
