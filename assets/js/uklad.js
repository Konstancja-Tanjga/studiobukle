// Układanie tkaniny na meblu ze zdjęcia: z mapy głębi liczymy powierzchnię mebla w centymetrach
// i rozwijamy na niej tkaninę tak, jak kładzie ją tapicer: po oparciu w dół, po siedzisku do przodu, po froncie w dół.
// Bez zależności od przeglądarki, działa w workerze (uklad-worker.js).

const DEPTH_CM = 62;      // typowa głębokość fotela, od oparcia do przodu siedziska
const HEIGHT_CM = 90;     // typowa wysokość fotela, krzesła i sofy
const FOCAL = 0.78;       // ogniskowa aparatu w telefonie względem dłuższego boku zdjęcia

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * disp: głębia z modelu (większa wartość = bliżej), siatka dn × dn rozciągnięta na całe zdjęcie
 * M: zaznaczone obicie, w × h; heightPx: wysokość całego mebla w pikselach tej siatki
 * Zwraca u, v: położenie na tkaninie w centymetrach dla każdego piksela siatki (NaN poza obiciem),
 * i cell: ile centymetrów ma piksel siatki
 */
export function unwrap(disp, dn, M, w, h, heightPx) {
  const n = w * h, idx = new Int32Array(n).fill(-1), px = [];
  // Skrajne piksele mają głębię zmieszaną z tłem, więc liczymy bez nich, a upsample() dociąga wzór do krawędzi
  const all = M; M = new Uint8Array(n);
  for (let i = w; i < n - w; i++) if (all[i] && all[i - 1] && all[i + 1] && all[i - w] && all[i + w]) M[i] = 1;
  for (let i = 0; i < n; i++) if (M[i]) { idx[i] = px.length; px.push(i); }
  const m = px.length; if (m < 200) return null;

  // Głębia w siatce roboczej
  let d = new Float32Array(n);
  for (let y = 0, i = 0; y < h; y++) {
    const fy = Math.min(dn - 1.001, Math.max(0, (y + .5) * dn / h - .5)), y0 = fy | 0, ay = fy - y0;
    for (let x = 0; x < w; x++, i++) {
      const fx = Math.min(dn - 1.001, Math.max(0, (x + .5) * dn / w - .5)), x0 = fx | 0, ax = fx - x0, q = y0 * dn + x0;
      d[i] = (disp[q] * (1 - ax) + disp[q + 1] * ax) * (1 - ay) + (disp[q + dn] * (1 - ax) + disp[q + dn + 1] * ax) * ay;
    }
  }
  const sorted = Float32Array.from(px, i => d[i]).sort(), lo = sorted[m * 0.03 | 0], hi = sorted[m * 0.97 | 0];
  if (!(hi > lo)) return null;
  const jump = (hi - lo) * 0.07;

  // Lekkie wygładzenie, które nie rozmywa krawędzi
  for (let pass = 0; pass < 6; pass++) {
    const o = d.slice();
    for (const i of px) {
      let s = d[i] * 2, c = 2; const x = i % w;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && M[j] && Math.abs(d[j] - d[i]) < jump) { s += d[j]; c++; }
      o[i] = s / c;
    }
    d = o;
  }

  // Punkty w centymetrach (x w prawo, y w dół, z od aparatu)
  const f = FOCAL * Math.max(w, h), z0 = f * HEIGHT_CM / heightPx, half = Math.min(DEPTH_CM / 2, z0 * 0.3);
  const near = 1 / (z0 - half), far = 1 / (z0 + half), a = (near - far) / (hi - lo), b = far - a * lo;
  const P = new Float32Array(m * 3);
  for (let k = 0; k < m; k++) {
    const i = px[k], z = 1 / Math.max(near * 0.35, Math.min(near * 2, a * d[i] + b));
    P[k * 3] = (i % w - w / 2) * z / f; P[k * 3 + 1] = ((i / w | 0) - h / 2) * z / f; P[k * 3 + 2] = z;
  }
  // Sąsiedzi na tej samej powierzchni: bez skoku głębi
  const R = new Int32Array(m).fill(-1), D = new Int32Array(m).fill(-1), Lf = new Int32Array(m).fill(-1), U = new Int32Array(m).fill(-1);
  const joined = (p, q) => Math.abs(P[p * 3 + 2] - P[q * 3 + 2]) < P[p * 3 + 2] / f * 7;
  for (let k = 0; k < m; k++) {
    const i = px[k];
    if (i % w < w - 1 && M[i + 1]) { const q = idx[i + 1]; if (joined(k, q)) { R[k] = q; Lf[q] = k; } }
    if (i + w < n && M[i + w]) { const q = idx[i + w]; if (joined(k, q)) { D[k] = q; U[q] = k; } }
  }

  // Normalne, zwrócone do aparatu
  let N = new Float32Array(m * 3);
  for (let k = 0; k < m; k++) {
    const r = R[k] < 0 ? k : R[k], l = Lf[k] < 0 ? k : Lf[k], u = U[k] < 0 ? k : U[k], e = D[k] < 0 ? k : D[k];
    const ax = P[r * 3] - P[l * 3], ay = P[r * 3 + 1] - P[l * 3 + 1], az = P[r * 3 + 2] - P[l * 3 + 2];
    const bx = P[e * 3] - P[u * 3], by = P[e * 3 + 1] - P[u * 3 + 1], bz = P[e * 3 + 2] - P[u * 3 + 2];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const s = Math.hypot(x, y, z);
    if (!s) continue;
    const g = (z > 0 ? -1 : 1) / s; N[k * 3] = x * g; N[k * 3 + 1] = y * g; N[k * 3 + 2] = z * g;
  }
  for (let pass = 0; pass < 8; pass++) {
    const o = N.slice();
    for (let k = 0; k < m; k++) for (const q of [R[k], Lf[k], U[k], D[k]]) if (q >= 0) { o[k * 3] += N[q * 3]; o[k * 3 + 1] += N[q * 3 + 1]; o[k * 3 + 2] += N[q * 3 + 2]; }
    for (let k = 0; k < m; k++) { const s = Math.hypot(o[k * 3], o[k * 3 + 1], o[k * 3 + 2]) || 1; o[k * 3] /= s; o[k * 3 + 1] /= s; o[k * 3 + 2] /= s; }
    N = o;
  }

  // Ustawienie mebla: nachylenie aparatu i obrót, przy których najwięcej powierzchni jest pozioma, przednia albo boczna
  let best = -1, up, fwd, lat;
  const step = Math.max(1, m / 3000 | 0);
  for (let pitch = 4; pitch <= 48; pitch += 4) for (let yaw = -44; yaw <= 44; yaw += 4) {
    const cp = Math.cos(pitch * Math.PI / 180), sp = Math.sin(pitch * Math.PI / 180), cy = Math.cos(yaw * Math.PI / 180), sy = Math.sin(yaw * Math.PI / 180);
    const u = [0, -cp, -sp], g = [0, sp, -cp], F = [sy, g[1] * cy, g[2] * cy], S = [cy, -g[1] * sy, -g[2] * sy];
    let score = 0;
    for (let k = 0; k < m; k += step) {
      const x = N[k * 3], y = N[k * 3 + 1], z = N[k * 3 + 2];
      const c = Math.max(Math.abs(x * u[0] + y * u[1] + z * u[2]), Math.abs(x * F[0] + y * F[1] + z * F[2]), Math.abs(x * S[0] + y * S[1] + z * S[2]));
      score += c ** 8;
    }
    score *= 1 - 0.002 * Math.abs(yaw) - 0.002 * Math.abs(pitch - 16);
    if (score > best) { best = score; up = u; fwd = F; lat = S; }
  }

  // Kierunki tkaniny w każdym punkcie: T w dół (na siedzisku do przodu), S w poprzek
  const T = new Float32Array(m * 3), S = new Float32Array(m * 3);
  for (let k = 0; k < m; k++) {
    const x = N[k * 3], y = N[k * 3 + 1], z = N[k * 3 + 2], q = smooth(0.45, 0.85, x * up[0] + y * up[1] + z * up[2]);
    let tx = -up[0] * (1 - q) + fwd[0] * q, ty = -up[1] * (1 - q) + fwd[1] * q, tz = -up[2] * (1 - q) + fwd[2] * q;
    const dot = tx * x + ty * y + tz * z; tx -= dot * x; ty -= dot * y; tz -= dot * z;
    const s = Math.hypot(tx, ty, tz) || 1; tx /= s; ty /= s; tz /= s;
    T[k * 3] = tx; T[k * 3 + 1] = ty; T[k * 3 + 2] = tz;
    let sx = ty * z - tz * y, sy = tz * x - tx * z, sz = tx * y - ty * x;   // T × N: w prawo, gdy patrzymy z przodu
    S[k * 3] = sx; S[k * 3 + 1] = sy; S[k * 3 + 2] = sz;
  }

  // Najmniejsze kwadraty: u i v, których przyrosty zgadzają się z odległościami na powierzchni
  const wr = new Float32Array(m), wd = new Float32Array(m), gu = [new Float32Array(m), new Float32Array(m)], gv = [new Float32Array(m), new Float32Array(m)];
  for (let k = 0; k < m; k++) for (const [Q, W, c] of [[R, wr, 0], [D, wd, 1]]) {
    const q = Q[k]; if (q < 0) continue;
    const x = P[q * 3] - P[k * 3], y = P[q * 3 + 1] - P[k * 3 + 1], z = P[q * 3 + 2] - P[k * 3 + 2];
    const A = X => ((X[k * 3] + X[q * 3]) * x + (X[k * 3 + 1] + X[q * 3 + 1]) * y + (X[k * 3 + 2] + X[q * 3 + 2]) * z) / 2;
    gu[c][k] = A(S); gv[c][k] = A(T);
    const turn = (S[k * 3] - S[q * 3]) ** 2 + (S[k * 3 + 1] - S[q * 3 + 1]) ** 2 + (S[k * 3 + 2] - S[q * 3 + 2]) ** 2;
    const base = P[k * 3 + 2] / f, len = (x * x + y * y + z * z) / (base * base);
    W[k] = Math.exp(-turn * 120) / (1 + len) + 0.002;   // na szwie między bokiem a siedziskiem wzór może się przerwać
  }
  const solve = g => {
    const x = new Float32Array(m), r = new Float32Array(m), diag = new Float32Array(m).fill(1e-7);
    for (let k = 0; k < m; k++) for (const [Q, W, c] of [[R, wr, 0], [D, wd, 1]]) { const q = Q[k]; if (q < 0) continue; const v = W[k] * g[c][k]; r[q] += v; r[k] -= v; diag[k] += W[k]; diag[q] += W[k]; }
    const z = r.map((v, k) => v / diag[k]), p = z.slice(), Ap = new Float32Array(m);
    let rz = 0; for (let k = 0; k < m; k++) rz += r[k] * z[k];
    const stop = rz * 1e-6;
    for (let it = 0; it < 700 && rz > stop; it++) {
      for (let k = 0; k < m; k++) Ap[k] = 1e-7 * p[k];
      for (let k = 0; k < m; k++) {
        let q = R[k]; if (q >= 0) { const v = wr[k] * (p[k] - p[q]); Ap[k] += v; Ap[q] -= v; }
        q = D[k]; if (q >= 0) { const v = wd[k] * (p[k] - p[q]); Ap[k] += v; Ap[q] -= v; }
      }
      let pAp = 0; for (let k = 0; k < m; k++) pAp += p[k] * Ap[k];
      const al = rz / pAp; let nz = 0;
      for (let k = 0; k < m; k++) { x[k] += al * p[k]; r[k] -= al * Ap[k]; z[k] = r[k] / diag[k]; nz += r[k] * z[k]; }
      const be = nz / rz; rz = nz; for (let k = 0; k < m; k++) p[k] = z[k] + be * p[k];
    }
    return x;
  };
  const xu = solve(gu), xv = solve(gv);

  const u = new Float32Array(n).fill(NaN), v = new Float32Array(n).fill(NaN);
  // Strzępy przy krawędziach (kilka pikseli bez połączenia z resztą) pomijamy
  const seen = new Uint8Array(m);
  for (let s = 0; s < m; s++) {
    if (seen[s]) continue;
    const part = [s]; seen[s] = 1;
    for (let c = 0; c < part.length; c++) for (const q of [R[part[c]], Lf[part[c]], U[part[c]], D[part[c]]]) if (q >= 0 && !seen[q]) { seen[q] = 1; part.push(q); }
    if (part.length > m * 0.004) for (const k of part) { u[px[k]] = xu[k]; v[px[k]] = xv[k]; }
  }
  return { u, v, w, h, cell: z0 / f };
}

