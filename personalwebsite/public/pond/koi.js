// Adapted from https://jwahn.com/koi.js and its koi textures, retrieved 2026-10-27.
// Contained in a dedicated pond document instead of the page background.
/* Decorative ASCII koi. Motion uses elapsed seconds; the texture follows a
 * continuous ribbon mesh so turns never pull neighbouring body strips apart.
 * The original artwork and six-colour character treatment are retained.
 */
(() => {
  const host = document.getElementById("koi");
  if (!host || !host.parentElement) return;
  const box = host.parentElement;
  const FPS = 30;
  const SS = 3;
  const SLICES = 40;
  const RAMP = " .`,:;~-+=*#%$@";
  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const smooth = (a, b, x) => {
    const u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const pulse = (time, duration) => smooth(0, .16, time) * (1 - smooth(duration - .24, duration, time));

  // Anatomical midlines traced on the two existing 264px-wide photographs.
  // Sampling perpendicular to these curves removes the photographed turn
  // without the sideways shear produced by horizontal image strips.
  const ANATOMY = {
    "./koi-a.png": [[164, 55], [142, 99], [111, 159], [85, 222],
      [64, 290], [63, 359], [78, 428], [99, 485], [103, 534]],
    "./koi-b.png": [[246, 5], [216, 53], [178, 109], [135, 171],
      [104, 239], [84, 309], [82, 379], [112, 451], [164, 515],
      [219, 526], [277, 524], [333, 520], [386, 520]],
  };

  // The first image stores another fish's tail in a transparent band above its nose.
  const swimmers = [
    { src: "./koi-a.png", cropY: 55, x: .19, y: .56, h: 135 * RAD,
      baseLen: 56, phase: 0, seed: .7, pace: .31 },
    { src: "./koi-b.png", cropY: 0, x: .78, y: .68, h: 320 * RAD,
      baseLen: 72, phase: 2.8, seed: 3.2, pace: .27 },
    { src: "./koi-a.png", cropY: 55, x: .51, y: .81, h: 65 * RAD,
      baseLen: 44, phase: 5.1, seed: 5.8, pace: .35, flip: true },
  ].map(sw => ({ ...sw, len: sw.baseLen, curvature: 0, turnRate: 0, distance: 0,
    trail: [{ distance: -2, heading: sw.h }, { distance: 0, heading: sw.h }], gaitClock: sw.seed * .28, bout: 0, burstDuration: 1.05,
    coastDuration: 1.6 + sw.seed * .09, beatHz: 1.1,
    activity: 0, finAngle: 0,
    randomState: 1 + Math.floor(Math.random() * 2147483646),
    goal: null, goalTime: 0, navigationTime: 0, requestedTurn: 0, turnMemory: 0,
    speed: 0, wake: 0, off: new Float32Array(SLICES + 1),
    points: Array.from({ length: SLICES + 1 }, () => ({ x: 0, y: 0 })),
    edges: Array.from({ length: SLICES + 1 }, () => ({ lx: 0, ly: 0, rx: 0, ry: 0 })) }));

  const ripples = [];
  const RIPPLE_LIFE = 2.2;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const meshCanvas = document.createElement("canvas");
  const meshCtx = meshCanvas.getContext("2d");
  let meshPixels;
  let meshHeading = 0, meshX = 0, meshY = 0;
  let cols = 80, rows = 40, ASPECT = 1.9;
  let elapsed = 0, timer = null, lastTime = null, ready = false, measured = false;
  let quiet = null;
  let waterTop = 0;
  let lumArr = new Float32Array(0), covArr = new Float32Array(0);

  function measure() {
    if (!box.clientWidth || !box.clientHeight) return false;
    const probe = document.createElement("span");
    probe.textContent = "0".repeat(20);
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
    probe.style.font = getComputedStyle(host).font;
    document.body.appendChild(probe);
    const rect = probe.getBoundingClientRect();
    probe.remove();
    const glyph = rect.width / 20;
    if (glyph <= 0) return false;
    const line = parseFloat(getComputedStyle(host).lineHeight) || rect.height;
    const oldCols = cols, oldRows = rows;
    ASPECT = line / glyph;
    cols = Math.max(20, Math.min(520, Math.ceil(box.clientWidth / glyph)));
    rows = Math.max(12, Math.min(240, Math.ceil(box.clientHeight / line)));
    canvas.width = cols * SS;
    canvas.height = rows * SS;
    meshCanvas.width = canvas.width;
    meshCanvas.height = canvas.height;
    meshPixels = meshCtx.createImageData(canvas.width, canvas.height);
    lumArr = new Float32Array(cols * rows);
    covArr = new Float32Array(cols * rows);
    const scale = Math.min(1.4, cols / 135, rows * ASPECT / 125);
    for (const sw of swimmers) {
      sw.x = measured ? sw.x * cols / oldCols : sw.x * cols;
      sw.y = measured ? sw.y * rows / oldRows : sw.y * rows;
      sw.goal = null;
      sw.navigationTime = 0;
      sw.len = sw.baseLen * scale;
      sw.speed = sw.len * sw.pace;
      const margin = sw.len * .85;
      sw.x = clamp(sw.x, margin, cols - margin);
      sw.y = clamp(sw.y * ASPECT, margin, rows * ASPECT - margin) / ASPECT;
    }
    // This entire document is open water; the bio lives outside the pond.
    measured = true;
    ripples.length = 0;
    return true;
  }

  // Independent random streams let each koi choose its own route. The seed is
  // fresh on each visit; decisions happen between destinations, not every frame.
  function random(sw) {
    sw.randomState = sw.randomState * 48271 % 2147483647;
    return (sw.randomState - 1) / 2147483646;
  }

  function chooseGoal(sw) {
    const L = sw.len;
    const margin = L * .85;
    sw.goal = { x: margin + random(sw) * (cols - 2 * margin),
      y: margin + random(sw) * (rows * ASPECT - 2 * margin) };
    if (quiet && !waterTop && sw.goal.x > quiet.left - L * .2 &&
      sw.goal.x < quiet.right + L * .2 && sw.goal.y < quiet.bottom * ASPECT + L * .2)
      sw.goal.y = quiet.bottom * ASPECT + L * .4;
    sw.goalTime = 16 + random(sw) * 12;
  }

  function chooseCourse(sw) {
    const L = sw.len, travel = L * .1;
    // Plan turns inside the visible pond, with room for the whole body.
    const height = rows * ASPECT;
    const margin = L * .85;
    const dt = travel / Math.max(sw.speed, L * .6);
    // A small beam search considers crossings and changes of turn direction.
    // Keep 16 candidates at each of seven stages, instead of testing every
    // possible sequence. Only the first steering choice is applied, then the
    // route is reconsidered after .3 seconds as the other fish move.
    let paths = [{ x: sw.x, y: sw.y * ASPECT, h: sw.h, curve: sw.curvature, cost: 0, first: 0 }];
    for (let depth = 0; depth < 7; depth++) {
      const next = [];
      for (const path of paths) for (const requested of [-1.2, -.6, 0, .6, 1.2]) {
        let { x, y, h, curve, cost } = path;
        for (let i = 0; i < 7; i++) {
          curve = damp(curve, requested, 2.4, dt);
          const yaw = curve * travel / L;
          x += Math.sin(h + yaw * .5) * travel;
          y -= Math.cos(h + yaw * .5) * travel;
          h += yaw;
          const dx = Math.max(0, margin - x, x - (cols - margin)) / L;
          const dy = Math.max(0, margin - y, y - (height - margin)) / L;
          cost += (dx * dx + dy * dy) * 2000;
          // Anticipate only nearby encounters; long-range predictions would
          // assume that the other fish never changes its own course.
          if (depth === 0 && i < 4) for (const other of swimmers) {
            if (other === sw) continue;
            const ahead = dt * (i + 1) * other.speed;
            const gap = Math.hypot(x - other.x - Math.sin(other.h) * ahead,
              y - other.y * ASPECT + Math.cos(other.h) * ahead) / ((L + other.len) * .5);
            cost += Math.max(0, .65 - gap) ** 2 * 2;
          }
          if (quiet && !waterTop && x > quiet.left && x < quiet.right && y > quiet.top * ASPECT && y < quiet.bottom * ASPECT) {
            const distance = Math.min(x - quiet.left, quiet.right - x, y - quiet.top * ASPECT, quiet.bottom * ASPECT - y) / L;
            cost += (distance + .1) ** 2 * 10;
          }
        }
        const remaining = Math.hypot(x - sw.goal.x, y - sw.goal.y) / L;
        // Penalize routes that leave no room for either return arc. Looking only
        // at the next destination can postpone a bank turn until it is too late.
        const radius = L / 1.2;
        const room = sign => {
          const cx = x + Math.cos(h) * radius * sign, cy = y + Math.sin(h) * radius * sign;
          return Math.max(0, margin + radius - cx, cx + radius - cols + margin,
            margin + radius - cy, cy + radius - height + margin) / L;
        };
        const trapped = Math.min(room(-1), room(1));
        // Remember recent signed turning so another lap in the same direction
        // becomes less attractive. The memory decays rather than enforcing a
        // fixed left/right alternation or changing the body's turning radius.
        const circling = Math.max(0, Math.abs(sw.turnMemory + h - sw.h) - 3);
        const score = cost + trapped ** 2 * 2000 + remaining ** 2 * 3 + circling ** 2 * 6;
        next.push({ x, y, h, curve, cost, score, first: depth ? path.first : requested });
      }
      next.sort((a, b) => a.score - b.score);
      paths = next.slice(0, 16);
    }
    return paths[0].first;
  }

  function advance(sw, t, dt) {
    // Fixed-size integration keeps burst transitions and turn triggers stable
    // on displays with different refresh rates and when a frame arrives late.
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) advanceStep(sw, t - dt + (i + 1) * dt / steps, dt / steps);
  }

  function advanceStep(sw, t, dt) {
    const L = sw.len;
    sw.goalTime -= dt;
    sw.navigationTime -= dt;
    if (!sw.goal || sw.goalTime <= 0 || Math.hypot(sw.x - sw.goal.x, sw.y * ASPECT - sw.goal.y) < L * .7) {
      chooseGoal(sw);
      sw.navigationTime = 0;
    }
    if (sw.navigationTime <= 0) {
      sw.requestedTurn = chooseCourse(sw);
      sw.navigationTime += .3;
    }
    // Burst-and-coast, following Wu et al. (2007), DOI 10.1242/jeb.001842.
    // Seconds/amplitudes here are restrained scene choices, not fitted adult-koi measurements.
    sw.gaitClock += dt;
    const cycle = sw.burstDuration + .32 + sw.coastDuration;
    if (sw.gaitClock >= cycle) {
      sw.gaitClock -= cycle;
      sw.bout++;
      const variation = .5 + .5 * Math.sin(sw.bout * 2.39996 + sw.seed);
      sw.burstDuration = .9 + .36 * variation;
      sw.coastDuration = 1.35 + .95 * (1 - variation);
    }
    sw.beatHz = 1.15 * Math.sqrt(56 / sw.baseLen);
    sw.phase += TAU * sw.beatHz * dt;
    sw.activity = pulse(sw.gaitClock - .22, sw.burstDuration);
    const effort = sw.activity;
    // Tail strokes supply thrust. A straight, quiet fish keeps travelling and
    // slows under drag; forward movement no longer drives an endless tail beat.
    sw.speed += dt * (L * .42 * (sw.pace / .31) * effort - .9 * sw.speed * sw.speed / L);
    sw.speed = Math.max(0, sw.speed);
    steer(sw, sw.requestedTurn, dt);
    sw.turnMemory = damp(sw.turnMemory, 0, .03, dt) + sw.turnRate * dt;
    sw.finAngle = damp(sw.finAngle, -.24 * sw.activity * Math.sin(sw.phase - .7), 10, dt);
    // The rendered mesh is constrained to the pond after bending.
  }

  function steer(sw, requested, dt) {
    // Curvature is radians per body length travelled. The previous timed turn
    // could spin through 90 degrees while travelling just a fraction of a body.
    // Here a stationary fish cannot pivot, and a tighter arc needs more travel.
    sw.curvature = damp(sw.curvature, clamp(requested, -1.2, 1.2), 2.4, dt);
    const travel = sw.speed * dt;
    const yaw = sw.curvature * travel / sw.len;
    const heading = sw.h + yaw * .5;
    sw.x += Math.sin(heading) * travel;
    sw.y -= Math.cos(heading) * travel / ASPECT;
    sw.h += yaw;
    sw.turnRate = dt ? yaw / dt : 0;
    sw.distance += travel / sw.len;
    const trail = sw.trail;
    if (sw.distance - trail[trail.length - 1].distance >= .0125) {
      trail.push({ distance: sw.distance, heading: sw.h });
      while (trail.length > 2 && trail[1].distance < sw.distance - 1.3) trail.shift();
    }
  }

  function trailHeading(sw, behind) {
    const target = sw.distance - behind;
    const trail = sw.trail;
    // At most ~105 entries. Binary search keeps per-vertex sampling inexpensive.
    let lo = 0, hi = trail.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (trail[mid].distance < target) lo = mid + 1;
      else hi = mid;
    }
    const b = trail[lo] || { distance: sw.distance, heading: sw.h };
    const a = trail[Math.max(0, lo - 1)];
    const u = clamp((target - a.distance) / Math.max(.000001, b.distance - a.distance), 0, 1);
    return a.heading + (b.heading - a.heading) * u;
  }

  // Rasterize a shared mesh without overlapping Canvas clip paths. Each
  // subpixel receives its source alpha once; translucent fins no longer gain
  // dark seams as adjacent triangles move across the character grid.
  function triangle(img, sx0, sy0, sx1, sy1, sx2, sy2, x0, y0, x1, y1, x2, y2) {
    const cos = Math.cos(meshHeading), sin = Math.sin(meshHeading);
    const world = (x, y) => [(meshX + cos * x - sin * y) * SS,
      (meshY + (sin * x + cos * y) / ASPECT) * SS];
    [x0, y0] = world(x0, y0); [x1, y1] = world(x1, y1); [x2, y2] = world(x2, y2);
    const det = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (Math.abs(det) < 1e-8) return;
    const width = canvas.width, height = canvas.height;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(y0, y1, y2)));
    const source = img.koiPixels.data, tw = img.width, th = img.height;
    const dest = meshPixels.data;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const dx = x + .5 - x0, dy = y + .5 - y0;
      const u = (dx * (y2 - y0) - dy * (x2 - x0)) / det;
      const v = ((x1 - x0) * dy - (y1 - y0) * dx) / det;
      if (u < -1e-7 || v < -1e-7 || u + v > 1.0000001) continue;
      const sx = sx0 + u * (sx1 - sx0) + v * (sx2 - sx0);
      const sy = sy0 + u * (sy1 - sy0) + v * (sy2 - sy0);
      if (sx < 0 || sy < 0 || sx >= tw - 1 || sy >= th - 1) continue;
      const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
      const samples = [[ix, iy, (1-fx)*(1-fy)], [ix+1, iy, fx*(1-fy)],
        [ix, iy+1, (1-fx)*fy], [ix+1, iy+1, fx*fy]];
      let alpha = 0, red = 0, green = 0, blue = 0;
      for (const [xx, yy, weight] of samples) {
        const offset = (yy * tw + xx) * 4, coverage = source[offset + 3] * weight;
        alpha += coverage; red += source[offset] * coverage;
        green += source[offset + 1] * coverage; blue += source[offset + 2] * coverage;
      }
      const offset = (y * width + x) * 4;
      if (alpha <= dest[offset + 3] || alpha <= 0) continue;
      dest[offset] = red / alpha; dest[offset + 1] = green / alpha;
      dest[offset + 2] = blue / alpha; dest[offset + 3] = alpha;
    }
  }

  function drawFish(sw) {
    if (!sw.texture) return;
    const img = sw.texture;
    const L = sw.len;
    const off = sw.off, points = sw.points, edges = sw.edges;
    const step = L / SLICES;
    for (let i = 0; i <= SLICES; i++) {
      const s = i / SLICES;
      const packet = pulse(sw.gaitClock - s * .32, sw.burstDuration);
      const amplitude = .012 - .035 * s + .11 * s * s;
      off[i] = L * amplitude * packet * Math.sin(TAU * s / 1.15 - sw.phase);
    }
    // The skull is rigid but may recoil a little. A locked nose looks pinned.
    const neck = Math.round(SLICES * .24);
    const skullSlope = off[neck + 1] - off[neck];
    for (let i = neck - 1; i >= 0; i--) off[i] = off[i + 1] - skullSlope;
    points[0].x = 0; points[0].y = 0;
    for (let i = 1; i <= SLICES; i++) {
      const s = (i - .5) / SLICES;
      const swimAngle = Math.asin(clamp((off[i] - off[i - 1]) / step, -.8, .8));
      // Each part of the rear body takes the path the shoulders already swam.
      // The bend therefore reaches the tail later and persists after the head
      // straightens, rather than appearing and disappearing across the whole fish.
      const turnAngle = sw.h - trailHeading(sw, Math.max(0, s - neck / SLICES));
      const tailAngle = sw.finAngle * smooth(.8, 1, s);
      const a = swimAngle + turnAngle + tailAngle;
      points[i].x = points[i - 1].x + Math.sin(a) * step;
      points[i].y = points[i - 1].y + Math.cos(a) * step;
    }
    // The shoulders follow the swimming path. Anchoring here avoids sliding
    // the nose sideways whenever the tail bends or straightens.
    const anchorX = points[neck].x, anchorY = points[neck].y;
    for (const p of points) { p.x -= anchorX; p.y -= anchorY; }
    for (let i = 0; i <= SLICES; i++) {
      const prev = points[Math.max(0, i - 1)], next = points[Math.min(SLICES, i + 1)];
      const dx = next.x - prev.x, dy = next.y - prev.y;
      const norm = Math.hypot(dx, dy) || 1;
      const nx = dy / norm, ny = -dx / norm;
      const halfWidth = sw.rig[i].halfWidth * L / sw.rigLength;
      const left = -halfWidth, right = halfWidth;
      edges[i].lx = points[i].x + nx * left;
      edges[i].ly = points[i].y + ny * left;
      edges[i].rx = points[i].x + nx * right;
      edges[i].ry = points[i].y + ny * right;
    }
    // Contain the actual bent mesh, including tail and fins. Steering alone
    // cannot guarantee containment during a tight turn or viewport resize.
    const cos = Math.cos(sw.h), sin = Math.sin(sw.h);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const edge of edges) {
      for (const [x, y] of [[edge.lx, edge.ly], [edge.rx, edge.ry]]) {
        const wx = sw.x + cos * x - sin * y;
        const wy = sw.y + (sin * x + cos * y) / ASPECT;
        minX = Math.min(minX, wx); maxX = Math.max(maxX, wx);
        minY = Math.min(minY, wy); maxY = Math.max(maxY, wy);
      }
    }
    const pad = 2;
    sw.x += Math.max(0, pad - minX) - Math.max(0, maxX - (cols - pad));
    sw.y += Math.max(0, pad - minY) - Math.max(0, maxY - (rows - pad));
    meshPixels.data.fill(0);
    meshHeading = sw.h; meshX = sw.x; meshY = sw.y;
    for (let i = 0; i < SLICES; i++) {
      const a = edges[i], b = edges[i + 1];
      const u = sw.rig[i], v = sw.rig[i + 1];
      triangle(img, u.lx, u.ly, u.rx, u.ry, v.lx, v.ly, a.lx, a.ly, a.rx, a.ry, b.lx, b.ly);
      triangle(img, u.rx, u.ry, v.rx, v.ry, v.lx, v.ly, a.rx, a.ry, b.rx, b.ry, b.lx, b.ly);
    }
    meshCtx.putImageData(meshPixels, 0, 0);
    ctx.drawImage(meshCanvas, 0, 0);
  }

  function classOf(r, g, b, lum) {
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const sat = (mx - mn) / Math.max(mx, 1);
    if (mx < 92) return "k";
    if (r > g + 18 && r > b + 18 && sat > 0.26) {
      return lum < 118 ? "d" : lum < 186 ? "a" : "p";
    }
    return lum < 158 ? "b" : "l";
  }

  function render(dt = 0) {
    elapsed += dt;
    ctx.clearRect(0, 0, cols * SS, rows * SS);
    for (const sw of swimmers) {
      if (dt) advance(sw, elapsed, dt);
      drawFish(sw);
      sw.wake += dt;
      if (dt && sw.wake >= .8 && sw.texture && Math.max(sw.activity, Math.abs(sw.curvature)) > .3) {
        sw.wake %= .8;
        const tail = sw.points[SLICES];
        ripples.push({ x: sw.x + Math.cos(sw.h) * tail.x - Math.sin(sw.h) * tail.y,
          y: sw.y + (Math.sin(sw.h) * tail.x + Math.cos(sw.h) * tail.y) / ASPECT,
          age: 0, seed: sw.seed + sw.phase });
        if (ripples.length > 18) ripples.shift();
      }
    }

    const px = ctx.getImageData(0, 0, cols * SS, rows * SS).data;
    const stride = cols * SS * 4;
    const glyphs = new Array(rows);
    const kinds = new Array(rows);
    for (let y = 0; y < rows; y++) {
      glyphs[y] = new Array(cols).fill(" ");
      kinds[y] = new Array(cols).fill("w");
    }
    /* Per-cell luminance and coverage, kept for the detail pass. */
    lumArr.fill(0);
    covArr.fill(0);

    /* wake first, so the fish paints over it */
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      if ((r.age += dt) > RIPPLE_LIFE) {
        ripples.splice(i, 1);
        continue;
      }
      const rad = r.click ? .8 + r.age * 1.8 : 1.2 + r.age * 4.2;
      const f = r.age / RIPPLE_LIFE;
      const ch = f < 0.35 ? ":" : f < 0.7 ? "." : "`";
      /* Space the samples ~3 cells apart. The ring is an ellipse 1.9x wider
         than tall, so at close spacing its flat top and bottom round into
         solid horizontal runs — which read as debris streaks, not water. */
      const steps = Math.max(6, Math.round(rad * 2.2));
      const sd = r.seed || 0;
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        /* Hand-drawn irregularity. A perfect circle reads as a compass
           drawing, not water: give each ripple a fixed low-frequency radial
           wobble (stable as the ring grows, so it doesn't shimmer) and skip
           a deterministic fraction of samples so the ring arrives broken. */
        if (Math.sin(k * 7.3 + sd * 13.1) > 0.62) continue;
        const wob =
          1 + 0.13 * Math.sin(3 * a + sd) + 0.08 * Math.sin(5 * a + sd * 1.7);
        const x = Math.round(r.x + Math.cos(a) * rad * wob * ASPECT);
        const y = Math.round(r.y + Math.sin(a) * rad * wob);
        if (y >= 0 && y < rows && x >= 0 && x < cols && glyphs[y][x] === " ") {
          glyphs[y][x] = ch;
        }
      }
    }

    /* Nothing floats in front of a swimming fish — clear the water it is about
       to move into, so the head always leads into open space. */
    for (const sw of swimmers) {
      const rad = sw.h;
      const hx = sw.x + Math.sin(rad) * sw.len * 0.48;
      const hy = sw.y - (Math.cos(rad) * sw.len * 0.48) / ASPECT;
      const R = sw.len * 0.55;
      const ry = Math.ceil(R / ASPECT) + 1;
      const rx = Math.ceil(R) + 1;
      for (let y = Math.max(0, Math.round(hy) - ry); y <= Math.min(rows - 1, Math.round(hy) + ry); y++) {
        for (let x = Math.max(0, Math.round(hx) - rx); x <= Math.min(cols - 1, Math.round(hx) + rx); x++) {
          const dxv = x - hx;
          const dyv = (y - hy) * ASPECT;
          if (dxv * dxv + dyv * dyv < R * R) glyphs[y][x] = " ";
        }
      }
    }

    /* Average each SS x SS block down to one cell, then cut hard on coverage.
       No silhouette pass and no coverage fade: an outline only earns its keep
       against a busy background, and there isn't one here — the fish sits in
       empty water. Feathering the rim with partial-coverage glyphs paints ink
       outside the real body and smears the contour it is meant to describe.
       A hard cut plus tonal modelling gives a crisp edge and a rounded body. */
    const N = SS * SS;
    /* Higher cut drops the wispy fin tips. Below this they survive as single
       isolated glyphs, which read as grit floating near the fish rather than
       as part of it. */
    // Retain translucent tail membranes; 0.5 made them blink off as the
    // rotated mesh crossed cell boundaries. Supersampling smooths coverage.
    const CUT = 0.28;
    for (let y = 0; y < rows; y++) {
      const grow = glyphs[y];
      const krow = kinds[y];
      for (let x = 0; x < cols; x++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let sy = 0; sy < SS; sy++) {
          let o = (y * SS + sy) * stride + x * SS * 4;
          for (let sx = 0; sx < SS; sx++, o += 4) {
            const pa = px[o + 3];
            a += pa;
            r += px[o] * pa;
            g += px[o + 1] * pa;
            b += px[o + 2] * pa;
          }
        }
        const cov = a / (255 * N);
        if (cov < CUT) continue;
        r /= a;
        g /= a;
        b /= a;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        /* Base tone marks the cell as fish for the cleanup passes; the detail
           pass after cleanup recomputes the final glyph from lumArr. */
        const d = 0.26 + 0.74 * (1 - lum / 255);
        grow[x] = RAMP[Math.min(RAMP.length - 1, Math.max(1, Math.round(d * (RAMP.length - 1))))];
        krow[x] = classOf(r, g, b, lum);
        lumArr[y * cols + x] = lum;
        covArr[y * cols + x] = cov;
      }
    }

    const isFish = (x, y) =>
      x >= 0 && y >= 0 && x < cols && y < rows &&
      glyphs[y][x] !== " " && kinds[y][x] !== "w";

    /* Bridge one-cell gaps before despeckling. The translucent tail fin's
       alpha sits right at the coverage cut, so it arrives as a checkerboard —
       alternate cells flickering in and out — and a checkered near-white field
       at low opacity reads as grey grit scattered behind the fish, not as a
       fin. A gap with ink on both sides horizontally or vertically is inside
       the fin, so close it; needing ink on BOTH sides means this can only
       fill, never grow the silhouette outward. */
    const fill = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (glyphs[y][x] !== " ") continue;
        const lr = isFish(x - 1, y) && isFish(x + 1, y);
        const ud = isFish(x, y - 1) && isFish(x, y + 1);
        if (lr || ud) fill.push(y * cols + x);
      }
    }
    for (const i of fill) {
      const y = (i / cols) | 0;
      const x = i % cols;
      glyphs[y][x] = ":";
      kinds[y][x] = isFish(x - 1, y) ? kinds[y][x - 1] : kinds[y - 1][x];
      if (isFish(x - 1, y) && isFish(x + 1, y)) {
        lumArr[i] = (lumArr[i - 1] + lumArr[i + 1]) / 2;
        covArr[i] = (covArr[i - 1] + covArr[i + 1]) / 2;
      } else {
        lumArr[i] = (lumArr[i - cols] + lumArr[i + cols]) / 2;
        covArr[i] = (covArr[i - cols] + covArr[i + cols]) / 2;
      }
    }

    /* Despeckle. A body cell with almost no body neighbours is not anatomy —
       it is a fin tip clipped down to one glyph, and at a glance it reads as
       litter in the water. Solid structure survives; specks do not. */
    const drop = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!isFish(x, y)) continue;
        const up = isFish(x, y - 1);
        const dn = isFish(x, y + 1);
        const lf = isFish(x - 1, y);
        const rt = isFish(x + 1, y);
        const n = up + dn + lf + rt;
        // Preserve thin fins in every orientation, including diagonals.
        const diagonals = isFish(x - 1, y - 1) + isFish(x + 1, y - 1) +
          isFish(x - 1, y + 1) + isFish(x + 1, y + 1);
        if (n + diagonals < 2) drop.push(y * cols + x);
      }
    }
    for (const i of drop) {
      glyphs[(i / cols) | 0][i % cols] = " ";
      kinds[(i / cols) | 0][i % cols] = "w";
    }

    // Connected tail membranes may legitimately be only a few cells wide.
    // Avoid frame-dependent island deletion, which made those pieces blink.

    /* Detail pass — two upgrades over straight luminance -> ramp, applied to
       the cells that survived cleanup.

       Local contrast: a scale row differs from its neighbours by ~10 lum
       units, which flat mapping crushes onto a single glyph. Re-spreading
       each cell's deviation from its fish-only neighbourhood average pushes
       that micro-structure back across the ramp — it reads as texture, not
       noise, because it follows the sprite.

       Oriented strokes: where the local gradient is strong, draw the edge
       instead of printing its tone — | / - \ picked by direction, so fin
       rays and marking boundaries become drawn lines. Gradients use fish
       cells only (missing neighbours substitute the centre value), so the
       silhouette itself never triggers strokes: outlining was deliberately
       removed and stays removed. */
    const GAIN = 1.2;
    const EDGE_T = 180; // Reserve directional strokes for clear marking boundaries.
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!isFish(x, y)) continue;
        const c = lumArr[y * cols + x];
        const at = (xx, yy) => (isFish(xx, yy) ? lumArr[yy * cols + xx] : c);
        const nw = at(x - 1, y - 1);
        const nn = at(x, y - 1);
        const ne = at(x + 1, y - 1);
        const ww = at(x - 1, y);
        const ee = at(x + 1, y);
        const sw = at(x - 1, y + 1);
        const ss = at(x, y + 1);
        const se = at(x + 1, y + 1);

        const avg = (nw + nn + ne + ww + ee + sw + ss + se) / 8;
        /* Scale tone by within-body coverage. The translucent fins were
           photographed over dark water, so their luminance arrives mid-grey
           and used to land mid-ramp — as heavy as the flesh — which welded
           fins and body into one fat silhouette. Alpha knows they are gauze
           even when luminance doesn't: solid body keeps full tone, fins drop
           to the light end and read as airy appendages, and the body's taper
           — the actual koi shape — comes back. The hard CUT above still
           decides existence; this never feathers the rim. */
        const covN = Math.min(
          1,
          Math.max(0, (covArr[y * cols + x] - CUT) / (1 - CUT))
        );
        let d =
          (0.26 + 0.74 * (1 - c / 255)) * (0.55 + 0.45 * covN) +
          (GAIN * (avg - c)) / 255;
        d = d < 0.08 ? 0.08 : d > 1 ? 1 : d;
        glyphs[y][x] =
          RAMP[Math.min(RAMP.length - 1, Math.max(1, Math.round(d * (RAMP.length - 1))))];

        /* Sobel, with y scaled into visual units (cells are ~1.9x taller than
           wide, so an unscaled gradient mis-angles every diagonal). */
        const gx = ne + 2 * ee + se - nw - 2 * ww - sw;
        const gy = (sw + 2 * ss + se - nw - 2 * nn - ne) / ASPECT;
        const m = Math.hypot(gx, gy);
        /* Only stroke mid-tone cells: a stroke glyph is light, so drawing it
           over a deep sumi cell hollows out mass that should stay solid.
           Edges live at boundaries; the dark side of the boundary keeps its
           ink and the stroke sits on the light side. */
        if (m > EDGE_T && d < 0.72) {
          /* Stroke runs perpendicular to the gradient; fold into [-90, 90). */
          let sa = (Math.atan2(gy, gx) * 180) / Math.PI + 90;
          sa = ((((sa + 90) % 180) + 180) % 180) - 90;
          glyphs[y][x] =
            sa < -67.5 ? "|" : sa < -22.5 ? "/" : sa < 22.5 ? "-" : sa < 67.5 ? "\\" : "|";
        }
      }
    }

    let html = "";
    let cur = null;
    let run = "";
    for (let y = 0; y < rows; y++) {
      const grow = glyphs[y];
      const krow = kinds[y];
      for (let x = 0; x < cols; x++) {
        const cls = grow[x] === " " ? "w" : krow[x];
        if (cls !== cur) {
          if (cur !== null) html += `<i class=${cur}>${run}</i>`;
          cur = cls;
          run = "";
        }
        run += grow[x];
      }
      run += "\n";
    }
    html += `<i class=${cur}>${run}</i>`;
    host.innerHTML = html;

  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");

  function tick(now) {
    if (lastTime === null) lastTime = now;
    const delta = (now - lastTime) / 1000;
    if (delta >= 1 / FPS - .001) {
      render(Math.min(delta, .075));
      lastTime = now;
    }
    timer = requestAnimationFrame(tick);
  }
  function start() {
    if (timer !== null || !ready || !measured || still.matches || document.hidden || !box.clientWidth) return;
    lastTime = null;
    timer = requestAnimationFrame(tick);
  }
  function stop() {
    if (timer !== null) cancelAnimationFrame(timer);
    timer = null;
    lastTime = null;
  }

  // The old exporter zeroed alpha on the misplaced tail but retained its RGB.
  // Canvas discards RGB behind zero alpha, so decode this known RGBA8 PNG once
  // before drawing. No replacement photograph or additional asset is needed.
  async function recoverTail(img) {
    if (!img || !img.naturalWidth || typeof fetch !== "function" || typeof DecompressionStream !== "function") return null;
    const response = await fetch(img.src);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length < 33) return null;
    const view = new DataView(bytes.buffer);
    if (view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a ||
      bytes[24] !== 8 || bytes[25] !== 6 || bytes[28] !== 0 ||
      view.getUint32(16) !== 264 || view.getUint32(20) < 72) return null;
    const width = view.getUint32(16), height = Math.min(72, view.getUint32(20));
    const parts = [];
    for (let offset = 8; offset + 12 <= bytes.length;) {
      const length = view.getUint32(offset), type = view.getUint32(offset + 4);
      if (offset + length + 12 > bytes.length) return null;
      if (type === 0x49444154) parts.push(bytes.slice(offset + 8, offset + 8 + length));
      offset += length + 12;
    }
    const stream = new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'));
    const packed = new Uint8Array(await new Response(stream).arrayBuffer());
    const stride = width * 4, pixels = new Uint8ClampedArray(width * height * 4);
    if (packed.length < height * (stride + 1)) return null;
    const paeth = (a, b, c) => {
      const p = a + b - c, da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c);
      return da <= db && da <= dc ? a : db <= dc ? b : c;
    };
    for (let y = 0; y < height; y++) {
      const filter = packed[y * (stride + 1)];
      if (filter > 4) return null;
      for (let x = 0; x < stride; x++) {
        const i = y * stride + x;
        const left = x >= 4 ? pixels[i - 4] : 0, up = y ? pixels[i - stride] : 0;
        const corner = y && x >= 4 ? pixels[i - stride - 4] : 0;
        const predict = filter === 1 ? left : filter === 2 ? up : filter === 3 ? (left + up) >> 1 : filter === 4 ? paeth(left, up, corner) : 0;
        pixels[i] = (packed[y * (stride + 1) + x + 1] + predict) & 255;
      }
    }
    // Restore only the two regions removed by the original exporter's scrub.
    // The source has a black RGB background; retain a soft antialiased edge.
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const light = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
      pixels[i + 3] = y < 54 || x >= 200 ? Math.min(255, light * 12) : 0;
    }
    const tail = document.createElement('canvas');
    tail.width = width; tail.height = height;
    const g = tail.getContext('2d');
    if (!g) return null;
    g.putImageData(new ImageData(pixels, width, height), 0, 0);
    return tail;
  }

  function prepareTexture(sw, img, donor) {
    const c = document.createElement("canvas");
    const unit = img.naturalWidth / 264;
    const donorWidth = donor ? donor.width : 0;
    const restoreTail = sw.src === "./koi-b.png" && donorWidth;
    c.width = restoreTail ? Math.ceil(425 * unit) : img.naturalWidth;
    c.height = restoreTail ? Math.ceil(566 * unit) : img.naturalHeight - sw.cropY;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    // Mirror only the markings, so the smaller koi still bends into its turn.
    if (sw.flip) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.drawImage(img, 0, sw.cropY, img.naturalWidth, img.naturalHeight - sw.cropY,
      0, 0, img.naturalWidth, img.naturalHeight - sw.cropY);
    if (sw.cropY) g.clearRect(200 * unit, 0, 64 * unit, 18 * unit);
    if (restoreTail) {
      // The original segmentation put the sanke's caudal fin in koi-a.png.
      // Reunite the existing pixels at load time. The affine registration was
      // checked against the source photograph; neither PNG is rewritten.
      const donorUnit = donorWidth / 264;
      g.save();
      g.translate(496.88 * unit, 549.02 * unit);
      g.scale(-1.261 * unit / donorUnit, -1.261 * unit / donorUnit);
      g.drawImage(donor, 0, 0, donorWidth, 54 * donorUnit, 0, 0, donorWidth, 54 * donorUnit);
      g.drawImage(donor, 200 * donorUnit, 54 * donorUnit, 64 * donorUnit, 18 * donorUnit,
        200 * donorUnit, 54 * donorUnit, 64 * donorUnit, 18 * donorUnit);
      g.restore();
    }
    const anatomy = sw.src === "./koi-b.png" && !restoreTail ? ANATOMY[sw.src].slice(0, 9) : ANATOMY[sw.src];
    const keys = anatomy.map(([x, y]) => ({
      x: sw.flip ? c.width - x * unit : x * unit,
      y: y * unit - sw.cropY,
    }));
    const samples = [];
    let distance = 0;
    for (let k = 0; k <= (keys.length - 1) * 20; k++) {
      const index = Math.min(keys.length - 2, Math.floor(k / 20));
      const u = k / 20 - index;
      const a = keys[Math.max(0, index - 1)], b = keys[index];
      const d = keys[Math.min(keys.length - 1, index + 2)], e = keys[index + 1];
      const catmull = axis => .5 * (2 * b[axis] + (-a[axis] + e[axis]) * u +
        (2 * a[axis] - 5 * b[axis] + 4 * e[axis] - d[axis]) * u * u +
        (-a[axis] + 3 * b[axis] - 3 * e[axis] + d[axis]) * u * u * u);
      const x = catmull('x'), y = catmull('y');
      const prev = samples[samples.length - 1];
      if (prev) distance += Math.hypot(x - prev.x, y - prev.y);
      samples.push({ x, y, distance });
    }
    const centers = [];
    let index = 1;
    for (let i = 0; i <= SLICES; i++) {
      const target = i / SLICES * distance;
      while (index < samples.length - 1 && samples[index].distance < target) index++;
      const a = samples[index - 1], b = samples[index];
      const u = (target - a.distance) / Math.max(.001, b.distance - a.distance);
      centers.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
    }
    const widths = [[0, .18], [.1, .28], [.24, .53], [.38, .5], [.55, .29], [.74, .2], [.9, .28], [1, .28]];
    sw.rig = centers.map((p, i) => {
      const a = centers[Math.max(0, i - 1)], b = centers[Math.min(SLICES, i + 1)];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const nx = (b.y - a.y) / length, ny = -(b.x - a.x) / length;
      const s = i / SLICES;
      let j = 1;
      while (j < widths.length - 1 && widths[j][0] < s) j++;
      const u = (s - widths[j - 1][0]) / (widths[j][0] - widths[j - 1][0]);
      const halfWidth = img.naturalWidth * (widths[j - 1][1] + u * (widths[j][1] - widths[j - 1][1]));
      return { lx: p.x - nx * halfWidth, ly: p.y - ny * halfWidth,
        rx: p.x + nx * halfWidth, ry: p.y + ny * halfWidth, halfWidth };
    });
    c.koiPixels = g.getImageData(0, 0, c.width, c.height);
    sw.texture = c;
    sw.rigLength = distance;
  }

  let pending = swimmers.length;
  for (const sw of swimmers) {
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = async () => {
      if (--pending === 0) {
        const tail = await recoverTail(swimmers[0].img).catch(() => null);
        for (const fish of swimmers) if (fish.img.naturalWidth) prepareTexture(fish, fish.img, tail);
        ready = true;
        if (measure()) { render(); start(); }
      }
    };
    sw.img = img;
    img.src = sw.src;
  }

  box.addEventListener("pointerdown", event => {
    if (still.matches) return;
    const rect = box.getBoundingClientRect();
    ripples.push({ x: (event.clientX - rect.left) / rect.width * cols,
      y: (event.clientY - rect.top) / rect.height * rows, age: 0, seed: elapsed, click: true });
    if (ripples.length > 18) ripples.shift();
  });

  // Install these even when reduced motion is initially enabled, so changing
  // that preference or rotating the device still updates the static scene.
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  let resizeTimer;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      stop();
      if (ready && measure()) { render(); start(); }
    }, 120);
  });
  still.addEventListener("change", () => { stop(); if (ready) { render(); start(); } });
})();
