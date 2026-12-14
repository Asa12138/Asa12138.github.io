(function () {
  'use strict';

  var data = window.BodyWorldData;
  var store = window.FrontierStorage;
  var SAVE_KEY = 'immune-frontier.v1';
  var MAP_W = 780;
  var MAP_H = 560;
  var TAU = Math.PI * 2;
  var OUTBREAK_INTERVAL = 45;
  var BODY_STATE_INTERVAL = 55;
  var NORMAL_BODY_CHANCE = 0.55;
  var temporaryBodyStates = ['fever', 'stayup', 'hypothermia', 'antibiotic', 'adrenaline'];
  var regionIds = Object.keys(data.regions);
  var organIds = Object.keys(data.organs);
  var fieldIds = organIds.filter(function (id) { return !data.organs[id].hq; });
  var state;
  var uidCounter = 0;
  var saveClock = 0;
  var storageError = false;
  var storageBound = false;
  var lastTransform = { scale: 1, offX: 0, offY: 0, cssW: MAP_W, cssH: MAP_H };

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function number(n, fallback) { return Number.isFinite(n) ? n : fallback; }
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + (++uidCounter).toString(36); }

  function freshState() {
    var tissueIntegrity = {}, organHealth = {}, organStatus = {}, emergencyHealth = {}, garrisons = {}, organCaps = {};
    organIds.forEach(function (id) {
      tissueIntegrity[id] = 100;
      organHealth[id] = id === 'skin' ? 92 : 100;
      organStatus[id] = 'normal';
      emergencyHealth[id] = 100;
      garrisons[id] = [];
      organCaps[id] = data.organs[id].baseCap;
    });
    return {
      rev: 1,
      mode: 'story', commander: 'macrophage', xp: 65, dayHours: 8, spawnClock: 0,
      storyCleared: 0, selectedOrgan: 'skin',
      storyTrack: 'normal', storyProgress: { normal: 0, dark: 0 }, selectedChapterId: 'n1_1',
      zoomRegion: null, bodyState: 'normal', bodyStateTimer: 0, reputation: 0, bCellCapBonus: 0,
      tissueIntegrity: tissueIntegrity, organHealth: organHealth, organStatus: organStatus,
      emergencyHealth: emergencyHealth, organCaps: organCaps, garrisons: garrisons,
      squad: [
        { uid: 'starter-neutrophil', type: 'neutrophil', level: 1 },
        { uid: 'starter-macrophage', type: 'macrophage', level: 1 }
      ],
      freeEvents: [], log: []
    };
  }

  function restoreState(raw) {
    var next = freshState();
    if (!raw || typeof raw !== 'object') return next;
    var usedIds = new Set();
    function restoreUnits(list, cap) {
      if (!Array.isArray(list)) return [];
      return list.filter(function (unit) {
        if (!unit || typeof unit.uid !== 'string' || usedIds.has(unit.uid) || !known(data.allyUnits, unit.type)) return false;
        if (cap === 0) return false;
        cap--;
        usedIds.add(unit.uid);
        return true;
      }).map(function (unit) {
        return { uid: unit.uid, type: unit.type, level: clamp(Math.floor(number(unit.level, 1)), 1, 3) };
      });
    }
    next.rev = Math.max(1, Math.floor(number(raw.rev, 1)));
    next.freeStarted = !!raw.freeStarted || raw.mode === 'free' || !!(raw.freeEvents && raw.freeEvents.length);
    next.mode = raw.mode === 'free' ? 'free' : 'story';
    if (known(data.commanders, raw.commander)) next.commander = raw.commander;
    if (known(data.organs, raw.selectedOrgan)) next.selectedOrgan = raw.selectedOrgan;
    next.xp = Math.max(0, Math.floor(number(raw.xp, next.xp)));
    next.dayHours = Math.max(0, number(raw.dayHours, next.dayHours));
    next.spawnClock = clamp(number(raw.spawnClock, 0), 0, OUTBREAK_INTERVAL);
    if (known(data.regions, raw.zoomRegion)) next.zoomRegion = raw.zoomRegion;
    if (known(data.bodyStates, raw.bodyState)) next.bodyState = raw.bodyState;
    next.bodyStateTimer = clamp(number(raw.bodyStateTimer, 0), 0, BODY_STATE_INTERVAL);
    next.reputation = Math.max(0, Math.floor(number(raw.reputation, 0)));
    next.bCellCapBonus = clamp(Math.floor(number(raw.bCellCapBonus, 0)), 0, 2);
    if (known(data.storyTracks, raw.storyTrack)) next.storyTrack = raw.storyTrack;
    Object.keys(data.storyTracks).forEach(function (track) {
      var legacy = track === 'normal' ? number(raw.storyCleared, 0) : 0;
      next.storyProgress[track] = clamp(
        Math.floor(number(raw.storyProgress && raw.storyProgress[track], legacy)), 0, data.storyTracks[track].length);
    });
    next.storyCleared = next.storyProgress.normal;
    var restoredChapter = data.storyTracks[next.storyTrack].find(function (chapter) {
      return chapter.id === raw.selectedChapterId;
    });
    next.selectedChapterId = (restoredChapter || nextMission(next)).id;
    if (Array.isArray(raw.squad)) next.squad = restoreUnits(raw.squad, 5);
    else next.squad.forEach(function (unit) { usedIds.add(unit.uid); });
    organIds.forEach(function (id) {
      next.organHealth[id] = clamp(number(raw.organHealth && raw.organHealth[id], next.organHealth[id]), 0, 100);
      var rawStatus = raw.organStatus && raw.organStatus[id];
      next.organStatus[id] = (rawStatus === 'infected' || rawStatus === 'severe') ? rawStatus : 'normal';
      if (next.organHealth[id] <= 0 && next.organStatus[id] === 'normal') next.organStatus[id] = 'infected';
      next.emergencyHealth[id] = clamp(number(raw.emergencyHealth && raw.emergencyHealth[id], 100), 0, 100);
      if (next.organStatus[id] === 'infected' && next.emergencyHealth[id] <= 0) next.organStatus[id] = 'severe';
      var organ = data.organs[id];
      next.organCaps[id] = clamp(Math.floor(number(raw.organCaps && raw.organCaps[id], organ.baseCap)), organ.baseCap, organ.maxCap);
      next.tissueIntegrity[id] = clamp(number(raw.tissueIntegrity && raw.tissueIntegrity[id], 100), 0, 100);
      next.garrisons[id] = restoreUnits(raw.garrisons && raw.garrisons[id], next.organCaps[id]);
    });
    if (Array.isArray(raw.freeEvents)) {
      raw.freeEvents.forEach(function (event) {
        if (!event || !event.uid || fieldIds.indexOf(event.organ) < 0 || next.freeEvents.length >= 6) return;
        if (next.freeEvents.some(function (other) { return other.organ === event.organ || other.uid === event.uid; })) return;
        var template = data.freeEvents.find(function (item) { return item.id === event.templateId; });
        if (!template) return;
        var restored = makeEvent(template, event.organ, clamp(number(event.spread, 30), 0, 100), event.uid);
        if (next.organStatus[event.organ] !== 'normal' || event.difficulty === 'extreme') {
          restored.difficulty = 'extreme';
          restored.severity = 4;
          restored.xp = Math.max(restored.xp, next.organStatus[event.organ] === 'severe' ? 320 : 260);
        }
        restored.autoFighting = next.garrisons[event.organ].length > 0;
        next.freeEvents.push(restored);
      });
    }
    if (Array.isArray(raw.log)) next.log = raw.log.filter(function (entry) { return typeof entry === 'string'; }).slice(0, 8);
    return next;
  }

  function known(table, key) { return Object.prototype.hasOwnProperty.call(table, key); }

  function save() {
    saveClock = 0;
    try {
      var existing = store.getItem(SAVE_KEY);
      if (existing) {
        try {
          var parsed = JSON.parse(existing);
          if (parsed && Number.isFinite(parsed.rev) && parsed.rev > state.rev) {
            state.rev = parsed.rev;
          }
        } catch (parseErr) {
          /* Ignore corrupted existing payload so valid state or reset can overwrite it cleanly. */
        }
      }
      state.rev = (state.rev || 1) + 1;
      store.setItem(SAVE_KEY, JSON.stringify(state));
      storageError = false;
    } catch (error) {
      storageError = true;
    }
  }

  function init() {
    if (!storageBound && typeof window !== 'undefined' && window.addEventListener) {
      storageBound = true;
      window.addEventListener('storage', function (e) {
        if (e.key !== SAVE_KEY || !e.newValue) return;
        try {
          var incoming = JSON.parse(e.newValue);
          if (incoming && (!state || (incoming.rev || 0) > (state.rev || 0))) {
            state = restoreState(incoming);
          }
        } catch (err) {}
      });
    }
    if (state) return state;
    try { state = restoreState(JSON.parse(store.getItem(SAVE_KEY))); }
    catch (error) { state = freshState(); }
    return state;
  }

  function log(message) {
    state.log.unshift(message);
    state.log.length = Math.min(state.log.length, 8);
  }

  function adjustHealth(id, amount) {
    state.organHealth[id] = clamp(state.organHealth[id] + amount, 0, 100);
  }

  // 1.3 E: Health drain rate per second based on infection/spread %
  // 50%+ -> -1 / 2s (0.5/s); 70%+ -> -1 / 1s (1/s); 90%+ -> -2 / 1s (2/s); 100% -> -5 / 2s (2.5/s)
  function healthDrainRate(spread) {
    if (spread >= 100) return 2.5;
    if (spread >= 90) return 2.0;
    if (spread >= 70) return 1.0;
    if (spread >= 50) return 0.5;
    return 0;
  }

  function getOrganStatus(organId) {
    init();
    return (state.organStatus && state.organStatus[organId]) || 'normal';
  }

  function getOrganDisplayName(organId) {
    var organ = data.organs[organId];
    if (!organ) return '';
    var st = getOrganStatus(organId);
    if (st === 'severe') return organ.short + ' · 严重感染区';
    if (st === 'infected') return organ.short + ' · 感染区';
    return organ.short;
  }

  // 1.3 D: Infected neighbor adds +0.5 difficulty tier; Severe neighbor adds +1.0 difficulty tier
  function getNeighborThreatBonus(organId) {
    init();
    var organ = data.organs[organId];
    if (!organ || !organ.neighbors) return 0;
    var bonus = 0;
    organ.neighbors.forEach(function (nid) {
      var st = state.organStatus[nid];
      if (st === 'severe') bonus += 1.0;
      else if (st === 'infected') bonus += 0.5;
    });
    return Math.min(2.0, Math.round(bonus * 10) / 10);
  }

  // 1.3 D: Must clear all neighboring organs before challenging a Severe Infected Zone (skip other severe neighbors to avoid mutual deadlock)
  function getSevereBlockers(organId) {
    init();
    if (state.organStatus[organId] !== 'severe') return [];
    var organ = data.organs[organId];
    if (!organ || !organ.neighbors) return [];
    return organ.neighbors.filter(function (nid) {
      return !data.organs[nid].hq && !!eventAt(nid) && state.organStatus[nid] !== 'severe';
    });
  }

  // 1.3 C: Base B-cell carry limit (low=1 fixed, mid=2 fixed, high=3+bonus, extreme=4+bonus)
  function getBCellLimit(difficulty) {
    init();
    var tier = data.difficultyTiers[difficulty] || data.difficultyTiers.mid;
    return tier.bCellsFixed ? tier.bCells : tier.bCells + (state.bCellCapBonus || 0);
  }

  function upgradeBCellCap() {
    init();
    var bonus = state.bCellCapBonus || 0;
    if (bonus >= 2) return failure('B 细胞携带上限已满级');
    var cost = bonus === 0 ? 120 : 200;
    if (state.xp < cost) return failure('经验不足');
    state.xp -= cost;
    state.bCellCapBonus = bonus + 1;
    log('高/超高难度 B 细胞携带上限提升至 ' + (3 + state.bCellCapBonus) + ' / ' + (4 + state.bCellCapBonus) + ' 个');
    save();
    return { ok: true, reason: '', bonus: state.bCellCapBonus, cost: cost };
  }

  function ensureOrganEvent(organId, difficulty) {
    var existing = eventAt(organId);
    if (existing) return existing;
    var choices = data.freeEvents.filter(function (t) { return t.organ === organId; });
    var template = choices[0] || data.freeEvents[0];
    var created = makeEvent(template, organId, 100);
    if (difficulty) created.difficulty = difficulty;
    created.autoFighting = state.garrisons[organId].length > 0;
    state.freeEvents.push(created);
    return created;
  }

  function enterInfectedZone(organId, event) {
    state.organHealth[organId] = 0;
    state.organStatus[organId] = 'infected';
    state.emergencyHealth[organId] = 100;
    var ev = event || ensureOrganEvent(organId, 'extreme');
    ev.difficulty = 'extreme';
    ev.severity = 4;
    ev.spread = 100;
    ev.xp = Math.max(ev.xp || 0, 260);
    ev.kind = '感染区 · 超高难度';
    log(data.organs[organId].short + '健康度归零，更名为【感染区】（超高难度）！周边难度 +0.5 档，进驻免疫细胞全属性 +5%');
  }

  function enterSevereZone(organId, event) {
    state.emergencyHealth[organId] = 0;
    state.organStatus[organId] = 'severe';
    var ev = event || ensureOrganEvent(organId, 'extreme');
    ev.difficulty = 'extreme';
    ev.severity = 4;
    ev.spread = 100;
    ev.xp = Math.max(ev.xp || 0, 320);
    ev.kind = '严重感染区 · 超高难度';
    log(data.organs[organId].short + '紧急健康度归零，恶化为【严重感染区】！周边难度 +1 档，须先清扫周边病原！');
    var neighbors = (data.organs[organId].neighbors || []).filter(function (id) {
      return fieldIds.indexOf(id) >= 0;
    });
    var hasDirtyNeighbor = neighbors.some(function (id) { return !!eventAt(id); });
    if (!hasDirtyNeighbor && neighbors.length) {
      var pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      spawnEvent(pick, ev, null, true);
    }
  }

  function copyWaves(waves) {
    return waves.map(function (wave) { return { kind: wave.kind, count: wave.count }; });
  }

  function makeEvent(template, organ, spread, eventId) {
    return {
      uid: eventId || uid('outbreak'), templateId: template.id, organ: organ,
      title: template.title, kind: template.kind, desc: template.desc, severity: template.severity,
      difficulty: template.difficulty, initialLatentCells: template.initialLatentCells || 0,
      eventType: template.eventType, repairSeconds: template.repairSeconds || 0, autoFighting: false,
      spread: spread, xp: template.xp, waves: copyWaves(template.waves), boss: template.boss
    };
  }

  function eventAt(organ) {
    return state.freeEvents.find(function (event) { return event.organ === organ; });
  }

  function spawnEvent(organ, parent, templateId, allowOverflow) {
    var limit = allowOverflow ? 6 : 3;
    if (state.freeEvents.length >= limit) return false;
    var choices = data.freeEvents.filter(function (template) {
      if (templateId) return template.id === templateId && template.organ === organ;
      return organ ? template.organ === organ : !eventAt(template.organ);
    });
    if (!choices.length || (organ && eventAt(organ))) return false;
    var template = choices[Math.floor(Math.random() * choices.length)];
    var event = makeEvent(template, template.organ, parent ? 35 : 26 + Math.random() * 12);
    event.autoFighting = state.garrisons[event.organ].length > 0;
    state.freeEvents.push(event);
    var target = data.organs[event.organ].short;
    log(parent ? data.organs[parent.organ].short + '的感染已蔓延至' + target : target + '出现告警：' + event.title);
    return true;
  }

  // 1.1 L: Pathogen entered the blood vessel in battle and migrated to a neighboring organ
  function onPathogenTransfer(organId) {
    init();
    if (state.mode !== 'free' || !known(data.organs, organId)) return null;
    var neighbors = (data.organs[organId].neighbors || []).filter(function (id) {
      return fieldIds.indexOf(id) >= 0;
    });
    if (!neighbors.length) return null;
    var quiet = neighbors.filter(function (id) { return !eventAt(id); });
    var targetId;
    if (quiet.length && state.freeEvents.length < 4) {
      targetId = quiet[Math.floor(Math.random() * quiet.length)];
      spawnEvent(targetId, { organ: organId }, null, true);
    } else {
      var active = neighbors.filter(function (id) { return !!eventAt(id); });
      targetId = active.length ? active[Math.floor(Math.random() * active.length)] : neighbors[0];
      var ev = eventAt(targetId);
      if (ev) {
        ev.spread = Math.min(100, ev.spread + 10);
        log(data.organs[organId].short + '的病原体经血管流向' + data.organs[targetId].short + '（感染加剧）');
      } else if (spawnEvent(targetId, { organ: organId }, null, true)) {
        // spawned
      }
    }
    save();
    return data.organs[targetId] ? data.organs[targetId].short : null;
  }

  function startSpecial(id) {
    var template = data.freeEvents.find(function (t) { return t.id === id; });
    if (init().mode !== 'free' || !template || !['cancer', 'parasite'].includes(template.eventType)) return false;
    if (!spawnEvent(template.organ, null, id)) return false;
    state.selectedOrgan = template.organ;
    state.zoomRegion = data.organs[template.organ].region;
    save();
    return true;
  }

  function setMode(mode) {
    init();
    if (mode !== 'story' && mode !== 'free') return state;
    state.mode = mode;
    if (mode === 'free' && !state.freeStarted) {
      state.freeStarted = true;
      spawnEvent();
      spawnEvent();
      state.spawnClock = 0;
    }
    save();
    return state;
  }

  function selectOrgan(id) {
    init();
    if (known(data.organs, id)) { state.selectedOrgan = id; save(); }
    return state;
  }

  function setStoryTrack(trackId) {
    init();
    if (!known(data.storyTracks, trackId) || state.storyTrack === trackId) return state;
    state.storyTrack = trackId;
    return selectStoryChapter(nextMission().id);
  }

  function selectStoryChapter(chapterId) {
    init();
    var chapter = data.storyTracks[state.storyTrack].find(function (entry) { return entry.id === chapterId; });
    if (chapter) {
      state.selectedChapterId = chapter.id;
      state.selectedOrgan = chapter.organ;
      save();
    }
    return state;
  }

  function setCommander(id) {
    init();
    if (known(data.commanders, id)) { state.commander = id; save(); }
    return state;
  }

  function setZoomRegion(regionId) {
    init();
    if ((regionId === null || known(data.regions, regionId)) && state.zoomRegion !== regionId) {
      state.zoomRegion = regionId;
      save();
    }
    return state;
  }

  function getOrganCap(organId) {
    init();
    return known(state.organCaps, organId) ? state.organCaps[organId] : 0;
  }

  function upgradeOrganCap(organId) {
    init();
    if (!known(data.organs, organId)) return failure('器官无效');
    var organ = data.organs[organId];
    var cap = getOrganCap(organId);
    if (cap >= organ.maxCap) return failure('已达驻防上限');
    var cost = 90 * (1 + (cap - organ.baseCap) / 2);
    if (state.xp < cost) return failure('经验不足');
    state.xp -= cost;
    state.organCaps[organId] = Math.min(organ.maxCap, cap + 2);
    log(organ.short + '驻防上限提升至 ' + state.organCaps[organId]);
    save();
    return { ok: true, reason: '', cap: state.organCaps[organId], cost: cost };
  }

  function setBodyState(stateId) {
    init();
    if (!known(data.bodyStates, stateId)) return state;
    state.bodyState = stateId;
    state.bodyStateTimer = 0;
    save();
    return state;
  }

  function applyBodyIntervention(stateId, cost) {
    init();
    if (!known(data.bodyStates, stateId) || !Number.isFinite(cost) || cost < 0 || state.xp < cost) return false;
    state.xp -= cost;
    log('已启用体征干预：' + data.bodyStates[stateId].name);
    setBodyState(stateId);
    return true;
  }

  function getAllTroops() {
    init();
    var squad = deploy(state.squad, 'squad');
    var organs = {}, byType = {}, totalCount = 0;
    Object.keys(data.allyUnits).forEach(function (type) { byType[type] = 0; });
    organIds.forEach(function (id) {
      organs[id] = deploy(state.garrisons[id], id);
    });
    var troops = organIds.reduce(function (units, id) { return units.concat(organs[id]); }, squad);
    troops.forEach(function (unit) {
      byType[unit.type]++;
      totalCount++;
    });
    return { squad: squad, organs: organs, totalCount: totalCount, byType: byType };
  }

  function roster(dest) {
    if (dest === 'squad') return state.squad;
    return known(state.garrisons, dest) ? state.garrisons[dest] : null;
  }

  function locateUnit(id) {
    var destinations = ['squad'].concat(organIds);
    for (var i = 0; i < destinations.length; i++) {
      var list = roster(destinations[i]);
      var index = list.findIndex(function (unit) { return unit.uid === id; });
      if (index !== -1) return { list: list, index: index, unit: list[index] };
    }
    return null;
  }

  function destinationName(dest) { return dest === 'squad' ? '随行小队' : data.organs[dest].short; }
  function failure(reason) { return { ok: false, reason: reason, unit: null }; }
  function success(unit) { return { ok: true, reason: '', unit: unit }; }
  function full(list, dest) { return list.length >= (dest === 'squad' ? 5 : getOrganCap(dest)); }

  function recruitUnit(type, dest) {
    init();
    var list = roster(dest);
    var def = known(data.allyUnits, type) && data.allyUnits[type];
    if (!def || !list) return failure('招募类型或部署位置无效');
    if (full(list, dest)) return failure('该位置已满员');
    if (state.xp < def.cost) return failure('经验不足');
    var unit = { uid: uid('cell'), type: type, level: 1 };
    state.xp -= def.cost;
    list.push(unit);
    log('招募' + def.name + '，部署至' + destinationName(dest));
    save();
    return success(unit);
  }

  function upgradeUnit(id) {
    init();
    var found = locateUnit(id);
    if (!found) return failure('未找到该细胞');
    var unit = found.unit;
    var def = data.allyUnits[unit.type];
    if (unit.level >= 3) return failure('已达最高等级');
    var cost = def.upgradeCost * unit.level;
    if (state.xp < cost) return failure('经验不足');
    state.xp -= cost;
    unit.level++;
    log(def.name + '晋升至 Lv.' + unit.level);
    save();
    return success(unit);
  }

  function moveUnit(id, dest) {
    init();
    var found = locateUnit(id);
    var list = roster(dest);
    if (!found || !list) return failure('细胞或部署位置无效');
    if (found.list === list) return success(found.unit);
    if (full(list, dest)) return failure('该位置已满员');
    found.list.splice(found.index, 1);
    list.push(found.unit);
    log(data.allyUnits[found.unit.type].name + '调往' + destinationName(dest));
    save();
    return success(found.unit);
  }

  function nextMission(saveState) {
    var current = saveState || state;
    var track = current.storyTrack;
    var chapters = data.storyTracks[track];
    return chapters[Math.min(current.storyProgress[track], chapters.length - 1)];
  }

  function deploy(units, source) {
    return units.map(function (unit) {
      return { uid: unit.uid, type: unit.type, level: unit.level, source: source };
    });
  }

  function getGarrisonPower(organId) {
    init();
    var list = state.garrisons[organId];
    if (!Array.isArray(list)) return 0;
    return Math.round(list.reduce(function (sum, unit) {
      return sum + data.allyUnits[unit.type].garrisonPower * (1 + (unit.level - 1) * 0.45);
    }, 0));
  }

  function suppressThreshold(event) {
    if (event.difficulty === 'extreme' || state.organStatus[event.organ] !== 'normal') return 9999;
    return event.severity === 1 ? 18 : event.severity * 28;
  }

  function freeDeployment(squad, garrison, organ, difficulty, manualSquad, roam) {
    var local = squad.concat(garrison);
    var tierCap = (data.difficultyTiers[difficulty] || data.difficultyTiers.high).maxSquad;
    if ((difficulty === 'high' || difficulty === 'extreme') && Array.isArray(manualSquad)) {
      return manualSquad.slice(0, tierCap).map(function (unit) { return Object.assign({}, unit); });
    }
    if (roam) return local;
    if (difficulty === 'low') {
      return local.filter(function (unit) { return unit.type === 'neutrophil' || unit.type === 'macrophage'; }).slice(0, 2);
    }
    if (difficulty === 'mid') {
      var nearby = organ.neighbors.reduce(function (list, id) {
        return list.concat(deploy(state.garrisons[id], 'neighbor'));
      }, []);
      local = local.concat(nearby);
      var support = local.filter(function (unit) { return data.allyUnits[unit.type].category === 'support'; });
      var combat = local.filter(function (unit) { return data.allyUnits[unit.type].category === 'combat'; });
      return support.slice(0, 2).concat(combat.slice(0, 3));
    }
    var helpers = organ.neighbors.reduce(function (units, id) {
      return units.concat(deploy(state.garrisons[id], 'neighbor'));
    }, []);
    return local.concat(helpers.slice(0, difficulty === 'extreme' ? 4 : 2)).slice(0, tierCap);
  }

  function getLaunchConfig(organId, opts) {
    init();
    opts = opts || {};
    var effectiveMode = (opts.forceMode === 'story' || opts.forceMode === 'free') ? opts.forceMode : state.mode;
    organId = known(data.organs, organId) ? organId : state.selectedOrgan;
    var squad = deploy(state.squad, 'squad');
    var config = {
      mode: effectiveMode, commanderId: state.commander,
      bodyState: data.bodyStates[state.bodyState] || data.bodyStates.normal,
      difficulty: 'high', spectator: !!opts.spectator, roam: !!opts.roam,
      introText: [], darkParasite: false, terminalMode: false, initialLatentCells: 0
    };
    if (effectiveMode === 'story' && !config.roam) {
      var track = state.storyTrack;
      var chapters = data.storyTracks[track];
      var progress = state.storyProgress[track];
      var activeNext = nextMission();
      var directMission = chapters.find(function (entry) {
        return entry.id === state.selectedChapterId && entry.organ === organId;
      });
      if (!directMission) {
        directMission = activeNext.organ === organId ? activeNext :
          chapters.find(function (entry) { return entry.organ === organId; });
      }
      var noChapterHere = !directMission && !data.organs[organId].hq;
      var mission = directMission || activeNext;
      var locked = noChapterHere || mission.index > progress + 1;
      var replay = !noChapterHere && mission.index <= progress;
      var reward = replay ? Math.round(mission.xpReward * 0.5) : mission.xpReward;
      var reinforcements = mission.freeAllies.map(function (type) { return { type: type, level: 1, source: 'story' }; });
      var garrisonHere = deploy(state.garrisons[mission.organ], 'garrison');
      return Object.assign(config, {
        id: mission.id, title: noChapterHere ? data.organs[organId].short + '（当前剧情无此关）' : mission.title,
        chapter: mission.index, organId: mission.organ,
        track: track, diseaseName: mission.diseaseName, chapterId: mission.id, chapterIndex: mission.index,
        eventType: mission.eventType, repairSeconds: mission.repairSeconds || 0,
        terrain: data.organs[mission.organ].terrain,
        squad: reinforcements.concat(squad, garrisonHere),
        freeAllies: mission.freeAllies.slice(), garrison: garrisonHere,
        waves: copyWaves(mission.waves), boss: mission.boss, xpReward: reward,
        brief: noChapterHere ? '当前剧情线未包含该器官，点击下方按钮可一键跳转至当前可打章节「' + activeNext.title + '」（自由模式下可随时自由进入各个防区）。' : mission.brief,
        objectives: mission.objectives,
        difficulty: mission.difficulty || 'high',
        bCellLimit: getBCellLimit(mission.difficulty || 'high'),
        organStatus: 'normal', emergencyBoost: false, neighborThreat: 0,
        introText: (mission.introText || []).slice(),
        darkParasite: !!mission.darkParasite, terminalMode: !!mission.terminalMode,
        initialLatentCells: mission.initialLatentCells || 0,
        replay: replay,
        kicker: noChapterHere ? '非本线器官' : locked ? '章节未解锁' : replay ? '复战演练 · 50% XP' : '主线剧情 · 首通奖励',
        locked: locked,
        lockedReason: noChapterHere
          ? '当前剧情线无此器官关卡，点此前往「' + activeNext.title + '」'
          : locked ? '请先通关「' + chapters[mission.index - 2].title + '」' : '',
        recommendedChapterId: activeNext.id,
        recommendedOrgan: activeNext.organ,
        isRedirect: !directMission
      });
    }
    var redirectHq = !!data.organs[organId].hq && !config.roam;
    if (redirectHq) organId = (state.freeEvents[0] && state.freeEvents[0].organ) || nextMission().organ;
    var organStatus = getOrganStatus(organId);
    var isCrisis = organStatus === 'infected' || organStatus === 'severe';
    var event = config.roam ? null : (eventAt(organId) || (isCrisis ? ensureOrganEvent(organId, 'extreme') : null));
    var organ = data.organs[organId];
    var routine = data.freeEvents.find(function (entry) { return entry.organ === organId && entry.waves.length; });
    var power = getGarrisonPower(organId);
    var needPower = event ? suppressThreshold(event) : 0;
    var difficulty = isCrisis ? 'extreme' : ((event && event.difficulty) || (routine && routine.difficulty) || config.difficulty);
    var neighborThreat = getNeighborThreatBonus(organId);
    var blockers = config.roam ? [] : getSevereBlockers(organId);
    var locked = blockers.length > 0;
    var lockedReason = locked
      ? '须先清扫周边区域的病原：' + blockers.map(function (bid) { return data.organs[bid].short; }).join('、')
      : '';
    var garrison = deploy(state.garrisons[organId], 'garrison');
    var baseWaves = event ? copyWaves(event.waves) : config.roam || !routine ? [] : routine.waves.slice(0, 2).map(function (wave) {
      return { kind: wave.kind, count: Math.max(2, Math.round(wave.count / 2)) };
    });
    if (isCrisis && !baseWaves.length && routine) {
      baseWaves = copyWaves(routine.waves);
    }
    return Object.assign(config, {
      eventUid: event ? event.uid : null, organId: organId, terrain: organ.terrain, difficulty: difficulty,
      organStatus: organStatus,
      emergencyHealth: state.emergencyHealth[organId],
      emergencyBoost: isCrisis,
      neighborThreat: neighborThreat,
      bCellLimit: getBCellLimit(difficulty),
      maxSquad: (data.difficultyTiers[difficulty] || data.difficultyTiers.mid).maxSquad,
      initialInfectedRatio: isCrisis ? (1 / 3) : 0,
      bossCount: isCrisis ? 2 : (event && event.boss ? 1 : 0),
      initialLatentCells: (event ? event.initialLatentCells : 0) + (!isCrisis && neighborThreat >= 1 ? 1 : 0),
      eventType: event ? event.eventType : 'infection', repairSeconds: event ? event.repairSeconds : 0,
      title: isCrisis
        ? (organ.short + (organStatus === 'severe' ? ' · 严重感染区收复战' : ' · 感染区紧急防卫'))
        : (event ? event.title : organ.short + (config.roam ? ' · 自由探索' : ' · 常规巡逻')),
      kicker: isCrisis ? (organStatus === 'severe' ? '严重感染区 · 超高难度' : '感染区 · 超高难度') : (event ? event.kind : '日常巡防'),
      brief: isCrisis
        ? '区域已被病原彻底占领（超高难度）！开局约 1/3 细胞感染且多首领压境。所有进驻免疫细胞全属性 +5%，可手动调兵 12 人！'
        : (event ? event.desc : config.roam ? '沿局部血流探索组织与血管。' : '沿局部血流巡查，协同驻防细胞清除散在目标。'),
      waves: baseWaves,
      boss: event ? event.boss : (isCrisis ? 'boss' : null),
      xpReward: event ? event.xp : config.roam ? 0 : 45,
      squad: freeDeployment(squad, garrison, organ, difficulty, opts.manualSquad, config.roam), garrison: garrison,
      locked: locked, lockedReason: lockedReason, severeBlockers: blockers, isRedirect: redirectHq,
      garrisonPower: power, suppressThreshold: needPower
    });
  }

  function tickLivingBody(dt, lockedOrganId) {
    init();
    if (state.mode !== 'free' || !Number.isFinite(dt) || dt <= 0) return false;
    state.dayHours += dt * 0.45;
    var eventsChanged = false;
    state.bodyStateTimer += dt;
    if (state.bodyStateTimer >= BODY_STATE_INTERVAL) {
      state.bodyStateTimer %= BODY_STATE_INTERVAL;
      var roll = Math.random();
      var nextBodyState = roll < NORMAL_BODY_CHANCE ? 'normal' :
        temporaryBodyStates[Math.floor((roll - NORMAL_BODY_CHANCE) / (1 - NORMAL_BODY_CHANCE) * temporaryBodyStates.length)];
      if (nextBodyState !== state.bodyState) {
        state.bodyState = nextBodyState;
        log('全身体征变化：' + data.bodyStates[nextBodyState].name);
        eventsChanged = true;
      }
    }
    organIds.forEach(function (id) {
      if (id === lockedOrganId || eventAt(id) || state.organStatus[id] !== 'normal') return;
      adjustHealth(id, dt * 0.45);
      if (known(state.tissueIntegrity, id)) state.tissueIntegrity[id] = Math.min(100, state.tissueIntegrity[id] + dt * 1.6);
    });
    state.freeEvents.slice().forEach(function (event) {
      // Never auto-clear or mutate the organ the player is actively fighting inside!
      if (lockedOrganId && event.organ === lockedOrganId) return;
      var power = getGarrisonPower(event.organ);
      var status = state.organStatus[event.organ] || 'normal';
      if (event.autoFighting !== (power > 0)) eventsChanged = true;
      event.autoFighting = power > 0;

      if (status === 'normal' && power >= suppressThreshold(event)) {
        event.spread = Math.max(0, event.spread - dt * (4 + power * 0.08));
        if (event.spread === 0) {
          state.freeEvents.splice(state.freeEvents.indexOf(event), 1);
          var bonus = Math.round(event.xp * 0.6);
          state.xp += bonus;
          state.reputation += event.severity;
          adjustHealth(event.organ, 8);
          log(data.organs[event.organ].short + '驻防队清除了' + event.title + '，+' + bonus + ' XP');
          eventsChanged = true;
        }
        return;
      }

      var neighborThreat = getNeighborThreatBonus(event.organ);
      var rate = (data.difficultyTiers[event.difficulty] || data.difficultyTiers.mid).spreadRate *
        Math.min(3, event.severity) * (1 + neighborThreat * 0.25) *
        Math.max(0.35, 1 - power / (Math.max(1, event.severity) * 36));
      event.spread = Math.min(100, event.spread + dt * rate);

      // 1.3 E: Tiered health drain (50%: 0.5/s, 70%: 1/s, 90%: 2/s, 100%: 2.5/s)
      var drain = healthDrainRate(event.spread);
      if (status === 'normal') {
        if (drain > 0) {
          adjustHealth(event.organ, -drain * dt);
          if (state.organHealth[event.organ] <= 0) {
            enterInfectedZone(event.organ, event);
            eventsChanged = true;
            return;
          }
        }
      } else if (status === 'infected') {
        var garrisonSlow = Math.max(0.45, 1 - power / 150);
        if (drain > 0) {
          state.emergencyHealth[event.organ] = clamp(state.emergencyHealth[event.organ] - drain * dt * garrisonSlow, 0, 100);
          if (state.emergencyHealth[event.organ] <= 0) {
            enterSevereZone(event.organ, event);
            eventsChanged = true;
            return;
          }
        }
      }

      if (event.spread >= 95 && state.freeEvents.length < 3) {
        var neighbors = data.organs[event.organ].neighbors.filter(function (id) {
          return fieldIds.indexOf(id) >= 0 && id !== lockedOrganId && !eventAt(id);
        });
        var neighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
        if (neighbor && spawnEvent(neighbor, event)) {
          if (status === 'normal') event.spread = 60;
          eventsChanged = true;
        }
      }
    });
    state.spawnClock = (state.spawnClock || 0) + dt;
    if (state.spawnClock >= OUTBREAK_INTERVAL && state.freeEvents.length < 3) {
      state.spawnClock %= OUTBREAK_INTERVAL;
      // Avoid spawning a new outbreak on the organ the player is currently patrolling
      var quietChoices = data.freeEvents.filter(function (t) { return t.organ !== lockedOrganId && !eventAt(t.organ); });
      if (quietChoices.length) {
        var picked = quietChoices[Math.floor(Math.random() * quietChoices.length)];
        if (spawnEvent(picked.organ)) eventsChanged = true;
      }
    }
    saveClock += dt;
    if (eventsChanged || saveClock >= 1) save();
    return eventsChanged;
  }

  function recordPartialDamage(organId, tissueIntegrityPct) {
    init();
    if (known(state.tissueIntegrity, organId) && Number.isFinite(tissueIntegrityPct) && tissueIntegrityPct < 100) {
      state.tissueIntegrity[organId] = clamp(state.tissueIntegrity[organId] * (clamp(tissueIntegrityPct, 0, 100) / 100), 15, 100);
      save();
    }
  }

  function getActiveAlerts() {
    init();
    if (state.mode !== 'free') return [];
    return state.freeEvents.map(function (event) {
      var count = state.garrisons[event.organ].length;
      return {
        uid: event.uid, organId: event.organ, organShort: data.organs[event.organ].short,
        title: event.title, eventType: event.eventType, spread: event.spread, severity: event.severity,
        autoFighting: count > 0, garrisonCount: count
      };
    });
  }

  function onBattleComplete(result) {
    init();
    var mission = result.mission || {};
    if (mission.roam) return state;
    var organId = result.organId || mission.organId;
    var mode = mission.mode || state.mode;
    var award = Math.max(0, Math.round(number(result.xpEarned, 0)));
    var advanced = false;
    var trackCompleted = false;

    // Idempotent check for Free Mode event settlements (prevent double XP if event already cleared)
    if (result.won && mode === 'free' && mission.eventUid) {
      var stillActive = state.freeEvents.some(function (ev) { return ev.uid === mission.eventUid; });
      if (!stillActive) award = 0;
    }

    state.xp += award;
    if (result.won && award > 0) state.reputation += 1;
    result.xpEarned = award;
    if (known(data.organs, organId)) {
      var prevStatus = state.organStatus[organId] || 'normal';
      if (result.won) {
        if (prevStatus !== 'normal') {
          state.organStatus[organId] = 'normal';
          state.organHealth[organId] = Math.max(state.organHealth[organId], 45);
          state.emergencyHealth[organId] = 100;
          log(data.organs[organId].short + '已收复净化，脱离危机状态！');
        } else {
          adjustHealth(organId, 18);
        }
      } else if (mode === 'free') {
        if (prevStatus === 'normal') {
          adjustHealth(organId, -10);
          if (state.organHealth[organId] <= 0) enterInfectedZone(organId, eventAt(organId));
        } else if (prevStatus === 'infected') {
          state.emergencyHealth[organId] = clamp(state.emergencyHealth[organId] - 20, 0, 100);
          if (state.emergencyHealth[organId] <= 0) enterSevereZone(organId, eventAt(organId));
        }
      } else {
        adjustHealth(organId, -10);
      }
    }
    if (!result.retreated && known(state.tissueIntegrity, organId) && Number.isFinite(result.tissueIntegrityPct)) {
      state.tissueIntegrity[organId] = clamp(state.tissueIntegrity[organId] * (clamp(result.tissueIntegrityPct, 0, 100) / 100), 15, 100);
    }
    if (result.won && mode === 'story') {
      var track = known(data.storyTracks, mission.track) ? mission.track : 'normal';
      var list = data.storyTracks[track];
      var frontier = list[state.storyProgress[track]];
      var atFrontier = frontier && (mission.chapterId ? mission.chapterId === frontier.id :
        (mission.chapterIndex || mission.chapter) === frontier.index);
      if (atFrontier) {
        state.storyProgress[track]++;
        state.storyCleared = state.storyProgress.normal;
        advanced = true;
        trackCompleted = state.storyProgress[track] >= list.length;
        if (track === state.storyTrack) {
          var next = nextMission();
          state.selectedChapterId = next.id;
          state.selectedOrgan = next.organ;
        }
      }
    } else if (result.won && mode === 'free') {
      state.freeEvents = state.freeEvents.filter(function (event) {
        return mission.eventUid === undefined ? event.organ !== organId : event.uid !== mission.eventUid;
      });
      if (!state.freeEvents.length) state.spawnClock = 0;
    }
    result.advancedStory = advanced;
    result.trackCompleted = trackCompleted;
    if (mission.title) log((result.won ? '作战胜利：' : '防线受损：') + mission.title);
    save();
    return state;
  }

  function resetSave() {
    state = freshState();
    save();
    return state;
  }

  function circle(ctx, x, y, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1; ctx.stroke(); }
  }

  function drawOrganEmblem(ctx, id, x, y, color) {
    ctx.save();
    ctx.translate(x, y - 4);
    ctx.strokeStyle = color;
    ctx.fillStyle = color + '36';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (id === 'heart') {
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-9, 1, -10, -7, -4, -7);
      ctx.bezierCurveTo(-1, -7, 0, -4, 0, -4);
      ctx.bezierCurveTo(0, -4, 1, -7, 4, -7);
      ctx.bezierCurveTo(10, -7, 9, 1, 0, 6);
      ctx.fill(); ctx.stroke();
    } else if (id === 'lung') {
      ctx.moveTo(-2, -7); ctx.bezierCurveTo(-9, -6, -10, 4, -5, 6); ctx.bezierCurveTo(-2, 6, -1, 1, -2, -7);
      ctx.moveTo(2, -7); ctx.bezierCurveTo(9, -6, 10, 4, 5, 6); ctx.bezierCurveTo(2, 6, 1, 1, 2, -7);
      ctx.fill(); ctx.stroke();
    } else if (id === 'trachea') {
      ctx.moveTo(-3, -7); ctx.lineTo(-3, 3); ctx.lineTo(-7, 7);
      ctx.moveTo(3, -7); ctx.lineTo(3, 3); ctx.lineTo(7, 7);
      ctx.moveTo(-3, -4); ctx.lineTo(3, -4); ctx.moveTo(-3, -1); ctx.lineTo(3, -1); ctx.moveTo(-3, 2); ctx.lineTo(3, 2);
      ctx.stroke();
    } else if (id === 'liver') {
      ctx.moveTo(-8, 1); ctx.bezierCurveTo(-7, -6, 5, -7, 9, -2); ctx.bezierCurveTo(6, 3, -2, 5, -8, 1);
      ctx.fill(); ctx.stroke();
    } else if (id === 'stomach') {
      ctx.moveTo(-2, -7); ctx.bezierCurveTo(7, -6, 9, 5, 1, 6); ctx.bezierCurveTo(-7, 7, -8, -1, -2, -2);
      ctx.fill(); ctx.stroke();
    } else if (id === 'kidney') {
      ctx.moveTo(-2, -6); ctx.bezierCurveTo(-9, -6, -9, 6, -2, 6); ctx.bezierCurveTo(3, 6, 4, 2, 1, 0); ctx.bezierCurveTo(4, -2, 3, -6, -2, -6);
      ctx.fill(); ctx.stroke();
    } else if (id === 'gut') {
      ctx.moveTo(-7, -4); ctx.bezierCurveTo(-7, -7, 7, -7, 7, -3); ctx.bezierCurveTo(7, 0, -7, 0, -7, 3); ctx.bezierCurveTo(-7, 6, 7, 6, 7, 4);
      ctx.stroke();
    } else if (id === 'muscle') {
      ctx.moveTo(-8, 4); ctx.quadraticCurveTo(0, -6, 8, -4); ctx.quadraticCurveTo(0, 6, -8, 4);
      ctx.fill(); ctx.stroke();
    } else if (id === 'skin') {
      ctx.moveTo(-8, -3); ctx.quadraticCurveTo(-4, -6, 0, -3); ctx.quadraticCurveTo(4, 0, 8, -3);
      ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-4, -1, 0, 2); ctx.quadraticCurveTo(4, 5, 8, 2);
      ctx.stroke();
    } else if (id === 'marrow') {
      for (var k = 0; k < 6; k++) {
        var a = k * TAU / 6 - Math.PI / 6;
        if (k === 0) ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
        else ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      circle(ctx, 0, 0, 2.3, color);
    } else {
      ctx.moveTo(-8, 3); ctx.quadraticCurveTo(-1, 3, 2, -2); ctx.lineTo(7, -6);
      ctx.moveTo(-1, 2); ctx.lineTo(7, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function bodySilhouette(ctx, time) {
    var beat = 0.5 + 0.5 * Math.sin((time || 0) * 3.8);
    // Volumetric internal organ warmth aura behind silhouette
    var chestAura = ctx.createRadialGradient(392, 188, 6, 392, 188, 92);
    chestAura.addColorStop(0, 'rgba(92, 224, 232, 0.24)');
    chestAura.addColorStop(0.55, 'rgba(54, 148, 178, 0.08)');
    chestAura.addColorStop(1, 'rgba(54, 148, 178, 0)');
    circle(ctx, 392, 188, 92, chestAura);

    var heartAura = ctx.createRadialGradient(432, 196, 4, 432, 196, 38 + beat * 8);
    heartAura.addColorStop(0, 'rgba(255, 88, 134, ' + (0.28 + beat * 0.16) + ')');
    heartAura.addColorStop(1, 'rgba(255, 88, 134, 0)');
    circle(ctx, 432, 196, 38 + beat * 8, heartAura);

    var abdAura = ctx.createRadialGradient(392, 330, 8, 392, 330, 96);
    abdAura.addColorStop(0, 'rgba(130, 226, 178, 0.18)');
    abdAura.addColorStop(1, 'rgba(130, 226, 178, 0)');
    circle(ctx, 392, 330, 96, abdAura);

    var tint = ctx.createLinearGradient(185, 60, 592, 480);
    tint.addColorStop(0, 'rgba(84,218,226,.24)');
    tint.addColorStop(0.45, 'rgba(92,168,208,.22)');
    tint.addColorStop(1, 'rgba(218,86,126,.25)');
    ctx.fillStyle = tint;
    ctx.strokeStyle = 'rgba(154,238,236,.44)';
    ctx.lineWidth = 1.8;
    ctx.shadowColor = 'rgba(94, 242, 214, 0.28)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(367, 117);
    ctx.bezierCurveTo(345, 106, 337, 80, 350, 59);
    ctx.bezierCurveTo(364, 34, 411, 32, 430, 55);
    ctx.bezierCurveTo(446, 79, 439, 105, 415, 120);
    ctx.lineTo(419, 134);
    ctx.bezierCurveTo(447, 135, 475, 151, 498, 171);
    ctx.bezierCurveTo(530, 192, 547, 223, 582, 235);
    ctx.bezierCurveTo(617, 246, 618, 265, 594, 275);
    ctx.bezierCurveTo(549, 272, 508, 239, 467, 213);
    ctx.bezierCurveTo(464, 247, 452, 265, 459, 291);
    ctx.bezierCurveTo(501, 310, 550, 328, 582, 367);
    ctx.bezierCurveTo(608, 399, 615, 460, 638, 490);
    ctx.bezierCurveTo(658, 513, 617, 524, 600, 501);
    ctx.bezierCurveTo(571, 473, 567, 433, 538, 406);
    ctx.bezierCurveTo(507, 384, 460, 381, 414, 354);
    ctx.bezierCurveTo(391, 379, 350, 396, 323, 415);
    ctx.bezierCurveTo(288, 439, 272, 480, 248, 503);
    ctx.bezierCurveTo(230, 523, 189, 510, 211, 492);
    ctx.bezierCurveTo(238, 463, 250, 412, 286, 378);
    ctx.bezierCurveTo(310, 351, 333, 327, 341, 300);
    ctx.bezierCurveTo(340, 268, 314, 245, 316, 213);
    ctx.bezierCurveTo(270, 231, 247, 266, 199, 276);
    ctx.bezierCurveTo(176, 280, 159, 264, 176, 246);
    ctx.bezierCurveTo(198, 230, 236, 225, 262, 201);
    ctx.bezierCurveTo(296, 174, 321, 143, 364, 135);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.clip();
    // Subtle bioluminescent ribcage & spine
    ctx.strokeStyle = 'rgba(176,232,242,.24)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 6; i++) {
      var y = 159 + i * 17;
      ctx.beginPath();
      ctx.moveTo(387, y);
      ctx.bezierCurveTo(330, y - 29, 302, y + 12, 373, y + 25);
      ctx.moveTo(390, y);
      ctx.bezierCurveTo(442, y - 29, 470, y + 12, 403, y + 25);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,240,236,.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(389, 119);
    ctx.bezierCurveTo(382, 193, 396, 246, 393, 322);
    ctx.stroke();
    for (var v = 0; v < 9; v++) {
      circle(ctx, 389 + Math.sin(v * 0.7) * 2.5, 135 + v * 21, 2.2, 'rgba(195,250,248,0.42)');
    }
    ctx.restore();
  }

  function drawCirculation(ctx, time, region) {
    ctx.lineCap = 'round';
    data.vascularLinks.forEach(function (link, index) {
      var start = data.organs[link[0]], end = data.organs[link[1]];
      if (region && (start.region !== region.id || end.region !== region.id)) return;
      var a = region ? { x: start.zx, y: start.zy } : start;
      var b = region ? { x: end.zx, y: end.zy } : end;
      var dx = b.x - a.x, dy = b.y - a.y;
      var bend = (index % 2 ? -1 : 1) * 0.22;
      var cx = (a.x + b.x) / 2 - dy * bend;
      var cy = (a.y + b.y) / 2 + dx * bend;
      for (var vein = 0; vein <= 1; vein++) {
        var offset = vein ? 7 : -3;
        var ink = vein ? '#a79bff' : '#ff8b9d';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cx, cy + offset * 4, b.x, b.y);
        ctx.strokeStyle = vein ? 'rgba(115,109,218,.41)' : 'rgba(234,89,111,.48)';
        ctx.lineWidth = vein ? 3.5 : 5;
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        var t = (time * (vein ? 0.23 : 0.32) + index * 0.17) % 1;
        if (vein) t = 1 - t;
        var m = 1 - t;
        var px = m * m * a.x + 2 * m * t * cx + t * t * b.x;
        var py = m * m * a.y + 2 * m * t * (cy + offset * 4) + t * t * b.y;
        ctx.shadowColor = ink;
        ctx.shadowBlur = 9;
        circle(ctx, px, py, vein ? 2 : 2.7, ink);
        ctx.shadowBlur = 0;
      }
    });
  }

  function drawNode(ctx, organ, time, hovered, mission) {
    var x = organ.zx, y = organ.zy;
    var selected = state.selectedOrgan === organ.id;
    var event = state.mode === 'free' ? eventAt(organ.id) : null;
    var status = state.mode === 'free' ? (state.organStatus[organ.id] || 'normal') : 'normal';
    var threat = state.mode === 'free' ? getNeighborThreatBonus(organ.id) : 0;
    var blockers = state.mode === 'free' ? getSevereBlockers(organ.id) : [];
    var warning = event || status !== 'normal' || (mission && mission.organ === organ.id);
    var pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
    var radius = organ.hq ? 24 : 21;
    var glow = ctx.createRadialGradient(x, y, 0, x, y, radius + 27);
    var ringColor = status === 'severe' ? '#ff2a78' : status === 'infected' ? '#ff5964' : organ.color;
    glow.addColorStop(0, ringColor + '87');
    glow.addColorStop(0.6, ringColor + '39');
    glow.addColorStop(1, ringColor + '00');
    circle(ctx, x, y, radius + 27, glow);
    if (organ.hq) circle(ctx, x, y, radius + 7 + pulse * 8, null, '#ffd16655');
    if (warning) circle(ctx, x, y, radius + 9 + pulse * 7, null,
      status === 'severe' ? 'rgba(255,42,120,' + (0.48 + pulse * 0.5) + ')' : 'rgba(255,84,119,' + (0.35 + pulse * 0.5) + ')',
      status !== 'normal' ? 2.6 : 2);
    if (selected || hovered) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 0.9);
      ctx.setLineDash([7, 5]);
      circle(ctx, 0, 0, radius + 11, null, selected ? '#8effeb' : '#ffffffaa', selected ? 2.2 : 1.5);
      ctx.restore();
    }
    var nodeFill = ctx.createRadialGradient(x - 6, y - 7, 2, x, y, radius);
    if (status === 'severe') { nodeFill.addColorStop(0, '#5a1638'); nodeFill.addColorStop(1, '#240717'); }
    else if (status === 'infected') { nodeFill.addColorStop(0, '#5a2232'); nodeFill.addColorStop(1, '#240c16'); }
    else { nodeFill.addColorStop(0, '#1c3954'); nodeFill.addColorStop(1, '#0b1829'); }
    circle(ctx, x, y, radius, nodeFill, ringColor, 2);
    // Subtle glass specular arc on top of lens
    ctx.beginPath();
    ctx.arc(x, y, radius - 3, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = 'rgba(230, 255, 252, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawOrganEmblem(ctx, organ.id, x, y, status === 'severe' ? '#ff9cc8' : status === 'infected' ? '#ffbe7d' : organ.color);
    var hpArcPct = status === 'infected' ? (state.emergencyHealth[organ.id] / 100) :
      status === 'severe' ? 0 : (state.organHealth[organ.id] / 100);
    if (hpArcPct > 0) {
      ctx.beginPath();
      ctx.arc(x, y, radius + 3.5, -Math.PI / 2, -Math.PI / 2 + TAU * hpArcPct);
      ctx.strokeStyle = status === 'infected' ? '#ffae42' : state.organHealth[organ.id] < 50 ? '#ff8294' : '#7ef9da';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    var integrity = state.tissueIntegrity[organ.id];
    if (integrity < 100) {
      ctx.beginPath();
      ctx.arc(x, y, radius - 5, -Math.PI / 2, -Math.PI / 2 + TAU * integrity / 100);
      ctx.strokeStyle = '#ffc782';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    (state.garrisons[organ.id] || []).forEach(function (unit, index, list) {
      var angle = time * 0.9 + index * TAU / list.length;
      circle(ctx, x + Math.cos(angle) * 30, y + Math.sin(angle) * 30,
        3.1 + unit.level * 0.45, data.allyUnits[unit.type].color, '#121d2e', 1.2);
    });
    ctx.fillStyle = status === 'severe' ? '#ff8ec2' : status === 'infected' ? '#ffd080' : organ.hq ? '#ffe0a6' : '#dff7f4';
    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(status === 'severe' ? '失守' : status === 'infected' ? ('急' + Math.round(state.emergencyHealth[organ.id]) + '%') : (Math.round(state.organHealth[organ.id]) + '%'), x, y + 11);
    ctx.font = (selected ? '700' : '600') + ' 13.5px "PingFang SC", system-ui, sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#101726';
    ctx.lineWidth = 4;
    var labelText = status === 'severe' ? (organ.short + '·严重感染区') : status === 'infected' ? (organ.short + '·感染区') : organ.short;
    ctx.strokeText(labelText, x, y + 38);
    ctx.fillStyle = status === 'severe' ? '#ff9cc6' : status === 'infected' ? '#ffc299' : selected ? '#ecfff9' : '#d8e9ed';
    ctx.fillText(labelText, x, y + 38);
    if (status === 'infected') {
      // Emergency Health Bar directly below infected zone node
      ctx.fillStyle = '#3c1724';
      ctx.fillRect(x - 28, y + 48, 56, 5);
      ctx.fillStyle = '#ffae42';
      ctx.fillRect(x - 28, y + 48, 56 * state.emergencyHealth[organ.id] / 100, 5);
      drawAlert(ctx, x + radius + 11, y - 35, event && event.autoFighting, '感染区');
    } else if (status === 'severe') {
      drawAlert(ctx, x + radius + 11, y - 35, false, blockers.length ? '需清周边' : '严重感染');
    } else if (event) {
      ctx.fillStyle = '#352134';
      ctx.fillRect(x - 24, y + 50, 48, 4);
      ctx.fillStyle = '#ff6b86';
      ctx.fillRect(x - 24, y + 50, 48 * event.spread / 100, 4);
      drawAlert(ctx, x + radius + 11, y - 35, event.autoFighting);
    }
    if (threat > 0 && status === 'normal') {
      drawAlert(ctx, x - radius - 78, y - 35, false, '+' + threat + '档');
    }
    ctx.font = '600 11px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = blockers.length ? '#ff9bb4' : '#c1d6e0';
    ctx.textAlign = 'center';
    ctx.fillText(blockers.length ? '先清扫周边区域' : event ? '点击观战 / 进入' : organ.hq ? '点击查看驻防' : '点击进入', x, y + 64);
  }

  function drawAlert(ctx, x, y, fighting, customLabel) {
    ctx.save();
    ctx.font = '700 11.5px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var text = customLabel || (fighting ? '交战中' : '感染告警');
    ctx.fillStyle = customLabel === '严重感染' || customLabel === '需清周边' ? '#6b123a' : '#5d2036';
    ctx.strokeStyle = customLabel === '感染区' ? '#ffae42' : '#ff7793';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, 70, 23, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe0e7';
    ctx.fillText(text, x + 35, y + 12);
    ctx.restore();
  }

  function drawRegion(ctx, region, time, hovered) {
    var x = region.x, y = region.y, r = region.r;
    var outbreaks = state.mode === 'free' ? region.organs.map(eventAt).filter(Boolean) : [];
    var selected = data.organs[state.selectedOrgan].region === region.id;
    var pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + x);
    var color = outbreaks.length ? '#ff7793' : region.color;
    var glow = ctx.createRadialGradient(x, y, 5, x, y, r + 18);
    glow.addColorStop(0, color + (hovered ? '55' : '32'));
    glow.addColorStop(0.75, color + (hovered ? '38' : '16'));
    glow.addColorStop(1, color + '00');
    circle(ctx, x, y, r + 18, glow);
    circle(ctx, x, y, r, null, color + (hovered ? 'f4' : selected ? 'c2' : '7a'), hovered ? 2.4 : 1.5);
    // Rotating bio-scanner dashed outer arc
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * (hovered ? 0.55 : 0.22) + x * 0.01);
    ctx.setLineDash([12, 10]);
    circle(ctx, 0, 0, r + 6, null, color + (hovered ? 'cc' : '46'), hovered ? 1.8 : 1.1);
    ctx.restore();
    if (outbreaks.length) {
      circle(ctx, x, y, r + 4 + pulse * 6, null, '#ff6a8d68', 1.8);
      var badgeX = region.id === 'periphery' ? x - r - 18 : x + r + 12;
      var hasSevere = region.organs.some(function (oid) { return state.organStatus[oid] === 'severe'; });
      var hasInfected = region.organs.some(function (oid) { return state.organStatus[oid] === 'infected'; });
      drawAlert(ctx, badgeX, y + (region.id === 'chest' ? -30 : 23), outbreaks.some(function (event) {
        return event.autoFighting;
      }), hasSevere ? '严重感染' : hasInfected ? '感染区' : null);
    }
    ctx.save();
    ctx.font = '800 15.5px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var pillW = Math.max(66, region.short.length * 16 + 18);
    ctx.fillStyle = hovered ? 'rgba(20, 68, 82, 0.92)' : 'rgba(10, 22, 36, 0.84)';
    ctx.strokeStyle = color + (hovered ? 'dd' : '88');
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - pillW * 0.5, y + r - 23, pillW, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#effcff';
    ctx.fillText(region.short, x, y + r - 12);
    ctx.restore();
  }

  function anatomyPath(ctx, fill, stroke, width, draw) {
    ctx.beginPath();
    draw();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawRegionAnatomy(ctx, region) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (region.id === 'chest') {
      for (var side of [-1, 1]) {
        ctx.save();
        ctx.translate(390, 0);
        ctx.scale(side, 1);
        anatomyPath(ctx, '#65a6c44c', '#9abfd08d', 2, function () {
          ctx.moveTo(26, 172);
          ctx.bezierCurveTo(77, 97, 172, 152, 212, 304);
          ctx.bezierCurveTo(232, 379, 165, 412, 65, 385);
          ctx.bezierCurveTo(23, 371, 26, 305, 49, 275);
          ctx.bezierCurveTo(73, 239, 41, 211, 26, 172);
        });
        for (var i = 0; i < 6; i++) {
          var y = 146 + i * 37;
          anatomyPath(ctx, null, '#b9cde05c', 3.5, function () {
            ctx.moveTo(10, y);
            ctx.bezierCurveTo(104, y - 56, 229, y - 20, 228, y + 58);
          });
        }
        ctx.restore();
      }
      anatomyPath(ctx, null, '#94d9e98a', 22, function () {
        ctx.moveTo(398, 103);
        ctx.lineTo(398, 205);
        ctx.quadraticCurveTo(360, 210, 319, 274);
        ctx.moveTo(398, 205);
        ctx.quadraticCurveTo(445, 215, 480, 278);
      });
      anatomyPath(ctx, '#d45d8566', '#ff92afa3', 2, function () {
        ctx.moveTo(481, 265);
        ctx.bezierCurveTo(530, 217, 613, 283, 599, 331);
        ctx.bezierCurveTo(585, 372, 543, 388, 505, 376);
        ctx.bezierCurveTo(477, 355, 460, 299, 481, 265);
      });
    } else if (region.id === 'abdomen') {
      anatomyPath(ctx, '#bb528566', '#f995b6bb', 2, function () {
        ctx.moveTo(605, 329);
        ctx.bezierCurveTo(563, 291, 624, 253, 662, 305);
        ctx.bezierCurveTo(709, 373, 610, 429, 599, 382);
        ctx.bezierCurveTo(594, 361, 636, 356, 605, 329);
      });
      anatomyPath(ctx, '#dd855961', '#f7b983a3', 2.5, function () {
        ctx.moveTo(232, 111);
        ctx.bezierCurveTo(207, 160, 289, 132, 310, 179);
        ctx.bezierCurveTo(366, 307, 184, 329, 166, 261);
        ctx.bezierCurveTo(145, 196, 218, 208, 208, 117);
        ctx.closePath();
      });
      anatomyPath(ctx, '#c76f6a58', '#ef9b87b3', 2.5, function () {
        ctx.moveTo(407, 181);
        ctx.bezierCurveTo(447, 108, 612, 108, 667, 179);
        ctx.bezierCurveTo(641, 244, 542, 275, 440, 268);
        ctx.bezierCurveTo(409, 265, 385, 226, 407, 181);
      });
      anatomyPath(ctx, null, '#f1a19874', 27, function () {
        ctx.moveTo(247, 377);
        ctx.bezierCurveTo(173, 300, 323, 270, 333, 333);
        ctx.bezierCurveTo(330, 417, 430, 391, 407, 324);
        ctx.bezierCurveTo(390, 262, 516, 262, 517, 336);
        ctx.bezierCurveTo(518, 370, 544, 393, 579, 364);
      });
      anatomyPath(ctx, null, '#f5cb7a77', 18, function () {
        ctx.moveTo(390, 411);
        ctx.quadraticCurveTo(364, 440, 391, 471);
      });
    } else {
      for (var j = 0; j < 6; j++) {
        var lane = 145 + j * 54;
        anatomyPath(ctx, null, j % 2 ? '#d76f8a57' : '#f4a48a5e', 12, function () {
          ctx.moveTo(105, lane);
          ctx.bezierCurveTo(263, lane - 102, 456, lane + 49, 669, lane - 14);
        });
        anatomyPath(ctx, null, '#efb2993d', 1.4, function () {
          ctx.moveTo(115, lane + 6);
          ctx.bezierCurveTo(263, lane - 91, 456, lane + 57, 653, lane);
        });
      }
      anatomyPath(ctx, null, '#8c83d47a', 13, function () {
        ctx.moveTo(127, 464);
        ctx.bezierCurveTo(291, 382, 478, 430, 665, 297);
      });
    }
    ctx.restore();
  }

  function drawTroopSummary(ctx) {
    var troops = getAllTroops();
    var types = Object.keys(troops.byType);
    var x = 600, y = 24, w = 161, h = 46 + types.length * 20;
    ctx.save();
    ctx.fillStyle = '#101d30ef';
    ctx.strokeStyle = '#477082';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 11);
    ctx.fill();
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '700 15px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#e3f5f7';
    ctx.fillText('总兵力', x + 13, y + 20);
    ctx.textAlign = 'right';
    ctx.fillText(String(troops.totalCount), x + w - 13, y + 20);
    ctx.font = '500 11px "PingFang SC", system-ui, sans-serif';
    types.forEach(function (type, index) {
      var row = y + 44 + index * 20;
      var unit = data.allyUnits[type];
      circle(ctx, x + 17, row, 5.5, unit.color);
      circle(ctx, x + 16, row, 2.5, '#4c3a60');
      ctx.fillStyle = '#c9dee8';
      ctx.textAlign = 'left';
      ctx.fillText(unit.name, x + 29, row);
      ctx.textAlign = 'right';
      ctx.fillText(String(troops.byType[type]), x + w - 13, row);
    });
    ctx.restore();
  }

  function renderBodyMap(canvas, time, hoverHit) {
    init();
    var hoverId = hoverHit && typeof hoverHit === 'object' ? hoverHit.id : hoverHit;
    time = number(time, 0);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = Math.max(1, canvas.clientWidth || MAP_W);
    var cssH = Math.max(1, canvas.clientHeight || MAP_H);
    var width = Math.max(1, Math.round(cssW * dpr));
    var height = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    // Uniform aspect-preserving projection so the anatomical silhouette & circular nodes never stretch
    var scale = Math.min(cssW / MAP_W, cssH / MAP_H);
    var offX = (cssW - MAP_W * scale) * 0.5;
    var offY = (cssH - MAP_H * scale) * 0.5;
    lastTransform = { scale: scale, offX: offX, offY: offY, cssW: cssW, cssH: cssH };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var background = ctx.createRadialGradient(cssW * 0.5, cssH * 0.48, 35, cssW * 0.5, cssH * 0.48, Math.max(cssW, cssH) * 0.68);
    background.addColorStop(0, '#182b3f');
    background.addColorStop(1, '#080e1b');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offX * dpr, offY * dpr);
    // Concentric bio-observatory radar rings + subtle crosshairs
    ctx.save();
    ctx.strokeStyle = 'rgba(104,224,228,.08)';
    ctx.lineWidth = 1;
    for (var rad = 95; rad <= 380; rad += 95) {
      ctx.beginPath(); ctx.arc(390, 275, rad, 0, TAU); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(104,210,224,.06)';
    ctx.beginPath();
    for (var gx = 30; gx < MAP_W; gx += 40) { ctx.moveTo(gx, 0); ctx.lineTo(gx, MAP_H); }
    for (var gy = 20; gy < MAP_H; gy += 40) { ctx.moveTo(0, gy); ctx.lineTo(MAP_W, gy); }
    ctx.stroke();
    // Drifting ambient bioluminescent motes
    for (var m = 0; m < 26; m++) {
      var mx = ((m * 137 + time * (7 + (m % 4) * 3)) % MAP_W);
      var my = ((m * 89 + Math.sin(time * 0.7 + m) * 24 + MAP_H) % MAP_H);
      circle(ctx, mx, my, 1.2 + (m % 3) * 0.7, m % 3 ? 'rgba(110, 245, 224, 0.22)' : 'rgba(255, 198, 134, 0.2)');
    }
    // Live ECG pulse strip along upper-right / bottom-left telemetry edge
    ctx.beginPath();
    var ecgY = 474;
    for (var ex = 26; ex <= 198; ex += 3) {
      var ph = ((ex - time * 64) % 54 + 54) % 54;
      var spike = ph > 22 && ph < 26 ? -11 : ph >= 26 && ph < 29 ? 8 : ph >= 29 && ph < 33 ? -4 : 0;
      if (ex === 26) ctx.moveTo(ex, ecgY + spike);
      else ctx.lineTo(ex, ecgY + spike);
    }
    ctx.strokeStyle = 'rgba(94, 242, 214, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    var mission = state.mode === 'story' && state.storyProgress[state.storyTrack] < data.storyTracks[state.storyTrack].length ? nextMission() : null;
    var region = data.regions[state.zoomRegion];
    if (region) {
      drawRegionAnatomy(ctx, region);
      drawCirculation(ctx, time, region);
      region.organs.forEach(function (id) { drawNode(ctx, data.organs[id], time, id === hoverId, mission); });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '800 19px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = '#e8fbff';
      ctx.fillText(region.name, 26, 48);
    } else {
      bodySilhouette(ctx, time);
      drawCirculation(ctx, time);
      regionIds.forEach(function (id) {
        drawRegion(ctx, data.regions[id], time, id === hoverId || (data.organs[hoverId] && data.organs[hoverId].region === id));
      });
      organIds.forEach(function (id) {
        var organ = data.organs[id];
        var selected = id === state.selectedOrgan || id === hoverId || (mission && id === mission.organ);
        var event = state.mode === 'free' ? eventAt(id) : null;
        var st = state.mode === 'free' ? (state.organStatus[id] || 'normal') : 'normal';
        var dotColor = st === 'severe' ? '#ff2a78' : st === 'infected' ? '#ffae42' : event ? '#ff7793' : organ.color;
        circle(ctx, organ.x, organ.y, selected ? 6.5 : 4.5, dotColor, '#0d1e2a', 1.6);
        if (event || selected || st !== 'normal') circle(ctx, organ.x, organ.y, 10, null, dotColor + '99', 1.4);
      });
    }
    if (state.mode === 'free') drawTroopSummary(ctx);
  }

  function clientToLogical(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var lx = (clientX - rect.left - lastTransform.offX) / (lastTransform.scale || 1);
    var ly = (clientY - rect.top - lastTransform.offY) / (lastTransform.scale || 1);
    return { x: lx, y: ly };
  }

  function hitTestOrgan(x, y) {
    init();
    var nearest = null, bestScore = Infinity;
    var region = data.regions[state.zoomRegion];
    (region ? region.organs : organIds).forEach(function (id) {
      var organ = data.organs[id];
      var dx = x - (region ? organ.zx : organ.x), dy = y - (region ? organ.zy : organ.y);
      var d = Math.hypot(dx, dy);
      var inLabel = Math.abs(dx) <= 44 && dy >= -28 && dy <= (region ? 70 : 52);
      if (d < 38 || inLabel) {
        var score = d < 38 ? d : d + 12;
        if (score < bestScore) { nearest = id; bestScore = score; }
      }
    });
    return nearest;
  }

  function hitTestBody(x, y) {
    init();
    if (state.zoomRegion) {
      var id = hitTestOrgan(x, y);
      return id ? { kind: 'organ', id: id } : null;
    }
    var nearest = null, best = Infinity;
    regionIds.forEach(function (id) {
      var region = data.regions[id];
      var rank = Math.hypot(x - region.x, y - region.y) / region.r;
      if (rank <= 1 && rank < best) { nearest = id; best = rank; }
    });
    if (nearest) return { kind: 'region', id: nearest };
    var dot = organIds.find(function (id) {
      var organ = data.organs[id];
      return Math.hypot(x - organ.x, y - organ.y) <= 12;
    });
    return dot ? { kind: 'region', id: data.organs[dot].region } : null;
  }

  window.BodyStrategy = {
    start: function (run) { store.start(SAVE_KEY, run); },
    startSpecial: startSpecial, init: init, getState: init, setMode: setMode, selectOrgan: selectOrgan, setCommander: setCommander,
    setStoryTrack: setStoryTrack, selectStoryChapter: selectStoryChapter,
    recruitUnit: recruitUnit, upgradeUnit: upgradeUnit, moveUnit: moveUnit,
    getLaunchConfig: getLaunchConfig, getGarrisonPower: getGarrisonPower,
    tickLivingBody: tickLivingBody, recordPartialDamage: recordPartialDamage,
    getActiveAlerts: getActiveAlerts, onBattleComplete: onBattleComplete,
    onPathogenTransfer: onPathogenTransfer,
    healthDrainRate: healthDrainRate, getOrganStatus: getOrganStatus, getOrganDisplayName: getOrganDisplayName,
    getNeighborThreatBonus: getNeighborThreatBonus, getSevereBlockers: getSevereBlockers,
    getBCellLimit: getBCellLimit, upgradeBCellCap: upgradeBCellCap,
    resetSave: resetSave, renderBodyMap: renderBodyMap, hitTestOrgan: hitTestOrgan, hitTestBody: hitTestBody,
    setZoomRegion: setZoomRegion, getOrganCap: getOrganCap, upgradeOrganCap: upgradeOrganCap,
    setBodyState: setBodyState, applyBodyIntervention: applyBodyIntervention, getAllTroops: getAllTroops,
    clientToLogical: clientToLogical, getStorageError: function () { return storageError || !!store.error; }
  };
}());
