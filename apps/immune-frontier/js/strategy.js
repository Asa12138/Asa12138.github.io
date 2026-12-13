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
    var tissueIntegrity = {}, organHealth = {}, garrisons = {}, organCaps = {};
    organIds.forEach(function (id) {
      tissueIntegrity[id] = 100;
      organHealth[id] = id === 'skin' ? 92 : 100;
      garrisons[id] = [];
      organCaps[id] = data.organs[id].baseCap;
    });
    return {
      rev: 1,
      mode: 'story', commander: 'macrophage', xp: 65, dayHours: 8, spawnClock: 0,
      storyCleared: 0, selectedOrgan: 'skin',
      storyTrack: 'normal', storyProgress: { normal: 0, dark: 0 }, selectedChapterId: 'n1_1',
      zoomRegion: null, bodyState: 'normal', bodyStateTimer: 0, reputation: 0,
      tissueIntegrity: tissueIntegrity, organHealth: organHealth, organCaps: organCaps, garrisons: garrisons,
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
      next.organHealth[id] = clamp(number(raw.organHealth && raw.organHealth[id], next.organHealth[id]), 20, 100);
      var organ = data.organs[id];
      next.organCaps[id] = clamp(Math.floor(number(raw.organCaps && raw.organCaps[id], organ.baseCap)), organ.baseCap, organ.maxCap);
      next.tissueIntegrity[id] = clamp(number(raw.tissueIntegrity && raw.tissueIntegrity[id], 100), 0, 100);
      next.garrisons[id] = restoreUnits(raw.garrisons && raw.garrisons[id], next.organCaps[id]);
    });
    if (Array.isArray(raw.freeEvents)) {
      raw.freeEvents.forEach(function (event) {
        if (!event || !event.uid || fieldIds.indexOf(event.organ) < 0 || next.freeEvents.length >= 3) return;
        if (next.freeEvents.some(function (other) { return other.organ === event.organ || other.uid === event.uid; })) return;
        var template = data.freeEvents.find(function (item) { return item.id === event.templateId; });
        if (!template) return;
        var restored = makeEvent(template, event.organ, clamp(number(event.spread, 30), 0, 100), event.uid);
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
    state.organHealth[id] = clamp(state.organHealth[id] + amount, 20, 100);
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

  function spawnEvent(organ, parent, templateId) {
    if (state.freeEvents.length >= 3) return false;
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
    return event.severity === 1 ? 18 : event.severity * 28;
  }

  function freeDeployment(squad, garrison, organ, difficulty, manualSquad, roam) {
    var local = squad.concat(garrison);
    if (difficulty === 'high' && Array.isArray(manualSquad)) {
      return manualSquad.map(function (unit) { return Object.assign({}, unit); });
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
    return local.concat(helpers.slice(0, 2)).slice(0, data.difficultyTiers.high.maxSquad);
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
        difficulty: mission.difficulty || 'high', introText: (mission.introText || []).slice(),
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
    var event = config.roam ? null : eventAt(organId);
    var organ = data.organs[organId];
    var routine = data.freeEvents.find(function (entry) { return entry.organ === organId && entry.waves.length; });
    var power = getGarrisonPower(organId);
    var needPower = event ? suppressThreshold(event) : 0;
    var difficulty = (event && event.difficulty) || (routine && routine.difficulty) || config.difficulty;
    var garrison = deploy(state.garrisons[organId], 'garrison');
    return Object.assign(config, {
      eventUid: event ? event.uid : null, organId: organId, terrain: organ.terrain, difficulty: difficulty,
      initialLatentCells: event ? event.initialLatentCells : 0,
      eventType: event ? event.eventType : 'infection', repairSeconds: event ? event.repairSeconds : 0,
      title: event ? event.title : organ.short + (config.roam ? ' · 自由探索' : ' · 常规巡逻'),
      kicker: event ? event.kind : '日常巡防',
      brief: event ? event.desc : config.roam ? '沿局部血流探索组织与血管。' : '沿局部血流巡查，协同驻防细胞清除散在目标。',
      waves: event ? copyWaves(event.waves) : config.roam || !routine ? [] : routine.waves.slice(0, 2).map(function (wave) {
        return { kind: wave.kind, count: Math.max(2, Math.round(wave.count / 2)) };
      }),
      boss: event ? event.boss : null, xpReward: event ? event.xp : config.roam ? 0 : 45,
      squad: freeDeployment(squad, garrison, organ, difficulty, opts.manualSquad, config.roam), garrison: garrison,
      locked: false, lockedReason: '', isRedirect: redirectHq,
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
      if (id === lockedOrganId || eventAt(id)) return;
      adjustHealth(id, dt * 0.45);
      if (known(state.tissueIntegrity, id)) state.tissueIntegrity[id] = Math.min(100, state.tissueIntegrity[id] + dt * 1.6);
    });
    state.freeEvents.slice().forEach(function (event) {
      // Never auto-clear or mutate the organ the player is actively fighting inside!
      if (lockedOrganId && event.organ === lockedOrganId) return;
      var power = getGarrisonPower(event.organ);
      if (event.autoFighting !== (power > 0)) eventsChanged = true;
      event.autoFighting = power > 0;
      if (power >= suppressThreshold(event)) {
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
      var rate = (data.difficultyTiers[event.difficulty] || data.difficultyTiers.mid).spreadRate * event.severity * Math.max(0.35, 1 - power / (event.severity * 36));
      var timeAboveThreshold = dt - clamp((75 - event.spread) / rate, 0, dt);
      event.spread = Math.min(100, event.spread + dt * rate);
      if (timeAboveThreshold > 0) adjustHealth(event.organ, -timeAboveThreshold * 0.26 * event.severity);
      if (event.spread >= 95 && state.freeEvents.length < 3) {
        var neighbors = data.organs[event.organ].neighbors.filter(function (id) {
          return fieldIds.indexOf(id) >= 0 && id !== lockedOrganId && !eventAt(id);
        });
        var neighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
        if (neighbor && spawnEvent(neighbor, event)) { event.spread = 60; eventsChanged = true; }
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
    if (known(data.organs, organId)) adjustHealth(organId, result.won ? 18 : -10);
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

  function bodySilhouette(ctx) {
    var tint = ctx.createLinearGradient(185, 128, 592, 450);
    tint.addColorStop(0, 'rgba(74,192,203,.20)');
    tint.addColorStop(0.5, 'rgba(105,179,193,.23)');
    tint.addColorStop(1, 'rgba(208,91,119,.24)');
    ctx.fillStyle = tint;
    ctx.strokeStyle = 'rgba(162,222,224,.26)';
    ctx.lineWidth = 1.4;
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

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(181,213,226,.17)';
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
    ctx.strokeStyle = 'rgba(177,223,223,.20)';
    ctx.beginPath();
    ctx.moveTo(389, 119);
    ctx.bezierCurveTo(380, 193, 396, 246, 394, 316);
    ctx.stroke();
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
    var warning = event || (mission && mission.organ === organ.id);
    var pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
    var radius = organ.hq ? 24 : 21;
    var glow = ctx.createRadialGradient(x, y, 0, x, y, radius + 27);
    glow.addColorStop(0, organ.color + '87');
    glow.addColorStop(0.6, organ.color + '39');
    glow.addColorStop(1, organ.color + '00');
    circle(ctx, x, y, radius + 27, glow);
    if (organ.hq) circle(ctx, x, y, radius + 7 + pulse * 8, null, '#ffd16655');
    if (warning) circle(ctx, x, y, radius + 9 + pulse * 7, null, 'rgba(255,84,119,' + (0.35 + pulse * 0.5) + ')', 2);
    if (selected || hovered) {
      circle(ctx, x, y, radius + 8, null, selected ? '#bfffee' : '#ffffff99', selected ? 2 : 1.4);
    }
    circle(ctx, x, y, radius, '#101f32', organ.color, 1.4);
    circle(ctx, x, y, radius - 5, null, '#ffffff22');
    ctx.beginPath();
    ctx.arc(x, y, radius + 3, -Math.PI / 2, -Math.PI / 2 + TAU * state.organHealth[organ.id] / 100);
    ctx.strokeStyle = state.organHealth[organ.id] < 50 ? '#ff8294' : '#8bf1d6';
    ctx.lineWidth = 2.6;
    ctx.stroke();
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
      circle(ctx, x + Math.cos(angle) * 29, y + Math.sin(angle) * 29,
        2.8 + unit.level * 0.45, data.allyUnits[unit.type].color, '#182233');
    });
    ctx.fillStyle = organ.hq ? '#ffe0a6' : '#d4ebe9';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(state.organHealth[organ.id]) + '%', x, y);
    ctx.font = (selected ? '700' : '600') + ' 14px "PingFang SC", system-ui, sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#101726';
    ctx.lineWidth = 4;
    ctx.strokeText(organ.short, x, y + 38);
    ctx.fillStyle = selected ? '#ecfff9' : '#d8e9ed';
    ctx.fillText(organ.short, x, y + 38);
    if (event) {
      ctx.fillStyle = '#352134';
      ctx.fillRect(x - 24, y + 50, 48, 4);
      ctx.fillStyle = '#ff6b86';
      ctx.fillRect(x - 24, y + 50, 48 * event.spread / 100, 4);
      drawAlert(ctx, x + radius + 11, y - 35, event.autoFighting);
    }
    ctx.font = '600 11px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#c1d6e0';
    ctx.textAlign = 'center';
    ctx.fillText(event ? '点击观战 / 进入' : organ.hq ? '点击查看驻防' : '点击进入', x, y + 64);
  }

  function drawAlert(ctx, x, y, fighting) {
    ctx.save();
    ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5d2036';
    ctx.strokeStyle = '#ff7793';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, 68, 23, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe0e7';
    ctx.fillText(fighting ? '交战中' : '感染告警', x + 34, y + 12);
    ctx.restore();
  }

  function drawRegion(ctx, region, time, hovered) {
    var x = region.x, y = region.y, r = region.r;
    var outbreaks = state.mode === 'free' ? region.organs.map(eventAt).filter(Boolean) : [];
    var selected = data.organs[state.selectedOrgan].region === region.id;
    var pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + x);
    var color = outbreaks.length ? '#ff7793' : region.color;
    var glow = ctx.createRadialGradient(x, y, 5, x, y, r + 16);
    glow.addColorStop(0, color + (hovered ? '51' : '31'));
    glow.addColorStop(0.78, color + (hovered ? '3b' : '19'));
    glow.addColorStop(1, color + '00');
    circle(ctx, x, y, r + 16, glow);
    circle(ctx, x, y, r, null, color + (hovered ? 'ef' : selected ? 'b8' : '75'), hovered ? 2.2 : 1.35);
    if (outbreaks.length) {
      circle(ctx, x, y, r + 4 + pulse * 5, null, '#ff77934d');
      var badgeX = region.id === 'periphery' ? x - r - 18 : x + r + 12;
      drawAlert(ctx, badgeX, y + (region.id === 'chest' ? -30 : 23), outbreaks.some(function (event) {
        return event.autoFighting;
      }));
    }
    ctx.save();
    ctx.font = '700 16px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#121d2b';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeText(region.short, x, y + r - 13);
    ctx.fillStyle = '#e8f8fc';
    ctx.fillText(region.short, x, y + r - 13);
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
    ctx.strokeStyle = 'rgba(110,190,200,.11)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (var x = 16; x < MAP_W; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, MAP_H); }
    for (var y = 16; y < MAP_H; y += 24) { ctx.moveTo(0, y); ctx.lineTo(MAP_W, y); }
    ctx.stroke();
    var mission = state.mode === 'story' && state.storyProgress[state.storyTrack] < data.storyTracks[state.storyTrack].length ? nextMission() : null;
    var region = data.regions[state.zoomRegion];
    if (region) {
      drawRegionAnatomy(ctx, region);
      drawCirculation(ctx, time, region);
      region.organs.forEach(function (id) { drawNode(ctx, data.organs[id], time, id === hoverId, mission); });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '700 20px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = '#e1f3f7';
      ctx.fillText(region.name, 26, 27);
    } else {
      bodySilhouette(ctx);
      drawCirculation(ctx, time);
      regionIds.forEach(function (id) {
        drawRegion(ctx, data.regions[id], time, id === hoverId || (data.organs[hoverId] && data.organs[hoverId].region === id));
      });
      organIds.forEach(function (id) {
        var organ = data.organs[id];
        var selected = id === state.selectedOrgan || id === hoverId || (mission && id === mission.organ);
        var event = state.mode === 'free' ? eventAt(id) : null;
        circle(ctx, organ.x, organ.y, selected ? 6 : 4, event ? '#ff7793' : organ.color, '#142630', 1.5);
        if (event || selected) circle(ctx, organ.x, organ.y, 9, null, event ? '#ff77938f' : '#cffffc8f');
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
    resetSave: resetSave, renderBodyMap: renderBodyMap, hitTestOrgan: hitTestOrgan, hitTestBody: hitTestBody,
    setZoomRegion: setZoomRegion, getOrganCap: getOrganCap, upgradeOrganCap: upgradeOrganCap,
    setBodyState: setBodyState, applyBodyIntervention: applyBodyIntervention, getAllTroops: getAllTroops,
    clientToLogical: clientToLogical, getStorageError: function () { return storageError || !!store.error; }
  };
}());
