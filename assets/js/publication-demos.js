(() => {
  const root = document.getElementById("publications");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const theme = matchMedia("(prefers-color-scheme: dark)");
  const framePeriod = 64;
  const initialRest = 360;
  const finalRest = 1100;
  const startSpacing = 6 * framePeriod;
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const mix = (a, b, t) => a + (b - a) * t;
  function ease(t, start, end) {
    const n = clamp((t - start) / (end - start));
    return n * n * (3 - 2 * n);
  }

  // Five-bit rows keep the bubble legible at the demo's native pixel size.
  const jumpLetters = {
    A: [14, 17, 17, 31, 17, 17, 17],
    E: [31, 16, 16, 30, 16, 16, 31],
    G: [14, 17, 16, 23, 17, 17, 14],
    J: [7, 2, 2, 2, 2, 18, 12],
    K: [17, 18, 20, 24, 20, 18, 17],
    L: [16, 16, 16, 16, 16, 16, 31],
    N: [17, 17, 25, 21, 19, 17, 17],
    O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16],
    R: [30, 17, 17, 30, 20, 18, 17],
    S: [15, 16, 16, 14, 1, 1, 30],
    T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14],
    W: [17, 17, 17, 21, 21, 21, 10],
  };

  // Three passes: baseline, a separate buffer, then the buffer folded into the head.
  function finalLayerJumps(scene, fraction) {
    const { ctx, ink } = scene;
    const { round } = Math;
    const t = reduced.matches ? 2.55 : (fraction * scene.length) / 1000;
    const pass = t < 3.55 ? 0 : t < 8 ? 1 : 2;
    const now = t - [0, 3.55, 8][pass];
    const wait = [0.4, 0.89, 2.05][pass];
    const start = 16,
      goal = 121,
      ground = 61;
    const insert = ease(t, 3.57, 4.16);
    const slide = ease(t, 8.2, 8.76);
    const merge = ease(t, 9.27, 9.47);
    const gap = (goal - start) / (4 + insert * (1 - slide));
    const px = (i) => round(start + gap * i);
    const count = pass === 0 ? 3 : 4;
    const run = Math.min(count, Math.max(0, (now - wait) / 0.52));
    const step = Math.floor(run);
    const hop = clamp((run - step) / 0.72);
    const elapsed = now - (wait + 0.52 * count + 0.19);
    const leap = pass === 2 ? 0 : clamp(elapsed / 0.68);
    const alpha =
      pass === 2
        ? ease(now, 1.61, 1.83)
        : pass === 1
          ? ease(now, 0.54, 0.74) * (1 - ease(now, 4.27, 4.45))
          : 1 - ease(now, 3.37, 3.55);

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
      const height =
        5 * rise +
        4 * ease(t, 3.67, 3.77) -
        9 * ease(t, 3.96, 4.16) +
        9 * ease(t, 8.03, 8.28) +
        5 * Math.sin(Math.PI * slide) -
        4 * ease(t, 8.88, 9.08) -
        5 * merge;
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
      const shock = pass < 2 && elapsed > 0.25 && elapsed < 1.07;
      const bounce = clamp((elapsed - 0.25) / 0.4);
      const satisfied = pass === 2 && now > wait + 2 && now < wait + 2.58;
      const nod = satisfied ? round(2 * ease(now - wait, 2, 2.17) * (1 - ease(now - wait, 2.25, 2.5))) : 0;
      const recoil = shock ? round(3 * ease(bounce, 0, 0.5) * (1 - ease(elapsed, 0.77, 1.07))) : 0;
      const feet = ground - (shock ? round(24 * bounce * (1 - bounce)) : 0);
      const x = 146 + recoil - nod,
        y = feet + nod;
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
      const squat = pass !== 2 && ((elapsed >= -0.15 && elapsed < 0) || (leap === 1 && elapsed < 0.78));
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

      const level = step + (hop > 0.7 ? 1 : 0);
      const word = leap >= 0.45 ? "STOP" : ["STEP", "WALK", "JOG", "RUN", "RUN"][level];
      const width = word.length * 6 + 7;
      const left = Math.max(1, Math.min(159 - width, round(x - width / 2)));
      const bottom = y - 17;
      function balloon(pad, color) {
        const h = 13 - 2 * pad,
          l = left + pad,
          b = bottom - pad,
          w = width - 2 * pad;
        box(l + 3, b - h, w - 6, h, color);
        box(l + 1, b - h + 1, w - 2, h - 2, color);
        box(l, b - h + 3, w, h - 6, color);
        box(x - 3 + pad, b, 6 - pad * 2, 2, color);
        if (!pad) box(x - 1, b + 2, 2, 1, color);
      }
      const opacity = leap >= 0.45 ? 0.9 : 0.34 + 0.48 * clamp(run / 3);
      ctx.globalAlpha = alpha * (0.65 + 0.35 * opacity);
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
    platforms();
    spectator();
    if (alpha) runner();
    ctx.restore();
  }

  // All coordinates are in CSS pixels. Two-pixel strokes for silhouettes, one for structure.
  const W = "#fff",
    K = "#242424",
    G = "#777",
    M = "#aaa",
    P = "#d5d5d5",
    B = "#efefef",
    R = Math.round;
  const c01 = (x) => Math.min(1, Math.max(0, x)),
    lerp = (a, b, t) => a + (b - a) * t;
  function e(x, a, b) {
    const t = c01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  const gray = (a) => {
    let x = R(255 - 219 * a);
    return "rgb(" + [x, x, x] + ")";
  };
  const art = {};
  function pen(ctx, t) {
    const box = (x, y, w, h, c = K) => {
      ctx.fillStyle = c;
      ctx.fillRect(R(x), R(y), R(w), R(h));
    };
    const outline = (x, y, w, h, c = P, bg = W, r = 0) => {
      ctx.beginPath();
      ctx.roundRect(R(x) + 0.5, R(y) + 0.5, w - 1, h - 1, r);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.lineWidth = 1;
      ctx.stroke();
    };
    const line = (x, y, u, v, c = K, z = 1, d = []) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = z;
      ctx.setLineDash(d);
      ctx.beginPath();
      const off = z % 2 ? 0.5 : 0;
      ctx.moveTo(R(x) + off, R(y) + off);
      ctx.lineTo(R(u) + off, R(v) + off);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const circle = (x, y, r, c = K) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(R(x), R(y), r, 0, 2 * Math.PI);
      ctx.fill();
    };
    const txt = (s, x, y, c = K, w = 500, size = 10, align = "center", font = "system-ui, sans-serif") => {
      ctx.fillStyle = c;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.font = w + " " + size + "px " + font;
      ctx.fillText(s, R(x), R(y));
    };
    const stamp = (shape, x, y, z = 2, c = K) =>
      shape.split("/").forEach((r, j) =>
        [...r].forEach((ch, i) => {
          if (ch != ".") {
            ctx.fillStyle = ch == "w" ? W : ch == "g" ? G : ch == "s" ? M : c;
            ctx.fillRect(R(x) + i * z, R(y) + j * z, z, z);
          }
        }),
      );
    const fade = (a, fn) => {
      ctx.save();
      ctx.globalAlpha *= c01(a);
      fn();
      ctx.restore();
    };
    const tag = (s, x, y, w, c = K, b = B) => {
      outline(x, y, w, 15, b, b, 3);
      txt(s, x + w / 2, y + 7, c, 620, 10);
    };
    const stem = (x, y, u, v, q, col = G) => {
      if (q > 0) line(x, y, lerp(x, u, q), lerp(y, v, q), col, 1, [2, 2]);
    };
    const p = (a, b) => e(t, a, b);
    const axis = (x, y, w, h) => {
      box(x, y, w, 1, P);
      box(x, y - h, 1, h, P);
    };
    return { ctx, t, p, box, outline, line, circle, txt, stamp, fade, tag, stem, axis };
  }
  function car(d, x, y, c = K, park = false) {
    const { box, txt } = d;
    x -= 13;
    y -= 6;
    box(x + 2, y, 22, 12, c);
    box(x, y + 2, 26, 8, c);
    box(x + 5, y + 2, 13, 8, W);
    box(x + 7, y + 2, 7, 8, c);
    box(x + 22, y + 2, 2, 2, W);
    box(x + 22, y + 8, 2, 2, W);
    if (park) {
      box(x + 3, y, 18, 12, c);
      txt("P", x + 12, y + 6, W, 750, 9);
    }
  }
  function road(d) {
    const { box, line } = d;
    box(0, 6, 160, 60, "#f5f5f5");
    box(0, 6, 160, 2, M);
    box(0, 64, 160, 2, M);
    line(0, 36, 159, 36, "#ccc", 2, [8, 6]);
  }

  art.physicsTraffic = (d) => {
    const { t, p, line, box, fade, txt, ctx, circle } = d;
    road(d);
    const approach = p(0.03, 0.37),
      prediction = p(0.46, 0.89);
    const x = 16 + 25 * approach,
      u = 48 + 19 * approach;
    car(d, 141, 21, G, true);
    car(d, x, 50);
    car(d, u, 21, "#555");
    if (!prediction) return;
    const end = 109;
    for (let k = 0; k < 2; k++) {
      const coord = (z) => [lerp(k ? u : x, end, z), k ? lerp(21, 50, e(z, 0.07, 0.94)) : 50];
      for (let j = 3; j <= prediction * 17; j += 2) {
        const [a, b] = coord(j / 17);
        box(a - 1, b - 1, 2, 2, G);
      }
      const [a, b] = coord(prediction);
      fade(0.29, () => {
        ctx.save();
        ctx.translate(a, b);
        ctx.rotate(k ? 0.6 * Math.sin(prediction * Math.PI) : 0);
        car(d, 0, 0);
        ctx.restore();
      });
    }
    fade(p(0.8, 0.92), () => {
      circle(109, 50, 8, W);
      txt("!", 109, 50, K, 800, 14);
    });
  };

  art.logicTraffic = (d) => {
    const { t, p, box, circle, line, fade, txt, stamp } = d;
    box(0, 39, 160, 25, "#f4f4f4");
    box(0, 62, 160, 2, M);
    for (let j = 0; j < 7; j++) box(j * 25, 66, 13, 2, P);
    const x = 3 + 22 * p(0.02, 0.62);
    glyph(d, "car", x + 16, 51, 34);
    for (let j = 0; j < 3; j++) {
      box(82, 9 + j * 9, 75, 8, "#d8d8d8");
      box(101 + 32 * (j % 2), 9 + j * 9, 2, 8, W);
    }
    box(81, 6, 77, 3, M);
    const q = p(0, 0.56),
      bx = lerp(103, 70, q),
      by = lerp(30, 56, q) - Math.abs(Math.sin(q * 3.14 * 2)) * 7 * (1 - q);
    if (q > 0.2) {
      circle(bx, by, 6, K);
      circle(bx, by, 4.8, W);
      circle(bx, by, 1.9, K);
      for (let j = 0; j < 5; j++)
        circle(bx + 4.3 * Math.cos(j * 1.257 + 6 * q), by + 4.3 * Math.sin(j * 1.257 + 6 * q), 1.3, K);
    }
    const k = p(0.42, 0.93);
    fade(0.63 * p(0.3, 0.52), () => {
      const cx = 111 - k * 20,
        cy = 22 + 19 * k;
      line(106, 34, 82, 54, G, 1, [2, 3]);
      circle(cx, cy - 10, 4);
      line(cx, cy - 3, cx + 2, cy + 3, K, 6);
      line(cx, cy - 4, cx - 4, cy, K, 2);
      line(cx - 4, cy, cx - 8, cy - 3, K, 2);
      line(cx, cy - 4, cx + 6, cy - 4, K, 2);
      line(cx + 6, cy - 4, cx + 8, cy, K, 2);
      line(cx + 2, cy + 3, cx - 4, cy + 5, K, 3);
      line(cx - 4, cy + 5, cx - 6, cy + 11, K, 3);
      line(cx + 1, cy + 3, cx + 5, cy + 9, K, 3);
      line(cx + 5, cy + 9, cx + 9, cy + 6, K, 3);
    });
    fade(p(0.64, 0.81), () => txt("?", 116, 24, K, 750, 14));
  };

  art.dqnTamer = (d) => {
    const { t, box, stamp, line, txt, outline } = d;
    const path = [
      [16, 49],
      [16, 21],
      [16, 49],
      [50, 49],
      [50, 19],
      [86, 19],
      [86, 46],
      [86, 19],
      [103, 19],
    ];
    const z = t * (path.length - 1),
      i = Math.min(path.length - 2, Math.floor(z)),
      f = e(z - i, 0, 1);
    const [x, y] = path[i].map((n, k) => lerp(n, path[i + 1][k], f));
    outline(2, 4, 114, 63, M, W, 3);
    box(31, 5, 3, 33, M);
    box(67, 32, 3, 34, M);
    box(98, 33, 17, 3, M);
    box(105, 8, 1, 12);
    stamp("##../##../..##/..##", 106, 8, 2);
    glyph(d, "car", x, y, 19);
    const bad = (z > 0.72 && z < 1.85) || (z > 5.64 && z < 6.85);
    const good = z > 2.35 && !bad;
    const cy = 36 + R(bad ? 2 : good ? -2 : 0);
    stamp(
      "....######..../..##########./.###gg#######/.###.......##/###.........#/##..........#/##..........#/##..........#/##..........#/.#..........#/.#..........#/..#........#./...##....##../.....####....",
      124,
      cy - 15,
      2,
    );
    box(131, cy - 1, 2, 3);
    box(141, cy - 1, 2, 3);
    box(135, cy + (bad ? 5 : good ? 7 : 6), 4, 2);
    if (bad || good) {
      box(133, cy + (bad ? 7 : 5), 2, 2);
      box(139, cy + (bad ? 7 : 5), 2, 2);
    }
  };
  function vector(d, x, y, v, t = 1) {
    const { box } = d;
    v.forEach((a, i) => {
      box(x + 7 * i, y - 12, 5, 12, B);
      box(x + 7 * i, y - R(3 * a * t), 5, R(3 * a * t), K);
    });
  }

  art.spanRepresentations = ({ t, p, tag, txt, box, fade, line }) => {
    [
      ["Haruki Murakami", "PER"],
      ["Hawaii", "LOC"],
      ["Franz Kafka", "PER"],
    ].forEach(([w, l], i) => {
      const q = p(0.23, 0.56),
        y = 4 + 23 * i;
      fade(i === 1 ? 1 - 0.68 * q : 1, () => {
        if (i !== 1) box(3, y, 99 * (i === 2 ? p(0.06, 0.28) : q), 17, B);
        txt(w, 7, y + 8, K, 550, 11, "left");
        const known = i !== 2 || t > 0.76;
        tag(known ? l : "?", 121, y + 1, 34, known && i !== 1 ? W : K, known && i !== 1 ? K : B);
      });
    });
    fade(p(0.42, 0.62), () => {
      line(107, 12, 112, 12, G);
      line(112, 12, 112, 58, G);
      line(107, 58, 112, 58, G);
    });
  };

  art.dependencyParsing = ({ t, p, txt, line, box, fade }) => {
    function arc(x, y, w, q, c) {
      if (!q) return;
      const end = x + w;
      line(x, y, x, y - 8, c);
      line(x, y - 8, x + w * q, y - 8, c);
      if (q === 1) {
        line(end, y - 8, end, y, c);
        box(end - 2, y - 2, 5, 1, c);
        box(end - 1, y - 1, 3, 1, c);
      }
    }
    for (let i = 0; i < 2; i++) {
      const y = 21 + i * 36;
      txt(i ? "birds" : "dogs", 29, y, K, 550, 11);
      txt(i ? "eat" : "chase", 80, y, K, 550, 11);
      txt(i ? "seeds" : "cats", 132, y, K, 550, 11);
      arc(80, y - 8, -51, i ? p(0.38, 0.59) : 1, M);
      arc(80, y - 8, 52, i ? p(0.64, 0.88) : 1, i ? K : gray(0.45 + 0.55 * p(0.2, 0.4)));
    }
    box(8, 34, 144, 1, B);
  };

  art.styleVectors = ({ t, p, txt, box, line, fade }) => {
    const q = p(0.18, 0.57),
      r = p(0.57, 0.85);
    txt("拙者", 80, 9, K, 700, 12);
    box(80 - 18 - 54 * q, 22, 36 + 108 * q, 16, B);
    for (let j = -8; j <= 8; j++)
      box(78 + 8 * j, 27, 4, 6, j === 0 ? K : Math.abs(j) < 3 + q * 6 ? gray(0.7 - r * 0.42) : P);
    for (let i = 0; i < 2; i++) {
      const x = i ? 137 : 20;
      fade(r, () => {
        box(x - 2, 27, 4, 6);
        line(x, 37, x, 47, G, 1, [2, 2]);
        txt(i ? "でござる" : "いざ、参ろう", i ? 133 : 35, 56, K, 550, 10);
      });
    }
  };

  art.dialogueStyle = ({ t, p, txt, outline, fade, box }) => {
    const q = p(0.21, 0.4) * (1 - p(0.63, 0.79));
    outline(3, 3, 98, 20, P, W, 5);
    txt("手伝ってくれる？", 52, 13, K, 500, 11);
    fade(q, () => {
      txt("です　ます", 114, 34, G, 600, 10);
    });
    const changed = t > 0.65,
      w = changed ? 128 : 84;
    outline(156 - w, 47, w, 21, K, K, 5);
    txt(changed ? "ええ、お手伝いします。" : "うん、いいよ。", 156 - w / 2, 57, W, 550, 11);
  };

  art.stanceDetection = ({ t, txt, outline, box, fade }) => {
    const i = Math.min(2, Math.floor(t * 3)),
      hit = t * 3 - i > 0.35;
    txt("Bike lanes", 80, 10, K, 700, 11);
    txt(["“Build more.”", "“Take them out.”", "“How long is this one?”"][i], 80, 30, K, 500, 11);
    ["For", "Against", "None"].forEach((l, j) => {
      const on = hit && i === j,
        x = 4 + 52 * j;
      outline(x, 47, 48, 18, on ? K : P, on ? K : W, 3);
      txt(l, x + 24, 56, on ? W : G, 600, 10);
    });
  };

  art.modelExpansion = ({ p, box, stem }) => {
    for (let i = 0; i < 3; i++) {
      const a = i ? p(0.03 + 0.43 * (i - 1), 0.22 + 0.43 * (i - 1)) : 1;
      if (!a) continue;
      const q = i ? p(0.22 + 0.43 * (i - 1), 0.37 + 0.43 * (i - 1)) : 1,
        b = i ? p(0.36 + 0.43 * (i - 1), 0.51 + 0.43 * (i - 1)) : 1;
      const x = 19 + 54 * (i - 1 + a),
        w = 24 + 10 * (i - 1 + q);
      if (i) stem(x - 54 * a + (w - 10 * q) / 2 + 3, 59, x - w / 2 - 3, 59, 1, M);
      for (let j = 0; j < 1 + i + Math.round(q); j++) {
        box(x - w / 2, 56 - 10 * j, w, 7, gray(0.29 + 0.71 * b));
        if (j < i + 1) box(x - w / 2 + 5 * q, 56 - 10 * j, w - 10 * q, 7);
      }
    }
  };

  art.lossSpikes = ({ txt, p, axis, line }) => {
    axis(8, 52, 144, 47);
    const paths = [
      [7, 13, 19, 19, 24, 28, 29, 31, 30, 9, 29, 33, 36, 35, 39, 42, 41, 44, 43, 46, 46],
      [7, 13, 19, 20, 24, 27, 29, 31, 30, 32, 33, 34, 36, 37, 39, 40, 42, 41, 44, 45, 46],
    ];
    paths.forEach((a, i) => {
      const j = p(i ? 0.38 : 0, i ? 0.95 : 0.55) * 20;
      for (let k = 0; k < j; k++)
        line(
          10 + 7 * k,
          a[k],
          10 + 7 * Math.min(k + 1, j),
          lerp(a[k], a[k + 1], Math.min(1, j - k)),
          i ? K : M,
          2,
        );
    });
  };

  art.bottomToTop = ({ p, t, box, txt, line, outline, fade, circle }) => {
    const q = p(0.28, 0.52),
      r = p(0.53, 0.94);
    line(6, 47, 155, 47, M, 2);
    for (const [x, w, s] of [
      [28, 31, "Attn"],
      [65, 22, "LN"],
      [93, 30, "FFN"],
      [134, 22, "LN"],
    ]) {
      outline(x, 36, w, 22, M, W, 3);
      txt(s, x + w / 2, 47, G, 600, 9);
    }
    if (t < 0.3) {
      const a = p(0.02, 0.3);
      fade(1 - 0.91 * a, () => circle(128 - 115 * a, 47, 4));
    }
    if (q) {
      line(14, 46, 14, 14);
      line(14, 14, 14 + 114 * q, 14);
      if (q === 1) line(128, 14, 128, 47);
      circle(128, 47, 2);
    }
    if (r) {
      const a = 180 * r;
      circle(a < 33 ? 128 : a < 147 ? 161 - a : 14, a < 33 ? 47 - a : a < 147 ? 14 : a - 133, 4);
    }
  };

  art.lotteryTickets = ({ p, t, line, box, circle, fade, txt }) => {
    const q = p(0.11, 0.35),
      split = p(0.35, 0.58),
      join = p(0.63, 0.88);
    for (let row = 0; row < 2; row++) {
      const y = 36 + (row ? 16 : -16) * q;
      if (row && !q) continue;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const c = gray(0.27 + split * ((i + 2 * j + row) % 3 === 0 ? 0.73 : -0.21));
          line(13, y - 12 + 8 * i, 42, y - 10 + 10 * j, c);
          line(42, y - 10 + 10 * j, 70, y - 8 + 16 * (i % 2), c);
        }
      for (let j = 0; j < 3; j++) {
        const n = 4 - j;
        for (let i = 0; i < n; i++) circle([13, 42, 70][j], y + (2 * i - n + 1) * [4, 5, 8][j], 2.4);
      }
      fade(split, () => {
        line(77, y, 89, y, M);
        box(92, y - 3, 14 + 14 * row, 6);
      });
      if (join) line(123, y, 123 + 12 * join, lerp(y, 36, join), M);
    }
    fade(join, () => {
      box(137, 33, 21, 6);
    });
  };

  art.shape = ({ t, p, txt, box, line, tag }) => {
    const f = p(0.17, 0.4) + p(0.53, 0.78),
      dx = R(f * 39);
    line(10, 41, 150, 41, M);
    for (let i = 0; i < 8; i++) {
      const x = 11 + 19.5 * i;
      box(x, 38, 1, 7, G);
      txt(i, x, 56, G, 500, 10);
    }
    ["A", "B", "C"].forEach((s, i) => {
      const x = 11 + dx + 19.5 * i;
      tag(s, x - 8, 11, 16, W, K);
      line(x, 28, x, 36, M, 1, [2, 2]);
    });
  };

  art.oneEmbedding = ({ t, p, txt, box, stem, fade, line }) => {
    const b = [24, 13, 21, 16, 25, 11];
    const masks = [
      [1, 1, 0, 1, 0, 0],
      [0, 1, 1, 0, 1, 1],
    ];
    const i = t < 0.5 ? 0 : 1,
      f = t * 2 - i;
    for (let k = 0; k < 6; k++)
      box(
        4 + k * 7,
        49 - b[k],
        5,
        b[k],
        masks[i][k] ? K : gray(1 - 0.84 * e(f, 0.07, 0.29) * (1 - e(f, 0.67, 0.95))),
      );
    for (let j = 0; j < 2; j++) {
      const q = e(t, j * 0.5 + 0.14, j * 0.5 + 0.39),
        y = 29 + j * 34;
      if (!q) continue;
      stem(48, 36, 76, y - 10, q);
      for (let k = 0; k < 6; k++)
        if (masks[j][k]) box(lerp(4, 80, q) + 7 * k, lerp(49, y, q) - b[k], 5, b[k]);
      fade(q, () => txt(j ? "dog" : "cat", 141, y - 11, K, 650, 11));
    }
  };

  art.selfExamination = ({ t, p, box, txt, line, outline, circle, fade }) => {
    function claw(x, y) {
      box(x - 7, y, 14, 2);
      box(x - 8, y, 2, 7);
      box(x + 6, y, 2, 7);
      box(x - 1, Math.max(2, y - 7), 2, 7);
    }
    if (t < 0.36) {
      for (let i = 0; i < 2; i++) {
        outline(3 + 94 * i, 10, 60, 50, P, W, 3);
        box(10 + i * 94, 51, 46, 2, M);
        box(i ? 134 : 15, 39, 12, 12);
      }
      fade(p(0.1, 0.22), () => {
        claw(80, 25);
        line(69, 43, 91, 43);
        line(85, 38, 91, 43);
        line(85, 48, 91, 43);
      });
    } else {
      const q = p(0.6, 0.86),
        x = 130 - 100 * q,
        y = 53 - 25 * Math.sin(q * Math.PI);
      box(9, 60, 42, 2, G);
      box(9, 53, 2, 7, G);
      box(49, 53, 2, 7, G);
      box(58, 60, 95, 1, P);
      box(83, 48, 12, 12, M);
      fade(p(0.43, 0.5) * (1 - p(0.58, 0.64)), () => txt("Circle into the tray.", 80, 11, K, 550, 11));
      circle(x, y, 7);
      if (t > 0.59 && t < 0.9) claw(x, y - 12);
      fade(p(0.88, 0.98), () => {
        line(23, 38, 28, 43, K, 2);
        line(28, 43, 37, 32, K, 2);
      });
    }
  };

  art.interpolatingPrediction = ({ t, p, box, line, outline, fade, txt }) => {
    const q = p(0.09, 0.43),
      a = p(0.47, 0.64),
      b = p(0.69, 0.93);
    function plus(x, y) {
      box(x - 2, y - 9, 4, 18);
      box(x - 9, y - 2, 18, 4);
    }
    outline(4, 21, 30, 30, M, W, 3);
    plus(19, 36);
    for (let j = 0; j < 2; j++) {
      const y = 18 + 36 * j;
      line(36, 36, 58, y, M, 1, [2, 2]);
      outline(60, y - 14, 28, 28, M, W, 3);
      fade(1 - 0.55 * q, () => {
        box(66, y - 8, 16, 16);
        if (j) box(70, y - 4, 8, 8, W);
      });
      fade(q * 0.55, () => plus(74, y));
      fade(a * (1 - b), () => box(103, lerp(y, 36, b) - 3, lerp(j ? 15 : 44, 29.5, b), 6));
    }
    fade(b, () => {
      box(103, 33, 30, 6);
    });
  };
  // Draw small pictograms in normalized coordinates for crisp silhouettes.
  function glyph(d, kind, x, y, size, c = K) {
    const { ctx } = d;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.translate(-12, -12);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    function path(p, fill = c) {
      ctx.fillStyle = fill;
      ctx.fill(new Path2D(p));
    }
    function trace(p, w = 2, tone = c) {
      ctx.strokeStyle = tone;
      ctx.lineWidth = w;
      ctx.stroke(new Path2D(p));
    }
    function dot(x, y, r, color = c) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (kind === "pine") path("M12 0 L4 10 H7 L2 16 H6 L1 21 H10 V24 H14 V21 H23 L18 16 H22 L17 10 H20 Z");
    if (kind === "tree") {
      path("M10 13H14V24H10Z");
      dot(12, 7, 7);
      dot(7.3, 12, 6.5);
      dot(16.7, 12, 6.5);
    }
    if (kind === "fish" || kind === "fin") {
      if (kind === "fin") {
        ctx.translate(24, 0);
        ctx.scale(-1, 1);
      }
      path("M6 10Q14 0 24 12Q15 24 6 14L0 20V4Z");
      dot(18, 11, 1.8, W);
    }
    if (kind === "bird" || kind === "wing") {
      if (kind === "wing") {
        path("M11 2V17Q11 22 5 22Q1 22 1 19C1 15 5 14 8 15V3L11 2Q12 5 16 6Q22 8 18 14Q18 10 13 10L11 9Z");
      } else {
        path("M5 4L22 1V17H19V8L8 10V20H5Z");
        dot(4.4, 19.6, 4.3);
        dot(18.3, 17, 4.2);
      }
    }
    if (kind === "car") {
      path("M1 11 L4 10 L8 5H16L20 10L23 11V17H1Z");
      dot(6, 17, 2.8);
      dot(18, 17, 2.8);
      path("M7 10L9 7H15L17 10Z", W);
      dot(20, 13, 1, W);
    }
    if (kind === "umbrella") {
      path("M1 12 Q11 -8 23 12 Q20 9 16 12 Q12 9 8 12 Q4 9 1 12");
      trace("M12 2V0.9 M12 9V19 C12 24 5 24 5 19", 2.1);
    }
    if (kind === "sun") {
      dot(12, 12, 6);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        trace(
          "M" +
            (12 + 8.5 * Math.cos(a)) +
            " " +
            (12 + 8.5 * Math.sin(a)) +
            "L" +
            (12 + 11 * Math.cos(a)) +
            " " +
            (12 + 11 * Math.sin(a)),
          1.9,
        );
      }
    }
    if (kind === "glasses") {
      path("M0 7H24L23 12C22 20 14 20 13 12Q12 9 11 12C10 20 2 20 1 12Z");
      trace("M4 11L6 9.5 M16 11L18 9.5", 1.25, W);
    }
    if (kind === "cloud" || kind === "rain" || kind === "mist") {
      if (kind === "cloud") ctx.translate(0, 4);
      dot(6, 10, 5);
      dot(11.5, 7, 6.5);
      dot(18, 10, 5);
      path("M6 7H18V15H6Z");
      if (kind !== "cloud")
        for (let i = 0; i < (kind === "rain" ? 3 : 2); i++) {
          const xx = (kind === "rain" ? 6 : 9) + i * 6,
            h = (d.t * 10 + i * 0.59) % 1;
          ctx.globalAlpha *= 0.55 + 0.45 * Math.sin(h * Math.PI);
          trace("M" + xx + " " + (17 + 3 * h) + "l-1.1 2.6", 1.8);
        }
    }
    if (kind === "camera") {
      path("M2 6H6L8 3H16L18 6H22Q24 6 24 8V19Q24 21 22 21H2Q0 21 0 19V8Q0 6 2 6Z");
      dot(12, 13, 5.9, W);
      dot(12, 13, 4.1, c);
      dot(20.5, 9, 1.1, W);
    }
    ctx.restore();
  }

  art.attention = (d) => {
    const { t, p, box, outline, fade, stem } = d;
    const set = [
      ["tree", "pine", "tree"],
      ["fish", "fin", "fish"],
      ["wing", "bird", "wing"],
    ];
    const order = [0, 1, 2, 1, 0, 2, 2, 0, 1],
      ns = [0, 0, 0];
    const g = p(0.12, 0.32),
      phase = c01((t - 0.39) / 0.61) * 3,
      seq = Math.min(2, Math.floor(phase)),
      which = [1, 0, 2][seq],
      z = phase - seq;
    const a = e(z, 0.01, 0.22) * (seq === 2 ? 1 : 1 - e(z, 0.86, 1)),
      s = e(z, 0.21, 0.51);
    for (let k = 0; k < 3; k++) {
      const x = 2 + 53 * k,
        active = k === which ? a : 0;
      fade(e(t, 0.31, 0.37), () =>
        outline(x, 6, 50, 24, gray(0.19 + 0.56 * active), gray(0.015 + 0.045 * active), 4),
      );
    }
    order.forEach((k, i) => {
      const j = ns[k]++,
        x = lerp(10 + 17.5 * i, 11 + 53 * k + 16 * j, g),
        y =
          18 + (k - 1) * 16 * (e(t, 0.06, 0.14) - e(t, 0.3, 0.38)) + 5 * (e(t, 0.06, 0.14) - e(t, 0.3, 0.38));
      glyph(d, set[k][j], x, y, 13.5, gray(0.93 - (k === which ? 0 : 0.69 * a)));
    });
    fade(a, () => {
      const x = 27 + 53 * which;
      glyph(d, ["pine", "fish", "bird"][which], 80, 60, 18);
      stem(80, 49, x, 37, e(z, 0.01, 0.22));
      box(x - 2, 35, 4, 4);
      for (let j = 0; j < 3; j++) stem(x, 36, x - 16 + j * 16, 26, s, K);
    });
  };

  art.augmentation = (d) => {
    const { t, ctx, box, line, txt } = d;
    const words = ["lovely", "warm", "moving", "delightful", "witty"];
    const j = Math.min(4, Math.floor(t * 5)),
      phase = t * 5 - j;
    ctx.save();
    ctx.translate(80, 21);
    box(-13, -3, 26, 14);
    box(-13, -1, 26, 2, W);
    ctx.rotate(-0.18 * (1 - e(phase, 0, 0.25)));
    box(-13, -8, 26, 5);
    for (let i = -10; i < 11; i += 6) line(i, -7, i + 2, -4, W, 2);
    ctx.restore();
    txt("A", 26, 50, K, 500, 13);
    txt("film.", 130, 50, K, 500, 13);
    box(42, 61, 68, 1, G);
    txt(words[j], 76, 50 - 3 * (1 - e(phase, 0, 0.25)), gray(0.28 + 0.72 * e(phase, 0, 0.26)), 650, 12);
  };

  art.pointwiseHsic = (d) => {
    const { p, outline, fade, line, circle } = d;
    for (let i = 0; i < 2; i++) {
      const x = 4 + 80 * i,
        c = gray(i ? 1 - 0.77 * p(0.28, 0.55) : 1);
      outline(x, 2, 72, 31, i ? P : gray(0.18 + 0.5 * p(0.26, 0.58)), W, 5);
      glyph(d, i ? "sun" : "rain", x + 16, 17, 21, c);
      glyph(d, i ? "glasses" : "umbrella", x + 56, 17, 21, c);
      line(x + 31, 17, x + 41, 17, c, 1, [2, 2]);
    }
    fade(p(0.03, 0.24), () => {
      glyph(d, "mist", 54, 56, 21);
      glyph(d, "umbrella", 106, 56, 17);
    });
    fade(p(0.26, 0.5) * (1 - p(0.64, 0.82)), () => {
      line(20, 33, 48, 44, M, 1, [2, 2]);
      line(61, 33, 103, 44, M, 1, [2, 2]);
    });
    for (let i = 0; i < 5; i++)
      circle(68 + 6 * i, 55, 1.4, gray(0.16 + 0.8 * e(p(0.55, 0.89), 0.15 * i, 0.15 * i + 0.25)));
  };

  art.storyCloze = (d) => {
    const { p, t, outline, fade } = d;
    for (let i = 0; i < 2; i++) {
      const x = 4 + 51 * i;
      fade(i ? p(0.11, 0.31) : 1, () => {
        outline(x, 15, 43, 41, M, W, 4);
        glyph(d, i ? "rain" : "cloud", x + 21, 36, 29);
      });
      const q = p(0.59, 0.84);
      fade(p(0.32, 0.53), () => {
        outline(117, 3 + 35 * i, 38, 30, i ? P : gray(0.3 + 0.7 * q), W, 4);
        glyph(d, i ? "glasses" : "umbrella", 136, 18 + 35 * i, 23, i ? gray(1 - 0.83 * q) : K);
      });
    }
  };
  function path(d, p, fill = K, stroke = null, w = 1.5) {
    const obj = new Path2D(p),
      c = d.ctx;
    if (fill) {
      c.fillStyle = fill;
      c.fill(obj);
    }
    if (stroke) {
      c.lineJoin = "round";
      c.lineCap = "round";
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(obj);
    }
  }
  function at(d, x, y, scale, fn) {
    const c = d.ctx;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    fn();
    c.restore();
  }
  function ball(d, x, y, a = 1) {
    at(d, x, y, a, () => {
      d.circle(0, 0, 10, K);
      path(d, "M-7 -6Q5 -4 4 8 M7 6Q-5 4 -4 -8", null, W, 1.5);
    });
  }
  function bowl(d, x, y) {
    at(d, x, y, 1, () => {
      path(d, "M-12 -1H12 Q10 8 4 8H-4 Q-10 8 -12 -1");
      d.box(-5, 8, 10, 2);
      path(d, "M-5 -4C-1 -7 -8 -8 -4 -11 M2 -4C6 -7 -1 -8 3 -11", null, G, 1.5);
      path(d, "M4 -1L11 -9", null, K, 2);
    });
  }

  art.metadataConditioning = (d) => {
    const { t, p, txt, tag, box, fade, outline } = d;
    const food = t < 0.235,
      train = t < 0.48,
      ambiguous = !train && t < 0.73;
    const sport = (t >= 0.235 && t < 0.48) || t >= 0.73;
    // Same completion task. The tag disappears, then the prompt itself supplies the clue.
    if (train) {
      tag(food ? "food" : "sports", 3, 28, 43, K, B);
      txt("serve the", 54, 35, K, 550, 12, "left");
    } else {
      if (!ambiguous) fade(p(0.73, 0.8), () => txt("On court,", 4, 35, K, 650, 11, "left"));
      txt("serve the", 59, 35, K, 550, 11, "left");
    }
    for (let i = 0; i < 2; i++) {
      const active = i ? sport : food;
      const y = i ? 54 : 17;
      const level = ambiguous ? 0.45 : active ? 1 : 0.13;
      fade(level, () => {
        if (active) outline(122, y - 16, 34, 32, M, W, 6);
        i ? ball(d, 139, y) : bowl(d, 139, y);
        if (active) d.line(112, 35, 121, y, K, 1.5);
      });
    }
  };

  (() => {
    // Bits represent three individual examples. Each example reaches half the nodes
    // in each hidden layer. No hidden unit has to forget an earlier example.
    const masks = [
      [1, 6, 5, 2],
      [3, 4, 1, 6],
    ];
    const miniGlyphs = {
      tree: new Path2D("M0 -7.5 L5 -1.3 H3 L7 4.4 H1.5 V7 H-1.5 V4.4 H-7 L-3 -1.3 H-5 Z"),
      ghost: new Path2D(
        "M-6.3 6.5 V0 Q-6.3 -7 0 -7 Q6.3 -7 6.3 0 V6.5 L3 4.5 L0 6.5 L-3 4.5 Z M-4 -2.3H-2V.8H-4Z M2 -2.3H4V.8H2Z",
      ),
      fish: new Path2D(
        "M-7.6 0 Q-5.3 -5.3 -1.4 -5.1 L1 -6.4 L.6 -4.7 Q2.8 -4 4.3 -1.4 L7.6 -4 V4 L4.3 1.4 Q2.6 4.6 -.3 4.9 L-1 6.3 L-2.4 4.6 Q-5.5 3.8 -7.6 0 Z M-5.6 -.9 A1.13 1.13 0 1 1 -3.34 -.9 A1.13 1.13 0 1 1 -5.6 -.9 Z M-2.5 -4.5 Q-.8 0 -2.5 4.1 L-1 4.4 Q.6 0 -1 -4.7 Z",
      ),
    };
    function miniMark(d, x, y, k, r, color) {
      const c = d.ctx;
      const name = d.symbols[k];
      c.save();
      c.translate(x, y);
      c.scale(r / 6.55, r / 6.55);
      c.fillStyle = color;
      c.fill(miniGlyphs[name], "evenodd");
      c.restore();
    }
    function learn(d) {
      const focus = 1;
      const symbols = { 1: "tree", 2: "fish", 4: "ghost" };
      d.symbols = symbols;
      const { circle, line, t, ctx, fade } = d;
      const order = [1, 2, 4].filter((k) => k !== focus).concat(focus);
      // The last input stays on screen as its mask is inverted.
      const time = t * 7.2,
        stage = Math.min(2, Math.floor(time / 1.55)),
        u = time - stage * 1.55;
      const key = order[stage],
        prev = order[stage - 1] || 0;
      const flip = e(time, 4.98, 5.47),
        reset = e(time, 6.81, 7.18);
      const X = [38, 73, 114, 150],
        Y = [
          [24, 48],
          [10, 27, 45, 62],
          [10, 27, 45, 62],
          [24, 48],
        ];
      function weight(i, j) {
        if (i === 0 || i === 3) return 1;
        const m = masks[i - 1][j],
          on = +!!(m & key);
        const a = lerp(+!!(m & prev), on, e(u, 0.06, 0.35));
        return (1 - reset) * lerp(a, 1 - on, flip);
      }
      const shade = (x) => gray(0.068 + 0.72 * x);
      const signal = e(u, 0.3, 1.03) * 3;
      for (let i = 0; i < 3; i++)
        Y[i].forEach((y, j) =>
          Y[i + 1].forEach((z, k) => {
            const a = Math.min(weight(i, j), weight(i + 1, k));
            if (a < 0.5) line(X[i], y, X[i + 1], z, shade(a), 1.05);
          }),
        );
      for (let i = 0; i < 3; i++)
        Y[i].forEach((y, j) =>
          Y[i + 1].forEach((z, k) => {
            const a = Math.min(weight(i, j), weight(i + 1, k));
            if (a >= 0.5) {
              line(X[i], y, X[i + 1], z, shade(a), 1.28);
              const q = signal - i;
              if (q > 0 && q < 1) circle(lerp(X[i], X[i + 1], q), lerp(y, z, q), 1.6, K);
            }
          }),
        );
      const inputScale = 1 + 0.1 * Math.sin(Math.PI * e(u, 0.04, 0.44));
      const showSet = e(time, 3.87, 4.2);
      const absent = e(time, 5.02, 5.48);
      fade((1 - reset) * e(u, 0, 0.13), () => {
        const r = 10 * inputScale - showSet * 1.6;
        if (showSet)
          for (let i = 0; i < 2; i++) {
            const y = i === 0 ? 13 : 59;
            fade(showSet, () => miniMark(d, 13, y, order[i], 8.4 * showSet, gray(0.76 + 0.24 * flip)));
          }
        fade(1 - absent, () => miniMark(d, 13, 36, key, r, K));
        if (absent)
          fade(absent, () => {
            ctx.save();
            ctx.translate(13, 36);
            ctx.scale(r / 6.55, r / 6.55);
            ctx.strokeStyle = "#898989";
            ctx.lineWidth = 1.05;
            ctx.lineJoin = "round";
            ctx.setLineDash([1.8, 1.3]);
            ctx.stroke(miniGlyphs[d.symbols[key]]);
            ctx.restore();
          });
      });
      for (const i of [0, 3])
        for (const y of Y[i]) {
          circle(X[i], y, 6, W);
          circle(X[i], y, 4.7, K);
        }
      for (let i = 1; i <= 2; i++)
        masks[i - 1].forEach((m, j) => {
          const x = X[i],
            y = Y[i][j],
            a = weight(i, j);
          const past = order.slice(0, stage).filter((k) => m & k);
          const q = m & key ? e(u, 0.45 + i * 0.125, 0.66 + i * 0.125) : 0;
          const empty = !past.length;
          const contrast = (0.17 + 0.83 * a) * (1 - reset);
          if (m & focus && flip > 0) {
            circle(x, y, 7.65, W);
            circle(x, y, 5.1, gray(0.21 * flip));
            circle(x, y, 3.9, W);
            if (flip === 1) return;
          }
          const pair = past.length > 1 ? 1 : past.length ? q : 0;
          if (!empty || q > 0) {
            // A second example replaces only the right half. The shape on the
            // left is the same one that was painted during the first update.
            const first = past[0] || key,
              second = past[1] || key;
            const r = 6.55 * (empty ? q : 1);
            if (!(m & focus) || flip === 0) circle(x, y, 7.65, W);
            const stop = x + 8 * (1 - pair);
            function segment(k, l, rgt) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(l, y - 8, rgt - l, 16);
              ctx.clip();
              fade(m & focus ? 1 - flip : 1, () => miniMark(d, x, y, k, r, gray(contrast)));
              ctx.restore();
            }
            segment(first, x - 8, stop - 0.5 * pair);
            if (pair) segment(second, stop + 0.5 * pair, x + 8);
            return;
          }
          circle(x, y, 6.5, W);
          circle(x, y, 5.1, gray((0.22 + 0.78 * a) * (1 - reset) + 0.18 * reset));
          circle(x, y, 3.75, gray(a * (1 - reset)));
        });
    }

    art.trainingInfluence = learn;
  })();

  art.learningRate = (d) => {
    const { p, line, txt, box } = d;
    const a = p(0.01, 0.16),
      b = p(0.16, 0.34),
      f = p(0.34, 0.57),
      q = p(0.59, 0.91);
    txt("Pre-train LR", 39, 61, G, 550, 10);
    txt("After SFT", 124, 61, G, 550, 10);
    line(5, 47, 75, 47, P);
    line(5, 47, 5, 5, P);
    line(9, 43, 9 + 10 * a, 43 - 32 * a, K, 2);
    if (b) line(19, 11, 19 + 25 * b, 11, K, 2);
    if (f) {
      line(44, 11, 44 + 27 * f, 11 + 28 * f, M, 2);
      line(44, 11, 44 + 27 * f, 11, K, 2);
    }
    if (q) {
      line(80, 25, 92, 25, G);
      line(88, 21, 92, 25, G);
      line(88, 29, 92, 25, G);
      box(100, 10, 54 * q, 7);
      box(100, 34, 34 * q, 7, M);
    }
  };
  function home(d, x, other) {
    at(d, x, 2, 0.96, () => {
      d.box(other ? 7 : -11, 3, 4, 10);
      path(d, "M-15 12L0 0L15 12L13 14L0 4L-13 14Z");
      path(d, "M-11 13L0 5L11 13V25H-11Z", "#555");
      d.box(other ? 3 : -8, 15, 5, 10, W);
      d.box(other ? -8 : 3, 15, 5, 5, W);
      if (other) d.circle(0, 10, 1.6, W);
    });
  }

  art.sfmCorrection = (d) => {
    const { ctx, p, line, fade } = d;
    const q = p(0.24, 0.67);
    for (let i = 0; i < 2; i++) {
      const x = i ? 101 + 25 * q : 34,
        u = i ? 42 + 84 * q : 34;
      path(d, "M" + x + " 53L" + (u - 20) + " 28H" + (u + 20) + "Z", "#5553");
      home(d, i ? 126 : 34, i);
      glyph(d, "camera", x, 59, 22);
    }
    fade(1 - p(0.5, 0.64), () => line(48, 60, 88, 60, G, 1, [2, 3]));
    fade(p(0.08, 0.2) * (1 - p(0.67, 0.77)), () =>
      at(d, 108 + 25 * q, 46, 1, () => path(d, "M0 0L2 15L5 11L9 17L12 15L8 10L14 10Z", K, W, 1)),
    );
  };

  art.entityRepresentation = (d) => {
    const { p, tag, txt, box, fade } = d;
    const a = p(0.39, 0.89),
      vs = [
        [4, 1, 3, 1],
        [1, 3, 2, 4],
      ];
    for (const i of [0, 1]) {
      const y = 5 + i * 20;
      const q = p(0.01 + i * 0.17, 0.15 + i * 0.17);
      fade(0.22 + 0.78 * q, () => {
        tag("Mio", 3, y, 27);
        txt(i ? "lives in Oslo." : "plays piano.", 34, y + 7, K, 500, 10, "left");
        vector(d, 120, y + 13, vs[i], q);
      });
    }
    box(4, 45, 149, 1, P);
    fade(a, () => tag("Mio", 3, 51, 27, W, K));
    for (let i = 0; i < 2; i++) {
      const q = p(0.41 + i * 0.15, 0.77 + i * 0.15);
      fade(q, () =>
        txt(i ? "Oslo" : "piano", lerp(i ? 87 : 63, i ? 95 : 52, q), lerp(49, 58, q), K, 600, 10),
      );
    }
    fade(p(0.85, 0.95), () => txt("·", 75, 58, G, 650, 13));
    for (let i = 0; i < 4; i++) {
      const j = vs[0][i] > vs[1][i] ? 0 : 1,
        h = 3 * vs[j][i],
        q = p(0.4 + 0.04 * i, 0.76 + 0.04 * i);
      fade(Math.min(1, 4 * q), () => box(120 + i * 7, lerp(18 + j * 20, 65, q) - h, 5, h));
    }
  };
  function wing(d, x, y) {
    at(d, x, y, 0.84, () => {
      path(d, "M-13 -2L-6 0L-11 -9Q-5 -10 2 -3Q7 -8 10 -3L14 -1L10 0Q8 8 -3 5L-12 7L-9 3Z");
      d.circle(7, -2, 1.25, W);
    });
  }

  art.unknownWords = (d) => {
    const { t, p, txt, tag, box, line, fade } = d;
    const vote = p(0.53, 0.68),
      answer = p(0.68, 0.88);
    for (let i = 0; i < 2; i++) {
      const y = 5 + i * 19,
        n = i ? "dax" : "wug";
      const q = p(0.03 + i * 0.2, 0.16 + i * 0.2);
      fade((0.2 + 0.8 * q) * (i ? 1 - 0.75 * vote : 1), () => {
        txt("A", 8, y + 7, K, 500, 11);
        tag(n, 16, y, 31, !i && vote > 0.56 ? W : K, !i && vote > 0.56 ? K : B);
        txt(i ? "swims." : "flies.", 51, y + 7, K, 500, 11, "left");
        fade(q, () => {
          d.line(94, y + 7, 111, y + 7, M, 1, [2, 2]);
          if (i) glyph(d, "fish", 131, y + 7, 19);
          else wing(d, 131, y + 7);
        });
      });
    }
    box(4, 44, 149, 1, P);
    fade(p(0.4, 0.54), () => {
      txt("In the sky, a", 4, 58, K, 500, 11, "left");
      line(77, 66, 110, 66, M);
    });
    fade(vote, () => wing(d, 131, 58));
    fade(answer, () => tag("wug", 78, 51, 32, W, K));
  };

  art.vocabEncounter = (d) => {
    const { t, p, txt, box, outline, line, circle, fade } = d;
    const q = p(0.27, 0.49),
      u = p(0.48, 0.58);
    outline(3, 3, 154, 66, M, W, 5);
    box(4, 8, 152, 11, B);
    box(8, 4, 144, 5, B);
    for (let i = 0; i < 3; i++) circle(11 + 7 * i, 11, 1.9, G);
    outline(32, 7, 97, 9, W, W, 4);
    line(40, 11, 55, 11, P);
    txt("brochure", 91, 11, G, 600, 8);
    line(4, 19, 155, 19, P);
    circle(143, 11, 5.7, G);
    circle(143, 11, 3.2, W);
    circle(143, 11, 2.2, G);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3;
      line(
        143 + 3 * Math.sin(a),
        11 - 3 * Math.cos(a),
        143 + 5.8 * Math.cos(a) + 3 * Math.sin(a),
        11 + 5.8 * Math.sin(a) - 3 * Math.cos(a),
        W,
        1,
      );
    }
    txt("駅に着いた。", 11, 30, K, 500, 10, "left");
    txt("手に取った。", 11, 58, K, 500, 10, "left");
    fade(t < 0.49 ? 1 : 0, () => {
      box(10, 37, 91, 13, gray(q * 0.17));
      txt("日本を紹介する冊子を", 11, 44, K, 500, 10, "left");
    });
    fade(t >= 0.49 ? 1 : 0, () => {
      box(19, 37, 48, 13, gray(0.17 - u * 0.08));
      txt("a", 11, 44, K, 500, 10, "left");
      txt("brochure", 21, 44, K, 700, 10, "left");
      txt("about Japan を", 69, 44, K, 500, 10, "left");
    });
  };
  function teddy(d, x, y, size = 1) {
    at(d, x, y, size, () => {
      const { circle, box } = d;
      circle(-7, -7, 4.3);
      circle(7, -7, 4.3);
      circle(-7, -7, 2.1, M);
      circle(7, -7, 2.1, M);
      circle(-6, 5, 3);
      circle(6, 5, 3);
      circle(0, 5, 6.5);
      circle(0, 6, 3.6, "#ddd");
      circle(-4, 10, 3.3);
      circle(4, 10, 3.3);
      circle(0, -3, 8);
      circle(-3, -4, 1.1, W);
      circle(3, -4, 1.1, W);
      circle(0, -0.5, 3.25, W);
      circle(0, -1.5, 1.35);
    });
  }
  function present(d, x, y) {
    at(d, x, y, 1, () => {
      const { box } = d;
      box(-10, -4, 20, 15);
      box(-11, -7, 22, 5);
      box(-10, -2, 20, 1, W);
      box(-1, -7, 2, 18, W);
      path(d, "M0 -7 C-1 -13 -11 -14 -6 -9 Q-4 -7 0 -7C1 -13 11 -14 6 -9Q4 -7 0 -7", null, K, 1.8);
    });
  }

  art.robot = (d) => {
    const { t, p, ctx, box, txt, outline, line, fade, circle } = d;
    const ask = t >= 0.22 && t < 0.43,
      selected = t >= 0.43;
    const reach = p(0.62, 0.77),
      grab = p(0.775, 0.97),
      base = 77 + 12 * reach;
    fade(0.53, () => {
      present(d, 16, 29);
      present(d, 16, 57);
    });
    fade(selected ? 0.37 : 1, () => teddy(d, 141, 57, 0.94));
    const x = 141 - 24 * grab,
      y = 29 - 7 * Math.sin(grab * Math.PI) + 6 * grab;
    box(base - 18, 64, 36, 5);
    box(base - 13, 60, 26, 4, G);
    outline(base - 11, 40, 22, 21, K, K, 4);
    box(base - 4, 46, 8, 2, W);
    const hand = base + 11 + (141 - base - 21) * reach - 24 * grab,
      hy = 50 + (29 - 50) * reach - 7 * Math.sin(grab * Math.PI) + 6 * grab;
    line(base + 9, 48, base + 16, hy + 7, K, 4);
    line(base + 16, hy + 7, hand, hy, K, 4);
    circle(base + 16, hy + 7, 3.5, K);
    circle(base + 16, hy + 7, 1.4, W);
    box(hand - 1, hy - 4, 2, 8);
    outline(base - 15, 22, 30, 19, K, K, 5);
    for (const off of [-5, 5]) box(base + off - 1, 29 - (ask ? 2 : 0), 3, ask ? 6 : 4, W);
    teddy(d, x, y, 0.94);
    if (t < 0.62) {
      const text = ask ? "Which one?" : selected ? "The top one." : "A bear, please.";
      const w = ask ? 68 : selected ? 76 : 88,
        cx = ask ? 77 : 108;
      outline(cx - w / 2, 1, w, 16, M, W, 5);
      txt(text, cx, 9, K, 550, 10);
      if (ask) path(d, "M74 16L77 21L80 16", G);
      else path(d, "M" + (cx + w / 2 - 1) + " 6l5 3l-5 3", G);
    }
  };
  function cat(d, x, y, z, phase, lift = 0) {
    at(d, x, y, z, () => {
      const { ctx, circle, box, line } = d;
      const h = 2.7 * Math.sin(phase),
        s = Math.sin(phase * 2),
        air = lift;
      ctx.lineCap = "round";
      path(d, "M-9 -9C-26 -9 -14 " + (-20 + h) + " -21 " + (-20 + h), null, K, 3.4);
      for (let side of [-1, 1]) {
        line(side * 7, -7, side * 7 + side * h * 0.85 + side * air * 5, -1 - air * 2, G, 3);
      }
      ctx.fillStyle = K;
      ctx.beginPath();
      ctx.ellipse(-1, -9, 12, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let side of [-1, 1]) {
        const end = side * (8 + air * 7) - side * h;
        line(side * 8, -8, end, -1 - air * 3, K, 3.6);
        line(end, -1 - air * 3, end + 1, -1 - air * 3, K, 3.6);
      }
      ctx.translate(11, -15 + R(0.75 * s));
      path(d, "M-7 -1L-7 -9L-2 -5L3 -5L7 -9L7 -1Q9 6 0 6Q-8 6 -7 -1");
      circle(-1, -0.5, 1.15, W);
      circle(4, -0.5, 1.15, W);
    });
  }

  art.temporalGan = (d) => {
    const { p, t, outline, box, line, fade } = d;
    if (t < 0.53) {
      const thin = p(0.09, 0.22),
        grow = p(0.26, 0.45);
      for (let k = 0; k < 4; k++) {
        const x = lerp(23 + 38 * k, 43 + 37 * k, grow),
          y = 46 - (k === 2 || k === 1 ? 6 : 0);
        const w = 35 + 33 * grow,
          h = 32 + 17 * grow;
        fade(k % 2 ? 1 - thin : 1, () => {
          outline(x - w / 2, 36 - h / 2, w, h, M, W, 3);
          cat(d, x + 1, y + 7 * grow, 0.64 + 0.59 * grow, k * 1.6, k === 2 || k === 1 ? 1 : 0);
        });
      }
    } else {
      const q = p(0.54, 0.96),
        f = c01((q - 0.17) / 0.68),
        lift = Math.sin(Math.PI * f);
      outline(5, 2, 150, 68, M, W, 5);
      line(12, 53, 147, 53, P);
      box(78, 44, 11, 9, G);
      box(76, 42, 15, 3, K);
      cat(d, 35 + 94 * q, 52 - 19 * lift, 1.08, q * 7 * Math.PI, lift);
      path(d, "M14 58V66L20 62Z");
      box(26, 61, 118, 2, P);
      box(26, 61, 118 * q, 2, K);
    }
  };
  art.headDimension = (d) => {
    const { ctx, t, box, fade, p } = d,
      phase = t * 2 * Math.PI;
    const scan = p(0.41, 0.73),
      found = p(0.71, 0.78) * (1 - p(0.91, 0.99));
    const turn = t > 0.39 && t < 0.94;
    const small = ["..###....", ".#####...", "##..####.", "##..#####", ".########", "..######."];
    const big = [
      "..######.....",
      ".########....",
      "###########..",
      "######..####.",
      "######..#####",
      "#############",
      ".###########.",
      "..#########..",
    ];
    const pixel = (x, y, w, h, c) => box(x * 2, y * 2, w * 2, h * 2, c);
    function neck(path, w, c) {
      for (let j = 1; j < path.length; j++) {
        const [x, y] = path[j - 1],
          [u, v] = path[j],
          n = Math.max(Math.abs(u - x), Math.abs(v - y), 1);
        for (let k = 0; k <= n; k++) pixel(R(lerp(x, u, k / n)), R(lerp(y, v, k / n)), w, w, c);
      }
    }
    function head(x, y, large, left, blink, tongue) {
      const c = large ? K : G,
        arr = large ? big : small,
        w = arr[0].length;
      arr.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          if (
            ch === "#" ||
            (blink && j === (large ? 3 : 2) && i >= (large ? 6 : 2) && i < (large ? 8 : 4))
          )
            pixel(x + (left ? w - 1 - i : i), y + j, 1, 1, c);
        }),
      );
      if (tongue) {
        const a = left ? x - 3 : x + w,
          b = y + (large ? 5 : 4);
        pixel(a, b, 3, 1, c);
        pixel(left ? a - 1 : a + 3, b - 1, 1, 1, c);
        pixel(left ? a - 1 : a + 3, b + 1, 1, 1, c);
      }
    }
    neck(
      [
        [1, 30],
        [3, 29],
        [6, 29],
        [10, 30],
      ],
      1,
      G,
    );
    neck(
      [
        [8, 29],
        [12, 30],
        [17, 30],
        [23, 28],
        [25, 27],
      ],
      3,
      G,
    );
    for (let i = 0; i < 4; i++) {
      const x = i * 10,
        y = 13 + R(Math.sin(phase + i * 0.85) * 1.6);
      neck(
        [
          [x + 3, y + 5],
          [x + 3, 22],
          [x + 5, 24],
          [17 + i * 3, 27],
          [24, 28],
        ],
        2,
        G,
      );
      head(x, y, false, false, Math.abs(t - 0.46 - 0.018 * i) < 0.014, i === 3 && t > 0.2 && t < 0.31);
    }
    neck(
      [
        [64, 28],
        [61, 31],
        [55, 32],
        [50, 31],
        [46, 29],
      ],
      4,
      K,
    );
    neck(
      [
        [47, 30],
        [46, 28],
        [47, 26],
        [50, 25],
        [52, 26],
      ],
      2,
      K,
    );
    for (let i = 0; i < 2; i++) {
      const x = i ? 63 : 46 - R(3 * found);
      const y = 9 + R(1.5 * Math.sin(phase + i * 1.42)) - (i === 0 ? R(2 * found) : 0);
      neck(
        i
          ? [
              [x + 4, y + 6],
              [70, 20],
              [70, 23],
              [68, 26],
              [64, 28],
            ]
          : [
              [x + 4, y + 6],
              [50, 18],
              [53, 21],
              [60, 24],
              [64, 28],
            ],
        4,
        K,
      );
      head(
        x,
        y,
        true,
        !i && turn,
        Math.abs(t - (i ? 0.78 : 0.38)) < 0.015 || (!i && Math.abs(t - 0.94) < 0.016),
        i === 1 ? t > 0.46 && t < 0.56 : t > 0.78 && t < 0.87,
      );
    }

    // A matching token near the beginning of a long sequence.
    const tip = 146 - 133 * scan;
    const diamond = (x, r, c) => {
      ctx.beginPath();
      ctx.moveTo(x, 6 - r);
      ctx.lineTo(x + r, 6);
      ctx.lineTo(x, 6 + r);
      ctx.lineTo(x - r, 6);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    };
    for (let j = 0, x = 21; x < 138; j++) {
      const width = [5, 3, 6, 4, 3, 4][j % 6];
      const wave = Math.max(0, 1 - Math.abs(x - tip) / 14) * p(0.38, 0.43) * (1 - p(0.72, 0.76));
      box(x, 4 - wave, width, 4 + 2 * wave, gray(0.22 + 0.76 * wave));
      x += width + 2;
    }
    box(1, 5, 4, 2, P);
    box(154, 5, 5, 2, P);
    diamond(13, 4.25 + 1.6 * found, gray(0.52 + 0.48 * found));
    fade(p(0.15, 0.26) * (1 - p(0.92, 0.99)), () => diamond(146, 4.25, K));
  };

  (() => {
    // Tiny synthetic chair: both renderings share one orthographic camera.
    // Each surface sample has a (fixed) position-dependent feature, not RGB albedo.
    const blocks = [
      [-18, 18, 19, 23, -16, 16, 1],
      [-18, 18, 29, 47, -17, -13, 0],
    ];
    for (const x of [-15, 15])
      for (const z of [-14, 13]) blocks.push([x - 2, x + 2, 0, z < 0 ? 33 : 19, z - 2, z + 2, 2]);
    const mix = (a, b, t) => a + (b - a) * t,
      clamp = (x) => Math.min(1, Math.max(0, x));
    function descriptor(x, y, z, kind) {
      // Proxy for projections of a smooth feature field. Similar legs share descriptors.
      const blend = clamp((y - 21) / 10),
        u = x / 18,
        v = z / 16;
      const back = [0.43 + 0.36 * u, 0.26 + (0.23 * (y - 29)) / 18, 0.8 - 0.14 * u];
      const seat = [0.06 + 0.17 * (1 - v), 0.66 + 0.09 * u, 0.57 + 0.25 * v];
      const leg = [0.88, 0.42 + 0.26 * (1 - y / 23), 0.19 + 0.11 * (1 + v)];
      const w = kind === 2 ? clamp((22 - y) / 8) : 0;
      return seat.map((a, i) => clamp(mix(mix(a, back[i], blend), leg[i], w)));
    }
    const pixels = [];
    for (const [xmin, xmax, ymin, ymax, zmin, zmax, k] of blocks) {
      for (let x = xmin; x <= xmax; x++)
        for (let y = ymin; y <= ymax; y++)
          for (let z = zmin; z <= zmax; z++) {
            if (x !== xmin && x !== xmax && y !== ymin && y !== ymax && z !== zmin && z !== zmax) continue;
            const face = y === ymax ? 0 : z === zmax ? 1 : x === xmax ? 2 : x === xmin ? 3 : 4;
            const edge =
              Number(x === xmin || x === xmax) +
                Number(y === ymin || y === ymax) +
                Number(z === zmin || z === zmax) >=
              2;
            const f = descriptor(x, y, z, k);
            pixels.push({ x, y, z, face, edge, k, f });
          }
    }
    function render(ctx, angle, part) {
      const c = Math.cos(angle),
        s = Math.sin(angle),
        pitch = 0.39,
        cy = Math.sqrt(1 - pitch * pitch);
      const buf = new Float32Array(80 * 72).fill(-Infinity),
        vis = new Int32Array(80 * 72).fill(-1);
      for (let i = 0; i < pixels.length; i++) {
        const { x, y, z } = pixels[i];
        const d = x * s + z * c;
        const u = Math.round(40 + (x * c - z * s) * 1.04),
          v = Math.round(56.5 + (d * pitch - y * cy) * 1.04);
        const depth = d * cy + y * pitch;
        for (const off of [0, 1, 80, 81]) {
          const pos = u + 80 * v + off;
          if (buf[pos] < depth) {
            buf[pos] = depth;
            vis[pos] = i;
          }
        }
      }
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 160, 72);
      for (let y = 0; y < 72; y += 2)
        for (let x = 0; x < 80; x += 2) {
          const i = vis[80 * y + x];
          if (i < 0) continue;
          const p = pixels[i],
            { k, face, edge, f } = p;
          const shade = edge ? 41 : [k === 1 ? 171 : 151, k === 0 ? 99 : 64, 54, 60, 49][face];
          ctx.fillStyle = "rgb(" + [shade, shade, shade] + ")";
          ctx.fillRect(x, y, 2, 2);
        }
      const target = [
        [0, 38, -13, 0],
        [0, 23, 5, 1],
        [15, 10, 15, 2],
      ][part];
      const query = descriptor(...target);
      {
        const [x, y, z] = target;
        const u = Math.round(40 + (x * c - z * s) * 1.04);
        const v = Math.round(56.5 + ((x * s + z * c) * pitch - y * cy) * 1.04);
        ctx.fillStyle = "#181818";
        ctx.fillRect(u - 3, v - 3, 7, 7);
        ctx.fillStyle = "#fff";
        ctx.fillRect(u - 2, v - 2, 5, 5);
        ctx.fillStyle = "#181818";
        ctx.fillRect(u - 1, v - 1, 3, 3);
      }
      // The second image samples the feature field at the same visible positions.
      for (let y = 0; y < 72; y += 3)
        for (let x = 1; x < 80; x += 3) {
          const i = vis[80 * y + x];
          if (i < 0) continue;
          const { f } = pixels[i];
          {
            const d2 = f.reduce((sum, a, i) => sum + (a - query[i]) ** 2, 0);
            const v = Math.round(207 - 191 * Math.exp(-d2 / 0.18));
            ctx.fillStyle = "rgb(" + [v, v, v] + ")";
            ctx.fillRect(x + 79, y, 2, 2);
          }
        }
    }

    art.nerf = ({ ctx, t }) =>
      render(ctx, 0.85 * Math.sin(2 * Math.PI * t - 0.78), Math.min(2, Math.floor(t * 3)));
  })();
  const durations = {
    finalLayerJumps: 13200,
    attention: 6200,
    headDimension: 4800,
    temporalGan: 5400,
    robot: 5550,
    metadataConditioning: 6300,
    nerf: 7200,
    trainingInfluence: 7200,
    dqnTamer: 6600,
    augmentation: 5900,
    unknownWords: 5700,
    stanceDetection: 5900,
    entityRepresentation: 5200,
    selfExamination: 7300,
  };

  const scenes = new Map();
  for (const view of root.querySelectorAll(".paper-demo")) {
    const name = view.dataset.scene;
    const canvas = view.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    // Render text and curves at twice the CSS size. Pixel scenes keep a native grid.
    ctx.scale(canvas.width / 160, canvas.height / 72);
    scenes.set(view, {
      view,
      ctx,
      name,
      length: durations[name] ?? 4600,
      rest:
        name === "nerf" || name === "trainingInfluence" ? 0 : name === "finalLayerJumps" ? 1900 : finalRest,
      started: 0,
      last: -1,
      cycle: -1,
      visible: false,
    });
  }
  function paint(scene, fraction) {
    const { ctx, name } = scene;
    ctx.clearRect(0, 0, 160, 72);
    ctx.save();
    if (name === "finalLayerJumps") finalLayerJumps(scene, fraction);
    else art[name](pen(ctx, fraction));
    ctx.restore();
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
      if (cycle !== scene.cycle) {
        scene.cycle = cycle;
        scene.last = -1;
      }
      const time = elapsed % period;
      const tick = Math.min(
        scene.length,
        Math.max(0, Math.floor((time - initialRest) / framePeriod) * framePeriod),
      );
      const paintTick = time >= initialRest + scene.length ? scene.length : tick;
      if (paintTick !== scene.last) {
        scene.last = paintTick;
        paint(scene, paintTick / scene.length);
      }
      const remaining =
        time < initialRest
          ? initialRest - time + Math.max(0, scene.started - now)
          : time >= initialRest + scene.length
            ? period - time
            : framePeriod;
      next = Math.min(next, Math.max(12, remaining));
    }
    if (Number.isFinite(next)) timer = setTimeout(update, next);
  }
  function refresh() {
    for (const scene of scenes.values()) {
      const style = getComputedStyle(scene.view);
      scene.ink = style.color;
      // Use a meaningful still before a looping scene resets.
      paint(scene, reduced.matches ? 0.8 : Math.max(0, scene.last) / scene.length);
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
  const observer = new IntersectionObserver(
    (entries) => {
      const now = performance.now();
      let arriving = 0;
      for (const entry of entries) {
        const scene = scenes.get(entry.target);
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.55;
        if (visible && !scene.visible) schedule(scene, now, arriving++);
        scene.visible = visible;
      }
      update();
    },
    { threshold: 0.55 },
  );
  for (const scene of scenes.values()) observer.observe(scene.view);
  document.addEventListener("visibilitychange", reset);
  reduced.addEventListener("change", () => {
    refresh();
    reset();
  });
  theme.addEventListener("change", refresh);
  refresh();
})();
