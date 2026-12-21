/* Hero portrait drawn as ASCII: each character cell takes the brightness of the photo under it,
   green "code rain" runs down through the silhouette, and the cursor opens a lens onto the real photo.
   The <img> stays in the page (for screen readers, no-JS and print); this canvas sits on top of it. */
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
  var TEXT = [244, 244, 246], GREEN = [142, 245, 138], YELLOW = [227, 233, 53];

  var W = 0, H = 0, dpr = 1, cell = 8, cols = 0, rows = 0;
  var lum = null, alpha = null, glyph = null, heads = [], speeds = [], sil = null, under = null, inFace = null;
  // where the face is in kamal.webp (fractions of width and height): kept clear and backed by the photo
  var FACE = { x: 0.525, y: 0.215, rx: 0.15, ry: 0.165 };
  var pointer = null, visible = true, raf = 0, last = 0, active = false;

  function sample() {
    var r = fig.getBoundingClientRect();
    W = r.width; H = r.height;
    if (W < 10 || H < 10) return false;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = Math.max(6, Math.round(H / 80));
    cols = Math.floor(W / (cell * 0.62));
    rows = Math.floor(H / cell);
    var off = document.createElement('canvas');
    off.width = cols; off.height = rows;
    var o = off.getContext('2d');
    o.drawImage(img, 0, 0, cols, rows);
    var d;
    try { d = o.getImageData(0, 0, cols, rows).data; } catch (e) { return false; } // tainted (file://): keep the photo
    lum = new Float32Array(cols * rows); alpha = new Float32Array(cols * rows); glyph = new Uint8Array(cols * rows); inFace = new Uint8Array(cols * rows);
    for (var i = 0; i < cols * rows; i++) {
      var a = d[i * 4 + 3] / 255;
      var l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
      l = Math.pow(Math.min(1, Math.max(0, (l - 0.14) / 0.72)), 0.8); // stretch contrast so the face reads
      // fade out towards the bottom, like the photo's mask
      var y = Math.floor(i / cols) / rows;
      a *= y > 0.82 ? Math.max(0, 1 - (y - 0.82) / 0.18) : 1;
      lum[i] = l; alpha[i] = a;
      var fx = ((i % cols) / cols - FACE.x) / FACE.rx, fy = (Math.floor(i / cols) / rows - FACE.y) / FACE.ry;
      inFace[i] = Math.max(0, 1 - Math.sqrt(fx * fx + fy * fy)) > 0 ? 1 : 0;
      glyph[i] = Math.floor(Math.random() * 256);
    }
    // dark silhouette behind the characters, so the big name passes behind the figure
    sil = document.createElement('canvas');
    sil.width = canvas.width; sil.height = canvas.height;
    var sc = sil.getContext('2d');
    sc.drawImage(img, 0, 0, sil.width, sil.height);
    sc.globalCompositeOperation = 'source-in';
    var g = sc.createLinearGradient(0, 0, 0, sil.height);
    g.addColorStop(0, 'rgba(5,5,5,0.94)'); g.addColorStop(0.8, 'rgba(5,5,5,0.94)'); g.addColorStop(1, 'rgba(5,5,5,0)');
    sc.fillStyle = g; sc.fillRect(0, 0, sil.width, sil.height);
    // the photo itself, faint over the body and clearer over the face, under the characters
    under = document.createElement('canvas');
    under.width = canvas.width; under.height = canvas.height;
    var uc = under.getContext('2d');
    var face = document.createElement('canvas');
    face.width = under.width; face.height = under.height;
    var fc = face.getContext('2d');
    fc.drawImage(img, 0, 0, face.width, face.height);
    fc.globalCompositeOperation = 'destination-in';
    var cx = FACE.x * face.width, cy = FACE.y * face.height, rr = FACE.ry * face.height * 1.35;
    var rg = fc.createRadialGradient(cx, cy, rr * 0.35, cx, cy, rr);
    rg.addColorStop(0, 'rgba(5,5,5,0.78)'); rg.addColorStop(1, 'rgba(5,5,5,0)');
    fc.fillStyle = rg; fc.fillRect(0, 0, face.width, face.height);
    uc.globalAlpha = 0.14; uc.drawImage(img, 0, 0, under.width, under.height);
    uc.globalAlpha = 1; uc.drawImage(face, 0, 0);
    heads = []; speeds = [];
    for (var c = 0; c < cols; c++) { heads.push(Math.random() * rows * 2 - rows); speeds.push(6 + Math.random() * 14); }
    return true;
  }

  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }

  function draw(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    if (sil) ctx.drawImage(sil, 0, 0, W, H);
    if (under) ctx.drawImage(under, 0, 0, W, H);
    ctx.font = '400 ' + cell + 'px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';
    var cw = W / cols;
    for (var c = 0; c < cols; c++) {
      if (!reduce) { heads[c] += speeds[c] * dt; if (heads[c] > rows + 14) { heads[c] = -Math.random() * rows * 0.8; speeds[c] = 6 + Math.random() * 14; } }
      for (var r = 0; r < rows; r++) {
        var i = r * cols + c, a = alpha[i];
        if (a < 0.12) continue;
        var l = lum[i];
        var x = c * cw, y = r * cell;
        var trail = reduce || inFace[i] ? -1 : heads[c] - r; // no rain across the face
        if (trail >= 0 && trail < 12) {
          // rain: a bright head and a fading green tail, with glyphs that keep changing
          if (Math.random() < 0.3) glyph[i] = Math.floor(Math.random() * 256);
          var k = 1 - trail / 12;
          ctx.fillStyle = trail < 1 ? rgba(TEXT, a) : rgba(GREEN, a * (0.25 + 0.75 * k) * (0.5 + l * 0.6));
          ctx.fillText(RAIN[glyph[i] % RAIN.length], x, y);
          continue;
        }
        if (!reduce && Math.random() < 0.004) glyph[i] = Math.floor(Math.random() * 256);
        var idx = Math.min(RAMP.length - 1, Math.floor(0.08 * RAMP.length + l * RAMP.length * 0.95 + (glyph[i] % 3) * 0.34 - 0.34));
        if (idx <= 0) idx = 1;
        ctx.fillStyle = rgba(TEXT, a * (0.3 + l * 0.7) * (inFace[i] ? 0.7 : 1));
        ctx.fillText(RAMP[idx], x, y);
      }
    }
    // lens: the real photo under the cursor
    if (pointer) {
      var R = Math.max(56, W * 0.13);
      ctx.save();
      ctx.beginPath(); ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2); ctx.clip();
      ctx.clearRect(pointer.x - R, pointer.y - R, R * 2, R * 2);
      ctx.drawImage(img, 0, 0, W, H);
      ctx.restore();
      ctx.strokeStyle = rgba(YELLOW, 0.9); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2); ctx.stroke();
    }
    canvas.dataset.frames = String((Number(canvas.dataset.frames) || 0) + 1);
  }

  var FRAME_MS = 1000 / 24;
  function loop(now) {
    raf = 0;
    if (now - last >= FRAME_MS || reduce) draw(now);
    if (visible && !reduce) raf = requestAnimationFrame(loop);
  }
  function kick() { if (active && !raf && visible) raf = requestAnimationFrame(loop); }

  function start() {
    if (!sample()) return; // e.g. opened from disk, where the browser won't let a canvas read the photo
    active = true;
    fig.classList.add('ascii-on');
    last = performance.now();
    if (reduce) draw(last); else kick();
  }

  fig.addEventListener('pointermove', function (e) {
    var r = fig.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (active && reduce) draw(performance.now());
  });
  fig.addEventListener('pointerleave', function () { pointer = null; if (active && reduce) draw(performance.now()); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible && !reduce) kick(); }).observe(fig);
  }
  var resizeTimer;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (active && sample()) draw(performance.now()); }, 150); });

  var ready = function () { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start); };
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready);
})();
