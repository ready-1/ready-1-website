(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.getElementById("scope");
  var timecode = document.getElementById("timecode");
  var picture = null;

  var PHOSPHOR = "168, 214, 156";
  var GRAT = "168, 196, 158";
  var LUMA_COLS = 160;
  var LUMA_ROWS = 64;
  var CHROMA_COLS = 72;
  var CHROMA_ROWS = 48;

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hash(n) {
    var x = Math.imul((n * 1000) | 0, 374761393) + 668265263;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function rgbToUv(r, g, b) {
    var y = 0.299 * r + 0.587 * g + 0.114 * b;
    return {
      u: 0.492 * (b - y),
      v: 0.877 * (r - y),
    };
  }

  var BARS_75 = [
    { name: "Yl", rgb: [0.75, 0.75, 0] },
    { name: "Cy", rgb: [0, 0.75, 0.75] },
    { name: "G", rgb: [0, 0.75, 0] },
    { name: "Mg", rgb: [0.75, 0, 0.75] },
    { name: "R", rgb: [0.75, 0, 0] },
    { name: "B", rgb: [0, 0, 0.75] },
  ];

  function pictureLuma(px, py) {
    var x = px;
    var y = py;
    var v = 0.22 + y * 0.1;
    if (y < 0.28) v = 0.56 + (0.28 - y) * 0.28 + hash(x * 17 + y * 8) * 0.08;
    var windowAmt =
      clamp((x - 0.68) / 0.04, 0, 1) *
      clamp((0.95 - x) / 0.04, 0, 1) *
      clamp((y - 0.08) / 0.05, 0, 1) *
      clamp((0.56 - y) / 0.05, 0, 1);
    var faceAmt =
      clamp((x - 0.3) / 0.04, 0, 1) *
      clamp((0.6 - x) / 0.04, 0, 1) *
      clamp((y - 0.28) / 0.05, 0, 1) *
      clamp((0.76 - y) / 0.05, 0, 1);
    v = v * (1 - windowAmt) + (0.82 + hash(x * 40 + y * 9) * 0.12) * windowAmt;
    v = v * (1 - faceAmt) + (0.4 + hash(x * 21 + y * 13) * 0.12) * faceAmt;
    if (x > 0.34 && x < 0.56 && y > 0.24 && y < 0.34) v = 0.14 + hash(x * 12 + y * 7) * 0.05;
    if (x > 0.08 && x < 0.22 && y > 0.4 && y < 0.86) v = 0.27 + hash(x * 15 + y * 6) * 0.08;
    if (y > 0.82) v = 0.08 + hash(x * 30 + y * 11) * 0.06;
    v += (hash(x * 90 + y * 19) - 0.5) * 0.045;
    return clamp(v, 0.04, 0.98);
  }

  function pictureRgb(px, py) {
    var x = clamp(px, 0, 0.999);
    var bars = [
      [0.75, 0.75, 0.75],
      [0.75, 0.75, 0],
      [0, 0.75, 0.75],
      [0, 0.75, 0],
      [0.75, 0, 0.75],
      [0.75, 0, 0],
      [0, 0, 0.75],
    ];
    var c = bars[Math.floor(x * 7)];
    var n = (hash(x * 60 + py * 23) - 0.5) * 0.04;
    var r = c[0] + n;
    var g = c[1] + n;
    var b = c[2] + n;
    if (py > 0.62 && py < 0.86 && x > 0.28 && x < 0.55) {
      r = 0.72 + n;
      g = 0.52 + n;
      b = 0.4 + n;
    }
    if (py < 0.12) {
      r *= 0.35;
      g *= 0.35;
      b *= 0.35;
    }
    return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
  }

  function ensurePicture() {
    if (picture) return picture;
    picture = {
      luma: new Float32Array(LUMA_COLS * LUMA_ROWS),
      chroma: new Float32Array(CHROMA_COLS * CHROMA_ROWS * 2),
      lumaRow: 0,
      chromaRow: 0,
    };
    return picture;
  }

  function pictureReady() {
    return picture && picture.lumaRow >= LUMA_ROWS && picture.chromaRow >= CHROMA_ROWS;
  }

  function fillPictureRows(budget) {
    var pic = ensurePicture();
    var filled = 0;
    while (filled < budget && pic.lumaRow < LUMA_ROWS) {
      var row = pic.lumaRow;
      for (var col = 0; col < LUMA_COLS; col += 1) {
        pic.luma[row * LUMA_COLS + col] = pictureLuma((col + 0.5) / LUMA_COLS, (row + 0.5) / LUMA_ROWS);
      }
      pic.lumaRow += 1;
      filled += 1;
    }
    while (filled < budget && pic.chromaRow < CHROMA_ROWS) {
      var chromaRow = pic.chromaRow;
      for (var chromaCol = 0; chromaCol < CHROMA_COLS; chromaCol += 1) {
        var rgb = pictureRgb((chromaCol + 0.5) / CHROMA_COLS, (chromaRow + 0.5) / CHROMA_ROWS);
        var uv = rgbToUv(rgb[0], rgb[1], rgb[2]);
        var i = (chromaRow * CHROMA_COLS + chromaCol) * 2;
        pic.chroma[i] = uv.u;
        pic.chroma[i + 1] = uv.v;
      }
      pic.chromaRow += 1;
      filled += 1;
    }
    return pictureReady();
  }

  function layout(cssW, cssH) {
    var narrow = cssW < 760;
    var wfm = {
      x: narrow ? cssW * 0.06 : cssW * 0.16,
      y: cssH * 0.08,
      w: narrow ? cssW * 0.88 : cssW * 0.46,
      h: narrow ? cssH * 0.28 : cssH * 0.42,
    };
    var radius = narrow ? Math.min(cssW, cssH) * 0.16 : Math.min(cssW, cssH) * 0.2;
    var vec = {
      cx: narrow ? cssW * 0.72 : cssW * 0.78,
      cy: narrow ? cssH * 0.5 : cssH * 0.3,
      r: radius,
    };
    return { wfm: wfm, vec: vec, narrow: narrow };
  }

  function ireY(ire, box) {
    var minIre = -8;
    var maxIre = 116;
    return box.y + ((maxIre - ire) / (maxIre - minIre)) * box.h;
  }

  function drawGraticule(ctx, cssW, cssH, lay) {
    var box = lay.wfm;
    var vec = lay.vec;
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = "#100f0e";
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.strokeStyle = "rgba(" + GRAT + ",0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w, box.h);

    ctx.font = "11px 'IBM Plex Mono', monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (var ire = 0; ire <= 100; ire += 10) {
      var y = ireY(ire, box);
      ctx.beginPath();
      ctx.strokeStyle = ire === 0 || ire === 50 || ire === 100 ? "rgba(" + GRAT + ",0.38)" : "rgba(" + GRAT + ",0.16)";
      ctx.moveTo(box.x, y);
      ctx.lineTo(box.x + box.w, y);
      ctx.stroke();
      if (ire === 0 || ire === 50 || ire === 100) {
        ctx.fillStyle = "rgba(" + GRAT + ",0.7)";
        ctx.fillText(String(ire), box.x - 8, y);
      }
    }

    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = "rgba(" + GRAT + ",0.42)";
    ctx.fillStyle = "rgba(" + GRAT + ",0.55)";
    ctx.textAlign = "right";
    [7.5, 109].forEach(function (ref) {
      var ry = ireY(ref, box);
      ctx.beginPath();
      ctx.moveTo(box.x, ry);
      ctx.lineTo(box.x + box.w, ry);
      ctx.stroke();
      ctx.fillText(String(ref), box.x - 8, ry);
    });
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(" + GRAT + ",0.55)";
    ctx.textAlign = "left";
    ctx.fillText("WFM", box.x, box.y - 12);
    ctx.textAlign = "right";
    ctx.fillText("IRE", box.x + box.w, box.y - 12);

    ctx.strokeStyle = "rgba(" + GRAT + ",0.32)";
    ctx.beginPath();
    ctx.arc(vec.cx, vec.cy, vec.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(vec.cx - vec.r, vec.cy);
    ctx.lineTo(vec.cx + vec.r, vec.cy);
    ctx.moveTo(vec.cx, vec.cy - vec.r);
    ctx.lineTo(vec.cx, vec.cy + vec.r);
    ctx.stroke();

    for (var deg = 0; deg < 360; deg += 10) {
      var rad = (deg * Math.PI) / 180;
      var inner = deg % 30 === 0 ? vec.r - 9 : vec.r - 5;
      ctx.beginPath();
      ctx.moveTo(vec.cx + Math.cos(rad) * inner, vec.cy - Math.sin(rad) * inner);
      ctx.lineTo(vec.cx + Math.cos(rad) * vec.r, vec.cy - Math.sin(rad) * vec.r);
      ctx.stroke();
    }

    var scale = vec.r / 0.63;
    ctx.strokeStyle = "rgba(" + GRAT + ",0.22)";
    ctx.beginPath();
    BARS_75.forEach(function (bar, i) {
      var uv = rgbToUv(bar.rgb[0], bar.rgb[1], bar.rgb[2]);
      var px = vec.cx + uv.u * scale;
      var py = vec.cy - uv.v * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();

    BARS_75.forEach(function (bar) {
      var uv = rgbToUv(bar.rgb[0], bar.rgb[1], bar.rgb[2]);
      var px = vec.cx + uv.u * scale;
      var py = vec.cy - uv.v * scale;
      var mag = Math.sqrt(uv.u * uv.u + uv.v * uv.v) || 1;
      ctx.strokeStyle = "rgba(" + GRAT + ",0.55)";
      ctx.strokeRect(px - 7, py - 7, 14, 14);
      ctx.fillStyle = "rgba(" + GRAT + ",0.78)";
      ctx.textAlign = "center";
      ctx.fillText(bar.name, px + (uv.u / mag) * 18, py - (uv.v / mag) * 18);
    });

    function axis(deg, length, label) {
      var rad = (deg * Math.PI) / 180;
      ctx.strokeStyle = "rgba(" + GRAT + ",0.34)";
      ctx.beginPath();
      ctx.moveTo(vec.cx, vec.cy);
      ctx.lineTo(vec.cx + Math.cos(rad) * vec.r * length, vec.cy - Math.sin(rad) * vec.r * length);
      ctx.stroke();
      ctx.fillStyle = "rgba(" + GRAT + ",0.7)";
      ctx.fillText(label, vec.cx + Math.cos(rad) * vec.r * (length + 0.08), vec.cy - Math.sin(rad) * vec.r * (length + 0.08));
    }
    axis(123, 0.92, "I");
    axis(33, 0.72, "Q");
    ctx.fillStyle = "rgba(" + GRAT + ",0.55)";
    ctx.textAlign = "left";
    ctx.fillText("VEC", vec.cx - vec.r, vec.cy - vec.r - 12);
  }

  function sampleLuma(col, row, shift) {
    var x = (col + shift) % LUMA_COLS;
    if (x < 0) x += LUMA_COLS;
    var x0 = Math.floor(x);
    var x1 = (x0 + 1) % LUMA_COLS;
    var f = x - x0;
    var a = picture.luma[row * LUMA_COLS + x0];
    var b = picture.luma[row * LUMA_COLS + x1];
    return a + (b - a) * f;
  }

  function paintWaveformRows(ctx, box, startRow, endRow) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (var pass = 0; pass < 2; pass += 1) {
      ctx.lineWidth = pass === 0 ? 2.2 : 1;
      ctx.strokeStyle = pass === 0 ? "rgba(" + PHOSPHOR + ",0.03)" : "rgba(" + PHOSPHOR + ",0.11)";
      for (var row = startRow; row < endRow; row += 1) {
        ctx.beginPath();
        for (var col = 0; col < LUMA_COLS; col += 1) {
          var luma = sampleLuma(col, row, 0) * 100;
          var x = box.x + (col / (LUMA_COLS - 1)) * box.w;
          var y = ireY(luma, box);
          if (col === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function paintVectorscopeRows(ctx, vec, startRow, endRow) {
    var scale = vec.r / 0.63;
    ctx.save();
    ctx.beginPath();
    ctx.arc(vec.cx, vec.cy, vec.r - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(" + PHOSPHOR + ",0.16)";
    for (var row = startRow; row < endRow; row += 1) {
      for (var col = 0; col < CHROMA_COLS; col += 1) {
        var i = (row * CHROMA_COLS + col) * 2;
        var spreadU = (hash(col * 13.1 + row * 7.7) - 0.5) * 0.045;
        var spreadV = (hash(col * 5.3 + row * 11.9) - 0.5) * 0.045;
        ctx.fillRect(vec.cx + (picture.chroma[i] + spreadU) * scale, vec.cy - (picture.chroma[i + 1] + spreadV) * scale, 1.6, 1.6);
      }
    }
    ctx.restore();
  }

  function ensureOverlay(className) {
    var panel = canvas.parentNode;
    var overlay = panel.querySelector("." + className);
    if (!overlay) {
      overlay = document.createElement("canvas");
      overlay.className = className;
      overlay.setAttribute("aria-hidden", "true");
      panel.appendChild(overlay);
    }
    return overlay;
  }

  function sizeCanvas(target, cssW, cssH, dpr) {
    var width = Math.floor(cssW * dpr);
    var height = Math.floor(cssH * dpr);
    if (target.width !== width || target.height !== height) {
      target.width = width;
      target.height = height;
    }
    var ctx = target.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  var paintToken = 0;

  function drawScope() {
    if (!canvas) return;
    var dpr = 1;
    var cssW = canvas.clientWidth || 1440;
    var cssH = canvas.clientHeight || 900;
    var lay = layout(cssW, cssH);
    var ctx = sizeCanvas(canvas, cssW, cssH, dpr);
    drawGraticule(ctx, cssW, cssH, lay);

    var wave = ensureOverlay("scope-wave");
    var vec = ensureOverlay("scope-vec");
    var waveCtx = sizeCanvas(wave, cssW, cssH, dpr);
    var vecCtx = sizeCanvas(vec, cssW, cssH, dpr);
    waveCtx.clearRect(0, 0, cssW, cssH);
    vecCtx.clearRect(0, 0, cssW, cssH);

    var token = paintToken + 1;
    paintToken = token;
    var waveRow = 0;
    var vecRow = 0;

    function paintChunk() {
      if (token !== paintToken) return;
      if (!pictureReady()) {
        fillPictureRows(1);
        window.setTimeout(paintChunk, 0);
        return;
      }
      if (waveRow < LUMA_ROWS) {
        var waveEnd = Math.min(LUMA_ROWS, waveRow + 1);
        paintWaveformRows(waveCtx, lay.wfm, waveRow, waveEnd);
        waveRow = waveEnd;
        window.setTimeout(paintChunk, 0);
        return;
      }
      if (vecRow < CHROMA_ROWS) {
        var vecEnd = Math.min(CHROMA_ROWS, vecRow + 1);
        paintVectorscopeRows(vecCtx, lay.vec, vecRow, vecEnd);
        vecRow = vecEnd;
        window.setTimeout(paintChunk, 0);
      }
    }

    if (window.requestIdleCallback) window.requestIdleCallback(paintChunk, { timeout: 200 });
    else window.setTimeout(paintChunk, 0);
  }

  function tickTimecode() {
    if (!timecode) return;
    var now = new Date();
    var stamp = pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
    if (!reduce) {
      stamp += ":" + pad(Math.floor(now.getMilliseconds() / (1000 / 30)));
    }
    if (timecode.textContent !== stamp) timecode.textContent = stamp;
  }

  function scheduleTimecode() {
    tickTimecode();
    if (reduce) {
      window.setTimeout(scheduleTimecode, 1000 - (Date.now() % 1000));
      return;
    }
    window.requestAnimationFrame(scheduleTimecode);
  }

  window.requestAnimationFrame(function () {
    drawScope();
  });
  scheduleTimecode();
  document.addEventListener("visibilitychange", tickTimecode);
  window.addEventListener("resize", drawScope);
})();
