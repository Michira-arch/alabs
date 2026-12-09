/**
 * ABIOTIC LABS — ISO-10628 VECTOR SVG PFD RENDERER
 * Dependency-free chemical engineering Process Flow Diagram renderer with
 * authentic equipment symbols, orthogonal Manhattan piping, numbered circular
 * stream callouts (1), (2), (3)..., Print/Dark themes, horizontal/vertical
 * orientation, fit-to-stage sizing, entrance animations for newly added
 * equipment/pipes only, and 1-click SVG export.
 */
(function (global) {
  const THEMES = {
    print: {
      bg: "#ffffff", stroke: "#111827", fill: "#f8fafc", hatch: "#475569", pipe: "#1e293b",
      byproduct: "#94a3b8", text: "#0f172a", muted: "#475569", calloutBg: "#ffffff",
      calloutStroke: "#0f172a", accent: "#059669", flow: "#38bdf8",
    },
    dark: {
      bg: "#080a0d", stroke: "#c7d0db", fill: "#12171d", hatch: "#5b6b7e", pipe: "#7dd3fc",
      byproduct: "#fbbf24", text: "#e9eef3", muted: "#8592a3", calloutBg: "#0d1318",
      calloutStroke: "#7dd3fc", accent: "#34d399", flow: "#e0f2fe",
    },
  };

  // Symbol extents (px from unit centre) used to attach pipes and place labels when flow runs top-to-bottom.
  const HALF_H = { pbr: 32, cstr: 28, stripper: 38, absorber: 38, hx: 18, condenser: 18, filter: 18, compressor: 22, mixer: 14, inlet: 30, outlet: 14 };
  const HALF_W = { pbr: 22, cstr: 22, stripper: 18, absorber: 18, hx: 28, condenser: 28, filter: 18, compressor: 22, mixer: 14, inlet: 12, outlet: 22 };
  const halfH = (sym) => HALF_H[sym] || 16;
  const halfW = (sym) => HALF_W[sym] || 24;

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function layoutUnits(flowsheet, vertical) {
    const units = flowsheet.units || [];
    const streams = flowsheet.streams || [];
    const byTag = {}, inDeg = {}, adj = {};
    units.forEach((u) => { byTag[u.tag] = u; inDeg[u.tag] = 0; adj[u.tag] = []; });
    streams.forEach((s) => {
      if (s.from_unit && s.to_unit && byTag[s.from_unit] && byTag[s.to_unit]) {
        adj[s.from_unit].push(s.to_unit);
        inDeg[s.to_unit] += 1;
      }
    });

    // Kahn topological layer assignment
    const layer = {};
    const q = [];
    units.forEach((u) => { if (inDeg[u.tag] === 0) { layer[u.tag] = 0; q.push(u.tag); } });
    while (q.length) {
      const cur = q.shift();
      for (const nxt of adj[cur]) {
        layer[nxt] = Math.max(layer[nxt] || 0, (layer[cur] || 0) + 1);
        inDeg[nxt] -= 1;
        if (inDeg[nxt] <= 0) q.push(nxt);
      }
    }
    units.forEach((u) => { if (layer[u.tag] === undefined) layer[u.tag] = 0; });

    const cols = {};
    units.forEach((u) => { (cols[layer[u.tag]] = cols[layer[u.tag]] || []).push(u); });
    const colKeys = Object.keys(cols).map(Number).sort((a, b) => a - b);
    let maxLanes = 1;
    colKeys.forEach((c) => { if (cols[c].length > maxLanes) maxLanes = cols[c].length; });

    // Abstract axes: "step" = along flow, "lane" = across flow.
    const step = vertical ? 156 : 190;
    const lane = vertical ? 230 : 128;
    const padStep = vertical ? 74 : 80;
    const padLane = vertical ? 96 : 66;

    const pos = {};
    colKeys.forEach((c, ci) => {
      const list = cols[c];
      const total = (list.length - 1) * lane;
      const centre = padLane + ((maxLanes - 1) * lane) / 2;
      const start = centre - total / 2;
      list.forEach((u, ri) => {
        const a = padStep + ci * step, b = start + ri * lane;
        pos[u.tag] = vertical ? { x: b, y: a } : { x: a, y: b };
      });
    });

    const nSteps = Math.max(1, colKeys.length - 1);
    let width, height;
    if (vertical) {
      width = Math.max(420, padLane + (maxLanes - 1) * lane + 190);
      height = Math.max(420, padStep + nSteps * step + 110);
    } else {
      width = Math.max(680, padStep * 2 + nSteps * step + 100);
      height = Math.max(280, padLane * 2 + Math.max(1, maxLanes - 1) * lane + 60);
    }
    return { pos, width, height };
  }

  function drawUnitSymbol(u, cx, cy, T, o) {
    const sym = u.iso_symbol;
    const v = o.vertical;
    const cls = ["pfd-unit"];
    if (o.highlight) cls.push("pfd-unit-new");
    if (o.enter) cls.push("pfd-enter");
    const delay = o.enter ? ` style="cursor:pointer;animation-delay:${o.delay}s"` : ` style="cursor:pointer;"`;
    const hl = o.highlight ? ` filter="url(#pfd-glow)"` : "";
    let g = `<g class="${cls.join(" ")}" data-tag="${esc(u.tag)}"${delay}${hl}>`;
    if (o.highlight) {
      g += `<circle cx="${cx}" cy="${cy}" r="38" fill="${T.accent}" fill-opacity="0.12" stroke="${T.accent}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    }
    if (sym === "inlet") {
      if (v) {
        g += `<circle cx="${cx}" cy="${cy - 18}" r="12" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.6"/>`;
        g += `<circle cx="${cx}" cy="${cy - 18}" r="9" fill="none" stroke="${T.stroke}" stroke-width="1"/>`;
        g += `<line x1="${cx}" y1="${cy - 6}" x2="${cx}" y2="${cy + 26}" stroke="${T.pipe}" stroke-width="1.8" marker-end="url(#pfd-arrow)"/>`;
      } else {
        g += `<circle cx="${cx - 18}" cy="${cy}" r="12" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.6"/>`;
        g += `<circle cx="${cx - 18}" cy="${cy}" r="9" fill="none" stroke="${T.stroke}" stroke-width="1"/>`;
        g += `<line x1="${cx - 6}" y1="${cy}" x2="${cx + 22}" y2="${cy}" stroke="${T.pipe}" stroke-width="1.8" marker-end="url(#pfd-arrow)"/>`;
      }
    } else if (sym === "outlet") {
      if (v) {
        g += `<line x1="${cx}" y1="${cy - 30}" x2="${cx}" y2="${cy + 2}" stroke="${T.accent}" stroke-width="2.2" marker-end="url(#pfd-arrow-acc)"/>`;
        g += `<rect x="${cx - 22}" y="${cy + 4}" width="44" height="28" rx="4" fill="${T.fill}" stroke="${T.accent}" stroke-width="1.8"/>`;
        g += `<text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="10" font-weight="700" fill="${T.accent}" font-family="JetBrains Mono,monospace">PROD</text>`;
      } else {
        g += `<line x1="${cx - 26}" y1="${cy}" x2="${cx + 6}" y2="${cy}" stroke="${T.accent}" stroke-width="2.2" marker-end="url(#pfd-arrow-acc)"/>`;
        g += `<rect x="${cx + 8}" y="${cy - 14}" width="44" height="28" rx="4" fill="${T.fill}" stroke="${T.accent}" stroke-width="1.8"/>`;
        g += `<text x="${cx + 30}" y="${cy + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${T.accent}" font-family="JetBrains Mono,monospace">PROD</text>`;
      }
    } else if (sym === "mixer") {
      g += `<rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
      g += `<line x1="${cx - 7}" y1="${cy}" x2="${cx + 7}" y2="${cy}" stroke="${T.stroke}" stroke-width="1.4"/>`;
      g += `<line x1="${cx}" y1="${cy - 7}" x2="${cx}" y2="${cy + 7}" stroke="${T.stroke}" stroke-width="1.4"/>`;
    } else if (sym === "pbr") {
      g += `<rect x="${cx - 22}" y="${cy - 32}" width="44" height="64" rx="16" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
      g += `<rect x="${cx - 21}" y="${cy - 16}" width="42" height="32" fill="url(#pfd-hatch)" stroke="${T.stroke}" stroke-width="1.1"/>`;
    } else if (sym === "cstr") {
      g += `<rect x="${cx - 22}" y="${cy - 28}" width="44" height="56" rx="12" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
      g += `<line x1="${cx}" y1="${cy - 36}" x2="${cx}" y2="${cy + 14}" stroke="${T.stroke}" stroke-width="1.5"/>`;
      g += `<line x1="${cx - 12}" y1="${cy + 14}" x2="${cx + 12}" y2="${cy + 14}" stroke="${T.stroke}" stroke-width="2.2"/>`;
    } else if (sym === "stripper" || sym === "absorber") {
      g += `<rect x="${cx - 18}" y="${cy - 38}" width="36" height="76" rx="14" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
      for (let dy = -18; dy <= 18; dy += 12) {
        g += `<line x1="${cx - 16}" y1="${cy + dy}" x2="${cx + 16}" y2="${cy + dy}" stroke="${T.stroke}" stroke-width="1.1" stroke-dasharray="4 3"/>`;
      }
    } else if (sym === "hx" || sym === "condenser") {
      g += `<rect x="${cx - 28}" y="${cy - 18}" width="56" height="36" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
      for (let dy = -9; dy <= 9; dy += 6) {
        g += `<line x1="${cx - 26}" y1="${cy + dy}" x2="${cx + 26}" y2="${cy + dy}" stroke="${T.hatch}" stroke-width="1.1"/>`;
      }
    } else if (sym === "filter") {
      g += `<rect x="${cx - 18}" y="${cy - 18}" width="36" height="36" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
      g += `<line x1="${cx - 16}" y1="${cy + 16}" x2="${cx + 16}" y2="${cy - 16}" stroke="${T.stroke}" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    } else if (sym === "compressor") {
      g += `<polygon points="${cx - 22},${cy - 22} ${cx + 22},${cy - 11} ${cx + 22},${cy + 11} ${cx - 22},${cy + 22}" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
    } else {
      g += `<rect x="${cx - 24}" y="${cy - 16}" width="48" height="32" rx="12" fill="${T.fill}" stroke="${T.stroke}" stroke-width="1.8"/>`;
    }

    if (v) {
      // Flow runs downward, so labels sit to the right of the symbol, out of the pipe's way.
      const lx = cx + halfW(sym) + 14;
      g += `<text x="${lx}" y="${cy - 1}" font-size="11" font-weight="700" fill="${T.text}" font-family="JetBrains Mono,monospace">${esc(u.tag)}</text>`;
      g += `<text x="${lx}" y="${cy + 13}" font-size="10" fill="${T.muted}" font-family="IBM Plex Sans,sans-serif">${esc(u.name)}</text>`;
    } else {
      const labelY = sym === "stripper" || sym === "absorber" ? cy + 52 : cy + 44;
      g += `<text x="${cx}" y="${labelY}" text-anchor="middle" font-size="11" font-weight="700" fill="${T.text}" font-family="JetBrains Mono,monospace">${esc(u.tag)}</text>`;
      g += `<text x="${cx}" y="${labelY + 13}" text-anchor="middle" font-size="10" fill="${T.muted}" font-family="IBM Plex Sans,sans-serif">${esc(u.name)}</text>`;
    }
    g += `</g>`;
    return g;
  }

  function renderPFD(container, flowsheet, opts) {
    opts = opts || {};
    const themeName = opts.theme || "print";
    const zoom = opts.zoom || 1.0;
    const fit = opts.fit !== false && !opts.zoomed;
    const vertical = opts.orientation === "vertical";
    const highlightTag = opts.highlightUnitTag || null;
    const T = THEMES[themeName] || THEMES.print;
    const onSelect = opts.onSelect || null;
    const { pos, width, height } = layoutUnits(flowsheet, vertical);
    const units = flowsheet.units || [];

    // Only things that were not on screen before get an entrance animation (no re-flash on theme/zoom/orientation).
    let seen = container.__pfdSeen;
    if (!seen || opts.animateAll || units.length < (container.__pfdCount || 0)) seen = new Set();
    container.__pfdCount = units.length;
    const nextSeen = new Set(seen);
    let enterIdx = 0;
    const enterDelay = () => (enterIdx++ * 0.09).toFixed(2);

    const sizeAttr = `width="${Math.round(width * zoom)}" height="${Math.round(height * zoom)}"`;
    const sizeCss = fit
      ? `width:100%;height:100%;max-width:${Math.round(width * 1.25)}px;max-height:${Math.round(height * 1.25)}px;`
      : `flex:none;`;
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ${sizeAttr} preserveAspectRatio="xMidYMid meet" style="display:block;margin:auto;${sizeCss}">`;
    svg += `<defs>
      <style>
        .pfd-enter{animation:pfd-in .55s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:center}
        .pfd-fade{animation:pfd-fade .5s ease-out both}
        .pfd-draw{animation:pfd-draw .8s cubic-bezier(.4,0,.2,1) both}
        .pfd-flow{animation:pfd-flow 1.6s linear infinite}
        .pfd-unit:hover{filter:brightness(1.3)}
        .pfd-stream:hover .pfd-pipe{stroke-width:2.8}
        @keyframes pfd-fade{from{opacity:0}to{opacity:1}}
        @keyframes pfd-in{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}
        @keyframes pfd-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
        @keyframes pfd-flow{to{stroke-dashoffset:-28}}
        @media (prefers-reduced-motion:reduce){.pfd-enter,.pfd-fade,.pfd-draw,.pfd-flow{animation:none}}
      </style>
      <filter id="pfd-glow" x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="0" stdDeviation="3.5" flood-color="${T.accent}" flood-opacity="0.65"/>
      </filter>
      <marker id="pfd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="${T.pipe}"/>
      </marker>
      <marker id="pfd-arrow-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="${T.accent}"/>
      </marker>
      <pattern id="pfd-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="7" stroke="${T.hatch}" stroke-width="1.4"/>
      </pattern>
    </defs>`;

    const unitByTag = {};
    units.forEach((u) => { unitByTag[u.tag] = u; });

    // Orthogonal Manhattan pipes + numbered circular callouts (1), (2), ...
    (flowsheet.streams || []).forEach((s) => {
      const p1 = pos[s.from_unit];
      if (!p1) return;
      const key = "s:" + s.stream_id;
      const isNew = !seen.has(key);
      nextSeen.add(key);
      const delay = isNew ? enterDelay() : 0;
      const grp = `<g class="pfd-stream${isNew ? " pfd-fade" : ""}" data-sid="${s.stream_id}" style="cursor:pointer;${isNew ? `animation-delay:${delay}s` : ""}">`;

      if (s.to_unit && pos[s.to_unit]) {
        const p2 = pos[s.to_unit];
        const su = unitByTag[s.from_unit], tu = unitByTag[s.to_unit];
        let d, cx, cy;
        if (vertical) {
          const y1 = p1.y + (su && su.iso_symbol === "inlet" ? 26 : halfH(su && su.iso_symbol) + 10);
          const y2 = p2.y - (tu && tu.iso_symbol === "outlet" ? 30 : halfH(tu && tu.iso_symbol) + 12);
          const midY = (y1 + y2) / 2;
          d = p1.x === p2.x ? `M ${p1.x} ${y1} L ${p2.x} ${y2}` : `M ${p1.x} ${y1} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${y2}`;
          cx = (p1.x + p2.x) / 2; cy = midY;
          if (p1.x === p2.x) cx = p1.x + 0;
        } else {
          const x1 = p1.x + 26, y1 = p1.y, x2 = p2.x - 28, y2 = p2.y;
          const midX = (x1 + x2) / 2;
          d = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
          cx = midX; cy = (y1 + y2) / 2 - 14;
        }
        svg += grp;
        svg += `<path d="${d}" fill="none" stroke="transparent" stroke-width="14"/>`;
        svg += `<path class="pfd-pipe${isNew ? " pfd-draw" : ""}" d="${d}" pathLength="1" ${isNew ? `stroke-dasharray="1" style="animation-delay:${delay}s"` : ""} fill="none" stroke="${T.pipe}" stroke-width="1.8" marker-end="url(#pfd-arrow)"/>`;
        svg += `<path class="pfd-flow" d="${d}" fill="none" stroke="${T.flow}" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="2 12" stroke-linecap="round"/>`;
        svg += `<circle cx="${cx}" cy="${cy}" r="10.5" fill="${T.calloutBg}" stroke="${T.calloutStroke}" stroke-width="1.4"/>`;
        svg += `<text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="${T.text}" font-family="JetBrains Mono,monospace">${s.stream_id}</text>`;
        svg += `</g>`;
      } else if (s.role === "byproduct") {
        svg += grp;
        if (vertical) {
          const x1 = p1.x - 26, y1 = p1.y, x2 = x1 - 48;
          svg += `<path class="pfd-pipe" d="M ${x1} ${y1} L ${x2} ${y1}" fill="none" stroke="${T.byproduct}" stroke-width="1.5" stroke-dasharray="4 2" marker-end="url(#pfd-arrow)"/>`;
          svg += `<circle cx="${x2 - 16}" cy="${y1}" r="9.5" fill="${T.calloutBg}" stroke="${T.byproduct}" stroke-width="1.3"/>`;
          svg += `<text x="${x2 - 16}" y="${y1 + 3.3}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${T.byproduct}" font-family="JetBrains Mono,monospace">${s.stream_id}</text>`;
        } else {
          // Tail gas / byproduct vent going up-right
          const x1 = p1.x, y1 = p1.y - 24, y2 = y1 - 30, x2 = x1 + 42;
          svg += `<path class="pfd-pipe" d="M ${x1} ${y1} L ${x1} ${y2} L ${x2} ${y2}" fill="none" stroke="${T.byproduct}" stroke-width="1.5" stroke-dasharray="4 2" marker-end="url(#pfd-arrow)"/>`;
          svg += `<circle cx="${x1 + 20}" cy="${y2 - 12}" r="9.5" fill="${T.calloutBg}" stroke="${T.byproduct}" stroke-width="1.3"/>`;
          svg += `<text x="${x1 + 20}" y="${y2 - 8.5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${T.byproduct}" font-family="JetBrains Mono,monospace">${s.stream_id}</text>`;
        }
        svg += `</g>`;
      }
    });

    // Equipment symbols on top
    units.forEach((u) => {
      const p = pos[u.tag];
      if (!p) return;
      const key = "u:" + u.tag;
      const isNew = !seen.has(key);
      nextSeen.add(key);
      svg += drawUnitSymbol(u, p.x, p.y, T, {
        vertical, highlight: u.tag === highlightTag, enter: isNew, delay: isNew ? enterDelay() : 0,
      });
    });

    svg += `</svg>`;
    container.__pfdSeen = nextSeen;
    container.innerHTML = svg;

    if (onSelect) {
      container.querySelectorAll(".pfd-unit").forEach((el) => {
        el.addEventListener("click", () => {
          const u = units.find((x) => x.tag === el.dataset.tag);
          if (u) onSelect({ type: "unit", data: u });
        });
      });
      container.querySelectorAll(".pfd-stream").forEach((el) => {
        el.addEventListener("click", () => {
          const s = (flowsheet.streams || []).find((x) => String(x.stream_id) === el.dataset.sid);
          if (s) onSelect({ type: "stream", data: s });
        });
      });
    }
    // Export copy: opaque theme background so the file is readable standalone.
    return svg.replace(/ style="display:block[^"]*"/, "").replace(/(<svg[^>]*>)/, `$1<rect width="100%" height="100%" fill="${T.bg}"/>`);
  }

  global.AbioticPFD = { renderPFD };
})(window);
