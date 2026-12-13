import * as THREE from 'three';

/* ==========================================================================
   PALETA OFICIAL DE BIBLIO-BOT (sRGB -> espacio lineal)
   ========================================================================== */

/**
 * Convierte un color hexadecimal sRGB a THREE.Color en espacio lineal
 * una sola vez, compatible con ColorManagement habilitado en Three 0.170.
 */
function toLinearColor(hex) {
  return new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).convertSRGBToLinear();
}

const PALETTE = {
  white: toLinearColor('#F2F4F7'),
  sideGrey: toLinearColor('#D9DEE5'),
  baseGrey: toLinearColor('#C9CFD8'),
  skirt: toLinearColor('#2B313A'),
  black: toLinearColor('#12161D'),
  cyan: toLinearColor('#29C6E0'),
  interior: toLinearColor('#B8C0CA'),
  bookGreen: toLinearColor('#4C7A3A'),
  bookRed: toLinearColor('#A8322D'),
  bookBlue: toLinearColor('#1F3F7A'),
  bookYellow: toLinearColor('#C9A23A'),
};

/**
 * Distancia con signo a un rectángulo redondeado 2D centrado en el origen.
 * Negativo dentro, ~0 en el borde, positivo fuera.
 */
function sdRoundedRect(x, y, halfW, halfH, radius) {
  const dx = Math.abs(x) - (halfW - radius);
  const dy = Math.abs(y) - (halfH - radius);
  const outDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inDist = Math.min(Math.max(dx, dy), 0);
  return outDist + inDist - radius;
}

/**
 * Determina el color de un vértice según su posición normalizada (u, h, w),
 * la relación de aspecto vertical de la malla y la normal (nx, ny, nz).
 */
