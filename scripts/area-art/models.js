/** The five pictures on the homepage's area cards, each built out of small blocks. x is right, y up, z forward. */
const SIZE = 72;

function builder() {
  const cells = new Uint8Array(SIZE ** 3);
  const palette = [[0, 0, 0, 0]];
  const known = new Map();
  /** `glow` above 0 makes a block give off light. */
  const paint = (hex, glow = 0) => {
    const key = hex + glow;
    if (!known.has(key)) {
      const part = (at) => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2;
      palette.push([part(1), part(3), part(5), glow]);
      known.set(key, palette.length - 1);
    }
    return known.get(key);
  };
  const set = (x, y, z, color) => {
    if (x < 0 || y < 0 || z < 0 || x >= SIZE || y >= SIZE || z >= SIZE) return;
    cells[Math.round(x) + SIZE * (Math.round(y) + SIZE * Math.round(z))] = color ? (Array.isArray(color) ? paint(...color) : paint(color)) : 0;
  };
  const get = (x, y, z) => cells[x + SIZE * (y + SIZE * z)];
  const fill = (x0, y0, z0, x1, y1, z1, color, inside = () => true) => {
    for (let z = Math.floor(z0); z < z1; z++) for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++)
      if (inside(x + 0.5, y + 0.5, z + 0.5)) set(x, y, z, typeof color === "function" ? color(x, y, z) : color);
  };
  /** A box with its upright edges rounded off. */
  const slab = (x0, y0, z0, x1, y1, z1, color, r = 3) =>
    fill(x0, y0, z0, x1, y1, z1, color, (x, _, z) => {
      const [dx, dz] = [Math.max(x0 + r - x, x - x1 + r, 0), Math.max(z0 + r - z, z - z1 + r, 0)];
      return dx * dx + dz * dz <= r * r + 0.3;
    });
  /** A box rounded on every edge. */
  const pebble = (x0, y0, z0, x1, y1, z1, color, r = 3) =>
    fill(x0, y0, z0, x1, y1, z1, color, (x, y, z) => {
      const d = [Math.max(x0 + r - x, x - x1 + r, 0), Math.max(y0 + r - y, y - y1 + r, 0), Math.max(z0 + r - z, z - z1 + r, 0)];
      return d[0] ** 2 + d[1] ** 2 + d[2] ** 2 <= r * r + 0.3;
    });
  const ball = (x, y, z, r, color, squash = 1) =>
    fill(x - r - 1, y - r - 1, z - r - 1, x + r + 1, y + r + 1, z + r + 1, color, (a, b, c) => (a - x) ** 2 + ((b - y) / squash) ** 2 + (c - z) ** 2 <= r * r);
  /** An upright round tower; `r` may be a function of height. */
  const tower = (x, z, y0, y1, r, color) =>
    fill(x - 14, y0, z - 14, x + 14, y1, z + 14, color, (a, b, c) => Math.hypot(a - x, c - z) <= (typeof r === "function" ? r(b) : r));
  return { cells, palette, set, get, fill, slab, pebble, ball, tower };
}

const rough = (x, y, z) => {
  const n = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.55;
  return n - Math.floor(n);
};
const pick = (colors) => (x, y, z) => colors[Math.floor(rough(x, y, z) * colors.length)];

