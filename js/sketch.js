/*
 * sketch.js - Blueprint × Purple Marker on Cream diagram library.
 *
 * Usage inside any HTML page:
 *
 *   <div class="sketch" data-viewbox="0 0 920 340">
 *     <svg></svg>
 *   </div>
 *   <script>
 *   document.addEventListener('sketch:ready', () => {
 *     const svg = document.querySelector('.sketch svg');
 *     const rc  = sketch.rc(svg);
 *     sketch.box(svg, rc, { x: 40,  y: 90, w: 240, h: 140, title: 'Model',  sub: '(Claude)' });
 *     sketch.box(svg, rc, { x: 340, y: 90, w: 240, h: 140, title: 'Client', sub: '(Claude Code)' });
 *     sketch.box(svg, rc, { x: 640, y: 90, w: 240, h: 140, title: 'Server', sub: '(Gmail MCP)' });
 *     sketch.arrow(svg, rc, { x1: 280, x2: 340, y: 160, label: 'MCP' });
 *     sketch.arrow(svg, rc, { x1: 580, x2: 640, y: 160, label: 'MCP' });
 *   });
 *   </script>
 *
 * The library auto-sets viewBox from the wrapper's data-viewbox attribute,
 * then fires `sketch:ready` on document and window. The drawing helpers
 * use native SVG and share a single palette.
 */
