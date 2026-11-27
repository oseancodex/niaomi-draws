// High-Performance iPad & Desktop Canvas Engine
class CanvasEngine {
  constructor(container, options = {}) {
    this.container = container;
    this.width = options.width || 960;
    this.height = options.height || 720;

    // Reset container DOM
    this.container.innerHTML = '';
    this.container.style.position = 'relative';
    this.container.style.overflow = 'hidden';
    this.container.style.touchAction = 'none';

    // Layer 1: Background paper
    this.bgCanvas = document.createElement('canvas');
    // Layer 2: User drawing & flood fills
    this.drawCanvas = document.createElement('canvas');
    // Layer 3: Line art template outlines (transparent with dark lines, Multiply blend)
    this.lineCanvas = document.createElement('canvas');
    // Layer 4: Live stroke preview (smooth ink interpolation)
    this.previewCanvas = document.createElement('canvas');

    this.layers = [this.bgCanvas, this.drawCanvas, this.lineCanvas, this.previewCanvas];

    this.layers.forEach((canvas, idx) => {
      canvas.className = 'engine-layer';
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.zIndex = String(idx + 1);
      canvas.style.pointerEvents = 'none'; // Event listening is handled by container
      this.container.appendChild(canvas);
    });

    this.bgCtx = this.bgCanvas.getContext('2d');
    this.drawCtx = this.drawCanvas.getContext('2d');
    this.lineCtx = this.lineCanvas.getContext('2d', { willReadFrequently: true });
    this.previewCtx = this.previewCanvas.getContext('2d');

    this.lineCanvas.style.mixBlendMode = 'multiply';

    // Tool state
    this.currentTool = 'crayon'; // crayon, brush, marker, pencil, rainbow, neon, bucket, magic, eraser
    this.currentColor = '#FF3B30';
    this.brushSize = 24;
    this.pencilOnlyMode = false;

    // Drawing state
    this.isDrawing = false;
    this.activePointerId = null;
    this.lastPoint = null;
    this.rainbowHue = 0;
    this.lastFxTime = 0;

    // Page state: finished-picture color key (Magic Fill) and colorable regions
    this.currentTemplate = null;
    this.colorKey = null;
    this.regionInfo = null;
    this.pageCelebrated = false;
    this.magicColorIndex = 0;

    // History stack (capped for memory budget)
    this.historyStack = [];
    this.redoStack = [];
    this.maxHistory = 15;

    // Apply dimensions & pointer events
    this.resize(this.width, this.height);
    this.setupPointerEvents();
  }

  resize(width, height) {
    this.width = Math.max(300, Math.round(width));
    this.height = Math.max(300, Math.round(height));

    // Explicitly set pixel dimensions on container frame
    this.container.style.width = this.width + 'px';
    this.container.style.height = this.height + 'px';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;

    this.layers.forEach(canvas => {
      canvas.width = Math.round(this.width * dpr);
      canvas.height = Math.round(this.height * dpr);
      canvas.style.width = this.width + 'px';
      canvas.style.height = this.height + 'px';
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0); // reset transform
      ctx.scale(dpr, dpr);
    });

