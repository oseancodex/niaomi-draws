// Learning pages: trace letters, numbers, shapes, days, months, seasons and colors.
// Every page is generated from the small data lists below by one tracing-page renderer.

const LEARN_FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Nunito, system-ui, sans-serif';
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const TRACE_EDGE = '#A9B1C3';
const TRACE_DOTS = '#8A93A6';
const START_DOT = '#3FBF6A';
const GUIDE_LINE = '#C7D5F0';
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

TEMPLATE_CATEGORIES.push(
  { id: 'ABC', label: 'ABC', icon: '🔤', learn: true },
  { id: '123', label: '123', icon: '🔢', learn: true },
  { id: 'Shapes', label: 'Shapes', icon: '🔷', learn: true },
  { id: 'Days', label: 'Days', icon: '📅', learn: true },
  { id: 'Months', label: 'Months', icon: '🗓️', learn: true },
  { id: 'Seasons', label: 'Seasons', icon: '🍂', learn: true },
  { id: 'Colors', label: 'Colors', icon: '🎨', learn: true }
);

function drawEmoji(ctx, ch, x, y, size) {
  ctx.font = `${size}px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(ch, x, y);
}

function drawCaption(ctx, text, y, size = 44) {
  ctx.font = `800 ${size}px ${LEARN_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(text, 400, y);
}

// Lay out text with the single-stroke Hershey glyphs (units: cap height 21, baseline 22)
function traceLayout(text) {
  let x = 0;
  const items = [];
  for (const ch of text) {
    if (ch === ' ') {
      x += 18;
      continue;
    }
    const g = HERSHEY_GLYPHS[ch];
    if (!g) continue;
    items.push({ d: g[0], x });
    x += g[1] * 2 + 2;
  }
  return { items, width: Math.max(1, x - 2) };
}

// Draw text as one dotted centerline per stroke, a green dot where each stroke starts,
// and handwriting guide lines. In mask mode, draw the strokes thick and solid instead.
function drawTraceText(ctx, text, cx, base, capH, maxW, mask, dotColor) {
  const lay = traceLayout(text);
  const k = Math.min(capH / 21, maxW / lay.width);
  const left = cx - (lay.width * k) / 2;

  if (!mask) {
    const gl = Math.max(30, left - 30);
    const gr = Math.min(770, left + lay.width * k + 30);
    ctx.strokeStyle = GUIDE_LINE;
    ctx.lineWidth = 4;
    [[base - 21 * k, []], [base - 14 * k, [16, 12]], [base, []]].forEach(([y, dash]) => {
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(gl, y);
      ctx.lineTo(gr, y);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }

  lay.items.forEach(item => {
    ctx.save();
    ctx.translate(left + item.x * k, base - 22 * k);
    ctx.scale(k, k);
    const path = new Path2D(item.d);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (mask) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 36 / k;
      ctx.stroke(path);
    } else {
      ctx.strokeStyle = dotColor || TRACE_DOTS;
      ctx.lineWidth = 9 / k;
      ctx.setLineDash([0.001, 17 / k]);
      ctx.stroke(path);
      ctx.setLineDash([]);
      ctx.fillStyle = START_DOT;
      for (const m of item.d.matchAll(/M\s*([\d.-]+)\s*,\s*([\d.-]+)/g)) {
        ctx.beginPath();
        ctx.arc(Number(m[1]), Number(m[2]), 8 / k, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  });
}

// One traceable page: o.text (letters/words) and/or o.shape (a path), plus o.decor extras.
// opts.mask draws only the traceable parts in solid black, used to check tracing progress.
function learnPage(o) {
  return {
    id: o.id,
    title: o.title,
    category: o.category,
    icon: o.icon,
    trace: true,
    say: o.say,
    praise: o.praise,
    render: (ctx, width, height, opts = {}) => {
      const mask = !!opts.mask;
      ctx.save();
      const scale = Math.min(width / 800, height / 600);
      ctx.translate((width - 800 * scale) / 2, (height - 600 * scale) / 2);
      ctx.scale(scale, scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (!mask) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 800, 600);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 10;
        ctx.beginPath();
        roundRectPath(ctx, 12, 12, 776, 576, 26);
        ctx.closePath();
        ctx.stroke();
      }

      if (o.text) {
        const capH = (o.size || 300) * 0.72;
        drawTraceText(ctx, o.text, o.x || 400, o.baseline || 400, capH, o.maxW || 680, mask, o.tint);
      }

      if (o.shape) {
        ctx.beginPath();
        o.shape(ctx);
        ctx.closePath();
        if (mask) {
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 40;
          ctx.stroke();
        } else {
          ctx.strokeStyle = TRACE_DOTS;
          ctx.lineWidth = 10;
          ctx.setLineDash([0.001, 20]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      if (!mask && o.decor) o.decor(ctx);
      ctx.restore();
    }
  };
}

// ---------------------------------------------------------------
// ABC: uppercase and lowercase side by side
// ---------------------------------------------------------------
[
  ['Apple', '🍎'], ['Ball', '⚽'], ['Cat', '🐱'], ['Dog', '🐶'], ['Elephant', '🐘'], ['Fish', '🐟'],
  ['Grapes', '🍇'], ['Hat', '🎩'], ['Ice cream', '🍦'], ['Juice', '🧃'], ['Kite', '🪁'], ['Lion', '🦁'],
  ['Moon', '🌙'], ['Nose', '👃'], ['Owl', '🦉'], ['Pig', '🐷'], ['Queen', '👸'], ['Rainbow', '🌈'],
  ['Sun', '☀️'], ['Tree', '🌳'], ['Umbrella', '☂️'], ['Violin', '🎻'], ['Whale', '🐳'], ['Xylophone', '🎶'],
  ['Yo-yo', '🪀'], ['Zebra', '🦓']
].forEach(([word, emoji], i) => {
  const upper = String.fromCharCode(65 + i);
  const lower = upper.toLowerCase();
  COLORING_TEMPLATES.push(learnPage({
    id: `abc-${lower}`,
    title: `${upper} ${lower}`,
    category: 'ABC',
    icon: emoji,
    text: `${upper} ${lower}`,
    size: 300,
    baseline: 420,
    say: `${upper}. Big ${upper}, little ${lower}. ${upper} is for ${word}.`,
    praise: `${upper} is for ${word}!`,
    decor: ctx => {
      drawEmoji(ctx, emoji, 690, 100, 90);
      drawCaption(ctx, `${upper} is for ${word}`, 520);
    }
  }));
});

// ---------------------------------------------------------------
// Numbers 0 - 20 with things to count
// ---------------------------------------------------------------
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const COUNT_THINGS = ['🍎', '⭐', '🐞', '🎈', '🐟', '🌸', '🍓', '🦋', '🍪', '🚗'];

NUMBER_WORDS.forEach((word, n) => {
  const thing = COUNT_THINGS[n % COUNT_THINGS.length];
  const counting = n > 0 && n <= 10 ? ` Let's count: ${NUMBER_WORDS.slice(1, n + 1).join(', ')}!` : '';
  COLORING_TEMPLATES.push(learnPage({
    id: `num-${n}`,
    title: `${n} ${word}`,
    category: '123',
    icon: thing,
    text: String(n),
    x: 240,
    size: 320,
    maxW: 360,
    baseline: 420,
    say: `${word}.${counting}`,
    praise: `That's the number ${word}!`,
    decor: ctx => {
      if (n === 0) {
        drawEmoji(ctx, '🍽️', 600, 280, 150);
      } else {
        const cols = Math.min(5, n);
        const rows = Math.ceil(n / 5);
        const cell = Math.min(320 / cols, 320 / rows, 90);
        for (let k = 0; k < n; k++) {
          const cx = 600 + ((k % 5) - (cols - 1) / 2) * cell;
          const cy = 280 + (Math.floor(k / 5) - (rows - 1) / 2) * cell;
          drawEmoji(ctx, thing, cx, cy, cell * 0.78);
        }
      }
      drawCaption(ctx, `${n}  ·  ${word}`, 525);
    }
  }));
});

// ---------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------
const polygonPath = (sides, r, rot = -Math.PI / 2, cx = 400, cy = 290) => c => {
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * TAU) / sides;
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
};
[
  ['Circle', '🍪', 'A circle is round like a cookie.', c => c.arc(400, 290, 160, 0, TAU)],
  ['Square', '🎁', 'A square has four sides that are all the same.', c => c.rect(250, 140, 300, 300)],
  ['Triangle', '🍕', 'A triangle has three sides.', polygonPath(3, 190, -Math.PI / 2, 400, 320)],
  ['Rectangle', '🚪', 'A rectangle has four sides, two long and two short.', c => c.rect(180, 170, 440, 240)],
  ['Oval', '🥚', 'An oval is like a stretched circle, the shape of an egg.', c => c.ellipse(400, 290, 220, 140, 0, 0, TAU)],
  ['Star', '⭐', 'A star has five points.', c => {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 75 : 180;
      c.lineTo(400 + Math.cos(a) * r, 300 + Math.sin(a) * r);
    }
  }],
  ['Heart', '❤️', 'A heart means love.', c => {
    const s = 4;
    c.moveTo(400, 300 + 30 * s);
    c.bezierCurveTo(400 - 60 * s, 300 - 10 * s, 400 - 30 * s, 300 - 55 * s, 400, 300 - 25 * s);
    c.bezierCurveTo(400 + 30 * s, 300 - 55 * s, 400 + 60 * s, 300 - 10 * s, 400, 300 + 30 * s);
  }],
  ['Diamond', '💎', 'A diamond has four sides and stands on a point.', polygonPath(4, 175)],
  ['Pentagon', '🏠', 'A pentagon has five sides.', polygonPath(5, 175)],
  ['Hexagon', '🐝', 'A hexagon has six sides, like a honeycomb.', polygonPath(6, 175, 0)],
  ['Octagon', '🛑', 'An octagon has eight sides, like a stop sign.', polygonPath(8, 175, Math.PI / 8)]
].forEach(([name, emoji, fact, shape]) => {
  COLORING_TEMPLATES.push(learnPage({
    id: `shape-${name.toLowerCase()}`,
    title: name,
    category: 'Shapes',
    icon: emoji,
    shape,
    say: `${name}! ${fact}`,
    praise: `You drew a ${name.toLowerCase()}!`,
    decor: ctx => {
      drawEmoji(ctx, emoji, 690, 100, 80);
      drawCaption(ctx, name, 535, 52);
    }
  }));
});

// ---------------------------------------------------------------
// Days of the week
// ---------------------------------------------------------------
[
  ['Sunday', '☀️'], ['Monday', '🎒'], ['Tuesday', '🌮'], ['Wednesday', '🐪'],
  ['Thursday', '⚡'], ['Friday', '🎉'], ['Saturday', '🎈']
].forEach(([day, emoji], i, days) => {
  COLORING_TEMPLATES.push(learnPage({
    id: `day-${day.toLowerCase()}`,
    title: day,
    category: 'Days',
    icon: emoji,
    text: day,
    size: 190,
    baseline: 380,
    say: `${day}. ${day} is the ${ORDINALS[i]} day of the week.`,
    praise: `You wrote ${day}!`,
    decor: ctx => {
      // Week strip with today's day circled
      days.forEach(([d], k) => {
        const x = 175 + k * 75;
        ctx.beginPath();
        roundRectPath(ctx, x - 30, 60, 60, 60, 16);
        ctx.closePath();
        ctx.lineWidth = k === i ? 8 : 4;
        ctx.strokeStyle = k === i ? INK : GUIDE_LINE;
        ctx.stroke();
        ctx.font = `800 30px ${LEARN_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = k === i ? INK : TRACE_EDGE;
        ctx.fillText(d.slice(0, 2), x, 91);
      });
      drawCaption(ctx, `Day ${i + 1} of 7  ${emoji}`, 515);
    }
  }));
});

// ---------------------------------------------------------------
// Months of the year
// ---------------------------------------------------------------
[
  ['January', '❄️', 'winter'], ['February', '❤️', 'winter'], ['March', '🌷', 'spring'], ['April', '🌧️', 'spring'],
  ['May', '🌸', 'spring'], ['June', '☀️', 'summer'], ['July', '🎆', 'summer'], ['August', '🏖️', 'summer'],
  ['September', '🍎', 'fall'], ['October', '🎃', 'fall'], ['November', '🍂', 'fall'], ['December', '⛄', 'winter']
].forEach(([month, emoji, season], i) => {
  COLORING_TEMPLATES.push(learnPage({
    id: `month-${month.toLowerCase()}`,
    title: month,
    category: 'Months',
    icon: emoji,
    text: month,
    size: 180,
    baseline: 370,
    say: `${month}. ${month} is the ${ORDINALS[i]} month of the year. It is in ${season}.`,
    praise: `You wrote ${month}!`,
    decor: ctx => {
      drawCaption(ctx, `Month ${i + 1} of 12`, 95, 40);
      drawEmoji(ctx, emoji, 690, 95, 70);
      drawCaption(ctx, `${season[0].toUpperCase()}${season.slice(1)}  ${emoji}`, 515);
    }
  }));
});

// ---------------------------------------------------------------
// Seasons
// ---------------------------------------------------------------
[
  ['Spring', ['🌷', '🐣', '🌧️', '🦋', '🌱'], 'Flowers grow and baby animals are born'],
  ['Summer', ['☀️', '🏖️', '🍉', '🍦', '🩴'], 'It is hot and sunny, great for the beach'],
  ['Fall', ['🍂', '🍁', '🎃', '🍎', '🦃'], 'Leaves change color and fall from the trees'],
  ['Winter', ['❄️', '⛄', '🧤', '🧣', '🎄'], 'It is cold and sometimes it snows']
].forEach(([season, things, fact]) => {
  COLORING_TEMPLATES.push(learnPage({
    id: `season-${season.toLowerCase()}`,
    title: season,
    category: 'Seasons',
    icon: things[0],
    text: season,
    size: 220,
    baseline: 330,
    say: `${season}! ${fact}.`,
    praise: `You wrote ${season}!`,
    decor: ctx => {
      things.forEach((t, k) => drawEmoji(ctx, t, 160 + k * 120, 445, 80));
      drawCaption(ctx, fact, 540, 30);
    }
  }));
});

// ---------------------------------------------------------------
// Colors (the tracing dots are drawn in the color itself)
// ---------------------------------------------------------------
[
  ['Red', '#E8453C', ['🍎', '🍓', '🚒'], 'Apples, strawberries and fire trucks'],
  ['Orange', '#FF8A2B', ['🍊', '🥕', '🎃'], 'Oranges, carrots and pumpkins'],
  ['Yellow', '#E0B000', ['🍌', '🌻', '🐤'], 'Bananas, sunflowers and baby chicks'],
  ['Green', '#3FA65A', ['🐸', '🥦', '🍀'], 'Frogs, broccoli and clovers'],
  ['Blue', '#3D8BE0', ['🐳', '💧', '🫐'], 'Whales, water drops and blueberries'],
  ['Purple', '#8A63D2', ['🍇', '🍆', '🔮'], 'Grapes, eggplants and crystal balls'],
  ['Pink', '#FF5E9E', ['🌸', '🐷', '🦩'], 'Blossoms, pigs and flamingos'],
  ['Brown', '#9B6B43', ['🐻', '🍫', '🌰'], 'Bears, chocolate and acorns'],
  ['Black', '#2D3142', ['🎱', '🕷️', '🎩'], 'Pool balls, spiders and top hats'],
  ['White', '#A9B1C3', ['☁️', '⛄', '🦢'], 'Clouds, snowmen and swans']
].forEach(([color, tint, things, examples]) => {
  COLORING_TEMPLATES.push(learnPage({
    id: `color-${color.toLowerCase()}`,
    title: color,
    category: 'Colors',
    icon: things[0],
    text: color,
    tint,
    size: 230,
    baseline: 340,
    say: `${color}! ${examples} are ${color.toLowerCase()}.`,
    praise: `You wrote ${color}!`,
    decor: ctx => {
      things.forEach((t, k) => drawEmoji(ctx, t, 280 + k * 120, 455, 90));
      drawCaption(ctx, `${examples} are ${color.toLowerCase()}`, 545, 28);
    }
  }));
});