function resolveVertexColor(u, h, w, aspect, nx, ny, nz) {
  const absU = Math.abs(u);
  const rXZ = Math.hypot(u, w);

  // 1. LiDAR 2D superior (h: 0.955–1.0)
  if (h >= 0.958 && Math.hypot(u, w + 0.038) <= 0.136) {
    if (h >= 0.962 && h <= 0.973 && ny < 0.72) {
      return PALETTE.cyan;
    }
    return PALETTE.black;
  }

  // 2. Cámara RGB frontal en la tapa superior (u=0, h≈0.930)
  if (h >= 0.905 && h <= 0.956 && w > 0.0 && nz > 0.4) {
    const rCam = Math.hypot(u, (h - 0.93) * aspect);
    if (rCam <= 0.021) return PALETTE.black;
    if (rCam <= 0.03) return PALETTE.cyan;
    if (rCam <= 0.041) return PALETTE.black;
  }

  // 3. Pantalla inclinada y su marco negro brillante (h: 0.714–0.905)
  if (
    h >= 0.745 &&
    h <= 0.905 &&
    absU <= 0.304 &&
    w > 0.1 &&
    nz > 0.35 &&
    ny > 0.25
  ) {
    return PALETTE.black;
  }

  // 4. Escáner QR / código de barras bajo la pantalla (h: 0.653–0.697, |u|<0.08)
  if (h >= 0.652 && h <= 0.698 && absU <= 0.082 && w > 0.3 && nz > 0.2) {
    const dyScan = (h - 0.675) * aspect;
    if (sdRoundedRect(u, dyScan, 0.046, 0.022, 0.008) <= 0) {
      return PALETTE.black;
    }
    if (sdRoundedRect(u, dyScan, 0.064, 0.036, 0.012) <= 0) {
      return PALETTE.cyan;
    }
    if (sdRoundedRect(u, dyScan, 0.08, 0.048, 0.016) <= 0) {
      return PALETTE.black;
    }
  }

  // 5. Compartimento central, marco iluminado en cian, interior y libros
  if (h >= 0.405 && h <= 0.64 && absU <= 0.335 && w > -0.08) {
    const sdComp = sdRoundedRect(u, (h - 0.521) * aspect, 0.295, 0.099 * aspect, 0.068);

    // Banda cian (~0.02 de ancho) alrededor del borde del hueco
    if (Math.abs(sdComp) <= 0.013 && w > 0.14 && nz > 0.2) {
      return PALETTE.cyan;
    }

    // Interior del compartimento (fondo, paredes y bandeja hundidos respecto al frente)
    if (sdComp < -0.013) {
      // Libros en franjas verticales por u sobre la bandeja (h: 0.456–0.562)
      if (h >= 0.456 && u >= -0.174 && u <= 0.17) {
        if (u < -0.105 && h <= 0.548) return PALETTE.bookGreen;
        if (u >= -0.105 && u < -0.062 && h <= 0.55) return PALETTE.bookYellow;
        if (u >= -0.062 && u < -0.002 && h <= 0.562) return PALETTE.bookRed;
        if (u >= -0.002 && h <= 0.548) return PALETTE.bookBlue;
      }
      return PALETTE.interior;
    }
  }

  // 6. Paneles laterales gris claro del cuerpo (siguiendo el pliegue diagonal del perfil)
  if (
    h >= 0.208 &&
    h <= 0.46 &&
    Math.abs(nx) > 0.55 &&
    absU > 0.27 &&
    w <= 0.29 - (h - 0.21) * 1.25 &&
    w >= -0.22
  ) {
    return PALETTE.sideGrey;
  }

  // Detalle de compuerta posterior en el torso
  if (h >= 0.545 && h <= 0.625 && absU <= 0.19 && w < -0.28 && nz < -0.4) {
    return PALETTE.sideGrey;
  }

  // 7. Cuello oscuro entre cuerpo y base
  if (h >= 0.196 && h < 0.209 && rXZ < 0.385) {
    return PALETTE.skirt;
  }

  // 8. Sensores circulares y cápsulas de proximidad alrededor del aro superior (h: 0.128–0.158)
  if (h >= 0.128 && h <= 0.158 && rXZ > 0.37) {
    const absAngle = Math.abs(Math.atan2(u, w));
    const circularAngles = [0.145, 1.0, 1.38, 1.76, 2.14, 2.997];
    const dV = (h - 0.143) * aspect;

    for (let k = 0; k < circularAngles.length; k++) {
      const dArc = Math.abs(absAngle - circularAngles[k]) * 0.49;
      const rSensor = Math.hypot(dArc, dV);
      if (rSensor <= 0.017) return PALETTE.black;
      if (rSensor <= 0.026) return PALETTE.cyan;
      if (rSensor <= 0.033) return PALETTE.black;
    }

    // Cápsulas oblongas frontales y traseras
    if (
      h >= 0.134 &&
      h <= 0.152 &&
      ((absAngle >= 0.43 && absAngle <= 0.77) || (absAngle >= 2.37 && absAngle <= 2.71))
    ) {
      return PALETTE.black;
    }
  }

  // Aro superior de la base en blanco perla (h: 0.123–0.198)
  if (h >= 0.123 && h < 0.198) {
    return PALETTE.white;
  }

  // 9. Faldón inferior, luces de precipicio y ruedas (h < 0.074)
  const inFrontCliffArch =
    h <= 0.074 && w > 0.32 && (absU <= 0.055 || (absU >= 0.245 && absU <= 0.36));

  if (h < 0.065 || inFrontCliffArch) {
    if (h < 0.026) {
      return PALETTE.black;
    }
    // Luces cian frontales del faldón en h 0.02–0.05
    if (
      h >= 0.024 &&
      h <= 0.052 &&
      w > 0.25 &&
      nz > 0.15 &&
      (absU <= 0.048 || (absU >= 0.255 && absU <= 0.345))
    ) {
      return PALETTE.cyan;
    }
    return PALETTE.skirt;
  }

  // Aro gris intermedio de la base (h: 0.065–0.123)
  if (h < 0.123) {
    return PALETTE.baseGrey;
  }

  // Resto de la carcasa principal: blanco perla
  return PALETTE.white;
}

/**
 * Colorea por vértice la geometría única de BIBLIO-BOT usando coordenadas
 * normalizadas de su boundingBox y sus normales.
 */
export function applyBiblioColors(geometry) {
  if (!geometry) return;

  geometry.computeBoundingBox();
  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }

  const posAttr = geometry.getAttribute('position');
  const normAttr = geometry.getAttribute('normal');
  const count = posAttr.count;
  const colors = new Float32Array(count * 3);

  const min = geometry.boundingBox.min;
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const invX = size.x > 1e-6 ? 1 / size.x : 1;
  const invY = size.y > 1e-6 ? 1 / size.y : 1;
  const invZ = size.z > 1e-6 ? 1 / size.z : 1;
  const aspect = size.x > 1e-6 ? size.y / size.x : 2.4;

  for (let i = 0; i < count; i++) {
    const u = (posAttr.getX(i) - min.x) * invX - 0.5;
    const h = (posAttr.getY(i) - min.y) * invY;
    const w = (posAttr.getZ(i) - min.z) * invZ - 0.5;

    let nx = normAttr.getX(i);
    let ny = normAttr.getY(i);
    let nz = normAttr.getZ(i);
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 1e-6) {
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
    }

    const c = resolveVertexColor(u, h, w, aspect, nx, ny, nz);
    const idx = i * 3;
    colors[idx] = c.r;
    colors[idx + 1] = c.g;
    colors[idx + 2] = c.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/* ==========================================================================
   GENERACIÓN DE TEXTURAS CANVAS 2D (PANTALLA Y LOGOTIPO FRONTAL)
   ========================================================================== */

function traceRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Dibuja un ícono vectorial de libro abierto centrado en (cx, cy).
 */
function drawOpenBookIcon(ctx, cx, cy, scale, color, strokeWidth) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Cubierta exterior en V suave
  ctx.beginPath();
  ctx.moveTo(-42, -18);
  ctx.lineTo(-42, 22);
  ctx.quadraticCurveTo(-20, 18, 0, 28);
  ctx.quadraticCurveTo(20, 18, 42, 22);
  ctx.lineTo(42, -18);
  ctx.stroke();

  // Páginas abiertas izquierda y derecha
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(-18, -28, -36, -20);
  ctx.lineTo(-36, 15);
  ctx.quadraticCurveTo(-18, 10, 0, 22);
  ctx.quadraticCurveTo(18, 10, 36, 15);
  ctx.lineTo(36, -20);
  ctx.quadraticCurveTo(18, -28, 0, -16);
  ctx.closePath();
  ctx.stroke();

  // Lomo central
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 22);
  ctx.stroke();

  // Líneas sutiles de texto en las páginas
  ctx.lineWidth = Math.max(2, strokeWidth * 0.6);
  for (const offsetY of [-7, 2]) {
    ctx.beginPath();
    ctx.moveTo(-27, offsetY - 2);
    ctx.lineTo(-10, offsetY + 1);
    ctx.moveTo(10, offsetY + 1);
    ctx.lineTo(27, offsetY - 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWifiIcon(ctx, cx, cy, scale, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';

  for (const r of [14, 24, 34]) {
    ctx.beginPath();
    ctx.arc(0, 14, r, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 15, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMagnifierIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-6, -6, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, 10);
  ctx.lineTo(28, 28);
  ctx.stroke();
  ctx.restore();
}

function drawQuestionBadgeIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2);
  ctx.restore();
}

function drawStarIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  const outer = 33;
  const inner = 14;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Crea la textura 1024x640 de la pantalla táctil de BIBLIO-BOT.
 */
export function makeScreenTexture() {
  const width = 1024;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const brandBlue = '#1E4E9A';
  const screenBg = '#EAF2FB';

  // Marco negro sutil exterior y fondo celeste claro de la interfaz
  ctx.fillStyle = '#12161D';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  traceRoundedRect(ctx, 10, 10, width - 20, height - 20, 22);
  ctx.clip();

  ctx.fillStyle = screenBg;
  ctx.fillRect(10, 10, width - 20, height - 20);

  // Barra superior azul institucional
  ctx.fillStyle = brandBlue;
  ctx.fillRect(10, 10, width - 20, 108);

  drawOpenBookIcon(ctx, 90, 65, 0.72, '#FFFFFF', 4.5);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BIBLIO-BOT', width / 2, 66);

  drawWifiIcon(ctx, width - 86, 62, 0.92, '#FFFFFF');

  // Rejilla de 4 tarjetas blancas redondeadas
  const cards = [
    { label: 'Búsqueda libro', drawIcon: (x, y) => drawMagnifierIcon(ctx, x, y, brandBlue) },
    { label: 'Préstamo', drawIcon: (x, y) => drawOpenBookIcon(ctx, x, y, 0.88, brandBlue, 5) },
    { label: 'Consultas', drawIcon: (x, y) => drawQuestionBadgeIcon(ctx, x, y, brandBlue) },
    { label: 'Recomendaciones', drawIcon: (x, y) => drawStarIcon(ctx, x, y, brandBlue) },
  ];

  const marginX = 64;
  const startY = 154;
  const gapX = 44;
  const gapY = 34;
  const cardW = (width - marginX * 2 - gapX) / 2;
  const cardH = 198;

  cards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = marginX + col * (cardW + gapX);
    const cy = startY + row * (cardH + gapY);

    ctx.save();
    ctx.shadowColor = 'rgba(30, 78, 154, 0.12)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    traceRoundedRect(ctx, cx, cy, cardW, cardH, 20);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#D5E3F5';
    ctx.lineWidth = 2;
    traceRoundedRect(ctx, cx, cy, cardW, cardH, 20);
    ctx.stroke();

    card.drawIcon(cx + cardW / 2, cy + 76);

    ctx.fillStyle = '#1E293B';
    ctx.font = '600 30px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.label, cx + cardW / 2, cy + 148);
  });

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Crea la textura transparente 1024x512 del logotipo frontal del cuerpo.
 */