(function() {
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = {
    stroke: 'var(--ink)',
    strokeSoft: 'var(--accent)',
    fill: 'var(--tint)',
    text: 'var(--ink)',
    sub: 'var(--muted)',
    dim: 'var(--muted)',
    page: 'var(--surface)'
  };
  const labels = new WeakMap();

  // Older pages can still pass their original drawing colors to the API.
  function paint(value, fill = false) {
    if (!value) return fill ? 'none' : COLORS.stroke;
    if (/^(var\(|none$|transparent$|currentColor$)/i.test(value)) return value;
    if (/^rgba?\(/i.test(value)) return fill ? 'var(--tint)' : 'var(--accent)';
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
    if (!match) return fill ? COLORS.fill : COLORS.stroke;
    const hex = match[1].length === 3 ? Array.from(match[1], c => c + c).join('') : match[1];
    const [red, green, blue] = hex.match(/../g).map(channel => parseInt(channel, 16));
    if (green > red * 1.18 && green > blue * 1.1) return fill ? 'var(--success-bg)' : 'var(--success)';
    if (red > green * 1.3 && red > blue * 1.3) return fill ? 'var(--error-bg)' : 'var(--error)';
    if (red > blue * 1.2 && green > blue * 1.15 && red > green) return fill ? 'var(--warning-bg)' : 'var(--warning)';
    if (fill) return Math.min(red, green, blue) > 243 ? COLORS.page : COLORS.fill;
    return 'var(--accent)';
  }

  function bounds(x, y, width, height, inset = 6) {
    const verticalInset = Math.min(inset, Math.max(0, (height - 17) / 2));
    return {
      left: x + inset, right: x + width - inset,
      top: y + verticalInset, bottom: y + height - verticalInset
    };
  }

  // ---- Low-level helpers -------------------------------------------------
  function el(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in (attrs || {})) e.setAttribute(k, attrs[k]);
    return e;
  }
  function text(svg, x, y, value, options = {}) {
    const node = el('text', {
      x, y,
      'text-anchor': options.anchor || 'middle',
      fill: paint(options.color || COLORS.text),
      'font-size': options.size || 20,
      'font-weight': options.weight || 400,
      'font-family': options.font === 'Newsreader' ? 'Newsreader, Georgia, serif'
        : options.font?.includes('JetBrains') ? 'JetBrains Mono, monospace' : 'Inter, sans-serif'
    });
    if (options.style) node.setAttribute('font-style', options.style);
    if (options.transform) node.setAttribute('transform', options.transform);
    node.textContent = value;
    svg.appendChild(node);
    if (!labels.has(svg)) labels.set(svg, []);
    labels.get(svg).push({ node, x, y, value: String(value), options });
    return node;
  }

  // Retained for pages that call the older helper.
  function crosshair(svg, x, y, color) {
    svg.appendChild(el('circle', { cx: x, cy: y, r: 2, fill: paint(color) }));
  }

  function box(svg, rc, b) {
    svg.appendChild(rc.rectangle(b.x, b.y, b.w, b.h, {
      stroke: b.strokeColor || COLORS.stroke, fill: b.fillColor || COLORS.fill
    }));
    const titleY = b.titleY ?? Math.min(68, b.h * (b.sub ? .43 : .5) + 7);
    const subY = b.subY ?? Math.min(102, b.h * .72 + 6);
    const split = b.sub ? Math.max(19, Math.min(b.h - 19, (titleY + subY) / 2 - 7)) : b.h;
    if (b.title) {
      text(svg, b.x + b.w / 2, b.y + titleY, b.title, {
        size: b.titleSize || 26, weight: 600, color: b.textColor || COLORS.text,
        area: bounds(b.x, b.y, b.w, split, 3)
      });
    }
    if (b.sub) {
      text(svg, b.x + b.w / 2, b.y + subY, b.sub, {
        size: b.subSize || 18, color: b.subColor || COLORS.sub,
        area: bounds(b.x, b.y + split, b.w, b.h - split, 3)
      });
    }
    if (b.dim) {
      text(svg, b.x + b.w / 2, b.y + b.h + 26, b.dim, {
        size: 12, color: COLORS.dim, font: 'JetBrains Mono',
        area: bounds(b.x, b.y + b.h + 5, b.w, 34, 2)
      });
    }
  }

  // ---- Circle node (for cases where a box doesn't fit the idea) ---------
  function circle(svg, rc, c) {
    svg.appendChild(rc.circle(c.cx, c.cy, (c.r || 60) * 2, {
      stroke: c.strokeColor || COLORS.stroke,
      strokeWidth: 2.5,
      fill: c.fillColor || COLORS.fill
    }));
    const radius = c.r || 60;
    const width = radius * 1.55;
    if (c.title) text(svg, c.cx, c.cy - 2, c.title, { size: 22, weight: 600, width });
    if (c.sub)   text(svg, c.cx, c.cy + 24, c.sub,   { size: 15, color: COLORS.sub, width });
  }

  // ---- Arrow between two points (horizontal by default) -----------------
  function arrowhead(svg, draw, x, y, dx, dy, color) {
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length, uy = dy / length;
    svg.appendChild(draw.polygon([
      [x, y],
      [x - 9 * ux - 4 * uy, y - 9 * uy + 4 * ux],
      [x - 9 * ux + 4 * uy, y - 9 * uy - 4 * ux]
    ], { fill: color, stroke: 'none' }));
  }

  function arrow(svg, draw, a) {
    const y1 = a.y1 ?? a.y;
    const y2 = a.y2 ?? a.y;
    const color = a.color || COLORS.strokeSoft;
    svg.appendChild(draw.line(a.x1, y1, a.x2, y2, { stroke: color }));
    arrowhead(svg, draw, a.x2, y2, a.x2 - a.x1, y2 - y1, color);
    if (a.bidirectional !== false) arrowhead(svg, draw, a.x1, y1, a.x1 - a.x2, y1 - y2, color);
    if (a.label) {
      text(svg, (a.x1 + a.x2) / 2, (y1 + y2) / 2 - 12, a.label, {
        size: 15, weight: 600, color: COLORS.strokeSoft,
        width: Math.max(34, Math.abs(a.x2 - a.x1) - 6)
      });
    }
  }

  // ---- Annotation label -----------------------------
  function note(svg, x, y, s, opts) {
    opts = opts || {};
    return text(svg, x, y, s, Object.assign({
      size: 18, color: COLORS.strokeSoft, weight: 700
    }, opts));
  }

  // ---- Stack of layered boxes (for layered architectures) ---------------
  // cfg: { x, y, w, layers: [{label, sub, color?}, ...], layerH? }
  function stack(svg, rc, cfg) {
    const lh = cfg.layerH || 60;
    const gap = 6;
    cfg.layers.forEach((layer, i) => {
      const by = cfg.y + i * (lh + gap);
      if (lh <= 44 && layer.sub) {
        const labelWidth = cfg.w * .45;
        svg.appendChild(rc.rectangle(cfg.x, by, cfg.w, lh, {
          stroke: layer.stroke || COLORS.stroke, fill: layer.color || COLORS.fill
        }));
        text(svg, cfg.x + 12, by + lh / 2 + 5, layer.label, {
          anchor: 'start', size: 15, weight: 600, color: layer.textColor || COLORS.text,
          area: bounds(cfg.x, by, labelWidth, lh, 4)
        });
        text(svg, cfg.x + labelWidth + 8, by + lh / 2 + 4, layer.sub, {
          anchor: 'start', size: 13, color: COLORS.sub,
          area: bounds(cfg.x + labelWidth, by, cfg.w - labelWidth, lh, 4)
        });
        return;
      }
      box(svg, rc, {
        x: cfg.x, y: by, w: cfg.w, h: lh,
        title: layer.label,
        sub: layer.sub,
        titleY: 30, subY: 48, titleSize: 18, subSize: 13,
        fillColor: layer.color || COLORS.fill,
        strokeColor: layer.stroke || COLORS.stroke,
        textColor: layer.textColor || COLORS.text
      });
    });
  }

  // ---- Numbered steps (a vertical or horizontal sequence of numbered nodes)
  // cfg: { items: [{title, sub}...], x, y, w, direction: 'h'|'v' }
  function numberedSteps(svg, rc, cfg) {
    const dir = cfg.direction || 'h';
    const N = cfg.items.length;
    const stepGap = cfg.gap || 30;
    const radius = cfg.radius || 28;
    cfg.items.forEach((it, i) => {
      let cx, cy;
      if (dir === 'h') {
        const totalW = (cfg.w || 800) - radius * 2;
        cx = cfg.x + radius + (totalW / Math.max(N-1, 1)) * i;
        cy = cfg.y;
      } else {
        cx = cfg.x;
        cy = cfg.y + (radius * 2 + stepGap) * i;
      }
      // Step marker
      svg.appendChild(rc.circle(cx, cy, radius * 2, {
        stroke: COLORS.stroke, strokeWidth: 2.5,
        fill: COLORS.fill
      }));
      text(svg, cx, cy + 7, String(i + 1), {
        size: 22, weight: 700, color: COLORS.text, font: 'Inter'
      });
      // Title below (or to the right for vertical)
      if (dir === 'h') {
        text(svg, cx, cy + radius + 22, it.title, {
          size: 16, weight: 600, color: COLORS.text, width: (cfg.w || 800) / N - 10
        });
        if (it.sub) text(svg, cx, cy + radius + 44, it.sub, {
          size: 13, weight: 400, color: COLORS.sub, width: (cfg.w || 800) / N - 10
        });
      } else {
        text(svg, cx + radius + 14, cy - 2, it.title, {
          anchor: 'start', size: 18, weight: 700, color: COLORS.text
        });
        if (it.sub) text(svg, cx + radius + 14, cy + 20, it.sub, {
          anchor: 'start', size: 13, weight: 400, color: COLORS.sub, width: (cfg.w || 800) / N - 10
        });
      }
      // Arrow to next item
      if (i < N - 1) {
        if (dir === 'h') {
          const nextCx = cfg.x + radius + ((cfg.w || 800) - radius * 2) / Math.max(N-1, 1) * (i + 1);
          svg.appendChild(rc.line(cx + radius + 2, cy, nextCx - radius - 2, cy, {
            stroke: COLORS.strokeSoft, strokeWidth: 2
          }));
          svg.appendChild(rc.polygon(
            [[nextCx - radius - 8, cy - 6], [nextCx - radius - 2, cy], [nextCx - radius - 8, cy + 6]],
            { stroke: COLORS.strokeSoft, strokeWidth: 1.5, fill: COLORS.strokeSoft }
          ));
        } else {
          svg.appendChild(rc.line(cx, cy + radius + 2, cx, cy + radius * 2 + stepGap - 2, {
            stroke: COLORS.strokeSoft, strokeWidth: 2
          }));
        }
      }
    });
  }

  // ---- Simple bar chart (horizontal bars) -------------------------------
  // cfg: { x, y, w, barH?, gap?, items: [{label, value, max, note?}] }
  function bars(svg, rc, cfg) {
    const barH = cfg.barH || 32;
    const gap = cfg.gap || 14;
    const labelW = cfg.labelW || 140;
    const chartW = cfg.w - labelW - 60;
    const view = svg.viewBox.baseVal;
    const plotBottom = cfg.y + cfg.items.length * (barH + gap) - gap + 10;
    if (plotBottom > view.y + view.height) view.height = plotBottom - view.y;
    const maxVal = cfg.max || Math.max(...cfg.items.map(it => it.value));
    cfg.items.forEach((it, i) => {
      const by = cfg.y + i * (barH + gap);
      // Label to the left
      text(svg, cfg.x + labelW - 10, by + barH / 2 + 6, it.label, {
        anchor: 'end', size: 15, weight: 600, color: COLORS.text,
        area: bounds(cfg.x, by, labelW, barH, 2)
      });
      // Bar
      const bw = Math.max(4, chartW * (it.value / (maxVal || 1)));
      svg.appendChild(rc.rectangle(cfg.x + labelW, by, bw, barH, {
        stroke: COLORS.stroke, strokeWidth: 2,
        fill: it.color || COLORS.fill
      }));
      // Value note at end of bar
      const noteText = it.note != null ? it.note : String(it.value);
      text(svg, cfg.x + labelW + bw + 8, by + barH / 2 + 6, noteText, {
        anchor: 'start', size: 14, weight: 700, color: COLORS.strokeSoft,
        font: "'JetBrains Mono', monospace"
      });
    });
  }

  // ---- Side-by-side comparison (two columns) ----------------------------
  // cfg: { x, y, w, h, left: {title, items: [...]}, right: {...} }
  function compare(svg, rc, cfg) {
    const halfW = (cfg.w - 30) / 2;
    ['left', 'right'].forEach((side, i) => {
      const col = cfg[side];
      const cx = cfg.x + (i === 0 ? 0 : halfW + 30);
      // Column box
      svg.appendChild(rc.rectangle(cx, cfg.y, halfW, cfg.h, {
        stroke: COLORS.stroke, strokeWidth: 2.5,
        fill: i === 0 ? 'var(--error-bg)' : COLORS.fill
      }));
      // Title header
      text(svg, cx + halfW / 2, cfg.y + 32, col.title, {
        size: 21, weight: 600, color: i === 0 ? 'var(--error)' : COLORS.text,
        area: bounds(cx, cfg.y, halfW, 42)
      });
      // Items
      (col.items || []).forEach((item, j) => {
        text(svg, cx + 16, cfg.y + 62 + j * 26, '• ' + item, {
          anchor: 'start', size: 14, weight: 500,
          color: i === 0 ? 'var(--error)' : COLORS.sub,
          area: bounds(cx, cfg.y + 44 + j * 26, halfW, 26, 3)
        });
      });
    });
  }

  // ---- Annotation: arrow from a point to a text label -------------------
  // cfg: { fromX, fromY, toX, toY, text }
  function annotate(svg, rc, cfg) {
    // Curved path
    const ctrlX = (cfg.fromX + cfg.toX) / 2;
    const ctrlY = cfg.fromY - 30;
    const p = el('path', {
      d: `M ${cfg.fromX} ${cfg.fromY} Q ${ctrlX} ${ctrlY} ${cfg.toX} ${cfg.toY}`,
      fill: 'none', stroke: COLORS.strokeSoft, 'stroke-width': '2', 'stroke-dasharray': '5 3'
    });
    svg.appendChild(p);
    // Small arrowhead at destination
    const dx = cfg.toX - ctrlX, dy = cfg.toY - ctrlY;
    const len = Math.sqrt(dx*dx + dy*dy);
    const ux = dx/len, uy = dy/len;
    const hx = cfg.toX - 10*ux, hy = cfg.toY - 10*uy;
    svg.appendChild(rc.polygon([
      [hx - 4*uy, hy + 4*ux],
      [cfg.toX, cfg.toY],
      [hx + 4*uy, hy - 4*ux]
    ], { stroke: COLORS.strokeSoft, fill: COLORS.strokeSoft }));
    // Label at from side
    text(svg, cfg.fromX, cfg.fromY - 8, cfg.text, {
      size: 17, weight: 700, color: COLORS.strokeSoft, font: 'Inter'
    });
  }

  // ---- Venn diagram (two or three overlapping circles) ------------------
  // cfg: { x, y, sets: [{label, fill?}, ...], r? }
  function venn(svg, rc, cfg) {
    const R = cfg.r || 100;
    const N = cfg.sets.length;
    const overlap = R * 0.7;
    cfg.sets.forEach((s, i) => {
      const cx = cfg.x + i * overlap;
      svg.appendChild(rc.circle(cx, cfg.y, R * 2, {
        stroke: COLORS.stroke, strokeWidth: 2.5,
        fill: s.fill || (i === 0 ? 'var(--tint)' : 'var(--success-bg)')
      }));
      // Label positioned away from overlap
      const lx = i === 0 ? cx - R * 0.6 : cx + R * 0.6;
      text(svg, lx, cfg.y + 5, s.label, {
        size: 18, weight: 700, color: COLORS.text
      });
    });
  }

  // ---- Table rows and columns --------------------------------
  // cfg: { x, y, cols: [{title, w}], rows: [[cell, cell, ...]] }
  function isNumeric(value) {
    return value !== undefined && /^[+−-]?[\d,.]+(?:%|×)?$/.test(String(value).trim());
  }

  function table(svg, rc, cfg) {
    const rowH = cfg.rowH || 36;
    const headerH = cfg.headerH || 42;
    let totalW = 0;
    cfg.cols.forEach(c => totalW += c.w);
    const totalH = headerH + cfg.rows.length * rowH;
    // Outer rect
    svg.appendChild(rc.rectangle(cfg.x, cfg.y, totalW, totalH, {
      stroke: COLORS.stroke, strokeWidth: 2.5,
      fill: COLORS.page
    }));
    // Header row background darker
    svg.appendChild(rc.rectangle(cfg.x, cfg.y, totalW, headerH, {
      stroke: COLORS.stroke, strokeWidth: 1.5,
      fill: 'var(--tint)'
    }));
    // Column dividers
    let curX = cfg.x;
    cfg.cols.forEach((c, i) => {
      if (i > 0) {
        svg.appendChild(rc.line(curX, cfg.y, curX, cfg.y + totalH, {
          stroke: 'var(--line)', strokeWidth: 1
        }));
      }
      // Header text
      const numeric = cfg.rows.every(row => isNumeric(row[i]));
      text(svg, numeric ? curX + c.w - 8 : curX + 8, cfg.y + headerH / 2 + 5, c.title, {
        anchor: numeric ? 'end' : 'start', size: 15, weight: 600, color: COLORS.text,
        area: bounds(curX, cfg.y, c.w, headerH, 4)
      });
      curX += c.w;
    });
    // Row dividers + cell content
    cfg.rows.forEach((row, ri) => {
      const ry = cfg.y + headerH + ri * rowH;
      if (ri > 0) {
        svg.appendChild(rc.line(cfg.x, ry, cfg.x + totalW, ry, {
          stroke: COLORS.stroke, strokeWidth: 0.75
        }));
      }
      let colX = cfg.x;
      cfg.cols.forEach((c, ci) => {
        const cell = row[ci] ?? '';
        const numeric = cfg.rows.every(item => isNumeric(item[ci]));
        text(svg, numeric ? colX + c.w - 8 : colX + 8, ry + rowH / 2 + 4, cell, {
          anchor: numeric ? 'end' : 'start', size: 14, weight: 400, color: COLORS.text,
          area: bounds(colX, ry, c.w, rowH, 4)
        });
        colX += c.w;
      });
    });
  }

  // The drawing API uses native SVG elements with the original coordinates.
  function rc() {
    function shape(tag, geometry, options = {}, strokeWidth = 1.25) {
      return el(tag, {
        ...geometry,
        fill: paint(options.fill, true),
        stroke: paint(options.stroke),
        'stroke-width': options.strokeWidth <= 1 ? options.strokeWidth : strokeWidth,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      });
    }
    return {
      rectangle: (x, y, width, height, options) => shape('rect', { x, y, width, height, rx: 3 }, options),
      circle: (cx, cy, diameter, options) => shape('circle', { cx, cy, r: diameter / 2 }, options),
      line: (x1, y1, x2, y2, options) => shape('line', { x1, y1, x2, y2 }, options, 1.5),
      polygon: (points, options) => shape('polygon', { points: points.map(point => point.join(',')).join(' ') }, options),
      path: (d, options) => shape('path', { d }, options),
      ellipse: (cx, cy, width, height, options) => shape('ellipse', { cx, cy, rx: width / 2, ry: height / 2 }, options),
      linearPath: (points, options) => shape('polyline', { points: points.map(point => point.join(',')).join(' ') }, options)
    };
  }

  function createSvg(wrapper, w, h) {
    let scroll = wrapper.querySelector('.diagram-scroll');
    let svg = wrapper.querySelector('svg');
    if (!scroll) {
      scroll = document.createElement('div');
      scroll.className = 'diagram-scroll';
      scroll.tabIndex = 0;
      scroll.setAttribute('role', 'group');
      scroll.setAttribute('aria-label', 'Diagram');
      wrapper.insertBefore(scroll, wrapper.firstChild);
    }
    if (!svg) svg = el('svg');
    scroll.appendChild(svg);
    const viewBox = wrapper.dataset.viewbox || `0 0 ${w} ${h}`;
    wrapper.dataset.viewbox = viewBox;
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('class', 'sketch-svg');
    svg.style.setProperty('--diagram-width', `${Math.min(960, svg.viewBox.baseVal.width)}px`);
    return svg;
  }

  function title(svg, x, y, value, options = {}) {
    return text(svg, x, y, value, {
      size: 25, color: COLORS.text, ...options, weight: 500, font: 'Newsreader'
    });
  }

  function lineBreak(value) {
    const words = value.trim().split(/\s+/);
    const lines = [[], []];
    if (words.length < 2) return [value];
    for (const word of words) {
      const current = lines[0].join(' ');
      lines[current.length < value.length / 2 ? 0 : 1].push(word);
    }
    return lines[1].length ? lines.map(line => line.join(' ')) : [value];
  }

  function fitLabel(label, canvas, placed) {
    const { node, x, y, value, options } = label;
    if (!value.trim()) return;
    const anchor = node.getAttribute('text-anchor');
    const area = options.area || canvas;
    const top = Math.max(canvas.top, area.top);
    const bottom = Math.min(canvas.bottom, area.bottom);
    const left = Math.max(canvas.left, area.left);
    const right = Math.min(canvas.right, area.right);
    // Reserve one unit for browser rounding and glyph overhang.
    const inset = 1.25;
    const center = Math.min(right - inset, Math.max(left + inset, x));
    const availableWidth = anchor === 'start' ? right - center
      : anchor === 'end' ? center - left : 2 * Math.min(center - left, right - center);
    const maxWidth = Math.max(4, Math.min(options.width || Infinity, availableWidth - inset));
    const maxHeight = bottom - top - inset * 2;
    if (options.area) node.dataset.labelBounds = [left, top, right, bottom].join(' ');
    let fontSize = Math.max(11, Number(options.size || 20));
    node.setAttribute('x', center);
    node.setAttribute('y', y);
    node.setAttribute('font-size', fontSize);
    const height = node.getBBox().height;
    if (height > maxHeight) {
      fontSize = Math.max(11, fontSize * maxHeight / height);
      node.setAttribute('font-size', fontSize);
    }
    const width = node.getComputedTextLength();
    const singleSize = Math.max(11, Math.min(fontSize, fontSize * maxWidth / (width || 1)));
    const lines = singleSize === 11 && bottom - top >= 28 ? lineBreak(value) : [value];
    if (lines.length > 1) {
      node.setAttribute('font-size', '11');
      node.replaceChildren(...lines.map((line, index) => {
        const part = el('tspan', { x: center, dy: index === 0 ? 0 : 12 });
        part.textContent = index === 0 ? line + ' ' : line;
        return part;
      }));
      for (const part of node.children) {
        if (part.getComputedTextLength() > maxWidth) {
          part.setAttribute('textLength', maxWidth);
          part.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        }
      }
    } else {
      node.setAttribute('font-size', singleSize);
      if (node.getComputedTextLength() > maxWidth + .1) {
        node.setAttribute('textLength', maxWidth);
        node.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    }

    const initial = node.getBBox();
    const wanted = y - (lines.length > 1 ? 6 : 0);
    const minY = y + top + inset - initial.y;
    const maxY = y + bottom - inset - initial.y - initial.height;
    const baseline = minY <= maxY ? Math.max(minY, Math.min(maxY, wanted)) : (minY + maxY) / 2;
    const collides = box => placed.some(other => box.x < other.x + other.width + 1
      && box.x + box.width + 1 > other.x && box.y < other.y + other.height + 1
      && box.y + box.height + 1 > other.y);
    node.setAttribute('y', baseline);
    for (let distance = 0; distance <= bottom - top; distance += 2) {
      const above = baseline - distance, below = baseline + distance;
      const candidates = distance ? [above, below] : [baseline];
      const available = candidates.find(candidate => {
        if (candidate < minY || candidate > maxY) return false;
        return !collides({ x: initial.x, y: initial.y + candidate - y, width: initial.width, height: initial.height });
      });
      if (available !== undefined) {
        node.setAttribute('y', available);
        break;
      }
    }
    placed.push(node.getBBox());
  }

  function ready() {
    document.querySelectorAll('.sketch').forEach(wrapper => {
      if (!wrapper.dataset.viewbox) {
        wrapper.dataset.viewbox = wrapper.querySelector('svg')?.getAttribute('viewBox') || '0 0 920 340';
      }
      createSvg(wrapper, 920, 340);
    });
    document.dispatchEvent(new Event('sketch:ready'));
    window.dispatchEvent(new Event('sketch:ready'));
    Promise.all([
      document.fonts.load('400 14px Inter'),
      document.fonts.load('500 25px Newsreader'),
      document.fonts.load('400 14px "JetBrains Mono"')
    ]).then(() => {
      for (const svg of document.querySelectorAll('.sketch-svg')) {
        const view = svg.viewBox.baseVal;
        const canvas = bounds(view.x, view.y, view.width, view.height, 3);
        const placed = [];
        const entries = labels.get(svg) || [];
        for (const label of entries.filter(entry => entry.options.area)) fitLabel(label, canvas, placed);
        for (const label of entries.filter(entry => !entry.options.area)) fitLabel(label, canvas, placed);
        svg.dataset.labelsFitted = 'true';
      }
    });
  }

  // Expose API
  window.sketch = {
    COLORS, el, text, crosshair, box, circle, arrow, note, rc,
    stack, numberedSteps, bars, compare, annotate, venn, table,
    createSvg, title
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }

})();

// Framework sidebar mobile collapse toggle.
// On viewports <=960px, wrap the sidebar in a collapsible toggle so it doesn't
// push article content below the fold.
(function() {
  function initFrameworkSidebarToggle() {
    const sidebar = document.querySelector('.framework-sidebar');
    if (!sidebar || sidebar.dataset.collapseInit) return;
    sidebar.dataset.collapseInit = '1';

    const mql = window.matchMedia('(max-width: 960px)');

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'framework-sidebar-toggle';
    const activeText = sidebar.querySelector('a.active');
    const label = activeText ? `On this page: ${activeText.textContent}` : 'On this page';
    toggle.textContent = label;
    toggle.setAttribute('aria-expanded', 'false');
    sidebar.insertBefore(toggle, sidebar.firstChild);

    function apply() {
      if (mql.matches) {
        sidebar.classList.add('is-collapsed');
        toggle.setAttribute('aria-expanded', 'false');
      } else {
        sidebar.classList.remove('is-collapsed');
        toggle.setAttribute('aria-expanded', 'true');
      }
    }

    toggle.addEventListener('click', function() {
      sidebar.classList.toggle('is-collapsed');
      toggle.setAttribute('aria-expanded', sidebar.classList.contains('is-collapsed') ? 'false' : 'true');
    });

    mql.addEventListener ? mql.addEventListener('change', apply) : mql.addListener(apply);
    apply();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFrameworkSidebarToggle);
  } else {
    initFrameworkSidebarToggle();
  }
})();
