
(() => {
  const root = document.getElementById("publications");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const theme = matchMedia("(prefers-color-scheme: dark)");
  const framePeriod = 64;
  const initialRest = 360;
  const finalRest = 1900;
  const startSpacing = 6 * framePeriod;
  const clamp = t => Math.max(0, Math.min(1, t));
  const mix = (a, b, t) => a + (b - a) * t;
  function ease(t, start, end) {
    const n = clamp((t - start) / (end - start));
    return n * n * (3 - 2 * n);
  }

  function painter(ctx) {
    function rect(x, y, w = 1, h = 1) {
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function stamp(rows, x, y, cell = 1) {
      const left = Math.round(x / cell) * cell;
      const top = Math.round(y / cell) * cell;
      for (const [j, row] of rows.entries()) {
        for (let i = 0; i < row.length; i += 1) {
          if (row[i] === "#") ctx.fillRect(left + i * cell, top + j * cell, cell, cell);
        }
      }
    }
    function line(x0, y0, x1, y1, dotted = false, thickness = 1) {
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= steps; i += dotted ? 2 : 1) {
        rect(mix(x0, x1, i / steps), mix(y0, y1, i / steps), thickness, thickness);
      }
    }
    function stroke(points) {
      const [start, ...rest] = points;
      ctx.beginPath();
      ctx.moveTo(...start);
      for (const point of rest) ctx.lineTo(...point);
      ctx.lineWidth = .5;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
    }
    function border(x, y, w, h) {
      const left = Math.round(x);
      const top = Math.round(y);
      const thickness = .5;
      const sides = h - 2 * thickness;
      ctx.fillRect(left, top, w, thickness);
      ctx.fillRect(left, top + h - thickness, w, thickness);
      ctx.fillRect(left, top + thickness, thickness, sides);
      ctx.fillRect(left + w - thickness, top + thickness, thickness, sides);
    }
    return { rect, stamp, line, stroke, border };
  }

  const tokenSpacing = 5;

  function tokenDot(scene, x, y, tone) {
    scene.ctx.globalAlpha = tone;
    scene.graphics.rect(x, y, 2, 2);
  }

  const tokenGroups = [0, 1, 2, 1, 0, 2, 2, 0, 1, 0, 2, 1];
  const tokenPositions = [1, 14, 27, 17, 4, 30, 33, 7, 20, 10, 36, 23];
  const tokenShapes = [
    ["##", "##"],
    [".#", "##"],
    ["#.", ".#"],
  ];

  // Five-bit rows keep the bubble legible at the demo's native pixel size.
  const jumpLetters = {
    A: [14,17,17,31,17,17,17], E: [31,16,16,30,16,16,31],
    G: [14,17,16,23,17,17,14], J: [7,2,2,2,2,18,12],
    K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
    N: [17,17,25,21,19,17,17], O: [14,17,17,17,17,17,14],
    P: [30,17,17,30,16,16,16], R: [30,17,17,30,20,18,17],
    S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
    U: [17,17,17,17,17,17,14], W: [17,17,17,21,21,21,10],
  };

  // Three passes: baseline, a separate buffer, then the buffer folded into the head.
  function finalLayerJumps(scene, fraction) {
    const { ctx, ink } = scene;
    const { round } = Math;
    const t = reduced.matches ? 2.55 : fraction * scene.length / 1000;
    const pass = t < 3.55 ? 0 : t < 8 ? 1 : 2;
    const now = t - [0, 3.55, 8][pass];
    const wait = [.40, .89, 2.05][pass];
    const start = 16, goal = 121, ground = 61;
    const insert = ease(t, 3.57, 4.16);
    const slide = ease(t, 8.20, 8.76);
    const merge = ease(t, 9.27, 9.47);
    const gap = (goal - start) / (4 + insert * (1 - slide));
    const px = i => round(start + gap * i);
    const count = pass === 0 ? 3 : 4;
    const run = Math.min(count, Math.max(0, (now - wait) / .52));
    const step = Math.floor(run);
    const hop = clamp((run - step) / .72);
    const elapsed = now - (wait + .52 * count + .19);
    const leap = pass === 2 ? 0 : clamp(elapsed / .68);
    const alpha = pass === 2 ? ease(now, 1.61, 1.83) :
      pass === 1 ? ease(now, .54, .74) * (1 - ease(now, 4.27, 4.45)) : 1 - ease(now, 3.37, 3.55);

    function box(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    function platforms() {
      for (let i = 0; i < 4; i++) {
        box(px(i) - 8, ground, 16, 5, "#bfbfbf");
        box(px(i) - 8, ground, 16, 2, "#575757");
      }
      box(goal - 8, ground, 16, 5, "#777");
      box(goal - 8, ground, 16, 2, "#303030");
      if (!insert || merge === 1) return;

      // Leave a matching socket in the fixed goal while the buffer is out.
      const rise = ease(t, 3.56, 3.67);
      const depart = ease(t, 3.72, 4.03);
      const x = goal - round(21 * depart * (1 - slide));
      const height = 5 * rise + 4 * ease(t, 3.67, 3.77) - 9 * ease(t, 3.96, 4.16)
        + 9 * ease(t, 8.03, 8.28) + 5 * Math.sin(Math.PI * slide) - 4 * ease(t, 8.88, 9.08) - 5 * merge;
      const y = ground - round(height);
      const exposed = Math.min(rise, 1 - merge);
      const depth = round(3 * exposed);
      const thickness = round(5 * exposed);
      box(goal - 3, ground, 6, depth, "#fff");
      box(x - 3, y + thickness, 6, depth, "#454545");
      box(x - 8, y, 16, thickness, "#454545");
      if (thickness > 2) box(x - 6, y + 1, 12, thickness - 2, "#fff");
    }
    function spectator() {
      const shock = pass < 2 && elapsed > .25 && elapsed < 1.07;
      const bounce = clamp((elapsed - .25) / .4);
      const satisfied = pass === 2 && now > wait + 2 && now < wait + 2.58;
      const nod = satisfied ? round(2 * ease(now - wait, 2, 2.17) * (1 - ease(now - wait, 2.25, 2.50))) : 0;
      const recoil = shock ? round(3 * ease(bounce, 0, .5) * (1 - ease(elapsed, .77, 1.07))) : 0;
      const feet = ground - (shock ? round(24 * bounce * (1 - bounce)) : 0);
      const x = 146 + recoil - nod, y = feet + nod;
      const body = "#505050";
      box(x - 5, feet - 3, 3, 3, body);
      box(x + 2, feet - 3, 3, 3, body);
      box(x - 6, y - 15, 12, 13 - nod, body);
      box(x - 8, y - 13, 16, 9 - nod, body);
      for (const eye of [x - 5, x + 1]) {
        if (satisfied) box(eye, y - 9, 3, 1, "#fff");
        else if (shock) box(eye, y - 13, 3, 4, "#fff");
        else box(eye, y - 11, 2, 3, "#fff");
      }
      if (shock) box(x - 2, y - 7, 3, 3, "#fff");
    }
    function runner() {
      const squat = pass !== 2 && ((elapsed >= -.15 && elapsed < 0) || (leap === 1 && elapsed < .78));
      const x = px(step + hop + leap);
      const y = round(ground - 20 * hop * (1 - hop) - 108 * leap * (1 - leap));
      const flying = (hop > 0 && hop < 1) || (leap > 0 && leap < 1);
      const sprite = squat ? ["##.#", "####", "#..#"] : [".##.", "##.#", "####", flying ? "#..#" : ".##."];
      ctx.fillStyle = ink;
      ctx.globalAlpha = alpha;
      sprite.forEach((row, r) => {
        for (let k = 0; k < 4; k++) {
          if (row[k] === "#") ctx.fillRect(x - 6 + k * 3, y - (sprite.length - r) * 3, 3, 3);
        }
      });

      const level = step + (hop > .70 ? 1 : 0);
      const word = leap >= .45 ? "STOP" : ["STEP", "WALK", "JOG", "RUN", "RUN"][level];
      const width = word.length * 6 + 7;
      const left = Math.max(1, Math.min(159 - width, round(x - width / 2)));
      const bottom = y - 17;
      function balloon(pad, color) {
        const h = 13 - 2 * pad, l = left + pad, b = bottom - pad, w = width - 2 * pad;
        box(l + 3, b - h, w - 6, h, color);
        box(l + 1, b - h + 1, w - 2, h - 2, color);
        box(l, b - h + 3, w, h - 6, color);
        box(x - 3 + pad, b, 6 - pad * 2, 2, color);
        if (!pad) box(x - 1, b + 2, 2, 1, color);
      }
      const opacity = leap >= .45 ? .90 : .34 + .48 * clamp(run / 3);
      ctx.globalAlpha = alpha * (.65 + .35 * opacity);
      balloon(0, "#ddd");
      ctx.globalAlpha = 1;
      balloon(1, "#fff");
      ctx.globalAlpha = alpha * opacity;
      let cursor = left + 4;
      for (const ch of word) {
        jumpLetters[ch].forEach((row, r) => {
          for (let k = 0; k < 5; k++) {
            if (row & (16 >> k)) box(cursor + k, bottom - 10 + r, 1, 1, ink);
          }
        });
        cursor += 6;
      }
    }

    ctx.save();
    ctx.scale(.25, .25); // 160 × 72 pixels within the shared 40 × 18 grid.
    platforms();
    spectator();
    if (alpha) runner();
    ctx.restore();
  }

  function blocks(scene, t) {
    const { ctx, graphics: { rect, line, stamp } } = scene;
    const grouped = ease(t, .14, .49);
    const selected = ease(t, .62, .87);
    if (grouped === 1) {
      for (let group = 0; group < 3; group += 1) {
        const x = 13 * group;
        ctx.globalAlpha = group === 1 ? mix(.09, .17, selected) : mix(.09, .05, selected);
        rect(x, 2, 12, 7);
        ctx.globalAlpha = group === 1 ? mix(.26, .68, selected) : mix(.26, .16, selected);
        rect(x, 8, 12, .5);
      }
    }
    if (t >= .55) {
      ctx.globalAlpha = 1;
      stamp([".#.", "#.#", ".#."], 18, 14);
      ctx.globalAlpha = .60;
      for (const x of [15, 18, 21, 24]) {
        const endX = mix(19, x, selected);
        const endY = mix(13, 8, selected);
        if (selected > 0) line(19, 13, endX, endY, false, .5);
      }
    }
    for (const [index, group] of tokenGroups.entries()) {
      const x = mix(2 + 3 * index, tokenPositions[index], grouped);
      const y = 4 + (group - 1) * 3 * Math.sin(grouped * Math.PI);
      ctx.globalAlpha = group === 1 ? 1 : mix(.72, .24, selected);
      stamp(tokenShapes[group], x, y);
    }
    ctx.globalAlpha = 1;
  }

  // Render the two teacher views and the 3D target with the same synthetic geometry.
  const chairParts = [
    { bounds: [-1.65, 1.65, 1.42, 1.78, -1.22, 1.30], kind: "seat" },
    { bounds: [-1.50, 1.50, 2.17, 3.67, -1.26, -.93], kind: "back" },
  ];
  for (const x of [-1.33, 1.33]) {
    for (const z of [-.99, 1.03]) {
      chairParts.push({ bounds: [x - .19, x + .19, 0, z < 0 ? 2.26 : 1.42, z - .18, z + .18] });
    }
  }

  function chairView(center, ground, scale, yaw) {
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const pitch = .39;
    const depth = ([x, y, z]) => x * sin + z * cos + y * pitch;
    const project = ([x, y, z]) => [
      center + scale * (x * cos - z * sin),
      ground + scale * (pitch * (x * sin + z * cos) - y),
    ];
    return { sin, depth, project };
  }

  function chair(scene, { sin, depth, project }, opacity = 1) {
    const { ctx, graphics: { line } } = scene;
    const faces = [];
    function face(vertices, tone) {
      faces.push({ vertices, tone, depth: vertices.reduce((sum, point) => sum + depth(point), 0) / 4 });
    }
    for (const { bounds: [x0, x1, y0, y1, z0, z1], kind } of chairParts) {
      const x = sin < 0 ? x0 : x1;
      face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], .58);
      face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], kind === "seat" ? .30 : .70);
      face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], kind === "back" ? .08 : .70);
    }
    for (const { vertices, tone } of faces.sort((a, b) => a.depth - b.depth)) {
      const points = vertices.map(project);
      ctx.beginPath();
      for (const [index, [x, y]] of points.entries()) {
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = scene.paper;
      ctx.globalAlpha = opacity;
      ctx.fill();
      ctx.fillStyle = scene.ink;
      ctx.globalAlpha = opacity * tone;
      ctx.fill();
      ctx.globalAlpha = opacity * .72;
      for (const [index, point] of points.entries()) {
        line(...point, ...points[(index + 1) % points.length]);
      }
    }
    ctx.globalAlpha = 1;
  }

  function feature(view) {
    return view.project([0, 3.02, -.92]);
  }

  function field(scene, t) {
    const { ctx, graphics: { border, line, rect } } = scene;
    const transfer = ease(t, .31, .46);
    const orbit = ease(t, .65, 1);
    const photos = [
      { view: chairView(mix(7, 4.4, transfer), mix(13.3, 9, transfer), mix(2.0, 1.25, transfer), -.48),
        frame: [0, mix(1, 0, transfer), Math.round(mix(15, 10, transfer)), Math.round(mix(16, 11, transfer))] },
      { view: chairView(mix(32, 34.1, transfer), mix(13.3, 16, transfer), mix(2.0, 1.25, transfer), .85),
        frame: [Math.round(mix(25, 29, transfer)), mix(1, 7, transfer), Math.round(mix(15, 11, transfer)), Math.round(mix(16, 11, transfer))] },
    ];
    const fade = 1 - ease(t, .76, .89);
    const marked = ease(t, .10, .23);
    const reveal = ease(t, .35, .50);
    const target = chairView(20, 14.6, mix(2.8, 3.12, orbit), mix(-.68, .82, orbit));
    const focus = feature(target);

    if (reveal > 0) chair(scene, target, reveal);
    if (fade > 0) {
      for (const { view, frame } of photos) {
        chair(scene, view, fade);
        ctx.globalAlpha = fade * .28;
        border(...frame);
        const [x, y] = feature(view);
        ctx.globalAlpha = fade * marked;
        rect(x, y, 2, 1);
        if (t >= .47) {
          const path = ease(t, .47, .66);
          ctx.globalAlpha = fade * .52;
          line(x, y, mix(x, focus[0], path), mix(y, focus[1], path), true, .5);
          ctx.globalAlpha = fade;
          if (path < 1) rect(mix(x, focus[0], path), mix(y, focus[1], path), 2, 1);
        }
      }
    }
    if (t >= .63) {
      ctx.globalAlpha = ease(t, .63, .69);
      rect(focus[0] - 1, focus[1] - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const modelEdges = [
    [0, 1], [0, 2], [3, 1], [3, 2],
    [1, 4], [1, 5], [2, 4], [2, 5],
  ];
  const subnetworks = [[0, 2, 4, 5], [1, 3, 7]];

  function network(scene, x, active, opacity, contrast) {
    const { ctx, graphics: { line, rect } } = scene;
    const nodes = [[x, 5], [x + 6, 5], [x + 6, 12], [x, 12], [x + 12, 5], [x + 12, 12]];
    for (const [index, [from, to]] of modelEdges.entries()) {
      const retained = active.includes(index);
      ctx.globalAlpha = opacity * (retained ? .91 : contrast);
      line(...nodes[from], ...nodes[to], false, retained || contrast >= .34 ? 1 : .5);
    }
    for (const [index, [px, py]] of nodes.entries()) {
      const retained = active.some(edge => modelEdges[edge].includes(index));
      ctx.globalAlpha = opacity * (retained ? 1 : Math.max(.34, contrast));
      rect(px - 1, py - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function tickets(scene, t) {
    if (t < .23) {
      network(scene, 13, [], 1, .68);
      return;
    }
    const spread = ease(t, .23, .48);
    const pruning = ease(t, .47, .69);
    const contrast = mix(.68, .12, pruning);
    network(scene, mix(13, 3, spread), pruning > 0 ? subnetworks[0] : [], 1, contrast);
    network(scene, mix(13, 25, spread), pruning > 0 ? subnetworks[1] : [], spread, contrast);
  }

  const examples = [
    [".#.", "###", ".#."],
    ["###", "#..", "###"],
    ["#.#", ".#.", "#.#"],
    [".#.", "###", "#.#"],
    ["###", ".#.", ".#."],
    ["#.#", "###", ".#."],
  ];
  const trainingMasks = [0x93, 0x69, 0xa6, 0xc5, 0x5c, 0x3a];

  function influence(scene, t) {
    const { ctx, graphics: { line, rect, stamp } } = scene;
    const index = Math.min(examples.length - 1, Math.floor(t * examples.length));
    for (const [i, example] of examples.entries()) {
      if (i === index) continue;
      ctx.globalAlpha = .31;
      stamp(example, 3 + 6 * i, 1);
    }
    const x = 3 + 6 * index;
    ctx.globalAlpha = 1;
    stamp(examples[index], x, 1);
    const travel = ease(t * examples.length - index, .01, .43);
    const cursor = mix(x + 1, 19, travel);
    ctx.globalAlpha = .43;
    line(x + 1, 5, cursor, mix(5, 8, travel), false, .5);
    for (let unit = 0; unit < 8; unit += 1) {
      const active = (trainingMasks[index] & (1 << unit)) !== 0;
      ctx.globalAlpha = active ? mix(.20, 1, travel) : .20;
      rect(10 + 5 * (unit % 4), 9 + 5 * Math.floor(unit / 4), 4, 3);
    }
    ctx.globalAlpha = 1;
  }

  const replacements = [
    "fun", "warm", "lovely", "moving", "gripping", "heartfelt", "touching", "charming",
    "delightful", "funny", "witty", "soulful", "sweet", "sharp", "strong", "fresh", "clever",
    "playful", "lively", "brilliant", "bold", "stylish", "magical", "dreamy", "wonderful",
    "timeless", "vivid", "thoughtful", "tender", "kind", "rich", "captivating", "quirky",
    "polished", "solid", "beautiful", "memorable",
  ];
  const thumb = ["..#..", "..##.", "#.###", "#.###", "#.##."];
  function words(scene, t) {
    const { stamp } = scene.graphics;
    const firstWord = .23;
    if (t < firstWord) stamp(thumb, 18, mix(2, 8, ease(t, .12, firstWord)));
    // The reel keeps only the visible word and its immediate neighbour in the DOM.
    const spin = clamp((t - firstWord) / (1 - firstWord));
    const count = replacements.length;
    const cursor = (count - 1) * (1 - (1 - spin) ** 1.5);
    const position = Math.floor(cursor);
    const end = scene.wordTarget ?? count - 1;
    const index = (end + 1 + position) % count;
    const current = t < firstWord ? "" : replacements[index];
    const next = replacements[(index + 1) % count];
    if (scene.word.textContent !== current) scene.word.textContent = current;
    if (scene.nextWord.textContent !== next) scene.nextWord.textContent = next;
    scene.reel.style.transform = "translateY(" + (-50 * (cursor - position)) + "%)";
  }

  const question = ["###", "..#", ".##", "...", ".#."];
  const entityToken = [".#.", "#.#", ".#."];
  const mentionVectors = [[3, 1, 2], [1, 4, 1]];
  function readingPage(scene, activeLine) {
    const { ctx, graphics: { rect, border } } = scene;
    ctx.globalAlpha = .56;
    border(1, 2, 9, 12);
    for (let row = 0; row < 4; row += 1) {
      ctx.globalAlpha = row === activeLine ? 1 : .30;
      rect(3, 5 + 2 * row, row === 3 ? 3 : 5, .5);
    }
    ctx.globalAlpha = 1;
  }

  const arrowShape = ["...#..", "....#.", "######", "....#.", "...#.."];
  function arrow(scene, x, y, opacity = 1) {
    scene.ctx.globalAlpha = .68 * opacity;
    scene.graphics.stamp(arrowShape, x, y - 1, .5);
  }

  function embedding(scene, x, baseline, vector) {
    const { rect } = scene.graphics;
    for (const [index, height] of vector.entries()) rect(x + index * 2, baseline - height + 1, 1, height);
  }

  function unknown(scene, t) {
    const { ctx, graphics: { rect, stamp, line } } = scene;
    const reading = Math.min(3, Math.floor(t * 5));
    readingPage(scene, reading);
    for (const [i, x] of [13, 17, 28, 32].entries()) {
      tokenDot(scene, x, 5, i === reading ? .64 : .27);
    }
    ctx.globalAlpha = .39;
    rect(36, 7, 3);

    ctx.globalAlpha = 1;
    if (t < .64) stamp(question, 22, 3);
    else stamp(entityToken, 22, 4);
    const learned = ease(t, .32, .62);
    if (learned > 0) {
      ctx.globalAlpha = .39;
      line(23, 9, 23, 11, true);
      ctx.globalAlpha = 1;
      embedding(scene, 21, 15, [2, 4, 3].map(value => Math.round(value * learned)));
    }
    const reused = ease(t, .69, .92);
    if (reused > 0) {
      ctx.globalAlpha = .49;
      line(27, 13, mix(27, 37, reused), mix(13, 8, reused), true);
      ctx.globalAlpha = reused;
      stamp(entityToken, 36, 4);
    }
    ctx.globalAlpha = 1;
  }

  function entity(scene, t) {
    const { ctx, graphics: { rect, stamp, line } } = scene;
    readingPage(scene, t < .41 ? 0 : 2);
    for (const [i, row] of [4, 12].entries()) {
      const read = ease(t, .08 + .30 * i, .28 + .30 * i);
      if (read === 0) continue;
      tokenDot(scene, 12, row, read * .31);
      tokenDot(scene, 20, row, read * .31);
      ctx.globalAlpha = read;
      stamp(entityToken, 16, row - 1);
      embedding(scene, 25, row + 2, mentionVectors[i].map(value => Math.round(value * read)));
    }

    const pooled = ease(t, .64, .88);
    if (pooled > 0) {
      ctx.globalAlpha = .43;
      line(30, 6, 33, 10, true);
      line(30, 14, 33, 10, true);
      ctx.globalAlpha = 1;
      for (const [index, first] of mentionVectors[0].entries()) {
        const second = mentionVectors[1][index];
        const height = Math.max(first, second);
        const x = mix(25, 34, pooled) + index * 2;
        const y = mix(first >= second ? 6 : 14, 11, pooled);
        rect(x, y - height + 1, 1, height);
      }
    }
    ctx.globalAlpha = 1;
  }

  const modelSizes = [
    { x: 4, width: 5, layers: 2 },
    { x: 18, width: 7, layers: 3 },
    { x: 34, width: 9, layers: 5 },
  ];

  function expansion(scene, t) {
    const { ctx, graphics: { rect, line } } = scene;
    const copyStarts = [.15, .53];
    const copyEnds = [.28, .67];
    for (const [index, model] of modelSizes.entries()) {
      const donor = modelSizes[index - 1];
      if (donor && t < copyStarts[index - 1]) break;
      const start = copyStarts[index - 1];
      const end = copyEnds[index - 1];
      const copy = donor ? ease(t, start, end) : 1;
      const grow = donor ? ease(t, end, end + .13) : 1;
      const train = donor ? ease(t, end + .13, end + .22) : 1;
      const x = donor ? mix(donor.x, model.x, copy) : model.x;
      const width = donor ? Math.round(mix(donor.width, model.width, grow)) : model.width;
      const layers = donor ? Math.round(mix(donor.layers, model.layers, grow)) : model.layers;

      if (donor) {
        ctx.globalAlpha = .35;
        line(donor.x + Math.ceil(donor.width / 2) + 1, 13, x - (width + 1) / 2, 13, true);
      }
      for (let layer = 0; layer < layers; layer += 1) {
        const y = 13 - layer * 3;
        if (donor && layer < donor.layers) {
          ctx.globalAlpha = mix(.45, 1, train);
          rect(x - (width - 1) / 2, y, width, 2);
          ctx.globalAlpha = 1;
          rect(x - (donor.width - 1) / 2, y, donor.width, 2);
        } else {
          ctx.globalAlpha = mix(.42, 1, train);
          rect(x - (width - 1) / 2, y, width, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  const leftHouse = [
    "......##......",
    ".....####.....",
    "...########...",
    "..##########..",
    "##############",
    "..##########..",
    "..###....###..",
    "..###....###..",
    "..###....###..",
  ];
  const rightHouse = [
    "......##..##..",
    ".....####.##..",
    "...#########..",
    "..##########..",
    "##############",
    "..##########..",
    "..###....###..",
    "..###....###..",
    "..###....###..",
  ];
  const cameraBody = [
    "..###......",
    ".#########.",
    "#####.#####",
    "####...####",
    "####...####",
    "#####.#####",
    ".#########.",
  ];

  function cameraView(ctx, x, target, tone) {
    ctx.globalAlpha = tone;
    ctx.beginPath();
    ctx.moveTo(target - 5.5, 6);
    ctx.lineTo(x, 12.8);
    ctx.lineTo(target + 5.5, 6);
    ctx.fill();
  }

  function sfmCorrection(scene, t) {
    const { ctx, graphics: { line, stamp, stroke } } = scene;
    const drag = ease(t, .30, .62);
    const second = mix(18, 30, drag);
    const look = mix(8, 30, drag);
    cameraView(ctx, 8, 8, .18);
    cameraView(ctx, second, look, .15);
    ctx.globalAlpha = .80;
    stamp(leftHouse, 4.5, .5, .5);
    stamp(rightHouse, 26.5, .5, .5);

    const reject = ease(t, .66, .73);
    const keep = 1 - ease(t, .74, .86);
    const middle = (8 + second) / 2;
    if (keep > 0) {
      ctx.globalAlpha = .62 * keep;
      const gap = 2.5 * reject;
      line(12, 15, middle - gap, 15, true, .5);
      line(middle + gap, 15, second - 4, 15, true, .5);
    }
    if (reject > 0 && keep > 0) {
      ctx.globalAlpha = .92 * reject * keep;
      stroke([[middle - 1, 14], [middle + 1, 16]]);
      stroke([[middle + 1, 14], [middle - 1, 16]]);
    }
    ctx.globalAlpha = 1;
    stamp(cameraBody, second - 2.75, 13.75, .5);
    stamp(cameraBody, 5.25, 13.75, .5);
    const hand = ease(t, .18, .26) * (1 - ease(t, .62, .69));
    if (hand > 0) {
      const x = mix(25, second + 3.5, ease(t, .18, .30));
      const y = mix(10, 13.75, ease(t, .18, .30));
      ctx.globalAlpha = .78 * hand;
      stroke([[x, y], [x, y + 3], [x + .9, y + 2.2], [x + 2.4, y + 2.2], [x, y]]);
    }
    ctx.globalAlpha = 1;
  }

  function shiftedPosition(scene, t) {
    const { ctx, graphics: { rect } } = scene;
    const shift = 2 * ease(t, .21, .37) + 2 * ease(t, .60, .77);
    ctx.globalAlpha = .21;
    rect(4, 10, 31);
    for (let index = 0; index < 7; index += 1) {
      rect(4 + tokenSpacing * index, 10, 1, 2);
    }
    for (const [index, tone] of [1, .55, .76].entries()) {
      const x = 4 + tokenSpacing * (index + shift);
      tokenDot(scene, x, 4, tone);
      ctx.globalAlpha = tone * .52;
      rect(x, 8, 1, 2);
    }
    ctx.globalAlpha = 1;
  }

  const walkingThumbnail = ["#..#.#", ".#.###", ".#####", "..#.#."];
  const jumpingThumbnail = ["...#.#", "#..###", ".#####", "..#..#"];
  const catBody = [
    ".##.....#.#.",
    "##......###.",
    ".#.....##.##",
    ".##...######",
    "..########..",
    "...######...",
  ];
  const walkingLegs = ["...#....#...", "....#..#...."];
  const crouchingCat = [
    ".##.........",
    "##.......#.#",
    ".#......###.",
    ".###..###.##",
    "...#########",
    "...##...##..",
  ];
  const jumpingCat = [
    ".........#.#",
    ".##......###",
    "##.....###.#",
    ".###########",
    "..########..",
    "...##...##..",
    "..#......#..",
  ];
  const playSymbol = ["#..", "###", "#.."];

  function temporalGan(scene, t) {
    const { ctx, graphics: { rect, border, stamp } } = scene;
    if (t < .48) {
      ctx.globalAlpha = .48;
      border(4, 2, 32, 14);
      for (const x of [12, 20, 28]) rect(x, 2, .5, 14);
      for (let i = 0; i < 4; i += 1) {
        const x = 4 + 8 * i;
        const ready = ease(t, .06 + .085 * i, .15 + .085 * i);
        const high = i === 1 || i === 2;
        ctx.globalAlpha = i === 0 ? mix(.78, 1, ready) : ready;
        stamp(high ? jumpingThumbnail : walkingThumbnail, x + 1, high ? 6 : 8);
      }
      ctx.globalAlpha = 1;
      return;
    }

    const playback = clamp((t - .52) / .42);
    const jump = clamp((playback - .19) / .59);
    const height = 4 * Math.sin(Math.PI * jump);
    const left = mix(4, 23, playback);
    const crouching = (playback >= .13 && playback < .23) || (playback > .74 && playback <= .84);
    const step = Math.floor(playback * 12) % walkingLegs.length;
    const walkingCat = [...catBody, walkingLegs[step]];
    const pose = height > 1 ? jumpingCat : (crouching ? crouchingCat : walkingCat);
    ctx.globalAlpha = .48;
    border(2, 0, 36, 18);
    ctx.globalAlpha = 1;
    stamp(pose, left, 13 - pose.length - height);
    ctx.globalAlpha = .23;
    rect(4, 13, 32, .5);
    rect(9, 15, 27, .5);
    ctx.globalAlpha = .40;
    rect(19, 12, 3);
    ctx.globalAlpha = .65;
    rect(19, 11, 3);
    stamp(playSymbol, 4, 14);
    ctx.globalAlpha = 1;
    rect(9, 15, 1 + Math.floor(26 * playback), .5);
  }

  const smallSnakeHead = [".##.", "#.##", ".###"];
  const largeSnakeHead = [".####.", "###.##", "######", ".####."];

  function snakeCurve(graphics, points, thick = false) {
    for (let i = 1; i < points.length; i += 1) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      graphics.line(x0, y0, x1, y1);
      if (thick) {
        const vertical = Math.abs(y1 - y0) > Math.abs(x1 - x0);
        const dx = vertical ? 1 : 0;
        const dy = vertical ? 0 : 1;
        graphics.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy);
      }
    }
  }

  function headDimension(scene, t) {
    const { ctx, graphics } = scene;
    const { rect, stamp } = graphics;
    const wave = t * Math.PI * 2;
    ctx.fillStyle = "#757575";
    snakeCurve(graphics, [[12, 12], [9, 13], [6, 14], [4, 13]], true);
    snakeCurve(graphics, [[4, 13], [2, 13], [0, 14]]);

    for (let i = 0; i < 4; i += 1) {
      const x = 5 * i;
      const y = 5 + Math.round(Math.sin(wave + .85 * i));
      const neckX = x + 1;
      snakeCurve(graphics, [[neckX, y + 2], [neckX, 10], [8 + 2 * i, 12], [12, 12]]);
      stamp(smallSnakeHead, x, y);
      if (i === 3 && t > .24 && t < .39) rect(19, y + 1);
    }

    ctx.fillStyle = scene.ink;
    snakeCurve(graphics, [[32, 14], [30, 16], [26, 16], [23, 15], [22, 13]], true);
    snakeCurve(graphics, [[22, 13], [24, 12], [26, 13]]);
    for (const [i, x] of [22, 32].entries()) {
      const y = 1 + Math.round(Math.sin(wave + 1.3 * i));
      const points = i === 0
        ? [[x + 2, y + 3], [x + 1, 7], [x + 3, 10], [29, 12], [32, 14]]
        : [[x + 2, y + 3], [36, 8], [36, 10], [34, 12], [32, 14]];
      snakeCurve(graphics, points, true);
      stamp(largeSnakeHead, x, y);
      if (i === 1 && t > .51 && t < .67) rect(38, y + 2, 2);
    }
  }

  function learningRate(scene, t) {
    const { ctx, graphics: { rect, line } } = scene;
    const warm = mix(.30, 1, ease(t, .05, .18));
    const steady = ease(t, .18, .35);
    const end = ease(t, .35, .53);
    const score = ease(t, .62, .90);
    ctx.globalAlpha = .23;
    rect(2, 12, 16, .5);
    rect(2, 2, .5, 10);
    ctx.globalAlpha = .60;
    if (end > 0) line(12, 3, mix(12, 18, end), mix(3, 11, end));
    ctx.globalAlpha = 1;
    line(3, 11, mix(3, 6, warm), mix(11, 3, warm));
    if (steady > 0) line(6, 3, mix(6, 12, steady), 3);
    if (end > 0) line(12, 3, mix(12, 18, end), 3);
    if (score > 0) {
      arrow(scene, 21, 7, score);
      ctx.globalAlpha = .60;
      rect(26, 9, Math.round(8 * score), 2);
      ctx.globalAlpha = 1;
      rect(26, 4, Math.round(13 * score), 2);
    }
  }

  function vocabEncounter(scene, t) {
    const { ctx, graphics: { rect, border, line } } = scene;
    const translated = t >= .58;
    const drop = ease(t, .24, .58);
    ctx.globalAlpha = .48;
    border(2, 6, 36, 12);
    ctx.globalAlpha = .38;
    if (drop > 0 && !translated) line(20, 3, 20, mix(4, 8, drop), true);
    ctx.globalAlpha = 1;
    scene.sourcePhrase.hidden = translated;
    scene.translatedPhrase.hidden = !translated;
    scene.targetWord.style.opacity = String(1 - drop);
    scene.targetWord.style.transform = "translateY(" + (12 * drop) + "px)";
  }

  const baseEmbedding = [6, 4, 5, 3];
  const sourceMatrices = [
    [[1, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0]],
    [[0, 0, 0, 1], [0, 0, 1, 0], [0, 1, 1, 0]],
  ];
  const wordMasks = [
    [0, 1],
    [2, 0],
  ].map(columns => {
    const selected = sourceMatrices.map((matrix, i) => matrix[columns[i]]);
    return baseEmbedding.map((_, row) => Math.max(...selected.map(column => column[row])));
  });

  function sharedEmbedding(scene, t) {
    const { ctx, graphics: { rect, line } } = scene;
    const index = t < .50 ? 0 : 1;
    const phase = 2 * t - index;
    const mask = wordMasks[index];
    const approach = ease(phase, .10, .34);
    const applied = ease(phase, .26, .43) * (1 - ease(phase, .62, .84));
    const maskOpacity = ease(phase, .04, .13) * (1 - ease(phase, .40, .57));
    const baseX = 3;
    const baseline = 10;

    for (const [col, height] of baseEmbedding.entries()) {
      const x = baseX + 3 * col;
      ctx.globalAlpha = mask[col] ? 1 : mix(1, .16, applied);
      rect(x, baseline - height + 1, 2, height);
      ctx.globalAlpha = maskOpacity * (mask[col] ? .95 : .28);
      rect(x, mix(1, 4, approach), 2, 1);
    }

    for (const [i, wordMask] of wordMasks.entries()) {
      const local = i < index ? 1 : i === index ? phase : 0;
      const travel = ease(local, .43, .76);
      const row = i === 0 ? 6 : 15;
      scene.demoEvidence[i].style.opacity = String(ease(local, .63, .80));
      if (travel === 0) continue;
      ctx.globalAlpha = .35 * travel;
      line(15, 10, 21, row, true);
      ctx.globalAlpha = 1;
      for (const [col, height] of baseEmbedding.entries()) {
        const value = height * wordMask[col];
        rect(mix(baseX, 22, travel) + 3 * col, mix(baseline, row, travel) - value + 1, 2, value);
      }
    }
    ctx.globalAlpha = 1;
  }

  const guidedRoute = [[5, 13], [5, 15], [13, 15], [10, 15], [13, 15], [13, 6], [23, 6]];
  const mazeCar = [".###.", "#####", ".#.#."];
  const goalFlag = ["##..", "##..", "..##", "..##"];
  const faceOutline = ["..####..", ".#....#.", "#......#", "#......#", "#......#", "#......#", ".#....#.", "..####.."];
  const smile = ["#..#", ".##."];
  const frown = [".##.", "#..#"];

  function dqnTamer(scene, t) {
    const { ctx, graphics: { rect, border, stamp } } = scene;
    const travel = clamp((t - .07) / .85);
    const position = travel * (guidedRoute.length - 1);
    const leg = Math.min(guidedRoute.length - 2, Math.floor(position));
    const progress = ease(position - leg, 0, 1);
    const [x, y] = guidedRoute[leg];
    const [nextX, nextY] = guidedRoute[leg + 1];
    const reachedGoal = travel === 1;

    ctx.globalAlpha = .30;
    border(1, 0, 28, 18);
    ctx.globalAlpha = .44;
    rect(8, 0, 1, 8);
    rect(17, 10, 1, 8);
    ctx.globalAlpha = .63;
    rect(22, 1, 1, 4);
    stamp(goalFlag, 23, 1);
    ctx.globalAlpha = 1;
    stamp(mazeCar, mix(x, nextX, progress) - 2, mix(y, nextY, progress) - 1);
    const wrongTurn = leg === 0 || leg === 2;
    const reaction = ease(t, .015, .065) * (reachedGoal ? .70 : 1);
    ctx.globalAlpha = .37 * reaction;
    stamp(faceOutline, 31, 4);
    ctx.globalAlpha = .89 * reaction;
    rect(33, 6);
    rect(36, 6);
    stamp(wrongTurn ? frown : smile, 33, 8);
    if (reachedGoal) {
      ctx.globalAlpha = 1;
      stamp(["...#", "#.#.", ".#.."], 23, 9);
    } else {
      ctx.globalAlpha = .55 * reaction;
      rect(33, 14, 5);
      if (!wrongTurn) rect(35, 12, 1, 5);
    }
    ctx.globalAlpha = 1;
  }

  const rawLoss = [6,7,8,9,9,10,10,2,9,10,11,11,12,12,12,13];
  const stableLoss = [6,7,8,9,9,10,10,10,11,11,11,12,12,12,13,13];
  function lossSpikes(scene, t) {
    const { ctx, graphics: { line, rect } } = scene;
    const trace = mix(.19, 1, ease(t, .03, .62));
    const stable = ease(t, .57, .87);
    ctx.globalAlpha = .23;
    rect(2, 14, 36, .5);
    rect(2, 2, .5, 12);
    for (const [series, tone] of [[rawLoss,.68], [stableLoss,stable]]) {
      ctx.globalAlpha = tone;
      const end = (series.length - 1) * trace;
      for (let i = 0; i < end; i += 1) {
        const part = Math.min(1, end - i);
        line(5 + 2 * i, series[i], 5 + 2 * (i + part), mix(series[i], series[i + 1], part));
      }
    }
    ctx.globalAlpha = 1;
  }

  function bottomToTop(scene, t) {
    const { ctx, graphics: { line, rect, border } } = scene;
    const bridge = ease(t, .35, .58);
    ctx.globalAlpha = .28;
    rect(3, 11, 35);
    for (const x of [8, 17, 30]) border(x, 8, 6, 7);
    ctx.globalAlpha = .71;
    rect(10, 10, 2, 3);
    rect(19, 10, 2, 3);
    rect(32, 10, 2, 3);

    if (t < .33) {
      const pulse = ease(t, .06, .31);
      ctx.globalAlpha = 1 - .93 * pulse;
      rect(mix(34, 4, pulse), 10, 2, 3);
    }
    if (bridge > 0) {
      ctx.globalAlpha = .71;
      line(4, 10, 4, 3);
      line(4, 3, mix(4, 27, bridge), 3);
      if (bridge === 1) line(27, 3, 27, 10);
    }
    if (t >= .58) {
      const pulse = ease(t, .58, .90);
      const at = pulse * 37;
      const x = at < 7 ? 27 : at < 30 ? 34 - at : 4;
      const y = at < 7 ? 10 - at : at < 30 ? 3 : at - 27;
      ctx.globalAlpha = 1;
      rect(x - 1, y - 1, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  function arc(line, x, y, span, height) {
    line(x, y, x + 2, y - height);
    line(x + 2, y - height, x + span - 2, y - height);
    line(x + span - 2, y - height, x + span, y);
  }

  function dependencyExamples(scene, t) {
    const { ctx, graphics: { line } } = scene;
    const predict = ease(t, .56, .83);
    for (const [i, candidate] of [4, 16, 28].entries()) {
      for (let j = 0; j < 3; j += 1) tokenDot(scene, candidate + 3 * j, 5, i === 1 ? .80 : .29);
      ctx.globalAlpha = i === 1 ? mix(.4, 1, predict) : .28;
      arc(line, candidate, 4, i === 1 ? 6 : 3, 3);
    }
    for (let i = 0; i < 7; i += 1) tokenDot(scene, 4 + 5 * i, 15, .65);
    ctx.globalAlpha = predict;
    if (predict > 0) arc(line, 14, 14, 10, 4);
    ctx.globalAlpha = 1;
  }

  function spanExamples(scene, t) {
    const { ctx, graphics: { border, rect } } = scene;
    const similar = ease(t, .20, .42);
    const predicted = ease(t, .56, .78);
    ctx.globalAlpha = .64 * similar;
    rect(1, 1, .5, 3);
    ctx.globalAlpha = mix(.34, .62, predicted);
    border(1, 10, 38, 7);
    ctx.globalAlpha = 1;
    scene.demoEvidence[1].style.opacity = String(mix(1, .44, similar));
    scene.demoResult.textContent = predicted === 1 ? "PER" : "?";
  }

  const toyBlock = ["####", "#..#", "#..#", "####"];
  const gripper = ["..##..", "..##..", "######", "#....#"];
  const tickMark = ["....#", "...#.", "#.#..", ".#..."];
  const toyCircle = [".##.","#..#","#..#",".##."];

  function selfExamination(scene, t) {
    const { ctx, graphics: { rect, stamp, border } } = scene;
    scene.demoAfter.hidden = t < .49 || t >= .60;
    if (t < .31) {
      ctx.globalAlpha = .43;
      border(1, 3, 15, 13);
      border(24, 3, 15, 13);
      rect(3, 14, 10, .5);
      rect(26, 14, 10, .5);
      ctx.globalAlpha = 1;
      stamp(toyBlock, 3, 10);
      stamp(toyBlock, 32, 10);
      if (t > .16) {
        arrow(scene, 18.5, 11, ease(t, .16, .20));
        ctx.globalAlpha = .48;
        stamp(gripper, 17, 4);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const move = ease(t, .60, .86);
    const lift = Math.sin(Math.PI * move) * 5;
    const x = mix(29, 7, move);
    ctx.globalAlpha = .48;
    rect(3, 15, 12, .5);
    rect(3, 13, .5, 2);
    rect(14, 13, .5, 2);
    rect(17, 15, 20, .5);
    ctx.globalAlpha = .43;
    stamp(toyBlock, 19, 11);
    ctx.globalAlpha = mix(.60, 1, ease(t, .36, .49));
    if (t >= .60 && t < .89) stamp(gripper, x - 1, 8 - lift);
    stamp(toyCircle, x, 11 - lift);
    if (t >= .90) stamp(tickMark, 31, 8);
    ctx.globalAlpha = 1;
  }

  const predictionSample = ["..#..","..#..","#####","..#..","..#.."];
  const mixingPartners = [
    ["..#..",".###.",".###.","#####","#####"],
    ["#####","#...#","#...#","#...#","#####"],
  ];
  const mixedScores = [10, 4];
  function interpolatingPrediction(scene, t) {
    const { ctx, graphics: { rect, line, stamp, border } } = scene;
    const blend = ease(t, .19, .48);
    const score = ease(t, .50, .69);
    const average = ease(t, .72, .94);
    ctx.globalAlpha = .51;
    border(1, 5, 8, 8);
    ctx.globalAlpha = 1;
    stamp(predictionSample, 2, 6);
    for (const [i, partner] of mixingPartners.entries()) {
      const y = 1 + 9 * i;
      ctx.globalAlpha = .38;
      border(15, y, 8, 8);
      line(10, 9, 13, y + 3, true, .5);
      if (blend > 0 && blend < 1) {
        ctx.globalAlpha = .53;
        rect(mix(10, 13, blend), mix(9, y + 3, blend));
      }
      for (const [row, text] of partner.entries()) {
        for (let col = 0; col < text.length; col += 1) {
          ctx.globalAlpha = mix(Number(text[col] === "#"), Number(predictionSample[row][col] === "#"), .56 * blend);
          rect(16 + col, y + 1 + row);
        }
      }
      ctx.globalAlpha = score * (1 - average);
      rect(27, mix(y + 3, 8, average), Math.round(mix(mixedScores[i], 7, average) * score), 2);
    }
    ctx.globalAlpha = average;
    rect(27, 8, Math.round((mixedScores[0] + mixedScores[1]) / 2 * average), 2);
    ctx.globalAlpha = 1;
  }

  const rainy = [".####.", "######", "#####.", "......", "#.#.#."];
  const drizzle = ["..###.", ".#####", "######", "......", ".#..#."];
  const smallUmbrella = ["..###..", ".#####.", "#######", "...#...", "...#...", "...##.."];
  const sunny = ["...#...", ".#...#.", "..###..", "#######", "..###..", ".#...#.", "...#..."];

  function pointwiseCooccurrence(scene, t) {
    const { ctx, graphics: { rect, line, stamp } } = scene;
    const match = ease(t, .24, .56);
    const support = ease(t, .58, .87);

    ctx.globalAlpha = mix(.74, 1, match);
    stamp(rainy, 1, 1);
    stamp(umbrella, 11, 0);
    rect(9, 3);
    ctx.globalAlpha = mix(.66, .22, match);
    stamp(sunny, 21, 0);
    sunglasses(ctx, 32, 2);
    rect(30, 3);

    if (match > 0 && support < 1) {
      ctx.globalAlpha = .42 * match * (1 - support);
      line(4, 7, mix(4, 12, match), mix(7, 10, match), true);
      line(14, 7, mix(14, 26, match), mix(7, 10, match), true);
    }

    ctx.globalAlpha = 1;
    stamp(drizzle, 9, 12);
    stamp(smallUmbrella, 24, 12);
    ctx.globalAlpha = .83;
    for (let i = 0; i < Math.floor(4 * support); i += 1) {
      rect(16 + 2 * i, 14);
    }
    ctx.globalAlpha = 1;
  }

  function styleVectors(scene, t) {
    const { ctx, graphics: { rect } } = scene;
    const grow = ease(t, .20, .48);
    const distant = ease(t, .50, .74);
    for (let index = 0; index < 17; index += 1) {
      const distance = Math.abs(index - 8);
      const x = 4 + 2 * index;
      const available = clamp(3 + 6 * grow - distance);
      const nearby = distance <= 2;
      ctx.globalAlpha = distance === 0 ? 1 : mix(.20, .83, available * (nearby ? 1 - distant : 1));
      rect(x, distance === 0 ? 7 : 8, 1, distance === 0 ? 4 : 2);
    }
    const left = Math.round(mix(15, 3, grow));
    const right = Math.round(mix(25, 37, grow));
    ctx.globalAlpha = .65 * (1 - distant);
    rect(left, 5, right - left + 1);
    rect(left, 6);
    rect(right, 6);
    ctx.globalAlpha = .64 * distant;
    for (const [from, to] of [[3, 15], [25, 37]]) {
      rect(from, 5, to - from + 1);
      rect(from, 6);
      rect(to, 6);
    }
    const cueOpacity = String(ease(t, .38, .72));
    for (const note of scene.demoEvidence) note.style.opacity = cueOpacity;
    ctx.globalAlpha = 1;
  }

  function dialogueStyle(scene, t) {
    const { ctx, graphics: { border, line } } = scene;
    const styled = t >= .61;
    const lesson = ease(t, .26, .52);
    if (lesson > 0) {
      ctx.globalAlpha = .45 * lesson;
      border(31, 0, 9, 8);
      line(35, 9, 35, 11, true, .5);
    }
    ctx.globalAlpha = 1;
    scene.demoBefore.hidden = styled;
    scene.demoAfter.hidden = !styled;
    for (const entry of scene.demoEvidence) entry.style.opacity = String(lesson);
  }

  const cloudy = ["..###..",".#####.","########","########"];
  const umbrella = ["..###..",".#####.","#######","...#...","...#.#.","...###."];
  function sunglasses(ctx, x, y) {
    ctx.beginPath();
    ctx.roundRect(x, y, 3, 2.75, [.5, .5, 1, 1]);
    ctx.roundRect(x + 4.5, y, 3, 2.75, [.5, .5, 1, 1]);
    ctx.fill();
    ctx.fillRect(x - .5, y + .5, 8.5, .5);
  }
  function storyCloze(scene, t) {
    const { ctx, graphics: { rect, border, stamp } } = scene;
    const chosen = ease(t, .63, .83);
    ctx.globalAlpha = .34;
    border(0, 4, 11, 11);
    ctx.globalAlpha = .61;
    stamp(cloudy, 1, 7);
    if (t >= .15) {
      ctx.globalAlpha = .34;
      border(12, 4, 11, 11);
      ctx.globalAlpha = .61;
      stamp(cloudy, 13, 6);
      for (const [x, y] of [[15,11], [17,12], [19,11]]) rect(x, y, 1, 2);
    }
    if (t >= .37) {
      ctx.globalAlpha = mix(.34, .60, chosen);
      border(28, 0, 12, 8);
      ctx.globalAlpha = .34;
      border(28, 10, 12, 8);
      ctx.globalAlpha = 1;
      stamp(umbrella, 30, 1);
      ctx.globalAlpha = mix(.91, .46, chosen);
      sunglasses(ctx, 30.25, 12.5);
    }
    if (chosen > 0) arrow(scene, 24, 4, chosen);
    ctx.globalAlpha = 1;
  }

  function trafficRoad(scene) {
    const { ctx, graphics: { line, rect } } = scene;
    ctx.globalAlpha = .32;
    rect(0, 5, 39);
    rect(0, 16, 39);
    line(1, 11, 38, 11, true);
    ctx.globalAlpha = 1;
  }
  const roadCar = ["..###...", ".#.#.#..", "########", ".##..##."];
  const facingLeft = roadCar.map(row => [...row].reverse().join(""));
  const hazardMark = [".#.",".#.",".#.","...",".#."];
  function physicsTraffic(scene, t) {
    const { ctx, graphics: { line, stamp } } = scene;
    trafficRoad(scene);
    const simulation = ease(t, .27, .72);
    stamp(roadCar, 4, 12);
    stamp(facingLeft, 31, 6);
    if (simulation > 0) {
      ctx.globalAlpha = .35;
      line(13, 13, mix(13, 25, simulation), 13, true, .5);
      line(29, 7, mix(29, 17, simulation), 7, true, .5);
      ctx.globalAlpha = .61;
      line(29, 8, mix(29, 25, simulation), mix(8, 13, simulation), true, .5);
      ctx.globalAlpha = .35;
      if (simulation < 1) {
        stamp(roadCar, mix(4, 21, simulation), 12);
        stamp(facingLeft, mix(31, 25, simulation), mix(6, 12, simulation));
      }
    }
    if (simulation === 1) {
      ctx.globalAlpha = 1;
      stamp(hazardMark, 24, 7);
    }
    ctx.globalAlpha = 1;
  }

  const childFigure = [".##.",".##.","####",".##.",".#.#"];
  function hiddenTraffic(scene, t) {
    const { ctx, graphics: { rect, line, stamp } } = scene;
    trafficRoad(scene);
    const roll = ease(t, .08, .42);
    const inferred = ease(t, .43, .71);
    ctx.globalAlpha = .60;
    rect(15, 0, 10, 4);
    ctx.globalAlpha = 1;
    stamp(roadCar, 3, 12);
    rect(mix(23, 27, roll), mix(5, 9, roll), 2, 2);
    if (inferred > 0) {
      ctx.globalAlpha = .49 * inferred;
      line(26, 7, 23, 4, true);
      line(25, 4, mix(25, 29, inferred), mix(4, 13, inferred), true);
      ctx.globalAlpha = .77 * inferred;
      stamp(childFigure, 20, 0);
      stamp(["##", ".#", "#.", "..", "#."], 27, 0);
    }
    if (inferred === 1) {
      ctx.globalAlpha = 1;
      stamp(hazardMark, 33, 7);
    }
    ctx.globalAlpha = 1;
  }

  function stanceDetection(scene, t) {
    const { ctx, graphics: { rect, border } } = scene;
    const example = t < .5 ? 0 : 1;
    const phase = 2 * t - example;
    const classification = ease(phase, .36, .67);
    ctx.globalAlpha = .36;
    border(2, 0, 36, 9);
    for (const [index, x] of [5, 17, 29].entries()) {
      ctx.globalAlpha = index === example ? mix(.36, .92, classification) : mix(.36, .20, classification);
      border(x, 11, 7, 7);
    }
    ctx.globalAlpha = 1;
    rect(7, 14, 3);
    rect(8, 13, 1, 3);
    rect(19, 14, 3);
    rect(32, 14);
    ctx.globalAlpha = 1;
    scene.demoBefore.hidden = example !== 0;
    scene.demoAfter.hidden = example !== 1;
  }

  function metadataConditioning(scene, t) {
    const { ctx } = scene;
    const pitch = 1.5;
    const trainX = 3.5;
    const promptX = 23;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = .25;

    for (const [row, y] of [4, 8, 12].entries()) {
      const start = .02 + .12 * row;
      const prepend = ease(t, start, start + .10);
      const active = ease(t, start, start + .05) * (1 - ease(t, start + .10, start + .17));
      const tone = mix(.52, 1, active);
      ctx.globalAlpha = mix(.74, 1, active) * ease(prepend, .85, .99);
      for (let i = 0; i < 2; i += 1) {
        ctx.strokeRect(trainX + pitch * i + .125, y + .125, .75, .75);
      }
      ctx.globalAlpha = tone;
      const textX = trainX + Math.round(4 * 2 * pitch * prepend) / 4;
      for (let i = 0; i < 7; i += 1) ctx.fillRect(textX + pitch * i, y, 1, 1);
    }

    const inference = ease(t, .43, .60);
    if (inference > 0) arrow(scene, 18.5, 8, inference);
    ctx.globalAlpha = .68 * ease(t, .51, .65);
    for (let i = 0; i < 8; i += 1) ctx.fillRect(promptX + pitch * i, 8, 1, 1);
    for (let i = 0; i < 3; i += 1) {
      const start = .66 + .08 * i;
      ctx.globalAlpha = ease(t, start, start + .07);
      ctx.fillRect(promptX + pitch * (8 + i), 8, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  const drawScene = {
    finalLayerJumps, blocks, plant: field, tickets, influence, words, unknown, entity,
    expansion, sfmCorrection, shiftedPosition, temporalGan,
    headDimension, learningRate, vocabEncounter, sharedEmbedding, dqnTamer,
    lossSpikes, bottomToTop, dependencyExamples, spanExamples, selfExamination,
    interpolatingPrediction, pointwiseCooccurrence, styleVectors, dialogueStyle, storyCloze,
    physicsTraffic, stanceDetection, hiddenTraffic, metadataConditioning,
  };
  const durations = {
    finalLayerJumps: 13200, blocks: 3500, plant: 5700, tickets: 4000, influence: 6600, words: 6200, unknown: 5100, entity: 4950,
    expansion: 4900, sfmCorrection: 4700, shiftedPosition: 4300, temporalGan: 5600,
    headDimension: 4300, learningRate: 4550, vocabEncounter: 4200, sharedEmbedding: 8000, dqnTamer: 6250,
    lossSpikes: 4300, bottomToTop: 4200, dependencyExamples: 4100,
    spanExamples: 4300, selfExamination: 9900, interpolatingPrediction: 5600, pointwiseCooccurrence: 4850,
    styleVectors: 4400, dialogueStyle: 4250, storyCloze: 4300, physicsTraffic: 4650,
    stanceDetection: 5000, hiddenTraffic: 4700, metadataConditioning: 4300,
  };
  const scenes = new Map();
  for (const view of root.querySelectorAll(".paper-demo")) {
    const name = view.dataset.scene;
    const canvas = view.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    // Draw in the same 40 × 18 coordinates for every canvas backing size.
    ctx.setTransform(canvas.width / 40, 0, 0, canvas.height / 18, 0, 0);
    const reel = view.querySelector(".word-reel");
    scenes.set(view, {
      view, canvas, ctx, name, length: durations[name], graphics: painter(ctx),
      rest: finalRest + (scenes.size % 4) * 4 * framePeriod,
      reel, word: reel?.firstElementChild, nextWord: reel?.lastElementChild,
      targetWord: view.querySelector(".vocab-target"),
      sourcePhrase: view.querySelector("[data-source]"), translatedPhrase: view.querySelector("[data-translation]"),
      demoBefore: view.querySelector("[data-demo-before]"), demoAfter: view.querySelector("[data-demo-after]"),
      demoResult: view.querySelector("[data-demo-result]"), demoEvidence: [...view.querySelectorAll("[data-demo-evidence]")],
      started: 0, last: -1, cycle: -1, visible: false,
    });
  }
  function paint(scene, fraction) {
    scene.ctx.clearRect(0, 0, 40, 18);
    scene.ctx.fillStyle = scene.ink;
    drawScene[scene.name](scene, fraction);
  }
  function startCycle(scene, cycle) {
    scene.cycle = cycle;
    scene.last = -1;
    if (scene.name !== "words") return;
    const previous = scene.wordTarget;
    const count = replacements.length;
    const pick = Math.floor(Math.random() * (previous === undefined ? count : count - 1));
    scene.wordTarget = previous !== undefined && pick >= previous ? pick + 1 : pick;
  }
  function schedule(scene, now, order) {
    scene.started = now + startSpacing * Math.min(order, 5);
    scene.last = -1;
    scene.cycle = -1;
  }
  let timer = 0;
  function update() {
    clearTimeout(timer);
    timer = 0;
    if (document.hidden || reduced.matches) return;
    let next = Infinity;
    const now = performance.now();
    for (const scene of scenes.values()) {
      if (!scene.visible) continue;
      const period = initialRest + scene.length + scene.rest;
      const elapsed = Math.max(0, now - scene.started);
      const cycle = Math.floor(elapsed / period);
      if (cycle !== scene.cycle) startCycle(scene, cycle);
      const time = elapsed % period;
      const tick = Math.min(scene.length, Math.max(0, Math.floor((time - initialRest) / framePeriod) * framePeriod));
      const paintTick = time >= initialRest + scene.length ? scene.length : tick;
      if (paintTick !== scene.last) {
        scene.last = paintTick;
        paint(scene, paintTick / scene.length);
      }
      const remaining = time < initialRest
        ? initialRest - time + Math.max(0, scene.started - now)
        : time >= initialRest + scene.length ? period - time : framePeriod;
      next = Math.min(next, Math.max(12, remaining));
    }
    if (Number.isFinite(next)) timer = setTimeout(update, next);
  }
  function refresh() {
    for (const scene of scenes.values()) {
      const style = getComputedStyle(scene.view);
      scene.ink = style.color;
      // Resolve light-dark() to an ordinary canvas color through a CSS property.
      scene.paper = getComputedStyle(scene.canvas).backgroundColor;
      paint(scene, reduced.matches ? 1 : Math.max(0, scene.last) / scene.length);
    }
  }
  function reset() {
    const now = performance.now();
    let order = 0;
    for (const scene of scenes.values()) {
      if (scene.visible) schedule(scene, now, order++);
    }
    update();
  }
  const observer = new IntersectionObserver(entries => {
    const now = performance.now();
    let arriving = 0;
    for (const entry of entries) {
      const scene = scenes.get(entry.target);
      const visible = entry.isIntersecting && entry.intersectionRatio >= .55;
      if (visible && !scene.visible) schedule(scene, now, arriving++);
      scene.visible = visible;
    }
    update();
  }, { threshold: .55 });
  for (const scene of scenes.values()) observer.observe(scene.view);
  document.addEventListener("visibilitychange", reset);
  reduced.addEventListener("change", () => { refresh(); reset(); });
  theme.addEventListener("change", refresh);
  refresh();
})();

(() => {
  const root = document.getElementById("paper-demo-robot");
  const toy = root.querySelector("figure");
  const canvas = toy.querySelector("canvas");
  const voice = toy.querySelector(".offscreen-voice");
  const context = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const theme = matchMedia("(prefers-color-scheme: dark)");
  const box = ["######", "#....#", "#.##.#", "#....#", "######"];
  const bear = ["##..##", "######", "#.##.#", ".####.", "######", ".#..#."];
  const objects = [
    { x: 4, y: 5, sprite: box },
    { x: 30, y: 12, sprite: bear },
    { x: 4, y: 12, sprite: box },
    { x: 30, y: 5, sprite: bear },
  ];
  const cues = ["Upper box, please.", "Lower bear, please.", "Lower box, please.", "Upper bear, please."];
  const cueStart = 180;
  const cueEnd = 1360;
  const moveStart = cueEnd + 60;
  const duration = 1470;
  const roundLength = moveStart + duration + 360;
  const playbackLength = (objects.length - 1) * roundLength + moveStart + duration;
  const cycleLength = playbackLength + 1900;
  const clip = value => Math.max(0, Math.min(1, value));
  let ink = getComputedStyle(toy).color;
  let example = 0;
  let progress = 0;
  let focusing = false;
  let visible = false;
  let started = 0;
  let animation = 0;

  function ease(value, start, finish) {
    const position = clip((value - start) / (finish - start));
    return position * position * (3 - 2 * position);
  }
  function pixel(x, y, width = 1) {
    context.fillRect(Math.round(x), Math.round(y), width, 1);
  }
  function stamp(rows, x, y) {
    for (const [row, line] of rows.entries()) {
      for (let column = 0; column < line.length; column += 1) {
        if (line[column] === "#") pixel(x + column, y + row);
      }
    }
  }
  function arm(x1, y1, x2, y2) {
    const steps = Math.max(1, Math.round(Math.abs(x2 - x1)), Math.round(Math.abs(y2 - y1)));
    for (let step = 0; step <= steps; step += 1) {
      const fraction = step / steps;
      const x = x1 + (x2 - x1) * fraction;
      const y = y1 + (y2 - y1) * fraction;
      pixel(x, y);
      pixel(x, y + 1);
    }
  }
  function draw() {
    context.clearRect(0, 0, 40, 18);
    context.fillStyle = ink;
    const target = objects[example];
    const direction = target.x < 20 ? -1 : 1;
    const approach = ease(progress, 0, .32);
    const reach = ease(progress, .28, .48);
    const lift = ease(progress, .48, .65);
    const stow = ease(progress, .65, .83);
    const retreat = ease(progress, .85, 1);
    const x = Math.round(20 + direction * (5 * approach - 5 * retreat));
    const boxX = Math.round(target.x + (x - 3 - target.x) * stow);
    const raisedY = target.y - 3 * lift;
    const boxY = Math.round(raisedY + (8 - raisedY) * stow);

    context.globalAlpha = focusing ? .50 : .82;
    for (const object of objects) {
      if (object !== target) stamp(object.sprite, object.x, object.y);
    }
    context.globalAlpha = focusing ? 1 : .82;
    if (stow < 1) stamp(target.sprite, boxX, boxY);
    context.globalAlpha = 1;
    if (reach > 0 && stow < 1) {
      const shoulder = x + 2 * direction;
      const edge = direction === 1 ? boxX - 1 : boxX + 6;
      const handX = shoulder + (edge - shoulder) * reach;
      const handY = 11 + (boxY + Math.floor(target.sprite.length / 2) - 11) * reach;
      const elbowX = (shoulder + handX) / 2;
      const elbowY = (11 + handY) / 2 + 1;
      arm(shoulder, 11, elbowX, elbowY);
      arm(elbowX, elbowY, handX, handY);
    }
    pixel(x - 3, 5, 6);
    for (let y = 6; y <= 14; y += 1) pixel(x - 4, y, 8);
    stamp([".########.", "##########", ".########."], x - 5, 15);
  }
  function step() {
    clearTimeout(animation);
    animation = 0;
    if (reduced.matches) {
      progress = 0;
      example = 0;
      focusing = true;
      voice.textContent = cues[0];
      voice.hidden = false;
      draw();
      return;
    }
    if (!visible || document.hidden) return;
    const elapsed = (performance.now() - started) % cycleLength;
    const nextExample = Math.min(objects.length - 1, Math.floor(elapsed / roundLength));
    const localTime = elapsed - nextExample * roundLength;
    if (nextExample !== example) voice.textContent = cues[nextExample];
    const voiceHidden = localTime < cueStart || localTime >= cueEnd;
    if (voice.hidden !== voiceHidden) voice.hidden = voiceHidden;
    const nextFocus = localTime >= cueStart && localTime < moveStart + duration;
    const next = localTime >= moveStart + duration
      ? 1
      : clip(Math.floor((localTime - moveStart) / 64) * 64 / duration);
    if (next !== progress || nextExample !== example || nextFocus !== focusing) {
      example = nextExample;
      progress = next;
      focusing = nextFocus;
      draw();
    }
    const remaining = elapsed >= playbackLength ? cycleLength - elapsed : 64;
    animation = setTimeout(step, Math.max(12, remaining));
  }
  function restart() {
    started = performance.now();
    voice.hidden = !reduced.matches;
    step();
  }

  function refresh() {
    ink = getComputedStyle(toy).color;
    draw();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .55;
    restart();
  }, { threshold: .55 });
  observer.observe(toy);
  reduced.addEventListener("change", restart);
  document.addEventListener("visibilitychange", restart);
  theme.addEventListener("change", refresh);
  voice.hidden = !reduced.matches;
  draw();
})();
