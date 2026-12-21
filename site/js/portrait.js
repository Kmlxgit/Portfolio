/* Hero portrait drawn only in characters: each cell takes the brightness of the photo under it, and
   green "code rain" runs down through the body. The face uses a finer grid with its own contrast so it
   stays recognisable. The <img> stays in the page for screen readers, no-JS and print; this canvas
   covers it on screen. */
(function () {
  var fig = document.querySelector('.portrait');
  var img = fig && fig.querySelector('img');
  if (!img || !document.createElement('canvas').getContext) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var canvas = document.createElement('canvas');
  canvas.className = 'portrait-ascii';
  canvas.setAttribute('aria-hidden', 'true');
  fig.insertBefore(canvas, img.nextSibling);
  var ctx = canvas.getContext('2d');

  var RAMP = ' .\'`:,;-~+=*ox#%&@';            // light to dense
  var RAIN = '01<>[]{}/=+*#%$&@';
  var TEXT = [244, 244, 246], GREEN = [142, 245, 138];
  // where the face is in kamal.webp (fractions of width and height)
  var FACE = { x: 0.525, y: 0.225, rx: 0.21, ry: 0.235 };

  var W = 0, H = 0, dpr = 1, sil = null, visible = true, raf = 0, last = 0, active = false;
  var body = null, face = null; // character grids

  // Sample a region of the photo into a grid of cells: brightness, opacity, and whether a cell is in the face.
  function grid(cell, x0, y0, w, h, normalise) {
    var cols = Math.max(1, Math.floor(w / (cell * 0.6))), rows = Math.max(1, Math.floor(h / cell));
    var off = document.createElement('canvas');
    off.width = cols; off.height = rows;
    var o = off.getContext('2d');
    o.imageSmoothingQuality = 'high';
    var sx = img.naturalWidth / W, sy = img.naturalHeight / H;
    o.drawImage(img, x0 * sx, y0 * sy, w * sx, h * sy, 0, 0, cols, rows);
    var d = o.getImageData(0, 0, cols, rows).data; // throws when the page is opened from disk
    var n = cols * rows, lum = new Float32Array(n), alpha = new Float32Array(n), inFace = new Uint8Array(n), glyph = new Uint8Array(n);
    var vals = [];
    for (var i = 0; i < n; i++) {
      lum[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
      alpha[i] = d[i * 4 + 3] / 255;
      var px = x0 + ((i % cols) + 0.5) * w / cols, py = y0 + (Math.floor(i / cols) + 0.5) * h / rows;
      var fx = (px / W - FACE.x) / FACE.rx, fy = (py / H - FACE.y) / FACE.ry;
      inFace[i] = fx * fx + fy * fy < 1 ? 1 : 0;
      var fade = py / H > 0.82 ? Math.max(0, 1 - (py / H - 0.82) / 0.18) : 1; // fade out at the bottom
      alpha[i] *= fade;
      glyph[i] = Math.floor(Math.random() * 256);
      if (alpha[i] > 0.5 && (!normalise || inFace[i])) vals.push(lum[i]);
    }
    // stretch the contrast between the 3rd and 97th percentile of this region
    vals.sort(function (a, b) { return a - b; });
    var lo = vals.length ? vals[Math.floor(vals.length * 0.03)] : 0, hi = vals.length ? vals[Math.floor(vals.length * 0.97)] : 1;
    for (i = 0; i < n; i++) lum[i] = Math.min(1, Math.max(0, (lum[i] - lo) / Math.max(0.05, hi - lo)));
    if (normalise) sharpen(lum, cols, rows, 1.1); // bring out eyes, glasses and mouth
    var heads = [], speeds = [];
    for (var c = 0; c < cols; c++) { heads.push(Math.random() * rows * 2 - rows); speeds.push(6 + Math.random() * 14); }
    return { x0: x0, y0: y0, cw: w / cols, ch: h / rows, cell: cell, cols: cols, rows: rows,
             lum: lum, alpha: alpha, inFace: inFace, glyph: glyph, heads: heads, speeds: speeds };
  }

  // unsharp mask: add back the difference from a 3x3 blur
  function sharpen(v, cols, rows, amount) {
    var src = Float32Array.from(v);
    for (var y = 1; y < rows - 1; y++) for (var x = 1; x < cols - 1; x++) {
      var i = y * cols + x, sum = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) sum += src[i + dy * cols + dx];
      v[i] = Math.min(1, Math.max(0, src[i] + amount * (src[i] - sum / 9)));
    }
  }

  function sample() {
    var r = fig.getBoundingClientRect();
    W = r.width; H = r.height;
    if (W < 10 || H < 10) return false;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cell = Math.max(6, H / 92);
    try {
      body = grid(cell, 0, 0, W, H, false);
      var fw = W * FACE.rx * 2, fh = H * FACE.ry * 2;
      face = grid(Math.max(4, cell * 0.55), W * (FACE.x - FACE.rx), H * (FACE.y - FACE.ry), fw, fh, true);
    } catch (e) { return false; }
    // dark silhouette behind the characters, so the big name passes behind the figure
    sil = document.createElement('canvas');
    sil.width = canvas.width; sil.height = canvas.height;
    var sc = sil.getContext('2d');
    sc.drawImage(img, 0, 0, sil.width, sil.height);
    sc.globalCompositeOperation = 'source-in';
    var g = sc.createLinearGradient(0, 0, 0, sil.height);
    g.addColorStop(0, 'rgba(5,5,5,0.95)'); g.addColorStop(0.8, 'rgba(5,5,5,0.95)'); g.addColorStop(1, 'rgba(5,5,5,0)');
    sc.fillStyle = g; sc.fillRect(0, 0, sil.width, sil.height);
    return true;
  }

  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }

  // isFace: draw only the face cells of this grid; otherwise draw everything but the face, with rain.
  function paint(G, isFace, dt) {
    ctx.font = '400 ' + G.cell.toFixed(1) + 'px "JetBrains Mono", ui-monospace, monospace';
    for (var c = 0; c < G.cols; c++) {
      if (!isFace && !reduce) {
        G.heads[c] += G.speeds[c] * dt;
        if (G.heads[c] > G.rows + 14) { G.heads[c] = -Math.random() * G.rows * 0.8; G.speeds[c] = 6 + Math.random() * 14; }
      }
      for (var r = 0; r < G.rows; r++) {
        var i = r * G.cols + c, a = G.alpha[i];
        if (a < 0.12 || (G.inFace[i] ? !isFace : isFace)) continue;
        var l = G.lum[i], x = G.x0 + c * G.cw, y = G.y0 + r * G.ch;
        var trail = isFace || reduce ? -1 : G.heads[c] - r;
        if (trail >= 0 && trail < 12) {
          if (Math.random() < 0.3) G.glyph[i] = Math.floor(Math.random() * 256);
          var k = 1 - trail / 12;
          ctx.fillStyle = trail < 1 ? rgba(TEXT, a) : rgba(GREEN, a * (0.25 + 0.75 * k) * (0.5 + l * 0.6));
          ctx.fillText(RAIN[G.glyph[i] % RAIN.length], x, y);
          continue;
        }
        if (!reduce && !isFace && Math.random() < 0.004) G.glyph[i] = Math.floor(Math.random() * 256);
        var j = Math.round(l * (RAMP.length - 1));
        if (!isFace) j = Math.min(RAMP.length - 1, Math.max(1, j + (G.glyph[i] % 3) - 1));
        if (j < 1) continue; // the darkest parts of the face stay empty, which is what makes it read
        ctx.fillStyle = rgba(TEXT, a * (isFace ? 0.1 + 0.9 * Math.pow(l, 1.1) : 0.28 + 0.72 * l));
        ctx.fillText(RAMP[j], x, y);
      }
    }
  }

  function draw(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(sil, 0, 0, W, H);
    ctx.textBaseline = 'top';
    paint(body, false, dt);
    paint(face, true, dt);
    canvas.dataset.frames = String((Number(canvas.dataset.frames) || 0) + 1);
  }

  var FRAME_MS = 1000 / 24;
  function loop(now) {
    raf = 0;
    if (now - last >= FRAME_MS) draw(now);
    if (visible) raf = requestAnimationFrame(loop);
  }
  function kick() { if (active && !reduce && !raf && visible) raf = requestAnimationFrame(loop); }

  function start() {
    if (!sample()) return; // e.g. opened from disk, where the browser won't let a canvas read the photo
    active = true;
    fig.classList.add('ascii-on');
    last = performance.now();
    draw(last);
    kick();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(fig);
  }
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (active && sample()) draw(performance.now()); }, 150);
  });

  var ready = function () { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start); };
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready);
})();