    this.drawPaperBackground();
  }

  drawPaperBackground() {
    this.bgCtx.save();
    this.bgCtx.fillStyle = '#FFFFFF';
    this.bgCtx.fillRect(0, 0, this.width, this.height);
    this.bgCtx.fillStyle = '#FFFDF7';
    this.bgCtx.fillRect(0, 0, this.width, this.height);
    this.bgCtx.restore();
  }

  setupPointerEvents() {
    const container = this.container;

    container.addEventListener('pointerdown', (e) => {
      // If pencil-only mode is active, reject finger touches
      if (this.pencilOnlyMode && e.pointerType === 'touch') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return; // Left click only

      e.preventDefault();
      this.isDrawing = true;
      this.activePointerId = e.pointerId;

      const pt = this.getPoint(e);

      // Point-and-click auto-fill: Fill uses the picked color, Magic uses the picture's real colors
      if (this.currentTool === 'bucket' || this.currentTool === 'magic') {
        this.isDrawing = false;
        this.saveStateToHistory();
        const magic = this.currentTool === 'magic';
        const filled = magic
          ? this.floodFill(Math.round(pt.x), Math.round(pt.y), this.pickMagicColor(), this.getColorKey())
          : this.floodFill(Math.round(pt.x), Math.round(pt.y), this.currentColor);

        if (!filled) {
          this.historyStack.pop(); // nothing changed, keep undo clean
          if (window.soundManager) window.soundManager.playBoop();
          return;
        }
        if (window.soundManager) {
          if (magic) window.soundManager.playMagic();
          else window.soundManager.playFill();
        }
        if (window.fx) {
          window.fx.burst(pt.x, pt.y, { color: filled.color, count: magic ? 26 : 16, magic });
        }
        this.notifyAction();
        return;
      }

      this.saveStateToHistory();
      this.lastPoint = pt;

      // Draw single dab / dot immediately
      this.drawDab(pt);
      this.strokeFeedback(pt);
    }, { passive: false });

    // Listen on window so mouse / pen drags outside the box don't get lost
    window.addEventListener('pointermove', (e) => {
      if (!this.isDrawing) return;
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();

      const events = (e.getCoalescedEvents && typeof e.getCoalescedEvents === 'function') 
        ? e.getCoalescedEvents() 
        : [e];

      for (const ev of events) {
        const curPt = this.getPoint(ev);
        if (this.lastPoint) {
          this.drawStrokeSegment(this.lastPoint, curPt);
        }
        this.lastPoint = curPt;
      }

      this.strokeFeedback(this.lastPoint);
    }, { passive: false });

    const handlePointerUp = (e) => {
      if (!this.isDrawing) return;
      if (e.pointerId !== undefined && e.pointerId !== this.activePointerId) return;

      this.isDrawing = false;
      this.activePointerId = null;
      this.lastPoint = null;
      this.triggerAutoSave();
      this.notifyAction();
    };

    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  }

  // Per-tool sound while drawing, plus sparkle trails for the magical tools
  strokeFeedback(pt) {
    if (window.soundManager) window.soundManager.playStroke(this.currentTool);
    if (!window.fx || !pt) return;
    const now = performance.now();
    if (now - this.lastFxTime < 45) return;
    this.lastFxTime = now;
    if (this.currentTool === 'rainbow') {
      window.fx.trail(pt.x, pt.y, `hsl(${this.rainbowHue}, 100%, 60%)`);
    } else if (this.currentTool === 'neon') {
      window.fx.trail(pt.x, pt.y, this.currentColor);
    }
  }

  getPoint(e) {
    const rect = this.container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Pressure calibration: Apple Pencil (0..1), mouse/touch fallback to 0.5
    let pressure = 0.5;
    if (typeof e.pressure === 'number' && e.pressure > 0.01) {
      pressure = e.pressure;
    }

    const tiltX = Math.abs(e.tiltX || 0);
    const tiltY = Math.abs(e.tiltY || 0);
    const tilt = Math.max(tiltX, tiltY);

    return { x, y, pressure, tilt, pointerType: e.pointerType || 'mouse' };
  }

  drawDab(p) {
    const ctx = this.drawCtx;
    ctx.save();

    if (this.currentTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }

    const radius = Math.max(3, (this.brushSize * p.pressure) / 2);
    ctx.fillStyle = (this.currentTool === 'rainbow') 
      ? `hsl(${this.rainbowHue}, 100%, 55%)` 
      : this.currentColor;

    if (this.currentTool === 'marker') {
      ctx.globalAlpha = 0.4;
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawStrokeSegment(p1, p2) {
    const ctx = this.drawCtx;
    ctx.save();

    if (this.currentTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }

    const avgPressure = (p1.pressure + p2.pressure) / 2;
    const avgTilt = ((p1.tilt || 0) + (p2.tilt || 0)) / 2;
    const tiltMultiplier = avgTilt > 25 ? 1 + Math.min(1.2, (avgTilt - 25) / 35) : 1;
    const strokeWidth = Math.max(2, this.brushSize * (0.4 + avgPressure * 0.9) * tiltMultiplier);

    const tool = this.currentTool;

    if (tool === 'rainbow') {
      this.rainbowHue = (this.rainbowHue + 4) % 360;
      ctx.strokeStyle = `hsl(${this.rainbowHue}, 100%, 55%)`;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      if (Math.random() > 0.6) {
        const sx = p2.x + (Math.random() - 0.5) * strokeWidth * 1.5;
        const sy = p2.y + (Math.random() - 0.5) * strokeWidth * 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.random() * 3 + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tool === 'crayon') {
      // Realistic waxy crayon texture
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const steps = Math.max(1, Math.floor(dist / 2));
      ctx.fillStyle = this.currentColor;

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const cx = p1.x + (p2.x - p1.x) * t;
        const cy = p1.y + (p2.y - p1.y) * t;
        const count = Math.max(3, Math.floor(strokeWidth * 0.45));

        for (let k = 0; k < count; k++) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * (strokeWidth / 2);
          const jx = cx + Math.cos(angle) * r;
          const jy = cy + Math.sin(angle) * r;
          const dotSize = Math.random() * 2.2 + 0.8;
          ctx.globalAlpha = Math.random() * 0.4 + 0.35;
          ctx.fillRect(jx, jy, dotSize, dotSize);
        }
      }
    } else if (tool === 'marker') {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = this.currentColor;
      ctx.lineWidth = strokeWidth * 1.3;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'bevel';

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (tool === 'neon') {
      ctx.shadowColor = this.currentColor;
      ctx.shadowBlur = strokeWidth * 1.2;
      ctx.strokeStyle = this.currentColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1, strokeWidth * 0.28);
      ctx.stroke();
    } else if (tool === 'pencil') {
      ctx.globalAlpha = Math.min(0.9, 0.3 + avgPressure * 0.6);
      ctx.strokeStyle = this.currentColor;
      ctx.lineWidth = Math.max(1.5, strokeWidth * 0.35);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else {
      // Default Smooth Paintbrush or Eraser
      ctx.strokeStyle = this.currentColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Point-and-Click Auto Fill (32-bit Scanline Flood Fill)
  floodFill(startX, startY, hexColor, keyData = null) {
    const dpr = this.dpr;
    const pxX = Math.round(startX * dpr);
    const pxY = Math.round(startY * dpr);
    const w = this.drawCanvas.width;
    const h = this.drawCanvas.height;

    if (pxX < 0 || pxX >= w || pxY < 0 || pxY >= h) return null;

    const fillRgb = this.hexToRgb(hexColor);
    const fillR = fillRgb.r;
    const fillG = fillRgb.g;
    const fillB = fillRgb.b;
    const fillA = 255;

    const lineImgData = this.lineCtx.getImageData(0, 0, w, h);
    const drawImgData = this.drawCtx.getImageData(0, 0, w, h);
    const linePx = lineImgData.data;
    const drawData32 = new Uint32Array(drawImgData.data.buffer);

    const startIdx = pxY * w + pxX;
    const targetVal = drawData32[startIdx];
    const fillVal = (fillA << 24) | (fillB << 16) | (fillG << 8) | fillR;

    // Check if starting directly on an outline border
    const lAlpha = linePx[startIdx * 4 + 3];
    const lBrightness = (linePx[startIdx * 4] * 299 + linePx[startIdx * 4 + 1] * 587 + linePx[startIdx * 4 + 2] * 114) / 1000;
    if (lAlpha > 120 && lBrightness < 100) {
      return null; // Tapped directly on a dark outline
    }

    // Magic Fill copies the finished picture's color for each pixel
    const useKey = keyData && (keyData[startIdx] >>> 24) > 0;
    const keyStart = useKey ? keyData[startIdx] : fillVal;
    if (targetVal === keyStart) return null;

    const queue = [pxX, pxY];
    const visited = new Uint8Array(w * h);
    visited[startIdx] = 1;

    let head = 0;
    while (head < queue.length) {
      const x = queue[head++];
      const y = queue[head++];
      const idx = y * w + x;

      drawData32[idx] = useKey && (keyData[idx] >>> 24) > 0 ? keyData[idx] : fillVal;

      const neighbors = [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1]
      ];

      for (let n = 0; n < 4; n++) {
        const nx = neighbors[n][0];
        const ny = neighbors[n][1];

        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nIdx = ny * w + nx;

          if (!visited[nIdx]) {
            visited[nIdx] = 1;

            const nlAlpha = linePx[nIdx * 4 + 3];
            const nlBrightness = (linePx[nIdx * 4] * 299 + linePx[nIdx * 4 + 1] * 587 + linePx[nIdx * 4 + 2] * 114) / 1000;
            const isBorder = nlAlpha > 100 && nlBrightness < 100;

            if (!isBorder) {
              const curVal = drawData32[nIdx];
              if (this.colorMatch(curVal, targetVal)) {
                queue.push(nx, ny);
              }
            }
          }
        }
      }
    }

    this.drawCtx.putImageData(drawImgData, 0, 0);
    this.triggerAutoSave();

    const used = useKey ? keyStart : fillVal;
    const hex = '#' + [used & 0xff, (used >> 8) & 0xff, (used >> 16) & 0xff].map(v => v.toString(16).padStart(2, '0')).join('');
    return { pixels: queue.length / 2, color: hex };
  }

  // Bright color for Magic Fill on pages without a finished-picture key (blank, photos)
  pickMagicColor() {
    const palette = ['#FF5E7E', '#FFB020', '#FFE14D', '#5ED67A', '#3EC5F0', '#7A7CFF', '#C77DFF', '#FF8FB1', '#4DD9C0', '#FF7A45'];
    this.magicColorIndex = (this.magicColorIndex + 1 + Math.floor(Math.random() * 3)) % palette.length;
    return palette[this.magicColorIndex];
  }

  // Lazily render the current page fully colored at canvas resolution
  getColorKey() {
    const tmpl = this.currentTemplate;
    if (!tmpl || tmpl.id === 'blank' || tmpl.trace) return null;
    if (!this.colorKey) {
      const keyCanvas = document.createElement('canvas');
      keyCanvas.width = this.drawCanvas.width;
      keyCanvas.height = this.drawCanvas.height;
      const keyCtx = keyCanvas.getContext('2d', { willReadFrequently: true });
      keyCtx.scale(this.dpr, this.dpr);
      tmpl.render(keyCtx, this.width, this.height, { key: true });
      this.colorKey = new Uint32Array(keyCtx.getImageData(0, 0, keyCanvas.width, keyCanvas.height).data.buffer);
      this.colorKeyCanvas = keyCanvas;
    }
    return this.colorKey;
  }

  // Map the page's closed pieces at low resolution so we can tell when it is all colored
  analyzeRegions() {
    this.colorKey = null;
    this.colorKeyCanvas = null;
    const aw = 240;
    const ah = Math.max(1, Math.round(aw * this.height / this.width));

    // Tracing pages: remember where the letters / shape are instead of regions
    const tmpl = this.currentTemplate;
    if (tmpl && tmpl.trace) {
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = aw;
      maskCanvas.height = ah;
      const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
      tmpl.render(mctx, aw, ah, { mask: true });
      const maskPx = mctx.getImageData(0, 0, aw, ah).data;
      const mask = new Uint8Array(aw * ah);
      let maskCount = 0;
      for (let i = 0; i < mask.length; i++) {
        if (maskPx[i * 4 + 3] > 128) {
          mask[i] = 1;
          maskCount++;
        }
      }
      this.regionInfo = { trace: true, aw, ah, mask, maskCount, outsideCount: mask.length - maskCount };
      return;
    }

    const sample = document.createElement('canvas');
    sample.width = aw;
    sample.height = ah;
    const sctx = sample.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(this.lineCanvas, 0, 0, aw, ah);
    const px = sctx.getImageData(0, 0, aw, ah).data;

    const n = aw * ah;
    const labels = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const lum = (px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000;
      if (px[i * 4 + 3] > 60 && lum < 170) labels[i] = -1;
    }

    const stack = new Int32Array(n);
    const areas = [0];
    const minArea = n * 0.0012;
    let next = 1;
    for (let i = 0; i < n; i++) {
      if (labels[i] !== 0) continue;
      let top = 0;
      let area = 0;
      let touchesEdge = false;
      stack[top++] = i;
      labels[i] = next;
      while (top > 0) {
        const idx = stack[--top];
        area++;
        const x = idx % aw;
        const y = (idx - x) / aw;
        if (x === 0 || y === 0 || x === aw - 1 || y === ah - 1) touchesEdge = true;
        if (x > 0 && labels[idx - 1] === 0) { labels[idx - 1] = next; stack[top++] = idx - 1; }
        if (x < aw - 1 && labels[idx + 1] === 0) { labels[idx + 1] = next; stack[top++] = idx + 1; }
        if (y > 0 && labels[idx - aw] === 0) { labels[idx - aw] = next; stack[top++] = idx - aw; }
        if (y < ah - 1 && labels[idx + aw] === 0) { labels[idx + aw] = next; stack[top++] = idx + aw; }
      }
      // Edge-touching regions are page margins, tiny ones are slivers nobody can see
      areas.push(touchesEdge || area < minArea ? 0 : area);
      next++;
    }

    // Pieces that are white in the finished picture look the same as blank paper,
    // so they are optional for finishing the page
    if (this.getColorKey() && this.colorKeyCanvas) {
      sctx.clearRect(0, 0, aw, ah);
      sctx.drawImage(this.colorKeyCanvas, 0, 0, aw, ah);
      const keyPx = sctx.getImageData(0, 0, aw, ah).data;
      const lumSum = new Float64Array(areas.length);
      for (let i = 0; i < n; i++) {
        const l = labels[i];
        if (l > 0 && areas[l]) lumSum[l] += (keyPx[i * 4] * 299 + keyPx[i * 4 + 1] * 587 + keyPx[i * 4 + 2] * 114) / 1000;
      }
      for (let l = 1; l < areas.length; l++) {
        if (areas[l] && lumSum[l] / areas[l] > 238) areas[l] = 0;
      }
    }

    const valid = areas.filter(a => a > 0);
    this.regionInfo = {
      aw,
      ah,
      labels,
      areas,
      count: valid.length,
      totalArea: valid.reduce((a, b) => a + b, 0)
    };
  }

  // How much of the page is colored: regions count as done when mostly covered
  getColoringProgress() {
    const info = this.regionInfo;
    if (!info || (!info.trace && info.count < 2)) return null;
    const sample = document.createElement('canvas');
    sample.width = info.aw;
    sample.height = info.ah;
    const sctx = sample.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(this.drawCanvas, 0, 0, info.aw, info.ah);
    const px = sctx.getImageData(0, 0, info.aw, info.ah).data;

    // Tracing: kids' lines wobble and don't quite join, so each stroke counts a few
    // cells wider than drawn. Finish once most of the letters/shape are covered,
    // without scribbling over the whole page.
    if (info.trace) {
      const { aw, ah, mask } = info;
      const drawn = new Uint8Array(aw * ah);
      let outside = 0;
      for (let i = 0; i < drawn.length; i++) {
        if (px[i * 4 + 3] > 30) {
          drawn[i] = 1;
          if (!mask[i]) outside++;
        }
      }
      const reach = 4;
      const rows = new Uint8Array(aw * ah);
      for (let y = 0; y < ah; y++) {
        let last = -1000;
        for (let x = 0; x < aw; x++) {
          if (drawn[y * aw + x]) last = x;
          if (x - last <= reach) rows[y * aw + x] = 1;
        }
        last = 1000000;
        for (let x = aw - 1; x >= 0; x--) {
          if (drawn[y * aw + x]) last = x;
          if (last - x <= reach) rows[y * aw + x] = 1;
        }
      }
      let inside = 0;
      for (let x = 0; x < aw; x++) {
        let last = -1000;
        const near = new Uint8Array(ah);
        for (let y = 0; y < ah; y++) {
          if (rows[y * aw + x]) last = y;
          if (y - last <= reach) near[y] = 1;
        }
        last = 1000000;
        for (let y = ah - 1; y >= 0; y--) {
          if (rows[y * aw + x]) last = y;
          if (last - y <= reach) near[y] = 1;
          if (near[y] && mask[y * aw + x]) inside++;
        }
      }
      const traced = info.maskCount ? inside / info.maskCount : 0;
      return {
        done: Math.round(traced * 100),
        total: 100,
        finished: traced >= 0.7 && outside / info.outsideCount <= 0.3
      };
    }

    const colored = new Int32Array(info.areas.length);
    for (let i = 0; i < info.labels.length; i++) {
      const l = info.labels[i];
      if (l > 0 && info.areas[l] && px[i * 4 + 3] > 40) colored[l]++;
    }

    let done = 0;
    let coveredArea = 0;
    for (let l = 1; l < info.areas.length; l++) {
      const area = info.areas[l];
      if (!area) continue;
      if (colored[l] / area >= 0.6) done++;
      coveredArea += Math.min(colored[l], area);
    }
    const areaRatio = coveredArea / info.totalArea;
    return {
      done,
      total: info.count,
      finished: done / info.count >= 0.9 && areaRatio >= 0.92
    };
  }

  notifyAction() {
    if (this.onAction && typeof this.onAction === 'function') {
      this.onAction();
    }
  }

  colorMatch(c1, c2) {
    if (c1 === c2) return true;
    const r1 = c1 & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = (c1 >> 16) & 0xff;
    const a1 = (c1 >> 24) & 0xff;

    const r2 = c2 & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = (c2 >> 16) & 0xff;
    const a2 = (c2 >> 24) & 0xff;

    return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2) + Math.abs(a1 - a2) < 45;
  }

  hexToRgb(hex) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  loadTemplate(template) {
    const dpr = this.dpr;
    this.lineCtx.save();
    this.lineCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.lineCtx.clearRect(0, 0, this.lineCanvas.width, this.lineCanvas.height);
    this.lineCtx.restore();

    this.drawCtx.save();
    this.drawCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawCtx.clearRect(0, 0, this.drawCanvas.width, this.drawCanvas.height);
    this.drawCtx.restore();

    this.historyStack = [];
    this.redoStack = [];

    if (template && typeof template.render === 'function') {
      this.lineCtx.save();
      template.render(this.lineCtx, this.width, this.height);
      this.lineCtx.restore();
    }
    this.currentTemplate = template || null;
    this.pageCelebrated = false;
    this.analyzeRegions();
    this.triggerAutoSave();
  }

  loadOutlineCanvas(outlineCanvas) {
    this.lineCtx.save();
    this.lineCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.lineCtx.clearRect(0, 0, this.lineCanvas.width, this.lineCanvas.height);
    this.lineCtx.restore();

    this.drawCtx.save();
    this.drawCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawCtx.clearRect(0, 0, this.drawCanvas.width, this.drawCanvas.height);
    this.drawCtx.restore();

    this.historyStack = [];
    this.redoStack = [];

    this.lineCtx.drawImage(outlineCanvas, 0, 0, this.width, this.height);
    this.currentTemplate = null;
    this.pageCelebrated = false;
    this.analyzeRegions();
    this.triggerAutoSave();
  }

  saveStateToHistory() {
    if (this.historyStack.length >= this.maxHistory) {
      this.historyStack.shift();
    }
    const snapshot = this.drawCtx.getImageData(0, 0, this.drawCanvas.width, this.drawCanvas.height);
    this.historyStack.push(snapshot);
    this.redoStack = [];
  }

  undo() {
    if (this.historyStack.length === 0) return false;
    const current = this.drawCtx.getImageData(0, 0, this.drawCanvas.width, this.drawCanvas.height);
    this.redoStack.push(current);

    const prev = this.historyStack.pop();
    this.drawCtx.putImageData(prev, 0, 0);

    if (window.soundManager) window.soundManager.playWhoosh();
    this.triggerAutoSave();
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const current = this.drawCtx.getImageData(0, 0, this.drawCanvas.width, this.drawCanvas.height);
    this.historyStack.push(current);

    const next = this.redoStack.pop();
    this.drawCtx.putImageData(next, 0, 0);

    if (window.soundManager) window.soundManager.playWhoosh();
    this.triggerAutoSave();
    return true;
  }

  clearDrawing() {
    this.saveStateToHistory();
    this.drawCtx.save();
    this.drawCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawCtx.clearRect(0, 0, this.drawCanvas.width, this.drawCanvas.height);
    this.drawCtx.restore();
    this.pageCelebrated = false;
    if (window.soundManager) window.soundManager.playWhoosh();
    this.triggerAutoSave();
  }

  exportMergedCanvas() {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = this.drawCanvas.width;
    exportCanvas.height = this.drawCanvas.height;
    const expCtx = exportCanvas.getContext('2d');

    expCtx.drawImage(this.bgCanvas, 0, 0);
    expCtx.drawImage(this.drawCanvas, 0, 0);
    expCtx.globalCompositeOperation = 'multiply';
    expCtx.drawImage(this.lineCanvas, 0, 0);

    return exportCanvas;
  }

  getThumbnail(maxWidth = 280, maxHeight = 210) {
    const merged = this.exportMergedCanvas();
    const thumbCanvas = document.createElement('canvas');
    const aspect = merged.width / merged.height;

    let tw = maxWidth;
    let th = maxWidth / aspect;
    if (th > maxHeight) {
      th = maxHeight;
      tw = maxHeight * aspect;
    }

    thumbCanvas.width = tw;
    thumbCanvas.height = th;
    const thumbCtx = thumbCanvas.getContext('2d');
    thumbCtx.drawImage(merged, 0, 0, tw, th);

    return thumbCanvas.toDataURL('image/jpeg', 0.85);
  }

  triggerAutoSave() {
    if (this.onModified && typeof this.onModified === 'function') {
      this.onModified();
    }
  }
}

window.CanvasEngine = CanvasEngine;
