const PHI = (1 + Math.sqrt(5)) / 2;

const RAW_VERTICES: [number, number, number][] = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
});

const ICOSAHEDRON_FACES: [number, number, number][] = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
];

const INNER_OCTAHEDRON_VERTICES: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const INNER_OCTAHEDRON_EDGES: [number, number][] = [
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [1, 2],
  [1, 3],
  [1, 4],
  [1, 5],
  [2, 4],
  [4, 3],
  [3, 5],
  [5, 2],
];

function rotatePoint(
  p: [number, number, number],
  rx: number,
  ry: number,
  rz: number
): [number, number, number] {
  let [x, y, z] = p;

  // Rotate around X
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  y = y1;
  z = z1;

  // Rotate around Y
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z * sy;
  const z2 = -x * sy + z * cy;
  x = x2;
  z = z2;

  // Rotate around Z
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x3 = x * cz - y * sz;
  const y3 = x * sz + y * cz;
  x = x3;
  y = y3;

  return [x, y, z];
}

export function renderIcosahedronBoss(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  animPhase: number,
  isTelegraphing: boolean,
  isFlashing: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, radius + 10, radius * 0.85, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer eldritch halo ring
  const haloScale = isTelegraphing ? 1.24 + Math.sin(animPhase * 4) * 0.08 : 1.12;
  ctx.strokeStyle = isTelegraphing
    ? 'rgba(236, 72, 153, 0.55)'
    : 'rgba(129, 140, 248, 0.25)';
  ctx.lineWidth = isTelegraphing ? 2 : 1.2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * haloScale, animPhase * 0.3, animPhase * 0.3 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Transform 3D vertices with subtle non-Euclidean harmonic warp
  const warpAmp = isTelegraphing ? 0.14 : 0.05;
  const projected = RAW_VERTICES.map((v, idx) => {
    const warp = 1 + Math.sin(animPhase * 2.2 + idx * 1.37) * warpAmp;
    const rotated = rotatePoint(
      [v[0] * warp, v[1] * warp, v[2] * warp],
      rotX,
      rotY,
      rotZ
    );
    const perspective = 3.2 / (3.2 - rotated[2] * 0.75);
    return {
      px: rotated[0] * radius * perspective,
      py: rotated[1] * radius * perspective,
      pz: rotated[2],
    };
  });

  // Sort faces back-to-front
  const sortedFaces = ICOSAHEDRON_FACES.map((face, idx) => {
    const a = projected[face[0]];
    const b = projected[face[1]];
    const c = projected[face[2]];
    const avgZ = (a.pz + b.pz + c.pz) / 3;
    return {face, a, b, c, avgZ, idx};
  }).sort((f1, f2) => f1.avgZ - f2.avgZ);

  // Draw back faces first, then inner counter-rotating core, then front faces
  const drawFace = (item: (typeof sortedFaces)[number]) => {
    const {a, b, c, avgZ, idx} = item;
    const depthNorm = (avgZ + 1) * 0.5;

    if (isFlashing) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + depthNorm * 0.45})`;
      ctx.strokeStyle = '#FFFFFF';
    } else if (isTelegraphing) {
      const hue = 290 + ((idx * 17) % 50);
      ctx.fillStyle = `hsla(${hue}, 65%, ${16 + depthNorm * 18}%, ${0.42 + depthNorm * 0.35})`;
      ctx.strokeStyle = `hsla(${hue}, 90%, ${62 + depthNorm * 22}%, ${0.55 + depthNorm * 0.45})`;
    } else {
      const hue = 225 + ((idx * 13) % 55);
      ctx.fillStyle = `hsla(${hue}, 48%, ${13 + depthNorm * 14}%, ${0.38 + depthNorm * 0.38})`;
      ctx.strokeStyle = `hsla(${hue - 20}, 85%, ${58 + depthNorm * 20}%, ${0.45 + depthNorm * 0.5})`;
    }

    ctx.lineWidth = avgZ > 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(a.px, a.py);
    ctx.lineTo(b.px, b.py);
    ctx.lineTo(c.px, c.py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  for (const f of sortedFaces) {
    if (f.avgZ <= 0) drawFace(f);
  }

  // Counter-rotating inner geometric core
  const innerScale = radius * (isTelegraphing ? 0.52 : 0.42);
  const innerProj = INNER_OCTAHEDRON_VERTICES.map((v) => {
    const r = rotatePoint(v, -rotX * 1.7, -rotY * 1.4, rotZ * 1.9);
    return [r[0] * innerScale, r[1] * innerScale] as [number, number];
  });

  ctx.strokeStyle = isFlashing
    ? '#FFFFFF'
    : isTelegraphing
      ? '#F472B6'
      : '#38BDF8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [i, j] of INNER_OCTAHEDRON_EDGES) {
    ctx.moveTo(innerProj[i][0], innerProj[i][1]);
    ctx.lineTo(innerProj[j][0], innerProj[j][1]);
  }
  ctx.stroke();

  // Bright center eye/singularity
  ctx.fillStyle = isFlashing
    ? '#FFFFFF'
    : isTelegraphing
      ? '#FDF2F8'
      : '#E0F2FE';
  ctx.beginPath();
  ctx.arc(0, 0, isTelegraphing ? 6.5 : 4.5, 0, Math.PI * 2);
  ctx.fill();

  for (const f of sortedFaces) {
    if (f.avgZ > 0) drawFace(f);
  }

  ctx.restore();
}