const models = {
  systems() {
    const b = builder();
    b.slab(4, 0, 12, 68, 3, 60, "#24443f", 6);
    b.slab(6, 3, 14, 66, 4, 58, (x, _, z) => ((x + z) % 8 === 0 ? "#3c7a6b" : "#2f5f55"), 5);
    const rack = (x, z, height, body, trim) => {
      b.slab(x, 4, z, x + 16, height, z + 15, body, 2);
      b.fill(x, height - 1, z, x + 16, height + 1, z + 15, trim);
      b.fill(x + 3, height + 1, z + 3, x + 13, height + 2, z + 12, (a) => (a % 2 ? "#17211f" : trim));
      for (let y = 6; y < height - 5; y += 5) {
        b.fill(x + 2, y, z + 14, x + 14, y + 4, z + 15, "#121b1a");
        b.fill(x + 2, y, z + 15, x + 14, y + 1, z + 16, trim);
        b.fill(x + 9, y + 2, z + 15, x + 13, y + 3, z + 16, "#5c716c");
        [["#3dffb8", 5], ["#3dffb8", 5], rough(x, y, 1) > 0.55 ? ["#ffb938", 6] : ["#3dffb8", 5]].forEach((light, i) => b.set(x + 3 + i * 2, y + 2, z + 14, light));
        b.fill(x + 15, y + 1, z + 3, x + 16, y + 3, z + 12, (_, __, c) => (c % 2 ? "#121b1a" : body));
      }
    };
    rack(7, 18, 40, "#e8f5ef", "#36d6a0");
    rack(49, 18, 30, "#36c795", "#e8f5ef");
    // Where everything meets.
    b.slab(28, 4, 28, 44, 12, 44, "#e8f5ef", 4);
    b.slab(29, 12, 29, 43, 13, 43, "#36d6a0", 4);
    b.pebble(31, 14, 31, 41, 24, 41, ["#35f2ac", 2.6], 3);
    b.fill(33, 6, 43, 39, 10, 45, "#121b1a");
    b.fill(34, 7, 44, 38, 9, 45, ["#ffb938", 5]);
    const parcels = [["#ffb938", 5], ["#ff5d8f", 5], ["#5aa9ff", 5], ["#35f2ac", 5]];
    let step = 0;
    const pipe = (points) => {
      for (let i = 0; i + 1 < points.length; i++) {
        const [from, to] = [points[i], points[i + 1]];
        const long = Math.max(...from.map((v, a) => Math.abs(to[a] - v)));
        for (let k = 0; k <= long; k++, step++) {
          const at = from.map((v, a) => Math.round(v + ((to[a] - v) * k) / long));
          const loaded = step % 9 < 3;
          const color = loaded ? parcels[Math.floor(step / 9) % 4] : step % 9 === 3 || step % 9 === 8 ? "#c6d8d2" : "#7f9b94";
          b.fill(at[0] - 1, at[1] - 1, at[2] - 1, at[0] + 2, at[1] + 2, at[2] + 2, color);
        }
      }
    };
    pipe([[15, 42, 25], [15, 51, 25], [57, 51, 25], [57, 32, 25]]);
    pipe([[22, 8, 38], [28, 8, 38]]);
    pipe([[44, 8, 38], [50, 8, 38]]);
    pipe([[14, 8, 33], [14, 8, 50], [36, 8, 50], [36, 8, 45]]);
    pipe([[40, 8, 45], [40, 8, 52], [57, 8, 52], [57, 8, 33]]);
    return { ...b, camera: { yaw: 0.5, pitch: 0.42 } };
  },

  games() {
    const b = builder();
    const reach = (y) => 31 * Math.min(1, ((y + 1) / 19) ** 0.62);
    const inside = (x, y, z) => Math.hypot((x - 36) * 0.98, (z - 36) * 1.08) + (rough(Math.floor(x / 3), Math.floor(y / 3), Math.floor(z / 3)) - 0.5) * 3.4 <= reach(y);
    b.fill(0, 1, 0, 72, 17, 72, pick(["#b8693c", "#a85c34", "#c47645", "#8f4c30"]), inside);
    b.fill(0, 15, 0, 72, 19, 72, pick(["#5fcf52", "#6bdc5a", "#57c24c"]), (x, y, z) => inside(x, Math.max(16.5, y), z) || (y > 15 && inside(x, 17, z)));
    // A stream that runs off the edge.
    for (let z = 34; z < 72; z++) for (let x = 11; x < 16; x++) if (b.get(x, 18, z)) b.set(x, 18, z, z % 5 === x % 3 ? "#c9f2ff" : "#49bdf7");
    let edge = 71;
    while (edge > 36 && !b.get(13, 18, edge)) edge--;
    b.fill(11, 5, edge, 16, 19, edge + 2, (x, y) => ((x * 3 + y) % 5 === 0 ? "#e4f9ff" : "#49bdf7"));
    b.ball(13.5, 5, edge + 1, 3.6, pick(["#ffffff", "#d3f4ff"]), 0.7);
    // The castle.
    const stone = pick(["#ffe3b8", "#ffdca8", "#fbd299"]);
    b.fill(24, 19, 18, 50, 31, 38, stone);
    b.fill(26, 31, 20, 48, 33, 36, 0);
    for (let x = 24; x < 50; x += 4) { b.fill(x, 31, 36, x + 2, 33, 38, stone); b.fill(x, 31, 18, x + 2, 33, 20, stone); }
    for (let z = 18; z < 38; z += 4) { b.fill(48, 31, z, 50, 33, z + 2, stone); b.fill(24, 31, z, 26, 33, z + 2, stone); }
    const spire = (x, z, top, r, roof, flag) => {
      b.tower(x, z, 19, top, r, stone);
      b.tower(x, z, top, top + 2, r + 1.2, "#fff0d2");
      b.tower(x, z, top + 2, top + 2 + r * 2.5, (y) => (r + 1.4) * (1 - (y - top - 2) / (r * 2.5)), roof);
      const tip = Math.round(top + 2 + r * 2.5);
      b.fill(x, tip - 2, z, x + 1, tip + 6, z + 1, "#6b4a39");
      b.fill(x + 1, tip + 2, z, x + 7, tip + 6, z + 1, flag, (a, y) => a - x < 7 - Math.abs(y - tip - 4) * 0.2);
      b.fill(x - 1, top - 8, z + r - 1, x + 1, top - 4, z + r + 1, ["#ffd75e", 5]);
      b.fill(x + r - 1, top - 8, z - 1, x + r + 1, top - 4, z + 1, ["#ffd75e", 5]);
    };
    const roof = pick(["#ff7a1f", "#ff8a2e", "#f56a14"]);
    spire(24, 37, 34, 5, roof, "#ff4f7b");
    spire(50, 37, 34, 5, roof, "#ff4f7b");
    spire(50, 19, 37, 5, roof, "#4aa8ff");
    spire(37, 25, 45, 7, roof, "#ff4f7b");
    b.fill(32, 19, 37, 42, 30, 39, "#8a4a2f", (x, y) => Math.hypot(x - 37, Math.max(0, y - 25)) < 5);
    b.fill(33, 19, 37, 41, 29, 40, (x, y) => (x % 3 === 0 || y % 4 === 0 ? "#3a2030" : "#5b3040"), (x, y) => Math.hypot(x - 37, Math.max(0, y - 25)) < 4);
    for (let z = 40; z < 68; z++) for (let x = 0; x < 72; x++) if (Math.abs(x + 0.5 - 37 - Math.sin(z * 0.17) * 3) < 3.4 && b.get(x, 18, z)) b.set(x, 18, z, pick(["#ffd48a", "#f7c678", "#ffdfa0"])(x, 1, z));
    const tree = (x, z, s) => {
      b.fill(x - 1, 19, z - 1, x + 1, 23 + s, z + 1, "#8a5535");
      b.ball(x, 25 + s, z, 4 + s * 0.4, pick(["#2fae62", "#38bf6c", "#27995a"]));
    };
    tree(61, 43, 2); tree(14, 27, 3); tree(22, 52, 0); tree(57, 53, 0);
    // The defender, and what he is defending.
    b.fill(44, 19, 51, 46, 21, 53, "#26324e"); b.fill(47, 19, 51, 49, 21, 53, "#26324e");
    b.fill(44, 21, 50, 49, 26, 54, "#2f7df0");
    b.fill(43, 25, 49, 50, 29, 55, "#ffc79a"); b.fill(44, 26, 54, 45, 28, 55, "#26324e"); b.fill(47, 26, 54, 48, 28, 55, "#26324e");
    b.fill(43, 29, 49, 50, 32, 55, "#2f7df0"); b.fill(44, 32, 50, 49, 34, 54, "#2f7df0"); b.fill(43, 29, 55, 50, 30, 57, "#1f5fc4");
    b.fill(38, 21, 55, 44, 25, 65, "#3b4664"); b.fill(37, 20, 64, 45, 26, 67, "#ffb938"); b.fill(39, 21, 66, 43, 25, 67, "#17101f"); b.fill(37, 19, 56, 45, 22, 61, "#8a5535");
    [[17, 41, 46], [24, 46, 47], [31, 48.5, 48]].forEach(([x, y, z]) => b.fill(x - 3, y - 3, z, x + 4, y + 4, z + 2, (a, c) => (Math.abs(a - x) < 1 && Math.abs(c - y) < 2 ? ["#fff0b0", 1.6] : ["#ffc022", 1.1]), (a, c) => Math.hypot(a - x - 0.3, c - y - 0.3) < 3.3));
    return { ...b, floating: true, camera: { yaw: 0.42, pitch: 0.4 } };
  },

  labs() {
    const b = builder();
    b.slab(4, 0, 6, 68, 3, 64, "#1f3357", 6);
    b.slab(6, 3, 8, 66, 4, 62, (x, _, z) => (x % 6 === 0 || z % 6 === 0 ? "#4b78bd" : "#2b4a80"), 5);
    const heat = ["#3f5bd8", "#2f9df5", "#1fe0b8", "#6cf35f", "#c6ee3b", "#ffbf3a", "#ff7a2b", "#e23b1a"];
    const heights = [[13, 17, 15, 23, 20, 31, 27, 40, 47], [9, 11, 14, 13, 19, 18, 25, 28, 35]];
    heights.forEach((row, r) => row.forEach((tall, i) => {
      const x = 8 + i * 6.3;
      b.fill(x, 4, 10 + r * 7, x + 5, 4 + tall, 15 + r * 7, (_, y) => [heat[Math.min(7, Math.floor((y - 4) / 6))], y === 3 + tall ? 0.9 : 0]);
    }));
    // The headset.
    const shell = pick(["#f4f7ff", "#eef3ff"]);
    b.fill(12, 13, 24, 60, 22, 52, "#4f86e8", (x, y, z) => { const d = Math.hypot((x - 36) / 23, (z - 46) / 21); return z < 48 && d <= 1 && d > 0.87; });
    b.fill(33, 18, 24, 39, 34, 48, "#4f86e8", (x, y, z) => { const d = Math.hypot((z - 44) / 19.5, (y - 18) / 15.5); return d <= 1 && d > 0.86; });
    b.pebble(31, 11, 24, 41, 24, 29, "#dfe8fb", 2);
    b.pebble(12, 5, 41, 60, 29, 60, shell, 7);
    b.pebble(15, 8, 56, 57, 26, 62, "#0c1326", 6);
    b.fill(30, 5, 54, 42, 10, 63, 0, (x, y) => Math.hypot((x - 36) / 6, (y - 4) / 5) < 1);
    b.fill(18, 22, 61, 54, 23, 62, ["#58b4ff", 7]);
    [[21, 13], [51, 13]].forEach(([x, y]) => { b.ball(x, y, 61, 2.7, "#28406f"); b.fill(x - 1, y - 1, 63, x + 1, y + 1, 64, ["#8fd0ff", 5]); });
    b.fill(33, 16, 61, 39, 18, 62, ["#58b4ff", 3]);
    b.fill(59, 14, 46, 61, 20, 54, "#4f86e8");
    b.fill(60, 16, 48, 62, 18, 52, ["#ffb938", 5]);
    return { ...b, camera: { yaw: 0.52, pitch: 0.4 } };
  },

  projects() {
    const b = builder();
    b.slab(4, 0, 14, 68, 3, 62, "#3b2468", 6);
    b.slab(6, 3, 16, 66, 4, 60, (x, _, z) => ((x + z) % 7 === 0 ? "#7d57c9" : "#573797"), 5);
    b.fill(26, 4, 27, 46, 7, 39, "#cbb8f0");
    const flat = (x0, y0, x1, y1, r) => (x, y) => { const [dx, dy] = [Math.max(x0 + r - x, x - x1 + r, 0), Math.max(y0 + r - y, y - y1 + r, 0)]; return dx * dx + dy * dy <= r * r + 0.3; };
    b.fill(6, 7, 30, 66, 56, 36, pick(["#f6f0ff", "#f1e9ff"]), flat(6, 7, 66, 56, 4));
    b.fill(8, 9, 35, 64, 46, 37, "#2a1849", flat(8, 9, 64, 46, 2));
    b.fill(6, 47, 35, 66, 56, 37, "#a47bff", flat(6, 38, 66, 56, 4));
    [["#ff5d73", 1.2], ["#ffc13b", 1.2], ["#3fe08f", 1.2]].forEach((color, i) => b.fill(10 + i * 5, 50, 37, 13 + i * 5, 53, 38, color));
    b.fill(27, 50, 36, 60, 53, 38, "#efe6ff", flat(27, 50, 60, 53, 1.4));
    // A code to scan, some words, and a chart.
    const corner = (x, y) => [[0, 0], [0, 14], [14, 14]].some(([a, c]) => { const [dx, dy] = [x - a, y - c]; return dx >= 0 && dx < 7 && dy >= 0 && dy < 7 && (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5)); });
    const near = (x, y) => (x < 8 && y < 8) || (x < 8 && y > 12) || (x > 12 && y > 12);
    b.fill(11, 17, 37, 34, 40, 38, "#ffffff");
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) if (corner(x, y) || (!near(x, y) && rough(x, y, 5) > 0.5)) b.set(12 + x, 18 + y, 37, "#2a1849");
    [[38, 39, 60, "#ffffff"], [38, 35, 55, "#a47bff"], [38, 31, 58, "#7a5cba"]].forEach(([x, y, to, color]) => b.fill(x, y, 37, to, y + 2, 38, color));
    [["#ff6fae", 6], ["#ffb938", 10], ["#5aa9ff", 8], ["#3fe08f", 14], ["#b48bff", 11]].forEach(([color, tall], i) => b.fill(38 + i * 5, 12, 37, 42 + i * 5, 12 + tall, 39 + (i % 2), [color, 0.5]));
    b.fill(11, 12, 37, 34, 15, 38, ["#a47bff", 1.6], flat(11, 12, 34, 15, 1.4));
    // The pointer, about to press something.
    const arrow = ["#..........", "##.........", "###........", "####.......", "#####......", "######.....", "#######....", "########...", "#########..", "##########.", "###########", "######.....", "###.###....", "##..###....", "#....###...", ".....###..."];
    const solid = (x, y) => arrow[y]?.[x] === "#";
    arrow.forEach((row, y) => [...row].forEach((_, x) => {
      if (!solid(x, y)) return;
      const rim = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
      b.fill(54 + x * 1.3, 25 - y * 1.3, 46, 55.4 + x * 1.3, 26.4 - y * 1.3, 51, rim ? "#1a0f30" : "#ffffff");
      b.fill(54 + x * 1.3, 25 - y * 1.3, 51, 55.4 + x * 1.3, 26.4 - y * 1.3, 52, rim ? "#1a0f30" : "#ffffff");
    }));
    const star = (x, y, z, r, color) => b.fill(x - r, y - r, z, x + r + 1, y + r + 1, z + 3, color, (a, c) => Math.sqrt(Math.abs(a - x - 0.5)) + Math.sqrt(Math.abs(c - y - 0.5)) < Math.sqrt(r + 0.6));
    star(63, 61, 40, 9, ["#d9c2ff", 3.4]); star(8, 60, 38, 5, ["#ffd36b", 3.4]);
    const heart = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
    heart.forEach((row, y) => [...row].forEach((cell, x) => cell === "#" && b.fill(12 + x * 1.5, 14 - y * 1.5, 50, 13.6 + x * 1.5, 15.6 - y * 1.5, 54, ["#ff5d9a", 0.9])));
    return { ...b, camera: { yaw: 0.46, pitch: 0.27 } };
  },

  college() {
    const b = builder();
    b.slab(3, 0, 3, 69, 3, 69, "#a8485a", 6);
    b.slab(4, 3, 4, 68, 4, 68, (x, _, z) => ((Math.floor(x / 8) + Math.floor(z / 8)) % 2 ? "#ffeade" : "#f3b9a8"), 5);
    for (let z = 4; z < 68; z++) for (let x = 4; x < 68; x++) if (Math.abs(x + 0.5 - 36 - Math.sin((z - 40) * 0.1) * 13 * Math.min(1, Math.abs(z - 44) / 24)) < 2.6 && b.get(x, 3, z)) b.set(x, 3, z, "#241a2e");
    const wheel = (x0, x1, z, r) => b.fill(x0, 4, z - r, x1, 5 + r * 2, z + r, (x, y, c) => { const d = Math.hypot(y + 0.5 - 4 - r, c + 0.5 - z); return d < r * 0.4 ? "#ffd36b" : d < r * 0.62 ? "#e8e2ee" : "#2a2333"; }, (_, y, c) => Math.hypot(y - 4 - r, c - z) <= r);
    wheel(18, 23, 34, 7); wheel(49, 54, 34, 7); wheel(20, 23, 51, 4); wheel(49, 52, 51, 4);
    b.pebble(23, 7, 24, 49, 21, 57, pick(["#ff6b7e", "#ff7486", "#fb6277"]), 4);
    b.fill(25, 11, 56, 47, 13, 58, "#ffd9dd");
    b.fill(24, 5, 57, 48, 8, 61, "#38304a");
    for (let x = 26; x < 47; x += 4) b.fill(x, 5, 60, x + 2, 7, 62, ["#ff3355", 8]);
    b.fill(26, 15, 56, 30, 18, 58, ["#fff2c4", 6]); b.fill(42, 15, 56, 46, 18, 58, ["#fff2c4", 6]);
    b.fill(33, 21, 37, 39, 24, 43, "#8d83a0");
    // A face.
    b.pebble(22, 24, 29, 50, 44, 51, pick(["#fbf6ff", "#f4edfa"]), 5);
    b.pebble(25, 27, 48, 47, 41, 53, "#1b1428", 3);
    [30, 40].forEach((x) => { b.fill(x, 33, 52, x + 3, 38, 54, ["#5fe9ff", 7]); });
    [[33, 30], [34, 29], [35, 29], [36, 29], [37, 29], [38, 29], [39, 30], [32, 31], [40, 31]].forEach(([x, y]) => b.set(x, y, 52, ["#5fe9ff", 7]));
    b.pebble(19, 30, 37, 23, 38, 44, "#ff6b7e", 1.5); b.pebble(49, 30, 37, 53, 38, 44, "#ff6b7e", 1.5);
    // Top of the class.
    b.slab(26, 44, 31, 46, 49, 49, "#352a52", 4);
    b.fill(18, 49, 22, 54, 51, 58, (x, _, z) => (x === 18 || x === 53 || z === 22 || z === 57 ? "#5a4a86" : "#43366a"));
    b.fill(35, 51, 39, 38, 52, 42, "#ffc13b");
    for (let i = 0; i < 17; i++) b.set(36 + i, 51, 40 + Math.round(i * 0.7), "#ffc13b");
    b.fill(53, 37, 51, 55, 52, 53, "#ffc13b"); b.fill(52, 32, 50, 56, 38, 54, pick(["#ffc13b", "#ffd36b"]));
    return { ...b, camera: { yaw: 0.44, pitch: 0.36 } };
  },
};
