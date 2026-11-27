// Sparkle & confetti particle effects drawn on a layer above the coloring page
class SparkleFX {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.container = null;
    this.particles = [];
    this.running = false;
    this.maxParticles = 400;
    this.tick = this.tick.bind(this);
  }

  attach(container) {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fx-layer';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.fitToContainer();
  }

  fitToContainer() {
    if (!this.canvas) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.width = w;
    this.height = h;
  }

  add(p) {
    if (this.particles.length >= this.maxParticles) this.particles.shift();
    this.particles.push(p);
    if (!this.running) {
      this.running = true;
      requestAnimationFrame(this.tick);
    }
  }

  // Star burst where a piece gets filled
  burst(x, y, { color = '#FFD23F', count = 18, magic = false } = {}) {
    if (!this.canvas) return;
    this.fitToContainer();
    const colors = magic ? [color, '#FFFFFF', '#FFE066', '#FF8FB1', '#9BE7FF'] : [color, '#FFFFFF', '#FFE066'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * (magic ? 6 : 4);
      this.add({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 1,
        size: 5 + Math.random() * (magic ? 9 : 6),
        color: colors[i % colors.length],
        life: 1,
        decay: 0.018 + Math.random() * 0.02,
        spin: (Math.random() - 0.5) * 0.3,
        rot: Math.random() * Math.PI,
        gravity: 0.08,
        shape: 'star'
      });
    }
  }

  // A few twinkles following the rainbow / glow brush
  trail(x, y, color) {
    if (!this.canvas) return;
    for (let i = 0; i < 2; i++) {
      this.add({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -0.5 - Math.random(),
        size: 4 + Math.random() * 5,
        color: i ? '#FFFFFF' : color,
        life: 1,
        decay: 0.03 + Math.random() * 0.02,
        spin: 0.15,
        rot: 0,
        gravity: 0,
        shape: 'star'
      });
    }
  }

  // Celebration rain of confetti and stars across the whole page
  confetti(count = 140) {
    if (!this.canvas) return;
    this.fitToContainer();
    const colors = ['#FF5E7E', '#FFB020', '#FFE14D', '#5ED67A', '#3EC5F0', '#7A7CFF', '#C77DFF', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      this.add({
        x: Math.random() * this.width,
        y: -20 - Math.random() * this.height * 0.6,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 3,
        size: 6 + Math.random() * 8,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.004 + Math.random() * 0.004,
        spin: (Math.random() - 0.5) * 0.25,
        rot: Math.random() * Math.PI,
        gravity: 0.03,
        shape: i % 3 === 0 ? 'star' : 'paper'
      });
    }
  }

  // Subject-aware particles so finished pictures come alive
  celebrateTheme(theme = 'groove') {
    if (!this.canvas) return;
    this.fitToContainer();
    const w = this.width;
    const h = this.height;

    if (theme === 'swim') {
      for (let i = 0; i < 42; i++) {
        this.add({
          x: Math.random() * w,
          y: h + 10 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -1.6 - Math.random() * 2.2,
          size: 5 + Math.random() * 10,
          color: '#7CE8FF',
          life: 1,
          decay: 0.006,
          spin: 0,
          rot: 0,
          gravity: -0.02,
          shape: 'bubble'
        });
      }
    } else if (theme === 'blast') {
      const fire = ['#FF5E7E', '#FF9500', '#FFE066', '#FFFFFF'];
      for (let i = 0; i < 48; i++) {
        this.add({
          x: w * 0.35 + Math.random() * w * 0.3,
          y: h * 0.78 + Math.random() * 20,
          vx: (Math.random() - 0.5) * 5,
          vy: 2 + Math.random() * 4,
          size: 6 + Math.random() * 8,
          color: fire[i % fire.length],
          life: 1,
          decay: 0.015,
          spin: 0.1,
          rot: 0,
          gravity: 0.06,
          shape: i % 4 === 0 ? 'star' : 'flame'
        });
      }
    } else if (theme === 'stomp') {
      const love = ['#FF5E7E', '#FF9E53', '#FFD166', '#5ED67A'];
      for (let i = 0; i < 32; i++) {
        this.add({
          x: w * 0.15 + Math.random() * w * 0.7,
          y: h * 0.75 + Math.random() * 30,
          vx: (Math.random() - 0.5) * 4,
          vy: -2.5 - Math.random() * 3,
          size: 7 + Math.random() * 7,
          color: love[i % love.length],
          life: 1,
          decay: 0.009,
          spin: (Math.random() - 0.5) * 0.1,
          rot: 0,
          gravity: 0.02,
          shape: i % 2 === 0 ? 'heart' : 'star'
        });
      }
    } else if (theme === 'float') {
      const magic = ['#FFE066', '#C77DFF', '#7CE8FF', '#FF8FB1'];
      for (let i = 0; i < 45; i++) {
        this.add({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 2,
          vy: -0.8 - Math.random() * 1.5,
          size: 5 + Math.random() * 8,
          color: magic[i % magic.length],
          life: 1,
          decay: 0.008,
          spin: 0.2,
          rot: Math.random() * Math.PI,
          gravity: -0.01,
          shape: 'star'
        });
      }
    } else {
      const notes = ['#FF5E7E', '#4FACFE', '#FFD166', '#06D6A0', '#AF52DE'];
      for (let i = 0; i < 28; i++) {
        this.add({
          x: w * 0.1 + Math.random() * w * 0.8,
          y: h * 0.85,
          vx: (Math.random() - 0.5) * 3,
          vy: -2.2 - Math.random() * 2.4,
          size: 7 + Math.random() * 5,
          color: notes[i % notes.length],
          life: 1,
          decay: 0.009,
          spin: (Math.random() - 0.5) * 0.08,
          rot: 0,
          gravity: 0.01,
          shape: 'note'
        });
      }
    }
  }

  drawStar(ctx, size) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? size * 0.35 : size;
      const a = (i * Math.PI) / 4;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  tick() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.particles = this.particles.filter(p => p.life > 0 && p.y < this.height + 40);
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.98;
      p.rot += p.spin;
      p.life -= p.decay;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        this.drawStar(ctx, p.size);
      } else if (p.shape === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'flame') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'heart') {
        const s = p.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.4, -s * 1.1, s * 0.6, 0, s * 1.2);
        ctx.bezierCurveTo(s * 1.1, s * 0.6, s, -s * 0.4, 0, s * 0.4);
        ctx.fill();
      } else if (p.shape === 'note') {
        ctx.font = `bold ${Math.round(p.size * 2.2)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♪', 0, 0);
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    if (this.particles.length) {
      requestAnimationFrame(this.tick);
    } else {
      this.running = false;
      ctx.clearRect(0, 0, this.width, this.height);
    }
  }
}

window.fx = new SparkleFX();
