(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.getElementById("scope");
  var timecode = document.getElementById("timecode");
  var start = performance.now();

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function drawScope(t) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = canvas.clientWidth || 1440;
    var cssH = canvas.clientHeight || 900;
    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#100f0e";
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.strokeStyle = "rgba(241,238,231,0.08)";
    ctx.lineWidth = 1;
    for (var g = 1; g < 8; g += 1) {
      var gy = (cssH / 8) * g;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(cssW, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(241,238,231,0.88)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var x = 0; x < cssW; x += 2) {
      var n =
        Math.sin((x + t * 0.07) * 0.018) * (cssH * 0.09) +
        Math.sin((x + t * 0.04) * 0.041) * (cssH * 0.035) +
        Math.sin((x + t * 0.02) * 0.009) * (cssH * 0.05);
      var y = cssH * 0.34 + n;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    var cx = cssW * 0.78;
    var cy = cssH * 0.3;
    var r = Math.min(cssW, cssH) * 0.22;
    ctx.strokeStyle = "rgba(241,238,231,0.18)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.strokeStyle = "rgba(154,59,46,0.95)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (var a = 0; a < Math.PI * 2; a += 0.07) {
      var wobble = 0.38 + Math.sin(a * 3 + t * 0.0035) * 0.14;
      var px = cx + Math.cos(a + t * 0.0012) * r * wobble;
      var py = cy + Math.sin(a * 2 + t * 0.0018) * r * wobble * 0.7;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  function tick(now) {
    var t = now - start;
    if (timecode && !reduce) {
      var frames = Math.floor(t / (1000 / 30));
      var ff = frames % 30;
      var totalSec = Math.floor(frames / 30);
      var ss = totalSec % 60;
      var mm = Math.floor(totalSec / 60) % 60;
      var hh = Math.floor(totalSec / 3600);
      timecode.textContent = pad(hh) + ":" + pad(mm) + ":" + pad(ss) + ":" + pad(ff);
    }
    drawScope(reduce ? 0 : t);
    if (!reduce) requestAnimationFrame(tick);
  }

  drawScope(0);
  if (!reduce) requestAnimationFrame(tick);
  window.addEventListener("resize", function () {
    drawScope(reduce ? 0 : performance.now() - start);
  });
})();
