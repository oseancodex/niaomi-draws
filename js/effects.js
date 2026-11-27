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