/**
 * Przenosi u, v z siatki na zdjęcie W × H. Każdy piksel łączy cztery najbliższe punkty siatki, ale tylko te,
 * które leżą na tej samej powierzchni, więc na szwach i krawędziach wzór się nie rozmazuje.
 * size: ile centymetrów tkaniny mieści się w pikselu zdjęcia (do wyboru ostrości próbki)
 */
export function upsample({ u, v, w, h, cell }, W, H) {
  const n = w * h, ux = new Float32Array(n), uy = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n), lim = cell * 5;
  const slope = (a, i, p, q) => {   // nachylenie z sąsiadów na tej samej powierzchni
    let s = 0, c = 0;
    if (p >= 0 && Math.abs(a[i] - a[p]) < lim) { s += a[i] - a[p]; c++; }
    if (q >= 0 && Math.abs(a[q] - a[i]) < lim) { s += a[q] - a[i]; c++; }
    return c ? s / c : 0;
  };
  for (let i = 0; i < n; i++) if (u[i] === u[i]) {
    const x = i % w, l = x ? i - 1 : -1, r = x < w - 1 ? i + 1 : -1, t = i - w, b = i + w < n ? i + w : -1;
    ux[i] = slope(u, i, l, r); uy[i] = slope(u, i, t, b); vx[i] = slope(v, i, l, r); vy[i] = slope(v, i, t, b);
  }
  // Kilka pikseli zapasu na zewnątrz, żeby tkanina sięgała miękkiej krawędzi zaznaczenia
  u = u.slice(); v = v.slice();
  for (let pass = 0; pass < 8; pass++) {
    const add = [];
    for (let i = 0; i < n; i++) if (u[i] !== u[i]) {
      const x = i % w; let from = -1, a = 0, b = 0, c = 0;
      for (const [j, dx, dy] of [[x ? i - 1 : -1, 1, 0], [x < w - 1 ? i + 1 : -1, -1, 0], [i - w, 0, 1], [i + w < n ? i + w : -1, 0, -1]]) {
        if (j < 0 || u[j] !== u[j]) continue;
        const p = u[j] + ux[j] * dx + uy[j] * dy, q = v[j] + vx[j] * dx + vy[j] * dy;
        if (from < 0) from = j; else if (Math.abs(p - a / c) > lim || Math.abs(q - b / c) > lim) continue;
        a += p; b += q; c++;
      }
      if (c) add.push([i, from, a / c, b / c]);
    }
    for (const [i, j, a, b] of add) { u[i] = a; v[i] = b; ux[i] = ux[j]; uy[i] = uy[j]; vx[i] = vx[j]; vy[i] = vy[j]; }
  }
  const U = new Float32Array(W * H).fill(NaN), V = new Float32Array(W * H), size = new Float32Array(W * H), kx = w / W, ky = h / H, tol = cell * 1.5;
  for (let y = 0, o = 0; y < H; y++) {
    const fy = Math.min(h - 1, Math.max(0, (y + .5) * ky - .5)), y0 = Math.min(h - 2, fy | 0), ay = fy - y0;
    for (let x = 0; x < W; x++, o++) {
      const fx = Math.min(w - 1, Math.max(0, (x + .5) * kx - .5)), x0 = Math.min(w - 2, fx | 0), ax = fx - x0;
      const near = (y0 + (ay > .5)) * w + x0 + (ax > .5); if (u[near] !== u[near]) continue;
      const nx = fx - near % w, ny = fy - (near / w | 0), ru = u[near] + ux[near] * nx + uy[near] * ny, rv = v[near] + vx[near] * nx + vy[near] * ny;
      let su = 0, sv = 0, sw = 0;
      for (let c = 0; c < 4; c++) {
        const cx = c & 1, cy = c >> 1, i = (y0 + cy) * w + x0 + cx; if (u[i] !== u[i]) continue;
        const dx = ax - cx, dy = ay - cy, a = u[i] + ux[i] * dx + uy[i] * dy, b = v[i] + vx[i] * dx + vy[i] * dy;
        if (Math.abs(a - ru) > tol || Math.abs(b - rv) > tol) continue;
        const g = (1 - Math.abs(dx)) * (1 - Math.abs(dy)) + 1e-4; su += a * g; sv += b * g; sw += g;
      }
      U[o] = su / sw; V[o] = sv / sw;
      size[o] = Math.max(Math.hypot(ux[near], vx[near]) * kx, Math.hypot(uy[near], vy[near]) * ky);
    }
  }
  return { U, V, size };
}
