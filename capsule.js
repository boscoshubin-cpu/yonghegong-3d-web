'use strict';

(() => {
  const api = window.YHG3D;
  if (!api || typeof THREE === 'undefined') return;

  const {
    scene, player, journal, clickableProps,
    walkPlayerTo, doAction, playSound, showToast, spawnZenWord,
    surfaceYAt, allOverlays, awardMerit, onTick, onMoodChange,
    registerAction, registerArrival
  } = api;

  const STORAGE_KEY = 'yonghegong3d.capsules.v1';

  /* ================= 1. 五处时辰/天色秘境节点 ================= */
  const SECRETS = [
    {
      id: 'day',
      seal: 'day',
      name: '晴昼金砖',
      envLabel: '晴昼 · 宫廷金秋',
      clue: '切至「晴昼」，御道东侧金砖在日光下显现金色回纹。',
      x: 4.6,
      z: 5.6,
      color: 0xf4cf76,
      glow: '#ffe6a3',
      merit: 22,
      actionLabel: '轻拂金尘',
      isUnlocked: () => journal.mood === 'day'
    },
    {
      id: 'dusk',
      seal: 'dusk',
      name: '斜阳碑影',
      envLabel: '暮色 · 斜阳古刹',
      clue: '切至「暮色」，西侧石灯斜影指向古树根际的暗红封匣。',
      x: -4.8,
      z: 11.8,
      color: 0xf28b50,
      glow: '#ffb685',
      merit: 24,
      actionLabel: '拭去落叶',
      isUnlocked: () => journal.mood === 'dusk'
    },
    {
      id: 'night',
      seal: 'night',
      name: '夜宫萤匣',
      envLabel: '夜宫 · 灯影青金',
      clue: '切至「夜宫」，东廊灯火旁浮现青金琉璃微光。',
      x: 5.2,
      z: 13.6,
      color: 0x7be0d6,
      glow: '#a5f5ec',
      merit: 26,
      actionLabel: '循萤启匣',
      isUnlocked: () => journal.mood === 'night'
    },
    {
      id: 'snow',
      seal: 'snow',
      name: '雪封锦匣',
      envLabel: '飘雪 · 踏雪寻愿',
      clue: '开启顶部「飘雪」，西侧御阶旁凝出晶莹雪丘。',
      x: -4.2,
      z: 4.8,
      color: 0xdff2ff,
      glow: '#e8f6ff',
      merit: 25,
      actionLabel: '拂雪启封',
      isUnlocked: () => isSnowOn()
    },
    {
      id: 'coop',
      seal: 'coop',
      name: '同心金匣',
      envLabel: '同殿共修 · 双人合掘',
      clue: '位于御道中轴心印处；同殿有香客同行时双环大亮，合掘得双倍福德。',
      x: 0.0,
      z: 10.2,
      color: 0xff6e63,
      glow: '#ffae9e',
      merit: 36,
      actionLabel: '同心启印',
      isUnlocked: () => true
    }
  ];

  const SEAL_META = {
    day: { name: '晴昼印', tag: '晴昼金砖', color: '#f4cf76' },
    dusk: { name: '斜阳印', tag: '斜阳碑影', color: '#f28b50' },
    night: { name: '夜宫印', tag: '夜宫萤匣', color: '#7be0d6' },
    snow: { name: '飘雪印', tag: '雪封锦匣', color: '#d8f0ff' },
    coop: { name: '同心印', tag: '同心金匣', color: '#ff8a7a' }
  };

  const FALLBACK_CAPSULES = [
    { id: 'local_day_1', author: '京华听松', city: '北京', seal: 'day', wish: '愿今年所谋之事如秋阳朗照，步步生金，贵人自来。', blessings: 12 },
    { id: 'local_day_2', author: '青禾居士', city: '杭州', seal: 'day', wish: '在山寺殿前晒了十分钟太阳，愿掘出这只愿瓶的你万事顺遂。', blessings: 9 },
    { id: 'local_dusk_1', author: '晚照归舟', city: '南京', seal: 'dusk', wish: '斜阳染古刹时许下的愿：慢一点也没关系，终会抵达想去的地方。', blessings: 15 },
    { id: 'local_dusk_2', author: '疏影横斜', city: '成都', seal: 'dusk', wish: '愿工作少些内耗，多些欢喜，傍晚总有好风相迎。', blessings: 7 },
    { id: 'local_night_1', author: '夜泊听钟', city: '苏州', seal: 'night', wish: '深夜来山寺点一盏心灯，愿所有熬过的夜都化作明晨的底气。', blessings: 18 },
    { id: 'local_night_2', author: '望舒', city: '上海', seal: 'night', wish: '若你在夜色里掘出这瓶星光，愿你今夜好眠，明朝无忧。', blessings: 11 },
    { id: 'local_snow_1', author: '踏雪寻梅', city: '哈尔滨', seal: 'snow', wish: '古刹落雪最宜藏愿：愿旧岁风霜尽散，来年花开满途。', blessings: 21 },
    { id: 'local_snow_2', author: '知秋', city: '北京', seal: 'snow', wish: '把一张上上签封在雪里，谁在雪天挖到，便把这份好运分你一半。', blessings: 14 },
    { id: 'local_coop_1', author: '清风明月', city: '长安', seal: 'coop', wish: '同殿相逢即是缘，愿与你共分这一匣檀香福泽，所愿皆成。', blessings: 24 }
  ];

  const WISH_TEMPLATES = [
    '愿事业更上一层楼，所行皆坦途。',
    '愿掘出这只愿瓶的有缘人，近日常遇好消息。',
    '把焦虑留在山门外，带一身清风回去。',
    '愿家人平安顺遂，四季三餐安暖。'
  ];

  function isSnowOn() {
    const btn = document.getElementById('btn-snow');
    if (btn) return btn.getAttribute('aria-pressed') === 'true';
    return journal.snow !== false;
  }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function loadState() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) {}
    const today = todayKey();
    const state = {
      discovered: Array.isArray(raw && raw.discovered) ? raw.discovered : [],
      dugTodayDate: raw && raw.dugTodayDate === today ? today : today,
      dugTodayIds: raw && raw.dugTodayDate === today && Array.isArray(raw.dugTodayIds) ? raw.dugTodayIds : [],
      totalDug: Number(raw && raw.totalDug) || 0,
      blessedIds: Array.isArray(raw && raw.blessedIds) ? raw.blessedIds : [],
      collected: Array.isArray(raw && raw.collected) ? raw.collected.slice(0, 24) : [],
      buried: Array.isArray(raw && raw.buried) ? raw.buried.slice(0, 16) : []
    };
    return state;
  }

  const state = loadState();
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  let serverCapsules = [];
  function fetchCapsules() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    fetch('/api/capsule/list')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && Array.isArray(data.capsules)) serverCapsules = data.capsules;
      })
      .catch(() => {});
  }
  fetchCapsules();

  window.addEventListener('yhg:capsule_buried', e => {
    const d = e.detail;
    if (!d) return;
    const sealName = (SEAL_META[d.seal] && SEAL_META[d.seal].name) || '时辰印';
    showToast('香客「' + (d.author || '有缘人') + '」在庭院埋下了一枚「' + sealName + '」愿瓶', 3200);
    fetchCapsules();
  });

  /* ================= 2. 庭院 3D 秘境灵光信标 ================= */
  const nodeEntries = [];

  function buildNodeVisual(secret) {
    const group = new THREE.Group();
    const y = surfaceYAt(secret.x, secret.z);
    group.position.set(secret.x, y, secret.z);

    // 外圈呼吸符环
    const ringMat = new THREE.MeshBasicMaterial({
      color: secret.color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.58, 32), ringMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    group.add(outerRing);

    // 内圈光晕盘
    const discMat = new THREE.MeshBasicMaterial({
      color: secret.color,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(0.44, 24), discMat);
    innerDisc.rotation.x = -Math.PI / 2;
    innerDisc.position.y = 0.025;
    group.add(innerDisc);

    // 地面半露物：雪丘 / 琉璃愿瓶 / 金匣
    let coreMesh;
    if (secret.id === 'snow') {
      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.45, metalness: 0.08, emissive: 0x3b6078, emissiveIntensity: 0.25 })
      );
      mound.scale.set(1.2, 0.75, 1.2);
      coreMesh = mound;
    } else if (secret.id === 'coop') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xd49b38, roughness: 0.28, metalness: 0.78, emissive: 0x7c1c13, emissiveIntensity: 0.35 })
      );
      box.position.y = 0.11;
      coreMesh = box;
    } else {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, 0.28, 14),
        new THREE.MeshStandardMaterial({
          color: secret.color,
          roughness: 0.22,
          metalness: 0.35,
          emissive: secret.color,
          emissiveIntensity: 0.42,
          transparent: true,
          opacity: 0.88
        })
      );
      jar.position.y = 0.14;
      coreMesh = jar;
    }
    group.add(coreMesh);

    // 悬浮微光星点
    const sparks = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.045, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: secret.color, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(sparkGeo, sparkMat);
      sp.position.set(Math.cos(i * 1.57) * 0.32, 0.35 + i * 0.12, Math.sin(i * 1.57) * 0.32);
      group.add(sp);
      sparks.push(sp);
    }

    // 隐形点击区域，绑定自定义动作
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 1.2, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.y = 0.6;
    const actName = 'dig_' + secret.id;
    hit.userData.propAction = actName;
    group.add(hit);
    clickableProps.push(hit);

    registerAction(actName, () => {
      if (!secret.isUnlocked()) {
        showToast(secret.clue, 3200);
        return;
      }
      walkPlayerTo(secret.x, secret.z + 0.95, actName, Math.PI);
    });

    registerArrival(actName, () => {
      openDigModal(secret);
    });

    scene.add(group);
    return { secret, group, outerRing, innerDisc, ringMat, discMat, coreMesh, sparks, hit, visibleAlpha: 0 };
  }

  SECRETS.forEach(s => nodeEntries.push(buildNodeVisual(s)));

  // 埋愿时的临时地面金光涟漪
  const buryRipples = [];
  function spawnBuryRipple(x, z, colorHex) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0xf4cf76,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.35, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, surfaceYAt(x, z) + 0.04, z);
    scene.add(mesh);
    buryRipples.push({ mesh, mat, life: 0 });
  }

  /* ================= 3. 同殿合掘检测与距离感应 ================= */
  function getPeersNearCoop() {
    if (typeof api.getRemotePlayers !== 'function') return [];
    const peers = api.getRemotePlayers();
    const coop = SECRETS.find(s => s.id === 'coop');
    if (!coop) return [];
    return peers.filter(p => Math.hypot((p.x || 0) - coop.x, (p.z || 0) - coop.z) < 6.0);
  }

  function hasLivePeersInHall() {
    return typeof api.getRemotePlayers === 'function' && api.getRemotePlayers().length > 0;
  }

  function isDugToday(secretId) {
    return state.dugTodayIds.includes(secretId);
  }

  function getActiveNodes() {
    return nodeEntries.filter(n => n.secret.isUnlocked());
  }

  function getNearestActiveNode() {
    const active = getActiveNodes();
    if (!active.length) return null;
    // 优先引导今日未掘的秘境
    const undug = active.filter(n => !isDugToday(n.secret.id));
    const pool = undug.length ? undug : active;
    let best = null;
    let bestDist = Infinity;
    for (const n of pool) {
      const d = Math.hypot(player.x - n.secret.x, player.z - n.secret.z);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best ? { entry: best, dist: bestDist, undugCount: undug.length } : null;
  }

  /* ================= 4. DOM 元素与交互逻辑 ================= */
  const radarEl = document.getElementById('capsule-radar');
  const radarTitleEl = document.getElementById('capsule-radar-title');
  const radarSubEl = document.getElementById('capsule-radar-sub');
  const radarGoBtn = document.getElementById('capsule-radar-go');
  const radarBuryBtn = document.getElementById('capsule-radar-bury');

  const overlay = document.getElementById('capsule-overlay');
  const closeBtn = document.getElementById('close-capsule');
  const tabBtns = document.querySelectorAll('.cap-tab');
  const digView = document.getElementById('cap-dig-view');
  const buryView = document.getElementById('cap-bury-view');
  const codexView = document.getElementById('cap-codex-view');

  const digStageBox = document.getElementById('cap-dig-stage');
  const digRevealBox = document.getElementById('cap-reveal-stage');
  const digSpotName = document.getElementById('cap-spot-name');
  const digSpotHint = document.getElementById('cap-spot-hint');
  const digCoopBadge = document.getElementById('cap-coop-badge');
  const digSealBtn = document.getElementById('cap-seal-btn');
  const digSealLabel = document.getElementById('cap-seal-label');
  const digProgressFill = document.getElementById('cap-dig-fill');

  const revSealTag = document.getElementById('cap-rev-seal');
  const revAuthor = document.getElementById('cap-rev-author');
  const revWish = document.getElementById('cap-rev-wish');
  const revMerit = document.getElementById('cap-rev-merit');
  const revBlessBtn = document.getElementById('cap-rev-bless');
  const revNextBtn = document.getElementById('cap-rev-next');

  const buryInput = document.getElementById('cap-bury-input');
  const burySeals = document.querySelectorAll('.cap-seal-chip');
  const buryTemplatesEl = document.getElementById('cap-wish-templates');
  const burySubmitBtn = document.getElementById('cap-bury-submit');
  const codexListEl = document.getElementById('cap-codex-list');
  const codexStatsEl = document.getElementById('cap-codex-stats');
  const codexLogEl = document.getElementById('cap-codex-log');

  let activeSecret = SECRETS[0];
  let digTaps = 0;
  let currentRevealed = null;
  let selectedBurySeal = 'day';

  function openOverlay(tabName) {
    if (!overlay) return;
    if (Array.isArray(allOverlays)) {
      allOverlays.forEach(o => { if (o && o !== overlay) o.classList.add('hidden'); });
    }
    overlay.classList.remove('hidden');
    switchTab(tabName || 'dig');
  }

  function closeOverlay() {
    if (overlay) overlay.classList.add('hidden');
  }

  if (Array.isArray(allOverlays) && overlay) allOverlays.push(overlay);

  function switchTab(tab) {
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    if (digView) digView.classList.toggle('hidden', tab !== 'dig');
    if (buryView) buryView.classList.toggle('hidden', tab !== 'bury');
    if (codexView) codexView.classList.toggle('hidden', tab !== 'codex');
    if (tab === 'codex') renderCodex();
    if (tab === 'bury') syncBuryDefaultSeal();
  }

  tabBtns.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  if (closeBtn) closeBtn.addEventListener('click', closeOverlay);
  if (overlay) {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeOverlay();
    });
  }

  function syncBuryDefaultSeal() {
    if (isSnowOn()) selectedBurySeal = 'snow';
    else selectedBurySeal = ['day', 'dusk', 'night'].includes(journal.mood) ? journal.mood : 'day';
    burySeals.forEach(btn => btn.classList.toggle('active', btn.dataset.seal === selectedBurySeal));
  }

  burySeals.forEach(btn => {
    btn.addEventListener('click', () => {
      selectedBurySeal = btn.dataset.seal;
      burySeals.forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  if (buryTemplatesEl) {
    buryTemplatesEl.innerHTML = WISH_TEMPLATES.map(t => '<button type="button" class="q-chip">' + t + '</button>').join('');
    buryTemplatesEl.querySelectorAll('.q-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        if (buryInput) buryInput.value = chip.textContent;
      });
    });
  }

  function pickCapsuleForSecret(secret) {
    const sealKey = secret.id === 'coop' ? null : secret.seal;
    const pool = [...serverCapsules, ...FALLBACK_CAPSULES].filter(c => !sealKey || c.seal === sealKey);
    const list = pool.length ? pool : FALLBACK_CAPSULES;
    // 尽量避开最近已收藏的
    const seen = new Set(state.collected.slice(0, 6).map(x => x.id));
    const fresh = list.filter(c => !seen.has(c.id));
    const pickFrom = fresh.length ? fresh : list;
    return pickFrom[Math.floor(Math.random() * pickFrom.length)];
  }

  function openDigModal(secret) {
    activeSecret = secret;
    digTaps = 0;
    currentRevealed = null;
    openOverlay('dig');
    if (digStageBox) digStageBox.classList.remove('hidden');
    if (digRevealBox) digRevealBox.classList.add('hidden');
    if (digSpotName) digSpotName.textContent = secret.name + ' · ' + secret.envLabel;
    if (digSpotHint) {
      digSpotHint.textContent = isDugToday(secret.id)
        ? '今日已启封此地，再拂一轮仍可偶遇其他香客的新愿瓶'
        : '轻点或连续轻拂下方封印 3 次，启封藏于庭院的琉璃愿瓶';
    }
    if (digSealLabel) digSealLabel.textContent = secret.actionLabel + ' (0 / 3)';
    if (digProgressFill) digProgressFill.style.width = '0%';
    if (digCoopBadge) {
      if (secret.id === 'coop') {
        const peers = getPeersNearCoop();
        const hasAny = hasLivePeersInHall();
        digCoopBadge.classList.remove('hidden');
        digCoopBadge.textContent = peers.length
          ? '✨ 检测到同殿香客「' + peers[0].nickname + '」共鸣，合掘享双倍福德'
          : (hasAny ? '同殿有实时香客在线 · 靠近合掘可享双倍福德（亦可独自启印）' : '同心心印已感应 · 独自启印也可收获双倍静心福德');
      } else {
        digCoopBadge.classList.add('hidden');
      }
    }
    player.pose = 'bow';
    player.poseUntil = api.getClockTime() + 1.2;
    playSound('jade');
  }

  function completeDig() {
    const cap = pickCapsuleForSecret(activeSecret);
    currentRevealed = cap;
    const firstTimeToday = !isDugToday(activeSecret.id);
    const isCoopBoost = activeSecret.id === 'coop' && (getPeersNearCoop().length > 0 || hasLivePeersInHall());
    const meritGain = firstTimeToday ? (isCoopBoost ? activeSecret.merit + 12 : activeSecret.merit) : 8;

    if (!state.discovered.includes(activeSecret.id)) state.discovered.push(activeSecret.id);
    if (!state.dugTodayIds.includes(activeSecret.id)) state.dugTodayIds.push(activeSecret.id);
    state.totalDug += 1;
    state.collected.unshift({
      id: cap.id,
      author: cap.author,
      city: cap.city || '京城',
      seal: activeSecret.id,
      wish: cap.wish,
      dugAt: Date.now()
    });
    if (state.collected.length > 24) state.collected.length = 24;
    saveState();

    awardMerit(activeSecret.name, meritGain, true);
    playSound('bell');
    spawnZenWord('启封 · ' + activeSecret.name);

    if (digStageBox) digStageBox.classList.add('hidden');
    if (digRevealBox) digRevealBox.classList.remove('hidden');
    const sm = SEAL_META[activeSecret.id] || SEAL_META.day;
    if (revSealTag) revSealTag.textContent = sm.name + ' · ' + sm.tag;
    if (revAuthor) revAuthor.textContent = (cap.author || '有缘香客') + ' · ' + (cap.city || '京城');
    if (revWish) revWish.textContent = '「' + cap.wish + '」';
    if (revMerit) {
      revMerit.textContent = firstTimeToday
        ? '秘境启封奖励：+' + meritGain + ' 福德（已收录至秘境图鉴 ' + state.discovered.length + '/5）'
        : '偶遇香客愿瓶：+' + meritGain + ' 福德';
    }
    if (revBlessBtn) {
      const already = state.blessedIds.includes(cap.id);
      revBlessBtn.disabled = already;
      revBlessBtn.textContent = already ? '已回赠祝愿' : '回赠一缕祝愿（+8 福德）';
    }
  }

  if (digSealBtn) {
    digSealBtn.addEventListener('click', () => {
      digTaps += 1;
      digSealBtn.classList.remove('cap-shake');
      void digSealBtn.offsetWidth;
      digSealBtn.classList.add('cap-shake');
      playSound('jade');
      const pct = Math.min(100, Math.round((digTaps / 3) * 100));
      if (digProgressFill) digProgressFill.style.width = pct + '%';
      if (digSealLabel) digSealLabel.textContent = activeSecret.actionLabel + ' (' + Math.min(3, digTaps) + ' / 3)';
      if (digTaps >= 3) {
        setTimeout(completeDig, 180);
      }
    });
  }

  if (revBlessBtn) {
    revBlessBtn.addEventListener('click', () => {
      if (!currentRevealed || state.blessedIds.includes(currentRevealed.id)) return;
      state.blessedIds.push(currentRevealed.id);
      if (state.blessedIds.length > 60) state.blessedIds.shift();
      saveState();
      revBlessBtn.disabled = true;
      revBlessBtn.textContent = '已回赠祝愿 ✓';
      awardMerit('回赠祝愿', 8, true);
      playSound('bow');
      spawnZenWord('善念回响');
      showToast('已向「' + (currentRevealed.author || '有缘香客') + '」回赠一缕祝愿', 2600);
      const id = typeof api.getWorldIdentity === 'function' ? api.getWorldIdentity() : null;
      if (location.protocol === 'http:' || location.protocol === 'https:') {
        fetch('/api/capsule/bless', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: currentRevealed.id, fromName: (id && id.nickname) || '有缘香客' })
        }).catch(() => {});
      }
    });
  }

  if (revNextBtn) {
    revNextBtn.addEventListener('click', () => {
      closeOverlay();
      guideToNearestSecret();
    });
  }

  /* ================= 5. 埋藏琉璃愿瓶 ================= */
  if (burySubmitBtn) {
    burySubmitBtn.addEventListener('click', () => {
      const wish = buryInput ? buryInput.value.trim() : '';
      if (!wish) {
        showToast('请先写下一句心愿，或点下方快捷愿语', 2400);
        return;
      }
      const id = typeof api.getWorldIdentity === 'function' ? api.getWorldIdentity() : null;
      let city = '北京';
      try {
        const fp = JSON.parse(localStorage.getItem('yonghegong3d.fate.profile.v1') || 'null');
        if (fp && fp.city) city = fp.city;
      } catch (e) {}

      const payload = {
        uid: id ? id.uid : '',
        author: (id && id.nickname) || (api.getCurrentTemple && api.getCurrentTemple() === 'jiuhua' ? '九华山香客' : '雍和宫香客'),
        city,
        seal: selectedBurySeal,
        wish,
        x: Number(player.x.toFixed(2)),
        z: Number(player.z.toFixed(2))
      };

      const sealInfo = SEAL_META[selectedBurySeal] || SEAL_META.day;
      state.buried.unshift({
        id: 'mine_' + Date.now().toString(36),
        seal: selectedBurySeal,
        wish,
        createdAt: Date.now()
      });
      if (state.buried.length > 16) state.buried.length = 16;
      saveState();

      if (buryInput) buryInput.value = '';
      closeOverlay();
      player.pose = 'bow';
      player.poseUntil = api.getClockTime() + 1.4;
      spawnBuryRipple(player.x, player.z, (SECRETS.find(s => s.id === selectedBurySeal) || SECRETS[0]).color);
      awardMerit('埋藏愿瓶', 15, true);
      playSound('jade');
      spawnZenWord('封愿入土');
      showToast('已以「' + sealInfo.name + '」埋下愿瓶，有缘人切至此天色即可掘出 ✨', 3600);

      if (location.protocol === 'http:' || location.protocol === 'https:') {
        fetch('/api/capsule/bury', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
          .then(() => fetchCapsules())
          .catch(() => {});
      }
    });
  }

  /* ================= 6. 秘境图鉴渲染 ================= */
  function renderCodex() {
    if (codexStatsEl) {
      codexStatsEl.textContent = '已解锁秘境 ' + state.discovered.length + ' / 5 · 累计启封 ' + state.totalDug + ' 次 · 已埋愿瓶 ' + state.buried.length + ' 只';
    }
    if (codexListEl) {
      codexListEl.innerHTML = SECRETS.map(s => {
        const found = state.discovered.includes(s.id);
        const activeNow = s.isUnlocked();
        const badge = found ? '已录' : (activeNow ? '当前显现' : '待换天色');
        return '<div class="cap-codex-item ' + (found ? 'found' : '') + (activeNow ? ' active-env' : '') + '" data-sid="' + s.id + '">' +
          '<div class="cap-codex-head"><span class="cap-codex-name">' + s.name + '</span><span class="c-badge">' + badge + '</span></div>' +
          '<div class="cap-codex-clue">' + s.clue + '</div>' +
        '</div>';
      }).join('');
      codexListEl.querySelectorAll('.cap-codex-item').forEach(item => {
        item.addEventListener('click', () => {
          const s = SECRETS.find(x => x.id === item.dataset.sid);
          if (!s) return;
          if (!s.isUnlocked()) {
            showToast(s.clue, 3200);
            return;
          }
          closeOverlay();
          walkPlayerTo(s.x, s.z + 0.95, 'dig_' + s.id, Math.PI);
          showToast('正在前往「' + s.name + '」…', 2000);
        });
      });
    }
    if (codexLogEl) {
      if (!state.collected.length) {
        codexLogEl.innerHTML = '<div class="cap-empty">尚未掘出香客愿瓶，快去庭院循光寻迹吧。</div>';
      } else {
        codexLogEl.innerHTML = state.collected.slice(0, 6).map(c => {
          const sm = SEAL_META[c.seal] || SEAL_META.day;
          return '<div class="cap-log-item"><div class="cap-log-meta"><span>' + c.author + ' · ' + (c.city || '京城') + '</span><span>' + sm.name + '</span></div><div class="cap-log-wish">「' + c.wish + '」</div></div>';
        }).join('');
      }
    }
  }

  /* ================= 7. 寻迹引导 & 底部按钮接入 ================= */
  function guideToNearestSecret() {
    const info = getNearestActiveNode();
    if (!info) {
      showToast('尝试切换顶部「天色」或开启「飘雪」，唤醒对应时辰秘境', 3200);
      return;
    }
    const s = info.entry.secret;
    if (info.dist < 3.0) {
      openDigModal(s);
    } else {
      walkPlayerTo(s.x, s.z + 0.95, 'dig_' + s.id, Math.PI);
      showToast('循灵光前往「' + s.name + '」…', 2200);
    }
  }

  if (radarGoBtn) radarGoBtn.addEventListener('click', guideToNearestSecret);
  if (radarBuryBtn) radarBuryBtn.addEventListener('click', () => openOverlay('bury'));

  registerAction('capsule', () => {
    const info = getNearestActiveNode();
    if (info && info.dist < 3.2) {
      openDigModal(info.entry.secret);
    } else {
      openOverlay('codex');
    }
  });

  // 监听天色或飘雪切换，主动提示新显现的秘境
  function announceEnvShift() {
    const newlyAvailable = SECRETS.filter(s => s.id !== 'coop' && s.isUnlocked() && !isDugToday(s.id));
    if (newlyAvailable.length) {
      const names = newlyAvailable.map(s => '「' + s.name + '」').join('、');
      showToast('天色流转，庭院显现秘境：' + names, 3200);
    }
  }
  onMoodChange.push(announceEnvShift);
  const snowBtn = document.getElementById('btn-snow');
  if (snowBtn) {
    snowBtn.addEventListener('click', () => setTimeout(announceEnvShift, 80));
  }

  /* ================= 8. 每帧更新 3D 秘境光效与距离雷达 ================= */
  let radarTimer = 0;

  onTick.push((t, dt) => {
    const peersNearCoop = getPeersNearCoop().length;

    for (const n of nodeEntries) {
      const unlocked = n.secret.isUnlocked();
      const targetAlpha = unlocked ? 1 : 0;
      n.visibleAlpha += (targetAlpha - n.visibleAlpha) * Math.min(1, dt * 4.5);
      n.group.visible = n.visibleAlpha > 0.02;
      if (!n.group.visible) continue;

      const dug = isDugToday(n.secret.id);
      const pulse = 0.5 + 0.5 * Math.sin(t * (n.secret.id === 'coop' && peersNearCoop ? 4.8 : 2.6) + n.secret.x);
      const scale = 0.92 + pulse * 0.16;
      n.outerRing.scale.set(scale, scale, 1);
      n.ringMat.opacity = (dug ? 0.28 : 0.72) * n.visibleAlpha * (0.75 + pulse * 0.25);
      n.discMat.opacity = (dug ? 0.09 : 0.24) * n.visibleAlpha;

      n.coreMesh.rotation.y += dt * (n.secret.id === 'coop' ? 0.9 : 0.45);
      n.sparks.forEach((sp, i) => {
        const ang = t * 1.4 + i * 1.57;
        sp.position.x = Math.cos(ang) * 0.34;
        sp.position.z = Math.sin(ang) * 0.34;
        sp.position.y = 0.28 + ((t * 0.45 + i * 0.25) % 0.85);
        sp.rotation.y = t * 2.0;
      });
    }

    // 埋愿涟漪扩散消散
    for (let i = buryRipples.length - 1; i >= 0; i--) {
      const r = buryRipples[i];
      r.life += dt;
      const p = r.life / 1.4;
      if (p >= 1) {
        scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mat.dispose();
        buryRipples.splice(i, 1);
      } else {
        const s = 1 + p * 4.5;
        r.mesh.scale.set(s, s, 1);
        r.mat.opacity = (1 - p) * 0.8;
      }
    }

    // 每 0.25s 刷新一次感应胶囊 HUD
    radarTimer += dt;
    if (radarTimer >= 0.25 && radarEl) {
      radarTimer = 0;
      const info = getNearestActiveNode();
      if (!info) return;
      const s = info.entry.secret;
      const d = info.dist;
      const close = d < 3.0;
      radarEl.classList.toggle('is-hot', close);
      if (radarTitleEl) {
        if (close) {
          radarTitleEl.textContent = '近处 · ' + s.name;
        } else if (d < 7.5) {
          radarTitleEl.textContent = '灵光渐近 · ' + s.name + ' (' + Math.round(d) + '步)';
        } else {
          radarTitleEl.textContent = '时辰秘境 · ' + s.name;
        }
      }
      if (radarSubEl) {
        if (info.undugCount === 0) {
          radarSubEl.textContent = '当前天色已探明 · 切换天色/飘雪解锁更多（' + state.discovered.length + '/5）';
        } else {
          radarSubEl.textContent = '当前天色显现 ' + info.undugCount + ' 处未掘秘境 · 图鉴 ' + state.discovered.length + '/5';
        }
      }
      if (radarGoBtn) radarGoBtn.textContent = close ? '启掘' : '寻迹';
    }
  });
})();
