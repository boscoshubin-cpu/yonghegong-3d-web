'use strict';

(() => {
  const api = window.YHG3D;
  if (!api || typeof THREE === 'undefined') return;

  const {
    scene, player, camState, HALL_Y, clickableProps,
    marbleMat, goldMat, antiqueGoldMat,
    buddhaSpot, walkPlayerTo, playSound, showToast,
    spawnZenWord, awardMerit, makeTex, onTick, registerAction, registerArrival
  } = api;

  const TEMPLE_STORAGE_KEY = 'sansa3d.temple.v1';

  /* ================= 1. 九华山五大名刹档案（地藏道场 · 莲花佛国） ================= */
  const JIUHUA_HALLS = [
    {
      id: 'huacheng',
      tabLabel: '① 化城寺·开山祖寺',
      short: '化城寺',
      plaque: '化  城  寺',
      deity: '释迦牟尼佛 · 金地藏开山道场',
      wish: '主求：初心不改 · 顺遂开运',
      desc: '九华山开山祖寺，四面环山如莲瓣合抱；金乔觉渡海来此结茅修行，钟声回荡山谷。',
      coupletUp: '莲花佛国千年钟磬鸣清晓',
      coupletDown: '地藏道场万壑云烟护古禅',
      camDist: 10.6, camPitch: 0.2, spotInt: 1.48
    },
    {
      id: 'roushen',
      tabLabel: '② 肉身宝殿·地藏菩萨',
      short: '肉身宝殿',
      plaque: '肉 身 宝 殿',
      deity: '金地藏塔 · 殿中有塔',
      wish: '主求：祈福消灾 · 护佑家宅平安',
      desc: '神光岭上，红墙围合重檐铁瓦。循石阶入殿，可见七层八面木塔。',
      coupletUp: '众生度尽方证菩提大愿',
      coupletDown: '地狱未空誓不成佛慈心',
      camDist: 10.8, camPitch: 0.19, spotInt: 1.62
    },
    {
      id: 'baisui',
      tabLabel: '③ 百岁宫·无瑕真身',
      short: '百岁宫',
      plaque: '百  岁  宫',
      deity: '应身菩萨 · 悬空古刹金像',
      wish: '主求：延年益寿 · 身心康宁',
      desc: '倚摩空岭绝壁而建，与天然睡佛遥相呼应，山风穿廊、长明莲灯守护安康。',
      coupletUp: '百岁清修松月常伴禅心定',
      coupletDown: '千峰叠翠云海长浮福寿绵',
      camDist: 10.4, camPitch: 0.2, spotInt: 1.45
    },
    {
      id: 'tiantai',
      tabLabel: '④ 天台禅寺·莲花绝顶',
      short: '天台禅寺',
      plaque: '天 台 禅 寺',
      deity: '天台地藏金像 · 古拜经台',
      wish: '主求：登高破局 · 智慧大开',
      desc: '天台峰上，寺院依崖而建。沿石阶走向拱门，抬头可见“中天世界”四字。',
      coupletUp: '非到天台焉知九华云海阔',
      coupletDown: '登临绝顶方悟禅心日月明',
      camDist: 11.2, camPitch: 0.17, spotInt: 1.55
    },
    {
      id: 'zhiyuan',
      tabLabel: '⑤ 祇园禅寺·四大丛林',
      short: '祇园禅寺',
      plaque: '祇 园 禅 寺',
      deity: '大雄宝殿 · 庄严三宝金尊',
      wish: '主求：合家和睦 · 福慧圆满',
      desc: '九华山四大丛林之首，徽派飞檐与禅院黄墙相映，晨钟暮鼓声中祈愿家宅安宁。',
      coupletUp: '祇树花开迎四海清净善信',
      coupletDown: '莲台灯朗照千家和顺平安',
      camDist: 10.8, camPitch: 0.19, spotInt: 1.5
    }
  ];

  const YONGHE_TAB_LABELS = [
    { id: 'yonghemen', label: '① 雍和门·笑佛' },
    { id: 'yonghegong', label: '② 雍和宫·三世佛' },
    { id: 'yongyou', label: '③ 永佑殿·药师佛' },
    { id: 'falun', label: '④ 法轮殿·宗喀巴' },
    { id: 'wanfu', label: '⑤ 万福阁·18米大佛' }
  ];

  const jiuhuaWorldGroup = new THREE.Group();
  jiuhuaWorldGroup.name = 'Jiuhua';
  jiuhuaWorldGroup.visible = false;
  scene.add(jiuhuaWorldGroup);

  // P3: 懒初始化九华山 3D 场景与云海，避免雍和宫首屏同步跑纹理噪点阻塞主线程
  let landscape = null;
  const cloudBands = [];
  let cloudsBuilt = false;

  function ensureClouds() {
    if (cloudsBuilt) return;
    cloudsBuilt = true;
    const cloudTex = makeTex(256, 128, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.48);
      g.addColorStop(0, 'rgba(244, 249, 255, 0.56)');
      g.addColorStop(0.55, 'rgba(226, 238, 248, 0.24)');
      g.addColorStop(1, 'rgba(226, 238, 248, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
    const cloudMat = new THREE.MeshBasicMaterial({
      map: cloudTex, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide
    });
    for (let i = 0; i < 10; i++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(34 + (i % 3) * 12, 11 + (i % 2) * 4), cloudMat);
      const baseX = -52 + i * 12;
      const baseY = 12 + (i % 4) * 3.2;
      const baseZ = -32 - (i % 3) * 8;
      plane.position.set(baseX, baseY, baseZ);
      jiuhuaWorldGroup.add(plane);
      cloudBands.push({ mesh: plane, baseX, speed: 0.55 + (i % 3) * 0.25, phase: i * 1.1 });
    }
  }

  function getLandscape() {
    if (!landscape) {
      landscape = api.buildJiuhua(jiuhuaWorldGroup);
      ensureClouds();
    }
    return landscape;
  }

  // 3.4 九华幽冥古铜钟亭（位于庭院东南侧，含蒲牢吊环与撞钟木槌）
  const bellGroup = new THREE.Group();
  bellGroup.position.set(9.2, 0, 8.6);
  const bellBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 2.0), marbleMat);
  bellBase.position.y = 0.17;
  bellGroup.add(bellBase);
  const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c2418, roughness: 0.58 });
  for (const sx of [-0.88, 0.88]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.75, 10), frameWoodMat);
    post.position.set(sx, 1.65, 0);
    post.castShadow = true;
    bellGroup.add(post);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 0.28), frameWoodMat);
  topBeam.position.y = 3.05;
  topBeam.castShadow = true;
  bellGroup.add(topBeam);

  // P0: 铜钟蒲牢吊钮、铁环与横梁连接，消除悬空缝隙
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 2.96, 0);
  const bellBronzeMat = new THREE.MeshStandardMaterial({ color: 0x453b2c, metalness: 0.82, roughness: 0.28 });
  const hangerRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 8, 16), antiqueGoldMat);
  hangerRing.position.y = -0.10;
  bellPivot.add(hangerRing);
  const pulaoKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.24, 12), antiqueGoldMat);
  pulaoKnob.position.y = -0.24;
  bellPivot.add(pulaoKnob);
  const bellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.58, 1.28, 22), bellBronzeMat);
  bellMesh.position.y = -0.94;
  bellMesh.castShadow = true;
  bellMesh.userData.propAction = 'jiuhua_bell';
  bellPivot.add(bellMesh);
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 8, 22), antiqueGoldMat);
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.y = -1.56;
  bellPivot.add(bellRim);
  bellGroup.add(bellPivot);

  // P0: 悬吊式撞钟木槌（随撞钟动作前后摆动击打钟腰）
  const strikerPivot = new THREE.Group();
  strikerPivot.position.set(0, 2.95, 0.86);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8d6c45, roughness: 0.85 });
  for (const rz of [-0.28, 0.28]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 6), ropeMat);
    rope.position.set(0, -0.56, rz);
    strikerPivot.add(rope);
  }
  const strikerLog = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.08, 12), frameWoodMat);
  strikerLog.rotation.x = Math.PI / 2;
  strikerLog.position.set(0, -1.12, 0);
  strikerLog.castShadow = true;
  strikerLog.userData.propAction = 'jiuhua_bell';
  strikerPivot.add(strikerLog);
  const strikerCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), goldMat);
  strikerCap.position.set(0, -1.12, -0.54);
  strikerPivot.add(strikerCap);
  bellGroup.add(strikerPivot);

  clickableProps.push(bellMesh, strikerLog);
  jiuhuaWorldGroup.add(bellGroup);

  let bellSwing = 0;
  let strikerSwing = 0;
  registerAction('jiuhua_bell', () => {
    if (currentTemple !== 'jiuhua') return;
    walkPlayerTo(9.2, 10.4, 'jiuhua_bell_arrive', 0.08);
  });
  registerArrival('jiuhua_bell_arrive', () => {
    bellSwing = 1.0;
    strikerSwing = 1.0;
    player.pose = 'bow';
    player.poseUntil = api.getClockTime() + 1.5;
    playSound('bell');
    spawnZenWord('洪钟涤心');
    awardMerit('bell', 6, true);
    showToast('撞响九华山幽冥洪钟 · 钟声绕峰，祈愿家宅安康（+6 福德）', 3200);
  });

  // P2: 九华山模式下将底部「转经」按钮切换为「撞钟」
  const WHEEL_SVG = '<rect x="7.5" y="6" width="9" height="12" rx="2"/><path d="M12 3v3M12 18v3M7.5 10h9M7.5 14h9"/>';
  const BELL_SVG = '<path d="M12 4v2M8 16h8l-1-6a3 3 0 00-6 0l-1 6z"/><path d="M6.5 16h11M10.5 18a1.5 1.5 0 003 0"/>';
  function syncWheelOrBellDock(isJiuhua) {
    const btn = document.querySelector('.dock-btn[data-act="wheel"]');
    if (!btn) return;
    const txt = btn.querySelector('.dock-txt');
    const svg = btn.querySelector('.dock-svg');
    if (txt) txt.textContent = isJiuhua ? '撞钟' : '转经';
    if (svg) svg.innerHTML = isJiuhua ? BELL_SVG : WHEEL_SVG;
  }

  /* ================= 5. 名刹切换引擎（雍和宫 ↔ 九华山） ================= */
  let currentTemple = 'yonghegong';
  let activeJiuhuaHall = 'roushen';

  function selectJiuhuaHall(hallId, moveCamera) {
    const cfg = JIUHUA_HALLS.find(h => h.id === hallId) || JIUHUA_HALLS[1];
    activeJiuhuaHall = cfg.id;
    api.setCurrentHallId(cfg.id);
    api.syncHallBadges();

    getLandscape().visit(cfg);
    if (buddhaSpot) buddhaSpot.intensity = cfg.spotInt;

    const tabs = document.querySelectorAll('.hall-tab');
    tabs.forEach((btn, idx) => {
      const h = JIUHUA_HALLS[idx];
      if (!h) return;
      btn.classList.toggle('active', h.id === cfg.id);
    });

    const titleEl = document.getElementById('deity-title');
    const wishEl = document.getElementById('deity-wish');
    const descEl = document.getElementById('deity-desc');
    if (titleEl) titleEl.textContent = cfg.short + ' · ' + cfg.deity;
    if (wishEl) wishEl.textContent = cfg.wish;
    if (descEl) descEl.textContent = cfg.desc;
    const hallMenuBtn = document.getElementById('hall-menu');
    if (hallMenuBtn) hallMenuBtn.textContent = cfg.short;

    if (moveCamera) {
      playSound('bell');
      // P1: 与雍和宫交互保持一致，点选五殿标签直接步入殿内礼佛
      camState.inHallView = true;
      walkPlayerTo(0, -11.8, '', HALL_Y + 0.12);
      camState.dist = cfg.camDist || 10.8;
      camState.pitch = cfg.camPitch || 0.2;
      camState.yaw = 0;
      const viewTxt = document.getElementById('view-txt');
      if (viewTxt) viewTxt.textContent = '出庭院';
      showToast(cfg.short + ' · ' + cfg.tabLabel.split('·')[1], 1800);
    }
  }

  function applyTemple(templeId, silent) {
    const isJiuhua = templeId === 'jiuhua';
    document.body.classList.toggle('jiuhua', isJiuhua);
    document.getElementById('route-title').textContent = isJiuhua ? '九华山' : '雍和宫';
    currentTemple = isJiuhua ? 'jiuhua' : 'yonghegong';
    try { localStorage.setItem(TEMPLE_STORAGE_KEY, currentTemple); } catch (e) {}

    if (typeof api.setTempleMode === 'function') api.setTempleMode(currentTemple);
    jiuhuaWorldGroup.visible = isJiuhua;

    api.beijing.visible = !isJiuhua;
    for (const crown of api.fateCrowns || []) crown.visible = !isJiuhua;
    if (isJiuhua) {
      getLandscape().enable(true);
    } else if (landscape) {
      landscape.enable(false);
    }
    api.syncSnowControl();
    syncWheelOrBellDock(isJiuhua);

    // 同步顶部品牌、按钮与网页标题
    const sealEl = document.querySelector('.brand-seal');
    const brandNameEl = document.querySelector('.brand-name');
    const templeBtnSpan = document.querySelector('#btn-temple span');
    const viewStatueBtn = document.getElementById('view-statue');
    if (isJiuhua) {
      document.title = '松间山寺 · 九华山';
      if (sealEl) sealEl.textContent = '华';
      if (brandNameEl) brandNameEl.innerHTML = '安徽<span class="brand-site"> · 九华山</span>';
      if (templeBtnSpan) templeBtnSpan.textContent = '九华山';
      if (viewStatueBtn) viewStatueBtn.disabled = false;
    } else {
      document.title = '松间山寺 · 雍和宫';
      if (sealEl) sealEl.textContent = '雍';
      if (brandNameEl) brandNameEl.innerHTML = '北京<span class="brand-site"> · 雍和宫</span>';
      if (templeBtnSpan) templeBtnSpan.textContent = '雍和宫';
      if (viewStatueBtn) viewStatueBtn.disabled = false;
    }

    // 同步左侧五殿按钮文案与点击绑定
    const tabs = document.querySelectorAll('.hall-tab');
    if (isJiuhua) {
      tabs.forEach((btn, idx) => {
        const h = JIUHUA_HALLS[idx];
        if (!h) return;
        btn.dataset.hall = h.id;
        btn.textContent = h.tabLabel;
        btn.onclick = () => selectJiuhuaHall(h.id, true);
      });
      selectJiuhuaHall(activeJiuhuaHall, false);
    } else {
      tabs.forEach((btn, idx) => {
        const h = YONGHE_TAB_LABELS[idx];
        if (!h) return;
        btn.dataset.hall = h.id;
        btn.textContent = h.label;
        btn.onclick = () => {
          if (typeof api.selectYongheHall === 'function') api.selectYongheHall(h.id, true);
        };
      });
      if (typeof api.selectYongheHall === 'function') api.selectYongheHall('yonghegong', false);
      const hallMenuBtn = document.getElementById('hall-menu');
      if (hallMenuBtn) hallMenuBtn.textContent = '雍和宫';
    }

    // 更新名刹巡礼弹窗选中状态
    document.querySelectorAll('.temple-item[data-temple]').forEach(card => {
      const active = card.dataset.temple === currentTemple;
      card.classList.toggle('active', active);
      const badge = card.querySelector('.t-badge');
      if (badge) badge.textContent = active ? '当前所在' : '点击前往';
    });

    if (Array.isArray(api.onTempleChange)) {
      api.onTempleChange.forEach(fn => { try { fn(currentTemple); } catch (e) {} });
    }

    if (!silent) {
      const ov = document.getElementById('temple-overlay');
      if (ov) ov.classList.add('hidden');
      playSound('bell');
      camState.inHallView = false;
      camState.dist = 16.5;
      camState.pitch = 0.22;
      camState.yaw = 0;
      const viewTxt = document.getElementById('view-txt');
      if (viewTxt) viewTxt.textContent = '进大殿';
      if (isJiuhua) getLandscape().arrive();
      else walkPlayerTo(0, 12.6, '');
      showToast(
        isJiuhua
          ? '九华山 · 云海钟声'
          : '雍和宫 · 银杏古道',
        1800
      );
    }
  }

  // 绑定名刹巡礼弹窗点击
  document.querySelectorAll('.temple-item[data-temple]').forEach(card => {
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); card.click(); }
    });
    card.addEventListener('click', () => {
      const target = card.dataset.temple;
      if (!target) return;
      if (target === currentTemple) {
        const ov = document.getElementById('temple-overlay');
        if (ov) ov.classList.add('hidden');
        return;
      }
      applyTemple(target, false);
    });
  });

  /* ================= 6. 每帧动画：云海流动 & 古钟木槌余摆 ================= */
  onTick.push((t, dt) => {
    if (currentTemple !== 'jiuhua') return;
    for (const cb of cloudBands) {
      cb.mesh.position.x = cb.baseX + Math.sin(t * 0.08 * cb.speed + cb.phase) * 7.5;
    }
    if (bellSwing > 0.005) {
      bellPivot.rotation.z = Math.sin(t * 7.5) * 0.14 * bellSwing;
      bellSwing *= Math.exp(-dt * 1.4);
    } else {
      bellPivot.rotation.z = 0;
    }
    if (strikerSwing > 0.005) {
      strikerPivot.rotation.x = Math.sin(t * 9.0) * 0.34 * strikerSwing;
      strikerSwing *= Math.exp(-dt * 2.2);
    } else {
      strikerPivot.rotation.x = 0;
    }
  });

  api.switchTemple = applyTemple;
  api.getCurrentTemple = () => currentTemple;

  // 若用户上次停留在九华山，自动恢复
  try {
    const saved = new URLSearchParams(location.search).get('temple') || localStorage.getItem(TEMPLE_STORAGE_KEY);
    if (saved === 'jiuhua') {
      applyTemple('jiuhua', true);
      getLandscape().arrive();
    }
  } catch (e) {}
})();
