window.BodyStrategy.start(function () {
  'use strict';

  var WD = window.BodyWorldData;
  var S = window.BodyStrategy;
  var B = window.TissueBattle;
  var A = window.ImmuneAudio;

  function el(id) { return document.getElementById(id); }

  var gameVersion = el('game-version').textContent;
  document.title += ' ' + gameVersion;
  el('help-version').textContent = gameVersion;

  var app = el('app');
  var bodyCanvas = el('body-canvas');
  var battleCanvas = el('battle-canvas');
  var touchPad = el('touch-pad');
  var touchKnob = el('touch-knob');

  var view = 'strategy'; // 'strategy' | 'battle'
  var openDrawer = null; // null | 'ops' | 'roster' | 'commander' | 'status'
  var hoverHit = null;
  var audioEnabled = true;
  var battleCtrl = null;
  var lastLaunchConfig = null;
  var lastBattleResult = null;
  var pendingDispatch = null; // { organId, mode, fromSpectator }
  var dispatchPickedUids = [];
  var bannerTimer = null;
  var paused = false;
  var boostOpen = false;
  var introActive = false;
  var keys = {};
  var stick = { active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0 };

  function fmtClock(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  function fmtDayClock(hours) {
    var total = Math.max(0, Math.floor(hours || 0));
    var day = Math.floor(total / 24) + 1;
    var hh = total % 24;
    return 'D' + day + ' ' + (hh < 10 ? '0' : '') + hh + ':00';
  }

  function unlockAudio() { if (A && A.unlock) A.unlock(); }

  function setDrawer(name) {
    openDrawer = openDrawer === name ? null : name;
    var drawer = el('side-drawer');
    drawer.hidden = !openDrawer;
    var titles = { ops: '病案与突发事件', roster: '招募调兵与部位扩容', commander: '指挥官职业 (5大细胞)', status: '人体状态与环境详情' };
    if (openDrawer) el('drawer-title').textContent = titles[openDrawer] || '详情';
    ['ops', 'roster', 'commander', 'status'].forEach(function (k) {
      el('rail-' + k).classList.toggle('active', openDrawer === k);
      el('pane-' + k).classList.toggle('active', openDrawer === k);
    });
    if (openDrawer) renderStrategyUI();
  }

  function switchView(next) {
    view = next;
    app.setAttribute('data-view', next);
    el('topbar').hidden = next === 'battle';
    el('strategy-view').hidden = next === 'battle';
    el('battle-view').hidden = next !== 'battle';
    if (next === 'strategy') {
      el('pause-overlay').hidden = true;
      el('boost-modal').hidden = true;
      el('live-alert-bar').hidden = true;
      el('spectator-bar').hidden = true;
      el('intro-overlay').hidden = true;
      paused = false;
      boostOpen = false;
      introActive = false;
      clearInputs();
      if (A && A.scene) A.scene('home', null);
      renderStrategyUI();
    }
  }

  function clearInputs() {
    if (stick.active && stick.pointerId !== null && battleCanvas.releasePointerCapture) {
      try { battleCanvas.releasePointerCapture(stick.pointerId); } catch (err) {}
    }
    keys = {};
    stick.active = false;
    stick.pointerId = null;
    stick.dx = 0;
    stick.dy = 0;
    touchPad.classList.remove('visible');
    if (battleCtrl) {
      battleCtrl.setKeys(keys);
      battleCtrl.setPointer({ active: false, dx: 0, dy: 0 });
    }
  }

  function renderStrategyUI() {
    var st = S.getState();
    var organ = WD.organs[st.selectedOrgan] || WD.organs.skin;
    var launch = S.getLaunchConfig(st.selectedOrgan);
    var track = st.storyTrack === 'dark' ? 'dark' : 'normal';
    var trackDef = WD.storyCampaigns[track];
    var trackCleared = (st.storyProgress && st.storyProgress[track]) || 0;
    var trackTotal = (WD.storyTracks[track] || []).length;
    var troops = S.getAllTroops ? S.getAllTroops() : { totalCount: st.squad.length };
    var bState = WD.bodyStates[st.bodyState] || WD.bodyStates.normal;
    var diffDef = WD.difficultyTiers[launch.difficulty || 'mid'] || WD.difficultyTiers.mid;
    var cmdDef = WD.commanders[st.commander] || WD.commanders.macrophage;

    // Top bar
    el('stat-xp').textContent = st.xp + ' XP';
    el('stat-troops').textContent = String(troops.totalCount);
    el('stat-body-state').textContent = bState.badge;
    var statePill = el('btn-state-pill');
    statePill.className = 'stat-pill state-pill ' + (bState.tone || 'good');
    el('btn-mode-story').classList.toggle('active', st.mode === 'story');
    el('btn-mode-story').setAttribute('aria-selected', String(st.mode === 'story'));
    el('btn-mode-free').classList.toggle('active', st.mode === 'free');
    el('btn-mode-free').setAttribute('aria-selected', String(st.mode === 'free'));
    el('clock-pill').hidden = st.mode !== 'free';
    if (st.mode === 'free') el('stat-clock').textContent = fmtDayClock(st.dayHours);

    // Sandbox header & zoom breadcrumb
    var zoomReg = st.zoomRegion && WD.regions[st.zoomRegion];
    el('btn-zoom-back').hidden = !zoomReg;
    el('stage-mode-badge').textContent = zoomReg
      ? zoomReg.name + '（已放大 · 点击器官观战/进入）'
      : (st.mode === 'story' ? (track === 'dark' ? '暗黑剧情' : '常规剧情') + ' · 全身沙盘' : '自由模式 · 开放人体沙盘');
    el('stage-hint').textContent = zoomReg
      ? '点击具体器官进入观战或自由溜达，随时亲自接管作战'
      : '点击人体【胸部 / 腹部 / 体表与四肢】放大查看详细器官';

    // Quick bottom strip
    var targetOrgan = WD.organs[launch.organId] || organ;
    var tissuePct = st.tissueIntegrity && typeof st.tissueIntegrity[targetOrgan.id] === 'number'
      ? Math.round(st.tissueIntegrity[targetOrgan.id]) : 100;
    el('quick-organ-name').textContent = organ.name;
    var diffBadge = el('quick-diff-badge');
    diffBadge.textContent = launch.eventUid || st.mode === 'story' ? diffDef.label : '无战事';
    diffBadge.className = 'diff-badge ' + (launch.eventUid || st.mode === 'story' ? diffDef.id : 'low');
    el('quick-hp-chip').textContent = '健康 ' + Math.round(st.organHealth[organ.id] || 100) + '% · 障碍细胞 ' + tissuePct + '%';
    el('quick-mission-line').textContent = launch.locked
      ? '未解锁：' + launch.lockedReason
      : launch.title + ' · +' + launch.xpReward + ' XP' + (launch.eventUid && launch.difficulty === 'high' && st.mode === 'free' ? ' · 可手动调兵' : '');

    // Quick buttons: Spectate/Roam & Launch
    var specBtn = el('btn-spectate-or-roam');
    if (st.mode === 'free' && !launch.eventUid && !organ.hq) {
      specBtn.textContent = '进入溜达';
    } else {
      specBtn.textContent = '观战防线';
    }
    specBtn.hidden = !!launch.locked;

    var launchMain = el('launch-main-text');
    if (launch.locked) {
      launchMain.textContent = '前往可打章节';
    } else if (st.mode === 'free' && !launch.eventUid && !organ.hq) {
      launchMain.textContent = '巡逻清扫';
    } else if (st.mode === 'free' && launch.difficulty === 'high') {
      launchMain.textContent = '手动调兵出击';
    } else {
      launchMain.textContent = '从血管出击';
    }

    // Rail micro-hints (Image 3 style: small hint text on compact buttons!)
    el('rail-ops-sub').textContent = st.mode === 'story'
      ? (track === 'dark' ? '暗黑 ' : '常规 ') + trackCleared + '/' + trackTotal
      : '活跃战事 ' + st.freeEvents.length;
    el('rail-roster-sub').textContent = '总兵力 ' + troops.totalCount;
    el('rail-cmd-sub').textContent = cmdDef.short.replace(' · ', '');
    el('rail-state-sub').textContent = bState.badge + ' · ' + organ.short;

    if (S.getStorageError && S.getStorageError()) {
      el('body-log-text').textContent = '存档不可用，本次进度仅暂存在当前页面。';
    } else if (st.log && st.log.length) {
      el('body-log-text').textContent = st.log[0];
    }

    if (!openDrawer) return;
    if (openDrawer === 'ops') renderOpsPane(st, launch, track, trackDef, trackCleared);
    else if (openDrawer === 'roster') renderRosterPane(st);
    else if (openDrawer === 'commander') renderCommanderPane(st);
    else if (openDrawer === 'status') renderStatusPane(st, organ, launch, bState);
  }

  function renderOpsPane(st, launch, track, trackDef, trackCleared) {
    el('story-list-box').hidden = st.mode !== 'story';
    el('free-events-box').hidden = st.mode !== 'free';

    if (st.mode === 'story') {
      el('btn-track-normal').classList.toggle('active', track === 'normal');
      el('btn-track-dark').classList.toggle('active', track === 'dark');
      el('track-subtitle').textContent = trackDef.subtitle;
      var storyBox = el('story-list');
      storyBox.textContent = '';

      trackDef.diseases.forEach(function (disease) {
        var grp = document.createElement('div');
        grp.className = 'disease-group';
        var head = document.createElement('div');
        head.className = 'disease-heading' + (track === 'dark' ? ' dark' : '');
        head.textContent = disease.name + ' · ' + disease.summary;
        grp.appendChild(head);

        disease.chapters.forEach(function (ch) {
          var unlocked = ch.index <= trackCleared + 1;
          var cleared = ch.index <= trackCleared;
          var row = document.createElement('button');
          row.type = 'button';
          row.className = 'story-row' + (launch.chapterId === ch.id ? ' current' : '') + (unlocked ? '' : ' locked');
          var typeLabel = ch.terminalMode ? '绝症持久战' : ch.eventType === 'wound' ? '外伤修复' : '感染清剿';
          row.innerHTML = '<div><b>' + ch.title + '</b><br><small>' +
            WD.organs[ch.organ].short + ' · ' + typeLabel + ' · +' + ch.xpReward + ' XP</small></div>' +
            '<small>' + (cleared ? '✓ 已通关' : unlocked ? '可出击' : '未解锁') + '</small>';
          row.addEventListener('click', function () {
            unlockAudio();
            if (!unlocked) { if (A) A.play('deny'); return; }
            S.selectStoryChapter(ch.id);
            if (A) A.play('flip');
            renderStrategyUI();
          });
          grp.appendChild(row);
        });
        storyBox.appendChild(grp);
      });
    } else {
      var special = el('special-events');
      special.textContent = '';
      WD.freeEvents.filter(function (e) { return e.eventType === 'cancer' || e.eventType === 'parasite'; }).forEach(function (e) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'event-row';
        var busy = st.freeEvents.some(function (item) { return item.organ === e.organ; });
        button.disabled = busy || st.freeEvents.length >= 3;
        button.textContent = e.title + (busy ? ' · 该区域交战中' : button.disabled ? ' · 请先清理一处战事' : ' · 开启并调兵');
        button.addEventListener('click', function () {
          if (!S.startSpecial(e.id)) return;
          setDrawer(null);
          renderStrategyUI();
          openDispatchModal(e.organ, false);
        });
        special.appendChild(button);
      });
      var evBox = el('free-events-list');
      evBox.textContent = '';
      if (!st.freeEvents.length) {
        var empty = document.createElement('div');
        empty.className = 'pane-tip';
        empty.textContent = '当前全身和平！点击沙盘任意器官放大后可直接「进入溜达」探索人体组织与血管。';
        evBox.appendChild(empty);
      } else {
        st.freeEvents.forEach(function (ev) {
          var dDef = WD.difficultyTiers[ev.difficulty || 'mid'];
          var row = document.createElement('button');
          row.type = 'button';
          row.className = 'event-row' + (st.selectedOrgan === ev.organ ? ' selected' : '');
          row.setAttribute('data-event-uid', ev.uid);
          row.innerHTML = '<div><b>' + ev.title + '</b> <span class="diff-badge ' + dDef.id + '">' + dDef.label + '</span><br><small>' +
            WD.organs[ev.organ].short + (ev.autoFighting ? ' · 驻防AI自主迎战' : '') + ' · +' + ev.xp + ' XP</small></div>' +
            '<span class="event-spread-pill">扩散 ' + Math.round(ev.spread) + '%</span>';
          row.addEventListener('click', function () {
            unlockAudio();
            S.selectOrgan(ev.organ);
            if (WD.organs[ev.organ] && WD.organs[ev.organ].region) S.setZoomRegion(WD.organs[ev.organ].region);
            if (A) A.play('flip');
            renderStrategyUI();
          });
          evBox.appendChild(row);
        });
      }
    }
  }

  function renderRosterPane(st) {
    var recGrid = el('recruit-grid');
    recGrid.textContent = '';
    var destSelect = el('recruit-dest');

    Object.keys(WD.allyUnits).forEach(function (key) {
      var u = WD.allyUnits[key];
      var card = document.createElement('div');
      card.className = 'recruit-card';
      var info = document.createElement('div');
      info.className = 'recruit-info';
      info.innerHTML = '<b style="color:' + u.color + '">' + u.name + '</b>' +
        '<small>' + u.tag + ' · 战力 ' + u.garrisonPower + '</small>';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recruit-btn';
      btn.textContent = '招募 ' + u.cost + ' XP';
      btn.disabled = st.xp < u.cost;
      btn.addEventListener('click', function () {
        unlockAudio();
        var res = S.recruitUnit(key, destSelect.value || 'squad');
        if (res.ok) { if (A) A.play('equip'); renderStrategyUI(); }
        else { if (A) A.play('deny'); el('body-log-text').textContent = res.reason || '无法招募'; }
      });
      card.appendChild(info);
      card.appendChild(btn);
      recGrid.appendChild(card);
    });

    // Organ Capacity Expansion row
    var capBox = el('cap-upgrade-row');
    var targetOrg = WD.organs[st.selectedOrgan] && !WD.organs[st.selectedOrgan].hq ? WD.organs[st.selectedOrgan] : WD.organs.skin;
    var curCap = S.getOrganCap ? S.getOrganCap(targetOrg.id) : targetOrg.baseCap;
    var capCost = 90 * (1 + Math.max(0, (curCap - targetOrg.baseCap) / 2));
    capBox.innerHTML = '<div><b>' + targetOrg.short + '驻防容量</b><br><small style="color:#98aeb8">当前上限 ' + curCap + ' / ' + targetOrg.maxCap + ' 名</small></div>';
    var capBtn = document.createElement('button');
    capBtn.type = 'button';
    capBtn.className = 'mini-btn';
    if (curCap >= targetOrg.maxCap) { capBtn.textContent = '已满容'; capBtn.disabled = true; }
    else {
      capBtn.textContent = '扩容 +2 (' + capCost + ' XP)';
      capBtn.disabled = st.xp < capCost;
      capBtn.addEventListener('click', function () {
        unlockAudio();
        var r = S.upgradeOrganCap(targetOrg.id);
        if (r && r.ok) { if (A) A.play('up'); renderStrategyUI(); }
        else if (A) A.play('deny');
      });
    }
    capBox.appendChild(capBtn);

    // Owned units across the squad and all non-HQ organs
    var ownedBox = el('owned-list');
    ownedBox.textContent = '';
    var allOwned = [];
    st.squad.forEach(function (u) { allOwned.push({ unit: u, loc: 'squad' }); });
    Object.keys(st.garrisons).forEach(function (orgId) {
      (st.garrisons[orgId] || []).forEach(function (u) { allOwned.push({ unit: u, loc: orgId }); });
    });

    var locOptions = [['squad', '随行小队']];
    Object.keys(WD.organs).forEach(function (oid) {
      if (!WD.organs[oid].hq) locOptions.push([oid, '驻·' + WD.organs[oid].short]);
    });

    allOwned.forEach(function (item) {
      var u = item.unit;
      var def = WD.allyUnits[u.type];
      if (!def) return;
      var row = document.createElement('div');
      row.className = 'owned-row';
      row.innerHTML = '<div><b style="color:' + def.color + '">' + def.name + ' Lv.' + u.level + '</b><br>' +
        '<small style="color:#98aeb8">' + (item.loc === 'squad' ? '随行小队' : '驻守 ' + WD.organs[item.loc].short) + '</small></div>';

      var ctrl = document.createElement('div');
      ctrl.className = 'owned-controls';
      var sel = document.createElement('select');
      locOptions.forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt[0]; o.textContent = opt[1];
        if (opt[0] === item.loc) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        unlockAudio();
        var r = S.moveUnit(u.uid, sel.value);
        if (r.ok) { if (A) A.play('flip'); renderStrategyUI(); }
        else { if (A) A.play('deny'); el('body-log-text').textContent = r.reason || '该位置已满'; sel.value = item.loc; }
      });

      var upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'mini-btn';
      var upCost = def.upgradeCost * u.level;
      if (u.level >= 3) { upBtn.textContent = '满阶'; upBtn.disabled = true; }
      else {
        upBtn.textContent = '升阶 ' + upCost;
        upBtn.disabled = st.xp < upCost;
        upBtn.addEventListener('click', function () {
          unlockAudio();
          var r = S.upgradeUnit(u.uid);
          if (r.ok) { if (A) A.play('up'); renderStrategyUI(); }
          else if (A) A.play('deny');
        });
      }
      ctrl.appendChild(sel);
      ctrl.appendChild(upBtn);
      row.appendChild(ctrl);
      ownedBox.appendChild(row);
    });
  }

  function renderCommanderPane(st) {
    var box = el('commander-list');
    box.textContent = '';
    Object.keys(WD.commanders).forEach(function (cid) {
      var cmd = WD.commanders[cid];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-card' + (st.commander === cid ? ' active' : '');
      var agTag = cmd.canCaptureAntigen ? ' · ✓ 捕抗原' : '';
      btn.innerHTML = '<b style="color:' + cmd.color + '">' + cmd.name + (st.commander === cid ? '（当前）' : '') + '</b>' +
        '<small>' + cmd.role + agTag + ' · HP ' + cmd.hp + '</small><p>' + cmd.desc + '</p>';
      btn.addEventListener('click', function () {
        unlockAudio();
        S.setCommander(cid);
        if (A) A.play('equip');
        renderStrategyUI();
      });
      box.appendChild(btn);
    });
  }

  function renderStatusPane(st, organ, launch, bState) {
    el('organ-role').textContent = organ.role;
    el('organ-name').textContent = organ.name;
    el('organ-hp').textContent = Math.round(st.organHealth[organ.id] || 100) + '%';
    el('organ-buff').textContent = organ.buff;
    el('organ-debuff').textContent = organ.debuff;
    el('body-state-name').textContent = bState.name;
    el('body-state-desc').textContent = bState.desc;
    el('mission-title').textContent = launch.title;
    el('mission-brief').textContent = launch.brief;
    var garrisonHere = launch.squad.filter(function (u) { return u.source === 'garrison'; }).length;
    el('mission-meta-detail').textContent = '出战编制：指挥官 + ' + launch.squad.length + ' 名 AI（含本地驻防 ' + garrisonHere + ' 名）· 奖励 +' + launch.xpReward + ' XP';
  }

  function refreshLiveTickUI() {
    var st = S.getState();
    var organ = WD.organs[st.selectedOrgan] || WD.organs.skin;
    var bState = WD.bodyStates[st.bodyState] || WD.bodyStates.normal;
    el('stat-xp').textContent = st.xp + ' XP';
    el('stat-body-state').textContent = bState.badge;
    if (st.mode === 'free') {
      el('stat-clock').textContent = fmtDayClock(st.dayHours);
      st.freeEvents.forEach(function (ev) {
        var pill = document.querySelector('[data-event-uid="' + ev.uid + '"] .event-spread-pill');
        if (pill) pill.textContent = '扩散 ' + Math.round(ev.spread) + '%';
      });
    }
    var tissuePct = st.tissueIntegrity && typeof st.tissueIntegrity[organ.id] === 'number'
      ? Math.round(st.tissueIntegrity[organ.id]) : 100;
    el('quick-hp-chip').textContent = '健康 ' + Math.round(st.organHealth[organ.id] || 100) + '% · 障碍细胞 ' + tissuePct + '%';
    if (st.log && st.log.length && !(S.getStorageError && S.getStorageError())) {
      el('body-log-text').textContent = st.log[0];
    }
  }

  // High-Difficulty Manual Troop Dispatch Modal (Item C!)
  function canPick(item, pool) {
    return item.unit.type !== 'bcell' || pool.filter(function (p) {
      return p.unit.type === 'bcell' && dispatchPickedUids.indexOf(p.unit.uid) >= 0;
    }).length < WD.difficultyTiers.high.bCells;
  }

  function openDispatchModal(organId, fromSpectator) {
    var st = S.getState();
    var cap = WD.difficultyTiers.high.maxSquad;
    var pool = [];
    st.squad.forEach(function (u) { pool.push({ unit: u, source: 'squad', locLabel: '随行小队' }); });
    Object.keys(st.garrisons).forEach(function (oid) {
      (st.garrisons[oid] || []).forEach(function (u) {
        pool.push({ unit: u, source: oid === organId ? 'garrison' : 'borrowed', locLabel: '驻·' + WD.organs[oid].short });
      });
    });

    // Default recommended selection: local garrison + squad + fill up to cap
    dispatchPickedUids = [];
    pool.forEach(function (p) {
      if (dispatchPickedUids.length < cap && canPick(p, pool) && (p.source === 'garrison' || p.source === 'squad')) {
        dispatchPickedUids.push(p.unit.uid);
      }
    });
    pool.forEach(function (p) {
      if (dispatchPickedUids.length < cap && canPick(p, pool) && dispatchPickedUids.indexOf(p.unit.uid) < 0) {
        dispatchPickedUids.push(p.unit.uid);
      }
    });

    pendingDispatch = { organId: organId, fromSpectator: !!fromSpectator, pool: pool, cap: cap };
    if (fromSpectator && battleCtrl) {
      clearInputs();
      battleCtrl.pause(true);
    }
    el('dispatch-title').textContent = '高难度手动调兵 · 驰援' + WD.organs[organId].short;
    el('dispatch-cap').textContent = String(cap);
    renderDispatchList();
    el('dispatch-modal').hidden = false;
    el('btn-dispatch-go').focus();
  }

  function renderDispatchList() {
    if (!pendingDispatch) return;
    var box = el('dispatch-list');
    box.textContent = '';
    pendingDispatch.pool.forEach(function (item) {
      var u = item.unit;
      var def = WD.allyUnits[u.type];
      if (!def) return;
      var picked = dispatchPickedUids.indexOf(u.uid) >= 0;
      var row = document.createElement('button');
      row.type = 'button';
      row.disabled = !picked && !canPick(item, pendingDispatch.pool);
      row.className = 'dispatch-item' + (picked ? ' picked' : '');
      row.innerHTML = '<div><b style="color:' + def.color + '">' + def.name + ' Lv.' + u.level + '</b><br>' +
        '<small style="color:#98aeb8">' + item.locLabel + ' · ' + def.tag + '</small></div>' +
        '<strong>' + (picked ? '✓ 已选' : '+ 调遣') + '</strong>';
      row.addEventListener('click', function () {
        var idx = dispatchPickedUids.indexOf(u.uid);
        if (idx >= 0) dispatchPickedUids.splice(idx, 1);
        else if (dispatchPickedUids.length < pendingDispatch.cap) dispatchPickedUids.push(u.uid);
        else if (A) A.play('deny');
        renderDispatchList();
      });
      box.appendChild(row);
    });
    el('dispatch-count').textContent = '已选 ' + dispatchPickedUids.length + ' / ' + pendingDispatch.cap + ' 名免疫细胞';
  }

  function confirmDispatch() {
    if (!pendingDispatch) return;
    var pickedSquad = pendingDispatch.pool
      .filter(function (item) { return dispatchPickedUids.indexOf(item.unit.uid) >= 0; })
      .map(function (item) {
        return { uid: item.unit.uid, type: item.unit.type, level: item.unit.level, source: item.source };
      });
    var organId = pendingDispatch.organId;
    var fromSpec = pendingDispatch.fromSpectator;
    pendingDispatch = null;
    el('dispatch-modal').hidden = true;

    if (fromSpec && battleCtrl && battleCtrl.joinBattle) {
      var st = S.getState();
      el('spectator-bar').hidden = true;
      el('battle-controls-right').hidden = false;
      el('hp-panel').hidden = false;
      battleCtrl.joinBattle(st.commander, pickedSquad);
      battleCtrl.pause(false);
      showBattleBanner('高难度调兵编队已就位！沿血管窄缝突入！', 'good');
    } else {
      var cfg = S.getLaunchConfig(organId, { forceMode: 'free', manualSquad: pickedSquad });
      launchBattle(cfg);
    }
  }

  function showBattleBanner(text, tone) {
    var bn = el('battle-banner');
    bn.textContent = text;
    bn.className = 'battle-banner' + (tone === 'warn' ? ' warn' : '');
    bn.hidden = false;
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { bn.hidden = true; }, 3500);
  }

  function renderLiveAlertsBar() {
    var bar = el('live-alert-bar');
    if (view !== 'battle' || !lastLaunchConfig || lastLaunchConfig.mode !== 'free') {
      bar.hidden = true;
      return;
    }
    var alerts = S.getActiveAlerts ? S.getActiveAlerts() : [];
    if (!alerts.length) { bar.hidden = true; return; }
    bar.hidden = false;
    var box = el('live-alert-chips');
    box.textContent = '';
    alerts.forEach(function (al) {
      var isHere = lastLaunchConfig.organId === al.organId;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alert-jump-btn' + (isHere ? ' current' : '');
      btn.innerHTML = '<span>' + al.organShort + ' · ' + ({ wound: '外伤', cancer: '癌细胞', parasite: '寄生虫' }[al.eventType] || '感染') +
        (al.autoFighting ? ' (AI)' : '') + '</span><strong>' + Math.round(al.spread) + '%</strong>';
      btn.addEventListener('click', function () {
        if (isHere || paused || boostOpen) return;
        transitToOrgan(al.organId);
      });
      box.appendChild(btn);
    });
  }

  function showBoostModal(cards, onChoose) {
    boostOpen = true;
    clearInputs();
    var grid = el('boost-grid');
    grid.textContent = '';
    cards.forEach(function (card) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'boost-pick-btn';
      btn.innerHTML = '<small>' + card.tag + '</small><b>' + card.name + '</b><p>' + card.desc + '</p>';
      btn.addEventListener('click', function () {
        boostOpen = false;
        el('boost-modal').hidden = true;
        if (A) A.play('up');
        onChoose(card.id);
      });
      grid.appendChild(btn);
    });
    el('boost-modal').hidden = false;
    if (grid.firstElementChild) grid.firstElementChild.focus();
  }

  function updateBattleHud(hud) {
    var isSpec = !!hud.spectator;
    el('spectator-bar').hidden = !isSpec;
    el('battle-controls-right').hidden = isSpec;
    el('hp-panel').hidden = isSpec;

    if (!isSpec) {
      var pct = Math.max(0, Math.min(100, (hud.hp / (hud.maxHp || 1)) * 100));
      el('hud-hp-fill').style.width = pct + '%';
      el('hud-hp-text').textContent = Math.max(0, Math.ceil(hud.hp)) + ' / ' + Math.ceil(hud.maxHp);

      // Class-specific extra telemetry (Enzymes, Eosinophil charges, NK overdrive, Dark parasite)
      var extra = el('hud-extra-stat');
      var parts = [];
      if (typeof hud.enzymes === 'number' && hud.maxEnzymes > 0) parts.push('储存酶 ' + hud.enzymes + '/' + hud.maxEnzymes);
      if (hud.eoCharges > 0) parts.push('双联爆破 ×' + hud.eoCharges);
      if (hud.nkOverdrive) parts.push('四连过载中!');
      if (hud.parasiteActive) parts.push('⚠ 胞内寄生掉血!');
      if (hud.terminalCleared) parts.push('✓ 绝症目标已达 · 坚守记录中');
      extra.hidden = !parts.length;
      extra.textContent = parts.join(' · ');

      var s2Btn = el('btn-skill2');
      if (hud.secondSkillName) {
        s2Btn.hidden = false;
        el('btn-skill2-name').textContent = hud.secondSkillName;
        s2Btn.classList.toggle('cooling', !hud.secondSkillReady);
        el('btn-skill2-cd').textContent = hud.secondSkillReady ? 'Q' : hud.secondSkillCd.toFixed(1) + 's';
      } else {
        s2Btn.hidden = true;
      }

      var dashBtn = el('btn-dash');
      dashBtn.classList.toggle('cooling', !hud.dashReady);
      el('btn-dash-cd').textContent = hud.dashReady ? '空格 / J' : hud.dashCd.toFixed(1) + 's';

      var flareBtn = el('btn-flare');
      flareBtn.classList.toggle('cooling', !hud.flareReady);
      el('btn-flare-cd').textContent = hud.flareReady ? 'E / K' : hud.flareCd.toFixed(1) + 's';

      ['engage', 'follow', 'hold'].forEach(function (ord) {
        el('order-' + ord).classList.toggle('active', hud.order === ord);
      });
    }

    el('hud-env').textContent = hud.roam ? hud.envText + ' · 自由溜达' : hud.envText;
    el('hud-antigen').textContent = (hud.carryingAntigen ? (hud.inLymph ? '淋巴管 +50%' : '沿箭头送抗原') : '待捕获') +
      ' · 浆细胞 ' + (hud.activeBClones || 0);
    var infectedTotal = (hud.infectedHostCells || 0) + (hud.latentHostCells || 0);
    el('hud-host').textContent = infectedTotal > 0
      ? '感染 ' + infectedTotal + (hud.latentHostCells ? '(潜伏' + hud.latentHostCells + ')' : '')
      : '完好 ' + (hud.healthyHostCells || 0) + '/' + (hud.totalHostCells || 0);
    el('hud-enemies').textContent = hud.roam ? '和平' : (hud.remainingEnemies + ' / ' + hud.totalEnemies);
    el('hud-allies').textContent = hud.allyCount + ' / ' + hud.allyTotal;
    el('hud-time').textContent = fmtClock(hud.time);

    var woundBar = el('wound-bar');
    if (hud.eventType === 'wound' && typeof hud.woundRepairPct === 'number') {
      woundBar.hidden = false;
      woundBar.classList.toggle('sealed', !!hud.woundSealed);
      var tierTxt = typeof hud.woundTierPct === 'number' ? '（外流 ' + hud.woundTierPct + '%）' : '';
      el('wound-bar-label').textContent = hud.woundSealed
        ? '✓ 创口已封口 · 外部增援停止，请清剿残敌与感染细胞'
        : hud.inWoundDanger
          ? '⚠ 警告：过于靠近表皮破口！外流拉扯中，速撤！'
          : '外伤出血修复中 ' + tierTxt + ' · 伤口不拉动病原体';
      el('wound-bar-pct').textContent = Math.min(100, Math.round(hud.woundRepairPct)) + '%';
      el('wound-bar-fill').style.width = Math.min(100, Math.max(0, hud.woundRepairPct)) + '%';
    } else {
      woundBar.hidden = true;
    }

    var bossBar = el('boss-bar');
    if (hud.bossMaxHp > 0 && hud.bossHp > 0) {
      bossBar.hidden = false;
      el('boss-name').textContent = (hud.bossName || '首领') + (hud.bossShield ? ' · 盾 ' + Math.ceil(hud.bossShield) : '');
      el('boss-hp-text').textContent = Math.ceil(hud.bossHp) + ' / ' + Math.ceil(hud.bossMaxHp);
      el('boss-hp-fill').style.width = Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) + '%';
    } else {
      bossBar.hidden = true;
    }
  }

  function commitPartialTissueBeforeLeave() {
    if (!battleCtrl || lastBattleResult || !lastLaunchConfig) return;
    var snap = battleCtrl.getSnapshot ? battleCtrl.getSnapshot() : null;
    if (snap && snap.totalHostCells > 0 && S.recordPartialDamage) {
      var nonRuptured = (snap.healthyHostCells || 0) + (snap.infectedHostCells || 0) + (snap.latentHostCells || 0);
      var pct = Math.round((nonRuptured / snap.totalHostCells) * 100);
      if (pct < 100) S.recordPartialDamage(lastLaunchConfig.organId, pct);
    }
  }

  function transitToOrgan(targetOrganId) {
    if (!targetOrganId || !WD.organs[targetOrganId]) return;
    commitPartialTissueBeforeLeave();
    S.selectOrgan(targetOrganId);
    var cfg = S.getLaunchConfig(targetOrganId, { forceMode: 'free' });
    if (cfg.eventUid && cfg.difficulty === 'high') {
      if (battleCtrl) { battleCtrl.destroy(); battleCtrl = null; }
      switchView('strategy');
      openDispatchModal(targetOrganId, false);
      return;
    }
    if (!cfg.eventUid) cfg.roam = true;
    launchBattle(cfg);
    showBattleBanner('沿血管传送至 ' + WD.organs[targetOrganId].short + (cfg.roam ? '（和平区 · 自由溜达）' : '！'), 'good');
  }

  function launchBattle(config) {
    if (!config || config.locked) {
      if (A) A.play('deny');
      switchView('strategy');
      return;
    }
    unlockAudio();
    clearInputs();
    setDrawer(null);
    if (battleCtrl) { battleCtrl.destroy(); battleCtrl = null; }
    paused = false;
    boostOpen = false;
    introActive = false;
    lastLaunchConfig = config;
    lastBattleResult = null;

    var cmd = WD.commanders[config.commanderId] || WD.commanders.macrophage;
    el('hud-commander-name').textContent = cmd.short;
    el('btn-dash-name').textContent = cmd.dashName;
    el('pause-overlay').hidden = true;
    el('result-modal').hidden = true;
    el('boost-modal').hidden = true;
    el('boss-bar').hidden = true;
    el('wound-bar').hidden = true;
    el('intro-overlay').hidden = true;
    el('spectator-title').textContent = '正在观察【' + (WD.organs[config.organId] ? WD.organs[config.organId].short : '器官') + '】AI 防线实时运作';

    switchView('battle');
    renderLiveAlertsBar();
    if (A && A.play) A.play('ready');
    if (A && A.scene) {
      A.scene('playing', {
        map: (config.terrain === 'lung' || config.terrain === 'gut') ? config.terrain : 'skin',
        mode: 'campaign',
        boss: !!config.boss
      });
    }

    battleCtrl = B.create(battleCanvas, config, {
      onHud: updateBattleHud,
      onBanner: showBattleBanner,
      onOfferBoost: showBoostModal,
      onIntro: function (caption) {
        introActive = !!caption;
        el('intro-overlay').hidden = !caption;
        if (caption) el('intro-caption-text').textContent = caption;
      },
      onPortalTransit: function (targetOrganId) {
        if (config.mode === 'free') transitToOrgan(targetOrganId);
      },
      onSettle: function (result) {
        lastBattleResult = result;
        S.onBattleComplete(result);
      },
      onComplete: function (result) {
        if (battleCtrl) { battleCtrl.destroy(); battleCtrl = null; }
        clearInputs();
        if (!lastBattleResult) { lastBattleResult = result; S.onBattleComplete(result); }
        showResultModal(result);
      }
    });
    battleCtrl.start();
    if (config.spectator) {
      showBattleBanner('观战模式：正在实时观察防线 AI 运作，随时可点击「进入地图」亲自接管！', 'good');
    } else if (config.roam) {
      showBattleBanner('和平探索模式：可在人体组织与薄壁血管间自由溜达，经两端血管传送口前往其他器官！', 'good');
    }
  }

  function showResultModal(result) {
    if (A && A.scene) A.scene('result', null);
    if (A && A.play) A.play(result.won ? 'victory' : 'defeat');
    el('result-kicker').textContent = result.won ? 'MISSION CLEARED' : 'RETREAT TO MARROW';
    el('result-title').textContent = result.won
      ? (lastLaunchConfig && lastLaunchConfig.terminalMode ? '绝症终战 · 死守达成！' : '组织防线已稳固！')
      : '防线暂时失守';
    var durLine = '本次作战耗时 ' + fmtClock(result.duration) + '。';
    el('result-desc').textContent = result.won
      ? durLine + (lastLaunchConfig && lastLaunchConfig.terminalMode
        ? ' 你成功击破生物被膜母巢并在绝症狂潮中坚守到最后！'
        : ' 借调的 AI 免疫细胞已自动返回原驻防器官，爆裂消失的组织细胞将在战后缓慢再生。')
      : durLine + ' 细胞已撤回骨髓休整。可招募嗜酸/B 细胞或在高难度手动调兵后再战！';
    el('res-xp').textContent = '+' + result.xpEarned + ' XP';
    el('res-kills').textContent = String(result.kills);
    el('res-tissue').textContent = typeof result.totalHostCells === 'number' && result.totalHostCells > 0
      ? '健康 ' + (result.healthyHostCells || 0) + '/' + result.totalHostCells +
        (result.rupturedHostCells ? '（爆裂 ' + result.rupturedHostCells + '）' : '')
      : Math.round(typeof result.tissueIntegrityPct === 'number' ? result.tissueIntegrityPct : 100) + '%';
    el('res-allies').textContent = String(result.survivors);

    var retryBtn = el('btn-result-retry');
    var st = S.getState();
    var battleMode = (lastLaunchConfig && lastLaunchConfig.mode) || st.mode;
    if (!result.won) {
      retryBtn.textContent = '重新挑战本区域';
    } else if (battleMode === 'free') {
      var nextCfg = S.getLaunchConfig(result.organId || st.selectedOrgan, { forceMode: 'free' });
      retryBtn.textContent = nextCfg.eventUid ? '处理新告警：' + nextCfg.title : '继续溜达巡防';
    } else if (result.trackCompleted) {
      retryBtn.textContent = '本线战役全通 · 重玩终章';
    } else if (result.advancedStory) {
      var nextStory = S.getLaunchConfig(st.selectedOrgan, { forceMode: 'story' });
      retryBtn.textContent = '进入下一章节：' + nextStory.title;
    } else {
      retryBtn.textContent = '再次复战本章节';
    }
    el('result-modal').hidden = false;
    el('btn-result-back').focus();
  }

  // Body sandbox click & hover (Hierarchical Zoom -> Detailed Organ -> Spectator/Roam!)
  function canvasLogicalCoords(e) {
    if (S.clientToLogical) return S.clientToLogical(bodyCanvas, e.clientX, e.clientY);
    var rect = bodyCanvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (780 / (rect.width || 780)), y: (e.clientY - rect.top) * (560 / (rect.height || 560)) };
  }

  bodyCanvas.addEventListener('pointermove', function (e) {
    if (view !== 'strategy') return;
    var pt = canvasLogicalCoords(e);
    hoverHit = S.hitTestBody ? S.hitTestBody(pt.x, pt.y) : null;
    bodyCanvas.style.cursor = hoverHit ? 'pointer' : 'default';
  });

  bodyCanvas.addEventListener('pointerleave', function () { hoverHit = null; });

  bodyCanvas.addEventListener('click', function (e) {
    if (view !== 'strategy') return;
    unlockAudio();
    var pt = canvasLogicalCoords(e);
    var hit = S.hitTestBody ? S.hitTestBody(pt.x, pt.y) : null;
    if (!hit) return;
    if (hit.kind === 'region') {
      S.setZoomRegion(hit.id);
      if (A) A.play('discover');
      renderStrategyUI();
    } else if (hit.kind === 'organ') {
      var st = S.getState();
      S.selectOrgan(hit.id);
      if (A) A.play('flip');
      if (hit.id === 'marrow') {
        setDrawer('roster');
      } else if (st.zoomRegion) {
        // Image 3 flow: in zoomed region view, clicking a detailed organ opens Spectator/Roam in 1 click!
        var previewCfg = S.getLaunchConfig(hit.id);
        if (!previewCfg.locked) {
          enterSpectateOrRoam(hit.id);
          return;
        }
      }
      renderStrategyUI();
    }
  });

  function enterSpectateOrRoam(organId) {
    var st = S.getState();
    var targetId = organId || st.selectedOrgan;
    if (WD.organs[targetId] && WD.organs[targetId].hq) { setDrawer('roster'); return; }
    var cfg = S.getLaunchConfig(targetId);
    if (cfg.locked) {
      if (A) A.play('deny');
      showBattleBanner(cfg.lockedReason || '章节尚未解锁', 'warn');
      return;
    }
    if (st.mode === 'free' && !cfg.eventUid) {
      cfg = S.getLaunchConfig(targetId, { forceMode: 'free', roam: true });
    } else {
      cfg = S.getLaunchConfig(targetId, { spectator: true });
    }
    launchBattle(cfg);
  }

  // Event bindings
  el('btn-zoom-back').addEventListener('click', function () {
    unlockAudio(); S.setZoomRegion(null); if (A) A.play('flip'); renderStrategyUI();
  });

  el('btn-mode-story').addEventListener('click', function () {
    unlockAudio(); S.setMode('story'); if (A) A.play('flip'); renderStrategyUI();
  });

  el('btn-mode-free').addEventListener('click', function () {
    unlockAudio(); S.setMode('free'); if (A) A.play('discover'); renderStrategyUI();
  });

  el('btn-state-pill').addEventListener('click', function () { unlockAudio(); setDrawer('status'); });

  ['ops', 'roster', 'commander', 'status'].forEach(function (k) {
    el('rail-' + k).addEventListener('click', function () { unlockAudio(); if (A) A.play('flip'); setDrawer(k); });
  });
  el('btn-drawer-close').addEventListener('click', function () { setDrawer(null); });

  el('btn-track-normal').addEventListener('click', function () { unlockAudio(); S.setStoryTrack('normal'); if (A) A.play('flip'); renderStrategyUI(); });
  el('btn-track-dark').addEventListener('click', function () { unlockAudio(); S.setStoryTrack('dark'); if (A) A.play('boss_warn'); renderStrategyUI(); });

  document.querySelectorAll('[data-use-state]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      unlockAudio();
      var sid = btn.getAttribute('data-use-state');
      var cost = sid === 'antibiotic' ? 30 : sid === 'adrenaline' ? 25 : 15;
      var st = S.getState();
      if (st.xp < cost) { if (A) A.play('deny'); return; }
      if (S.applyBodyIntervention) {
        var ok = S.applyBodyIntervention(sid, cost);
        if (ok) { if (A) A.play('up'); renderStrategyUI(); }
      }
    });
  });

  el('btn-spectate-or-roam').addEventListener('click', function () {
    unlockAudio();
    enterSpectateOrRoam(S.getState().selectedOrgan);
  });

  el('btn-launch').addEventListener('click', function () {
    unlockAudio();
    var st = S.getState();
    var cfg = S.getLaunchConfig(st.selectedOrgan);
    if (cfg.locked && cfg.recommendedChapterId) {
      S.selectStoryChapter(cfg.recommendedChapterId);
      if (A) A.play('flip');
      renderStrategyUI();
      return;
    }
    if (st.mode === 'free' && cfg.eventUid && cfg.difficulty === 'high') {
      openDispatchModal(cfg.organId, false);
      return;
    }
    launchBattle(cfg);
  });

  // Spectator Join button
  el('btn-spectator-join').addEventListener('click', function () {
    if (!battleCtrl || !lastLaunchConfig) return;
    unlockAudio();
    if (lastLaunchConfig.mode === 'free' && lastLaunchConfig.difficulty === 'high' && lastLaunchConfig.eventUid) {
      openDispatchModal(lastLaunchConfig.organId, true);
      return;
    }
    var st = S.getState();
    var fresh = S.getLaunchConfig(lastLaunchConfig.organId, { forceMode: lastLaunchConfig.mode });
    el('spectator-bar').hidden = true;
    el('battle-controls-right').hidden = false;
    el('hp-panel').hidden = false;
    battleCtrl.joinBattle(st.commander, fresh.squad);
    showBattleBanner('指挥官已进入血管！沿薄壁窄缝突入接管战局！', 'good');
  });

  el('btn-spectator-back').addEventListener('click', exitBattleToStrategy);
  el('btn-skip-intro').addEventListener('click', function () { if (battleCtrl && battleCtrl.skipIntro) battleCtrl.skipIntro(); });

  el('btn-dispatch-cancel').addEventListener('click', function () {
    var resumeSpec = pendingDispatch && pendingDispatch.fromSpectator && battleCtrl;
    pendingDispatch = null;
    el('dispatch-modal').hidden = true;
    if (resumeSpec) battleCtrl.pause(false);
  });
  el('btn-dispatch-go').addEventListener('click', confirmDispatch);

  el('btn-help').addEventListener('click', function () { unlockAudio(); el('help-modal').hidden = false; });
  el('btn-help-close').addEventListener('click', function () { el('help-modal').hidden = true; });

  el('btn-audio').addEventListener('click', function () {
    unlockAudio(); audioEnabled = !audioEnabled;
    if (A) { A.enable(audioEnabled); A.music(audioEnabled); }
    el('btn-audio').textContent = audioEnabled ? '🔊' : '🔇';
  });

  el('btn-reset').addEventListener('click', function () {
    if (window.confirm('确认重置免疫沙盘存档（经验点、常规/暗黑剧情、部位容量与 AI 兵团恢复初始）？')) {
      S.resetSave(); renderStrategyUI();
    }
  });

  function setPaused(nextPaused) {
    if (!battleCtrl || boostOpen || introActive) return;
    paused = !!nextPaused;
    clearInputs();
    battleCtrl.pause(paused);
    el('pause-overlay').hidden = !paused;
    if (paused) el('btn-resume').focus();
    if (A && A.scene) A.scene(paused ? 'paused' : 'playing', lastLaunchConfig ? { map: 'skin', mode: 'campaign', boss: !!lastLaunchConfig.boss } : null);
  }

  function exitBattleToStrategy() {
    if (battleCtrl && battleCtrl.settleTerminalRetreat && battleCtrl.settleTerminalRetreat()) {
      return;
    }
    commitPartialTissueBeforeLeave();
    if (battleCtrl) { battleCtrl.destroy(); battleCtrl = null; }
    switchView('strategy');
  }

  el('btn-pause').addEventListener('click', function () { setPaused(!paused); });
  el('btn-resume').addEventListener('click', function () { setPaused(false); });
  el('btn-retreat').addEventListener('click', exitBattleToStrategy);
  el('btn-pause-exit').addEventListener('click', exitBattleToStrategy);
  el('btn-boost-exit').addEventListener('click', exitBattleToStrategy);
  el('btn-result-back').addEventListener('click', function () { el('result-modal').hidden = true; switchView('strategy'); });
  el('btn-result-retry').addEventListener('click', function () {
    el('result-modal').hidden = true;
    if (!lastLaunchConfig) { switchView('strategy'); return; }
    var st = S.getState();
    var m = lastLaunchConfig.mode || st.mode;
    var targetOrg = m === 'story' ? st.selectedOrgan : (lastLaunchConfig.organId || st.selectedOrgan);
    var cfg = S.getLaunchConfig(targetOrg, { forceMode: m });
    if (m === 'free' && cfg.eventUid && cfg.difficulty === 'high') {
      switchView('strategy');
      openDispatchModal(cfg.organId, false);
      return;
    }
    if (m === 'free' && !cfg.eventUid) cfg.roam = true;
    launchBattle(cfg);
  });

  ['engage', 'follow', 'hold'].forEach(function (ord) {
    el('order-' + ord).addEventListener('click', function () { if (battleCtrl) battleCtrl.setSquadOrder(ord); if (A) A.play('flip'); });
  });
  el('btn-dash').addEventListener('click', function () { if (battleCtrl && !boostOpen) battleCtrl.triggerDash(); });
  el('btn-skill2').addEventListener('click', function () { if (battleCtrl && !boostOpen && battleCtrl.triggerSecondSkill) battleCtrl.triggerSecondSkill(); });
  el('btn-flare').addEventListener('click', function () { if (battleCtrl && !boostOpen) battleCtrl.triggerFlare(); });

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    // Topmost modals always consume Escape / keys first so input never bleeds into the battle behind them!
    if (!el('help-modal').hidden) {
      if (k === 'escape') { e.preventDefault(); el('help-modal').hidden = true; }
      return;
    }
    if (pendingDispatch || !el('dispatch-modal').hidden) {
      if (k === 'escape') {
        e.preventDefault();
        var resumeSpec = pendingDispatch && pendingDispatch.fromSpectator && battleCtrl;
        pendingDispatch = null;
        el('dispatch-modal').hidden = true;
        if (resumeSpec) battleCtrl.pause(false);
      }
      return;
    }
    if (view !== 'battle' || !battleCtrl || boostOpen) return;
    if (introActive) {
      if ((k === ' ' || k === 'enter' || k === 'escape') && !e.repeat && battleCtrl.skipIntro) {
        e.preventDefault();
        battleCtrl.skipIntro();
      }
      return;
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
    if (k === 'escape' || k === 'p') { if (!e.repeat) setPaused(!paused); return; }
    if (paused) return;
    if (k === ' ' || k === 'j') { if (!e.repeat) battleCtrl.triggerDash(); return; }
    if (k === 'q') { if (!e.repeat && battleCtrl.triggerSecondSkill) battleCtrl.triggerSecondSkill(); return; }
    if (k === 'e' || k === 'k') { if (!e.repeat) battleCtrl.triggerFlare(); return; }
    if (k === '1') { if (!e.repeat) battleCtrl.setSquadOrder('engage'); return; }
    if (k === '2') { if (!e.repeat) battleCtrl.setSquadOrder('follow'); return; }
    if (k === '3') { if (!e.repeat) battleCtrl.setSquadOrder('hold'); return; }
    keys[k] = true;
    battleCtrl.setKeys(keys);
  });

  window.addEventListener('keyup', function (e) {
    var k = e.key.toLowerCase();
    if (keys[k]) { delete keys[k]; if (battleCtrl) battleCtrl.setKeys(keys); }
  });

  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) clearInputs();
    if (A && A.background) A.background(document.hidden);
  });
  window.addEventListener('storage', function () { if (view === 'strategy') renderStrategyUI(); });

  battleCanvas.addEventListener('pointerdown', function (e) {
    if (view !== 'battle' || !battleCtrl || paused || boostOpen || introActive || stick.active) return;
    unlockAudio();
    stick.active = true; stick.pointerId = e.pointerId;
    stick.originX = e.clientX; stick.originY = e.clientY;
    stick.dx = 0; stick.dy = 0;
    touchPad.style.left = e.clientX + 'px'; touchPad.style.top = e.clientY + 'px';
    touchKnob.style.transform = 'translate(0px, 0px)';
    touchPad.classList.add('visible');
    if (battleCanvas.setPointerCapture) { try { battleCanvas.setPointerCapture(e.pointerId); } catch (err) {} }
  });

  battleCanvas.addEventListener('pointermove', function (e) {
    if (!stick.active || e.pointerId !== stick.pointerId || !battleCtrl) return;
    var rx = e.clientX - stick.originX, ry = e.clientY - stick.originY;
    var maxR = 46, d = Math.hypot(rx, ry), clamped = Math.min(d, maxR);
    var nx = d > 4 ? rx / d : 0, ny = d > 4 ? ry / d : 0;
    stick.dx = nx * (clamped / maxR); stick.dy = ny * (clamped / maxR);
    touchKnob.style.transform = 'translate(' + (nx * clamped) + 'px, ' + (ny * clamped) + 'px)';
    battleCtrl.setPointer({ active: true, dx: stick.dx, dy: stick.dy });
  });

  function endStick(e) {
    if (!stick.active || (e && e.pointerId !== stick.pointerId)) return;
    stick.active = false; stick.pointerId = null; stick.dx = 0; stick.dy = 0;
    touchPad.classList.remove('visible');
    if (battleCtrl) battleCtrl.setPointer({ active: false, dx: 0, dy: 0 });
  }
  battleCanvas.addEventListener('pointerup', endStick);
  battleCanvas.addEventListener('pointercancel', endStick);
  battleCanvas.addEventListener('lostpointercapture', endStick);

  var prevTs = 0, uiRefreshAcc = 0, battleAlertAcc = 0;
  function mainLoop(ts) {
    var dt = prevTs ? Math.min(0.1, (ts - prevTs) / 1000) : 0.016;
    prevTs = ts;
    var st = S.getState();
    if (view === 'strategy') {
      if (st.mode === 'free') {
        var changed = S.tickLivingBody(dt);
        uiRefreshAcc += dt;
        if (changed) {
          uiRefreshAcc = 0;
          if (openDrawer === 'ops' || !openDrawer) renderStrategyUI();
          else refreshLiveTickUI();
        } else if (uiRefreshAcc >= 0.85) {
          uiRefreshAcc = 0;
          refreshLiveTickUI();
        }
      }
      S.renderBodyMap(bodyCanvas, ts / 1000, hoverHit);
    } else if (view === 'battle' && battleCtrl && !lastBattleResult && lastLaunchConfig && lastLaunchConfig.mode === 'free' && !paused && !boostOpen) {
      var bgChanged = S.tickLivingBody(dt * 0.65, lastLaunchConfig.organId);
      battleAlertAcc += dt;
      if (bgChanged || battleAlertAcc >= 1.2) {
        battleAlertAcc = 0;
        renderLiveAlertsBar();
      }
    }
    requestAnimationFrame(mainLoop);
  }

  S.init();
  renderStrategyUI();
  requestAnimationFrame(mainLoop);
});
