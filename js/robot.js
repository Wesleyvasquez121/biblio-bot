import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeScreenTexture, makeLogoTexture } from './colorize.js';

const TORSO_RINGS = [
  { y: 0.222, rx: 0.206, zFront: 0.186, zBack: -0.182, n: 2.8 },
  { y: 0.275, rx: 0.218, zFront: 0.200, zBack: -0.192, n: 3.1 },
  { y: 0.350, rx: 0.221, zFront: 0.206, zBack: -0.196, n: 3.25 },
  { y: 0.455, rx: 0.217, zFront: 0.199, zBack: -0.193, n: 3.35 },
  { y: 0.565, rx: 0.212, zFront: 0.191, zBack: -0.188, n: 3.45 },
  { y: 0.585, rx: 0.211, zFront: 0.190, zBack: -0.187, n: 3.5 },
  { y: 0.650, rx: 0.209, zFront: 0.188, zBack: -0.185, n: 3.55 },
  { y: 0.720, rx: 0.207, zFront: 0.186, zBack: -0.183, n: 3.6 },
  { y: 0.790, rx: 0.205, zFront: 0.184, zBack: -0.181, n: 3.65 },
  { y: 0.845, rx: 0.203, zFront: 0.182, zBack: -0.179, n: 3.7 },
  { y: 0.895, rx: 0.201, zFront: 0.178, zBack: -0.175, n: 3.75 },
  { y: 0.955, rx: 0.198, zFront: 0.168, zBack: -0.170, n: 3.8 },
  { y: 1.075, rx: 0.192, zFront: 0.136, zBack: -0.162, n: 3.8 },
  { y: 1.195, rx: 0.186, zFront: 0.104, zBack: -0.152, n: 3.5 },
  { y: 1.238, rx: 0.172, zFront: 0.086, zBack: -0.134, n: 2.9 },
  { y: 1.266, rx: 0.140, zFront: 0.058, zBack: -0.104, n: 2.4 },
  { y: 1.280, rx: 0.095, zFront: 0.025, zBack: -0.068, n: 2.1 },
];

const TORSO_Z_MID = -0.01;
const BASE_Z_SCALE = 1.1;

function sampleTorsoRing(y) {
  if (y <= TORSO_RINGS[0].y) return TORSO_RINGS[0];
  const last = TORSO_RINGS[TORSO_RINGS.length - 1];
  if (y >= last.y) return last;

  for (let i = 0; i < TORSO_RINGS.length - 1; i++) {
    const a = TORSO_RINGS[i];
    const b = TORSO_RINGS[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return {
        y,
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        zFront: THREE.MathUtils.lerp(a.zFront, b.zFront, t),
        zBack: THREE.MathUtils.lerp(a.zBack, b.zBack, t),
        n: THREE.MathUtils.lerp(a.n, b.n, t),
      };
    }
  }
  return last;
}

function superellipsePoint(theta, ring) {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const exp = 2 / ring.n;
  const sx = Math.sign(sinT) * Math.pow(Math.abs(sinT), exp);
  const cz = Math.sign(cosT) * Math.pow(Math.abs(cosT), exp);
  const rz = cosT >= 0 ? ring.zFront - TORSO_Z_MID : TORSO_Z_MID - ring.zBack;
  return {
    x: ring.rx * sx,
    z: TORSO_Z_MID + rz * cz,
  };
}

function torsoSurfaceInfo(theta, y) {
  const ring = sampleTorsoRing(y);
  const p = superellipsePoint(theta, ring);
  const eps = 0.01;
  const pPlus = superellipsePoint(theta + eps, ring);
  const pMinus = superellipsePoint(theta - eps, ring);
  const tx = pPlus.x - pMinus.x;
  const tz = pPlus.z - pMinus.z;
  const nLen = Math.hypot(tz, tx) || 1;
  return {
    x: p.x,
    y,
    z: p.z,
    nx: tz / nLen,
    nz: -tx / nLen,
  };
}

