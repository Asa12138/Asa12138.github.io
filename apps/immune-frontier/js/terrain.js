(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var WORLD_W = 2800;
  var WORLD_H = 1960;
  var VESSEL_Y = 1165;
  var GRID_SIZE = 44;
  var GRID_W = Math.ceil(WORLD_W / GRID_SIZE);
  var GRID_H = Math.ceil(WORLD_H / GRID_SIZE);

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function hash(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function closestOnSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy || 1;
    var t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
    var cx = ax + dx * t, cy = ay + dy * t;
    var rx = px - cx, ry = py - cy;
    return { x: cx, y: cy, dx: rx, dy: ry, dist: Math.hypot(rx, ry), t: t };
  }

  // Convert an oriented oval/spindle cell obstacle into an equivalent capsule segment (ax,ay)-(bx,by) + radius r
  function makeCellObstacle(id, x, y, rx, ry, angle, kind, palette) {
    var major = Math.max(rx, ry);
    var minor = Math.min(rx, ry);
    var halfSpine = Math.max(0, major - minor);
    var rot = rx >= ry ? angle : angle + Math.PI * 0.5;
    var cos = Math.cos(rot), sin = Math.sin(rot);
    return {
      id: id,
      x: x,
      y: y,
      rx: rx,
      ry: ry,
      r: minor,
      angle: angle,
      ax: x - cos * halfSpine,
      ay: y - sin * halfSpine,
      bx: x + cos * halfSpine,
      by: y + sin * halfSpine,
      kind: kind,
      palette: palette,
      state: 'healthy', // 'healthy' | 'infected' | 'latent' | 'ruptured'
      hp: 64,
      maxHp: 64,
      burstTimer: 0,
      burstMax: 16,
      exposedUntil: 0,
      reinfectAt: 0,
      isCellObstacle: true
    };
  }

  // Build slim endothelial vessel walls with periodic narrow slits along the entire vessel length!
  function addSlimVesselWalls(walls, x1, y1, x2, y2, halfWidth, wallThick, gaps, skipSide) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var sides = skipSide === 'top' ? [1] : skipSide === 'bottom' ? [-1] : [-1, 1];
    sides.forEach(function (side) {
      var ox = nx * (halfWidth + wallThick * 0.5) * side;
      var oy = ny * (halfWidth + wallThick * 0.5) * side;
      var sx = x1 + ox, sy = y1 + oy, ex = x2 + ox, ey = y2 + oy;
      var splits = [{ t0: 0, t1: 1 }];
      gaps.forEach(function (g) {
        var next = [];
        splits.forEach(function (seg) {
          var ax = sx + (ex - sx) * seg.t0, ay = sy + (ey - sy) * seg.t0;
          var bx = sx + (ex - sx) * seg.t1, by = sy + (ey - sy) * seg.t1;
          var hit = closestOnSegment(g.x, g.y, ax, ay, bx, by);
          if (hit.dist < g.r + wallThick + 6) {
            var segLen = Math.hypot(bx - ax, by - ay) || 1;
            var pad = (g.r + 4) / segLen;
            var cut0 = seg.t0 + (seg.t1 - seg.t0) * clamp(hit.t - pad, 0, 1);
            var cut1 = seg.t0 + (seg.t1 - seg.t0) * clamp(hit.t + pad, 0, 1);
            if (cut0 - seg.t0 > 0.015) next.push({ t0: seg.t0, t1: cut0 });
            if (seg.t1 - cut1 > 0.015) next.push({ t0: cut1, t1: seg.t1 });
          } else {
            next.push(seg);
          }
        });
        splits = next;
      });
      splits.forEach(function (seg) {
        walls.push({
          kind: 'vessel_wall',
          ax: sx + (ex - sx) * seg.t0,
          ay: sy + (ey - sy) * seg.t0,
          bx: sx + (ex - sx) * seg.t1,
          by: sy + (ey - sy) * seg.t1,
          r: wallThick * 0.52
        });
      });
    });
  }

  function build(terrainType, options) {
    options = options || {};
    var type = terrainType || 'skin';
    var eventType = options.eventType || 'infection';
    var organId = options.organId || type;
    var vessels = [];
    var walls = [];
    var hostCells = []; // ALL tissue cell obstacles live here! When ruptured, they vanish as physical obstacles!
    var gaps = [];
    var zones = []; // fibrin webs, mucus pools, gastric acid pool, cilia bed
    var portals = [];
    var woundZone = null;
    var spawnPoint = { x: 165, y: 1135 };
    var tissueEntry = { x: 760, y: 950 };
    var isFullVessel = type === 'vessel';
    var hasLowerBank = !isFullVessel && type !== 'trachea';
    var mapH = (isFullVessel || hasLowerBank) ? WORLD_H : (VESSEL_Y + 68 + 15 + 48);
    var gridH = Math.ceil(mapH / GRID_SIZE);
    var enemyBounds = {
      x0: 260,
      y0: 185,
      x1: WORLD_W - 160,
      y1: hasLowerBank ? WORLD_H - 110 : VESSEL_Y - 125
    };

    var cellPalettes = {
      skin: { fill: '#b86c64', rim: '#f7c1b2', nuc: '#5d2b3b', name: '真皮细胞' },
      muscle: { fill: '#bd4c5e', rim: '#f8aeb9', nuc: '#591e3a', name: '肌纤维细胞' },
      lung: { fill: '#638ca6', rim: '#bce9f7', nuc: '#2a415c', name: '肺泡上皮细胞' },
      trachea: { fill: '#5f98ad', rim: '#c4f2ff', nuc: '#29485e', name: '纤毛上皮细胞' },
      heart: { fill: '#c94b68', rim: '#ffa8be', nuc: '#631932', name: '心肌细胞' },
      stomach: { fill: '#be7c57', rim: '#fbd0a7', nuc: '#5d3124', name: '胃黏膜细胞' },
      liver: { fill: '#a95f50', rim: '#ebb09a', nuc: '#4f2222', name: '肝实质细胞' },
      kidney: { fill: '#a44e7f', rim: '#ffc5dc', nuc: '#54213e', name: '肾小管细胞' },
      gut: { fill: '#bc7f61', rim: '#fad3ae', nuc: '#5f352a', name: '肠上皮细胞' },
      vessel: { fill: '#9f4741', rim: '#e99f8c', nuc: '#4e1d20', name: '内皮细胞' }
    };
    var pal = cellPalettes[type] || cellPalettes.skin;

    if (isFullVessel) {
      // Wide arterial + lymphatic highway (Image 1 bottom-left & aorta)
      spawnPoint = { x: 145, y: 640 };
      tissueEntry = { x: 820, y: 640 };
      enemyBounds = { x0: 660, y0: 220, x1: WORLD_W - 240, y1: WORLD_H - 220 };

      vessels = [
        { x1: 30, y1: 640, x2: 720, y2: 640, hw: 145, speed: 88 },
        { x1: 680, y1: 640, x2: 1580, y2: 330, hw: 132, speed: 102 },
        { x1: 680, y1: 640, x2: 1580, y2: 950, hw: 132, speed: 102 },
        { x1: 1530, y1: 330, x2: WORLD_W - 40, y2: 470, hw: 138, speed: 94 },
        { x1: 1530, y1: 950, x2: WORLD_W - 40, y2: 810, hw: 138, speed: 94 },
        { x1: 1480, y1: 340, x2: 1480, y2: 940, hw: 104, speed: 56 },
        { x1: 1620, y1: 350, x2: 1620, y2: 930, hw: 104, speed: 56 }
      ];

      walls = [
        { kind: 'vessel_wall', ax: 30, ay: 486, bx: 685, by: 486, r: 10 },
        { kind: 'vessel_wall', ax: 685, ay: 486, bx: 1575, by: 192, r: 10 },
        { kind: 'vessel_wall', ax: 1575, ay: 192, bx: WORLD_W - 20, by: 325, r: 10 },
        { kind: 'vessel_wall', ax: 30, ay: 794, bx: 685, by: 794, r: 10 },
        { kind: 'vessel_wall', ax: 685, ay: 794, bx: 1575, by: 1088, r: 10 },
        { kind: 'vessel_wall', ax: 1575, ay: 1088, bx: WORLD_W - 20, by: 955, r: 10 },
        { kind: 'island', ax: 1020, ay: 640, bx: 1265, by: 640, r: 86 },
        { kind: 'island', ax: 1810, ay: 640, bx: 2045, by: 640, r: 72 }
      ];

      gaps = [
        { x: 700, y: 640, nx: 1, ny: 0, r: 72, label: '主动脉加速分叉', triggered: false, isVirtual: true }
      ];

      // Endothelial / lymph-node infectable cells anchored along vessel banks
      [
        [920, 410], [1220, 320], [1860, 355], [2140, 440],
        [920, 870], [1220, 960], [1860, 925], [2140, 840]
      ].forEach(function (pt, idx) {
        hostCells.push(makeCellObstacle('hc_' + idx, pt[0], pt[1], 28, 22, 0.2 * idx, type, pal));
      });
    } else {
      // One artery connects both banks through staggered openings.
      var vesselY = VESSEL_Y;
      var vesselHW = 68;
      var wallThick = 15; // pressed thin & crisp!
      spawnPoint = { x: 145, y: vesselY };
      tissueEntry = { x: 640, y: vesselY - 155 };

      vessels = [
        { x1: 20, y1: vesselY, x2: WORLD_W - 20, y2: vesselY, hw: vesselHW, speed: type === 'heart' ? 115 : 82 }
      ];

      var gapSides = hasLowerBank ? [-1, 1] : [-1];
      gapSides.forEach(function (side) {
        for (var x = side < 0 ? 430 : 300; x < WORLD_W - 100; x += 430) {
          gaps.push({
            x: x, y: vesselY + side * (vesselHW + wallThick * 0.5),
            nx: 0, ny: side, r: 23, label: (side < 0 ? '上' : '下') + '岸窄缝',
            triggered: false
          });
        }
      });

      addSlimVesselWalls(walls, 20, vesselY, WORLD_W - 20, vesselY, vesselHW, wallThick, gaps, null);

      // Build organ-specific LIVING INFECTABLE CELL OBSTACLES directly matching the 3 blueprints!
      var cid = 0;
      if (type === 'skin') {
        // Image 2: Epidermis bar across top + 4 staggered rows of oval dermal cells with generous navigable gaps!
        var rows = [235, 445, 655, 865];
        rows.forEach(function (ry, rIdx) {
          var count = 7;
          var xStart = rIdx % 2 === 0 ? 225 : 335;
          var xStep = 310;
          for (var c = 0; c < count; c++) {
            var cx = xStart + c * xStep + (hash(rIdx * 31 + c * 17) - 0.5) * 44;
            if (cx > WORLD_W - 190) continue;
            var cy = ry + (hash(rIdx * 19 + c * 43) - 0.5) * 34;
            var ovalRx = rIdx < 2 ? (54 + hash(cid * 11) * 18) : (40 + hash(cid * 13) * 14);
            var ovalRy = rIdx < 2 ? (24 + hash(cid * 7) * 7) : (27 + hash(cid * 9) * 8);
            var tilt = (hash(cid * 23) - 0.5) * 0.22;
            hostCells.push(makeCellObstacle('hc_' + (cid++), cx, cy, ovalRx, ovalRy, tilt, type, pal));
          }
        });
        zones = [
          { kind: 'fibrin', x: 780, y: 540, r: 135 },
          { kind: 'fibrin', x: 1490, y: 490, r: 145 },
          { kind: 'fibrin', x: 1980, y: 680, r: 125 }
        ];
      } else if (type === 'muscle') {
        // Image 1 bottom-center: Oblique rows of elongated spindle-shaped striated muscle fiber cells!
        var mRows = [240, 470, 700, 910];
        mRows.forEach(function (ry, rIdx) {
          var xStart = rIdx % 2 === 0 ? 260 : 390;
          for (var c = 0; c < 6; c++) {
            var cx = xStart + c * 355 + (hash(rIdx * 17 + c * 29) - 0.5) * 40;
            if (cx > WORLD_W - 210) continue;
            var cy = ry + (hash(rIdx * 23 + c * 13) - 0.5) * 30;
            hostCells.push(makeCellObstacle('hc_' + (cid++), cx, cy, 88, 26, -0.34, type, pal));
          }
        });
      } else if (type === 'liver') {
        // Image 1 middle-left: Parallel hepatic sinusoid columns of round hepatocytes with narrow channels!
        var colXs = [320, 620, 920, 1220, 1520, 1820, 2120];
        colXs.forEach(function (lx, cIdx) {
          for (var r = 0; r < 4; r++) {
            var ly = 225 + r * 205 + (cIdx % 2 === 0 ? 0 : 52);
            if (ly > 945) continue;
            hostCells.push(makeCellObstacle('hc_' + (cid++), lx, ly, 42, 38, hash(cid * 19) * 0.5, type, pal));
          }
        });
      } else if (type === 'lung') {
        // Image 1 top-left: Alveolar chambers formed by curved rings of alveolar epithelial cells!
        var sacs = [
          { cx: 560, cy: 480, r: 215 },
          { cx: 1260, cy: 520, r: 235 },
          { cx: 1950, cy: 470, r: 215 }
        ];
        sacs.forEach(function (sac, sIdx) {
          for (var k = 0; k < 7; k++) {
            // Leave bottom & top openings so players and enemies move freely into/out of alveolar sacs
            var a = -Math.PI * 0.78 + k * (Math.PI * 1.56 / 6);
            if (Math.abs(a - Math.PI * 0.5) < 0.38) continue;
            var px = sac.cx + Math.cos(a) * sac.r;
            var py = sac.cy + Math.sin(a) * sac.r;
            hostCells.push(makeCellObstacle('hc_' + (cid++), px, py, 46, 26, a + Math.PI * 0.5, type, pal));
          }
        });
        for (var cx = 155; cx < WORLD_W - 90; cx += 180) {
          hostCells.push(makeCellObstacle('hc_' + cid++, cx, 963, 40, 21, 0.1, type, pal));
          hostCells.push(makeCellObstacle('hc_' + cid++, cx + 48, 695, 37, 24, -0.12, type, pal));
        }
        zones = [{ kind: 'cilia', x: WORLD_W * 0.5, y: 1015, w: WORLD_W - 220, h: 64 }];
      } else if (type === 'kidney') {
        for (var kx = 310; kx < WORLD_W - 180; kx += 520) {
          for (var ki = 0; ki < 7; ki++) {
            var ka = ki * TAU / 8 + kx * 0.012;
            hostCells.push(makeCellObstacle('hc_' + cid++, kx + 136 * Math.cos(ka),
              340 + 133 * Math.sin(ka), 45, 26, ka + Math.PI / 2, type, pal));
          }
          for (var j = 0; j < 4; j++) {
            hostCells.push(makeCellObstacle('hc_' + cid++, kx - 145 + j * 107,
              720 + 105 * Math.sin(j * 1.4), 56, 24, Math.cos(j * 1.4), type, pal));
          }
        }
      } else if (type === 'trachea') {
        // 1.3 A: Remove lower map half; cilia airway surface at top + dense infectable cell buffer band between trachea surface and blood vessel!
        zones = [{ kind: 'cilia', x: WORLD_W * 0.5, y: 150, w: WORLD_W - 160, h: 96 }];
        // Row 1: Tracheal ciliated surface epithelium (just below cilia)
        for (var tx = 215; tx <= WORLD_W - 210; tx += 250) {
          hostCells.push(makeCellObstacle('hc_' + (cid++), tx, 270, 52, 26, 0, type, pal));
        }
        // Rows 2-4: Submucosal cell buffer band between tracheal surface and vessel (all infectable, simulating tracheitis)
        var bufRows = [470, 685, 900];
        bufRows.forEach(function (by, rIdx) {
          var startX = rIdx % 2 === 0 ? 270 : 185;
          for (var bx = startX; bx <= WORLD_W - 180; bx += 235) {
            var jx = (hash(rIdx * 41 + bx) - 0.5) * 28;
            var jy = (hash(rIdx * 19 + bx) - 0.5) * 22;
            hostCells.push(makeCellObstacle('hc_' + (cid++), bx + jx, by + jy, 48, 25, (hash(cid * 17) - 0.5) * 0.16, type, pal));
          }
        });
      } else if (type === 'stomach') {
        // Image 1 upper-middle-left: Top gastric acid zone + dense mucosal cell wall rows!
        zones = [{ kind: 'acid', x: WORLD_W * 0.5, y: 215, w: WORLD_W - 140, h: 260 }];
        for (var sx = 240; sx <= WORLD_W - 220; sx += 265) {
          hostCells.push(makeCellObstacle('hc_' + (cid++), sx, 435, 54, 30, 0, type, pal));
          hostCells.push(makeCellObstacle('hc_' + (cid++), sx + 120, 680, 58, 30, 0.08, type, pal));
          hostCells.push(makeCellObstacle('hc_' + (cid++), sx + 30, 900, 52, 28, -0.06, type, pal));
        }
      } else if (type === 'heart') {
        // Image 1 top-right: Branching myocardial cells flanking pulsatile coronary flow
        var hRows = [235, 465, 695, 905];
        hRows.forEach(function (ry, rIdx) {
          for (var c = 0; c < 6; c++) {
            var cx = (rIdx % 2 ? 360 : 240) + c * 365;
            if (cx > WORLD_W - 220) continue;
            hostCells.push(makeCellObstacle('hc_' + (cid++), cx, ry, 76, 28, rIdx % 2 ? 0.16 : -0.16, type, pal));
          }
        });
      } else {
        // gut (Image 1 middle-left): Wavy villi ridges built out of infectable enterocytes + mucus pools!
        for (var gx = 260; gx <= WORLD_W - 240; gx += 320) {
          var waveY = (Math.floor(gx / 320) % 2 === 0) ? 260 : 390;
          hostCells.push(makeCellObstacle('hc_' + (cid++), gx, waveY, 34, 62, 0.12, type, pal));
          hostCells.push(makeCellObstacle('hc_' + (cid++), gx + 145, 760 - (waveY - 260), 34, 62, -0.12, type, pal));
        }
        zones = [
          { kind: 'mucus', x: 860, y: 540, r: 125 },
          { kind: 'mucus', x: 1640, y: 560, r: 130 }
        ];
      }
    }

    if (hasLowerBank) {
      // Preserve an open approach to each slit and a second, deeper tissue bank.
      for (var row = 0; row < 3; row++) {
        for (var col = 0; col < 12; col++) {
          var px = 115 + col * 218 + (row % 2) * 92;
          var py = 1420 + row * 198 + 38 * Math.sin(col + row);
          var longCell = type === 'muscle' || type === 'heart';
          hostCells.push(makeCellObstacle('hc_' + cid++, px, py, longCell ? 76 : 42 + 12 * hash(cid),
            longCell ? 19 : 29, longCell ? -0.48 : Math.sin(col) * 0.38, type, pal));
        }
      }
    }

    // Bleeding wound surface breach (TOP epidermal surface for skin/wound maps, never pulls pathogens!)
    if (eventType === 'wound' && !isFullVessel) {
      woundZone = {
        x: WORLD_W * 0.5,
        y: 68,
        halfW: 360,
        reachY: 430,
        dangerY: 162,
        spawnPoints: [
          { x: WORLD_W * 0.5 - 220, y: 122 },
          { x: WORLD_W * 0.5, y: 122 },
          { x: WORLD_W * 0.5 + 220, y: 122 }
        ]
      };
    }

    // Helper: currently active solid obstacles = permanent walls + non-ruptured living hostCells!
    var solidCache;
    function activeSolids() {
      if (solidCache) return solidCache;
      var list = walls.slice();
      for (var i = 0; i < hostCells.length; i++) {
        if (hostCells[i].state !== 'ruptured') list.push(hostCells[i]);
      }
      solidCache = list;
      return list;
    }

    function pointInVessel(x, y) {
      var best = null, bestDist = Infinity;
      for (var i = 0; i < vessels.length; i++) {
        var v = vessels[i];
        var hit = closestOnSegment(x, y, v.x1, v.y1, v.x2, v.y2);
        if (hit.dist <= v.hw && hit.dist < bestDist) {
          bestDist = hit.dist;
          best = v;
        }
      }
      return best;
    }

    function isClearTissuePoint(x, y, radius) {
      if (x < radius + 24 || x > WORLD_W - radius - 24 || y < radius + 90 || y > mapH - radius - 24) return false;
      if (!isFullVessel && pointInVessel(x, y)) return false;
      if (isFullVessel && !pointInVessel(x, y)) return false;
      var solids = activeSolids();
      for (var i = 0; i < solids.length; i++) {
        var s = solids[i];
        if (closestOnSegment(x, y, s.ax, s.ay, s.bx, s.by).dist < s.r + radius + 5) return false;
      }
      return true;
    }

    // Precompute validated entry, exit & tissue-side guard slots for every narrow endothelial slit
    gaps.forEach(function (g) {
      g.entry = { x: g.x - g.nx * 34, y: g.y - g.ny * 34 };
      g.exit = { x: g.x + g.nx * 74, y: g.y + g.ny * 74 };
      if (!isClearTissuePoint(g.exit.x, g.exit.y, 18)) {
        for (var d = 64; d <= 180; d += 18) {
          var tx = g.x + g.nx * d, ty = g.y + g.ny * d;
          if (isClearTissuePoint(tx, ty, 18)) { g.exit = { x: tx, y: ty }; break; }
        }
      }
      g.guardSlots = [];
      var tangX = -g.ny, tangY = g.nx;
      [[78, 0], [92, -52], [92, 52], [126, -28], [126, 28]].forEach(function (pair) {
        var sx = g.x + g.nx * pair[0] + tangX * pair[1];
        var sy = g.y + g.ny * pair[0] + tangY * pair[1];
        if (isClearTissuePoint(sx, sy, 18)) g.guardSlots.push({ x: sx, y: sy });
      });
      if (!g.guardSlots.length) g.guardSlots.push(g.exit);
    });

    // Vascular transit portals at both ends of the vessel (for Free Mode organ hopping!)
    var orgData = window.BodyWorldData && window.BodyWorldData.organs[organId];
    var neighbors = (orgData && orgData.neighbors)
      ? orgData.neighbors.filter(function (id) { return id !== 'marrow'; })
      : ['vessel'];
    if (isFullVessel) {
      portals = [
        { x: WORLD_W - 95, y: 465, r: 52, targetOrgan: neighbors[0] || 'lung', label: '血管传送 → ' + ((window.BodyWorldData && window.BodyWorldData.organs[neighbors[0] || 'lung'].short) || '肺泡') },
        { x: WORLD_W - 95, y: 815, r: 52, targetOrgan: neighbors[1] || 'gut', label: '血管传送 → ' + ((window.BodyWorldData && window.BodyWorldData.organs[neighbors[1] || 'gut'].short) || '肠道') }
      ];
    } else {
      var p1 = neighbors[0] || 'vessel';
      var p2 = neighbors[1] || 'vessel';
      portals = [
        { x: 76, y: VESSEL_Y, r: 44, targetOrgan: p1, label: '血管传送 → ' + ((window.BodyWorldData && window.BodyWorldData.organs[p1].short) || '主动脉') },
        { x: WORLD_W - 84, y: VESSEL_Y, r: 44, targetOrgan: p2, label: '血管传送 → ' + ((window.BodyWorldData && window.BodyWorldData.organs[p2].short) || '主动脉') }
      ];
    }

    // Dynamic walkability grid — rebuilt whenever an infected tissue-cell obstacle bursts and disappears!
    var blockedFriendly = new Uint8Array(GRID_W * gridH);
    var blockedEnemy = new Uint8Array(GRID_W * gridH);
    var gridVersion = 0, gridDirty = false;

    function rebuildWalkGrid() {
      blockedFriendly.fill(0);
      blockedEnemy.fill(0);
      var solids = activeSolids();
      for (var gy = 0; gy < gridH; gy++) {
        for (var gx = 0; gx < GRID_W; gx++) {
          var wx = (gx + 0.5) * GRID_SIZE;
          var wy = (gy + 0.5) * GRID_SIZE;
          var idx = gy * GRID_W + gx;
          var inGap = gaps.some(function (g) {
            return Math.hypot(wx - g.x, wy - g.y) < g.r + 24;
          });
          for (var s = 0; s < solids.length; s++) {
            var o = solids[s];
            var hit = closestOnSegment(wx, wy, o.ax, o.ay, o.bx, o.by);
            if (hit.dist < o.r + 17) {
              if (!inGap || o.kind !== 'vessel_wall') blockedFriendly[idx] = 1;
            }
            if (hit.dist < o.r + 15) blockedEnemy[idx] = 1;
          }
          if (!isFullVessel && pointInVessel(wx, wy) && !inGap) {
            blockedEnemy[idx] = 1;
          }
        }
      }
      gridDirty = false;
    }
    rebuildWalkGrid();

    function markCellRuptured(cell) {
      if (!cell || cell.state === 'ruptured') return;
      cell.state = 'ruptured';
      cell.hp = 0;
      cell.exposedUntil = 0;
      solidCache = null;
      gridVersion++;
      gridDirty = true;
    }

    // Pre-bake ONLY static stroma, vessel lumen, ground zones, and permanent vessel walls!
    // Living tissue cell obstacles are drawn dynamically so they glow when infected and VANISH when ruptured!
    var baked = document.createElement('canvas');
    baked.width = WORLD_W;
    baked.height = mapH;
    bakeStaticBase(baked.getContext('2d'), type, vessels, walls, zones, mapH, hasLowerBank);

    // Animated red blood cells streaming along vessels
    var rbcs = [];
    vessels.forEach(function (v, vi) {
      var len = Math.hypot(v.x2 - v.x1, v.y2 - v.y1);
      var count = Math.max(10, Math.floor(len / 72));
      for (var i = 0; i < count; i++) {
        rbcs.push({
          vi: vi,
          t: (i + hash(vi * 31 + i)) / count,
          lat: (hash(vi * 71 + i * 3) - 0.5) * 1.4,
          r: 7 + hash(vi * 19 + i) * 4.5,
          rot: hash(vi * 53 + i) * TAU,
          spin: (hash(vi * 97 + i) - 0.5) * 1.5
        });
      }
    });

    // Item D: Wound outflow NEVER pulls pathogens; decays in 25% / 50% / 75% tiers!
    function woundTierMultiplier(repairPct) {
      if (repairPct >= 100) return 0;
      if (repairPct >= 75) return 0.20;
      if (repairPct >= 50) return 0.45;
      if (repairPct >= 25) return 0.75;
      return 1.0;
    }

    function flowAt(x, y, time, isFriendly, woundRepairPct) {
      // Blend overlapping vessel segments smoothly so crossing arterial bifurcations never snaps direction!
      var sumVx = 0, sumVy = 0, sumW = 0;
      var pulse = type === 'heart' ? (1 + 0.34 * Math.sin(time * 5.6)) : (1 + 0.16 * Math.sin(time * 4.2));
      for (var vi = 0; vi < vessels.length; vi++) {
        var v = vessels[vi];
        var hit = closestOnSegment(x, y, v.x1, v.y1, v.x2, v.y2);
        if (hit.dist <= v.hw) {
          var dx = v.x2 - v.x1, dy = v.y2 - v.y1;
          var len = Math.hypot(dx, dy) || 1;
          var w = 1.0 - (hit.dist / (v.hw + 8)) * 0.7;
          sumVx += (dx / len) * v.speed * pulse * w;
          sumVy += (dy / len) * v.speed * pulse * w;
          sumW += w;
        }
      }
      if (sumW > 0) {
        return {
          vx: sumVx / sumW,
          vy: sumVy / sumW,
          inVessel: true,
          sheltered: false,
          inWoundDanger: false,
          inAcid: false
        };
      }

      var resVx = 0, resVy = 0, sheltered = false, inWoundDanger = false, inAcid = false;

      // Wound outward pull: FRIENDLY ONLY (never pulls pathogens!), 25/50/75% tiered decay!
      if (woundZone && isFriendly) {
        var pct = typeof woundRepairPct === 'number' ? woundRepairPct : 0;
        var tier = woundTierMultiplier(pct);
        if (tier > 0 && Math.abs(x - woundZone.x) < woundZone.halfW + 180 && y < woundZone.reachY) {
          var horizFactor = clamp(1 - Math.max(0, Math.abs(x - woundZone.x) - woundZone.halfW) / 180, 0, 1);
          var vertFactor = clamp(1 - (y - woundZone.y) / (woundZone.reachY - woundZone.y), 0, 1);
          var pull = (30 + vertFactor * vertFactor * 155) * horizFactor * tier;
          resVy -= pull; // pulls UP toward the bleeding epidermal surface!
          if (y <= woundZone.dangerY && Math.abs(x - woundZone.x) <= woundZone.halfW) {
            inWoundDanger = true;
          }
        }
      }

      // Lung periodic breathing wind (living alveolar cells shield you!)
      if (type === 'lung') {
        var cycle = Math.sin(time * 0.85);
        var wind = Math.abs(cycle) > 0.25 ? Math.sign(cycle) * (Math.abs(cycle) - 0.25) * 115 : 0;
        if (wind !== 0) {
          for (var i = 0; i < hostCells.length; i++) {
            var hc = hostCells[i];
            if (hc.state === 'ruptured') continue;
            var withinY = Math.abs(y - hc.y) < hc.r + 24;
            var behind = wind > 0 ? (x > hc.x && x < hc.x + 115) : (x < hc.x && x > hc.x - 115);
            if (withinY && behind) { sheltered = true; break; }
          }
        }
        if (!sheltered) resVx += wind;
      }

      // Trachea upward ciliary flow
      if (type === 'trachea') {
        if (isFriendly && y < VESSEL_Y) resVy -= 18;
      }

      // Stomach gastric acid zone check
      if (type === 'stomach') {
        for (var z = 0; z < zones.length; z++) {
          var zn = zones[z];
          if (zn.kind === 'acid' && Math.abs(y - zn.y) <= zn.h * 0.5 && Math.abs(x - zn.x) <= zn.w * 0.5) {
            inAcid = true;
          }
        }
      }

      return { vx: resVx, vy: resVy, inVessel: false, sheltered: sheltered, inWoundDanger: inWoundDanger, inAcid: inAcid };
    }

    function speedModifierAt(x, y, isFriendly, radius) {
      var mult = 1;
      for (var i = 0; i < zones.length; i++) {
        var z = zones[i];
        if (z.kind === 'fibrin') {
          if (Math.hypot(x - z.x, y - z.y) < z.r) {
            mult *= isFriendly ? 0.88 : (radius >= 12 ? 0.36 : 0.62);
          }
        } else if (z.kind === 'mucus') {
          if (Math.hypot(x - z.x, y - z.y) < z.r) {
            mult *= isFriendly ? 0.80 : 0.68;
          }
        }
      }
      return mult;
    }

    function resolveCollision(entity, isFriendly) {
      var pad = entity.r + 16;
      entity.x = clamp(entity.x, pad, WORLD_W - pad);
      entity.y = clamp(entity.y, isFullVessel ? pad : Math.max(pad, 78), mapH - pad);

      // Detect narrow endothelial slit passage (require lateral alignment inside slit opening!)
      var nearGap = null;
      for (var g = 0; g < gaps.length; g++) {
        var gap = gaps[g];
        if (gap.isVirtual) continue;
        var gx = entity.x - gap.x, gy = entity.y - gap.y;
        var along = gx * gap.nx + gy * gap.ny;
        var tang = Math.abs(-gx * gap.ny + gy * gap.nx);
        if (Math.abs(along) < 36 && tang < gap.r + 6) {
          nearGap = gap;
          break;
        }
      }

      var wasSqueezing = !!entity.squeezing;
      // Blend between normal and compressed shapes across the slit boundary.
      entity.squeezing = !!(isFriendly && nearGap);
      if (nearGap) entity.squeezeAngle = Math.atan2(nearGap.ny, nearGap.nx);
      entity.squeezeGap = entity.squeezing ? nearGap : null;
      var crossedNow = entity.squeezing && !wasSqueezing;

      var solids = activeSolids();
      for (var pass = 0; pass < 2; pass++) {
        for (var i = 0; i < solids.length; i++) {
          var s = solids[i];
          var margin = entity.r + s.r;
          if (entity.x < Math.min(s.ax, s.bx) - margin || entity.x > Math.max(s.ax, s.bx) + margin ||
              entity.y < Math.min(s.ay, s.by) - margin || entity.y > Math.max(s.ay, s.by) + margin) continue;
          var effR = entity.r;
          // Inside a narrow slit, immune cells compress laterally (~56% width) while still colliding with solid wall ends!
          if (isFriendly && nearGap && s.kind === 'vessel_wall') {
            effR = Math.max(7, entity.r * 0.52);
          }
          var hit = closestOnSegment(entity.x, entity.y, s.ax, s.ay, s.bx, s.by);
          var minDist = s.r + effR;
          if (hit.dist < minDist) {
            var nx = hit.dist > 0.001 ? hit.dx / hit.dist : 0;
            var ny = hit.dist > 0.001 ? hit.dy / hit.dist : -1;
            var push = minDist - hit.dist;
            entity.x += nx * push;
            entity.y += ny * push;
          }
        }
      }

      // Non-stray tissue enemies cannot leak backward into the slim blood vessel
      if (!isFriendly && !isFullVessel && !entity.stray && pointInVessel(entity.x, entity.y)) {
        if (typeof entity.prevX === 'number' && !pointInVessel(entity.prevX, entity.prevY)) {
          entity.x = entity.prevX;
          entity.y = entity.prevY;
        } else {
          entity.y = VESSEL_Y + (entity.y < VESSEL_Y ? -1 : 1) * (88 + entity.r);
        }
      }

      return { crossedGap: crossedNow ? nearGap : null, inVessel: !!pointInVessel(entity.x, entity.y) };
    }

    function computeFlowField(targetX, targetY, isFriendly) {
      if (gridDirty) rebuildWalkGrid();
      var blocked = isFriendly ? blockedFriendly : blockedEnemy;
      var distGrid = new Int16Array(GRID_W * gridH);
      distGrid.fill(-1);
      var tx = clamp(Math.floor(targetX / GRID_SIZE), 0, GRID_W - 1);
      var ty = clamp(Math.floor(targetY / GRID_SIZE), 0, gridH - 1);
      var startIdx = ty * GRID_W + tx;
      if (blocked[startIdx]) {
        var found = -1, bestR = 99, bestX = tx, bestY = ty;
        for (var ry = -2; ry <= 2; ry++) {
          for (var rx = -2; rx <= 2; rx++) {
            var nx = tx + rx, ny = ty + ry;
            if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= gridH) continue;
            var ni = ny * GRID_W + nx;
            var r2 = rx * rx + ry * ry;
            if (!blocked[ni] && r2 < bestR) { bestR = r2; found = ni; bestX = nx; bestY = ny; }
          }
        }
        if (found >= 0) { startIdx = found; tx = bestX; ty = bestY; }
      }
      var qx = new Int16Array(GRID_W * gridH);
      var qy = new Int16Array(GRID_W * gridH);
      var head = 0, tail = 0;
      distGrid[startIdx] = 0;
      qx[tail] = tx; qy[tail] = ty; tail++;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (head < tail) {
        var cx = qx[head], cy = qy[head]; head++;
        var cd = distGrid[cy * GRID_W + cx];
        for (var d = 0; d < 4; d++) {
          var nx = cx + dirs[d][0], ny = cy + dirs[d][1];
          if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= gridH) continue;
          var ni = ny * GRID_W + nx;
          if (distGrid[ni] !== -1 || blocked[ni]) continue;
          distGrid[ni] = cd + 1;
          qx[tail] = nx; qy[tail] = ny; tail++;
        }
      }
      return distGrid;
    }

    function sampleFlow(distGrid, x, y, fallbackX, fallbackY) {
      var gx = clamp(Math.floor(x / GRID_SIZE), 0, GRID_W - 1);
      var gy = clamp(Math.floor(y / GRID_SIZE), 0, gridH - 1);
      var curD = distGrid[gy * GRID_W + gx];
      if (curD === 0) {
        var fx = fallbackX - x, fy = fallbackY - y, fl = Math.hypot(fx, fy) || 1;
        return { x: fx / fl, y: fy / fl };
      }
      var bestD = curD > 0 ? curD : 32767;
      var bestX = 0, bestY = 0, hasBest = false;
      var scan = curD > 0 ? 1 : 2;
      for (var oy = -scan; oy <= scan; oy++) {
        for (var ox = -scan; ox <= scan; ox++) {
          if (!ox && !oy) continue;
          var nx = gx + ox, ny = gy + oy;
          if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= gridH) continue;
          var d = distGrid[ny * GRID_W + nx];
          if (d < 0) continue;
          if (curD > 0 && ox !== 0 && oy !== 0) {
            if (distGrid[gy * GRID_W + nx] < 0 || distGrid[ny * GRID_W + gx] < 0) continue;
          }
          if (d < bestD) {
            bestD = d;
            bestX = (nx + 0.5) * GRID_SIZE;
            bestY = (ny + 0.5) * GRID_SIZE;
            hasBest = true;
          }
        }
      }
      if (hasBest) {
        var tx = bestX - x, ty = bestY - y, tl = Math.hypot(tx, ty) || 1;
        return { x: tx / tl, y: ty / tl };
      }
      var rx = fallbackX - x, ry = fallbackY - y, rl = Math.hypot(rx, ry) || 1;
      return { x: rx / rl, y: ry / rl };
    }

    function pickEnemySpawn(rng, radius) {
      var minR = radius || 18;
      for (var tries = 0; tries < 90; tries++) {
        var x = enemyBounds.x0 + rng() * (enemyBounds.x1 - enemyBounds.x0);
        var y = enemyBounds.y0 + rng() * (enemyBounds.y1 - enemyBounds.y0);
        if (isClearTissuePoint(x, y, minR + 5)) return { x: x, y: y };
      }
      return isFullVessel ? { x: 1320, y: 340 } : { x: WORLD_W * 0.5, y: 540 };
    }

    function drawBackground(ctx, camX, camY, viewW, viewH, time, opts) {
      opts = opts || {};
      var woundRepairPct = typeof opts.woundRepairPct === 'number' ? opts.woundRepairPct : (opts.woundOpen === false ? 100 : 0);
      var woundOpen = woundRepairPct < 100;
      var showPortals = !!opts.showPortals;
      var sx = clamp(Math.floor(camX), 0, WORLD_W - 1);
      var sy = clamp(Math.floor(camY), 0, mapH - 1);
      var sw = Math.min(Math.ceil(viewW) + 2, WORLD_W - sx);
      var sh = Math.min(Math.ceil(viewH) + 2, mapH - sy);
      if (sw > 0 && sh > 0) ctx.drawImage(baked, sx, sy, sw, sh, sx, sy, sw, sh);

      ctx.save();
      // Animated red blood cells streaming along vessels
      for (var i = 0; i < rbcs.length; i++) {
        var rbc = rbcs[i];
        var v = vessels[rbc.vi];
        var dx = v.x2 - v.x1, dy = v.y2 - v.y1;
        var len = Math.hypot(dx, dy) || 1;
        var progress = (rbc.t + time * (v.speed / len) * 0.85) % 1;
        var nx = -dy / len, ny = dx / len;
        var rx = v.x1 + dx * progress + nx * rbc.lat * (v.hw - 12);
        var ry = v.y1 + dy * progress + ny * rbc.lat * (v.hw - 12);
        if (rx < camX - 30 || rx > camX + viewW + 30 || ry < camY - 30 || ry > camY + viewH + 30) continue;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(rbc.rot + time * rbc.spin);
        ctx.scale(1, 0.72);
        ctx.beginPath(); ctx.arc(0, 0, rbc.r, 0, TAU);
        ctx.fillStyle = 'rgba(188, 36, 48, 0.44)'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, rbc.r * 0.46, 0, TAU);
        ctx.fillStyle = 'rgba(104, 14, 22, 0.56)'; ctx.fill();
        ctx.restore();
      }

      // Draw periodic narrow endothelial slits along slim vessel wall
      if (!isFullVessel) {
        for (var g = 0; g < gaps.length; g++) {
          var gap = gaps[g];
          if (gap.x < camX - 90 || gap.x > camX + viewW + 90 || gap.y < camY - 90 || gap.y > camY + viewH + 90) continue;
          var pulse = 0.5 + 0.5 * Math.sin(time * 3.6 + g);
          var gg = ctx.createRadialGradient(gap.x, gap.y, 2, gap.x, gap.y, gap.r + 18);
          gg.addColorStop(0, 'rgba(130, 255, 226, ' + (0.34 + pulse * 0.2) + ')');
          gg.addColorStop(1, 'rgba(130, 255, 226, 0)');
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(gap.x, gap.y, gap.r + 18, 0, TAU); ctx.fill();

          ctx.save();
          ctx.translate(gap.x, gap.y);
          ctx.rotate(Math.atan2(gap.ny, gap.nx));
          ctx.strokeStyle = 'rgba(205, 255, 240, ' + (0.48 + pulse * 0.4) + ')';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          var ox = ((time * 24) % 10) - 5;
          ctx.beginPath(); ctx.moveTo(ox - 4, -6); ctx.lineTo(ox + 3, 0); ctx.lineTo(ox - 4, 6); ctx.stroke();
          ctx.restore();
        }
      }

      // Top epidermal bleeding breach (with 25/50/75% visual outflow attenuation!)
      if (woundZone) {
        var wx0 = woundZone.x - woundZone.halfW;
        var ww = woundZone.halfW * 2;
        if (woundOpen) {
          var tier = woundTierMultiplier(woundRepairPct);
          var wg = ctx.createLinearGradient(woundZone.x, 68, woundZone.x, woundZone.reachY);
          wg.addColorStop(0, 'rgba(255, 58, 92, ' + (0.46 * tier + 0.12) + ')');
          wg.addColorStop(0.45, 'rgba(220, 38, 68, ' + (0.20 * tier) + ')');
          wg.addColorStop(1, 'rgba(220, 38, 68, 0)');
          ctx.fillStyle = wg;
          ctx.fillRect(wx0, 68, ww, woundZone.reachY - 68);

          ctx.strokeStyle = 'rgba(255, 138, 156, ' + (0.35 + 0.4 * tier) + ')';
          ctx.lineWidth = 2;
          for (var s = 0; s < 12; s++) {
            var sx2 = wx0 + 24 + s * ((ww - 48) / 11);
            var sy2 = woundZone.reachY - 40 - ((time * (135 * tier + 25) + s * 37) % 240);
            ctx.beginPath(); ctx.moveTo(sx2, sy2); ctx.lineTo(sx2, sy2 - 26); ctx.stroke();
          }
          ctx.font = '700 13px "PingFang SC", sans-serif';
          ctx.fillStyle = '#ffd5dd';
          ctx.textAlign = 'center';
          ctx.fillText('⚠ 表皮破口 · 外流强度 ' + Math.round(tier * 100) + '%（勿靠近，不拉病原体）', woundZone.x, 94);
        } else {
          var cg = ctx.createLinearGradient(woundZone.x, 68, woundZone.x, 165);
          cg.addColorStop(0, 'rgba(255, 214, 118, 0.36)');
          cg.addColorStop(1, 'rgba(255, 214, 118, 0)');
          ctx.fillStyle = cg;
          ctx.fillRect(wx0, 68, ww, 97);
          ctx.font = '700 13px "PingFang SC", sans-serif';
          ctx.fillStyle = '#ffe9a8';
          ctx.textAlign = 'center';
          ctx.fillText('✓ 表皮创口已修复封口 · 增援停止', woundZone.x, 94);
        }
      }

      // Draw LIVING INFECTABLE CELL OBSTACLES dynamically (vanish completely when ruptured!)
      for (var hc = 0; hc < hostCells.length; hc++) {
        var cell = hostCells[hc];
        if (cell.x + cell.rx + 25 < camX || cell.x - cell.rx - 25 > camX + viewW ||
            cell.y + cell.ry + 25 < camY || cell.y - cell.ry - 25 > camY + viewH) continue;
        drawCellObstacle(ctx, cell, time);
      }

      // Lung breathing wind streaks
      if (type === 'lung') {
        var cycle = Math.sin(time * 0.85);
        if (Math.abs(cycle) > 0.25) {
          var dir = Math.sign(cycle);
          var alpha = Math.min(0.42, (Math.abs(cycle) - 0.25) * 0.6);
          ctx.strokeStyle = dir > 0 ? 'rgba(165, 240, 255, ' + alpha + ')' : 'rgba(255, 225, 165, ' + alpha + ')';
          ctx.lineWidth = 2;
          for (var w = 0; w < 22; w++) {
            var wy = 140 + ((w * 53) % (WORLD_H - 340));
            var wx = 120 + (((time * 240 * dir + w * 193) % (WORLD_W - 240)) + (WORLD_W - 240)) % (WORLD_W - 240);
            ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + dir * 56, wy); ctx.stroke();
          }
        }
      }

      // Vascular transit portals in Free Mode
      if (showPortals && portals.length) {
        portals.forEach(function (pt, idx) {
          if (pt.x < camX - 90 || pt.x > camX + viewW + 90 || pt.y < camY - 90 || pt.y > camY + viewH + 90) return;
          var pPulse = 0.5 + 0.5 * Math.sin(time * 3.4 + idx);
          var pg = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, pt.r + 14);
          pg.addColorStop(0, 'rgba(130, 238, 255, ' + (0.36 + pPulse * 0.2) + ')');
          pg.addColorStop(1, 'rgba(130, 238, 255, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r + 14, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(164, 244, 255, ' + (0.55 + pPulse * 0.35) + ')';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * 0.72, 0, TAU); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '600 11px "PingFang SC", sans-serif';
          ctx.fillStyle = '#d7f9ff';
          ctx.textAlign = 'center';
          ctx.fillText(pt.label, pt.x, pt.y - pt.r * 0.88);
        });
      }
      ctx.restore();
    }

    return {
      type: type,
      eventType: eventType,
      width: WORLD_W,
      height: mapH,
      hasLowerBank: hasLowerBank,
      vesselY: VESSEL_Y,
      vessels: vessels,
      walls: walls,
      get obstacles() { return hostCells.filter(function (c) { return c.state !== 'ruptured'; }); },
      getActiveSolids: activeSolids,
      getGridVersion: function () { return gridVersion; },
      markCellRuptured: markCellRuptured,
      woundTierMultiplier: woundTierMultiplier,
      gaps: gaps,
      zones: zones,
      hostCells: hostCells,
      woundZone: woundZone,
      portals: portals,
      spawnPoint: spawnPoint,
      tissueEntry: tissueEntry,
      isFullVessel: isFullVessel,
      flowAt: flowAt,
      speedModifierAt: speedModifierAt,
      resolveCollision: resolveCollision,
      computeFlowField: computeFlowField,
      sampleFlow: sampleFlow,
      drawBackground: drawBackground,
      pointInVessel: pointInVessel,
      pickEnemySpawn: pickEnemySpawn
    };
  }

  // Draw a living tissue cell obstacle (healthy, subtly latent, pulsing infected, or dead faded scar!)
  function drawCellObstacle(c, cell, time) {
    c.save();
    c.translate(cell.x, cell.y);
    c.rotate(cell.angle || 0);

    if (cell.state === 'ruptured') {
      // Obstacle is GONE — only a faint flat tissue scar remains, fully walkable!
      c.strokeStyle = 'rgba(180, 120, 130, 0.16)';
      c.lineWidth = 1.2;
      c.setLineDash([4, 5]);
      c.beginPath();
      c.ellipse(0, 0, cell.rx * 0.72, cell.ry * 0.72, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.restore();
      return;
    }

    var pal = cell.palette;
    var infected = cell.state === 'infected';
    var latent = cell.state === 'latent';
    var exposed = cell.exposedUntil > time;
    var breath = 1 + 0.018 * Math.sin(time * 2.1 + cell.x * 0.02);
    c.scale(breath, breath);

    // Soft organic shadow
    c.shadowColor = 'rgba(16, 4, 8, 0.45)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 3;

    var grad = c.createRadialGradient(-cell.rx * 0.25, -cell.ry * 0.25, 4, 0, 0, Math.max(cell.rx, cell.ry));
    if (infected) {
      grad.addColorStop(0, '#ff8eb0');
      grad.addColorStop(0.55, '#c83b6b');
      grad.addColorStop(1, '#681a39');
    } else if (latent) {
      // Latent cells look subtly darker/deceptive so AI ignores them until exposed by antibodies!
      grad.addColorStop(0, '#b57488');
      grad.addColorStop(0.6, '#7e3d59');
      grad.addColorStop(1, '#4c2139');
    } else {
      grad.addColorStop(0, pal.rim);
      grad.addColorStop(0.45, pal.fill);
      grad.addColorStop(1, pal.nuc);
    }

    c.beginPath();
    c.ellipse(0, 0, cell.rx, cell.ry, 0, 0, TAU);
    c.fillStyle = grad;
    c.fill();
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;

    // Striations for muscle/heart cells
    if (cell.kind === 'muscle' || cell.kind === 'heart') {
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(255, 215, 220, 0.22)';
      c.lineWidth = 2.6;
      for (var sx = -cell.rx; sx <= cell.rx; sx += 11) {
        c.beginPath(); c.moveTo(sx, -cell.ry); c.lineTo(sx + 3, cell.ry); c.stroke();
      }
      c.restore();
    }

    // Cell membrane outline
    c.strokeStyle = infected ? '#ff9ec2' : latent ? (exposed ? '#80fff0' : 'rgba(218, 172, 228, 0.45)') : pal.rim;
    c.lineWidth = infected || exposed ? 2.4 : 1.6;
    if (latent && !exposed) c.setLineDash([6, 4]);
    c.stroke();
    c.setLineDash([]);

    // Nucleus + wet microscopic specular sheen & cytoplasm organelles
    c.fillStyle = infected ? '#ffe09b' : latent ? 'rgba(130, 62, 138, 0.72)' : 'rgba(65, 22, 46, 0.58)';
    c.beginPath();
    c.ellipse(-cell.rx * 0.14, 0, Math.min(14, cell.rx * 0.26), Math.min(9, cell.ry * 0.34), 0, 0, TAU);
    c.fill();
    c.strokeStyle = infected ? 'rgba(255, 240, 195, 0.55)' : 'rgba(255, 232, 238, 0.24)';
    c.lineWidth = 1;
    c.stroke();
    // Subtle translucent organelles + wet specular highlight crescent
    c.fillStyle = infected ? 'rgba(255, 220, 140, 0.45)' : 'rgba(255, 235, 225, 0.22)';
    c.beginPath();
    c.ellipse(cell.rx * 0.26, -cell.ry * 0.16, Math.min(5, cell.rx * 0.11), Math.min(3.5, cell.ry * 0.14), 0.3, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(-cell.rx * 0.24, -cell.ry * 0.38, cell.rx * 0.36, cell.ry * 0.14, -0.15, 0, TAU);
    c.fillStyle = 'rgba(255, 250, 246, 0.22)';
    c.fill();
    c.restore();

    // Burst countdown ring & antibody lock-on reticle (drawn unrotated)
    if (infected || latent) {
      var frac = clamp((cell.burstTimer || 0) / (cell.burstMax || 16), 0, 1);
      var ringR = Math.max(cell.rx, cell.ry) + 6;
      c.save();
      c.beginPath();
      c.arc(cell.x, cell.y, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + TAU * frac);
      c.strokeStyle = exposed ? '#7dfff2' : '#ff7aa8';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = cell.load === 6 ? '#ffae93' : '#fff1ce';
      c.textAlign = 'center';
      c.font = 'bold 13px sans-serif';
      c.fillText((cell.load || 1) + '/6', cell.x, cell.y + 5);
      if (cell.hp < cell.maxHp) {
        c.fillStyle = 'rgba(20, 16, 28, 0.75)';
        c.fillRect(cell.x - 22, cell.y - cell.ry - 13, 44, 5);
        c.fillStyle = '#ff9bc0';
        c.fillRect(cell.x - 22, cell.y - cell.ry - 13, 44 * clamp(cell.hp / cell.maxHp, 0, 1), 5);
      }
      c.restore();
    }
  }

  function bakeStaticBase(c, type, vessels, walls, zones, mapH, hasLowerBank) {
    mapH = mapH || WORLD_H;
    var palettes = {
      skin: ['#683430', '#4f2424', '#331618'],
      muscle: ['#5d242a', '#481a20', '#311116'],
      liver: ['#562926', '#401d1c', '#2b1213'],
      lung: ['#383148', '#292438', '#1c1828'],
      trachea: ['#2d3c4e', '#202b3a', '#151c27'],
      heart: ['#5f1e2f', '#461523', '#2c0c16'],
      stomach: ['#5e3729', '#46261e', '#2e1814'],
      gut: ['#5d312c', '#452221', '#2c1517'],
      vessel: ['#4a181e', '#341016', '#210a0f']
    };
    var pal = palettes[type] || palettes.skin;
    var bg = c.createRadialGradient(WORLD_W * 0.5, mapH * 0.48, 120, WORLD_W * 0.5, mapH * 0.5, WORLD_W * 0.65);
    bg.addColorStop(0, pal[0]); bg.addColorStop(0.6, pal[1]); bg.addColorStop(1, pal[2]);
    c.fillStyle = bg;
    c.fillRect(0, 0, WORLD_W, mapH);

    // Subtle extracellular matrix dots + organic collagen fiber strands
    for (var i = 0; i < 620; i++) {
      var tx = hash(i * 13 + 7) * WORLD_W;
      var ty = hash(i * 29 + 3) * mapH;
      var tr = 14 + hash(i * 41) * 38;
      var tg = c.createRadialGradient(tx, ty, 1, tx, ty, tr);
      tg.addColorStop(0, i % 2 ? 'rgba(255, 182, 168, 0.055)' : 'rgba(16, 4, 10, 0.16)');
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = tg;
      c.beginPath(); c.arc(tx, ty, tr, 0, TAU); c.fill();
    }
    c.save();
    c.lineCap = 'round';
    for (var f = 0; f < 46; f++) {
      var fx = hash(f * 61 + 5) * WORLD_W;
      var fy = hash(f * 83 + 11) * mapH;
      var fang = hash(f * 17) * TAU;
      var flen = 120 + hash(f * 23) * 180;
      c.strokeStyle = f % 2 ? 'rgba(255, 210, 198, 0.048)' : 'rgba(135, 214, 224, 0.036)';
      c.lineWidth = 1.4 + (f % 3) * 0.8;
      c.beginPath();
      c.moveTo(fx, fy);
      c.quadraticCurveTo(fx + Math.cos(fang + 0.4) * flen * 0.5, fy + Math.sin(fang + 0.4) * flen * 0.5,
        fx + Math.cos(fang) * flen, fy + Math.sin(fang) * flen);
      c.stroke();
    }
    c.restore();

    if (type === 'trachea') {
      // Subtle submucosal cell buffer band tint between trachea surface and blood vessel
      var bufGrad = c.createLinearGradient(0, 340, 0, 1070);
      bufGrad.addColorStop(0, 'rgba(115, 210, 222, 0.04)');
      bufGrad.addColorStop(0.5, 'rgba(130, 198, 224, 0.09)');
      bufGrad.addColorStop(1, 'rgba(170, 92, 108, 0.08)');
      c.fillStyle = bufGrad;
      c.fillRect(0, 340, WORLD_W, 730);
    }

    // Top epidermis layer bar for skin (matching Image 2!)
    if (type !== 'vessel') {
      var epiGrad = c.createLinearGradient(0, 0, 0, 74);
      epiGrad.addColorStop(0, '#9e6253');
      epiGrad.addColorStop(0.7, '#754038');
      epiGrad.addColorStop(1, '#4c2320');
      c.fillStyle = epiGrad;
      c.fillRect(0, 0, WORLD_W, 70);
      c.strokeStyle = 'rgba(245, 200, 178, 0.36)';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, 70); c.lineTo(WORLD_W, 70); c.stroke();
    }

    // Blood vessel lumen
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    vessels.forEach(function (v) {
      c.strokeStyle = 'rgba(135, 30, 32, 0.5)';
      c.lineWidth = (v.hw + 14) * 2;
      c.beginPath(); c.moveTo(v.x1, v.y1); c.lineTo(v.x2, v.y2); c.stroke();
      c.strokeStyle = '#3b0509';
      c.lineWidth = v.hw * 2;
      c.beginPath(); c.moveTo(v.x1, v.y1); c.lineTo(v.x2, v.y2); c.stroke();
      c.strokeStyle = 'rgba(116, 14, 24, 0.62)';
      c.lineWidth = v.hw * 1.1;
      c.beginPath(); c.moveTo(v.x1, v.y1); c.lineTo(v.x2, v.y2); c.stroke();
    });
    c.restore();

    // Ground zones (fibrin webs, mucus, cilia, stomach acid)
    zones.forEach(function (z) {
      if (z.kind === 'fibrin') {
        var fg = c.createRadialGradient(z.x, z.y, 12, z.x, z.y, z.r);
        fg.addColorStop(0, 'rgba(255, 212, 118, 0.16)');
        fg.addColorStop(1, 'rgba(255, 212, 118, 0)');
        c.fillStyle = fg;
        c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255, 219, 132, 0.42)';
        c.lineWidth = 1.6;
        for (var k = 0; k < 16; k++) {
          var a1 = hash(z.x + k * 7) * TAU;
          var a2 = a1 + 1.4 + hash(z.y + k * 13) * 2.2;
          c.beginPath();
          c.moveTo(z.x + Math.cos(a1) * z.r * 0.92, z.y + Math.sin(a1) * z.r * 0.92);
          c.lineTo(z.x + Math.cos(a2) * z.r * 0.92, z.y + Math.sin(a2) * z.r * 0.92);
          c.stroke();
        }
      } else if (z.kind === 'mucus') {
        var mg = c.createRadialGradient(z.x, z.y, 8, z.x, z.y, z.r);
        mg.addColorStop(0, 'rgba(155, 232, 152, 0.24)');
        mg.addColorStop(1, 'rgba(110, 196, 130, 0)');
        c.fillStyle = mg;
        c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.fill();
      } else if (z.kind === 'acid') {
        var ag = c.createLinearGradient(z.x, z.y - z.h * 0.5, z.x, z.y + z.h * 0.5);
        ag.addColorStop(0, 'rgba(222, 235, 92, 0.30)');
        ag.addColorStop(1, 'rgba(182, 208, 62, 0.06)');
        c.fillStyle = ag;
        c.fillRect(z.x - z.w * 0.5, z.y - z.h * 0.5, z.w, z.h);
        c.font = '700 13px "PingFang SC", sans-serif';
        c.fillStyle = 'rgba(244, 255, 165, 0.72)';
        c.fillText('胃酸腐蚀区（灼伤非耐酸常规细菌，久留微伤己方）', z.x - 160, z.y - z.h * 0.35);
      } else if (z.kind === 'cilia') {
        c.fillStyle = 'rgba(115, 210, 222, 0.16)';
        c.fillRect(z.x - z.w * 0.5, z.y - z.h * 0.5, z.w, z.h);
        c.strokeStyle = 'rgba(145, 235, 244, 0.42)';
        c.lineWidth = 2;
        for (var cx = z.x - z.w * 0.5 + 14; cx < z.x + z.w * 0.5; cx += 18) {
          c.beginPath();
          c.moveTo(cx, z.y + z.h * 0.5);
          c.quadraticCurveTo(cx + 6, z.y, cx - 2, z.y - z.h * 0.5 + 8);
          c.stroke();
        }
      }
    });

    // Slim columnar brick-like endothelial walls (Image 1 bottom-right!)
    walls.forEach(function (w, wi) {
      if (w.kind === 'island') {
        drawEndothelialIsland(c, w);
        return;
      }
      drawSlimEndothelialWall(c, w.ax, w.ay, w.bx, w.by, w.r * 1.9, wi);
    });

    // Subtle orientation watermarks
    c.save();
    c.font = '600 14px "PingFang SC", sans-serif';
    c.fillStyle = 'rgba(255, 228, 214, 0.34)';
    if (type !== 'vessel') {
      if (type === 'trachea') {
        c.fillText('薄壁血管通道 · 上侧窄缝通往细胞缓冲带 ↑', 165, VESSEL_Y + 5);
        c.fillText('气管-血管细胞缓冲带（病原可穿纤毛侵入并感染）', 165, 382);
      } else {
        c.fillText('薄壁血管通道 · 两侧窄缝均可穿过 ↕', 165, VESSEL_Y + 5);
      }
    } else {
      c.fillText('主动脉与淋巴加速干道 · 顺流漂浮增伤 →', 160, 560);
    }
    c.restore();
  }

  function drawSlimEndothelialWall(c, ax, ay, bx, by, thick, seed) {
    var dx = bx - ax, dy = by - ay;
    var len = Math.hypot(dx, dy);
    if (len < 4) return;
    var ang = Math.atan2(dy, dx);
    c.save();
    c.translate(ax, ay);
    c.rotate(ang);
    c.fillStyle = 'rgba(34, 8, 10, 0.65)';
    c.fillRect(-2, -thick * 0.55, len + 4, thick * 1.1);
    var cursor = 0, idx = 0;
    while (cursor < len) {
      var cw = 18 + hash(seed * 91 + idx * 17) * 14;
      if (cursor + cw > len) cw = len - cursor;
      var ch = thick * (0.88 + hash(seed * 37 + idx * 23) * 0.18);
      var grad = c.createLinearGradient(cursor, -ch * 0.5, cursor, ch * 0.5);
      grad.addColorStop(0, '#ce7056');
      grad.addColorStop(0.5, '#9f4334');
      grad.addColorStop(1, '#68211b');
      c.fillStyle = grad;
      c.beginPath();
      c.roundRect(cursor + 0.6, -ch * 0.5, Math.max(2, cw - 1.2), ch, 2.5);
      c.fill();
      c.strokeStyle = 'rgba(54, 12, 12, 0.72)';
      c.lineWidth = 1;
      c.stroke();
      cursor += cw;
      idx++;
    }
    c.restore();
  }

  function drawEndothelialIsland(c, w) {
    var dx = w.bx - w.ax, dy = w.by - w.ay;
    var len = Math.hypot(dx, dy);
    var ang = Math.atan2(dy, dx);
    c.save();
    c.translate(w.ax, w.ay);
    c.rotate(ang);
    var grad = c.createRadialGradient(len * 0.5, 0, 8, len * 0.5, 0, w.r * 1.4);
    grad.addColorStop(0, '#8d3a30'); grad.addColorStop(0.75, '#64201c'); grad.addColorStop(1, '#3f1112');
    c.fillStyle = grad;
    c.beginPath(); c.roundRect(-w.r, -w.r, len + w.r * 2, w.r * 2, w.r); c.fill();
    c.strokeStyle = '#c4674e'; c.lineWidth = 5; c.stroke();
    c.restore();
  }

  window.TissueTerrain = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    build: build
  };
}());
