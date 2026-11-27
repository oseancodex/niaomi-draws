// Coloring Line Art Templates & Photo-to-Sketch Outline Converter
//
// Every page is drawn in an 800x600 design space with #1E232A ink at 10px.
// Closed pen shapes are backed with white, so pages are drawn back-to-front
// and later shapes cleanly cover earlier ones. A framed border closes every
// edge region so the Paint Bucket (Point & Click Auto-Fill) never leaks.

const INK = '#1E232A';
const TAU = Math.PI * 2;

const TEMPLATE_CATEGORIES = [
  { id: 'all', label: 'All', icon: '⭐' },
  { id: 'Animals', label: 'Animals', icon: '🐶' },
  { id: 'Dinosaurs', label: 'Dinos', icon: '🦕' },
  { id: 'Vehicles', label: 'Vehicles', icon: '🚗' },
  { id: 'Sea Life', label: 'Sea Life', icon: '🐠' },
  { id: 'Fantasy', label: 'Fantasy', icon: '🦄' },
  { id: 'Space', label: 'Space', icon: '🚀' },
  { id: 'Food', label: 'Food', icon: '🧁' },
  { id: 'Nature', label: 'Nature', icon: '🌻' }
];

function roundRectPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
}

const SPRINKLES = ['#FF5E5E', '#FFD23F', '#5AA9FF', '#5ED67A', '#B38CFF', '#FFFFFF'];

// Drawing helpers bound to one context. In key mode (the "finished picture"
// used by Magic Fill) shapes fill with their real colors and lines are hidden.
function makePen(ctx, key = false) {
  let fillColor = '#FFFFFF';
  const pen = {
    // Real color for the shapes that follow (only visible in key mode)
    fill(color) { fillColor = color; },
    // Background color of the whole page (only painted in key mode)
    sky(color) {
      if (!key) return;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 800, 600);
    },
    // Closed outline backed with white paper (covers anything drawn before it)
    shape(build, color) {
      ctx.beginPath();
      build(ctx);
      ctx.closePath();
      ctx.fillStyle = key ? (color || fillColor) : '#FFFFFF';
      ctx.fill();
      ctx.stroke();
    },
    // Open stroke for details (smiles, whiskers, ground lines)
    open(build) {
      ctx.beginPath();
      build(ctx);
      ctx.stroke();
    },
    circle(x, y, r) { pen.shape(c => c.arc(x, y, r, 0, TAU)); },
    ellipse(x, y, rx, ry, rot = 0, color) { pen.shape(c => c.ellipse(x, y, rx, ry, rot, 0, TAU), color); },
    rect(x, y, w, h, r = 0) { pen.shape(c => (r ? roundRectPath(c, x, y, w, h, r) : c.rect(x, y, w, h))); },
    poly(pts) {
      pen.shape(c => {
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      });
    },
    line(pts) {
      pen.open(c => {
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      });
    },
    dot(x, y, r = 8) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = INK;
      ctx.fill();
    },
    smile(x, y, r = 18) { pen.open(c => c.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI)); },
    face(x, y, s = 1) {
      pen.dot(x - 20 * s, y, 7 * s);
      pen.dot(x + 20 * s, y, 7 * s);
      pen.smile(x, y + 6 * s, 14 * s);
    },
    star(cx, cy, ro, ri = ro * 0.5, n = 5, color = '#FFD23F') {
      pen.shape(c => {
        for (let i = 0; i < n * 2; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / n;
          const r = i % 2 ? ri : ro;
          c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
      }, color);
    },
    heart(x, y, s = 1, color = '#FF6B8B') {
      pen.shape(c => {
        c.moveTo(x, y + 30 * s);
        c.bezierCurveTo(x - 60 * s, y - 10 * s, x - 30 * s, y - 55 * s, x, y - 25 * s);
        c.bezierCurveTo(x + 30 * s, y - 55 * s, x + 60 * s, y - 10 * s, x, y + 30 * s);
      }, color);
    },
    cloud(cx, cy, s = 1, color = '#FFFFFF') {
      pen.shape(c => {
        c.moveTo(cx - 70 * s, cy + 25 * s);
        c.bezierCurveTo(cx - 105 * s, cy + 25 * s, cx - 105 * s, cy - 20 * s, cx - 65 * s, cy - 15 * s);
        c.bezierCurveTo(cx - 60 * s, cy - 55 * s, cx - 10 * s, cy - 60 * s, cx, cy - 30 * s);
        c.bezierCurveTo(cx + 15 * s, cy - 65 * s, cx + 70 * s, cy - 55 * s, cx + 65 * s, cy - 15 * s);
        c.bezierCurveTo(cx + 105 * s, cy - 15 * s, cx + 105 * s, cy + 25 * s, cx + 70 * s, cy + 25 * s);
      }, color);
    },
    // Bumpy circle outline (lion mane, frosting, bushes)
    scallop(cx, cy, r, bumps, depth) {
      pen.shape(c => {
        c.moveTo(cx + r, cy);
        for (let i = 1; i <= bumps; i++) {
          const a = (i / bumps) * TAU;
          const m = ((i - 0.5) / bumps) * TAU;
          c.quadraticCurveTo(cx + Math.cos(m) * (r + depth * 2), cy + Math.sin(m) * (r + depth * 2), cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
      });
    },
    // Wavy circle outline (donut icing, splats)
    wobble(cx, cy, r, amp, waves) {
      pen.shape(c => {
        for (let i = 0; i <= 120; i++) {
          const a = (i / 120) * TAU;
          const rr = r + amp * Math.sin(waves * a);
          c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
      });
    },
    sun(x, y, r, rays = 10, color = '#FFD23F') {
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * TAU;
        pen.line([[x + Math.cos(a) * (r + 14), y + Math.sin(a) * (r + 14)], [x + Math.cos(a) * (r + 38), y + Math.sin(a) * (r + 38)]]);
      }
      pen.shape(c => c.arc(x, y, r, 0, TAU), color);
    },
    flower(x, y, r, petals = 6, color = '#FF8FB1', center = '#FFD23F') {
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * TAU;
        pen.shape(c => c.ellipse(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.5, r * 0.32, a, 0, TAU), color);
      }
      pen.shape(c => c.arc(x, y, r * 0.42, 0, TAU), center);
    },
    // Ground line that runs frame-to-frame so sky and ground fill separately
    ground(y, wave = 18, color) {
      const curve = c => {
        c.moveTo(12, y);
        c.bezierCurveTo(260, y - wave, 540, y + wave, 788, y);
      };
      pen.underFill(curve, color);
      pen.open(curve);
    },
    waves(y, count = 8, amp = 14, color) {
      const curve = c => {
        c.moveTo(12, y);
        const step = 776 / count;
        for (let i = 0; i < count; i++) {
          c.quadraticCurveTo(12 + step * (i + 0.5), y + (i % 2 ? amp : -amp), 12 + step * (i + 1), y);
        }
      };
      pen.underFill(curve, color);
      pen.open(curve);
    },
    // Key mode: paint everything below a frame-to-frame line
    underFill(curve, color) {
      if (!key || !color) return;
      ctx.beginPath();
      ctx.moveTo(0, 600);
      ctx.lineTo(0, 0);
      curve(ctx);
      ctx.lineTo(800, 0);
      ctx.lineTo(800, 600);
      ctx.closePath();
      ctx.beginPath();
      curve(ctx);
      ctx.lineTo(800, 600);
      ctx.lineTo(0, 600);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    },
    // Draw details clipped inside a closed region (stripes end exactly on the outline)
    clipped(build, draw) {
      ctx.save();
      ctx.beginPath();
      build(ctx);
      ctx.closePath();
      ctx.clip();
      draw();
      ctx.restore();
    },
    mirror(draw) {
      ctx.save();
      ctx.translate(800, 0);
      ctx.scale(-1, 1);
      draw();
      ctx.restore();
    }
  };
  return pen;
}

// Wraps a page's drawing with the shared 800x600 scale, paper, ink and frame
function page(id, title, category, icon, draw) {
  return {
    id,
    title,
    category,
    icon,
    // opts.key renders the finished, fully colored picture with no outlines
    render: (ctx, width, height, opts = {}) => {
      const key = !!opts.key;
      ctx.save();
      const scale = Math.min(width / 800, height / 600);
      ctx.translate((width - 800 * scale) / 2, (height - 600 * scale) / 2);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 800, 600);

      ctx.strokeStyle = key ? 'rgba(0, 0, 0, 0)' : INK;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const pen = makePen(ctx, key);
      const frame = c => roundRectPath(c, 12, 12, 776, 576, 26);
      pen.shape(frame);
      // Clip art to the frame so nothing spills onto the letterbox margins
      pen.clipped(frame, () => draw(pen, ctx));
      pen.open(c => { frame(c); c.closePath(); });
      ctx.restore();
    }
  };
}

