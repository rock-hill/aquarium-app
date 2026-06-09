export interface Agent {
  x: number; y: number;
  vx: number; vy: number;
  speed: number;
  wander: number;
  w: number; h: number;
}

export interface Bounds { w: number; h: number; }

export interface WanderCfg {
  turnRate?: number;
  wallMargin?: number;
  wallForce?: number;
  speedVariance?: number;
}

export interface FlockCfg extends WanderCfg {
  separationDist?: number;
  separationForce?: number;
  alignmentForce?: number;
  cohesionForce?: number;
}

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function length(vx: number, vy: number) {
  return Math.sqrt(vx * vx + vy * vy);
}

function normalize(vx: number, vy: number): [number, number] {
  const l = length(vx, vy);
  return l > 0 ? [vx / l, vy / l] : [0, 0];
}

export function wanderStep(a: Agent, dt: number, b: Bounds, cfg: WanderCfg = {}): void {
  const {
    turnRate = 1.2,
    wallMargin = 40,
    wallForce = 180,
    speedVariance = 0.15,
  } = cfg;

  // ゆっくりランダムに方向を変える
  a.wander += (Math.random() - 0.5) * turnRate * dt;

  // 希望速度ベクトル
  let ax = Math.cos(a.wander) * a.speed;
  let ay = Math.sin(a.wander) * a.speed;

  // ソフト壁回避：端に近いほど内向きの力
  const lx = a.x - a.w / 2;
  const rx = b.w - a.x - a.w / 2;
  const ty = a.y - a.h / 2;
  const by = b.h - a.y - a.h / 2;

  if (lx < wallMargin) ax += wallForce * (1 - lx / wallMargin) * dt;
  if (rx < wallMargin) ax -= wallForce * (1 - rx / wallMargin) * dt;
  if (ty < wallMargin) ay += wallForce * (1 - ty / wallMargin) * dt;
  if (by < wallMargin) ay -= wallForce * (1 - by / wallMargin) * dt;

  // 速度に向きを滲ませる（急に向き変えない）
  const smooth = Math.min(dt * 3, 1);
  a.vx += (ax - a.vx) * smooth;
  a.vy += (ay - a.vy) * smooth;

  // 速度クランプ
  const maxSpeed = a.speed * (1 + speedVariance);
  const minSpeed = a.speed * (1 - speedVariance);
  const spd = length(a.vx, a.vy);
  if (spd > maxSpeed) { a.vx *= maxSpeed / spd; a.vy *= maxSpeed / spd; }
  if (spd < minSpeed && spd > 0) { a.vx *= minSpeed / spd; a.vy *= minSpeed / spd; }

  a.x += a.vx * dt;  // x はラップ＋フェードで処理するためクランプしない
  a.y = clamp(a.y + a.vy * dt, a.h / 2, b.h - a.h / 2);
}

export function flockStep(members: Agent[], dt: number, b: Bounds, cfg: FlockCfg = {}): void {
  const {
    separationDist = 40,
    separationForce = 200,
    alignmentForce = 0.4,
    cohesionForce = 0.06,
    turnRate = 0.8,
    wallMargin = 30,
    wallForce = 150,
  } = cfg;

  const n = members.length;
  if (n === 0) return;

  const forces = members.map(() => ({ ax: 0, ay: 0 }));

  for (let i = 0; i < n; i++) {
    const a = members[i];
    let sepX = 0, sepY = 0;
    let avgVx = 0, avgVy = 0, avgX = 0, avgY = 0;
    let count = 0;

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const b2 = members[j];
      const dx = a.x - b2.x;
      const dy = a.y - b2.y;
      const dist = length(dx, dy);
      if (dist < separationDist && dist > 0) {
        sepX += (dx / dist) * (separationDist - dist) / separationDist;
        sepY += (dy / dist) * (separationDist - dist) / separationDist;
      }
      avgVx += b2.vx; avgVy += b2.vy;
      avgX += b2.x;   avgY += b2.y;
      count++;
    }

    forces[i].ax += sepX * separationForce * dt;
    forces[i].ay += sepY * separationForce * dt;

    if (count > 0) {
      forces[i].ax += (avgVx / count - a.vx) * alignmentForce;
      forces[i].ay += (avgVy / count - a.vy) * alignmentForce;
      forces[i].ax += (avgX / count - a.x) * cohesionForce;
      forces[i].ay += (avgY / count - a.y) * cohesionForce;
    }

    // 壁回避
    const lx = a.x - a.w / 2;
    const rx = b.w - a.x - a.w / 2;
    const ty = a.y - a.h / 2;
    const by2 = b.h - a.y - a.h / 2;
    if (lx < wallMargin) forces[i].ax += wallForce * (1 - lx / wallMargin) * dt;
    if (rx < wallMargin) forces[i].ax -= wallForce * (1 - rx / wallMargin) * dt;
    if (ty < wallMargin) forces[i].ay += wallForce * (1 - ty / wallMargin) * dt;
    if (by2 < wallMargin) forces[i].ay -= wallForce * (1 - by2 / wallMargin) * dt;

    // wander
    a.wander += (Math.random() - 0.5) * turnRate * dt;
    forces[i].ax += Math.cos(a.wander) * a.speed * 0.3;
    forces[i].ay += Math.sin(a.wander) * a.speed * 0.3;
  }

  for (let i = 0; i < n; i++) {
    const a = members[i];
    const smooth = Math.min(dt * 4, 1);
    a.vx += forces[i].ax * smooth;
    a.vy += forces[i].ay * smooth;

    const spd = length(a.vx, a.vy);
    if (spd > a.speed * 1.5) { a.vx *= a.speed * 1.5 / spd; a.vy *= a.speed * 1.5 / spd; }
    if (spd < a.speed * 0.3 && spd > 0) { a.vx *= a.speed * 0.3 / spd; a.vy *= a.speed * 0.3 / spd; }

    a.x += a.vx * dt;  // x はラップ＋フェードで処理するためクランプしない
    a.y = clamp(a.y + a.vy * dt, a.h / 2, b.h - a.h / 2);
  }
}

export function seekStep(a: Agent, target: { x: number; y: number }, dt: number, b: Bounds): void {
  const dx = target.x - a.x;
  const dy = target.y - a.y;
  const dist = length(dx, dy);
  if (dist < 2) return;

  const [nx, ny] = normalize(dx, dy);
  const desired = a.speed * 1.2;
  a.vx += (nx * desired - a.vx) * Math.min(dt * 2.5, 1);
  a.vy += (ny * desired - a.vy) * Math.min(dt * 2.5, 1);

  a.x = clamp(a.x + a.vx * dt, a.w / 2, b.w - a.w / 2);
  a.y = clamp(a.y + a.vy * dt, a.h / 2, b.h - a.h / 2);
}

export function wrapBird(a: Agent, b: Bounds): void {
  if (a.x > b.w + a.w) { a.x = -a.w; }
  if (a.x < -a.w)       { a.x = b.w + a.w; }
  a.y = clamp(a.y + a.vy * 0.016, a.h / 2, b.h - a.h / 2);
}
