(function () {
  'use strict';

  var VIEW_W = 1040;
  var VIEW_H = 585;
  var STEP = 1 / 60;
  var TAU = Math.PI * 2;
  var DASH_COOLDOWN = { macrophage: 5.5, neutrophil: 6.5, nk: 9, dc: 10, eosinophil: 9.5 };

  var ANTIBODY_RANGE = 520;
  var PLASMA_DEF = { hp: 62, speed: 108, r: 13, range: ANTIBODY_RANGE, attackCd: 0.78, damage: 11, color: '#ffc86a' };

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function angleDiff(current, target) {
    var delta = target - current;
    return Math.atan2(Math.sin(delta), Math.cos(delta));
  }
  function lerpAngle(current, target, factor) {
    return current + angleDiff(current, target) * factor;
  }
  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function direction(x, y) {
    var d = Math.hypot(x, y) || 1;
    return { x: x / d, y: y / d };
  }
  function toward(a, b) { return direction(b.x - a.x, b.y - a.y); }
  function offset(p, dx, dy) { return { x: p.x + dx, y: p.y + dy }; }

  function pointToLine(x, y, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  }

  function intersectsSolid(a, b, solid, pad) {
    var radius = solid.r + pad;
    if (Math.max(a.x, b.x) + radius < Math.min(solid.ax, solid.bx) ||
        Math.min(a.x, b.x) - radius > Math.max(solid.ax, solid.bx) ||
        Math.max(a.y, b.y) + radius < Math.min(solid.ay, solid.by) ||
        Math.min(a.y, b.y) - radius > Math.max(solid.ay, solid.by)) return false;
    var dx = b.x - a.x, dy = b.y - a.y;
    var sx = solid.bx - solid.ax, sy = solid.by - solid.ay;
    var cross = dx * sy - dy * sx;
    if (Math.abs(cross) > 0.001) {
      var ax = solid.ax - a.x, ay = solid.ay - a.y;
      var t = (ax * sy - ay * sx) / cross;
      var u = (ax * dy - ay * dx) / cross;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
    }
    return pointToLine(a.x, a.y, solid.ax, solid.ay, solid.bx, solid.by) < radius ||
      pointToLine(b.x, b.y, solid.ax, solid.ay, solid.bx, solid.by) < radius ||
      pointToLine(solid.ax, solid.ay, a.x, a.y, b.x, b.y) < radius ||
      pointToLine(solid.bx, solid.by, a.x, a.y, b.x, b.y) < radius;
  }

  function circle(ctx, x, y, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1; ctx.stroke(); }
  }

  function line(ctx, x, y, endX, endY, color, width) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function create(canvas, config, callbacks) {
    var ctx = canvas.getContext('2d');
    var world = window.BodyWorldData;
    var data = window.ImmuneData;
    var species = Object.assign({}, data.species, {
      cancer: { name: '癌细胞', hp: 48, speed: 47, r: 15, color: '#db87ff' },
      parasite: { name: '巨型寄生虫', hp: 1550, speed: 18, r: 36, color: '#ffac76' },
      parasite_egg: { name: '寄生虫卵', hp: 260, speed: 0, r: 18, color: '#e5a4ff' }
    });
    var tier = world.difficultyTiers[config.difficulty] || world.difficultyTiers.mid;
    var maxBCells = Number.isFinite(config.bCellLimit) && config.bCellLimit > 0 ? config.bCellLimit : tier.bCells;
    var neighborThreat = Number(config.neighborThreat) || 0;
    var emergencyBoost = !!config.emergencyBoost;
    var emStat = emergencyBoost ? 1.05 : 1;
    var emCd = emergencyBoost ? (1 / 1.05) : 1;
    var emDef = emergencyBoost ? 0.95 : 1;
    var waveScale = config.mode === 'story' ? (config.track === 'dark' ? 2 : 1.3) : (tier.enemyMult + neighborThreat * 0.15);
    var render = window.ImmuneRender;
    var art = window.PatrolArt;
    var roam = !!config.roam;
    var spectator = !!config.spectator;
    var introText = !spectator && config.introText && config.introText.length ? config.introText : [];
    if (!spectator && !config.roam && !introText.length && (config.eventType === 'cancer' || config.eventType === 'parasite')) {
      introText = [config.title, config.brief];
    }
    var introDuration = 3.6;
    var introTimer = 0;
    var introCaption = -1;
    var introOrigin;
    var bodyState = Object.assign({}, world.bodyStates.normal, config.bodyState);
    var eventType = roam ? 'infection' : config.eventType || 'infection';
    var terrain = typeof config.terrain === 'object' && config.terrain ? config.terrain :
      window.TissueTerrain.build(config.terrain || world.organs[config.organId].terrain,
        { eventType: eventType, organId: config.organId });
    var hostCells = terrain.hostCells || [];
    var bindings = [], alerts = [];
    var infectionReady = 2, bCount = 0;
    var node = terrain.isFullVessel ? { x: 620, y: 640 } : { x: 860, y: terrain.spawnPoint.y - 152 };
    var lymphGates = terrain.isFullVessel ? [{ x: 315, y: 640 }, { x: 910, y: 554 }, { x: 910, y: 726 }] :
      terrain.gaps.map(function (gap) { return gap.exit; });
    var terminalCleared = false;
    var terminalWave = 0;
    var nextTerminalWave = Infinity;
    var repairSeconds = Number.isFinite(config.repairSeconds) && config.repairSeconds > 0 ? config.repairSeconds : 32;
    if (eventType !== 'wound') repairSeconds = 0;
    var woundOpen = eventType === 'wound';
    var woundRepair = 0;
    var nextWoundWarning = 0;
    var nextReinforcement = 6.2;
    var nextReplication = 8.5;
    var portalHover = null;
    var portalDwell = 0;
    var portalTriggered = false;
    var boostState = {
      antigenReach: 1, bcellCloneTimeMult: 1, antibodyDurationMult: 1,
      flowResist: 1, speedMult: 1, damageMult: 1, digestHealBonus: 0, hpMult: 1,
      flareCdMult: 1, infectedDamageMult: 1, enzymeSpeedMult: 1
    };
    var appliedBoosts = new Set();
    var boostMilestones = [false, false];
    var pendingBoosts = null;
    var solids;
    var gridVersion;
    var commander = world.commanders[config.commanderId] || world.commanders.macrophage;
    var player = spectator ? null : makePlayer();
    var allies = [];
    var enemies = [];
    var probiotics = [];
    var orbs = [];
    var antigens = [];
    var shots = [];
    var nets = [];
    var effects = [];
    var particles = [];
    var floaters = [];
    var shakeMag = 0;
    var fields = new Map();
    var boss = null;
    var bosses = [];
    var kills = 0;
    var totalEnemies = 0;
    var time = 0;
    var nextHud = 0;
    var nextField = 0;
    var nextTrail = 0;
    var dashUntil = 0;
    var dashReadyAt = 0;
    var dashAngle = 0;
    var flareReadyAt = 0;
    var nkOverdriveUntil = 0;
    var eoCharges = 0;
    var secondSkillReadyAt = 0;
    var guard = null;
    var order = 'engage';
    var keys = {};
    var pointer = {};
    var running = false;
    var destroyed = false;
    var completed = false;
    var settled = false;
    var outcome = null;
    var viewW = VIEW_W;
    var viewH = VIEW_H;
    var frameId = null;
    var previous = null;
    var accumulator = 0;
    var activeGap = null;
    var nearGap = null;
    var inVessel = true;
    var nextAllySlot = 0;
    var cam;
    callbacks = callbacks || {};

    function sound(name) { if (window.ImmuneAudio) window.ImmuneAudio.play(name); }
    function banner(message, tone) { if (callbacks.onBanner) callbacks.onBanner(message, tone); }

    function makeCell(type, def, position, level) {
      var maxHp = Math.round(def.hp * (1 + (level - 1) * 0.23) * boostState.hpMult * emStat);
      return {
        type: type, def: def, x: position.x, y: position.y, r: def.r, hp: maxHp, maxHp: maxHp,
        speed: def.speed * (1 + (level - 1) * 0.07) * emStat, level: level, angle: 0, targetAngle: 0, motion: 0,
        maxEnzymes: def.maxEnzymes || (type === 'neutrophil' ? 10 : 0),
        enzymes: def.maxEnzymes || (type === 'neutrophil' ? 10 : 0), enzymeProgress: 0,
        attackIn: 0, buffUntil: 0, hasteUntil: 0, rallyUntil: 0, invulnerableUntil: 0, biteTime: -1,
        canCaptureAntigen: def.canCaptureAntigen === true, hasAntigen: false, lastCombatAt: -Infinity,
        damage: (def.damage || 0) * (1 + (level - 1) * 0.30) * emStat
      };
    }

    function makePlayer() {
      var cell = makeCell(commander.id, commander, terrain.spawnPoint, 1);
      cell.cargo = [];
      return cell;
    }

    function spawnAllies(entries, arriving) {
      var vesselSlot = 0, garrisonSlot = 0;
      entries.forEach(function (entry) {
        var def = world.allyUnits[entry.type];
        if (entry.type === 'bcell' && bCount >= maxBCells) return;
        if (!def || (arriving && entry.uid && allies.some(function (ally) {
          return ally.uid === entry.uid && ally.hp > 0;
        }))) return;
        var garrison = !arriving && entry.source === 'garrison';
        var index = garrison ? garrisonSlot++ : vesselSlot++;
        var row = Math.floor(index / 3);
        var position = offset(terrain.spawnPoint, -28 - row * 14, (index % 3 - 1) * 24);
        if (garrison) {
          var advance = terrain.isFullVessel ? -68 - row * 30 : 30 + row * 24;
          position = offset(terrain.tissueEntry, advance, (index % 3 - 1) * 32);
        }
        var ally = addAlly(entry.type, def, position, clamp(entry.level || 1, 1, 3), entry.source);
        ally.uid = entry.uid;
        if (entry.type === 'bcell') return;
        ally.waiting = !terrain.isFullVessel && !garrison && !spectator;
        if (spectator && !garrison) {
          ally.x = terrain.tissueEntry.x + row * 35;
          ally.y = terrain.tissueEntry.y + (index % 3 - 1) * 38;
          terrain.resolveCollision(ally, true);
        }
        ally.home = { x: ally.x, y: ally.y };
        if (!ally.waiting) ally.garrisonAnchor = true;
      });
      while (!roam && bCount < maxBCells) {
        addAlly('bcell', world.allyUnits.bcell, node, 1, 'resident');
      }
    }

    function addAlly(type, def, position, level, source) {
      var ally = makeCell(type, def, position, level);
      ally.source = source;
      ally.slot = nextAllySlot++;
      ally.supportAt = time + (type === 'dc' ? 10 : 5) * bodyState.aiCdMult * emCd;
      if (type === 'bcell') {
        ally.clonesMade = 0;
        ally.maxClones = 2;
        ally.x = node.x + (bCount - (maxBCells - 1) / 2) * 33;
        ally.y = node.y;
        bCount++;
        ally.activated = false;
        ally.dividingUntil = 0;
      }
      terrain.resolveCollision(ally, true);
      allies.push(ally);
      return ally;
    }

    function spawnEnemy(kind, position, options) {
      var def = species[kind];
      if (!def) return null;
      options = options || {};
      var hp = Math.max(1, Math.round(def.hp * (options.elite && !options.boss ? 1.4 : 1) *
        bodyState.enemyHpMult * (options.hpMult || 1)));
      var enemy = {
        kind: kind, x: position.x, y: position.y, hp: hp, max: hp, r: def.r, angle: 0, targetAngle: 0,
        speed: def.speed + (kind === 'parasite_egg' ? 0 : (options.boss ? 28 : 16)), attackIn: 0, hurt: 0, rootUntil: 0,
        slowUntil: 0, antibodyUntil: 0, infectAt: 0, mark: false, alerted: false, boss: !!options.boss, elite: !!options.elite,
        stray: !!options.stray, home: position, rushAt: time + 4.5, rushUntil: 0, warningUntil: 0
      };
      if (kind === 'parasite') {
        var adultMaxHp = hp;
        var adultMaxShield = 620;
        var adultSpeed = def.speed + 28;
        enemy.adultMaxHp = adultMaxHp;
        enemy.adultMaxShield = adultMaxShield;
        enemy.adultSpeed = adultSpeed;
        if (options.juvenile) {
          enemy.juvenile = true;
          enemy.max = Math.max(1, Math.round(adultMaxHp * 0.7));
          enemy.hp = enemy.max;
          enemy.maxShield = Math.round(adultMaxShield * 0.7);
          enemy.shield = enemy.maxShield;
          enemy.speed = adultSpeed * 0.7;
          enemy.r = Math.round(def.r * 0.7);
          enemy.matureAt = 0;
        } else {
          enemy.juvenile = false;
          enemy.maxShield = adultMaxShield;
          enemy.shield = adultMaxShield;
          enemy.speed = adultSpeed;
          enemy.cellsDestroyed = 0;
        }
      }
      if (kind === 'parasite_egg') {
        enemy.maxShield = 120;
        enemy.shield = 120;
        enemy.shieldRegen = 4;
        enemy.hatchAt = time + 15;
        enemy.speed = 0;
      }
      if (kind === 'cancer') {
        enemy.r = options.radius || def.r;
        enemy.generation = options.generation || 0;
        enemy.divisions = Math.max(0, 3 - enemy.generation);
        enemy.divideAt = time + 4;
      }
      if (kind === 'latent') {
        enemy.hidden = true;
        enemy.load = 1;
        enemy.burstTimer = 12;
      }
      enemy.infectAt = kind === 'cancer' ? (time + 1.5) : (time + 2 + Math.random() * 4);
      resolveEnemy(enemy);
      enemies.push(enemy);
      if (enemy.boss) bosses.push(enemy);
      totalEnemies++;
      return enemy;
    }

    function fittingSpawn(candidate, radius, vesselRequired) {
      if (candidate.x < radius + 14 || candidate.x > terrain.width - radius - 14 ||
          candidate.y < radius + 14 || candidate.y > terrain.height - radius - 14) return false;
      if (!!terrain.pointInVessel(candidate.x, candidate.y) !== vesselRequired) return false;
      return !activeSolids().some(function (solid) { return intersectsSolid(candidate, candidate, solid, radius + 2); });
    }

    function spawnBattle() {
      var deployed = spectator && config.mode === 'free' && !roam && config.garrison ? config.garrison : config.squad;
      if (spectator && config.mode === 'free' && !roam &&
          !(deployed || []).some(function (a) { return a.type !== 'bcell'; })) {
        deployed = (deployed || []).concat([{ type: 'neutrophil', source: 'patrol' }]);
      }
      spawnAllies(deployed || [], false);
      var remainingStrays = terrain.isFullVessel || spectator ? 0 : 2;
      (roam ? [] : config.waves || []).forEach(function (wave, waveIndex) {
        var def = species[wave.kind];
        if (!def) return;
        var pocket = terrain.pickEnemySpawn(Math.random);
        var count = Math.round(wave.count * waveScale);
        for (var i = 0; i < count; i++) {
          var stray = remainingStrays > 0 && !data.infected(wave.kind) && !data.capsule(wave.kind);
          var position;
          if (stray) {
            position = offset(terrain.spawnPoint, 100 + (2 - remainingStrays) * 75, 50 + (2 - remainingStrays) * 30);
            remainingStrays--;
          } else {
            // A wave occupies small pockets around several valid spawn points.
            if (i > 0 && i % 2 === 0) pocket = terrain.pickEnemySpawn(Math.random, def.r);
            var angle = Math.random() * TAU, radius = 24 + 56 * Math.random();
            position = offset(pocket, Math.cos(angle) * radius, Math.sin(angle) * radius);
            if (!fittingSpawn(position, def.r, terrain.isFullVessel)) position = terrain.pickEnemySpawn(Math.random, def.r);
          }
          spawnEnemy(wave.kind, position, {
            stray: stray, elite: !stray && (wave.kind === 'acineto' || (wave.kind === 'rod' && waveIndex > 0 && i === count - 1))
          });
        }
      });
      if (eventType === 'cancer') {
        var seed = nearest({ x: 1160, y: 415 }, hostCells, Infinity);
        if (seed) convertCell(seed);
        var lowerSeed = nearest({ x: 1790, y: 1680 }, hostCells, Infinity, null, function (c) {
          return c.state === 'healthy' && c.y > terrain.spawnPoint.y;
        });
        if (lowerSeed) convertCell(lowerSeed);
      }
      if (!roam && (config.boss || (config.bossCount || 0) > 0 || config.difficulty === 'extreme')) {
        var totalBosses = Math.max(config.boss ? 1 : 0, Number(config.bossCount) || (config.difficulty === 'extreme' ? 2 : 0));
        var extraPool = ['boss_crypto', 'boss_cdiff', 'boss_biofilm', 'boss'];
        for (var bi = 0; bi < totalBosses; bi++) {
          var kind;
          if (bi === 0 && typeof config.boss === 'string' && species[config.boss]) {
            kind = config.boss;
          } else {
            kind = extraPool[(bi + (config.boss === extraPool[0] ? 1 : 0)) % extraPool.length];
            if (!species[kind]) kind = 'boss';
          }
          var bossR = species[kind].r;
          var bossPos = terrain.pickEnemySpawn(Math.random, bossR);
          for (var i = 0; i < 12; i++) {
            var candidate = terrain.pickEnemySpawn(Math.random, bossR);
            var preferred = kind === 'parasite'
              ? distance(candidate, { x: 1130, y: 550 }) < distance(bossPos, { x: 1130, y: 550 })
              : candidate.x > bossPos.x;
            if (preferred && fittingSpawn(candidate, bossR, terrain.isFullVessel)) bossPos = candidate;
          }
          var spawnedBoss = spawnEnemy(kind, bossPos, { boss: true, elite: true });
          if (!boss) boss = spawnedBoss;
        }
      }
      if (terrain.type === 'gut') {
        for (var j = 0; j < 3; j++) {
          var home = terrain.pickEnemySpawn(Math.random, 12);
          probiotics.push({ kind: 'bifido', x: home.x, y: home.y, home: home, r: 11, speed: 91, angle: 0, slot: j, bumpAt: 0 });
        }
      }
      var ratioInfected = roam ? 0 : (Number(config.initialInfectedRatio) > 0
        ? Math.max(1, Math.round(hostCells.length * Number(config.initialInfectedRatio)))
        : (config.difficulty === 'extreme' ? Math.max(1, Math.round(hostCells.length / 3)) : 0));
      var initLatent = roam ? 0 : Math.min(hostCells.length, Math.max(0, Math.floor(Number(config.initialLatentCells) || 0)));
      var initTotal = Math.min(hostCells.length, Math.max(ratioInfected, initLatent));
      for (var lc = 0; lc < initTotal; lc++) {
        var hc = hostCells[Math.floor(lc * hostCells.length / initTotal)];
        if (hc.state !== 'healthy') continue;
        hc.state = ratioInfected > initLatent && lc % 2 === 1 ? 'infected' : 'latent';
        hc.hp = 52;
        hc.load = 1;
        hc.burstMax = hc.burstTimer = 12;
      }
    }

    function cameraAt(point) {
      return {
        x: clamp(point.x - viewW * 0.5, 0, Math.max(0, terrain.width - viewW)),
        y: clamp(point.y - viewH * 0.5, 0, Math.max(0, terrain.height - viewH))
      };
    }

    function cameraTarget() {
      if (player) return cameraAt(player);
      var active = allies.filter(function (ally) { return ally.hp > 0; });
      var focus = active.find(function (ally) { return time - ally.lastCombatAt < 2; }) || active.find(function (a) { return a.type !== 'bcell'; });
      if (!focus) return cameraAt(boss && boss.hp > 0 ? boss : enemies[0] || terrain.tissueEntry);
      var enemy = nearest(focus, enemies, 430);
      return cameraAt(enemy ? offset(focus, (enemy.x - focus.x) * 0.4, (enemy.y - focus.y) * 0.4) : focus);
    }

    function activeSolids() {
      var version = terrain.getGridVersion();
      if (version !== gridVersion) {
        gridVersion = version;
        solids = terrain.getActiveSolids();
        fields.clear();
      }
      return solids;
    }

    function clearPath(a, b, pad, ignoredSolid) {
      return !activeSolids().some(function (solid) {
        return solid !== ignoredSolid && solid !== a && solid !== b && intersectsSolid(a, b, solid, pad);
      });
    }

    function hostContact(cell, host) {
      var dx = host.bx - host.ax, dy = host.by - host.ay;
      var t = clamp(((cell.x - host.ax) * dx + (cell.y - host.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return { x: host.ax + t * dx, y: host.ay + t * dy };
    }

    function meleeTarget(cell, target, reach, checkArc) {
      var point = target.isCellObstacle ? hostContact(cell, target) : target;
      var range = target.isCellObstacle && cell === player ? cell.r + 2 : reach;
      var arc = cell.type === 'neutrophil' ? 50 : cell.type === 'macrophage' ? 90 : 180;
      return distance(cell, point) <= range + target.r &&
        (checkArc === false || Math.abs(angleDiff(cell.angle, Math.atan2(point.y - cell.y, point.x - cell.x))) <= arc * Math.PI / 180) &&
        clearPath(cell, point, 0, target);
    }

    function navigate(entity, target, friendly) {
      if (clearPath(entity, target, Math.max(4, entity.r + 1))) return toward(entity, target);
      var key = [friendly ? 1 : 0, Math.floor(target.x / 40), Math.floor(target.y / 40)].join(':');
      var field = fields.get(key);
      if (!field) {
        field = terrain.computeFlowField(target.x, target.y, friendly);
        fields.set(key, field);
      }
      return terrain.sampleFlow(field, entity.x, entity.y, target.x, target.y);
    }

    function nearest(origin, choices, limit, score, accept) {
      var best = null, bestScore = Infinity;
      choices.forEach(function (choice) {
        if (choice.hp <= 0) return;
        var d = distance(origin, choice);
        if (d > limit || (accept && !accept(choice))) return;
        var rank = score ? score(choice, d) : d;
        if (rank < bestScore) { best = choice; bestScore = rank; }
      });
      return best;
    }

    function isInfectedCell(cell) {
      return cell.state === 'infected' || cell.state === 'latent';
    }

    function isAntibodyUnit(cell) {
      return cell.type === 'plasma' || (cell.type === 'bcell' && cell.activated);
    }

    function nkPriority(enemy, d) {
      if (isInfectedCell(enemy)) return d - 290;
      return d - (enemy.boss ? 260 : data.infected(enemy.kind) ? 200 : enemy.elite ? 110 : 0);
    }

    function unexposed(cell) {
      return cell.state === 'latent' || !!cell.hidden;
    }

    function combatTarget(attacker, limit, accept) {
      var antibody = isAntibodyUnit(attacker);
      return nearest(attacker, enemies.concat(hostCells), limit, function (target, d) {
        if (antibody) {
          var infected = target.isCellObstacle || data.infected(target.kind);
          var tagged = target.iggPending || target.antibodyUntil > time || target.exposedUntil > time;
          return d + (tagged ? 20000 : infected ? 10000 : 0);
        }
        if (attacker.type === 'eosinophil') {
          if (d > 195) return d;
          var barrier = data.capsule(target.kind) && !target.digestMark && !(target.antibodyUntil > time)
            ? target.hp * (1 / 0.62 - 1) : target.shield || 0;
          return -(target.hp + barrier) + d / 10000;
        }
        if (target.exposedUntil > time) return d - terrain.width - terrain.height;
        return attacker.type === 'nk' ? nkPriority(target, d) : d;
      }, function (target) {
        if (target.isCellObstacle && !isInfectedCell(target)) return false;
        if (unexposed(target) && !antibody) return false;
        return !accept || accept(target);
      });
    }

    function woundsRepaired() {
      return eventType === 'wound' ? clamp(woundRepair / repairSeconds * 100, 0, 100) : 100;
    }

    function updateEnzymes(cell, dt) {
      if (cell.enzymes >= cell.maxEnzymes) return;
      cell.enzymeProgress += dt;
      var interval = 0.5 * emCd / boostState.enzymeSpeedMult;
      while (cell.enzymeProgress + 1e-8 >= interval && cell.enzymes < cell.maxEnzymes) {
        cell.enzymeProgress -= interval;
        cell.enzymes++;
      }
      if (cell.enzymes === cell.maxEnzymes) cell.enzymeProgress = 0;
    }

    function aim(cell, target, duration) {
      cell.targetAngle = Math.atan2(target.y - cell.y, target.x - cell.x);
      cell.aimUntil = time + duration;
    }

    function separation(entity, neighbors, gap) {
      var x = 0, y = 0;
      neighbors.forEach(function (other) {
        if (other === entity || other.hp <= 0) return;
        var d = distance(entity, other);
        var space = entity.r + other.r + 12;
        if (d >= space) return;
        var vector = d > 0.01 ? toward(other, entity) : direction(Math.cos(entity.slot || 0), Math.sin(entity.slot || 0));
        var weight = (1 - d / space) * (gap ? 0.45 : 1);
        x += vector.x * weight;
        y += vector.y * weight;
      });
      return { x: x, y: y };
    }

    function emit(x, y, count, color, speed) {
      for (var i = 0; i < count && particles.length < 450; i++) {
        var angle = Math.random() * TAU;
        var velocity = speed * (0.3 + Math.random() * 0.7);
        var life = 0.24 + 0.48 * Math.random();
        particles.push({ x: x, y: y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
          color: color, life: life, maxLife: life, r: 1 + Math.random() * 2.8 });
      }
    }

    function ring(x, y, radius, color, duration) {
      effects.push({ kind: 'ring', x: x, y: y, radius: radius, color: color, born: time, end: time + duration });
    }

    function addFloater(x, y, text, color, scale) {
      if (floaters.length >= 42) floaters.shift();
      floaters.push({ x: x + (Math.random() - 0.5) * 14, y: y - 12, text: text, color: color || '#fff4cf',
        scale: scale || 1, born: time, end: time + 0.85 });
    }

    function addShake(amount) {
      shakeMag = Math.min(12, Math.max(shakeMag, amount));
    }

    function movement(entity, move, speed, friendly, dt) {
      var flow = terrain.flowAt(entity.x, entity.y, time, friendly, woundsRepaired());
      var flowLength = Math.hypot(flow.vx, flow.vy) || 1;
      var dot = (move.x * flow.vx + move.y * flow.vy) / flowLength;
      var currentBonus = 1;
      var downstream = flow.inVessel && friendly && dot > 0.35;
      entity.downstream = downstream;
      if (flow.inVessel && friendly) currentBonus = downstream ? 1.45 : dot < -0.35 ? 0.65 : 1;
      var drift = entity === player ? 0.70 : friendly ? 0.46 : 0.60;
      if (entity.waiting && !move.x && !move.y) drift *= 0.35;
      if (friendly) {
        speed *= boostState.speedMult * bodyState.speedMult;
        if (!flow.inVessel && (woundOpen || terrain.type === 'lung')) drift *= boostState.flowResist;
      }
      if (!friendly && time < entity.rootUntil) { speed = 0; drift = 0; }
      var rate = speed * currentBonus * terrain.speedModifierAt(entity.x, entity.y, friendly, entity.r);
      var dx = move.x * rate + flow.vx * drift;
      var dy = move.y * rate + flow.vy * drift;
      entity.prevX = entity.x;
      entity.prevY = entity.y;
      entity.x += dx * dt;
      entity.y += dy * dt;
      var collision = friendly ? terrain.resolveCollision(entity, true) : resolveEnemy(entity);
      if (friendly) entity.squeezeBlend = (entity.squeezeBlend || 0) +
        ((entity.squeezing ? 1 : 0) - (entity.squeezeBlend || 0)) * (1 - Math.exp(-dt * 24));
      var movedX = entity.x - entity.prevX, movedY = entity.y - entity.prevY;
      var netSpeed = Math.hypot(movedX, movedY) / dt;
      var hasIntent = Math.hypot(move.x, move.y) > 0.15;
      if (entity === player && hasIntent) {
        entity.targetAngle = Math.atan2(move.y, move.x);
      } else if (!(entity.aimUntil > time) && entity !== player && hasIntent) {
        if (netSpeed > 28 && movedX * dx + movedY * dy > 0) {
          entity.targetAngle = Math.atan2(movedY, movedX);
        }
      }
      entity.angle = lerpAngle(entity.angle, entity.targetAngle, 1 - Math.exp(-dt * 12));
      entity.motion += (Math.min(1, netSpeed / 220) - entity.motion) * (1 - Math.exp(-dt * 10));
      var zone = terrain.flowAt(entity.x, entity.y, time, friendly, woundsRepaired());
      if (entity.hp > 0 && zone.inAcid && (friendly || entity.kind !== 'pylori')) {
        var acidInterval = friendly ? 0.9 : 0.5;
        entity.acidTime = (entity.acidTime || 0) + dt;
        if (entity.acidTime + 1e-8 >= acidInterval) {
          entity.acidTime -= acidInterval;
          if (friendly) hurt(entity, 2, true);
          else damageEnemy(entity, 4, entity);
        }
      } else entity.acidTime = 0;
      if (friendly && !roam && bodyState.selfBurn) hurt(entity, bodyState.selfBurn * dt, true);
      if (entity === player && downstream && time >= nextTrail) {
        emit(player.x - move.x * 15, player.y - move.y * 15, 2, '#a5ffeb', 31);
        nextTrail = time + 0.055;
      }
      if (friendly && entity.hp > 0 && woundOpen &&
          zone.inWoundDanger && time >= (entity.nextWoundHit || 0)) {
        entity.nextWoundHit = time + 0.6;
        hurt(entity, 7);
        if (time >= nextWoundWarning) {
          nextWoundWarning = time + 4;
          banner('⚠ 过于靠近皮肤破口！血液外流拉扯中，请后撤！', 'warn');
        }
      }
      return collision;
    }

    function resolveEnemy(enemy) {
      return terrain.resolveCollision(enemy, false);
    }

    function heal(cell, points) {
      cell.hp = Math.min(cell.maxHp, cell.hp + points);
      if (points > 0) {
        cell.parasiteTimer = 0;
      }
    }

    function attackPower(cell) {
      return cell.buffUntil > time ? 1.35 : 1;
    }

    function dropAntigen(target) {
      if (antigens.length >= 18) antigens.shift();
      antigens.push({ x: target.x, y: target.y, life: 22, r: 7 });
    }

    function hitHost(cell, damage, antibody) {
      if (!isInfectedCell(cell)) return false;
      if (antibody) {
        var revealed = cell.state === 'latent';
        cell.state = 'infected';
        cell.exposedUntil = time + 9 * boostState.antibodyDurationMult;
        if (revealed) {
          ring(cell.x, cell.y, cell.r + 18, '#8dfff9', 0.62);
          addFloater(cell.x, cell.y - cell.r, '识破!', '#7dfff2', 1.15);
          banner('抗体识破潜伏细胞！AI 已锁定目标', 'good');
        }
      }
      cell.hp = Math.max(0, cell.hp - damage * boostState.infectedDamageMult);
      if (cell.hp > 0) return false;
      releaseCell(cell, true);
      return true;
    }

    function hit(enemy, damage, from, pierce, antibody, splash) {
      if (unexposed(enemy) && !antibody && !splash) return false;
      damage *= boostState.damageMult;
      if (enemy.state) return hitHost(enemy, damage, antibody);
      if (enemy.hp <= 0) return false;
      if (antibody) {
        enemy.hidden = false;
        enemy.antibodyUntil = time + 6.5 * boostState.antibodyDurationMult;
        enemy.mark = true;
        enemy.slowUntil = time + 2.6;
      }
      if (enemy.kind === 'parasite_egg') {
        if (pierce || !(enemy.shield > 0)) {
          return damageEnemy(enemy, damage, from);
        }
        // 1.3 F: Egg has 90% DR shield that absorbs 80% of incoming non-pierce attack damage
        var absorbedRaw = damage * 0.80;
        var shieldLoss = absorbedRaw * 0.10;
        var toHp = damage * 0.20;
        if (shieldLoss > enemy.shield) {
          var leftoverRaw = (shieldLoss - enemy.shield) * 10;
          enemy.shield = 0;
          toHp += leftoverRaw;
        } else {
          enemy.shield -= shieldLoss;
        }
        return damageEnemy(enemy, toHp, from);
      }
      if (enemy.kind === 'parasite') {
        var absorbed = pierce ? 0 : Math.min(enemy.shield, damage * 0.55);
        enemy.shield -= absorbed;
        return damageEnemy(enemy, damage - absorbed, from);
      }
      var marked = enemy.antibodyUntil > time;
      var shielded = !marked && !enemy.digestMark && data.capsule(enemy.kind);
      var shield = pierce ? 1 : shielded ? 0.62 : enemy.boss && enemy.hp > enemy.max * 0.3 ? 0.82 : 1;
      return damageEnemy(enemy, damage * shield * (marked ? 1.35 : 1), from);
    }

    function damageEnemy(enemy, damage, from) {
      if (enemy.hp <= 0) return false;
      enemy.hp = Math.max(0, enemy.hp - damage);
      enemy.hurt = 0.09;
      enemy.impact = Math.atan2(enemy.y - from.y, enemy.x - from.x);
      enemy.alerted = true;
      if (damage >= 8 && (from === player || enemy.boss || damage >= 28)) {
        addFloater(enemy.x, enemy.y - enemy.r, '-' + Math.round(damage),
          from === player ? (damage >= 35 ? '#ffdf78' : '#ffffff') : '#ffb9cf', damage >= 35 ? 1.12 : 0.94);
      }
      if (!enemy.hp) {
        if (enemy.kind === 'latent' && !enemy.released) releaseCell(enemy, true);
        enemy.dead = true;
        kills++;
        dropAntigen(enemy);
        emit(enemy.x, enemy.y, enemy.boss ? 45 : 9, species[enemy.kind].color, enemy.boss ? 168 : 80);
        if (enemy.boss) {
          ring(enemy.x, enemy.y, 168, '#e4bdff', 0.65);
          addShake(9);
          addFloater(enemy.x, enemy.y - enemy.r, '首领击破!', '#ffde82', 1.3);
          sound('burst');
        }
      }
      return !enemy.hp;
    }

    function hurt(cell, damage, periodic) {
      if (cell.hp <= 0 || (!periodic && cell.invulnerableUntil > time)) return false;
      var actual = damage * emDef * (cell === player && guard && !periodic ? 0.75 : 1);
      cell.hp = Math.max(0, cell.hp - actual);
      if (!periodic) {
        cell.lastCombatAt = time;
        cell.invulnerableUntil = time + (cell === player ? 0.30 : 0.18);
        emit(cell.x, cell.y, 4, '#ff9a9c', 53);
        if (cell === player) {
          addShake(Math.min(7, 2.5 + actual * 0.25));
          addFloater(cell.x, cell.y - cell.r, '-' + Math.round(actual), '#ff7894', 1.05);
          sound('hit');
        }
      }
      return true;
    }

    function beam(cell, target, damage) {
      aim(cell, target, 0.15);
      effects.push({ kind: 'beam', x: cell.x, y: cell.y, endX: target.x, endY: target.y,
        born: time, end: time + 0.16 });
      cell.lastCombatAt = time;
      hit(target, damage * attackPower(cell) * (target.isCellObstacle || data.infected(target.kind) ? 1.45 : 1), cell, true);
      if (cell === player) sound('impact');
    }

    function updateNk(cell, damage, reload) {
      var overdrive = cell === player && nkOverdriveUntil > time;
      var range = 255 + (overdrive ? 55 : 0);
      if (cell.burstShots) {
        if (time + 1e-8 < cell.nextBurstShot) return;
      } else if (cell.attackIn > 0) return;
      var target = combatTarget(cell, range, function (enemy) { return clearPath(cell, enemy, 0); });
      if (!target) {
        cell.burstShots = 0;
        return;
      }
      if (!cell.burstShots) {
        cell.burstShots = overdrive ? 4 : 2;
        cell.burstReload = reload * (overdrive ? 0.7 : 1);
        cell.nextBurstShot = time;
      }
      beam(cell, target, damage);
      cell.burstShots--;
      cell.nextBurstShot += 0.09;
      if (!cell.burstShots) cell.attackIn = cell.burstReload;
    }

    function deployNet(cell, radius, duration, damage) {
      cell.lastCombatAt = time;
      nets.push({ x: cell.x, y: cell.y, radius: radius, born: time, end: time + duration, tickAt: time, damage: damage, from: cell });
      ring(cell.x, cell.y, radius, '#ffdd99', 0.48);
    }

    function setKeys(nextKeys) { keys = nextKeys || {}; }
    function setPointer(nextPointer) { pointer = nextPointer || {}; }
    function setSquadOrder(nextOrder) {
      if (nextOrder !== 'engage' && nextOrder !== 'follow' && nextOrder !== 'hold') return false;
      order = nextOrder;
      nextHud = 0;
      return true;
    }

    function playerInput() {
      var left = keys.a || keys.A || keys.KeyA || keys.ArrowLeft || keys.arrowleft || keys.left;
      var right = keys.d || keys.D || keys.KeyD || keys.ArrowRight || keys.arrowright || keys.right;
      var up = keys.w || keys.W || keys.KeyW || keys.ArrowUp || keys.arrowup || keys.up;
      var down = keys.s || keys.S || keys.KeyS || keys.ArrowDown || keys.arrowdown || keys.down;
      var x = Number(!!right) - Number(!!left);
      var y = Number(!!down) - Number(!!up);
      if (x || y) return direction(x, y);
      if (!pointer.active) return { x: 0, y: 0 };
      x = clamp(Number(pointer.dx) || 0, -1, 1);
      y = clamp(Number(pointer.dy) || 0, -1, 1);
      if (Math.hypot(x, y) < 0.085) return { x: 0, y: 0 };
      var magnitude = Math.max(1, Math.hypot(x, y));
      return { x: x / magnitude, y: y / magnitude };
    }

    function canUseSkills() { return running && player && !player.lymphTrip && player.hp > 0 && !outcome && introTimer >= introDuration; }

    function triggerDash() {
      if (!canUseSkills() || time < dashReadyAt) return false;
      dashReadyAt = time + DASH_COOLDOWN[commander.id] * emCd;
      var input = playerInput();
      var angle = input.x || input.y ? Math.atan2(input.y, input.x) : player.angle;
      if (player.type === 'nk') {
        nkOverdriveUntil = time + 5.5;
      } else if (player.type === 'eosinophil') {
        eoCharges = 3;
      } else if (player.type === 'dc') {
        ring(player.x, player.y, 290, '#ffc683', 0.62);
        allies.forEach(function (ally) {
          if (ally.hp <= 0 || distance(ally, player) > 290) return;
          if (!ally.maxHpBonus) {
            ally.maxHpBonus = Math.round(ally.maxHp * 0.15);
            ally.maxHp += ally.maxHpBonus;
          }
          ally.buffUntil = Math.max(ally.buffUntil, time + 6);
          ally.maxHpBuffUntil = time + 6;
          heal(ally, 25);
        });
        banner('广域活体增益 · 友军恢复生命并提高生命上限和攻击', 'good');
      } else {
        dashAngle = angle;
        dashUntil = time + (player.type === 'macrophage' ? 0.34 : 0.22);
        player.invulnerableUntil = Math.max(player.invulnerableUntil, dashUntil + 0.08);
        if (player.type === 'neutrophil') deployNet(player, 130, 3.5, 4.5);
      }
      ring(player.x, player.y, 50, commander.color, 0.32);
      sound('cast');
      nextHud = 0;
      return true;
    }

    function triggerSecondSkill() {
      if (!canUseSkills() || player.type !== 'dc' || time < secondSkillReadyAt) return false;
      var nearby = nearest(player, allies, 170);
      secondSkillReadyAt = time + (nearby ? 10 : 20) * emCd;
      if (nearby) {
        guard = { x: player.x + 35, y: player.y, r: 8, expiresAt: time + 12, hitAt: time };
      } else {
        var types = ['neutrophil', 'macrophage', 'nk'];
        for (var i = 0; i < 2; i++) {
          var type = types[Math.floor(Math.random() * types.length)];
          var position = offset(player, -16, i === 0 ? -30 : 30);
          addAlly(type, world.allyUnits[type], position, 1, 'summon').home = position;
        }
      }
      ring(player.x, player.y, 58, '#a4edff', 0.45);
      sound('cast');
      nextHud = 0;
      return true;
    }

    function updateGuard() {
      if (!guard) return;
      if (time >= guard.expiresAt) { guard = null; return; }
      var angle = (12 - (guard.expiresAt - time)) * 5;
      guard.x = player.x + Math.cos(angle) * 35;
      guard.y = player.y + Math.sin(angle) * 35;
      if (time < guard.hitAt) return;
      var target = nearest(guard, enemies, 64, null, function (enemy) {
        return !unexposed(enemy) && distance(guard, enemy) <= guard.r + enemy.r && clearPath(guard, enemy, 0);
      });
      if (!target) return;
      hit(target, 10 * attackPower(player), guard, false);
      guard.hitAt = time + 0.42;
    }

    function triggerFlare() {
      if (!canUseSkills() || time < flareReadyAt) return false;
      flareReadyAt = time + 11 * boostState.flareCdMult * emCd;
      ring(player.x, player.y, 230, '#79fff0', 0.7);
      emit(player.x, player.y, 28, '#a6ffde', 125);
      allies.forEach(function (ally) {
        if (ally.hp <= 0 || distance(ally, player) > 230) return;
        heal(ally, 15);
        ally.buffUntil = Math.max(ally.buffUntil, time + 4.5);
        ally.rallyUntil = time + 1.15;
      });
      banner('趋化信号已释放 · 小队集结', 'good');
      sound('shield');
      nextHud = 0;
      return true;
    }

    function engagePlayer(dt) {
      updateEnzymes(player, dt);
      player.attackIn -= dt;
      if (player.type === 'nk') { updateNk(player, 23 * emStat, 0.72 * emCd); return; }
      if (player.type === 'macrophage') digest(dt);
      if (player.attackIn > 0) return;
      if (player.type === 'dc' || player.type === 'eosinophil') {
        var range = player.type === 'dc' ? 205 : 195;
        var ranged = combatTarget(player, range, function (target) { return clearPath(player, target, 0); });
        if (!ranged) return;
        if (player.type === 'dc') {
          fireShot(player, ranged, 16 * emStat, 'cytokine');
          player.attackIn = 0.55 * emCd;
        } else {
          fireEosinophil(player, ranged, 38 * emStat, eoCharges > 0);
          player.attackIn = 1.6 * emCd;
          if (eoCharges > 0) eoCharges--;
        }
        return;
      }
      var macrophage = player.type === 'macrophage';
      if (!macrophage && !player.enzymes) return;
      var target = combatTarget(player, 130, function (enemy) {
        return meleeTarget(player, enemy, player.r + (macrophage ? 5 : 12));
      });
      if (!target) return;
      if (!macrophage) player.enzymes--;
      player.biteTime = time;
      player.lastCombatAt = time;
      if (macrophage && !target.state && !target.boss && !data.infected(target.kind) &&
          (!data.capsule(target.kind) || target.digestMark || target.antibodyUntil > time) &&
          target.hp <= 26 * emStat * attackPower(player) && player.cargo.length < 4) {
        var swallowDamage = target.hp;
        if (target.antibodyUntil > time) swallowDamage /= 1.35;
        hit(target, swallowDamage, player, true);
        player.cargo.push({ kind: target.kind, progress: 0, duration: target.max > 25 ? 1.45 : 0.95 });
        player.attackIn = (time < dashUntil ? 0.09 : 0.22) * emCd;
        emit(player.x, player.y, 7, '#82f7db', 47);
        sound('pickup');
      } else {
        var damage = (macrophage ? (time < dashUntil ? 29 : 22) : 16) * emStat;
        hit(target, damage * attackPower(player) * (player.downstream ? 1.3 : 1), player, false);
        player.attackIn = (macrophage ? 0.47 : 0.24) * emCd;
        effects.push({ kind: 'slash', x: player.x, y: player.y, angle: player.angle,
          halfArc: macrophage ? Math.PI * 0.5 : (50 * Math.PI / 180),
          radius: player.r + 15, color: commander.color, born: time, end: time + 0.18 });
        sound('impact');
      }
    }

    function digest(dt) {
      player.cargo = player.cargo.filter(function (cargo) {
        cargo.progress = Math.min(1, cargo.progress + dt / cargo.duration);
        if (cargo.progress < 1) return true;
        heal(player, 4 + boostState.digestHealBonus);
        addFloater(player.x, player.y - player.r, '+' + (4 + boostState.digestHealBonus) + ' HP', '#8effc8', 1);
        ring(player.x, player.y, 67, '#a3ef96', 0.38);
        enemies.concat(hostCells.filter(isInfectedCell)).forEach(function (enemy) {
          if (distance(enemy, player) < 67 + enemy.r && clearPath(player, enemy, 0)) {
            if (data.capsule(enemy.kind)) enemy.mark = enemy.digestMark = true;
            player.lastCombatAt = time;
            hit(enemy, 9 * attackPower(player), player, false, false, true);
          }
        });
        return false;
      });
    }

    function confirmCrossing(collision) {
      if (activeGap || terrain.isFullVessel) return;
      if (collision.crossedGap) nearGap = collision.crossedGap;
      if (!nearGap) return;
      var outside = (player.x - nearGap.x) * nearGap.nx + (player.y - nearGap.y) * nearGap.ny;
      if (!collision.inVessel && outside >= 3) {
        activeGap = nearGap;
        allies.forEach(function (ally) {
          if (ally.waiting) ally.surgeUntil = time + 5;
        });
        banner('已穿透血管缝隙！AI 免疫小队正从缺口突入', 'good');
        sound('gate');
        emit(nearGap.x, nearGap.y, 26, '#ffe099', 150);
        emit(nearGap.x, nearGap.y, 24, '#83fff1', 135);
        ring(nearGap.x, nearGap.y, 86, '#aeffde', 0.7);
        nextHud = 0;
      } else if (!player.squeezing) nearGap = null;
    }

    function gapPoint(gap, amount) { return offset(gap, gap.nx * amount, gap.ny * amount); }

    function allyGoal(ally, target) {
      var gap = activeGap || terrain.gaps[0];
      if (ally.waiting && activeGap) {
        if (!terrain.pointInVessel(ally.x, ally.y) && distance(ally, gap) < 115 &&
            (ally.x - gap.x) * gap.nx + (ally.y - gap.y) * gap.ny > 12) {
          ally.waiting = false;
        } else {
          var entry = gap.entry || gapPoint(gap, -34);
          var exit = gap.exit || gapPoint(gap, 78);
          return distance(ally, gap) < 62 ? exit : entry;
        }
      }
      if (ally.hasAntigen && availableB()) return nearest(ally, lymphGates, Infinity);
      if (!ally.waiting && ally.canCaptureAntigen && availableB() && order === 'engage' && !nearest(ally, enemies, 95)) {
        var fragment = nearest(ally, antigens, 220);
        if (fragment) return fragment;
      }
      var angle = ally.slot * 2.39996;
      if (ally.waiting && order === 'hold') return gap.entry || gapPoint(gap, -45);
      if ((roam || spectator) && !target && order === 'engage') {
        var home = ally.home || terrain.tissueEntry;
        var patrolAngle = time * 0.34 + angle;
        return offset(home, Math.cos(patrolAngle) * 78, Math.sin(patrolAngle) * (ally.waiting ? 16 : 54));
      }
      if (player && (ally.waiting || order === 'follow' || ally.rallyUntil > time)) {
        var radius = ally.rallyUntil > time ? 41 : 64;
        var follow = offset(player, Math.cos(angle) * radius, Math.sin(angle) * radius);
        if (ally.waiting && (!terrain.pointInVessel(follow.x, follow.y) || !inVessel)) return player;
        return follow;
      }
      if (order === 'hold' || !target) {
        if (terrain.isFullVessel) {
          return offset(terrain.tissueEntry, Math.cos(angle) * 41, Math.sin(angle) * 41);
        }
        if (gap.guardSlots && gap.guardSlots.length) {
          return gap.guardSlots[ally.slot % gap.guardSlots.length];
        }
        return gap.exit || offset(terrain.tissueEntry, 55, 0);
      }
      var antibody = isAntibodyUnit(ally);
      var reach = antibody ? ANTIBODY_RANGE - 40 :
        ally.type === 'bcell' ? 105 : ally.type === 'nk' ? 215 : ally.type === 'dc' ? 127 : ally.type === 'eosinophil' ? 160 : 0;
      if (!reach) {
        if (!target.isCellObstacle) {
          return meleeTarget(ally, target, ally.def.range - 3, false) ? ally : target;
        }
        var contact = hostContact(ally, target);
        var awayFromCell = toward(contact, ally);
        return offset(contact, awayFromCell.x * (target.r + ally.r + 3), awayFromCell.y * (target.r + ally.r + 3));
      }
      var d = distance(ally, target);
      if (d > reach + 16 || (!antibody && !clearPath(ally, target, 2))) return target;
      if (antibody || d >= reach - 17) return ally;
      var away = toward(target, ally);
      var retreat = offset(ally, away.x * 50, away.y * 50);
      return clearPath(ally, retreat, ally.r) ? retreat : ally;
    }

    function summonHelper(ally) {
      var position = offset(ally, -Math.sin(ally.angle) * 27, Math.cos(ally.angle) * 27);
      if (ally !== player) {
        var count = allies.filter(function (unit) { return unit.summoner === ally && unit.hp > 0; }).length;
        if (count >= 2) return;
        if (terrain.isFullVessel) position = terrain.tissueEntry;
        else {
          var gap = terrain.gaps.reduce(function (best, candidate) {
            return distance(ally, candidate) < distance(ally, best) ? candidate : best;
          }, terrain.gaps[0]);
          position = gapPoint(gap, 56);
        }
      }
      var def = { hp: 48, speed: 167, r: 11, range: 26, attackCd: 0.54, damage: 12, color: '#a0e4ff' };
      var helper = makeCell('tcell', def, position, ally.level);
      helper.slot = nextAllySlot++;
      helper.summoner = ally;
      helper.expiresAt = time + 21;
      terrain.resolveCollision(helper, true);
      allies.push(helper);
      emit(helper.x, helper.y, 12, def.color, 78);
    }

    function fireShot(cell, target, damage, kind, explosive, peerTarget) {
      aim(cell, target, 0.17);
      cell.lastCombatAt = time;
      if (kind === 'igg') target.iggPending = (target.iggPending || 0) + 1;
      shots.push({ x: cell.x, y: cell.y, from: cell, target: target, damage: damage, kind: kind,
        explosive: !!explosive, peerTarget: peerTarget || null, angle: cell.targetAngle,
        end: time + (kind === 'igg' ? 3.8 : 0.82) });
    }

    function fireEosinophil(cell, target, damage, empowered) {
      if (empowered) {
        var second = combatTarget(cell, 195, function (enemy) {
          return enemy !== target && clearPath(cell, enemy, 0);
        });
        // Fire at up to 2 distinct targets; tag peerTarget so neither target takes cross-splash above 160%!
        fireShot(cell, target, damage * attackPower(cell), 'eosinophil', true, second || null);
        if (second) fireShot(cell, second, damage * attackPower(cell), 'eosinophil', true, target);
        return;
      }
      fireShot(cell, target, damage * attackPower(cell), 'eosinophil', false, null);
    }

    function attackRange(ally) {
      if (isAntibodyUnit(ally)) return ANTIBODY_RANGE;
      if (ally.type === 'eosinophil') return 195;
      return ally.type === 'bcell' ? 126 : ally.def.range;
    }

    function allyAttack(ally, target) {
      var damage = ally.damage * attackPower(ally);
      ally.lastCombatAt = time;
      switch (ally.type) {
        case 'bcell':
        case 'plasma':
          if (isAntibodyUnit(ally)) fireShot(ally, target, damage, 'igg');
          else fireShot(ally, target, damage * 0.45, 'cytokine');
          break;
        case 'dc':
          fireShot(ally, target, damage, 'cytokine');
          break;
        case 'eosinophil':
          fireEosinophil(ally, target, ally.damage, false);
          break;
        default:
          if (ally.type === 'neutrophil') ally.enzymes--;
          var killed = hit(target, damage, ally, ally.type === 'tcell' && data.infected(target.kind));
          if (ally.type === 'macrophage' && killed && !target.state && !target.boss && !data.infected(target.kind)) {
            heal(ally, 3 + boostState.digestHealBonus);
          }
          ally.biteTime = time;
          effects.push({ kind: 'slash', x: ally.x, y: ally.y, angle: ally.angle,
            halfArc: ally.type === 'macrophage' ? Math.PI * 0.5 : (50 * Math.PI / 180),
            radius: ally.r + 12, color: ally.def.color, born: time, end: time + 0.14 });
      }
      var cooldown = ally.type === 'eosinophil' ? 1.6 : ally.def.attackCd;
      ally.attackIn = cooldown * bodyState.aiCdMult * emCd * (ally.type === 'bcell' && ally.hasteUntil > time ? 0.8 : 1);
    }

    function updateCellStatus(cell, dt) {
      if (cell.maxHpBonus && time >= cell.maxHpBuffUntil) {
        cell.maxHp -= cell.maxHpBonus;
        cell.maxHpBonus = 0;
        cell.hp = Math.min(cell.hp, cell.maxHp);
      }
      if (cell.parasiteUntil > time && time + 1e-8 >= cell.parasiteHitAt) {
        cell.parasiteHitAt += 0.6;
        hurt(cell, 3, true);
      }
      if (cell.parasiteTimer > 0) {
        cell.parasiteTimer = Math.max(0, cell.parasiteTimer - dt);
        if (cell.parasiteTimer <= 1e-8) {
          cell.hp = 0;
          var stray = !!terrain.pointInVessel(cell.x, cell.y);
          spawnAround(cell.parasiteKind, cell, 0, stray);
          spawnAround(cell.parasiteKind, cell, Math.PI, stray);
          ring(cell.x, cell.y, 76, '#cf8dff', 0.6);
          banner('受寄生的巨噬细胞爆裂！', 'warn');
        }
      }
    }

    function inflictParasite(enemy, cell) {
      if (!config.darkParasite || cell.type !== 'macrophage' || cell.hp <= 0 ||
          !(enemy.boss || enemy.kind === 'tb' || enemy.kind === 'acineto') ||
          cell.parasiteTimer > 0 || cell.parasiteUntil > time || Math.random() >= 0.28) return;
      if (cell === player) {
        cell.parasiteUntil = time + 4.5;
        cell.parasiteHitAt = time + 0.6;
        banner('巨噬指挥官受到寄生！', 'warn');
      } else {
        cell.parasiteTimer = 6;
        cell.parasiteKind = enemy.boss ? 'acineto' : enemy.kind;
      }
    }

    function updateAlly(ally, dt, neighbors) {
      if (ally.hp <= 0) return;
      if (ally.expiresAt && time >= ally.expiresAt) {
        ally.hp = 0;
        emit(ally.x, ally.y, 8, ally.def.color, 42);
        return;
      }
      updateCellStatus(ally, dt);
      if (ally.hp <= 0) return;
      if (ally.lymphTrip) { travelLymph(ally, dt); return; }
      if (ally.type === 'bcell' && !ally.activated) return;
      updateEnzymes(ally, dt);
      var defendEntry = !spectator && !activeGap && !terrain.isFullVessel && (ally.garrisonAnchor || ally.source === 'resident');
      var target = combatTarget(ally, defendEntry && !isAntibodyUnit(ally) ? 230 : Infinity);
      var goal = allyGoal(ally, target);
      if (target && (ally.type === 'neutrophil' || ally.type === 'macrophage') &&
          meleeTarget(ally, target, ally.def.range, false)) {
        aim(ally, target.isCellObstacle ? hostContact(ally, target) : target, 0.18);
      }
      var move = distance(ally, goal) > (goal === target ? 2 : 17) ? navigate(ally, goal, true) : { x: 0, y: 0 };
      // Anti-stall recovery if an ally gets wedged against a dense muscle fiber corner
      if (move.x || move.y) {
        if (ally.lastCheckX === undefined) { ally.lastCheckX = ally.x; ally.lastCheckY = ally.y; ally.stuckTime = 0; }
        ally.stuckTime += dt;
        if (ally.stuckTime >= 0.65) {
          var moved = Math.hypot(ally.x - ally.lastCheckX, ally.y - ally.lastCheckY);
          ally.lastCheckX = ally.x; ally.lastCheckY = ally.y; ally.stuckTime = 0;
          if (moved < 10) {
            ally.unstuckDir = ally.unstuckDir ? -ally.unstuckDir : (ally.slot % 2 ? 1 : -1);
            ally.unstuckUntil = time + 0.55;
            fields.clear();
          }
        }
        if (ally.unstuckUntil > time) {
          var sign = ally.unstuckDir || 1;
          move = direction(move.x * 0.35 - move.y * sign * 0.9, move.y * 0.35 + move.x * sign * 0.9);
        }
      }
      var push = separation(ally, neighbors, ally.squeezing);
      var x = move.x + push.x * 0.8, y = move.y + push.y * 0.8;
      // Smooth short steering reversals from collision avoidance and crowding.
      var easing = 1 - Math.exp(-dt * 15);
      ally.steerX = (ally.steerX || 0) * (1 - easing) + x * easing;
      ally.steerY = (ally.steerY || 0) * (1 - easing) + y * easing;
      x = ally.steerX; y = ally.steerY;
      var len = Math.max(1, Math.hypot(x, y));
      var multiplier = (ally.buffUntil > time ? 1.35 : 1) * (ally.hasteUntil > time ? 1.18 : 1);
      if (ally.waiting && ally.surgeUntil > time) multiplier *= 1.25;
      movement(ally, { x: x / len, y: y / len }, ally.speed * multiplier, true, dt);

      if (ally.hp <= 0) return;
      if (ally.type === 'neutrophil' && !ally.usedNet && ally.hp / ally.maxHp < 0.4) {
        ally.usedNet = true;
        deployNet(ally, 88, 2.7, 4);
      } else if (ally.type === 'macrophage' && time >= ally.supportAt) {
        ally.supportAt = time + 5 * bodyState.aiCdMult;
        ring(ally.x, ally.y, 112, '#79ebc9', 0.45);
        neighbors.forEach(function (other) {
          if (other !== player && other.hp > 0 && distance(ally, other) < 112) other.hasteUntil = time + 2;
        });
      } else if (ally.type === 'dc' && time >= ally.supportAt) {
        ally.supportAt = time + 10 * bodyState.aiCdMult;
        summonHelper(ally);
      }
      ally.attackIn -= dt;
      if (ally.type === 'nk') { updateNk(ally, ally.damage, ally.def.attackCd * bodyState.aiCdMult * emCd); return; }
      if (ally.attackIn > 0 || (ally.type === 'neutrophil' && !ally.enzymes)) return;
      var range = attackRange(ally);
      var strike = combatTarget(ally, range < 50 ? range + 100 : range, function (enemy) {
        if (range < 50) return meleeTarget(ally, enemy, range);
        return isAntibodyUnit(ally) || clearPath(ally, enemy, 0);
      });
      if (strike) allyAttack(ally, strike);
    }

    function spawnParasiteEgg(parent) {
      var tailAngle = parent.angle + Math.PI;
      var egg = spawnAround('parasite_egg', parent, tailAngle, false);
      ring(egg.x, egg.y, 44, '#e5a4ff', 0.55);
      addFloater(egg.x, egg.y - 16, '产卵!', '#f0a6ff', 1.15);
      banner('⚠ 寄生虫产下一枚虫卵！15 秒后孵化，请用破盾攻击速清！', 'warn');
      return egg;
    }

    function matureParasite(enemy) {
      var hpRatio = enemy.max > 0 ? clamp(enemy.hp / enemy.max, 0, 1) : 1;
      var shieldRatio = enemy.maxShield > 0 ? clamp((enemy.shield || 0) / enemy.maxShield, 0, 1) : 0;
      var adultMaxHp = enemy.adultMaxHp || Math.max(1, Math.round(species.parasite.hp * bodyState.enemyHpMult));
      var adultMaxShield = enemy.adultMaxShield || 620;
      enemy.juvenile = false;
      enemy.matureAt = 0;
      enemy.max = adultMaxHp;
      enemy.hp = Math.max(1, adultMaxHp * hpRatio);
      enemy.maxShield = adultMaxShield;
      enemy.shield = adultMaxShield * shieldRatio;
      enemy.speed = enemy.adultSpeed || (species.parasite.speed + 28);
      enemy.r = species.parasite.r;
      enemy.cellsDestroyed = 0;
      ring(enemy.x, enemy.y, 88, '#ff9c6e', 0.65);
      addFloater(enemy.x, enemy.y - enemy.r, '成年体!', '#ffb37d', 1.25);
      addShake(6);
      banner('⚠ 幼年寄生虫已成熟为成年体！', 'warn');
    }

    function parasiteAttack(enemy, friends) {
      var aoeR = enemy.juvenile ? Math.round(94 * 0.7) : 94;
      var cellDmgFrac = enemy.juvenile ? 0.20 : 0.35;
      var baseFriendDmg = enemy.juvenile ? 4.2 : 6;
      var friendDmg = enemy.antibodyUntil > time ? baseFriendDmg * (4 / 6) : baseFriendDmg;
      if (enemy.strike) {
        if (time < enemy.strike.at) return;
        var head = enemy.strike;
        var strikeR = head.r || aoeR;
        enemy.strike = null;
        ring(head.x, head.y, strikeR, '#ff8c63', 0.42);
        addShake(enemy.juvenile ? 3.5 : 6.5);
        // Incidental AoE damage to nearby immune cells
        friends.forEach(function (friend) {
          if (distance(head, friend) <= strikeR + friend.r) hurt(friend, friendDmg);
        });
        hostCells.forEach(function (cell) {
          if (cell.state === 'ruptured' || distance(head, hostContact(head, cell)) > strikeR + cell.r) return;
          var wasHealthy = cell.state === 'healthy';
          cell.hp = Math.max(0, cell.hp - cellDmgFrac * cell.maxHp);
          if (cell.hp <= 1e-6) {
            cell.hp = 0;
            terrain.markCellRuptured(cell);
            alertAt(cell);
            if (wasHealthy) {
              if (enemy.juvenile) {
                if (!enemy.matureAt) enemy.matureAt = time + 8;
              } else {
                enemy.cellsDestroyed = (enemy.cellsDestroyed || 0) + 1;
                if (enemy.cellsDestroyed % 2 === 0) spawnParasiteEgg(enemy);
              }
            }
          }
        });
        enemy.attackIn = enemy.juvenile ? 1.6 : 1.9;
      } else if (enemy.attackIn <= 0) {
        var center = offset(enemy, Math.cos(enemy.angle) * enemy.r, Math.sin(enemy.angle) * enemy.r);
        // 1.3 F: Parasite ONLY targets healthy host cells (immune cell damage is strictly incidental AoE)
        var closeHealthy = hostCells.some(function (cell) {
          return cell.state === 'healthy' && cell.hp > 0 && distance(center, hostContact(center, cell)) < (aoeR - 6) + cell.r;
        });
        if (closeHealthy) enemy.strike = { x: center.x, y: center.y, r: aoeR, at: time + (enemy.juvenile ? 0.72 : 0.85) };
      }
    }

    function updateEnemy(enemy, dt, friends) {
      if (enemy.hp <= 0) return;
      enemy.hurt = Math.max(0, enemy.hurt - dt);
      if (enemy.stunUntil > time) return;
      enemy.mark = enemy.antibodyUntil > time || !!enemy.digestMark;
      enemy.attackIn -= dt;

      // 1.3 F: Parasite egg — no attack, slow shield auto-repair, hatches into juvenile after 15s
      if (enemy.kind === 'parasite_egg') {
        if (enemy.shield < enemy.maxShield) {
          enemy.shield = Math.min(enemy.maxShield, enemy.shield + (enemy.shieldRegen || 4) * dt);
        }
        if (time + 1e-8 >= enemy.hatchAt) {
          enemy.hp = 0;
          totalEnemies = Math.max(kills, totalEnemies - 1);
          var juv = spawnEnemy('parasite', { x: enemy.x, y: enemy.y }, { juvenile: true, boss: true, elite: true });
          if (!boss || boss.hp <= 0) boss = juv;
          ring(enemy.x, enemy.y, 68, '#ff9a72', 0.6);
          banner('⚠ 寄生虫卵已孵化出幼年寄生虫！', 'warn');
          sound('burst');
        }
        return;
      }

      // 1.3 F: Juvenile parasite matures into adult 8s after destroying a healthy cell
      if (enemy.kind === 'parasite' && enemy.juvenile && enemy.matureAt && time + 1e-8 >= enemy.matureAt) {
        matureParasite(enemy);
      }

      // 1.3 B: Cancer divides every 4 seconds
      if (enemy.kind === 'cancer' && enemy.divisions > 0 && time + 1e-8 >= enemy.divideAt) {
        enemy.divisions--;
        enemy.divideAt = time + 4;
        var child = spawnEnemy('cancer', offset(enemy, Math.cos(time) * enemy.r * 2, Math.sin(time) * enemy.r * 2),
          { generation: enemy.generation + 1, radius: enemy.r });
        child.infectAt = time + 1.5;
        child.home = { x: child.x, y: child.y };
        ring(enemy.x, enemy.y, 46, '#f3a2ff', 0.5);
      }

      // 1.1 L: Pathogens near a vessel slit enter the blood vessel and migrate downstream to another organ
      if (!terrain.isFullVessel && !enemy.boss && !enemy.stray && !enemy.migrating &&
          enemy.kind !== 'cancer' && enemy.kind !== 'parasite' && enemy.kind !== 'latent' && !(enemy.rootUntil > time)) {
        var nearSlit = terrain.gaps.find(function (g) { return distance(enemy, g) <= 58; });
        if (nearSlit && !nearest(enemy, friends, 55)) {
          enemy.migrating = true;
          enemy.stray = true;
          enemy.migrateGap = nearSlit;
        }
      }
      if (enemy.migrating) {
        var vY = terrain.vesselY || 1165;
        var inStream = !!terrain.pointInVessel(enemy.x, enemy.y);
        var entryGap = enemy.migrateGap || nearest(enemy, terrain.gaps, Infinity);
        var mGoal = inStream
          ? { x: terrain.width - 40, y: vY }
          : (entryGap ? (entryGap.entry || { x: entryGap.x, y: vY }) : { x: enemy.x + 20, y: vY });
        var mMove = toward(enemy, mGoal);
        var mSpeed = enemy.speed * (enemy.slowUntil > time ? 0.65 : 1);
        movement(enemy, mMove, mSpeed, false, dt);
        if (enemy.x >= terrain.width - 70) {
          enemy.hp = 0;
          enemy.escaped = true;
          totalEnemies = Math.max(kills, totalEnemies - 1);
          if (callbacks.onPathogenTransfer) callbacks.onPathogenTransfer(config.organId, enemy.kind);
        }
        return;
      }

      var host = tissueTarget(enemy);
      // Parasite ONLY targets healthy host cells (never chases immune cells); cancer prefers healthy cells unless an immune cell is right next to it
      var target = enemy.kind === 'parasite' ? null : nearest(enemy, friends,
        host ? (enemy.kind === 'cancer' ? 65 : 155) : Infinity, null, function (friend) {
          return !friend.lymphTrip && (terrain.isFullVessel || enemy.stray ||
            (sameBank(enemy, friend) && !terrain.pointInVessel(friend.x, friend.y)));
        });
      var goal = target || host || offset(enemy.home, 160 * Math.cos(time * 0.48 + enemy.r), 128 * Math.sin(time * 0.36 + enemy.r));
      if (goal === host) {
        var contact = hostContact(enemy, host);
        var normal = toward(contact, enemy);
        goal = offset(contact, normal.x * (host.r + enemy.r + 2), normal.y * (host.r + enemy.r + 2));
      }
      var reach = target ? enemy.r + target.r + 1 : 4;
      if (distance(enemy, goal) <= reach) enemy.steer = { x: 0, y: 0 };
      else if (!enemy.steer || time >= enemy.steerAt || enemy.chasing !== (target || host)) {
        enemy.steer = navigate(enemy, goal, false);
        enemy.steerAt = time + 0.10;
        enemy.chasing = target || host;
      }
      var move = enemy.steer;
      var speed = enemy.speed * (enemy.slowUntil > time ? 0.65 : 1);
      if (enemy.kind === 'parasite') {
        if (!enemy.strike) {
          if (host) aim(enemy, host, 0.15);
          movement(enemy, move, speed, false, dt);
        }
        parasiteAttack(enemy, friends);
        return;
      }
      if (target) enemy.alerted = true;
      if (target && enemy.boss && time >= enemy.rushAt && distance(enemy, target) < 230) {
        enemy.warningUntil = time + 0.72;
        enemy.rushUntil = enemy.warningUntil + 0.55;
        enemy.rushAt = time + 5;
        enemy.rushDirection = toward(enemy, target);
        ring(enemy.x, enemy.y, 100, '#ff777d', 0.72);
        sound('boss');
      }
      if (enemy.warningUntil > time) speed *= 0.20;
      else if (enemy.rushUntil > time) { move = enemy.rushDirection; speed *= 3.8; }
      movement(enemy, move, speed, false, dt);
      if (enemy.hp > 0) infectNearbyCell(enemy, host, dt);
      if (enemy.hp > 0 && target && enemy.attackIn <= 0 && distance(enemy, target) <= enemy.r + target.r + 4 && clearPath(enemy, target, 0)) {
        var damage = enemy.boss ? (enemy.rushUntil > time ? 25 : 17) : enemy.elite ? 11 : 7;
        if (hurt(target, damage * (enemy.antibodyUntil > time ? 0.70 : 1))) inflictParasite(enemy, target);
        enemy.attackIn = enemy.boss ? 0.58 : 0.66;
      }
    }

    function eosinophilDamage(target, damage) {
      return damage * (target.boss || target.r >= 20 || Math.max(target.rx || 0, target.ry || 0) >= 40 ? 1.3 : 1);
    }

    function isAntibodyMarked(entity) {
      return entity.antibodyUntil > time || entity.exposedUntil > time || (entity.iggBound || 0) > 0;
    }

    function impactShot(shot) {
      var target = shot.target;
      if (shot.kind !== 'eosinophil') {
        var antibody = shot.kind === 'igg';
        if (antibody) {
          shot.boundAt = time;
          // 1.3 G: Antibody delay reduced from 1.5s->1s (pathogens) and 3s->2s (infected cells)
          shot.readyAt = time + (target.isCellObstacle || data.infected(target.kind) ? 2 : 1);
          target.iggBound = (target.iggBound || 0) + 1;
          bindings.push(shot);
        } else hit(target, shot.damage, shot.from, false);
        return;
      }
      // Combine direct and splash before applying defenses so the direct target receives both.
      hit(target, eosinophilDamage(target, shot.damage) * (shot.explosive ? 1.6 : 1), shot.from, true);
      if (!shot.explosive) return;
      ring(shot.x, shot.y, 72, '#ff815e', 0.42);
      emit(shot.x, shot.y, 14, '#ff967b', 115);
      addShake(4.5);
      enemies.concat(hostCells).forEach(function (other) {
        if (other === target || other === shot.peerTarget || other.hp <= 0 || distance(shot, other) > 72 ||
            (other.state && !isInfectedCell(other))) return;
        hit(other, eosinophilDamage(other, shot.damage) * 0.6, shot.from, true, false, true);
      });
    }

    function findAntibodyIntercept(shot, next) {
      var best = null, bestDist = Infinity;
      var candidates = enemies.concat(hostCells);
      for (var i = 0; i < candidates.length; i++) {
        var other = candidates[i];
        if (other === shot.target || other.hp <= 0) continue;
        if (other.state && !isInfectedCell(other)) continue;
        // 1.1 M: Pass right through antigens already marked by antibody; intercept if unmarked!
        if (isAntibodyMarked(other)) continue;
        var pt = other.isCellObstacle ? hostContact(next, other) : other;
        if (pointToLine(pt.x, pt.y, shot.x, shot.y, next.x, next.y) <= other.r + 6) {
          var d = distance(shot, pt);
          if (d < bestDist) { bestDist = d; best = other; }
        }
      }
      return best;
    }

    function updateShots(dt) {
      bindings = bindings.filter(function (shot) {
        var target = shot.target;
        if (target.hp > 0 && time + 1e-8 < shot.readyAt) return true;
        target.iggPending = Math.max(0, (target.iggPending || 1) - 1);
        target.iggBound = Math.max(0, (target.iggBound || 1) - 1);
        if (target.hp > 0) hit(target, shot.damage, shot.from, true, true);
        return false;
      });
      shots = shots.filter(function (shot) {
        var target = shot.target;
        var antibody = shot.kind === 'igg';
        var expiredTarget = target.hp <= 0 || (target.state && (!isInfectedCell(target) || (!antibody && unexposed(target))));
        if (time >= shot.end || (expiredTarget && !shot.explosive)) {
          if (antibody) target.iggPending = Math.max(0, (target.iggPending || 1) - 1);
          return false;
        }
        var aimPoint = target.isCellObstacle ? hostContact(shot, target) : target;
        var move = toward(shot, aimPoint);
        // 1.1 M: Slower antibody flight speed (240 vs previous 650)
        var speed = antibody ? 240 : shot.kind === 'eosinophil' ? 480 : 360;
        var step = Math.min(speed * dt, distance(shot, aimPoint));
        var next = offset(shot, move.x * step, move.y * step);
        if (!antibody && !clearPath(shot, next, 0, target)) return false;
        if (antibody) {
          var blocker = findAntibodyIntercept(shot, next);
          if (blocker) {
            target.iggPending = Math.max(0, (target.iggPending || 1) - 1);
            shot.target = blocker;
            shot.x = blocker.x;
            shot.y = blocker.y;
            blocker.iggPending = (blocker.iggPending || 0) + 1;
            impactShot(shot);
            return false;
          }
        }
        shot.x = next.x;
        shot.y = next.y;
        shot.angle = Math.atan2(move.y, move.x);
        if (distance(shot, aimPoint) > target.r + 4) return true;
        // A second empowered shell can still splash after the first has defeated the target.
        if (expiredTarget && target.isCellObstacle && unexposed(target)) return false;
        impactShot(shot);
        return false;
      });
    }

    function updateNets() {
      nets = nets.filter(function (net) {
        if (time >= net.end) return false;
        if (time >= net.tickAt) {
          net.tickAt += 0.42;
          enemies.concat(hostCells.filter(isInfectedCell)).forEach(function (enemy) {
            if (enemy.hp <= 0 || distance(net, enemy) > net.radius + enemy.r) return;
            enemy.rootUntil = Math.max(enemy.rootUntil, net.end);
            hit(enemy, net.damage * attackPower(net.from), net, false, false, true);
          });
        }
        return true;
      });
    }

    function updateProbiotics(dt, friends) {
      probiotics.forEach(function (unit) {
        var angle = time * 0.63 + unit.slot * TAU / 3;
        var patrol = offset(unit.home, Math.cos(angle) * 115, Math.sin(angle) * 82);
        var nearby = nearest(unit, enemies, 158, null, function (e) { return !unexposed(e); });
        movement(unit, navigate(unit, nearby || patrol, true), unit.speed, true, dt);
        if (nearby && time >= unit.bumpAt && distance(unit, nearby) <= unit.r + nearby.r + 5 && clearPath(unit, nearby, 0)) {
          unit.bumpAt = time + 1.65;
          nearby.prevX = nearby.x;
          nearby.prevY = nearby.y;
          hit(nearby, 9, unit, true);
          var push = toward(unit, nearby);
          nearby.x += push.x * 14;
          nearby.y += push.y * 14;
          resolveEnemy(nearby);
          orbs.push({ x: unit.x, y: unit.y, end: time + 10 });
          emit(unit.x, unit.y, 6, '#baf5a5', 50);
        }
      });
      orbs = orbs.filter(function (orb) {
        if (time >= orb.end) return false;
        var cell = nearest(orb, friends, 28, null, function (unit) { return unit.hp < unit.maxHp; });
        if (!cell) return true;
        heal(cell, 9);
        emit(orb.x, orb.y, 8, '#bbffbc', 61);
        sound('pickup');
        return false;
      });
    }

    function availableB() {
      return allies.find(function (cell) {
        return cell.type === 'bcell' && cell.hp > 0 && !cell.activated && !cell.dividingUntil &&
          (!cell.presenter || cell.presenter.hp <= 0);
      });
    }

    function travelLymph(cell, dt) {
      var trip = cell.lymphTrip;
      var delta = toward(cell, trip.goal);
      var step = Math.min(distance(cell, trip.goal), cell.speed * 1.5 * dt);
      cell.x += delta.x * step;
      cell.y += delta.y * step;
      cell.angle = Math.atan2(delta.y, delta.x);
      if (distance(cell, trip.goal) > 0.01) return;
      cell.lymphTrip = null;
      if (trip.bcell && trip.bcell.hp > 0) {
        cell.hasAntigen = false;
        trip.bcell.presenter = null;
        trip.bcell.dividingUntil = time + 12 * boostState.bcellCloneTimeMult;
        sound('discover');
        banner('抗原已送达淋巴结 · ' + Math.round(12 * boostState.bcellCloneTimeMult) + ' 秒后开始分裂', 'good');
      }
      terrain.resolveCollision(cell, true);
    }

    function sendPlasma(cell) {
      var target = nearest(node, enemies.concat(hostCells.filter(isInfectedCell)), Infinity);
      cell.lymphTrip = { goal: nearest(target || terrain.tissueEntry, lymphGates, Infinity) };
      cell.waiting = false;
      cell.home = cell.lymphTrip.goal;
      cell.garrisonAnchor = false;
    }

    function updateAntigens(dt, friends) {
      antigens = antigens.filter(function (fragment) {
        fragment.life -= dt;
        if (fragment.life <= 0) return false;
        var carrier = nearest(fragment, friends, 54 * boostState.antigenReach, null, function (cell) {
          var reach = cell.type === 'dc' ? 54 : 34;
          return cell.canCaptureAntigen && !cell.lymphTrip && availableB() && !cell.hasAntigen && distance(cell, fragment) <= reach * boostState.antigenReach;
        });
        if (!carrier) return true;
        carrier.hasAntigen = true;
        if (carrier === player) banner('携带抗原 · 靠近绿色入口，沿淋巴管自动前往淋巴结', 'good');
        emit(fragment.x, fragment.y, 7, '#ffda80', 53);
        sound('pickup');
        return false;
      });

      friends.forEach(function (carrier) {
        if (carrier.hp <= 0 || !carrier.hasAntigen || carrier.lymphTrip) return;
        var bcell = availableB();
        if (!bcell) { carrier.hasAntigen = false; return; }
        if (!nearest(carrier, lymphGates, 42)) return;
        bcell.presenter = carrier;
        carrier.squeezing = false;
        carrier.squeezeBlend = 0;
        carrier.waiting = false;
        carrier.lymphTrip = { goal: node, bcell: bcell };
      });
      allies.forEach(function (bcell) {
        if (bcell.type !== 'bcell' || bcell.hp <= 0 || !bcell.dividingUntil || time < bcell.dividingUntil) return;
        bcell.clonesMade++;
        var clone = addAlly('plasma', PLASMA_DEF, node, 1, 'clone');
        sendPlasma(clone);
        if (bcell.clonesMade < bcell.maxClones) {
          bcell.dividingUntil = time + 2 * boostState.bcellCloneTimeMult;
        } else {
          bcell.dividingUntil = 0;
          bcell.activated = true;
          sendPlasma(bcell);
        }
        ring(node.x, node.y, 57, '#8fffb8', 0.55);
        banner('淋巴结 · 浆细胞正沿淋巴管赶往交战区', 'good');
      });
    }

    function spawnAround(kind, origin, angle, stray) {
      var radius = species[kind].r;
      var needsVessel = terrain.isFullVessel || !!terrain.pointInVessel(origin.x, origin.y);
      for (var step = 0; step < 12; step++) {
        var heading = angle + step * TAU / 6;
        var reach = step < 6 ? radius + 24 : radius + 7;
        var point = offset(origin, Math.cos(heading) * reach, Math.sin(heading) * reach);
        if (fittingSpawn(point, radius, needsVessel)) return spawnEnemy(kind, point, { stray: stray });
      }
      return spawnEnemy(kind, origin, { stray: stray });
    }

    function alertAt(cell) {
      alerts.push({ x: cell.x, y: cell.y, end: time + 6 });
      if (alerts.length > 12) alerts.shift();
      var side = cell.x < terrain.width / 3 ? '左' : cell.x > terrain.width * 2 / 3 ? '右' : '中';
      banner('细胞爆裂 · ' + side + (cell.y < terrain.spawnPoint.y ? '上' : '下') + '方，查看雷达红圈', 'warn');
      ring(cell.x, cell.y, 84, '#ff6a9f', 0.55);
      emit(cell.x, cell.y, 22, '#ff709e', 120);
      addShake(4.5);
    }

    function releaseCell(cell, early) {
      if (cell.released) return;
      cell.released = true;
      if (cell.isCellObstacle) {
        terrain.markCellRuptured(cell);
        dropAntigen(cell);
      } else if (!early) {
        cell.hp = 0;
        totalEnemies--;
      }
      var delay = early ? (cell.load <= 4 ? 4 : 1.5) : 0;
      for (var i = 0; i < cell.load; i++) {
        var child = spawnAround(['staph', 'rod', 'pneumo'][i % 3], cell, i * TAU / cell.load, false);
        child.stunUntil = time + delay;
        child.infectAt = time + delay + 9;
      }
      alertAt(cell);
      sound('burst');
    }

    function updateHostCells(dt) {
      alerts = alerts.filter(function (a) { return a.end > time; });
      hostCells.concat(enemies).forEach(function (cell) {
        if (!isInfectedCell(cell) && cell.kind !== 'latent') return;
        if (cell.hp <= 0 || cell.released) return;
        cell.burstTimer = Math.max(0, cell.burstTimer - dt);
        cell.load = Math.min(6, 1 + Math.floor((12 - cell.burstTimer + 1e-8) / 2));
        if (cell.burstTimer <= 1e-8) releaseCell(cell, false);
      });
    }

    function sameBank(a, b) {
      return terrain.isFullVessel || (a.y < terrain.spawnPoint.y) === (b.y < terrain.spawnPoint.y);
    }

    function tissueTarget(enemy) {
      if (enemy.stray || enemy.kind === 'latent' || enemy.kind === 'parasite_egg' ||
          (enemy.kind !== 'parasite' && enemy.antibodyUntil > time) ||
          (eventType === 'wound' && !woundOpen)) return null;
      // During large waves, prioritize combat over searching for more hosts.
      if (enemy.kind === 'cancer' && (time < enemy.infectAt || enemies.length >= 32)) return null;
      if (enemy.kind !== 'cancer' && enemy.kind !== 'parasite' &&
          (time < enemy.infectAt || time < infectionReady || enemies.length >= 90)) return null;
      if (enemy.host && enemy.host.state === 'healthy') return enemy.host;
      enemy.host = nearest(enemy, hostCells, Infinity, null, function (c) {
        return c.state === 'healthy' && sameBank(enemy, c);
      });
      if (!enemy.host && enemy.kind === 'parasite') {
        enemy.host = nearest(enemy, hostCells, Infinity, null, function (c) { return c.state === 'healthy'; });
      }
      return enemy.host;
    }

    function convertCell(cell) {
      terrain.markCellRuptured(cell);
      var tumor = spawnEnemy('cancer', cell, { radius: cell.r * 0.5 });
      tumor.infectAt = time + 1.5;
      ring(cell.x, cell.y, 55, '#e992ff', 0.55);
      return tumor;
    }

    function infectNearbyCell(enemy, cell, dt) {
      if (!cell || cell.state !== 'healthy' || time < enemy.infectAt ||
          distance(enemy, hostContact(enemy, cell)) > cell.r + enemy.r + 9) {
        enemy.contact = 0;
        enemy.contactCell = null;
        return;
      }
      if (enemy.contactCell !== cell) { enemy.contact = 0; enemy.contactCell = cell; }
      enemy.contact += dt;
      // 1.3 B: Cancer actively converts healthy cell in 2 seconds
      if (enemy.contact < (enemy.kind === 'cancer' ? 2 : 0.55)) return;
      enemy.contact = 0;
      enemy.contactCell = null;
      enemy.host = null;
      enemy.infectAt = enemy.kind === 'cancer' ? (time + 3) : (time + 9);
      if (enemy.kind === 'cancer') {
        convertCell(cell);
        return;
      }
      infectionReady = time + (tier.id === 'low' ? 10 : (tier.id === 'high' || tier.id === 'extreme') ? 5 : 7);
      cell.state = Math.random() < 0.6 ? 'latent' : 'infected';
      cell.hp = 52;
      cell.load = 1;
      cell.burstMax = cell.burstTimer = 12;
    }

    function updateOutbreak(dt) {
      if (roam || terminalCleared) return;
      if (woundOpen) {
        woundRepair = Math.min(repairSeconds, woundRepair + dt);
        if (woundRepair + 1e-8 >= repairSeconds) {
          woundRepair = repairSeconds;
          woundOpen = false;
          banner('✓ 创口已封口！外部增援停止，请清除残敌与已感染细胞！', 'good');
          sound('gate');
        } else if (time + 1e-8 >= nextReinforcement) {
          nextReinforcement += 6.2;
          var spawnPoints = terrain.woundZone && terrain.woundZone.spawnPoints;
          if (spawnPoints && spawnPoints.length && enemies.length < 28) {
            var count = Math.min(28 - enemies.length, Math.random() < 0.5 ? 1 : 2);
            for (var i = 0; i < count; i++) {
              var point = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
              var kinds = ['staph', 'rod', 'pneumo'];
              spawnEnemy(kinds[Math.floor(Math.random() * kinds.length)], point);
            }
          }
        }
      }
      if ((eventType === 'infection' || woundOpen) && time + 1e-8 >= nextReplication) {
        nextReplication = time + 8.5 / bodyState.enemyReproMult;
        if (enemies.length > 0 && enemies.length < Math.max(32, initialEnemies + 12)) {
          var microbes = enemies.filter(function (enemy) {
            return !enemy.boss && !enemy.stray && enemy.kind !== 'parasite_egg' && enemy.kind !== 'cancer' &&
              !data.infected(enemy.kind) && !(enemy.stunUntil > time) && enemy.antibodyUntil <= time;
          });
          if (microbes.length) {
            var parent = microbes[Math.floor(Math.random() * microbes.length)];
            var child = spawnAround(parent.kind, parent, Math.random() * TAU, parent.stray);
            ring(parent.x, parent.y, child.r + 28, '#ff9db4', 0.58);
          }
        }
      }
    }

    function applyBoost(boostId) {
      if (config.mode !== 'story' || destroyed || completed || outcome || appliedBoosts.has(boostId)) return false;
      if (pendingBoosts && !pendingBoosts.some(function (card) { return card.id === boostId; })) return false;
      var boost = world.storyBoosts.find(function (card) { return card.id === boostId; });
      if (!boost) return false;
      var effect = boost.effect;
      Object.keys(effect).forEach(function (key) {
        if (key === 'digestHealBonus') boostState[key] += effect[key];
        else if (key !== 'healNow') boostState[key] *= effect[key];
      });
      (player ? [player].concat(allies) : allies).forEach(function (cell) {
        if (cell.hp <= 0) return;
        if (effect.hpMult) {
          var previousHp = cell.maxHp;
          var baseHp = Math.round((previousHp - (cell.maxHpBonus || 0)) * effect.hpMult);
          if (cell.maxHpBonus) cell.maxHpBonus = Math.round(baseHp * 0.15);
          cell.maxHp = baseHp + (cell.maxHpBonus || 0);
          heal(cell, cell.maxHp - previousHp + cell.maxHp * (effect.healNow || 0));
        }
        if (cell.type !== 'bcell') return;
        if (effect.bcellCloneTimeMult && cell.dividingUntil > time) {
          cell.dividingUntil = time + (cell.dividingUntil - time) * effect.bcellCloneTimeMult;
        }
      });
      if (effect.flareCdMult && flareReadyAt > time) {
        flareReadyAt = time + (flareReadyAt - time) * effect.flareCdMult;
      }
      appliedBoosts.add(boostId);
      var wasChoosing = !!pendingBoosts;
      pendingBoosts = null;
      nextHud = 0;
      if (wasChoosing) pause(false);
      return true;
    }

    function offerBoost() {
      if (config.mode !== 'story' || spectator || roam || terminalCleared || !callbacks.onOfferBoost) return;
      var crossed = !!activeGap || (terrain.isFullVessel && time + 1e-8 >= 2);
      var halfway = initialEnemies > 0 && kills >= Math.ceil(initialEnemies * 0.5);
      var index = !boostMilestones[0] && crossed ? 0 : !boostMilestones[1] && halfway ? 1 : -1;
      if (index < 0) return;
      boostMilestones[index] = true;
      var cards = world.storyBoosts.filter(function (card) { return !appliedBoosts.has(card.id); });
      for (var i = cards.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var swap = cards[i];
        cards[i] = cards[j];
        cards[j] = swap;
      }
      var choices = cards.slice(0, 3);
      if (!choices.length) return;
      pendingBoosts = choices;
      pause(true);
      publishHud();
      callbacks.onOfferBoost(choices.slice(), function (id) {
        return pendingBoosts === choices && applyBoost(id);
      });
    }

    function updatePortals(dt) {
      if (!player || config.mode !== 'free' || !callbacks.onPortalTransit) return;
      var portal = (terrain.portals || []).find(function (entry) { return distance(player, entry) <= entry.r; });
      if (portal !== portalHover) {
        portalHover = portal;
        portalDwell = 0;
        portalTriggered = false;
      }
      if (!portal || portalTriggered) return;
      portalDwell += dt;
      if (portalDwell + 1e-8 < 0.65) return;
      portalTriggered = true;
      pause(true);
      callbacks.onPortalTransit(portal.targetOrgan);
    }

    function updateEffects(dt) {
      effects = effects.filter(function (effect) { return effect.end > time; });
      floaters = floaters.filter(function (f) { return f.end > time; });
      shakeMag = shakeMag > 0.1 ? shakeMag * Math.exp(-dt * 14) : 0;
      particles = particles.filter(function (particle) {
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vx *= 0.96;
        particle.vy *= 0.96;
        return particle.life > 0;
      });
    }

    function makeResult(won, duration) {
      var healthyCount = hostCells.filter(function (cell) { return cell.state === 'healthy'; }).length;
      var rupturedCount = hostCells.filter(function (cell) { return cell.state === 'ruptured'; }).length;
      return {
        won: won, mission: config, kills: kills, duration: duration,
        xpEarned: won ? config.xpReward || 0 : 0, terminalCleared: terminalCleared,
        survivors: allies.filter(isPermanentAlly).length,
        tissueIntegrityPct: hostCells.length ? 100 * (hostCells.length - rupturedCount) / hostCells.length : 100,
        healthyHostCells: healthyCount,
        rupturedHostCells: rupturedCount,
        totalHostCells: hostCells.length,
        organId: config.organId
      };
    }

    function beginOutcome(won) {
      if (outcome) return;
      outcome = { won: won, end: time + (won ? 0.9 : 0), duration: time, result: makeResult(won, time) };
      if (!settled) {
        settled = true;
        if (callbacks.onSettle) callbacks.onSettle(outcome.result);
      }
      if (won && player) {
        banner('区域净化完成', 'good');
        ring(player.x, player.y, 155, '#c4ffb5', 0.8);
        emit(player.x, player.y, 46, '#a9ffdf', 173);
        emit(player.x, player.y, 38, '#ffe28b', 158);
      }
    }

    function finish() {
      if (completed) return;
      completed = true;
      pause(true);
      publishHud();
      var result = (outcome && outcome.result) || makeResult(false, time);
      if (callbacks.onComplete) callbacks.onComplete(result);
    }

    function notifyIntro(index) {
      if (index === introCaption) return;
      introCaption = index;
      if (callbacks.onIntro) callbacks.onIntro(index < 0 ? null : introText[index]);
    }

    function skipIntro() {
      if (introTimer >= introDuration) return false;
      introTimer = introDuration;
      cam = cameraTarget();
      if (introCaption < 0 && callbacks.onIntro) callbacks.onIntro(null);
      else notifyIntro(-1);
      return true;
    }

    function updateIntro(dt) {
      introTimer += dt;
      if (introTimer + 1e-8 >= introDuration) {
        introTimer = introDuration;
        cam = cameraTarget();
        notifyIntro(-1);
        return;
      }
      var progress = introTimer / introDuration;
      // Hold on the invader for the first caption before panning to the squad.
      var pan = clamp((progress - 0.28) / 0.72, 0, 1);
      var ease = pan * pan * (3 - 2 * pan);
      var origin = cameraAt(introOrigin);
      var target = cameraTarget();
      cam.x = origin.x + (target.x - origin.x) * ease;
      cam.y = origin.y + (target.y - origin.y) * ease;
      notifyIntro(Math.floor(progress * introText.length));
    }

    function joinBattle(commanderId, finalSquad) {
      if (!spectator || destroyed || completed || !world.commanders[commanderId]) return false;
      commander = world.commanders[commanderId];
      player = makePlayer();
      spectator = false;
      config.commanderId = commanderId;
      // Reconcile existing field allies against finalSquad cleanly so zero units are duplicated!
      var list = Array.isArray(finalSquad) ? finalSquad.slice(0, 12) : [];
      var wantedUids = new Set();
      list.forEach(function (entry) { if (entry.uid) wantedUids.add(entry.uid); });
      var existingUids = new Set();
      var storyKept = 0;
      allies = allies.filter(function (ally) {
        if (ally.hp <= 0) return false;
        if (ally.source === 'patrol') return false;
        if (ally.type === 'bcell' && ally.uid) existingUids.add(ally.uid);
        if (ally.type === 'bcell' || ally.source === 'resident' || ally.source === 'clone' || ally.source === 'summon' || ally.summoner) return true;
        if (ally.uid) {
          if (!wantedUids.has(ally.uid)) return false;
          existingUids.add(ally.uid);
          return true;
        }
        if (ally.source === 'story') { storyKept++; return true; }
        return true;
      });
      var toSpawn = [];
      var storySeen = 0;
      list.forEach(function (entry) {
        if (entry.uid && existingUids.has(entry.uid)) return;
        if (!entry.uid && entry.source === 'story') {
          if (storySeen < storyKept) { storySeen++; return; }
        }
        toSpawn.push(entry);
      });
      spawnAllies(toSpawn, true);
      allyTotal = allies.filter(isPermanentAlly).length;
      inVessel = !!terrain.pointInVessel(player.x, player.y);
      keys = {};
      pointer = {};
      publishHud();
      return true;
    }

    function updateTerminal() {
      if (!config.terminalMode || roam || spectator) return;
      // Lock terminal victory eligibility the moment all bosses are defeated (or if no boss, initial wave cleared)!
      var bossDefeated = bosses.length ? bosses.every(function (b) { return b.hp <= 0; }) : (boss ? boss.hp <= 0 : (!woundOpen && !enemies.length));
      if (!terminalCleared && bossDefeated) {
        terminalCleared = true;
        nextTerminalWave = time + 7;
        banner('母巢已击破！通关资格已锁定，绝症狂潮持续反扑，死战到底或随时撤回结算！', 'warn');
      }
      if (!terminalCleared || player.hp <= 0 || time + 1e-8 < nextTerminalWave) return;
      nextTerminalWave += 7;
      terminalWave++;
      var kinds = ['rod', 'acineto', 'latent', 'tb'];
      var count = Math.min(24, 4 + terminalWave * 2);
      for (var i = 0; i < count; i++) {
        var kind = kinds[(i + terminalWave) % kinds.length];
        var position = terrain.pickEnemySpawn(Math.random, species[kind].r);
        spawnEnemy(kind, position, { elite: terminalWave >= 3, hpMult: 1 + terminalWave * 0.14 });
      }
    }

    function update(dt) {
      if (introTimer < introDuration) { updateIntro(dt); return; }
      time += dt;
      if (outcome) {
        if (outcome.won && player && player.cargo.length && !terminalCleared) digest(dt);
        updateEffects(dt);
        if (time >= outcome.end) finish();
        return;
      }
      if (time >= nextField) { fields.clear(); nextField = time + 0.3; }
      if (player && player.lymphTrip) {
        travelLymph(player, dt);
        inVessel = !!terrain.pointInVessel(player.x, player.y);
      } else if (player && player.hp > 0) {
        updateCellStatus(player, dt);
        if (player.hp > 0) {
          var input = playerInput();
          var dashing = time < dashUntil;
          if (dashing) input = { x: Math.cos(dashAngle), y: Math.sin(dashAngle) };
          var collision = movement(player, input, player.speed * (dashing ? 2.65 : 1), true, dt);
          inVessel = collision.inVessel;
          confirmCrossing(collision);
          if (player.hp > 0) engagePlayer(dt);
        }
      }
      var friends = player ? [player].concat(allies) : allies.slice();
      allies.forEach(function (ally) { updateAlly(ally, dt, friends); });
      updateGuard();
      updateNets();
      updateShots(dt);
      enemies.forEach(function (enemy) {
        updateEnemy(enemy, dt, friends);
      });
      updateProbiotics(dt, friends);
      updateHostCells(dt);
      enemies = enemies.filter(function (enemy) { return enemy.hp > 0; });
      updateOutbreak(dt);
      updateAntigens(dt, friends);
      updateEffects(dt);
      allies = allies.filter(function (ally) { return ally.hp > 0; });
      var target = cameraTarget(), easing = 1 - Math.exp(-dt * 7);
      cam.x += (target.x - cam.x) * easing;
      cam.y += (target.y - cam.y) * easing;
      if (player) updateTerminal();
      var fieldCleared = !roam && !config.terminalMode && !woundOpen && !enemies.length &&
        !hostCells.some(isInfectedCell) && !allies.some(function (ally) { return ally.parasiteTimer > 0; });
      if (player && player.hp <= 0) beginOutcome(terminalCleared);
      else if (fieldCleared) beginOutcome(true);
      else if (spectator && !roam && !allies.some(function (a) { return a.hp > 0; })) beginOutcome(false);
      if (outcome && (!outcome.won || terminalCleared)) finish();
      else if (!outcome) {
        offerBoost();
        if (running) updatePortals(dt);
      }
      if (running && time >= nextHud) publishHud();
    }

    function isPermanentAlly(ally) {
      return !ally.summoner && ally.source !== 'summon' && ally.type !== 'plasma' && ally.hp > 0;
    }

    function getHud() {
      var dashCd = Math.max(0, dashReadyAt - time);
      var flareCd = Math.max(0, flareReadyAt - time);
      var secondSkillCd = Math.max(0, secondSkillReadyAt - time);
      var woundRepairPct = woundsRepaired();
      var flow = player ? terrain.flowAt(player.x, player.y, time, true, woundRepairPct) : {};
      var environment = {
        skin: '真皮组织 · 纤维蛋白网', muscle: '骨骼肌 · 肌束障碍',
        lung: flow.sheltered ? '肺泡隔墙 · 避风区' : flow.vx > 0 ? '肺泡 · 呼气潮 →' : flow.vx < 0 ? '肺泡 · 吸气潮 ←' : '肺泡 · 气流平缓',
        gut: '肠道黏膜 · 双歧杆菌协防', vessel: '主动脉 · 顺流截击',
        stomach: flow.inAcid ? '胃酸腐蚀区' : '胃壁黏液层', liver: '肝窦 · 肝实质细胞阵列',
        kidney: '肾脏 · 肾小球环阵', trachea: '气管 · 纤毛向上推进', heart: '心肌 · 搏动血流'
      };
      var permanentAllies = allies.filter(isPermanentAlly);
      var tissueCounts = { infected: 0, latent: 0, healthy: 0, ruptured: 0 };
      hostCells.forEach(function (cell) { tissueCounts[cell.state]++; });
      var livingBosses = bosses.filter(function (b) { return b.hp > 0; });
      var activeBoss = (boss && boss.hp > 0) ? boss : livingBosses[0] || null;
      return {
        spectator: spectator, roam: roam, emergencyBoost: emergencyBoost,
        enzymes: player ? player.enzymes : 0, maxEnzymes: player ? player.maxEnzymes : 0,
        secondSkillName: player ? commander.secondSkillName || '' : '',
        secondSkillReady: !!(player && commander.secondSkillName && secondSkillCd === 0 && introTimer >= introDuration),
        secondSkillCd: secondSkillCd, eoCharges: eoCharges, nkOverdrive: nkOverdriveUntil > time,
        parasiteActive: !!(player && player.parasiteUntil > time), terminalCleared: terminalCleared,
        hp: player ? player.hp : 0, maxHp: player ? player.maxHp : 0,
        remainingEnemies: Math.max(0, totalEnemies - kills), totalEnemies: totalEnemies, kills: kills, time: time,
        eventType: eventType, woundRepairPct: woundRepairPct,
        woundTierPct: Math.round(100 * terrain.woundTierMultiplier(woundRepairPct)),
        woundSealed: eventType === 'wound' && !woundOpen, inWoundDanger: !!flow.inWoundDanger,
        carryingAntigen: !!(player && player.hasAntigen), inLymph: !!(player && player.lymphTrip),
        activeBClones: allies.filter(function (ally) { return isAntibodyUnit(ally) && ally.hp > 0; }).length,
        infectedHostCells: tissueCounts.infected, latentHostCells: tissueCounts.latent,
        healthyHostCells: tissueCounts.healthy, totalHostCells: hostCells.length,
        boostCount: appliedBoosts.size,
        phaseText: outcome ? (outcome.won ? '区域净化完成' : '指挥官倒下') :
          terminalCleared ? '绝症反扑 · 第 ' + terminalWave + ' 波' : spectator ? (roam ? '巡逻观战' : '实时观战') :
          introTimer < introDuration ? '入侵实录' : roam ? '自由探索' : terrain.isFullVessel ? '主动脉截击' :
          activeGap ? '组织清剿' : '沿血流前往内皮缝隙',
        envText: player && inVessel && !terrain.isFullVessel ? '血管内 · 顺流加速' : environment[terrain.type],
        inVessel: !!player && inVessel, crossedGap: !!activeGap,
        dashReady: !!player && introTimer >= introDuration && dashCd === 0, dashCd: dashCd,
        flareReady: !!player && introTimer >= introDuration && flareCd === 0, flareCd: flareCd,
        order: order, allyCount: permanentAllies.length, allyTotal: allyTotal,
        bossCount: livingBosses.length,
        bossShield: activeBoss ? activeBoss.shield || 0 : 0,
        bossHp: activeBoss ? activeBoss.hp : 0, bossMaxHp: activeBoss ? activeBoss.max : 0,
        bossName: activeBoss ? ((activeBoss.juvenile ? '幼年' : '') + species[activeBoss.kind].name + (livingBosses.length > 1 ? '（余 ' + livingBosses.length + ' 首领）' : '')) : ''
      };
    }

    function publishHud() {
      nextHud = time + 0.1;
      if (callbacks.onHud) callbacks.onHud(getHud());
    }

    function getSnapshot() {
      function position(cell) {
        return cell ? { x: cell.x, y: cell.y, hp: cell.hp, type: cell.type, source: cell.source, angle: cell.angle } : null;
      }
      return Object.assign(getHud(), {
        player: position(player), allies: allies.map(position),
        camera: { x: cam.x, y: cam.y }, running: running, complete: completed
      });
    }

    function drawNet(net) {
      ctx.save();
      ctx.translate(net.x, net.y);
      ctx.globalAlpha = Math.min(0.78, Math.max(0, net.end - time) * 1.6);
      circle(ctx, 0, 0, net.radius, '#ffe0a61a', '#ffdaa1', 1.6);
      ctx.strokeStyle = '#ffe5b08f';
      ctx.lineWidth = 1.3;
      for (var i = 0; i < 10; i++) {
        var a = i * TAU / 10;
        var b = a + 3 * TAU / 10;
        ctx.beginPath();
        ctx.moveTo(net.radius * Math.cos(a), net.radius * Math.sin(a));
        ctx.quadraticCurveTo(Math.cos(a + time * 2) * 24, Math.sin(b - time * 2) * 24,
          net.radius * Math.cos(b), net.radius * Math.sin(b));
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawCell(cell) {
      ctx.save();
      ctx.translate(cell.x, cell.y);
      if (cell.squeezeBlend > 0.01) {
        var angle = cell.squeezeAngle || 0;
        ctx.rotate(angle);
        ctx.scale(1 + 0.36 * cell.squeezeBlend, 1 - 0.44 * cell.squeezeBlend);
        ctx.rotate(-angle);
      }
      if (cell === player) {
        ctx.save();
        ctx.setLineDash([14, 6]);
        circle(ctx, 0, 0, cell.r + 7, null, '#adfff3d9', 1.6);
        ctx.restore();
      }
      if (cell.buffUntil > time) circle(ctx, 0, 0, cell.r + 4, null, '#a4ffc0b3', 2);
      if (cell.type === 'macrophage') {
        var cargo = cell.cargo || [];
        render.cell(ctx, 0, 0, cell.r, time, cell.angle, cell.motion, cargo.length >= 4, cargo, cell === player,
          { biteTime: cell.biteTime, nucleusX: Math.sin(time * 0.63) * 0.034, nucleusY: Math.cos(time * 0.51) * 0.025 });
      } else if (cell.type === 'bcell' || cell.type === 'plasma') {
        var tint = ctx.createRadialGradient(-4, -5, 1, 0, 0, cell.r);
        tint.addColorStop(0, '#fff3be');
        tint.addColorStop(0.55, '#d8a674');
        tint.addColorStop(1, '#754b6a');
        if (cell.activated || cell.type === 'plasma') circle(ctx, 0, 0, cell.r + 3, null, '#ffd876b3', 1.4);
        if (cell.dividingUntil > time) {
          circle(ctx, 0, 0, cell.r + 5 + 3 * Math.sin(time * 12), null, '#ffec92', 1.5);
        }
        circle(ctx, 0, 0, cell.r, tint, '#ffe7ac', 1.3);
        var cx = -cell.r * 0.27;
        circle(ctx, cx, 0, cell.r * 0.43, '#805884', '#ffc9b0a3');
        for (var i = 0; i < 5; i++) {
          var a = time * 0.78 + i * TAU / 5;
          circle(ctx, Math.cos(a) * cell.r * 0.7, Math.sin(a) * cell.r * 0.7, 1.05, '#ffe9b5');
        }
      } else if (cell.type === 'eosinophil') {
        drawEosinophil(cell);
      } else if (cell.type === 'tcell') {
        circle(ctx, 0, 0, cell.r, '#4c90a9', '#c2f6ff', 1.5);
        circle(ctx, -2, -1, cell.r * 0.51, '#292c66', '#a0d9ff99');
      } else {
        art.hero(ctx, cell.type, 0, 0, cell.r, time);
      }
      if (cell.parasiteUntil > time || cell.parasiteTimer > 0) {
        circle(ctx, 0, 0, cell.r + 5 + 2 * Math.sin(time * 11), null, '#d497ff', 2);
      }
      if (cell.hasAntigen) {
        var orbit = time * 2.4 + (cell.slot || 0);
        drawAntigen(Math.cos(orbit) * (cell.r + 7), -cell.r - 11 + Math.sin(orbit) * 5, 5);
      }
      ctx.restore();
      if (cell !== player) {
        var barW = cell.r * 1.65;
        var barX = cell.x - barW / 2, barY = cell.y - cell.r - 8;
        ctx.fillStyle = '#251927';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 4.5);
        ctx.fillStyle = cell.hp < cell.maxHp * 0.4 ? '#ff8998' : '#a1f4c7';
        ctx.fillRect(barX, barY, barW * cell.hp / cell.maxHp, 2.5);
        circle(ctx, barX - 5, barY + 1, 2.1, cell.def.color);
      }
    }

    function drawEosinophil(cell) {
      var r = cell.r;
      ctx.rotate(cell.angle);
      var tint = ctx.createRadialGradient(-r * 0.28, -r * 0.3, 1, 0, 0, r);
      tint.addColorStop(0, '#ffded8');
      tint.addColorStop(0.55, '#ff8fab');
      tint.addColorStop(1, '#b84675');
      circle(ctx, 0, 0, r, tint, '#ffc1cf', 1.4);
      line(ctx, -r * 0.27, 0, r * 0.27, 0, '#78418d', r * 0.24);
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.ellipse(r * 0.31 * side, 0, r * 0.27, r * 0.36, 0.25 * side, 0, TAU);
        ctx.fillStyle = '#7f4093';
        ctx.fill();
      });
      for (var i = 0; i < 11; i++) {
        var angle = i * TAU / 11;
        var radius = r * (0.72 + 0.04 * Math.sin(time * 4 + i));
        circle(ctx, Math.cos(angle) * radius, Math.sin(angle) * radius, r * 0.095,
          i % 2 ? '#ff6b3a' : '#df394f', '#ffbd86', 0.5);
      }
    }

    function drawAntigen(x, y, r) {
      ctx.save();
      ctx.shadowColor = '#ffd060';
      ctx.shadowBlur = 13;
      circle(ctx, x, y, r + 3, '#ffd06238');
      circle(ctx, x, y, r, '#ffc659', '#fff1ac', 1.2);
      circle(ctx, x - r * 0.23, y - r * 0.25, r * 0.42, '#fff6ca');
      ctx.restore();
    }

    function drawLymph() {
      if (roam) return;
      ctx.save();
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      lymphGates.forEach(function (gate) {
        line(ctx, gate.x, gate.y, node.x, node.y, '#42cd9c32', 9);
        ctx.setLineDash([5, 16]); ctx.lineDashOffset = -time * 38;
        line(ctx, gate.x, gate.y, node.x, node.y, '#87ffba88', 2);
        ctx.setLineDash([]);
        circle(ctx, gate.x, gate.y, 17, '#113e36a0', '#79f8b9', 2);
        ctx.fillStyle = '#92ffbf';
        ctx.fillText('淋', gate.x, gate.y + 5);
      });
      circle(ctx, node.x, node.y, 54, '#20635396', '#9affe2', 2);
      ctx.fillStyle = '#afffd9';
      ctx.fillText('淋巴结', node.x, node.y - 60);
      if (player && player.hasAntigen && !player.lymphTrip) {
        var gate = nearest(player, lymphGates, Infinity);
        var d = toward(player, gate);
        ctx.translate(player.x + d.x * 50, player.y + d.y * 50);
        ctx.rotate(Math.atan2(d.y, d.x));
        line(ctx, -6, -8, 5, 0, '#85ffbb', 4);
        line(ctx, -6, 8, 5, 0, '#85ffbb', 4);
      }
      ctx.restore();
    }

    function drawPortalDwell() {
      if (!portalHover || portalDwell <= 0) return;
      var portal = portalHover;
      ctx.beginPath();
      ctx.arc(portal.x, portal.y, portal.r * 0.83, -Math.PI / 2,
        -Math.PI / 2 + TAU * clamp(portalDwell / 0.65, 0, 1));
      ctx.strokeStyle = '#d3fbff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    function drawEffect(effect) {
      var progress = clamp((time - effect.born) / (effect.end - effect.born), 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      if (effect.kind === 'beam') {
        ctx.shadowColor = '#ab84ff';
        ctx.shadowBlur = 16;
        line(ctx, effect.x, effect.y, effect.endX, effect.endY, '#9373ff', 11 * (1 - progress) + 1);
        line(ctx, effect.x, effect.y, effect.endX, effect.endY, '#a4fff8', 4 * (1 - progress) + 1);
      } else if (effect.kind === 'slash') {
        var halfArc = effect.halfArc || 0.88;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (0.7 + progress * 0.35), effect.angle - halfArc, effect.angle + halfArc);
        ctx.lineWidth = 4 * (1 - progress) + 1;
        ctx.strokeStyle = effect.color;
        ctx.stroke();
      } else {
        var radius = effect.radius * (0.15 + 0.85 * (1 - Math.pow(1 - progress, 2)));
        circle(ctx, effect.x, effect.y, radius, null, effect.color, 3.5 * (1 - progress) + 0.8);
      }
      ctx.restore();
    }

    function drawInvader(e) {
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.kind === 'cancer') {
        var r = e.r;
        for (var k = 0; k < 8; k++) {
          var angle = k * TAU / 8 + time * 0.5;
          circle(ctx, Math.cos(angle) * r * 0.74, Math.sin(angle) * r * 0.74,
            r * (0.38 + 0.08 * Math.cos(time * 5 + k)), '#ab419c', '#ff98dc');
        }
        circle(ctx, 0, 0, r * 0.85, e.hurt ? '#ffc4ff' : '#bc58c9');
        circle(ctx, 0, 0, r * 0.59, '#622369');
        ctx.fillStyle = '#fff0ff'; ctx.textAlign = 'center'; ctx.font = 'bold 12px sans-serif';
        ctx.fillText(String(e.divisions), 0, 4);
        if (e.divisions) {
          ctx.beginPath();
          ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - (e.divideAt - time) / 4, 0, 1));
          ctx.strokeStyle = '#ffa4e9'; ctx.lineWidth = 2; ctx.stroke();
        }
        if (e.contact > 0 && e.contactCell && e.contactCell.state === 'healthy') {
          var cx = e.contactCell.x - e.x, cy = e.contactCell.y - e.y;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(e.contactCell.rx, e.contactCell.ry) + 5, -Math.PI / 2,
            -Math.PI / 2 + TAU * clamp(e.contact / 2, 0, 1));
          ctx.strokeStyle = '#f38eff'; ctx.lineWidth = 3; ctx.stroke();
        }
      } else if (e.kind === 'parasite_egg') {
        var er = e.r;
        var pulse = 1 + 0.06 * Math.sin(time * 6 + e.x);
        if (e.shield > 0) {
          circle(ctx, 0, 0, er + 9, '#73d6ff26', '#8fe6ff', 2.6);
        }
        ctx.save();
        ctx.scale(1.18 * pulse, 0.92 * pulse);
        circle(ctx, 0, 0, er, e.hurt ? '#ffe8ff' : '#9c5296', '#f2b8ff', 2);
        circle(ctx, -3, -2, er * 0.45, '#5b225e');
        ctx.restore();
        var hatchFrac = clamp(1 - (e.hatchAt - time) / 15, 0, 1);
        ctx.beginPath();
        ctx.arc(0, 0, er + 13, -Math.PI / 2, -Math.PI / 2 + TAU * hatchFrac);
        ctx.strokeStyle = '#ffbe7d'; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.font = 'bold 11px sans-serif';
        ctx.fillText(Math.max(0, Math.ceil(e.hatchAt - time)) + 's', 0, 4);
        // Egg HP & Shield bars
        ctx.fillStyle = '#1f1526'; ctx.fillRect(-20, -er - 18, 40, 8);
        ctx.fillStyle = '#73d6ff'; ctx.fillRect(-19, -er - 17, 38 * clamp((e.shield || 0) / (e.maxShield || 1), 0, 1), 3);
        ctx.fillStyle = '#ff8bb3'; ctx.fillRect(-19, -er - 13, 38 * clamp(e.hp / e.max, 0, 1), 3);
      } else {
        var sc = e.juvenile ? 0.7 : 1;
        var aoeR = e.juvenile ? Math.round(94 * 0.7) : 94;
        if (e.shield > 0) circle(ctx, 0, 0, 54 * sc, '#79cfff22', '#9cdeff', 3 * sc);
        if (e.strike) circle(ctx, e.strike.x - e.x, e.strike.y - e.y, e.strike.r || aoeR, '#ff52384d', '#ff9977', 2);
        if (e.juvenile && e.matureAt > time) {
          ctx.beginPath();
          ctx.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - (e.matureAt - time) / 8, 0, 1));
          ctx.strokeStyle = '#ffdd88'; ctx.lineWidth = 3; ctx.stroke();
        }
        ctx.save();
        ctx.rotate(e.angle);
        var segs = e.juvenile ? 7 : 10;
        for (var i = segs - 1; i >= 0; i--) {
          var x = (10 - i * 14) * sc, y = Math.sin((time + introTimer) * 4 - i * 0.65) * i * 2.3 * sc;
          var segR = Math.max(5, (29 - i * 2) * sc);
          circle(ctx, x, y, segR, e.hurt ? '#ffe1c4' : (e.juvenile ? (i % 2 ? '#c46c59' : '#e89668') : (i % 2 ? '#b75447' : '#dc7950')), '#ffc482', 1.6);
          circle(ctx, x, y - 6 * sc, 5 * sc, '#ffca8d77');
        }
        circle(ctx, e.r, 0, 19 * sc, '#752441', '#ffd395', 4 * sc);
        for (var j = 0; j < 10; j++) circle(ctx, e.r + Math.cos(j * TAU / 10) * 13 * sc, Math.sin(j * TAU / 10) * 13 * sc, 3 * sc, '#ffe3b1');
        ctx.restore();
        if (e.juvenile) {
          ctx.fillStyle = '#ffe5b4'; ctx.textAlign = 'center'; ctx.font = 'bold 11px sans-serif';
          ctx.fillText(e.matureAt > time ? ('成长 ' + Math.ceil(e.matureAt - time) + 's') : '幼体', 0, -e.r - 12);
        }
      }
      ctx.restore();
    }

    function drawRadar() {
      var x = 17, y = Math.max(70, viewH - 103), w = 174, h = 86;
      var scaleX = (w - 12) / terrain.width, scaleY = (h - 9) / terrain.height;
      ctx.save();
      ctx.fillStyle = '#101322de';
      ctx.strokeStyle = '#a3ece17d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      ctx.translate(x + 6, y + 4);
      ctx.lineCap = 'round';
      terrain.vessels.forEach(function (vessel) {
        var ax = vessel.x1 * scaleX, ay = vessel.y1 * scaleY;
        var bx = vessel.x2 * scaleX, by = vessel.y2 * scaleY;
        line(ctx, ax, ay, bx, by, '#ad526a', vessel.hw * 2 * scaleY + 2);
        line(ctx, ax, ay, bx, by, '#552c45', vessel.hw * 2 * scaleY);
      });
      terrain.obstacles.forEach(function (solid) {
        line(ctx, solid.ax * scaleX, solid.ay * scaleY, solid.bx * scaleX, solid.by * scaleY, '#dfb0b457', solid.r * scaleY);
      });
      ctx.strokeStyle = '#bad2e947';
      ctx.strokeRect(cam.x * scaleX, cam.y * scaleY, viewW * scaleX, viewH * scaleY);
      terrain.gaps.forEach(function (gap) {
        circle(ctx, gap.x * scaleX, gap.y * scaleY, 3.2, gap === activeGap ? '#aaffdf' : '#fff09e', '#222339');
      });
      enemies.forEach(function (enemy) {
        if (enemy.hp > 0) circle(ctx, enemy.x * scaleX, enemy.y * scaleY,
          enemy.boss || enemy.kind === 'cancer' || enemy.kind === 'parasite_egg' ? 3.2 : 1.6,
          enemy.kind === 'cancer' || enemy.kind === 'parasite_egg' ? '#ff97f3' : enemy.migrating ? '#ffe078' : '#ff6d85');
      });
      allies.forEach(function (ally) {
        circle(ctx, ally.x * scaleX, ally.y * scaleY, 1.9, ally.source === 'garrison' ? '#8df4cf' : '#ffd773');
      });
      alerts.forEach(function (a) {
        circle(ctx, a.x * scaleX, a.y * scaleY, 4 + (time * 8) % 5, null, '#ff9965', 1.6);
      });
      hostCells.forEach(function (c) {
        if (isInfectedCell(c)) circle(ctx, c.x * scaleX, c.y * scaleY, 2.1, '#ed96ff');
      });
      if (!roam) {
        lymphGates.forEach(function (g) { circle(ctx, g.x * scaleX, g.y * scaleY, 1.8, '#6affe1'); });
        circle(ctx, node.x * scaleX, node.y * scaleY, 3.6, '#6affae', '#143d33');
      }
      if (player) circle(ctx, player.x * scaleX, player.y * scaleY, 3.1, '#79fff3', '#122e3b');
      ctx.restore();
    }

    function visible(entity) {
      var margin = entity.kind === 'parasite' ? 150 : entity.r * 2 + 18;
      return entity.x >= cam.x - margin && entity.y >= cam.y - margin &&
        entity.x <= cam.x + viewW + margin && entity.y <= cam.y + viewH + margin;
    }

    function draw() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cssW = Math.max(1, canvas.clientWidth || VIEW_W);
      var cssH = Math.max(1, canvas.clientHeight || VIEW_H);
      var width = Math.max(1, Math.round(cssW * dpr));
      var height = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      // Uniform aspect-preserving viewport so circular cells never stretch on ultrawide or narrow landscape screens
      var aspect = cssW / cssH;
      viewH = VIEW_H;
      viewW = clamp(Math.round(viewH * aspect), 720, Math.min(terrain.width, 1340));
      var scale = width / viewW;
      viewH = height / scale;
      cam.x = clamp(cam.x, 0, Math.max(0, terrain.width - viewW));
      cam.y = clamp(cam.y, 0, Math.max(0, terrain.height - viewH));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.save();
      var shakeX = shakeMag > 0 ? Math.sin(time * 73) * shakeMag : 0;
      var shakeY = shakeMag > 0 ? Math.cos(time * 89) * shakeMag : 0;
      ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
      terrain.drawBackground(ctx, cam.x, cam.y, Math.min(viewW, terrain.width - cam.x),
        Math.min(viewH, terrain.height - cam.y), time + introTimer * Number(!!introText.length), {
          woundRepairPct: woundsRepaired(), woundOpen: woundOpen, showPortals: config.mode === 'free' && !spectator
        });
      drawLymph();
      drawPortalDwell();
      nets.forEach(drawNet);
      antigens.forEach(function (fragment) {
        if (visible(fragment)) drawAntigen(fragment.x, fragment.y, 4.7 + Math.sin(time * 6 + fragment.x) * 0.9);
      });
      orbs.forEach(function (orb) {
        var pulse = 0.5 + Math.sin(time * 7 + orb.x) * 0.5;
        circle(ctx, orb.x, orb.y, 9 + pulse * 4, '#a7ff9d38');
        circle(ctx, orb.x, orb.y, 4 + pulse, '#d9ffb2', '#fff6cb');
      });
      probiotics.forEach(function (unit) {
        if (!visible(unit)) return;
        circle(ctx, unit.x, unit.y, unit.r + 4, null, '#b8fba17d', 1.2);
        render.enemy(ctx, unit, time);
      });
      enemies.forEach(function (enemy) {
        if (enemy.hp <= 0 || !visible(enemy)) return;
        if (enemy.kind === 'cancer' || enemy.kind === 'parasite' || enemy.kind === 'parasite_egg') { drawInvader(enemy); return; }
        if (enemy.migrating) {
          circle(ctx, enemy.x, enemy.y, enemy.r + 5, null, '#ffe078', 1.6);
        }
        if (enemy.kind === 'latent') {
          circle(ctx, enemy.x, enemy.y, enemy.r + 4, null, enemy.hidden ? '#ec9aff' : '#8bf4fd', 1.5);
          ctx.font = 'bold 12px sans-serif';
          ctx.fillStyle = '#ffe2fa';
          ctx.fillText(enemy.load + '/6', enemy.x - 10, enemy.y - enemy.r - 8);
        }
        if (enemy.stunUntil > time) {
          ctx.fillStyle = '#ffed9f';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('✦ ' + (enemy.stunUntil - time).toFixed(1), enemy.x - 14, enemy.y - enemy.r - 8);
        }
        if (enemy.antibodyUntil > time) circle(ctx, enemy.x, enemy.y, enemy.r + 7, '#fddd6e20', '#fddd6e70', 1.3);
        render.enemy(ctx, enemy, time);
      });
      allies.forEach(function (ally) { if (visible(ally)) drawCell(ally); });
      if (player) drawCell(player);
      if (guard) {
        circle(ctx, guard.x, guard.y, guard.r, '#5ca9c4', '#c9f4ff', 1.4);
        circle(ctx, guard.x - 1.5, guard.y, 3, '#594e8f');
      }
      shots.forEach(function (shot) {
        if (shot.kind === 'igg') {
          line(ctx, shot.x, shot.y, shot.x - Math.cos(shot.angle) * 14, shot.y - Math.sin(shot.angle) * 14, 'rgba(255, 222, 128, 0.42)', 2.4);
          render.antibody(ctx, shot.x, shot.y, 5.8, shot.angle, '#ffdd79');
        } else if (shot.kind === 'eosinophil') {
          line(ctx, shot.x, shot.y, shot.x - Math.cos(shot.angle) * 16, shot.y - Math.sin(shot.angle) * 16, 'rgba(255, 118, 72, 0.56)', shot.explosive ? 4.5 : 3);
          circle(ctx, shot.x, shot.y, shot.explosive ? 7.5 : 5.2, '#ff733e', '#ffd8a8', 1.8);
        } else {
          circle(ctx, shot.x, shot.y, 4.2, '#ffe5b7', '#ffb08e');
        }
      });
      bindings.forEach(function (shot) {
        var t = shot.target;
        var a = -Math.PI / 2 + TAU * (time - shot.boundAt) / (shot.readyAt - shot.boundAt);
        render.antibody(ctx, t.x + Math.cos(a) * (t.r + 6), t.y + Math.sin(a) * (t.r + 6), 6, a, '#ffdf85');
      });
      effects.forEach(drawEffect);
      ctx.save();
      particles.forEach(function (particle) {
        ctx.globalAlpha = particle.life / particle.maxLife;
        circle(ctx, particle.x, particle.y, particle.r, particle.color);
      });
      ctx.restore();
      // Floating combat damage & status callouts
      if (floaters.length) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        floaters.forEach(function (f) {
          var q = clamp((time - f.born) / (f.end - f.born), 0, 1);
          ctx.globalAlpha = q < 0.7 ? 1 : (1 - q) / 0.3;
          ctx.font = '800 ' + Math.round(13 * f.scale) + 'px "PingFang SC", sans-serif';
          var fy = f.y - q * 28;
          ctx.strokeStyle = 'rgba(10, 14, 24, 0.88)';
          ctx.lineWidth = 3.2;
          ctx.strokeText(f.text, f.x, fy);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, fy);
        });
        ctx.restore();
      }
      ctx.restore();
      // Screen-space ambient plasma motes + microscope optical vignette + low-HP / emergency pulse
      ctx.save();
      for (var pm = 0; pm < 20; pm++) {
        var px = ((pm * 173 + time * (12 + (pm % 4) * 4) - cam.x * 0.25) % viewW + viewW) % viewW;
        var py = ((pm * 97 + Math.sin(time * 0.9 + pm) * 18 - cam.y * 0.25) % viewH + viewH) % viewH;
        circle(ctx, px, py, 1.2 + (pm % 3) * 0.7, pm % 3 ? 'rgba(205, 250, 246, 0.14)' : 'rgba(255, 224, 172, 0.16)');
      }
      var vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.34, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.68);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(4, 8, 16, 0.44)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);
      if (player && player.hp > 0 && player.hp / player.maxHp < 0.35) {
        var lowPulse = 0.18 + 0.14 * Math.sin(time * 7);
        var lowVig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.25, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.64);
        lowVig.addColorStop(0, 'rgba(255, 40, 75, 0)');
        lowVig.addColorStop(1, 'rgba(255, 36, 78, ' + lowPulse + ')');
        ctx.fillStyle = lowVig;
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (emergencyBoost) {
        ctx.strokeStyle = 'rgba(255, 198, 96, ' + (0.24 + 0.1 * Math.sin(time * 4)) + ')';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, viewW - 4, viewH - 4);
      }
      ctx.restore();
      drawRadar();
      if (introTimer < introDuration && !callbacks.onIntro) {
        var caption = introText[Math.floor(introTimer / introDuration * introText.length)];
        ctx.fillStyle = '#151322dc';
        ctx.fillRect(0, viewH - 53, viewW, 53);
        ctx.font = '700 17px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff2ed';
        ctx.fillText(caption, viewW / 2, viewH - 22, viewW - 48);
      }
    }

    function frame(timestamp) {
      frameId = null;
      if (!running) return;
      if (previous !== null) accumulator += clamp((timestamp - previous) / 1000, 0, 0.1);
      previous = timestamp;
      while (running && accumulator >= STEP) {
        accumulator -= STEP;
        update(STEP);
      }
      if (!destroyed) draw();
      if (running && frameId === null) frameId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (running || destroyed || completed || pendingBoosts) return;
      running = true;
      previous = null;
      accumulator = 0;
      draw();
      publishHud();
      if (introTimer < introDuration && introCaption < 0) notifyIntro(0);
      if (running && frameId === null) frameId = window.requestAnimationFrame(frame);
    }

    function pause(flag) {
      if (flag === false) {
        start();
        return;
      }
      running = false;
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      frameId = null;
      previous = null;
    }

    function settleTerminalRetreat() {
      if (!terminalCleared || completed) return false;
      beginOutcome(true);
      finish();
      return true;
    }

    function destroy() {
      if (destroyed) return;
      pause(true);
      destroyed = true;
      if (introTimer < introDuration) skipIntro();
      if (terminalCleared && !settled) {
        settled = true;
        var result = makeResult(true, time);
        result.retreated = true;
        if (callbacks.onSettle) callbacks.onSettle(result);
      }
    }

    spawnBattle();
    nextReplication /= bodyState.enemyReproMult;
    if (!introText.length) introTimer = introDuration;
    introOrigin = terrain.woundZone || hostCells.find(isInfectedCell) || boss || enemies.find(function (enemy) {
      return !enemy.stray;
    }) || terrain.tissueEntry;
    cam = introTimer < introDuration ? cameraAt(introOrigin) : cameraTarget();
    var initialEnemies = totalEnemies;
    var allyTotal = allies.length;
    return {
      start: start, pause: pause, destroy: destroy, settleTerminalRetreat: settleTerminalRetreat,
      setKeys: setKeys, setPointer: setPointer,
      triggerDash: triggerDash, triggerSecondSkill: triggerSecondSkill, triggerFlare: triggerFlare,
      setSquadOrder: setSquadOrder, applyBoost: applyBoost, joinBattle: joinBattle, skipIntro: skipIntro,
      getHud: getHud, getSnapshot: getSnapshot
    };
  }

  window.TissueBattle = { create: create };
}());