export function makeLogoTexture() {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);

  // Ícono de libro abierto azul institucional
  drawOpenBookIcon(ctx, width / 2, 126, 2.2, '#1E4E9A', 5.2);

  // Marca principal en gris oscuro
  ctx.fillStyle = '#2B313A';
  ctx.font = 'bold 96px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BIBLIO-BOT', width / 2, 294);

  // Lema inferior
  ctx.fillStyle = '#4B5563';
  ctx.font = '500 36px Inter, system-ui, sans-serif';
  ctx.fillText('Más libros, más posibilidades', width / 2, 376);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/* ==========================================================================
   COLOCACIÓN DE CALCOMANÍAS (PANTALLA Y LOGO) CON RAYCASTER
   ========================================================================== */

/**
 * Lanza un rayo frontal desde +Z hacia -Z sobre la malla y crea un plano
 * orientado con la normal de impacto, compensando la escala de root.
 */
function createFrontDecal({ root, mesh, bbox, size, u, h, width, height, material, name }) {
  const raycaster = new THREE.Raycaster();
  const origin = new THREE.Vector3(
    bbox.min.x + (u + 0.5) * size.x,
    bbox.min.y + h * size.y,
    bbox.max.z + 1.0
  );
  raycaster.set(origin, new THREE.Vector3(0, 0, -1));

  const hits = raycaster.intersectObject(mesh, true);
  let hitPoint;
  const worldNormal = new THREE.Vector3(0, 0, 1);

  if (hits.length > 0) {
    const hit = hits[0];
    hitPoint = hit.point.clone();
    if (hit.face) {
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
      worldNormal.copy(hit.face.normal).applyMatrix3(normalMatrix).normalize();
      if (worldNormal.z < 0) worldNormal.negate();
    }
  } else {
    hitPoint = new THREE.Vector3(origin.x, origin.y, bbox.max.z - 0.1 * size.z);
  }

  const worldPos = hitPoint.addScaledVector(worldNormal, 0.004);
  const lookTarget = worldPos.clone().add(worldNormal);

  const decal = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  decal.name = name;

  const rootWorldScale = new THREE.Vector3();
  root.getWorldScale(rootWorldScale);
  decal.scale.set(
    rootWorldScale.x > 1e-6 ? 1 / rootWorldScale.x : 1,
    rootWorldScale.y > 1e-6 ? 1 / rootWorldScale.y : 1,
    rootWorldScale.z > 1e-6 ? 1 / rootWorldScale.z : 1
  );

  decal.position.copy(root.worldToLocal(worldPos.clone()));
  root.add(decal);
  decal.updateMatrixWorld(true);
  decal.lookAt(lookTarget);

  return decal;
}

/**
 * Añade la pantalla y el logotipo frontal sobre la malla escalada usando Raycaster.
 */
export function addDecals(root, mesh) {
  root.updateMatrixWorld(true);
  mesh.updateMatrixWorld(true);

  const bbox = new THREE.Box3().setFromObject(mesh);
  const size = bbox.getSize(new THREE.Vector3());

  const screenWidth = 0.62 * size.x;
  const screenHeight = screenWidth * 0.68;
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: makeScreenTexture(),
    toneMapped: false,
  });

  const screen = createFrontDecal({
    root,
    mesh,
    bbox,
    size,
    u: 0,
    h: 0.805,
    width: screenWidth,
    height: screenHeight,
    material: screenMaterial,
    name: 'biblio-screen-decal',
  });

  const logoWidth = 0.55 * size.x;
  const logoHeight = logoWidth * 0.5;
  const logoMaterial = new THREE.MeshStandardMaterial({
    map: makeLogoTexture(),
    transparent: true,
    depthWrite: false,
    roughness: 0.45,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const logo = createFrontDecal({
    root,
    mesh,
    bbox,
    size,
    u: 0,
    h: 0.31,
    width: logoWidth,
    height: logoHeight,
    material: logoMaterial,
    name: 'biblio-logo-decal',
  });

  return { screen, logo };
}