const COLORING_TEMPLATES = [
  {
    id: 'blank',
    title: 'Blank Canvas',
    category: 'Freehand',
    icon: '✨',
    render: (ctx, width, height) => {
      // Just white blank canvas
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
  },

  // ---------------------------------------------------------------
  // Animals
  // ---------------------------------------------------------------
  page('puppy', 'Playful Puppy', 'Animals', '🐶', (p, ctx) => {
    p.sky('#CDEBFF');
    p.ground(520, 0, '#8EDB6A');

    // Dog bone on grass
    p.rect(160, 503, 80, 18, 4);
    p.circle(162, 498, 14);
    p.circle(162, 526, 14);
    p.circle(238, 498, 14);
    p.circle(238, 526, 14);

    p.fill('#E8B878');
    // Wagging Tail
    p.shape(c => {
      c.moveTo(480, 440);
      c.bezierCurveTo(580, 430, 610, 360, 590, 340);
      c.bezierCurveTo(570, 350, 560, 410, 470, 470);
    });

    // Body & paws
    p.shape(c => {
      c.moveTo(345, 360);
      c.lineTo(305, 520);
      c.lineTo(495, 520);
      c.lineTo(455, 360);
    });
    p.shape(c => c.arc(340, 520, 35, Math.PI, 0));
    p.shape(c => c.arc(460, 520, 35, Math.PI, 0));

    p.fill('#B07A4F');
    // Droopy ears
    p.shape(c => {
      c.moveTo(310, 190);
      c.bezierCurveTo(240, 180, 220, 310, 280, 330);
      c.bezierCurveTo(310, 340, 330, 280, 320, 240);
    });
    p.shape(c => {
      c.moveTo(490, 190);
      c.bezierCurveTo(560, 180, 580, 310, 520, 330);
      c.bezierCurveTo(490, 340, 470, 280, 480, 240);
    });

    p.fill('#E8B878');
    // Head
    p.circle(400, 240, 105);
    p.dot(360, 220, 16);
    p.dot(440, 220, 16);
    p.dot(400, 262, 20);
    p.line([[400, 282], [400, 298]]);
    p.open(c => c.arc(380, 298, 20, 0, Math.PI));
    p.open(c => c.arc(420, 298, 20, 0, Math.PI));
    p.fill('#FF8FB1');
    p.shape(c => c.arc(400, 318, 16, 0, Math.PI));

    p.fill('#FF5E5E');
    // Collar & tag
    p.rect(335, 342, 130, 26, 10);
    p.fill('#FFD23F');
    p.circle(400, 385, 15);
  }),

  page('kitten', 'Curious Kitten', 'Animals', '🐱', p => {
    p.sky('#CDEBFF');
    p.ground(500, 18, '#8EDB6A');
    p.fill('#B38CFF');
    // Yarn ball
    p.circle(170, 440, 50);
    p.open(c => { c.moveTo(130, 415); c.quadraticCurveTo(170, 450, 205, 410); });
    p.open(c => { c.moveTo(128, 455); c.quadraticCurveTo(175, 470, 215, 445); });
    p.open(c => { c.moveTo(220, 450); c.bezierCurveTo(260, 480, 280, 470, 300, 490); });

    p.fill('#FF9F43');
    // Tail
    p.shape(c => {
      c.moveTo(510, 440);
      c.bezierCurveTo(620, 430, 650, 320, 605, 275);
      c.bezierCurveTo(585, 262, 565, 285, 580, 300);
      c.bezierCurveTo(610, 340, 590, 395, 505, 395);
    });
    p.ellipse(400, 400, 130, 95);
    p.fill('#FFE3C2');
    p.ellipse(400, 420, 60, 60);
    p.fill('#FF9F43');
    p.ellipse(345, 490, 38, 20);
    p.ellipse(455, 490, 38, 20);

    // Ears behind head
    p.poly([[318, 190], [328, 92], [390, 145]]);
    p.poly([[482, 190], [472, 92], [410, 145]]);
    p.circle(400, 230, 95);
    p.fill('#FF8FB1');
    p.poly([[340, 165], [344, 128], [368, 150]]);
    p.poly([[460, 165], [456, 128], [432, 150]]);

    p.dot(362, 220, 12);
    p.dot(438, 220, 12);
    p.fill('#FF8FB1');
    p.poly([[388, 250], [412, 250], [400, 263]]);
    p.open(c => c.arc(388, 265, 12, 0.1 * Math.PI, 0.9 * Math.PI));
    p.open(c => c.arc(412, 265, 12, 0.1 * Math.PI, 0.9 * Math.PI));
    p.line([[300, 245], [355, 255]]);
    p.line([[300, 275], [355, 268]]);
    p.line([[500, 245], [445, 255]]);
    p.line([[500, 275], [445, 268]]);
  }),

  page('bunny', 'Bouncy Bunny', 'Animals', '🐰', p => {
    p.sky('#CDEBFF');
    p.ground(515, 18, '#8EDB6A');
    p.fill('#3FA65A');
    // Carrot
    p.poly([[620, 380], [650, 380], [640, 360]]);
    p.poly([[612, 375], [598, 330], [626, 368]]);
    p.poly([[656, 375], [680, 335], [646, 368]]);
    p.fill('#FF9F43');
    p.shape(c => {
      c.moveTo(600, 380);
      c.lineTo(670, 380);
      c.quadraticCurveTo(660, 450, 640, 510);
      c.quadraticCurveTo(620, 450, 600, 380);
    });
    p.line([[612, 410], [628, 410]]);
    p.line([[640, 440], [656, 440]]);

    p.fill('#E9DFF7');
    // Ears
    p.ellipse(355, 120, 32, 90, -0.15);
    p.ellipse(445, 120, 32, 90, 0.15);
    p.fill('#FF8FB1');
    p.ellipse(357, 128, 14, 60, -0.15);
    p.ellipse(443, 128, 14, 60, 0.15);

    p.fill('#E9DFF7');
    p.circle(505, 440, 30);
    p.ellipse(400, 420, 115, 95);
    p.fill('#FFE3EC');
    p.ellipse(400, 435, 60, 55);
    p.fill('#E9DFF7');
    p.ellipse(340, 505, 42, 20);
    p.ellipse(460, 505, 42, 20);

    p.circle(400, 255, 92);
    p.dot(365, 240, 11);
    p.dot(435, 240, 11);
    p.heart(400, 270, 0.3);
    p.fill('#FFFFFF');
    p.rect(388, 292, 24, 20, 4);
    p.line([[400, 292], [400, 312]]);
    p.fill('#FFB3C7');
    p.ellipse(340, 285, 18, 11);
    p.ellipse(460, 285, 18, 11);
  }),

  page('teddy', 'Teddy Bear & Balloon', 'Animals', '🧸', p => {
    p.sky('#CDEBFF');
    p.fill('#FF5E5E');
    // Balloon
    p.open(c => { c.moveTo(640, 195); c.bezierCurveTo(620, 260, 580, 300, 520, 360); });
    p.shape(c => {
      c.moveTo(640, 195);
      c.bezierCurveTo(570, 180, 580, 70, 640, 70);
      c.bezierCurveTo(700, 70, 710, 180, 640, 195);
    });
    p.poly([[640, 195], [630, 210], [650, 210]]);

    p.fill('#C68B59');
    p.ellipse(285, 380, 35, 62, 0.5);
    p.ellipse(515, 380, 35, 62, -0.5);
    p.ellipse(400, 410, 120, 110);
    p.fill('#F0C9A0');
    p.ellipse(400, 425, 68, 65);
    p.heart(400, 430, 0.6);
    p.fill('#C68B59');
    p.circle(330, 505, 42);
    p.circle(470, 505, 42);
    p.fill('#F0C9A0');
    p.circle(330, 505, 20);
    p.circle(470, 505, 20);

    p.fill('#C68B59');
    p.circle(322, 140, 36);
    p.circle(478, 140, 36);
    p.fill('#F0C9A0');
    p.circle(322, 140, 18);
    p.circle(478, 140, 18);
    p.fill('#C68B59');
    p.circle(400, 210, 92);
    p.fill('#F0C9A0');
    p.ellipse(400, 245, 42, 32);
    p.dot(400, 232, 11);
    p.smile(400, 248, 12);
    p.dot(365, 190, 10);
    p.dot(435, 190, 10);
  }),

  page('owl', 'Wise Night Owl', 'Animals', '🦉', p => {
    p.sky('#3D4A9E');
    p.fill('#FFF3B0');
    p.circle(680, 95, 45);
    p.star(110, 90, 26);
    p.star(200, 160, 18);
    p.star(600, 190, 18);

    p.fill('#8B5A3C');
    p.rect(60, 480, 680, 34, 17);
    p.line([[600, 480], [650, 440]]);
    p.fill('#5ED67A');
    p.ellipse(665, 430, 25, 14, -0.6);

    p.fill('#9C6B4E');
    p.poly([[285, 200], [292, 115], [345, 170]]);
    p.poly([[515, 200], [508, 115], [455, 170]]);
    p.ellipse(400, 320, 140, 165);
    p.fill('#7A5038');
    p.shape(c => {
      c.moveTo(275, 270);
      c.bezierCurveTo(215, 330, 225, 430, 300, 455);
      c.bezierCurveTo(290, 400, 292, 330, 275, 270);
    });
    p.shape(c => {
      c.moveTo(525, 270);
      c.bezierCurveTo(585, 330, 575, 430, 500, 455);
      c.bezierCurveTo(510, 400, 508, 330, 525, 270);
    });
    p.fill('#E8C9A0');
    p.ellipse(400, 395, 75, 80);
    p.open(c => { c.arc(375, 370, 16, 0, Math.PI); c.moveTo(441, 370); c.arc(425, 370, 16, 0, Math.PI); });
    p.open(c => { c.moveTo(416, 405); c.arc(400, 405, 16, 0, Math.PI); });

    p.fill('#FFE066');
    p.circle(345, 250, 50);
    p.circle(455, 250, 50);
    p.dot(350, 255, 18);
    p.dot(450, 255, 18);
    p.fill('#FF9F43');
    p.poly([[383, 290], [417, 290], [400, 322]]);
    p.ellipse(360, 482, 22, 12);
    p.ellipse(440, 482, 22, 12);
  }),

  page('lion', 'Little Lion', 'Animals', '🦁', p => {
    p.sky('#CDEBFF');
    p.ground(555, 8, '#8EDB6A');
    p.open(c => { c.moveTo(510, 500); c.bezierCurveTo(600, 500, 640, 440, 650, 380); });
    p.fill('#C46A2B');
    p.ellipse(655, 365, 22, 30, 0.3);
    p.fill('#F5B841');
    p.ellipse(400, 480, 125, 70);
    p.ellipse(330, 535, 35, 18);
    p.ellipse(470, 535, 35, 18);

    p.fill('#C46A2B');
    p.scallop(400, 250, 150, 14, 22);
    p.fill('#F5B841');
    p.circle(318, 168, 30);
    p.circle(482, 168, 30);
    p.circle(400, 262, 105);
    p.dot(360, 240, 12);
    p.dot(440, 240, 12);
    p.fill('#8B4A2B');
    p.shape(c => {
      c.moveTo(380, 275);
      c.lineTo(420, 275);
      c.quadraticCurveTo(400, 305, 380, 275);
    });
    p.line([[400, 292], [400, 308]]);
    p.open(c => c.arc(385, 308, 15, 0.1 * Math.PI, 0.9 * Math.PI));
    p.open(c => c.arc(415, 308, 15, 0.1 * Math.PI, 0.9 * Math.PI));
    p.dot(350, 295, 4);
    p.dot(340, 310, 4);
    p.dot(450, 295, 4);
    p.dot(460, 310, 4);
  }),

  page('piggy', 'Muddy Piggy', 'Animals', '🐷', p => {
    p.sky('#CDEBFF');
    p.fill('#9B6B43');
    p.ellipse(400, 530, 270, 40);
    p.open(c => {
      c.moveTo(545, 410);
      c.bezierCurveTo(600, 380, 610, 440, 580, 440);
      c.bezierCurveTo(555, 440, 570, 400, 610, 400);
    });
    p.fill('#FFB3C7');
    p.rect(300, 450, 40, 70, 12);
    p.rect(460, 450, 40, 70, 12);
    p.ellipse(400, 420, 150, 85);

    p.poly([[310, 170], [300, 90], [370, 140]]);
    p.poly([[490, 170], [500, 90], [430, 140]]);
    p.circle(400, 240, 110);
    p.fill('#FF8FB1');
    p.ellipse(400, 275, 48, 34);
    p.fill('#C25A7C');
    p.ellipse(384, 275, 7, 12);
    p.ellipse(416, 275, 7, 12);
    p.dot(360, 215, 11);
    p.dot(440, 215, 11);
    p.smile(400, 300, 26);
    p.fill('#FF8FB1');
    p.ellipse(330, 270, 20, 12);
    p.ellipse(470, 270, 20, 12);
  }),

  // ---------------------------------------------------------------
  // Dinosaurs
  // ---------------------------------------------------------------
  page('dino', 'Happy Dinosaur', 'Dinosaurs', '🦕', (p, ctx) => {
    p.sky('#CDEBFF');
    p.ground(515, 30, '#8EDB6A');
    p.cloud(180, 110, 0.9);
    p.cloud(660, 125, 0.75);

    // Prehistoric fern
    p.open(c => { c.moveTo(680, 512); c.quadraticCurveTo(670, 400, 690, 310); });
    p.open(c => { c.moveTo(690, 310); c.quadraticCurveTo(630, 270, 610, 330); });
    p.open(c => { c.moveTo(690, 310); c.quadraticCurveTo(680, 240, 710, 230); });
    p.open(c => { c.moveTo(690, 310); c.quadraticCurveTo(750, 280, 770, 340); });

    p.fill('#7BD389');
    // Friendly Brachiosaurus
    p.shape(c => {
      c.moveTo(340, 260);
      c.bezierCurveTo(340, 180, 360, 80, 440, 70);
      c.bezierCurveTo(490, 60, 520, 100, 510, 130);
      c.bezierCurveTo(480, 150, 430, 130, 410, 160);
      c.bezierCurveTo(400, 220, 420, 280, 450, 330);
      c.bezierCurveTo(470, 360, 490, 400, 470, 460);
      c.lineTo(470, 490);
      c.bezierCurveTo(450, 500, 410, 500, 390, 490);
      c.lineTo(390, 430);
      c.bezierCurveTo(340, 440, 280, 440, 240, 420);
      c.lineTo(240, 490);
      c.bezierCurveTo(220, 500, 180, 500, 160, 490);
      c.lineTo(160, 410);
      c.bezierCurveTo(120, 400, 80, 380, 40, 360);
      c.bezierCurveTo(60, 330, 110, 320, 160, 330);
      c.bezierCurveTo(200, 260, 280, 260, 340, 260);
    });
    p.fill('#3FA65A');
    p.circle(260, 290, 20);
    p.circle(310, 320, 16);
    p.circle(220, 340, 14);
    p.dot(465, 95, 7);
    p.open(c => c.arc(485, 115, 12, 0.2 * Math.PI, 0.9 * Math.PI));
  }),

  page('trex', 'Roaring T-Rex', 'Dinosaurs', '🦖', p => {
    p.sky('#CDEBFF');
    p.sun(130, 110, 45);
    p.ground(548, 10, '#8EDB6A');
    p.fill('#3FA65A');
    [[290, 268], [340, 238], [392, 214], [440, 196]].forEach(([x, y]) => {
      p.poly([[x - 22, y + 18], [x - 4, y - 26], [x + 22, y + 10]]);
    });
    p.fill('#5ED67A');
    p.shape(c => {
      c.moveTo(250, 300);
      c.bezierCurveTo(300, 230, 380, 200, 440, 190);
      c.bezierCurveTo(470, 150, 520, 130, 580, 140);
      c.bezierCurveTo(630, 150, 650, 180, 640, 210);
      c.lineTo(560, 225);
      c.bezierCurveTo(600, 235, 620, 250, 600, 265);
      c.bezierCurveTo(560, 275, 520, 270, 490, 265);
      c.bezierCurveTo(480, 300, 470, 330, 460, 360);
      c.bezierCurveTo(460, 400, 450, 430, 430, 450);
      c.lineTo(445, 520);
      c.lineTo(485, 530);
      c.lineTo(485, 545);
      c.lineTo(390, 545);
      c.lineTo(380, 470);
      c.bezierCurveTo(350, 480, 320, 480, 300, 470);
      c.lineTo(305, 528);
      c.lineTo(335, 545);
      c.lineTo(250, 545);
      c.lineTo(240, 450);
      c.bezierCurveTo(180, 430, 100, 400, 40, 380);
      c.bezierCurveTo(100, 350, 180, 320, 250, 300);
    });
    p.line([[575, 222], [585, 236], [595, 220], [605, 233], [615, 218]]);
    p.poly([[470, 318], [522, 338], [516, 356], [464, 345]]);
    p.dot(560, 172, 10);
    p.fill('#3FA65A');
    p.circle(330, 340, 22);
    p.circle(390, 300, 16);
    p.circle(280, 380, 14);
  }),

  page('stego', 'Spiky Stegosaurus', 'Dinosaurs', '🦕', p => {
    p.sky('#CDEBFF');
    p.ground(530, 12, '#8EDB6A');
    p.cloud(650, 100, 0.8);
    p.fill('#FF9F43');
    [230, 290, 350, 410, 470, 530].forEach(x => {
      const top = 360 - 90 * Math.sqrt(Math.max(0, 1 - ((x - 380) / 190) ** 2));
      const hgt = 70 - Math.abs(x - 380) * 0.15;
      p.poly([[x - 30, top + 25], [x - 18, top - hgt * 0.6], [x, top - hgt], [x + 18, top - hgt * 0.6], [x + 30, top + 25]]);
    });
    p.poly([[110, 300], [92, 255], [135, 290]]);
    p.poly([[150, 310], [140, 262], [175, 300]]);
    p.fill('#6CC3B5');
    p.shape(c => {
      c.moveTo(220, 330);
      c.quadraticCurveTo(120, 300, 70, 310);
      c.quadraticCurveTo(130, 360, 220, 400);
    });
    p.rect(250, 410, 50, 115, 18);
    p.rect(460, 410, 50, 115, 18);
    p.ellipse(380, 360, 190, 90);
    p.rect(310, 420, 50, 105, 18);
    p.rect(520, 410, 50, 115, 18);
    p.shape(c => {
      c.moveTo(540, 320);
      c.quadraticCurveTo(600, 330, 640, 370);
      c.quadraticCurveTo(700, 400, 660, 440);
      c.quadraticCurveTo(610, 450, 550, 410);
    });
    p.dot(650, 395, 8);
    p.smile(660, 410, 14);
  }),

  page('triceratops', 'Tiny Triceratops', 'Dinosaurs', '🦕', p => {
    p.sky('#CDEBFF');
    p.ground(530, 12, '#8EDB6A');
    p.sun(680, 100, 40);
    p.fill('#B38CFF');
    p.poly([[190, 330], [55, 380], [195, 400]]);
    p.rect(220, 400, 52, 125, 18);
    p.rect(420, 400, 52, 125, 18);
    p.ellipse(340, 360, 170, 95);
    p.rect(275, 410, 52, 115, 18);
    p.rect(470, 400, 52, 125, 18);
    p.fill('#8A63D2');
    p.circle(260, 330, 18);
    p.circle(330, 300, 22);
    p.circle(390, 350, 16);
    p.fill('#FF9F43');
    p.scallop(540, 300, 85, 9, 10);
    p.fill('#B38CFF');
    p.ellipse(590, 375, 80, 55);
    p.fill('#FFF4DE');
    p.poly([[575, 330], [612, 230], [600, 335]]);
    p.poly([[625, 340], [690, 255], [645, 352]]);
    p.poly([[655, 372], [712, 345], [665, 392]]);
    p.dot(595, 360, 9);
    p.smile(625, 395, 18);
  }),

  page('ptero', 'Flying Pterodactyl', 'Dinosaurs', '🌋', p => {
    p.sky('#CDEBFF');
    p.ground(520, 10, '#8EDB6A');
    p.fill('#9B6B43');
    p.poly([[60, 525], [210, 360], [290, 360], [440, 525]]);
    p.fill('#FF5E2E');
    p.wobble(250, 360, 40, 6, 6);
    p.cloud(250, 270, 0.7);
    p.cloud(660, 470, 0.7);
    p.fill('#FF9F43');
    p.poly([[400, 200], [530, 70], [520, 160], [610, 120], [470, 245]]);
    p.poly([[400, 200], [255, 90], [290, 170], [190, 160], [380, 250]]);
    p.fill('#FFB86B');
    p.ellipse(430, 230, 65, 35, -0.3);
    p.fill('#FFD23F');
    p.poly([[480, 195], [615, 180], [495, 225]]);
    p.fill('#FF5E5E');
    p.poly([[478, 195], [440, 140], [500, 185]]);
    p.fill('#FFFFFF');
    p.circle(490, 205, 16);
    p.dot(495, 203, 6);
    p.line([[400, 262], [385, 295]]);
    p.line([[430, 260], [430, 295]]);
  }),

  page('dino-egg', 'Baby Dino Hatching', 'Dinosaurs', '🥚', p => {
    p.sky('#CDEBFF');
    p.ground(540, 6, '#8EDB6A');
    p.fill('#C68B59');
    p.ellipse(400, 520, 250, 45);
    p.open(c => { c.moveTo(180, 510); c.lineTo(230, 525); c.moveTo(560, 525); c.lineTo(620, 510); });
    p.fill('#7BD389');
    p.ellipse(330, 330, 22, 40, -0.5);
    p.ellipse(470, 330, 22, 40, 0.5);
    p.circle(400, 270, 95);
    p.dot(365, 255, 11);
    p.dot(435, 255, 11);
    p.smile(400, 280, 26);
    p.fill('#FFF4DE');
    p.poly([[330, 200], [352, 145], [372, 182], [400, 130], [428, 182], [448, 145], [470, 200]]);
    p.shape(c => {
      c.moveTo(250, 380);
      [[290, 350], [330, 385], [370, 345], [410, 385], [450, 345], [490, 385], [530, 350], [555, 380]].forEach(([x, y]) => c.lineTo(x, y));
      c.bezierCurveTo(570, 500, 480, 540, 400, 540);
      c.bezierCurveTo(320, 540, 230, 500, 250, 380);
    });
    p.fill('#7FC8F8');
    p.circle(330, 460, 18);
    p.circle(470, 455, 22);
    p.circle(400, 500, 14);
  }),

  // ---------------------------------------------------------------
  // Vehicles
  // ---------------------------------------------------------------
  page('race-car', 'Zoom Zoom Car', 'Vehicles', '🚗', p => {
    p.sky('#CDEBFF');
    p.sun(110, 100, 40);
    p.cloud(600, 110, 0.8);
    p.ground(470, 0, '#A7B0BA');
    p.fill('#FFFFFF');
    [70, 250, 430, 610].forEach(x => p.rect(x, 520, 110, 18, 9));
    p.fill('#FF5E5E');
    p.shape(c => {
      c.moveTo(110, 410);
      c.lineTo(110, 340);
      c.quadraticCurveTo(110, 300, 160, 300);
      c.lineTo(260, 300);
      c.lineTo(330, 220);
      c.lineTo(520, 220);
      c.lineTo(600, 300);
      c.lineTo(660, 300);
      c.quadraticCurveTo(700, 300, 700, 345);
      c.lineTo(700, 410);
    });
    p.fill('#CFF4FF');
    p.poly([[285, 295], [340, 238], [415, 238], [415, 295]]);
    p.poly([[435, 238], [510, 238], [565, 295], [435, 295]]);
    p.line([[425, 300], [425, 405]]);
    p.fill('#C93C3C');
    p.rect(460, 330, 40, 14, 7);
    p.fill('#FFD23F');
    p.circle(672, 335, 14);
    p.fill('#FF9F43');
    p.rect(98, 350, 24, 30, 6);
    p.fill('#4A4F5A');
    p.circle(250, 410, 58);
    p.circle(570, 410, 58);
    p.star(250, 410, 26);
    p.star(570, 410, 26);
  }),

  page('fire-truck', 'Fire Truck Hero', 'Vehicles', '🚒', p => {
    p.sky('#CDEBFF');
    p.ground(500, 0, '#A7B0BA');
    p.fill('#C0C7D1');
    p.rect(130, 232, 360, 34, 10);
    [180, 230, 280, 330, 380, 430].forEach(x => p.line([[x, 232], [x, 266]]));
    p.fill('#FF4B4B');
    p.rect(100, 300, 430, 150, 16);
    p.rect(520, 250, 180, 200, 22);
    p.fill('#CFF4FF');
    p.rect(560, 278, 110, 75, 12);
    p.fill('#4DA3FF');
    p.rect(585, 222, 50, 30, 10);
    p.fill('#C93C3C');
    p.rect(640, 380, 40, 14, 7);
    p.fill('#FFD23F');
    p.circle(260, 370, 42);
    p.fill('#C0C7D1');
    p.circle(260, 370, 16);
    p.fill('#FF7A7A');
    p.rect(360, 330, 140, 80, 10);
    p.line([[430, 330], [430, 410]]);
    p.fill('#C0C7D1');
    p.rect(690, 400, 30, 40, 8);
    p.fill('#4A4F5A');
    [190, 380, 600].forEach(x => {
      p.circle(x, 455, 50);
      p.circle(x, 455, 20);
    });
  }),

  page('steam-train', 'Choo-Choo Train', 'Vehicles', '🚂', p => {
    p.sky('#CDEBFF');
    p.ground(500, 0, '#B9A08A');
    p.fill('#8B5A3C');
    [60, 160, 260, 360, 460, 560, 660].forEach(x => p.rect(x, 508, 60, 16, 6));
    p.fill('#FFFFFF');
    p.cloud(200, 110, 0.6);
    p.cloud(110, 170, 0.45);
    p.fill('#4A4F5A');
    p.poly([[200, 305], [185, 215], [255, 215], [240, 305]]);
    p.rect(175, 205, 90, 22, 8);
    p.fill('#FFD23F');
    p.poly([[150, 400], [95, 470], [165, 470]]);
    p.fill('#3FA65A');
    p.rect(140, 300, 270, 130, 42);
    p.fill('#FFD23F');
    p.circle(340, 290, 22);
    p.fill('#FF5E5E');
    p.rect(400, 210, 170, 220, 16);
    p.fill('#CFF4FF');
    p.rect(430, 240, 110, 75, 12);
    p.fill('#4A4F5A');
    p.rect(380, 196, 210, 26, 10);
    p.fill('#5AA9FF');
    p.rect(605, 300, 165, 120, 14);
    p.line([[570, 395], [605, 395]]);
    p.fill('#4A4F5A');
    [[205, 455, 45], [330, 455, 45], [480, 455, 45], [645, 455, 35], [730, 455, 35]].forEach(([x, y, r]) => {
      p.circle(x, y, r);
      p.circle(x, y, r * 0.35);
    });
    p.line([[205, 455], [480, 455]]);
  }),

  page('airplane', 'Sky High Airplane', 'Vehicles', '✈️', p => {
    p.sky('#CDEBFF');
    p.cloud(130, 110, 0.8);
    p.cloud(640, 500, 1);
    p.cloud(680, 120, 0.6);
    p.fill('#4D8DF7');
    p.poly([[350, 290], [300, 140], [360, 140], [440, 290]]);
    p.poly([[175, 290], [120, 170], [180, 170], [245, 280]]);
    p.fill('#E9F1FF');
    p.ellipse(400, 300, 260, 62);
    p.fill('#8FD3FF');
    p.shape(c => {
      c.moveTo(590, 260);
      c.quadraticCurveTo(640, 255, 655, 290);
      c.lineTo(600, 290);
    });
    [270, 330, 390, 450, 510].forEach(x => p.circle(x, 300, 16));
    p.fill('#4D8DF7');
    p.poly([[340, 320], [260, 480], [330, 480], [450, 320]]);
    p.poly([[165, 320], [110, 390], [160, 390], [225, 325]]);
    p.line([[660, 300], [685, 300]]);
  }),

  page('sailboat', 'Sunny Sailboat', 'Vehicles', '⛵', p => {
    p.sky('#CDEBFF');
    p.sun(670, 110, 48);
    p.open(c => { c.moveTo(110, 120); c.quadraticCurveTo(130, 95, 150, 120); c.quadraticCurveTo(170, 95, 190, 120); });
    p.open(c => { c.moveTo(220, 170); c.quadraticCurveTo(235, 150, 250, 170); c.quadraticCurveTo(265, 150, 280, 170); });
    p.fill('#8B5A3C');
    p.rect(395, 120, 14, 300, 6);
    p.fill('#FF5E5E');
    p.poly([[409, 125], [455, 140], [409, 155]]);
    p.fill('#F5F7FF');
    p.poly([[390, 160], [390, 400], [210, 400]]);
    p.fill('#FF8FB1');
    p.poly([[415, 175], [415, 400], [575, 400]]);
    p.fill('#C68B59');
    p.poly([[170, 420], [630, 420], [565, 500], [235, 500]]);
    p.fill('#CFF4FF');
    [300, 400, 500].forEach(x => p.circle(x, 455, 16));
    p.waves(505, 10, 16, '#7FD3F7');
    p.waves(555, 8, 12, '#4FB8E8');
  }),

  page('school-bus', 'Big School Bus', 'Vehicles', '🚌', p => {
    p.sky('#CDEBFF');
    p.ground(490, 0, '#A7B0BA');
    p.sun(110, 90, 36);
    p.fill('#FFC93C');
    p.rect(100, 200, 590, 240, 34);
    p.fill('#4A4F5A');
    p.rect(100, 330, 590, 30, 0);
    p.fill('#CFF4FF');
    [140, 245, 350].forEach(x => p.rect(x, 230, 85, 75, 12));
    p.rect(465, 230, 75, 190, 10);
    p.line([[502, 230], [502, 420]]);
    p.rect(560, 230, 100, 75, 12);
    p.fill('#C0C7D1');
    p.rect(685, 380, 30, 50, 10);
    p.fill('#FFF3B0');
    p.circle(672, 340, 14);
    p.fill('#FF4B4B');
    p.poly([[60, 300], [78, 282], [100, 282], [100, 340], [78, 340], [60, 322]]);
    p.fill('#4A4F5A');
    [230, 590].forEach(x => {
      p.circle(x, 445, 50);
      p.circle(x, 445, 20);
    });
  }),

  // ---------------------------------------------------------------
  // Sea Life
  // ---------------------------------------------------------------
  page('underwater', 'Sea Turtle & Fish', 'Sea Life', '🐢', p => {
    p.sky('#7FD3F7');
    p.ground(525, 25, '#F7DC9C');
    p.fill('#7BD389');
    // Flippers and head peek out from under the shell
    p.ellipse(450, 150, 75, 28, -0.7);
    p.ellipse(440, 385, 75, 28, 0.7);
    p.ellipse(250, 175, 50, 22, 0.6);
    p.ellipse(250, 370, 50, 22, -0.6);
    p.ellipse(525, 235, 50, 34, 0.2);
    p.dot(545, 225, 7);
    p.smile(538, 238, 12);
    p.fill('#3FA65A');
    p.ellipse(360, 270, 130, 100, -0.2);
    p.clipped(c => c.ellipse(360, 270, 130, 100, -0.2, 0, TAU), () => {
      p.line([[360, 150], [360, 390]]);
      p.line([[220, 270], [500, 270]]);
    });
    p.fill('#8EDB6A');
    p.circle(360, 268, 45);

    p.fill('#FF9F43');
    p.shape(c => {
      c.moveTo(680, 160);
      c.quadraticCurveTo(620, 120, 590, 160);
      c.quadraticCurveTo(620, 200, 680, 160);
      c.lineTo(715, 135);
      c.lineTo(705, 160);
      c.lineTo(715, 185);
    });
    p.dot(615, 155, 5);
    p.fill('#E6F7FF');
    p.circle(560, 145, 12);
    p.circle(580, 105, 16);
    p.circle(600, 65, 10);
  }),

  page('octopus', 'Silly Octopus', 'Sea Life', '🐙', p => {
    p.sky('#7FD3F7');
    p.ground(560, 10, '#F7DC9C');
    for (let i = 0; i < 6; i++) {
      const tilt = (2.5 - i) * 0.2;
      const cx = 400 + (i - 2.5) * 52;
      p.fill('#B38CFF');
      p.ellipse(cx, 410, 26, 118, tilt);
      p.fill('#E3D4FF');
      [40, 80].forEach(t => p.circle(cx - Math.sin(tilt) * t, 410 + Math.cos(tilt) * t, 8));
    }
    p.fill('#B38CFF');
    p.ellipse(400, 230, 135, 125);
    p.fill('#FFFFFF');
    p.circle(350, 225, 34);
    p.circle(450, 225, 34);
    p.dot(355, 230, 14);
    p.dot(445, 230, 14);
    p.smile(400, 270, 30);
    p.fill('#E6F7FF');
    p.circle(330, 140, 12);
    p.circle(460, 130, 16);
    p.circle(650, 200, 20);
    p.circle(690, 140, 14);
    p.circle(130, 300, 18);
  }),

  page('whale', 'Gentle Whale', 'Sea Life', '🐳', p => {
    p.sky('#CDEBFF');
    p.waves(520, 8, 16, '#7FD3F7');
    p.fill('#7FD3F7');
    [[180, 110], [230, 80], [280, 110]].forEach(([x, y]) => {
      p.fill('#5AA9FF');
      p.shape(c => {
        c.moveTo(x, y - 25);
        c.quadraticCurveTo(x + 22, y + 5, x, y + 15);
        c.quadraticCurveTo(x - 22, y + 5, x, y - 25);
      });
    });
    p.shape(c => {
      c.moveTo(120, 330);
      c.bezierCurveTo(110, 220, 280, 180, 420, 210);
      c.bezierCurveTo(520, 230, 580, 280, 620, 300);
      c.lineTo(700, 230);
      c.bezierCurveTo(725, 260, 725, 290, 690, 320);
      c.bezierCurveTo(725, 350, 725, 380, 700, 410);
      c.lineTo(620, 350);
      c.bezierCurveTo(520, 420, 300, 430, 200, 400);
      c.bezierCurveTo(150, 385, 120, 360, 120, 330);
    });
    p.clipped(c => {
      c.moveTo(120, 330);
      c.bezierCurveTo(110, 220, 280, 180, 420, 210);
      c.bezierCurveTo(520, 230, 580, 280, 620, 300);
      c.lineTo(620, 350);
      c.bezierCurveTo(520, 420, 300, 430, 200, 400);
      c.bezierCurveTo(150, 385, 120, 360, 120, 330);
    }, () => {
      p.shape(c => { c.moveTo(100, 345); c.bezierCurveTo(250, 385, 450, 375, 640, 335); c.lineTo(640, 470); c.lineTo(100, 470); }, '#CFE8FF');
    });
    p.fill('#3D8BE0');
    p.ellipse(340, 390, 45, 20, 0.5);
    p.dot(200, 300, 10);
    p.smile(175, 320, 24);
  }),

  page('crab', 'Happy Crab', 'Sea Life', '🦀', p => {
    p.sky('#CDEBFF');
    p.ground(510, 14, '#F7DC9C');
    p.fill('#FFB3C7');
    p.shape(c => {
      c.moveTo(600, 560);
      c.arc(660, 560, 60, Math.PI, 0);
    });
    p.fill('#FF5E5E');
    [[200, 360, 120, 420], [210, 390, 130, 470], [230, 410, 170, 500]].forEach(([x1, y1, x2, y2]) => {
      p.poly([[x1, y1], [x2, y2], [x2 + 14, y2 + 6], [x1 + 20, y1 + 8]]);
      p.poly([[800 - x1, y1], [800 - x2, y2], [800 - x2 - 14, y2 + 6], [800 - x1 - 20, y1 + 8]]);
    });
    p.poly([[285, 320], [205, 270], [220, 255], [300, 300]]);
    p.poly([[515, 320], [595, 270], [580, 255], [500, 300]]);
    p.shape(c => {
      c.moveTo(195, 235);
      c.arc(195, 235, 58, -Math.PI / 2 + 0.55, -Math.PI / 2 - 0.55 + TAU);
    });
    p.shape(c => {
      c.moveTo(605, 235);
      c.arc(605, 235, 58, -Math.PI / 2 + 0.55, -Math.PI / 2 - 0.55 + TAU);
    });
    p.rect(352, 205, 14, 70, 6);
    p.rect(434, 205, 14, 70, 6);
    p.fill('#FFFFFF');
    p.circle(359, 200, 24);
    p.circle(441, 200, 24);
    p.dot(362, 202, 9);
    p.dot(438, 202, 9);
    p.fill('#FF5E5E');
    p.ellipse(400, 360, 155, 92);
    p.smile(400, 360, 40);
    p.fill('#FF9FB0');
    p.circle(320, 340, 12);
    p.circle(480, 340, 12);
  }),

  page('jellyfish', 'Jolly Jellyfish', 'Sea Life', '🎐', p => {
    p.sky('#7FD3F7');
    const jelly = (x, y, s, color) => {
      [-50, -20, 10, 40].forEach((dx, i) => {
        p.open(c => {
          c.moveTo(x + dx * s, y);
          c.bezierCurveTo(x + (dx - 20) * s, y + 60 * s, x + (dx + 25) * s, y + 110 * s, x + (dx + (i % 2 ? 15 : -15)) * s, y + 170 * s);
        });
      });
      p.fill(color);
      p.shape(c => {
        c.moveTo(x - 90 * s, y);
        c.bezierCurveTo(x - 90 * s, y - 140 * s, x + 90 * s, y - 140 * s, x + 90 * s, y);
        for (let i = 0; i < 5; i++) {
          const x0 = x + 90 * s - (i * 36) * s;
          c.quadraticCurveTo(x0 - 18 * s, y + 24 * s, x0 - 36 * s, y);
        }
      });
      p.face(x, y - 50 * s, s);
    };
    jelly(280, 280, 1.3, '#FF8FB1');
    jelly(570, 220, 0.9, '#B38CFF');
    jelly(610, 440, 0.6, '#7FE0D0');
    p.fill('#E6F7FF');
    p.circle(140, 120, 16);
    p.circle(450, 90, 12);
    p.circle(420, 470, 20);
  }),

  page('clownfish', 'Clownfish & Seaweed', 'Sea Life', '🐠', p => {
    p.sky('#7FD3F7');
    p.ground(560, 10, '#F7DC9C');
    p.fill('#3FA65A');
    [[110, 1], [680, -1], [740, 1]].forEach(([x, d]) => {
      p.shape(c => {
        c.moveTo(x - 18, 568);
        c.bezierCurveTo(x - 50 * d, 480, x + 30 * d, 420, x, 300);
        c.bezierCurveTo(x + 50 * d, 420, x - 10 * d, 480, x + 18, 568);
      });
    });
    p.fill('#FF8A2B');
    p.poly([[510, 260], [620, 175], [595, 260], [620, 345]]);
    p.ellipse(380, 175, 50, 30, -0.3);
    p.ellipse(400, 345, 40, 22, 0.4);
    p.ellipse(380, 260, 150, 90);
    p.clipped(c => c.ellipse(380, 260, 150, 90, 0, 0, TAU), () => {
      p.shape(c => { c.moveTo(320, 160); c.bezierCurveTo(350, 220, 350, 300, 320, 360); c.lineTo(370, 360); c.bezierCurveTo(400, 300, 400, 220, 370, 160); }, '#FFFFFF');
      p.shape(c => { c.moveTo(450, 160); c.bezierCurveTo(475, 220, 475, 300, 450, 360); c.lineTo(495, 360); c.bezierCurveTo(520, 300, 520, 220, 495, 160); }, '#FFFFFF');
    });
    p.fill('#FFFFFF');
    p.circle(270, 240, 20);
    p.dot(273, 240, 9);
    p.smile(260, 280, 18);
    p.fill('#E6F7FF');
    p.circle(200, 150, 14);
    p.circle(180, 100, 10);
    p.circle(560, 460, 18);
  }),

  page('starfish', 'Starfish Beach', 'Sea Life', '⭐', p => {
    p.sky('#CDEBFF');
    p.waves(160, 8, 14, '#7FD3F7');
    p.ground(250, 0, '#F7DC9C');
    p.sun(680, 80, 30, 8);
    p.fill('#FFB3C7');
    p.shape(c => {
      c.moveTo(590, 500);
      c.arc(590, 500, 110, Math.PI * 1.08, Math.PI * 1.92);
    });
    p.clipped(c => {
      c.moveTo(590, 500);
      c.arc(590, 500, 110, Math.PI * 1.08, Math.PI * 1.92);
    }, () => {
      [1.25, 1.42, 1.58, 1.75].forEach(a => p.line([[590, 500], [590 + Math.cos(a * Math.PI) * 120, 500 + Math.sin(a * Math.PI) * 120]]));
    });
    p.rect(560, 490, 60, 30, 10);
    p.star(290, 400, 140, 60, 5, '#FF9F43');
    p.face(290, 400, 1.3);
    p.fill('#FFD9A0');
    p.circle(230, 330, 8);
    p.circle(360, 340, 8);
    p.circle(220, 470, 8);
    p.circle(380, 480, 8);
    p.fill('#C0C7D1');
    p.wobble(130, 540, 22, 3, 8);
    p.wobble(470, 300, 18, 3, 8);
  }),

  // ---------------------------------------------------------------
  // Fantasy
  // ---------------------------------------------------------------
  page('castle', 'Magic Castle & Rainbow', 'Fantasy', '🏰', p => {
    p.sky('#CDEBFF');
    [[510, 480, '#FF5E5E'], [480, 450, '#FFD23F'], [450, 420, '#5AA9FF']].forEach(([ro, ri, col]) => p.shape(c => { c.arc(150, 520, ro, Math.PI, TAU); c.arc(150, 520, ri, TAU, Math.PI, true); }, col));
    p.cloud(660, 470, 0.9);

    p.fill('#E3D4FF');
    p.rect(300, 330, 200, 170);
    p.rect(220, 260, 80, 240);
    p.fill('#B38CFF');
    p.poly([[210, 260], [260, 160], [310, 260]]);
    p.fill('#E3D4FF');
    p.rect(500, 260, 80, 240);
    p.fill('#B38CFF');
    p.poly([[490, 260], [540, 160], [590, 260]]);
    p.line([[400, 110], [400, 60]]);
    p.fill('#FF5E5E');
    p.poly([[400, 60], [435, 75], [400, 90]]);
    p.fill('#E3D4FF');
    p.rect(360, 210, 80, 120);
    p.fill('#B38CFF');
    p.poly([[350, 210], [400, 110], [450, 210]]);

    p.fill('#B07A4F');
    p.shape(c => { c.arc(400, 440, 40, Math.PI, 0); c.lineTo(440, 500); c.lineTo(360, 500); });
    p.fill('#FFE066');
    p.shape(c => { c.arc(260, 340, 16, Math.PI, 0); c.lineTo(276, 370); c.lineTo(244, 370); });
    p.shape(c => { c.arc(540, 340, 16, Math.PI, 0); c.lineTo(556, 370); c.lineTo(524, 370); });
    p.ground(520, 6, '#8EDB6A');
  }),

  page('unicorn', 'Sparkle Unicorn', 'Fantasy', '🦄', p => {
    p.sky('#CDEBFF');
    p.star(130, 120, 34);
    p.star(680, 110, 26);
    p.star(700, 420, 30);
    p.heart(140, 400, 0.9);
    p.fill('#FFF4FB');
    p.poly([[410, 210], [395, 135], [445, 195]]);
    p.shape(c => {
      c.moveTo(300, 540);
      c.bezierCurveTo(290, 420, 300, 320, 360, 250);
      c.bezierCurveTo(390, 210, 430, 190, 470, 190);
      c.bezierCurveTo(520, 195, 560, 230, 600, 280);
      c.bezierCurveTo(625, 310, 620, 345, 590, 350);
      c.bezierCurveTo(550, 355, 510, 330, 480, 330);
      c.bezierCurveTo(460, 380, 470, 450, 500, 540);
    });
    [[335, 235, 34], [305, 295, 38], [290, 365, 38], [285, 435, 36], [292, 500, 32]].forEach(([x, y, r], i) => {
      p.fill(['#FF8FB1', '#FFB86B', '#FFE066', '#7FE0D0', '#B38CFF'][i]);
      p.circle(x, y, r);
    });
    p.fill('#FFD23F');
    p.poly([[455, 198], [505, 85], [492, 205]]);
    p.clipped(c => { c.moveTo(455, 198); c.lineTo(505, 85); c.lineTo(492, 205); }, () => {
      [170, 140, 110].forEach(y => p.line([[440, y + 20], [520, y - 10]]));
    });
    p.open(c => c.arc(500, 250, 16, 0.1 * Math.PI, 0.9 * Math.PI));
    p.line([[488, 262], [480, 275]]);
    p.line([[500, 266], [500, 280]]);
    p.line([[512, 262], [520, 275]]);
    p.dot(590, 318, 6);
    p.smile(560, 325, 14);
  }),

  page('dragon', 'Friendly Dragon', 'Fantasy', '🐉', p => {
    p.sky('#CDEBFF');
    p.ground(525, 8, '#8EDB6A');
    p.fill('#5ED67A');
    p.shape(c => {
      c.moveTo(480, 450);
      c.bezierCurveTo(600, 480, 650, 420, 640, 360);
      c.lineTo(665, 345);
      c.lineTo(625, 330);
      c.lineTo(620, 360);
      c.bezierCurveTo(620, 420, 580, 440, 490, 410);
    });
    p.fill('#B38CFF');
    p.poly([[310, 330], [150, 220], [175, 300], [140, 330], [185, 375], [305, 400]]);
    p.poly([[490, 330], [650, 220], [625, 300], [660, 330], [615, 375], [495, 400]]);
    p.fill('#5ED67A');
    p.ellipse(400, 385, 110, 120);
    p.fill('#FFE066');
    p.ellipse(400, 405, 65, 88);
    [370, 400, 430, 460].forEach(y => p.line([[350, y], [450, y]]));
    p.fill('#5ED67A');
    p.ellipse(340, 505, 45, 22);
    p.ellipse(460, 505, 45, 22);
    p.fill('#FFF4DE');
    p.poly([[345, 160], [320, 90], [375, 140]]);
    p.poly([[455, 160], [480, 90], [425, 140]]);
    p.fill('#5ED67A');
    p.circle(400, 210, 85);
    p.fill('#8EE6A0');
    p.ellipse(400, 252, 52, 32);
    p.dot(382, 248, 6);
    p.dot(418, 248, 6);
    p.dot(365, 195, 12);
    p.dot(435, 195, 12);
    p.smile(400, 262, 24);
  }),

  page('mushroom-house', 'Fairy Mushroom House', 'Fantasy', '🍄', p => {
    p.sky('#CDEBFF');
    p.ground(520, 10, '#8EDB6A');
    p.sun(690, 90, 34, 8);
    p.flower(110, 470, 30);
    p.flower(690, 470, 30);
    p.line([[110, 485], [110, 520]]);
    p.line([[690, 485], [690, 520]]);
    p.fill('#FFF1D6');
    p.rect(280, 290, 240, 230, 30);
    p.fill('#FF5E5E');
    p.shape(c => {
      c.moveTo(160, 300);
      c.bezierCurveTo(160, 110, 640, 110, 640, 300);
    });
    p.fill('#FFFFFF');
    p.circle(260, 240, 25);
    p.circle(380, 190, 30);
    p.circle(500, 220, 22);
    p.circle(570, 270, 14);
    p.fill('#B07A4F');
    p.shape(c => { c.arc(400, 440, 42, Math.PI, 0); c.lineTo(442, 520); c.lineTo(358, 520); });
    p.dot(428, 470, 6);
    p.fill('#8FD3FF');
    p.circle(318, 370, 26);
    p.circle(482, 370, 26);
    p.line([[292, 370], [344, 370]]);
    p.line([[318, 344], [318, 396]]);
    p.line([[456, 370], [508, 370]]);
    p.line([[482, 344], [482, 396]]);
  }),

  page('crown', 'Royal Crown', 'Fantasy', '👑', p => {
    p.sky('#EFE3FF');
    p.fill('#FF5E7E');
    p.ellipse(400, 505, 270, 50);
    p.fill('#FFD23F');
    p.poly([[200, 430], [180, 200], [290, 310], [400, 160], [510, 310], [620, 200], [600, 430]]);
    p.fill('#F5B400');
    p.rect(195, 410, 410, 72, 14);
    p.fill('#FF8FB1');
    p.circle(180, 190, 20);
    p.circle(400, 150, 22);
    p.circle(620, 190, 20);
    p.fill('#5AA9FF');
    p.poly([[400, 420], [430, 446], [400, 472], [370, 446]]);
    p.fill('#5ED67A');
    p.circle(290, 446, 16);
    p.circle(510, 446, 16);
    p.heart(400, 320, 0.6);
    p.star(110, 110, 30);
    p.star(690, 120, 26);
    p.star(700, 360, 18);
    p.star(100, 340, 18);
  }),

  page('rainbow', 'Rainbow & Clouds', 'Fantasy', '🌈', p => {
    p.sky('#CDEBFF');
    p.sun(400, 110, 40, 12);
    [[320, '#FF5E5E'], [270, '#FF9F43'], [220, '#FFD23F'], [170, '#5ED67A'], [120, '#5AA9FF']].forEach(([r, col]) => {
      p.shape(c => { c.arc(400, 470, r, Math.PI, TAU); c.arc(400, 470, r - 50, TAU, Math.PI, true); }, col);
    });
    p.cloud(130, 470, 1.15);
    p.cloud(670, 470, 1.15);
    p.heart(400, 420, 0.7);
    p.star(110, 120, 22);
    p.star(690, 130, 22);
  }),

  // ---------------------------------------------------------------
  // Space
  // ---------------------------------------------------------------
  page('space', 'Rocket in Space', 'Space', '🚀', (p, ctx) => {
    p.sky('#3D4A9E');
    p.fill('#FFB86B');
    p.circle(170, 160, 65);
    p.open(c => c.ellipse(170, 160, 110, 30, -Math.PI / 6, 0, TAU));

    p.fill('#E0E4EA');
    p.circle(650, 440, 75);
    p.fill('#C0C7D1');
    p.circle(630, 410, 18);
    p.circle(670, 460, 24);
    p.circle(620, 470, 12);

    p.star(350, 90, 28, 14);
    p.star(660, 120, 24, 12);
    p.star(110, 440, 30, 15);
    p.star(220, 520, 20, 10);

    ctx.save();
    ctx.translate(410, 300);
    ctx.rotate(Math.PI / 4);
    p.fill('#FF9F43');
    p.poly([[-40, 125], [-50, 200], [-15, 160], [0, 220], [15, 160], [50, 200], [40, 125]]);
    p.fill('#FF5E5E');
    p.poly([[-65, 70], [-120, 150], [-60, 130]]);
    p.poly([[65, 70], [120, 150], [60, 130]]);
    p.fill('#F2F6FF');
    p.shape(c => {
      c.moveTo(0, -180);
      c.bezierCurveTo(70, -100, 75, 60, 65, 120);
      c.lineTo(-65, 120);
      c.bezierCurveTo(-75, 60, -70, -100, 0, -180);
    });
    p.open(c => { c.moveTo(-52, -80); c.quadraticCurveTo(0, -68, 52, -80); });
    p.fill('#5AA9FF');
    p.circle(0, 0, 40);
    p.fill('#CFF4FF');
    p.circle(0, 0, 26);
    ctx.restore();
  }),

  page('astronaut', 'Brave Astronaut', 'Space', '👩‍🚀', p => {
    p.sky('#3D4A9E');
    p.star(110, 100, 24);
    p.star(690, 90, 20);
    p.star(120, 470, 18);
    p.fill('#7FE0D0');
    p.circle(670, 460, 70);
    p.open(c => c.ellipse(670, 460, 110, 24, -0.3, 0, TAU));
    p.fill('#C0C7D1');
    p.rect(290, 300, 220, 140, 24);
    p.fill('#F2F6FF');
    p.ellipse(280, 350, 36, 72, 0.4);
    p.ellipse(520, 350, 36, 72, -0.4);
    p.fill('#FF9F43');
    p.circle(250, 410, 26);
    p.circle(550, 410, 26);
    p.fill('#F2F6FF');
    p.rect(330, 440, 62, 85, 22);
    p.rect(408, 440, 62, 85, 22);
    p.fill('#8A93A3');
    p.ellipse(355, 530, 42, 20);
    p.ellipse(445, 530, 42, 20);
    p.fill('#F2F6FF');
    p.rect(310, 280, 180, 180, 40);
    p.fill('#5AA9FF');
    p.rect(352, 320, 96, 64, 12);
    p.fill('#FF5E5E');
    p.circle(378, 352, 12);
    p.circle(422, 352, 12);
    p.fill('#F2F6FF');
    p.circle(400, 190, 98);
    p.fill('#FFD8B5');
    p.ellipse(400, 195, 68, 52);
    p.face(400, 190, 1);
  }),

  page('ufo', 'Alien Flying Saucer', 'Space', '🛸', p => {
    p.sky('#3D4A9E');
    [[100, 90, 24], [700, 100, 20], [160, 300, 16], [660, 280, 18]].forEach(([x, y, r]) => p.star(x, y, r));
    p.fill('#FFF3B0');
    p.poly([[320, 370], [480, 370], [580, 560], [220, 560]]);
    p.fill('#CFF4FF');
    p.shape(c => c.arc(400, 300, 115, Math.PI, 0));
    p.line([[375, 215], [355, 175]]);
    p.line([[425, 215], [445, 175]]);
    p.fill('#FF5E5E');
    p.circle(352, 168, 12);
    p.circle(448, 168, 12);
    p.fill('#7BD389');
    p.ellipse(400, 265, 52, 56);
    p.fill('#2D3142');
    p.ellipse(378, 255, 14, 20, 0.3);
    p.ellipse(422, 255, 14, 20, -0.3);
    p.smile(400, 280, 16);
    p.fill('#B8C0CC');
    p.ellipse(400, 320, 240, 62);
    p.fill('#8A93A3');
    p.ellipse(400, 330, 150, 22);
    p.fill('#FFD23F');
    [210, 290, 510, 590].forEach(x => p.circle(x, 330, 14));
  }),

  page('solar-system', 'Planet Parade', 'Space', '🪐', p => {
    p.sky('#3D4A9E');
    p.star(300, 100, 18);
    p.star(560, 90, 22);
    p.star(700, 480, 18);
    p.star(260, 500, 16);
    p.sun(130, 300, 75, 12);
    p.fill('#C0C7D1');
    p.circle(270, 300, 24);
    p.fill('#5AA9FF');
    p.circle(360, 290, 34);
    p.open(c => { c.arc(345, 280, 10, 0, TAU); });
    p.fill('#FFB86B');
    p.circle(470, 300, 42);
    p.open(c => c.ellipse(470, 300, 72, 18, -0.3, 0, TAU));
    p.fill('#E8B878');
    p.circle(610, 290, 58);
    p.clipped(c => c.arc(610, 290, 58, 0, TAU), () => {
      [270, 300].forEach(y => p.line([[540, y], [680, y]]));
    });
    p.fill('#FF7A45');
    p.ellipse(630, 310, 16, 9);
    p.fill('#7FE0D0');
    p.circle(725, 180, 26);
    p.fill('#FFF3B0');
    p.shape(c => {
      c.moveTo(500, 470);
      c.lineTo(400, 430);
      c.lineTo(495, 445);
    });
    p.fill('#FFD23F');
    p.circle(510, 462, 18);
  }),

  page('robot', 'Beep Boop Robot', 'Space', '🤖', p => {
    p.sky('#3D4A9E');
    p.ground(545, 0, '#8A93A3');
    p.star(110, 100, 24);
    p.star(690, 110, 22);
    p.line([[400, 120], [400, 80]]);
    p.fill('#FF5E5E');
    p.circle(400, 70, 16);
    p.fill('#C0C7D1');
    p.rect(305, 120, 190, 145, 26);
    p.fill('#FFE066');
    p.circle(355, 180, 24);
    p.circle(445, 180, 24);
    p.dot(355, 180, 9);
    p.dot(445, 180, 9);
    p.fill('#FFFFFF');
    p.rect(350, 222, 100, 26, 8);
    [375, 400, 425].forEach(x => p.line([[x, 222], [x, 248]]));
    p.fill('#5AA9FF');
    p.rect(285, 175, 20, 40, 6);
    p.rect(495, 175, 20, 40, 6);
    p.fill('#8A93A3');
    p.rect(375, 265, 50, 25, 4);
    p.fill('#5AA9FF');
    p.rect(195, 300, 60, 150, 26);
    p.rect(545, 300, 60, 150, 26);
    p.fill('#8A93A3');
    p.shape(c => c.arc(225, 470, 30, 0.2 * Math.PI, 1.8 * Math.PI, true));
    p.shape(c => c.arc(575, 470, 30, 1.2 * Math.PI, 0.8 * Math.PI, true));
    p.fill('#5AA9FF');
    p.rect(330, 450, 50, 70, 10);
    p.rect(420, 450, 50, 70, 10);
    p.fill('#8A93A3');
    p.rect(310, 515, 80, 30, 12);
    p.rect(410, 515, 80, 30, 12);
    p.fill('#C0C7D1');
    p.rect(265, 290, 270, 175, 30);
    p.heart(400, 370, 0.8);
    p.fill('#5ED67A');
    p.circle(310, 330, 14);
    p.circle(490, 330, 14);
    p.fill('#8A93A3');
    p.rect(300, 420, 60, 20, 6);
    p.rect(440, 420, 60, 20, 6);
  }),

  page('moon', 'Sleepy Moon & Stars', 'Space', '🌙', p => {
    p.sky('#3D4A9E');
    [[100, 100, 30], [690, 110, 26], [120, 470, 24], [680, 460, 32], [600, 260, 16], [200, 280, 18]].forEach(([x, y, r]) => p.star(x, y, r));
    p.cloud(250, 520, 0.8);
    p.cloud(560, 520, 0.8);
    p.fill('#FFF3B0');
    p.circle(400, 290, 170);
    p.fill('#F5D76E');
    p.circle(330, 190, 22);
    p.circle(490, 210, 16);
    p.circle(480, 400, 26);
    p.circle(310, 390, 14);
    p.open(c => c.arc(345, 280, 22, 0.1 * Math.PI, 0.9 * Math.PI));
    p.open(c => c.arc(455, 280, 22, 0.1 * Math.PI, 0.9 * Math.PI));
    p.smile(400, 320, 30);
    p.fill('#FFB3C7');
    p.ellipse(310, 330, 22, 13);
    p.ellipse(490, 330, 22, 13);
  }),

  // ---------------------------------------------------------------
  // Food
  // ---------------------------------------------------------------
  page('cupcake', 'Sprinkle Cupcake', 'Food', '🧁', p => {
    p.sky('#FFF1F7');
    p.fill('#E3F2FF');
    p.ellipse(400, 525, 230, 28);
    const wrapper = c => {
      c.moveTo(260, 340);
      c.lineTo(540, 340);
      c.lineTo(500, 520);
      c.lineTo(300, 520);
    };
    p.fill('#5AA9FF');
    p.shape(wrapper);
    p.clipped(wrapper, () => {
      [310, 360, 410, 460, 510].forEach(x => p.line([[x - 10, 330], [x - 10 + (x - 410) * -0.15, 530]]));
    });
    p.fill('#FF8FB1');
    p.shape(c => {
      c.moveTo(240, 350);
      c.bezierCurveTo(195, 300, 250, 250, 300, 262);
      c.bezierCurveTo(290, 200, 360, 180, 400, 205);
      c.bezierCurveTo(440, 180, 515, 200, 500, 262);
      c.bezierCurveTo(550, 250, 605, 300, 560, 350);
    });
    p.open(c => { c.moveTo(400, 150); c.quadraticCurveTo(410, 110, 440, 95); });
    p.fill('#FF4B4B');
    p.circle(400, 168, 30);
    [[300, 300, 0.5], [350, 250, -0.6], [430, 240, 0.4], [480, 295, -0.3], [400, 300, 1.2], [520, 320, 0.8], [280, 330, -0.8]].forEach(([x, y, a], i) => p.ellipse(x, y, 14, 6, a, SPRINKLES[i % SPRINKLES.length]));
    p.face(400, 420, 1.2);
  }),

  page('ice-cream', 'Double Scoop Cone', 'Food', '🍦', p => {
    p.sky('#FFF1F7');
    const cone = c => { c.moveTo(300, 310); c.lineTo(500, 310); c.lineTo(400, 560); };
    p.fill('#E8B878');
    p.shape(cone);
    p.clipped(cone, () => {
      for (let i = -4; i <= 4; i++) {
        p.line([[300 + i * 50, 300], [450 + i * 50, 580]]);
        p.line([[500 + i * 50, 300], [350 + i * 50, 580]]);
      }
    });
    p.fill('#FF8FB1');
    p.shape(c => {
      c.moveTo(310, 260);
      c.bezierCurveTo(300, 140, 500, 140, 490, 260);
      c.quadraticCurveTo(500, 300, 470, 300);
      c.quadraticCurveTo(460, 345, 440, 300);
      c.quadraticCurveTo(410, 300, 400, 330);
      c.quadraticCurveTo(390, 300, 360, 300);
      c.quadraticCurveTo(340, 340, 330, 300);
      c.quadraticCurveTo(300, 300, 310, 260);
    });
    p.face(400, 250, 1);
    p.fill('#FFF1D6');
    p.circle(400, 150, 72);
    p.face(400, 150, 0.9);
    p.open(c => { c.moveTo(400, 65); c.quadraticCurveTo(410, 35, 435, 28); });
    p.fill('#FF4B4B');
    p.circle(400, 75, 22);
    p.star(150, 150, 24);
    p.star(650, 200, 20);
  }),

  page('pizza', 'Pizza Party Slice', 'Food', '🍕', p => {
    p.sky('#FFF1D6');
    p.fill('#FFD23F');
    p.shape(c => {
      c.moveTo(225, 185);
      c.quadraticCurveTo(420, 160, 620, 230);
      c.lineTo(390, 550);
    });
    p.fill('#E8A84E');
    p.shape(c => {
      c.moveTo(195, 140);
      c.quadraticCurveTo(420, 105, 650, 190);
      c.quadraticCurveTo(660, 225, 620, 230);
      c.quadraticCurveTo(420, 160, 225, 185);
      c.quadraticCurveTo(185, 175, 195, 140);
    });
    p.fill('#E8453C');
    p.circle(350, 250, 32);
    p.circle(470, 280, 28);
    p.circle(390, 380, 30);
    p.fill('#E6D3C0');
    p.shape(c => { c.arc(500, 220, 22, Math.PI, 0); c.lineTo(510, 222); c.lineTo(510, 245); c.lineTo(490, 245); c.lineTo(490, 222); });
    p.fill('#4A4F5A');
    p.circle(420, 460, 14);
    p.fill('#FFD23F');
    p.circle(420, 460, 5);
    p.fill('#4A4F5A');
    p.circle(300, 300, 12);
    p.fill('#FFD23F');
    p.circle(300, 300, 4);
    p.fill('#FFD23F');
    p.shape(c => {
      c.moveTo(450, 410);
      c.lineTo(470, 410);
      c.quadraticCurveTo(475, 450, 460, 460);
      c.quadraticCurveTo(445, 450, 450, 410);
    });
  }),

  page('donut', 'Frosted Donut', 'Food', '🍩', p => {
    p.sky('#FFF1F7');
    p.fill('#E3F2FF');
    p.ellipse(400, 520, 260, 34);
    p.fill('#E8B878');
    p.circle(400, 300, 190);
    p.fill('#FF8FB1');
    p.wobble(400, 290, 160, 12, 9);
    p.fill('#E8B878');
    p.circle(400, 290, 80);
    p.fill('#FFF1F7');
    p.circle(400, 290, 58);
    [[290, 220, 0.4], [520, 210, -0.5], [270, 340, -0.8], [530, 360, 0.9], [400, 410, 0.2], [340, 400, 1.3], [470, 180, 1.1], [330, 170, -1.2], [560, 280, 0.1], [250, 280, 1.5]].forEach(([x, y, a], i) => p.ellipse(x, y, 16, 6, a, SPRINKLES[i % SPRINKLES.length]));
    p.face(400, 430, 0.9);
  }),

  page('burger', 'Yummy Burger', 'Food', '🍔', p => {
    p.sky('#FFF1D6');
    p.fill('#E3F2FF');
    p.ellipse(400, 495, 290, 34);
    p.fill('#E8A84E');
    p.rect(205, 400, 390, 75, 32);
    p.fill('#8B5A3C');
    p.rect(190, 340, 420, 55, 27);
    p.fill('#FFD23F');
    p.poly([[195, 330], [605, 330], [590, 350], [560, 380], [530, 350], [450, 350], [420, 385], [390, 350], [300, 350], [270, 380], [240, 350], [210, 350]]);
    p.fill('#FF5E5E');
    p.rect(210, 310, 380, 28, 14);
    p.fill('#5ED67A');
    p.shape(c => {
      c.moveTo(185, 290);
      for (let i = 0; i < 10; i++) c.quadraticCurveTo(206 + i * 43, i % 2 ? 330 : 270, 228 + i * 43, 300);
      c.lineTo(615, 290);
      c.lineTo(615, 300);
    });
    p.fill('#E8A84E');
    p.shape(c => {
      c.moveTo(195, 290);
      c.bezierCurveTo(195, 110, 605, 110, 605, 290);
    });
    p.fill('#FFF4DE');
    [[300, 200, 0.4], [360, 170, -0.3], [440, 168, 0.3], [500, 200, -0.4], [400, 205, 0]].forEach(([x, y, a]) => p.ellipse(x, y, 12, 6, a));
    p.face(400, 245, 1.1);
  }),

  page('fruit-friends', 'Fruit Friends', 'Food', '🍎', p => {
    p.sky('#CDEBFF');
    p.ground(540, 0, '#C68B59');
    p.fill('#FFE066');
    p.shape(c => {
      c.moveTo(450, 140);
      c.bezierCurveTo(430, 300, 530, 420, 700, 380);
      c.quadraticCurveTo(715, 362, 700, 350);
      c.bezierCurveTo(580, 350, 500, 290, 485, 140);
    });
    p.fill('#8B5A3C');
    p.rect(455, 120, 28, 30, 6);
    p.face(600, 330, 0.8);
    p.rect(240, 165, 18, 50, 6);
    p.fill('#5ED67A');
    p.ellipse(290, 175, 38, 16, -0.4);
    p.fill('#FF4B4B');
    p.shape(c => {
      c.moveTo(250, 220);
      c.bezierCurveTo(170, 170, 90, 260, 130, 370);
      c.bezierCurveTo(160, 450, 230, 460, 250, 430);
      c.bezierCurveTo(270, 460, 340, 450, 370, 370);
      c.bezierCurveTo(410, 260, 330, 170, 250, 220);
    });
    p.face(250, 320, 1.2);
    p.fill('#3FA65A');
    p.poly([[405, 400], [380, 370], [420, 385], [440, 360], [455, 390], [490, 375], [470, 405]]);
    p.fill('#FF5E7E');
    p.shape(c => {
      c.moveTo(380, 405);
      c.bezierCurveTo(370, 470, 420, 530, 440, 535);
      c.bezierCurveTo(460, 530, 510, 470, 500, 405);
    });
    [[410, 430], [440, 450], [470, 430], [425, 490], [455, 490]].forEach(([x, y]) => p.dot(x, y, 4));
  }),

  // ---------------------------------------------------------------
  // Nature
  // ---------------------------------------------------------------
  page('butterfly', 'Beautiful Butterfly', 'Nature', '🦋', p => {
    p.sky('#CDEBFF');
    p.ground(555, 8, '#8EDB6A');
    p.line([[120, 555], [120, 470]]);
    p.flower(120, 450, 38);
    p.line([[680, 555], [680, 470]]);
    p.flower(680, 450, 38, 8);
    const wings = () => {
      p.fill('#FF9F43');
      p.shape(c => {
        c.moveTo(392, 330);
        c.bezierCurveTo(300, 320, 180, 380, 230, 455);
        c.bezierCurveTo(280, 505, 370, 425, 392, 350);
      });
      p.fill('#FFE066');
      p.circle(280, 420, 24);
      p.fill('#B38CFF');
      p.shape(c => {
        c.moveTo(392, 270);
        c.bezierCurveTo(300, 100, 120, 120, 150, 240);
        c.bezierCurveTo(170, 310, 300, 310, 392, 300);
      });
      p.fill('#FF8FB1');
      p.circle(250, 220, 40);
      p.circle(330, 270, 16);
      p.circle(200, 270, 14);
    };
    wings();
    p.mirror(wings);
    p.fill('#5A4A6E');
    p.ellipse(400, 320, 20, 120);
    p.circle(400, 182, 30);
    p.open(c => { c.moveTo(390, 158); c.quadraticCurveTo(370, 110, 340, 95); });
    p.open(c => { c.moveTo(410, 158); c.quadraticCurveTo(430, 110, 460, 95); });
    p.circle(335, 92, 9);
    p.circle(465, 92, 9);
    p.dot(390, 178, 5);
    p.dot(410, 178, 5);
  }),

  page('garden', 'Flower Garden', 'Nature', '🌻', p => {
    p.sky('#CDEBFF');
    p.sun(690, 100, 40);
    p.cloud(150, 100, 0.7);
    p.ground(520, 10, '#8EDB6A');
    p.fill('#3FA65A');
    p.rect(392, 300, 16, 222, 6);
    p.ellipse(350, 420, 45, 18, 0.5);
    p.ellipse(450, 390, 45, 18, -0.5);
    p.flower(400, 240, 95, 12, '#FFD23F', '#B07A4F');
    p.face(400, 240, 1);
    [[170, 380], [620, 380]].forEach(([x, y]) => {
      p.line([[x, y], [x, 522]]);
      p.fill('#3FA65A');
      p.ellipse(x + 25, y + 70, 28, 12, -0.5);
      p.fill('#FF5E7E');
      p.shape(c => {
        c.moveTo(x - 38, y);
        c.lineTo(x - 38, y - 55);
        c.lineTo(x - 18, y - 32);
        c.lineTo(x, y - 60);
        c.lineTo(x + 18, y - 32);
        c.lineTo(x + 38, y - 55);
        c.lineTo(x + 38, y);
        c.quadraticCurveTo(x, y + 42, x - 38, y);
      });
    });
    [[80, 500], [270, 490], [530, 495], [720, 500]].forEach(([x, y], i) => p.flower(x, y, 26, 5, ['#FF8FB1', '#B38CFF', '#FFFFFF', '#FF9F43'][i]));
  }),

  page('apple-tree', 'Apple Tree', 'Nature', '🌳', p => {
    p.sky('#CDEBFF');
    p.sun(690, 90, 36);
    p.ground(540, 10, '#8EDB6A');
    p.fill('#9B6B43');
    p.shape(c => {
      c.moveTo(360, 545);
      c.bezierCurveTo(372, 450, 372, 380, 345, 320);
      c.lineTo(455, 320);
      c.bezierCurveTo(430, 380, 430, 450, 442, 545);
    });
    p.open(c => { c.moveTo(395, 330); c.quadraticCurveTo(400, 380, 380, 420); });
    p.fill('#5ED67A');
    p.scallop(400, 210, 170, 12, 22);
    p.fill('#FF4B4B');
    [[310, 170], [400, 130], [490, 180], [350, 260], [460, 270], [540, 230], [260, 240]].forEach(([x, y]) => {
      p.circle(x, y, 22);
      p.line([[x, y - 22], [x + 5, y - 34]]);
    });
    p.circle(560, 520, 22);
    p.fill('#C68B59');
    p.shape(c => {
      c.moveTo(180, 470);
      c.lineTo(290, 470);
      c.lineTo(275, 540);
      c.lineTo(195, 540);
    });
    p.open(c => c.arc(235, 470, 45, Math.PI, 0));
    p.fill('#FF4B4B');
    p.circle(215, 455, 20);
    p.circle(255, 455, 20);
  }),

  page('mountains', 'Mountain Sunrise', 'Nature', '⛰️', p => {
    p.sky('#FFE1C4');
    p.sun(400, 200, 55, 12);
    p.cloud(150, 110, 0.7);
    p.cloud(660, 100, 0.6);
    const cap = (px, py, lx, rx, base, depth) => {
      const t = depth / (base - py);
      const xl = px - (px - lx) * t;
      const xr = px + (rx - px) * t;
      const y = py + depth;
      p.poly([[px, py], [xr, y], [xr - (xr - px) * 0.35, y - 15], [px + 10, y + 10], [px - (px - xl) * 0.4, y - 15], [xl, y]]);
    };
    p.fill('#8A93C9');
    p.poly([[340, 520], [580, 180], [788, 470], [788, 520]]);
    p.fill('#FFFFFF');
    cap(580, 180, 340, 788, 520, 80);
    p.fill('#6F7DB8');
    p.poly([[12, 520], [12, 420], [220, 220], [480, 520]]);
    p.fill('#FFFFFF');
    cap(220, 220, -88, 520, 520, 70);
    p.ground(520, 0, '#8EDB6A');
    p.fill('#7FD3F7');
    p.ellipse(560, 555, 150, 22);
    [[90, 500], [140, 515], [690, 505]].forEach(([x, y]) => {
      p.fill('#8B5A3C');
      p.rect(x - 8, y, 16, 30, 4);
      p.fill('#3FA65A');
      p.poly([[x - 35, y], [x, y - 70], [x + 35, y]]);
    });
  }),

  page('snail', 'Slow & Steady Snail', 'Nature', '🐌', p => {
    p.sky('#CDEBFF');
    p.ground(470, 0, '#8EDB6A');
    p.fill('#FFF1D6');
    p.rect(645, 380, 40, 90, 12);
    p.fill('#FF5E5E');
    p.shape(c => { c.moveTo(600, 390); c.bezierCurveTo(600, 300, 730, 300, 730, 390); });
    p.fill('#FFFFFF');
    p.circle(640, 350, 10);
    p.circle(690, 345, 14);
    p.line([[205, 340], [180, 260]]);
    p.line([[235, 340], [250, 260]]);
    p.fill('#FFFFFF');
    p.circle(178, 250, 14);
    p.circle(252, 250, 14);
    p.dot(180, 250, 6);
    p.dot(250, 250, 6);
    p.fill('#B6E3A0');
    p.shape(c => {
      c.moveTo(150, 455);
      c.bezierCurveTo(150, 330, 250, 320, 265, 400);
      c.lineTo(540, 420);
      c.bezierCurveTo(600, 430, 620, 455, 590, 465);
      c.lineTo(170, 465);
      c.quadraticCurveTo(150, 465, 150, 455);
    });
    p.smile(205, 390, 22);
    p.fill('#FF9F43');
    p.circle(420, 320, 115);
    p.open(c => {
      for (let i = 0; i <= 80; i++) {
        const a = i * 0.18;
        const r = 8 + i * 1.15;
        c.lineTo(420 + Math.cos(a) * r, 320 + Math.sin(a) * r);
      }
    });
  }),

  page('ladybug', 'Ladybug on a Leaf', 'Nature', '🐞', p => {
    p.sky('#CDEBFF');
    p.fill('#5ED67A');
    p.shape(c => {
      c.moveTo(70, 470);
      c.bezierCurveTo(250, 150, 600, 100, 730, 200);
      c.bezierCurveTo(650, 410, 350, 530, 70, 470);
    });
    p.clipped(c => {
      c.moveTo(70, 470);
      c.bezierCurveTo(250, 150, 600, 100, 730, 200);
      c.bezierCurveTo(650, 410, 350, 530, 70, 470);
    }, () => {
      p.open(c => { c.moveTo(70, 470); c.quadraticCurveTo(400, 360, 730, 200); });
      [[180, 420, 170, 300], [300, 380, 320, 240], [560, 290, 560, 170], [200, 425, 260, 520], [380, 360, 460, 500], [620, 260, 680, 360]].forEach(([x1, y1, x2, y2]) => p.line([[x1, y1], [x2, y2]]));
    });
    p.flower(670, 470, 40, 5);
    [250, 300, 350].forEach(y => {
      p.line([[400, y], [310, y + 20]]);
      p.line([[460, y], [550, y + 20]]);
    });
    p.line([[410, 165], [385, 120]]);
    p.line([[450, 165], [475, 120]]);
    p.fill('#2D3142');
    p.circle(383, 114, 9);
    p.circle(477, 114, 9);
    p.circle(430, 200, 45);
    p.fill('#FFFFFF');
    p.circle(412, 190, 10);
    p.circle(448, 190, 10);
    p.fill('#FF4B4B');
    p.circle(430, 310, 100);
    p.line([[430, 210], [430, 410]]);
    p.fill('#2D3142');
    [[380, 270, 20], [480, 270, 20], [370, 340, 16], [490, 340, 16], [405, 385, 12], [455, 385, 12]].forEach(([x, y, r]) => p.circle(x, y, r));
  })
];

// Helper: Converts any uploaded photo or picture into high-contrast coloring line art!
function convertImageToColoringOutline(imageElement, targetWidth, targetHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // Draw scaled and centered with aspect ratio preserved
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const imgAspect = imageElement.width / imageElement.height;
  const canvasAspect = targetWidth / targetHeight;
  let drawW, drawH, drawX, drawY;

  if (imgAspect > canvasAspect) {
    drawW = targetWidth;
    drawH = targetWidth / imgAspect;
    drawX = 0;
    drawY = (targetHeight - drawH) / 2;
  } else {
    drawH = targetHeight;
    drawW = targetHeight * imgAspect;
    drawX = (targetWidth - drawW) / 2;
    drawY = 0;
  }

  ctx.drawImage(imageElement, drawX, drawY, drawW, drawH);

  // Get image data for edge detection filter
  const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const data = imgData.data;
  const w = targetWidth;
  const h = targetHeight;

  // Convert to grayscale luminance
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < data.length; i += 4) {
    gray[i >> 2] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
  }

  // Sobel Edge Detection
  const edges = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      // Sobel horizontal & vertical gradients
      const gx =
        -gray[idx - w - 1] + gray[idx - w + 1] +
        -2 * gray[idx - 1] + 2 * gray[idx + 1] +
        -gray[idx + w - 1] + gray[idx + w + 1];

      const gy =
        -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1] +
        gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];

      const mag = Math.sqrt(gx * gx + gy * gy);
      edges[idx] = mag > 45 ? 255 : 0; // Threshold for bold line art
    }
  }

  // Morphological dilation (1-pixel dilation) to thicken borders for kid coloring
  const dilated = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (
        edges[idx] === 255 ||
        edges[idx - 1] === 255 ||
        edges[idx + 1] === 255 ||
        edges[idx - w] === 255 ||
        edges[idx + w] === 255
      ) {
        dilated[idx] = 255;
      }
    }
  }

  // Write back inverted edges: 0 (black outline), 255 (clean white paper)
  for (let i = 0; i < dilated.length; i++) {
    const px = i * 4;
    const isEdge = dilated[i] === 255;
    const val = isEdge ? 30 : 255; // Dark charcoal lines on white
    data[px] = val;
    data[px + 1] = val;
    data[px + 2] = val;
    data[px + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

window.COLORING_TEMPLATES = COLORING_TEMPLATES;
window.TEMPLATE_CATEGORIES = TEMPLATE_CATEGORIES;
window.convertImageToColoringOutline = convertImageToColoringOutline;
