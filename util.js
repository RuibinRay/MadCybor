// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Small maths shared by every file: easing, angles, seeded noise, canvas textures.
'use strict';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const approach = (v, t, s) => (v < t ? Math.min(t, v + s) : Math.max(t, v - s));
const damp = (v, t, k, dt) => t + (v - t) * Math.exp(-k * dt); // frame-rate independent easing
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const fmt = (v, d = 0) => (Number.isFinite(v) ? v : 0).toFixed(d);
const clockShort = t => { const n = Math.round(t), m = Math.floor(n / 60); return m + ':' + String(n - m * 60).padStart(2, '0'); }; // for a par or a limit
const clockText = t => { const n = Math.max(0, Math.floor(t * 10 + 1e-6)), m = Math.floor(n / 600), q = n - m * 600; return m + ':' + String(Math.floor(q / 10)).padStart(2, '0') + '.' + (q % 10); };

/** A small seeded generator, for looks and for building the map: never for play (that is rng()). */
function mulberry(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const vr = mulberry(90210); // look-only randomness: sparks, shake, flicker

// ---- Noise: gradient noise from one shuffled table, the same map every time ----------------------
const PERM = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
(() => { const r = mulberry(7103), p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; for (let i = 0; i < 256; i++) { const a = r() * TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); } })();
/** 2D noise, about -1 to 1. */
function n2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = yi & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = PERM[PERM[X] + Y], b = PERM[PERM[X + 1] + Y], c = PERM[PERM[X] + Y + 1], d = PERM[PERM[X + 1] + Y + 1];
  const p = GX[a] * fx + GY[a] * fy, q = GX[b] * (fx - 1) + GY[b] * fy, r = GX[c] * fx + GY[c] * (fy - 1), s = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  return (p + (q - p) * u + ((r + (s - r) * u) - (p + (q - p) * u)) * v) * 1.55;
}
function fbm(x, y, o) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += n2(x, y) * a; n += a; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; } return s / n; }
/** Ridged noise, 0 to 1: sharp crests for mountains. */
function ridge(x, y, o) { let s = 0, a = 0.5, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(n2(x, y)); r *= r; s += r * a * w; n += a; w = clamp(r * 1.6, 0, 1); x = x * 2.07 + 5.3; y = y * 2.07 + 11.9; a *= 0.5; } return s / n; }
/** Cheap 3D noise, for cave walls: three planes of the 2D one. */
function n3(x, y, z) { return (n2(x + y * 0.31, z - y * 0.17) + n2(y + 41.7, x * 0.9 + 3.1) + n2(z - 12.4, y * 1.1 + 8.8)) * 0.5; }

// ---- Textures drawn in code ---------------------------------------------------------------------------
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.aniso || 4; return t;
}
let _dot = null;
function softDot() { return _dot || (_dot = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,0.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, { clamp: true })); }
function imageTex(uri, o = {}) { const im = new Image(), t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; im.onload = () => { t.needsUpdate = true; }; im.src = uri; return t; }

const UI_FONT = '"Bahnschrift","DIN Alternate","Segoe UI","Roboto","Helvetica Neue",Arial,sans-serif';
const MATH_FONT = '"Cambria Math","STIX Two Math","Cambria","Times New Roman",serif'; // equations read as equations
const MONO_FONT = '"Cascadia Mono","Consolas","SF Mono","Menlo","Roboto Mono",monospace';