function createTorsoGeometry(radialSegs = 72) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringCount = TORSO_RINGS.length;

  for (let i = 0; i < ringCount; i++) {
    const ring = TORSO_RINGS[i];
    const v = (ring.y - 0.222) / (1.28 - 0.222);
    for (let j = 0; j < radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const p = superellipsePoint(theta, ring);
      positions.push(p.x, ring.y, p.z);
      uvs.push(j / radialSegs, v);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    const r0 = TORSO_RINGS[i];
    const r1 = TORSO_RINGS[i + 1];
    const yMid = 0.5 * (r0.y + r1.y);
    const inCompartmentY = yMid > 0.585 && yMid < 0.845;

    for (let j = 0; j < radialSegs; j++) {
      const j2 = (j + 1) % radialSegs;
      const thetaMid = ((j + 0.5) / radialSegs) * Math.PI * 2;
      if (inCompartmentY && Math.cos(thetaMid) > 0) {
        const pMid = superellipsePoint(thetaMid, r0);
        if (Math.abs(pMid.x) < 0.132) continue;
      }

      const a = i * radialSegs + j;
      const b = i * radialSegs + j2;
      const c = (i + 1) * radialSegs + j2;
      const d = (i + 1) * radialSegs + j;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Tapa inferior
  const botCenterIdx = positions.length / 3;
  positions.push(0, TORSO_RINGS[0].y, TORSO_Z_MID);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegs; j++) {
    const j2 = (j + 1) % radialSegs;
    indices.push(botCenterIdx, j2, j);
  }

  // Tapa superior bajo el LiDAR
  const topRingStart = (ringCount - 1) * radialSegs;
  const topCenterIdx = positions.length / 3;
  positions.push(0, 1.283, -0.02);
  uvs.push(0.5, 1);
  for (let j = 0; j < radialSegs; j++) {
    const j2 = (j + 1) % radialSegs;
    indices.push(topRingStart + j, topRingStart + j2, topCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedPanelGeometry({
  yMin,
  yMax,
  thetaStartFn,
  thetaEndFn,
  offset = 0.0024,
  tuck = -0.002,
  uSegs = 16,
  vSegs = 14,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    const t0 = thetaStartFn(v);
    const t1 = thetaEndFn(v);
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = THREE.MathUtils.lerp(t0, t1, u);
      const info = torsoSurfaceInfo(theta, y);
      const isBorder = iv === 0 || iv === vSegs || iu === 0 || iu === uSegs;
      const d = isBorder ? tuck : offset;
      positions.push(info.x + info.nx * d, y, info.z + info.nz * d);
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

function createCurvedDecalGeometry({ yMin, yMax, thetaHalf, offset = 0.0025, uSegs = 14, vSegs = 8 }) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = THREE.MathUtils.lerp(-thetaHalf, thetaHalf, u);
      const info = torsoSurfaceInfo(theta, y);
      positions.push(info.x + info.nx * offset, y, info.z + info.nz * offset);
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

function makeRoundedRectPath(width, height, radius) {
  const path = new THREE.Path();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw - 0.0005, hh - 0.0005);

  path.moveTo(-hw + r, -hh);
  path.lineTo(-hw, -hh + r);
  path.lineTo(-hw, hh - r);
  path.quadraticCurveTo(-hw, hh, -hw + r, hh);
  path.lineTo(hw - r, hh);
  path.quadraticCurveTo(hw, hh, hw, hh - r);
  path.lineTo(hw, -hh + r);
  path.quadraticCurveTo(hw, -hh, hw - r, -hh);
  path.closePath();
  return path;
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

function makeScienceBookCoverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#19376D';
  ctx.fillRect(0, 0, 256, 384);

  const grad = ctx.createRadialGradient(128, 250, 12, 128, 250, 110);
  grad.addColorStop(0, 'rgba(63, 185, 224, 0.35)');
  grad.addColorStop(1, 'rgba(25, 55, 109, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 120, 256, 260);

  ctx.strokeStyle = 'rgba(218, 232, 248, 0.45)';
  ctx.lineWidth = 1.5;
  const nodes = [
    [128, 250],
    [76, 212],
    [182, 224],
    [94, 294],
    [164, 300],
    [128, 190],
  ];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      ctx.beginPath();
      ctx.moveTo(nodes[i][0], nodes[i][1]);
      ctx.lineTo(nodes[j][0], nodes[j][1]);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#E0F2FE';
  for (const [nx, ny] of nodes) {
    ctx.beginPath();
    ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#E8EEF5';
  ctx.font = '600 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('El mundo', 128, 84);
  ctx.font = '500 22px Georgia, serif';
  ctx.fillText('de la ciencia', 128, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function baseSurfacePointAndQuat(r, y, theta) {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const pos = new THREE.Vector3(r * sinT, y, r * cosT * BASE_Z_SCALE);
  const normal = new THREE.Vector3(sinT, 0, cosT / BASE_Z_SCALE).normalize();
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

  // Materiales compartidos de carcasa (isShell)
  const shellPearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2f4f7,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });
  const shellSideGreyMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0d6df,
    roughness: 0.46,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
  });
  const shellBaseGreyMat = new THREE.MeshStandardMaterial({
    color: 0xc5ccd6,
    roughness: 0.48,
    metalness: 0.06,
  });
  const shellSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x2b313a,
    roughness: 0.56,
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
    side: THREE.DoubleSide,
  });

  // Materiales funcionales compartidos (opacos en modo Interior)
  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x11151c,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });
  const satinBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1a2029,
    roughness: 0.48,
    metalness: 0.15,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x191d24,
    roughness: 0.85,
    metalness: 0.05,
  });
  const metalRimMat = new THREE.MeshStandardMaterial({
    color: 0x647082,
    roughness: 0.34,
    metalness: 0.65,
  });
  const cyanEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x29c6e0,
    emissive: 0x29c6e0,
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.05,
  });
  const frameWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xedf0f5,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });
  const interiorGreyMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3af,
    roughness: 0.54,
    metalness: 0.06,
  });
  const trayGreyMat = new THREE.MeshStandardMaterial({
    color: 0x838c99,
    roughness: 0.48,
    metalness: 0.08,
  });
  const trayPadMat = new THREE.MeshStandardMaterial({
    color: 0x2b313a,
    roughness: 0.86,
    metalness: 0.02,
  });

  const screenTex = makeScreenTexture();
  // Pantalla como superficie autoiluminada: sin emisión extra para no deslavar la interfaz
  const screenDisplayMat = new THREE.MeshBasicMaterial({
    map: screenTex,
    toneMapped: false,
  });

  // --------------------------------------------------------------------------
  // PIEZA 12: Base motriz con tracción diferencial
  // --------------------------------------------------------------------------
  const baseGroup = new THREE.Group();
  baseGroup.name = 'part-12-base';

  const skirtProfile = [
    new THREE.Vector2(0, 0.018),
    new THREE.Vector2(0.240, 0.018),
    new THREE.Vector2(0.252, 0.026),
    new THREE.Vector2(0.254, 0.072),
    new THREE.Vector2(0.244, 0.075),
    new THREE.Vector2(0, 0.075),
  ];
  const skirtMesh = makeSolidMesh(new THREE.LatheGeometry(skirtProfile, 56), shellSkirtMat);
  skirtMesh.scale.set(1, 1, BASE_Z_SCALE);
  skirtMesh.userData.isShell = true;
  baseGroup.add(skirtMesh);

  const midBandProfile = [
    new THREE.Vector2(0.242, 0.073),
    new THREE.Vector2(0.257, 0.077),
    new THREE.Vector2(0.260, 0.106),
    new THREE.Vector2(0.258, 0.135),
    new THREE.Vector2(0.246, 0.139),
  ];
  const midBandMesh = makeSolidMesh(new THREE.LatheGeometry(midBandProfile, 56), shellBaseGreyMat);
  midBandMesh.scale.set(1, 1, BASE_Z_SCALE);
  midBandMesh.userData.isShell = true;
  baseGroup.add(midBandMesh);

  const seamRingGeo = new THREE.CylinderGeometry(0.253, 0.253, 0.005, 56);
  const seamRingMesh = makeSolidMesh(seamRingGeo, shellSkirtMat, { castShadow: false });
  seamRingMesh.position.y = 0.137;
  seamRingMesh.scale.set(1, 1, BASE_Z_SCALE);
  seamRingMesh.userData.isShell = true;
  baseGroup.add(seamRingMesh);

  const upperRingProfile = [
    new THREE.Vector2(0.244, 0.137),
    new THREE.Vector2(0.257, 0.143),
    new THREE.Vector2(0.255, 0.178),
    new THREE.Vector2(0.242, 0.203),
    new THREE.Vector2(0.214, 0.219),
    new THREE.Vector2(0.188, 0.223),
    new THREE.Vector2(0, 0.223),
  ];
  const upperRingMesh = makeSolidMesh(new THREE.LatheGeometry(upperRingProfile, 56), shellPearlMat);
  upperRingMesh.scale.set(1, 1, BASE_Z_SCALE);
  upperRingMesh.userData.isShell = true;
  baseGroup.add(upperRingMesh);

  // Cuello oscuro entre base y cuerpo
  const neckMesh = makeSolidMesh(
    new THREE.CylinderGeometry(0.198, 0.205, 0.014, 48),
    shellSkirtMat,
    { castShadow: false }
  );
  neckMesh.position.set(0, 0.224, -0.005);
  neckMesh.scale.set(1, 1, 0.92);
  neckMesh.userData.isShell = true;
  baseGroup.add(neckMesh);

  // Plataforma interna y tren de rodaje (2 motrices + 2 locas)
  const chassisPlate = makeSolidMesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.01, 36),
    satinBlackMat
  );
  chassisPlate.position.y = 0.062;
  baseGroup.add(chassisPlate);

  const driveTireGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.032, 28);
  const driveHubGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.034, 20);
  const treadRingGeo = new THREE.TorusGeometry(0.041, 0.0025, 8, 28);
  for (const side of [-1, 1]) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(side * 0.208, 0.042, -0.015);
    const tire = makeSolidMesh(driveTireGeo, rubberMat);
    tire.rotation.z = Math.PI / 2;
    wheelGroup.add(tire);
    const hub = makeSolidMesh(driveHubGeo, metalRimMat, { castShadow: false });
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);
    for (const tz of [-0.008, 0.008]) {
      const tread = makeSolidMesh(treadRingGeo, satinBlackMat, { castShadow: false });
      tread.rotation.y = Math.PI / 2;
      tread.position.x = tz;
      wheelGroup.add(tread);
    }
    baseGroup.add(wheelGroup);
  }

  const casterWheelGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.018, 20);
  const casterBracketGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.022, 16);
  for (const cz of [0.185, -0.195]) {
    const caster = new THREE.Group();
    caster.position.set(0, 0.02, cz);
    const cw = makeSolidMesh(casterWheelGeo, rubberMat);
    cw.rotation.z = Math.PI / 2;
    caster.add(cw);
    const cb = makeSolidMesh(casterBracketGeo, metalRimMat, { castShadow: false });
    cb.position.y = 0.02;
    caster.add(cb);
    baseGroup.add(caster);
  }

  tagPart(baseGroup, 12, {
    anchor: new THREE.Vector3(-0.224, 0.115, 0.168),
    normal: new THREE.Vector3(-0.78, 0.08, 0.62),
    explode: new THREE.Vector3(0, -0.14, 0),
  });
  parts.set(12, baseGroup);
  root.add(baseGroup);

  // --------------------------------------------------------------------------
  // PIEZA 10: Sensores ultrasónicos e infrarrojos (8 circulares + 2 ovalados)
  // --------------------------------------------------------------------------
  const proxGroup = new THREE.Group();
  proxGroup.name = 'part-10-proximity-sensors';

  const circBezelGeo = new THREE.CylinderGeometry(0.0185, 0.0205, 0.009, 24);
  const circRingGeo = new THREE.TorusGeometry(0.0135, 0.0025, 10, 24);
  const circLensGeo = new THREE.CylinderGeometry(0.0102, 0.0102, 0.011, 20);

  const circularAngles = [0.175, -0.175, 1.35, -1.35, 2.12, -2.12, 2.86, -2.86];
  for (const theta of circularAngles) {
    const { pos, quat } = baseSurfacePointAndQuat(0.255, 0.168, theta);
    const sensor = new THREE.Group();
    sensor.position.copy(pos);
    sensor.quaternion.copy(quat);

    const bezel = makeSolidMesh(circBezelGeo, satinBlackMat, { castShadow: false });
    bezel.rotation.x = Math.PI / 2;
    sensor.add(bezel);

    const ring = new THREE.Mesh(circRingGeo, cyanEmissiveMat);
    ring.position.z = 0.0042;
    sensor.add(ring);

    const lens = makeSolidMesh(circLensGeo, glossBlackMat, { castShadow: false });
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.001;
    sensor.add(lens);

    proxGroup.add(sensor);
  }

  // 2 ventanas ovaladas dobles frontales-laterales
  const ovalShape = makeRoundedRectShape(0.064, 0.028, 0.014);
  const ovalHousingGeo = new THREE.ExtrudeGeometry(ovalShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 16,
  });
  ovalHousingGeo.translate(0, 0, -0.004);
  const innerOvalLensGeo = new THREE.CylinderGeometry(0.0085, 0.0095, 0.008, 18);
  const innerOvalRimGeo = new THREE.TorusGeometry(0.0095, 0.0014, 8, 20);

  for (const theta of [0.62, -0.62]) {
    const { pos, quat } = baseSurfacePointAndQuat(0.255, 0.168, theta);
    const oval = new THREE.Group();
    oval.position.copy(pos);
    oval.quaternion.copy(quat);

    const housing = makeSolidMesh(ovalHousingGeo, satinBlackMat, { castShadow: false });
    oval.add(housing);

    for (const lx of [-0.015, 0.015]) {
      const subLens = makeSolidMesh(innerOvalLensGeo, glossBlackMat, { castShadow: false });
      subLens.rotation.x = Math.PI / 2;
      subLens.position.set(lx, 0, 0.0045);
      oval.add(subLens);

      const subRim = makeSolidMesh(innerOvalRimGeo, metalRimMat, { castShadow: false });
      subRim.position.set(lx, 0, 0.0075);
      oval.add(subRim);
    }

    proxGroup.add(oval);
  }

  tagPart(proxGroup, 10, {
    anchor: new THREE.Vector3(0.155, 0.168, 0.230),
    normal: new THREE.Vector3(0.58, 0.12, 0.805),
    explode: new THREE.Vector3(0, 0.02, 0.14),
  });
  parts.set(10, proxGroup);
  root.add(proxGroup);

  // --------------------------------------------------------------------------
  // PIEZA 11: Sensores de detección de desniveles (3 luces cian bajo el frente)
  // --------------------------------------------------------------------------
  const cliffGroup = new THREE.Group();
  cliffGroup.name = 'part-11-cliff-sensors';

  const cliffPodShape = makeRoundedRectShape(0.058, 0.026, 0.008);
  const cliffPodGeo = new THREE.ExtrudeGeometry(cliffPodShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 10,
  });
  cliffPodGeo.translate(0, 0, -0.006);
  const cliffLightGeo = new RoundedBoxGeometry(0.036, 0.01, 0.006, 2, 0.003);

  for (const theta of [0, 0.54, -0.54]) {
    const { pos, quat } = baseSurfacePointAndQuat(0.252, 0.046, theta);
    const cliff = new THREE.Group();
    cliff.position.copy(pos);
    cliff.quaternion.copy(quat);

    const pod = makeSolidMesh(cliffPodGeo, glossBlackMat, { castShadow: false });
    cliff.add(pod);

    const lightBar = new THREE.Mesh(cliffLightGeo, cyanEmissiveMat);
    lightBar.position.z = 0.0085;
    cliff.add(lightBar);

    cliffGroup.add(cliff);
  }

  tagPart(cliffGroup, 11, {
    anchor: new THREE.Vector3(0, 0.046, 0.289),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0, -0.09, 0.20),
  });
  parts.set(11, cliffGroup);
  root.add(cliffGroup);

  // --------------------------------------------------------------------------
  // PIEZA 9: Carcasa / cuerpo principal (torre perla + paneles grises + logo)
  // --------------------------------------------------------------------------
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'part-9-shell';

  const torsoMesh = makeSolidMesh(createTorsoGeometry(72), shellPearlMat);
  bodyGroup.add(torsoMesh);

  // Paneles laterales gris claro con perfil diagonal (como en la foto)
  for (const side of [-1, 1]) {
    const panelGeo = createCurvedPanelGeometry({
      yMin: 0.232,
      yMax: 0.565,
      thetaStartFn: (v) => side * THREE.MathUtils.lerp(0.86, 1.98, Math.pow(v, 0.85)),
      thetaEndFn: (v) => side * THREE.MathUtils.lerp(2.58, 2.74, v),
      offset: 0.0024,
      tuck: -0.002,
      uSegs: 14,
      vSegs: 14,
    });
    if (side === -1) {
      // Invertir orden de caras al recorrer theta negativo
      const idx = panelGeo.getIndex();
      for (let i = 0; i < idx.count; i += 3) {
        const tmp = idx.array[i + 1];
        idx.array[i + 1] = idx.array[i + 2];
        idx.array[i + 2] = tmp;
      }
      idx.needsUpdate = true;
      panelGeo.computeVertexNormals();
    }
    const panelMesh = makeSolidMesh(panelGeo, shellSideGreyMat);
    bodyGroup.add(panelMesh);
  }

  // Compuerta técnica posterior sutil en gris claro
  const rearHatchGeo = createCurvedPanelGeometry({
    yMin: 0.61,
    yMax: 0.77,
    thetaStartFn: () => Math.PI - 0.42,
    thetaEndFn: () => Math.PI + 0.42,
    offset: 0.002,
    tuck: -0.0015,
    uSegs: 12,
    vSegs: 8,
  });
  const rearHatchMesh = makeSolidMesh(rearHatchGeo, shellSideGreyMat, { castShadow: false });
  bodyGroup.add(rearHatchMesh);

  // Logotipo frontal adaptado a la curvatura del torso
  // Logotipo frontal como placa plana (la proyección curva deformaba el texto)
  const logoInfo = torsoSurfaceInfo(0, 0.37);
  const logoDecalGeo = new THREE.PlaneGeometry(0.27, 0.135);
  const logoMesh = new THREE.Mesh(logoDecalGeo, logoMat);
  logoMesh.name = 'biblio-logo-decal';
  logoMesh.position.set(0, 0.37, logoInfo.z + 0.006);
  bodyGroup.add(logoMesh);

  tagPart(bodyGroup, 9, {
    anchor: new THREE.Vector3(-0.188, 0.455, 0.145),
    normal: new THREE.Vector3(-0.68, 0, 0.73),
    explode: new THREE.Vector3(0, 0.03, -0.12),
    isShell: true,
  });
  parts.set(9, bodyGroup);
  root.add(bodyGroup);

  // --------------------------------------------------------------------------
  // PIEZA 7: Compartimento / bandeja segura + libros
  // --------------------------------------------------------------------------
  const compGroup = new THREE.Group();
  compGroup.name = 'part-7-compartment';

  // Recubrimiento interior del hueco (z: -0.025 .. +0.182)
  const linerShape = makeRoundedFrameShape(0.282, 0.264, 0.036, 0.254, 0.238, 0.030);
  const linerGeo = new THREE.ExtrudeGeometry(linerShape, {
    depth: 0.205,
    bevelEnabled: false,
    curveSegments: 16,
  });
  const linerMesh = makeSolidMesh(linerGeo, interiorGreyMat);
  linerMesh.position.set(0, 0.716, -0.025);
  compGroup.add(linerMesh);

  const backWallGeo = new RoundedBoxGeometry(0.272, 0.254, 0.018, 2, 0.006);
  const backWallMesh = makeSolidMesh(backWallGeo, interiorGreyMat);
  backWallMesh.position.set(0, 0.716, -0.020);
  compGroup.add(backWallMesh);

  // Bandeja segura con bordes elevados y tapete antideslizante
  const trayBottom = makeSolidMesh(
    new RoundedBoxGeometry(0.244, 0.016, 0.184, 3, 0.006),
    trayGreyMat
  );
  trayBottom.position.set(0, 0.608, 0.080);
  compGroup.add(trayBottom);

  const trayPad = makeSolidMesh(
    new RoundedBoxGeometry(0.222, 0.004, 0.164, 2, 0.002),
    trayPadMat,
    { castShadow: false }
  );
  trayPad.position.set(0, 0.617, 0.080);
  compGroup.add(trayPad);

  const trayRimShape = makeRoundedFrameShape(0.246, 0.186, 0.024, 0.226, 0.166, 0.018);
  const trayRimGeo = new THREE.ExtrudeGeometry(trayRimShape, {
    depth: 0.030,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const trayRim = makeSolidMesh(trayRimGeo, trayGreyMat);
  trayRim.rotation.x = -Math.PI / 2;
  trayRim.position.set(0, 0.614, 0.080);
  compGroup.add(trayRim);

  // 4 libros de colores sobre la bandeja
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xf1eadb,
    roughness: 0.78,
    metalness: 0.0,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd9b85b,
    roughness: 0.35,
    metalness: 0.55,
  });

  function createBook({ width, height, depth, color, coverTex = null }) {
    const book = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({
      color: coverTex ? 0xffffff : color,
      map: coverTex || null,
      roughness: 0.55,
      metalness: 0.04,
    });
    const shell = makeSolidMesh(
      new RoundedBoxGeometry(width, height, depth, 2, 0.003),
      coverMat
    );
    shell.position.y = height / 2;
    book.add(shell);

    const pages = makeSolidMesh(
      new RoundedBoxGeometry(width * 0.76, height * 0.94, depth * 0.94, 1, 0.001),
      pagesMat,
      { castShadow: false }
    );
    pages.position.set(width * 0.14, height / 2, 0.002);
    book.add(pages);

    // Bandas doradas/claras en el lomo frontal (+Z)
    const spineBandGeo = new THREE.BoxGeometry(width * 0.8, 0.006, 0.002);
    for (const bandY of [height * 0.18, height * 0.82]) {
      const band = makeSolidMesh(spineBandGeo, goldAccentMat, { castShadow: false });
      band.position.set(0, bandY, depth / 2 + 0.0008);
      book.add(band);
    }

    return book;
  }

  const bookGreen = createBook({ width: 0.025, height: 0.155, depth: 0.114, color: 0x4c7a3a });
  bookGreen.position.set(-0.072, 0.619, 0.078);
  bookGreen.rotation.z = -0.04;
  compGroup.add(bookGreen);

  const bookYellow = createBook({ width: 0.020, height: 0.148, depth: 0.110, color: 0xc9a23a });
  bookYellow.position.set(-0.047, 0.619, 0.080);
  compGroup.add(bookYellow);

  const bookRed = createBook({ width: 0.022, height: 0.160, depth: 0.114, color: 0xa8322d });
  bookRed.position.set(-0.024, 0.619, 0.079);
  compGroup.add(bookRed);

  const bookBlue = createBook({
    width: 0.026,
    height: 0.162,
    depth: 0.116,
    color: 0x1e4e9a,
    coverTex: makeScienceBookCoverTexture(),
  });
  bookBlue.position.set(0.036, 0.619, 0.082);
  bookBlue.rotation.y = -0.32;
  compGroup.add(bookBlue);

  tagPart(compGroup, 7, {
    anchor: new THREE.Vector3(0, 0.70, 0.140),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0, 0, 0.18),
  });
  parts.set(7, compGroup);
  root.add(compGroup);

  // --------------------------------------------------------------------------
  // PIEZA 8: Antenas RFID (marco del compartimento + tiras LED cian verticales)
  // --------------------------------------------------------------------------
  const rfidGroup = new THREE.Group();
  rfidGroup.name = 'part-8-rfid';

  const rfidBezelShape = makeRoundedFrameShape(0.328, 0.302, 0.050, 0.254, 0.238, 0.030);
  const rfidBezelGeo = new THREE.ExtrudeGeometry(rfidBezelShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 3,
    curveSegments: 18,
  });
  const rfidBezel = makeSolidMesh(rfidBezelGeo, frameWhiteMat);
  rfidBezel.position.set(0, 0.716, 0.175);
  rfidGroup.add(rfidBezel);

  // Tiras LED cian verticales a los lados con curvas en extremos (estilo foto)
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.082, 0.583, 0.191),
      new THREE.Vector3(side * 0.132, 0.586, 0.191),
      new THREE.Vector3(side * 0.148, 0.618, 0.191),
      new THREE.Vector3(side * 0.151, 0.716, 0.191),
      new THREE.Vector3(side * 0.148, 0.814, 0.191),
      new THREE.Vector3(side * 0.132, 0.846, 0.191),
      new THREE.Vector3(side * 0.082, 0.849, 0.191),
    ]);
    const ledTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.0042, 10, false), cyanEmissiveMat);
    rfidGroup.add(ledTube);
  }

  // Contorno fino inferior/superior del labio interior
  const innerLipCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.100, 0.596, 0.188),
      new THREE.Vector3(0.0, 0.595, 0.188),
      new THREE.Vector3(0.100, 0.596, 0.188),
    ],
    false
  );
  const lowerAccent = new THREE.Mesh(new THREE.TubeGeometry(innerLipCurve, 16, 0.0024, 8, false), cyanEmissiveMat);
  rfidGroup.add(lowerAccent);

  tagPart(rfidGroup, 8, {
    anchor: new THREE.Vector3(0.151, 0.716, 0.194),
    normal: new THREE.Vector3(0.32, 0, 0.947),
    explode: new THREE.Vector3(0, 0, 0.32),
  });
  parts.set(8, rfidGroup);
  root.add(rfidGroup);

  // --------------------------------------------------------------------------
  // PIEZA 6: Escáner QR / código de barras (~0.925 m de altura)
  // --------------------------------------------------------------------------
  const qrGroup = new THREE.Group();
  qrGroup.name = 'part-6-qr-scanner';

  const qrPos = new THREE.Vector3(0, 0.924, 0.171);
  const qrOuterShape = makeRoundedRectShape(0.086, 0.050, 0.013);
  const qrOuterGeo = new THREE.ExtrudeGeometry(qrOuterShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 12,
  });
  qrOuterGeo.translate(0, 0, -0.009);
  const qrHousing = makeSolidMesh(qrOuterGeo, satinBlackMat);
  qrHousing.position.copy(qrPos);
  qrGroup.add(qrHousing);

  const qrCyanFrameShape = makeRoundedFrameShape(0.062, 0.032, 0.008, 0.052, 0.022, 0.005);
  const qrCyanFrameGeo = new THREE.ExtrudeGeometry(qrCyanFrameShape, {
    depth: 0.004,
    bevelEnabled: false,
    curveSegments: 10,
  });
  const qrCyanFrame = new THREE.Mesh(qrCyanFrameGeo, cyanEmissiveMat);
  qrCyanFrame.position.set(0, qrPos.y, qrPos.z + 0.009);
  qrGroup.add(qrCyanFrame);

  const qrWindow = makeSolidMesh(
    new RoundedBoxGeometry(0.050, 0.020, 0.006, 2, 0.002),
    glossBlackMat,
    { castShadow: false }
  );
  qrWindow.position.set(0, qrPos.y, qrPos.z + 0.008);
  qrGroup.add(qrWindow);

  const qrEye = makeSolidMesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.005, 16),
    metalRimMat,
    { castShadow: false }
  );
  qrEye.rotation.x = Math.PI / 2;
  qrEye.position.set(0, qrPos.y, qrPos.z + 0.0075);
  qrGroup.add(qrEye);

  tagPart(qrGroup, 6, {
    anchor: new THREE.Vector3(0, qrPos.y, qrPos.z + 0.013),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0, -0.01, 0.20),
  });
  parts.set(6, qrGroup);
  root.add(qrGroup);

  // --------------------------------------------------------------------------
  // PIEZA 4: Pantalla táctil (inclinada ~15° hacia arriba, CanvasTexture)
  // --------------------------------------------------------------------------
  const screenGroup = new THREE.Group();
  screenGroup.name = 'part-4-screen';

  const screenHolder = new THREE.Group();
  screenHolder.position.set(0, 1.078, 0.132);
  screenHolder.rotation.x = -0.2618; // ~15° hacia arriba

  const screenBezelShape = makeRoundedRectShape(0.336, 0.222, 0.020);
  const screenBezelGeo = new THREE.ExtrudeGeometry(screenBezelShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 3,
    curveSegments: 16,
  });
  screenBezelGeo.translate(0, 0, -0.009);
  const screenBezel = makeSolidMesh(screenBezelGeo, glossBlackMat);
  screenHolder.add(screenBezel);

  const screenBackBracket = makeSolidMesh(
    new RoundedBoxGeometry(0.28, 0.18, 0.028, 2, 0.008),
    satinBlackMat
  );
  screenBackBracket.position.z = -0.016;
  screenHolder.add(screenBackBracket);

  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.308, 0.192), screenDisplayMat);
  screenPlane.position.z = 0.0135;
  screenHolder.add(screenPlane);

  screenGroup.add(screenHolder);

  tagPart(screenGroup, 4, {
    anchor: new THREE.Vector3(0, 1.082, 0.148),
    normal: new THREE.Vector3(0, Math.sin(0.2618), Math.cos(0.2618)),
    explode: new THREE.Vector3(0, 0.02, 0.22),
  });
  parts.set(4, screenGroup);
  root.add(screenGroup);

  // --------------------------------------------------------------------------
  // PIEZA 2: Cámara RGB en la frente superior
  // --------------------------------------------------------------------------
  const camGroup = new THREE.Group();
  camGroup.name = 'part-2-rgb-camera';

  const camHolder = new THREE.Group();
  camHolder.position.set(0, 1.242, 0.082);
  camHolder.rotation.x = -0.22;

  const camPod = makeSolidMesh(
    new THREE.CylinderGeometry(0.023, 0.027, 0.016, 28),
    satinBlackMat
  );
  camPod.rotation.x = Math.PI / 2;
  camHolder.add(camPod);

  const camCyanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0175, 0.0028, 12, 28),
    cyanEmissiveMat
  );
  camCyanRing.position.z = 0.0085;
  camHolder.add(camCyanRing);

  const camInnerBarrel = makeSolidMesh(
    new THREE.CylinderGeometry(0.0135, 0.0135, 0.014, 24),
    glossBlackMat,
    { castShadow: false }
  );
  camInnerBarrel.rotation.x = Math.PI / 2;
  camInnerBarrel.position.z = 0.002;
  camHolder.add(camInnerBarrel);

  const camLens = makeSolidMesh(
    new THREE.SphereGeometry(0.010, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
    glossBlackMat,
    { castShadow: false }
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = 0.005;
  camHolder.add(camLens);

  camGroup.add(camHolder);

  tagPart(camGroup, 2, {
    anchor: new THREE.Vector3(0, 1.244, 0.094),
    normal: new THREE.Vector3(0, 0.22, 0.975),
    explode: new THREE.Vector3(0, 0.08, 0.16),
  });
  parts.set(2, camGroup);
  root.add(camGroup);

  // --------------------------------------------------------------------------
  // PIEZAS 3 y 5: Micrófonos direccionales (+X) y Altavoces integrados (-X)
  // --------------------------------------------------------------------------
  const grilleRingGeo = new THREE.TorusGeometry(0.022, 0.0018, 8, 28);
  const grilleDotGeo = new THREE.CylinderGeometry(0.0017, 0.0017, 0.004, 8);

  function buildPerforatedGrille(xSign) {
    const holder = new THREE.Group();
    const info = torsoSurfaceInfo(xSign * 0.60, 1.240);
    holder.position.set(info.x, info.y, info.z + 0.001);
    const outNormal = new THREE.Vector3(info.nx, 0.24, info.nz).normalize();
    holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), outNormal);

    const trim = makeSolidMesh(grilleRingGeo, shellSideGreyMat, { castShadow: false });
    holder.add(trim);

    const addDot = (dx, dy) => {
      const dot = makeSolidMesh(grilleDotGeo, satinBlackMat, { castShadow: false });
      dot.rotation.x = Math.PI / 2;
      dot.position.set(dx, dy, 0.0005);
      holder.add(dot);
    };

    addDot(0, 0);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      addDot(Math.cos(a) * 0.0072, Math.sin(a) * 0.0072);
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.15;
      addDot(Math.cos(a) * 0.0145, Math.sin(a) * 0.0145);
    }

    return { holder, pos: holder.position.clone(), normal: outNormal };
  }

  // Pieza 3: Micrófonos direccionales (derecha +X)
  const micsGroup = new THREE.Group();
  micsGroup.name = 'part-3-microphones';
  const micsBuilt = buildPerforatedGrille(1);
  micsGroup.add(micsBuilt.holder);
  tagPart(micsGroup, 3, {
    anchor: micsBuilt.pos.clone().addScaledVector(micsBuilt.normal, 0.004),
    normal: micsBuilt.normal,
    explode: new THREE.Vector3(0.16, 0.08, 0.12),
  });
  parts.set(3, micsGroup);
  root.add(micsGroup);

  // Pieza 5: Altavoces integrados (izquierda -X)
  const speakersGroup = new THREE.Group();
  speakersGroup.name = 'part-5-speakers';
  const spkBuilt = buildPerforatedGrille(-1);
  speakersGroup.add(spkBuilt.holder);
  tagPart(speakersGroup, 5, {
    anchor: spkBuilt.pos.clone().addScaledVector(spkBuilt.normal, 0.004),
    normal: spkBuilt.normal,
    explode: new THREE.Vector3(-0.16, 0.08, 0.12),
  });
  parts.set(5, speakersGroup);
  root.add(speakersGroup);

  // --------------------------------------------------------------------------
  // PIEZA 1: Sensor LiDAR 2D (cilindro negro + anillo cian en la cima, y=1.35)
  // --------------------------------------------------------------------------
  const lidarGroup = new THREE.Group();
  lidarGroup.name = 'part-1-lidar';

  const lidarProfile = [
    new THREE.Vector2(0, 1.278),
    new THREE.Vector2(0.072, 1.278),
    new THREE.Vector2(0.072, 1.288),
    new THREE.Vector2(0.068, 1.292),
    new THREE.Vector2(0.068, 1.341),
    new THREE.Vector2(0.062, 1.348),
    new THREE.Vector2(0.048, 1.350),
    new THREE.Vector2(0, 1.350),
  ];
  const lidarBody = makeSolidMesh(new THREE.LatheGeometry(lidarProfile, 44), glossBlackMat);
  lidarBody.position.z = -0.018;
  lidarGroup.add(lidarBody);

  const lidarOpticBand = makeSolidMesh(
    new THREE.CylinderGeometry(0.0665, 0.0665, 0.014, 44),
    satinBlackMat,
    { castShadow: false }
  );
  lidarOpticBand.position.set(0, 1.309, -0.018);
  lidarGroup.add(lidarOpticBand);

  const lidarCyanRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0695, 0.0695, 0.009, 44),
    cyanEmissiveMat
  );
  lidarCyanRing.position.set(0, 1.326, -0.018);
  lidarGroup.add(lidarCyanRing);

  tagPart(lidarGroup, 1, {
    anchor: new THREE.Vector3(0, 1.326, 0.052),
    normal: new THREE.Vector3(0, 0.12, 0.992),
    explode: new THREE.Vector3(0, 0.18, 0),
  });
  parts.set(1, lidarGroup);
  root.add(lidarGroup);

  // --------------------------------------------------------------------------
  // PIEZA 13: Unidad de cómputo y conectividad (interno)
  // --------------------------------------------------------------------------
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

  const computeCenter = new THREE.Vector3(0, 0.858, -0.078);
  const computeBox = makeSolidMesh(
    new RoundedBoxGeometry(0.145, 0.095, 0.095, 2, 0.01),
    computeCaseMat
  );
  computeBox.position.copy(computeCenter);
  computeGroup.add(computeBox);

  const finGeo = new THREE.BoxGeometry(0.115, 0.015, 0.005);
  for (let k = -2; k <= 2; k++) {
    const fin = makeSolidMesh(finGeo, heatsinkMat, { castShadow: false });
    fin.position.set(computeCenter.x, computeCenter.y + 0.052, computeCenter.z + k * 0.014);
    computeGroup.add(fin);
  }

  const computeLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.010, 0.006), cyanEmissiveMat);
  computeLed.position.set(computeCenter.x, computeCenter.y + 0.018, computeCenter.z + 0.048);
  computeGroup.add(computeLed);

  const antennaStub = makeSolidMesh(
    new THREE.CylinderGeometry(0.005, 0.006, 0.055, 12),
    satinBlackMat,
    { castShadow: false }
  );
  antennaStub.position.set(computeCenter.x + 0.055, computeCenter.y + 0.068, computeCenter.z - 0.025);
  computeGroup.add(antennaStub);

  const powerConduit = makeSolidMesh(
    new THREE.CylinderGeometry(0.010, 0.010, 0.42, 12),
    metalRimMat,
    { castShadow: false }
  );
  powerConduit.position.set(0, 0.60, -0.095);
  computeGroup.add(powerConduit);

  tagPart(computeGroup, 13, {
    anchor: computeCenter.clone(),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(0.26, 0.03, 0),
  });
  parts.set(13, computeGroup);
  root.add(computeGroup);

  // --------------------------------------------------------------------------
  // PIEZA 14: Batería y sistema de energía (bloque azul interno en la base)
  // --------------------------------------------------------------------------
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

  const batCenter = new THREE.Vector3(0, 0.132, -0.015);
  const batBlock = makeSolidMesh(
    new RoundedBoxGeometry(0.21, 0.105, 0.165, 3, 0.012),
    batteryBlueMat
  );
  batBlock.position.copy(batCenter);
  batteryGroup.add(batBlock);

  const bmsCap = makeSolidMesh(
    new RoundedBoxGeometry(0.175, 0.016, 0.135, 2, 0.005),
    satinBlackMat,
    { castShadow: false }
  );
  bmsCap.position.set(batCenter.x, batCenter.y + 0.056, batCenter.z);
  batteryGroup.add(bmsCap);

  const bmsStrap = makeSolidMesh(
    new THREE.BoxGeometry(0.214, 0.016, 0.169),
    amberBmsMat,
    { castShadow: false }
  );
  bmsStrap.position.set(batCenter.x, batCenter.y + 0.022, batCenter.z);
  batteryGroup.add(bmsStrap);

  const batLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.006), cyanEmissiveMat);
  batLed.position.set(batCenter.x, batCenter.y - 0.012, batCenter.z + 0.084);
  batteryGroup.add(batLed);

  tagPart(batteryGroup, 14, {
    anchor: batCenter.clone(),
    normal: new THREE.Vector3(0, 0, 1),
    explode: new THREE.Vector3(-0.26, -0.01, 0),
  });
  parts.set(14, batteryGroup);
  root.add(batteryGroup);

  // --------------------------------------------------------------------------
  // PIEZA 15: Botón de parada de emergencia (hongo rojo con base amarilla atrás)
  // --------------------------------------------------------------------------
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

  const rearInfo = torsoSurfaceInfo(Math.PI, 1.012);
  const eStopHolder = new THREE.Group();
  eStopHolder.position.set(0, 1.012, rearInfo.z + 0.003);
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
  const eStopCap = makeSolidMesh(new THREE.LatheGeometry(mushroomProfile, 28), eStopRedMat);
  eStopHolder.add(eStopCap);

  eStopGroup.add(eStopHolder);

  tagPart(eStopGroup, 15, {
    anchor: new THREE.Vector3(0, 1.012, rearInfo.z - 0.037),
    normal: new THREE.Vector3(0, 0, -1),
    explode: new THREE.Vector3(0, 0.03, -0.30),
  });
  parts.set(15, eStopGroup);
  root.add(eStopGroup);

  return { root, parts };
}
