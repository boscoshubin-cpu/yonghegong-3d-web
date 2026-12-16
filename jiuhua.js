'use strict';

(() => {
  const api = window.YHG3D;
  if (!api || typeof THREE === 'undefined') return;

  const {
    scene, player, camState, HALL_Y, clickableProps,
    palaceRedMat, goldRoofMat, ginkgoCardMat, fallenGinkgoMat,
    goldMat, antiqueGoldMat, turquoiseMat, marbleMat,
    hallLight, buddhaSpot, walkPlayerTo, playSound, showToast,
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
      camDist: 10.6, camPitch: 0.2, hallInt: 1.12, spotInt: 1.48
    },
    {
      id: 'roushen',
      tabLabel: '② 肉身宝殿·地藏菩萨',
      short: '肉身宝殿',
      plaque: '肉 身 宝 殿',
      deity: '地藏王菩萨 · 瑞兽谛听护法',
      wish: '主求：祈福消灾 · 护佑家宅平安',
      desc: '地藏菩萨毗卢冠庄严，左手托发光摩尼宝珠、右手执六环金锡杖，座下白玉瑞兽谛听辨音护法。',
      coupletUp: '众生度尽方证菩提大愿',
      coupletDown: '地狱未空誓不成佛慈心',
      camDist: 10.8, camPitch: 0.19, hallInt: 1.18, spotInt: 1.62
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
      camDist: 10.4, camPitch: 0.2, hallInt: 1.1, spotInt: 1.45
    },
    {
      id: 'tiantai',
      tabLabel: '④ 天台禅寺·莲花绝顶',
      short: '天台禅寺',
      plaque: '天 台 禅 寺',
      deity: '天台地藏金像 · 古拜经台',
      wish: '主求：登高破局 · 智慧大开',
      desc: '坐落九华最高天台正顶，脚踏云海、俯瞰九十九峰，古拜经台留有潜心诵经圣迹。',
      coupletUp: '非到天台焉知九华云海阔',
      coupletDown: '登临绝顶方悟禅心日月明',
      camDist: 11.2, camPitch: 0.17, hallInt: 1.15, spotInt: 1.55
    },
    {
      id: 'zhiyuan',
      tabLabel: '⑤ 祗园禅寺·四大丛林',
      short: '祗园禅寺',
      plaque: '祗 园 禅 寺',
      deity: '大雄宝殿 · 庄严三宝金尊',
      wish: '主求：合家和睦 · 福慧圆满',
      desc: '九华山四大丛林之首，徽派飞檐与禅院黄墙相映，晨钟暮鼓声中祈愿家宅安宁。',
      coupletUp: '祗树花开迎四海清净善信',
      coupletDown: '莲台灯朗照千家和顺平安',
      camDist: 10.8, camPitch: 0.19, hallInt: 1.12, spotInt: 1.5
    }
  ];

  const YONGHE_TAB_LABELS = [
    { id: 'yonghemen', label: '① 雍和门·笑佛' },
    { id: 'yonghegong', label: '② 雍和宫·三世佛' },
    { id: 'yongyou', label: '③ 永佑殿·药师佛' },
    { id: 'falun', label: '④ 法轮殿·宗喀巴' },
    { id: 'wanfu', label: '⑤ 万福阁·18米大佛' }
  ];

  /* ================= 2. 徽派黄墙黛瓦材质缓存（无损切换雍和宫 ↔ 九华山） ================= */
  const origPalaceWallMap = palaceRedMat.map;
  const origPalaceWallColor = palaceRedMat.color.clone();
  const origGoldRoofMap = goldRoofMat.map;
  const origGoldRoofColor = goldRoofMat.color.clone();
  const origGoldRoofMetal = goldRoofMat.metalness;
  const origGoldRoofRough = goldRoofMat.roughness;
  const origGinkgoColor = ginkgoCardMat.color.clone();
  const origFallenColor = fallenGinkgoMat.color.clone();

  // 九华山标志性明黄禅墙纹理
  const jiuhuaWallTex = makeTex(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c89b3c');
    g.addColorStop(0.55, '#d5a948');
    g.addColorStop(1, '#a97e2a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = i % 3 === 0 ? 'rgba(255,244,210,0.05)' : 'rgba(65,42,14,0.06)';
      c.fillRect((i * 79) % w, (i * 149) % h, 2 + (i % 4), 2 + (i % 3));
    }
  }, 3, 1);

  // 徽派青灰黛瓦纹理
  const jiuhuaRoofTex = makeTex(512, 512, (c, w, h) => {
    c.fillStyle = '#333b44';
    c.fillRect(0, 0, w, h);
    const cols = 16, cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      const g = c.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0, '#1e242b');
      g.addColorStop(0.32, '#434d58');
      g.addColorStop(0.55, '#596573');
      g.addColorStop(0.8, '#343d47');
      g.addColorStop(1, '#1c2228');
      c.fillStyle = g;
      c.fillRect(x, 0, cw, h);
    }
    for (let y = 0; y < h; y += 32) {
      c.fillStyle = 'rgba(12,16,20,0.42)';
      c.fillRect(0, y, w, 3);
      c.fillStyle = 'rgba(180,196,214,0.12)';
      c.fillRect(0, y + 3, w, 2);
    }
  }, 14, 5);

  /* ================= 3. 九华山专属 3D 远景九峰云海、翠竹古松与幽冥大钟 ================= */
  const jiuhuaWorldGroup = new THREE.Group();
  jiuhuaWorldGroup.visible = false;
  scene.add(jiuhuaWorldGroup);

  // 3.1 环绕庭院的九华青黛层峰（天台峰 / 十王峰 / 莲花峰意象）
  const mountainSpecs = [
    { x: -64, z: -58, r: 28, h: 44, col: 0x2a4146 },
    { x: -30, z: -72, r: 34, h: 56, col: 0x243b42 },
    { x: 6, z: -78, r: 38, h: 64, col: 0x20373f },
    { x: 42, z: -68, r: 32, h: 50, col: 0x284047 },
    { x: 70, z: -48, r: 26, h: 40, col: 0x2f484c },
    { x: -72, z: -14, r: 26, h: 36, col: 0x30494b },
    { x: 74, z: -10, r: 27, h: 38, col: 0x2d4649 },
    { x: -68, z: 32, r: 24, h: 30, col: 0x334d4e },
    { x: 68, z: 34, r: 25, h: 32, col: 0x334d4e }
  ];
  for (const mp of mountainSpecs) {
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(mp.r, mp.h, 7),
      new THREE.MeshStandardMaterial({ color: mp.col, roughness: 0.94, metalness: 0.02, flatShading: true })
    );
    peak.position.set(mp.x, mp.h * 0.44, mp.z);
    peak.rotation.y = mp.x * 0.13;
    jiuhuaWorldGroup.add(peak);
  }

  // 3.2 半透明流动山间云海带
  const cloudBands = [];
  const cloudTex = makeTex(256, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, 'rgba(244, 249, 255, 0.56)');
    g.addColorStop(0.55, 'rgba(226, 238, 248, 0.24)');
    g.addColorStop(1, 'rgba(226, 238, 248, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide
  });
  for (let i = 0; i < 10; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(34 + (i % 3) * 12, 11 + (i % 2) * 4), cloudMat);
    const baseX = -52 + i * 12;
    const baseY = 12 + (i % 4) * 3.2;
    const baseZ = -48 - (i % 3) * 8;
    plane.position.set(baseX, baseY, baseZ);
    jiuhuaWorldGroup.add(plane);
    cloudBands.push({ mesh: plane, baseX, speed: 0.55 + (i % 3) * 0.25, phase: i * 1.1 });
  }

  // 3.3 庭院江南翠竹丛（增添江南禅山清幽意境）
  const bambooStemMat = new THREE.MeshStandardMaterial({ color: 0x3f6e3a, roughness: 0.62 });
  const bambooLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f6034, roughness: 0.78, side: THREE.DoubleSide });
  function addBambooClump(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    for (let i = 0; i < 7; i++) {
      const ox = Math.cos(i * 0.9) * (0.28 + (i % 3) * 0.2);
      const oz = Math.sin(i * 0.9) * (0.28 + (i % 2) * 0.2);
      const h = 3.6 + (i % 4) * 0.75;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, h, 8), bambooStemMat);
      stalk.position.set(ox, h / 2, oz);
      stalk.rotation.z = (i % 2 ? 1 : -1) * 0.05;
      stalk.castShadow = true;
      g.add(stalk);
      for (let l = 0; l < 3; l++) {
        const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.42), bambooLeafMat);
        leaf.position.set(ox + (l - 1) * 0.28, h * (0.68 + l * 0.12), oz + 0.12);
        leaf.rotation.y = i * 1.1 + l * 0.9;
        leaf.rotation.x = 0.28;
        g.add(leaf);
      }
    }
    jiuhuaWorldGroup.add(g);
  }
  addBambooClump(-13.8, 1.5);
  addBambooClump(13.8, 1.5);
  addBambooClump(-14.2, 10.6);
  addBambooClump(14.2, 10.6);

  // 3.4 九华幽冥古铜钟亭（位于庭院东南侧，点击可撞响山寺洪钟）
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
  bellGroup.add(topBeam);
  const bellBronzeMat = new THREE.MeshStandardMaterial({ color: 0x453b2c, metalness: 0.82, roughness: 0.28 });
  const bellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.58, 1.28, 22), bellBronzeMat);
  bellMesh.position.y = 2.02;
  bellMesh.castShadow = true;
  bellMesh.userData.propAction = 'jiuhua_bell';
  bellGroup.add(bellMesh);
  clickableProps.push(bellMesh);
  jiuhuaWorldGroup.add(bellGroup);

  let bellSwing = 0;
  registerAction('jiuhua_bell', () => {
    if (currentTemple !== 'jiuhua') return;
    walkPlayerTo(9.2, 10.4, 'jiuhua_bell_arrive', 0.08);
  });
  registerArrival('jiuhua_bell_arrive', () => {
    bellSwing = 1.0;
    player.pose = 'bow';
    player.poseUntil = api.getClockTime() + 1.5;
    playSound('bell');
    spawnZenWord('洪钟涤心');
    awardMerit('bell', 6, true);
    showToast('撞响九华山幽冥洪钟 · 钟声绕峰，祈愿家宅安康（+6 福德）', 3200);
  });

  /* ================= 4. 九华五刹殿内 3D 造像（核心：地藏王菩萨 + 瑞兽谛听） ================= */
  const jiuhuaHallGroups = {};
  const altarY = HALL_Y + 1.35;
  const altarZ = -21.4;

  const skinGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf66, metalness: 0.72, roughness: 0.24, emissive: 0x5c3806, emissiveIntensity: 0.22
  });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x912218, roughness: 0.54, metalness: 0.12 });
  const pearlGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc, emissive: 0xffd56b, emissiveIntensity: 0.95, roughness: 0.12, metalness: 0.2
  });
  const jadeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xeae5d8, roughness: 0.36, metalness: 0.08 });

  function buildKsitigarbhaStatue(scale) {
    const g = new THREE.Group();

    // 双层仰覆莲台
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.56, 0.62, 24), antiqueGoldMat);
    base.position.y = 0.31;
    g.add(base);
    const petalGeo = new THREE.SphereGeometry(0.22, 10, 8);
    petalGeo.scale(0.84, 1.3, 0.32);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, goldMat);
      p.position.set(Math.cos(a) * 1.15, 0.72, Math.sin(a) * 1.15);
      p.rotation.y = -a + Math.PI / 2;
      p.rotation.x = 0.44;
      g.add(p);
    }

    // 跏趺坐莲腿 + 庄严躯干 + 祖衣袈裟
    const lap = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), crimsonMat);
    lap.scale.set(1.26, 0.48, 0.94);
    lap.position.set(0, 1.04, 0.06);
    g.add(lap);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 1.48, 22), goldMat);
    torso.position.set(0, 1.82, 0);
    g.add(torso);
    const kasaya = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.085, 10, 28), crimsonMat);
    kasaya.position.set(0, 1.88, 0.06);
    kasaya.rotation.set(0.32, 0.2, 0.72);
    g.add(kasaya);

    // 慈悲佛首 + 毗卢五佛宝冠
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 24, 20), skinGoldMat);
    head.scale.set(0.92, 1.06, 0.95);
    head.position.set(0, 3.04, 0.02);
    g.add(head);
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 8, 24), goldMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.set(0, 3.28, 0.02);
    g.add(crownBand);
    for (let i = -2; i <= 2; i++) {
      const ang = i * 0.36;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, i === 0 ? 0.44 : 0.32, 5), goldMat);
      leaf.position.set(Math.sin(ang) * 0.34, 3.48 - Math.abs(i) * 0.03, Math.cos(ang) * 0.34);
      leaf.rotation.z = -ang * 0.42;
      g.add(leaf);
    }

    // 左手托发光摩尼宝珠
    const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.82, 10), goldMat);
    lArm.position.set(-0.56, 1.82, 0.24);
    lArm.rotation.z = -0.45;
    lArm.rotation.x = -0.35;
    g.add(lArm);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), pearlGlowMat);
    pearl.position.set(-0.32, 1.66, 0.56);
    g.add(pearl);

    // 右手执六环金锡杖
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.86, 10), goldMat);
    rArm.position.set(0.62, 1.88, 0.22);
    rArm.rotation.z = 0.28;
    rArm.rotation.x = -0.25;
    g.add(rArm);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 3.65, 10), goldMat);
    staff.position.set(0.88, 2.25, 0.38);
    g.add(staff);
    const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 20), goldMat);
    staffRing.position.set(0.88, 4.18, 0.38);
    g.add(staffRing);
    for (let k = -1; k <= 1; k++) {
      const miniRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 12), antiqueGoldMat);
      miniRing.position.set(0.88 + k * 0.14, 4.08, 0.42);
      g.add(miniRing);
    }

    // 火焰祥云大背光
    const h1 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 10, 36), goldMat);
    h1.position.set(0, 3.04, -0.34);
    g.add(h1);
    const h2 = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.065, 10, 42), antiqueGoldMat);
    h2.position.set(0, 2.22, -0.4);
    g.add(h2);

    g.scale.setScalar(scale || 1.38);
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return g;
  }

  function buildDitingBeast() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), jadeWhiteMat);
    body.scale.set(1.45, 0.88, 0.9);
    body.position.y = 0.56;
    g.add(body);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.72), crimsonMat);
    saddle.position.y = 1.02;
    g.add(saddle);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), jadeWhiteMat);
    head.position.set(0.76, 0.92, 0);
    g.add(head);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), goldMat);
    horn.position.set(0.82, 1.24, 0);
    horn.rotation.z = -0.22;
    g.add(horn);
    for (const [lx, lz] of [[-0.48, 0.28], [-0.48, -0.28], [0.48, 0.28], [0.48, -0.28]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 8), jadeWhiteMat);
      leg.position.set(lx, 0.28, lz);
      g.add(leg);
    }
    return g;
  }

  function buildPagodaMini(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    for (let i = 0; i < 7; i++) {
      const r = 0.68 - i * 0.07;
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, 0.42, 8), i % 2 ? antiqueGoldMat : crimsonMat);
      tier.position.y = 0.25 + i * 0.44;
      g.add(tier);
      const eave = new THREE.Mesh(new THREE.ConeGeometry(r * 1.22, 0.22, 8), goldMat);
      eave.position.y = 0.48 + i * 0.44;
      g.add(eave);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 8), turquoiseMat);
    spire.position.y = 3.55;
    g.add(spire);
    return g;
  }

  JIUHUA_HALLS.forEach(cfg => {
    const g = new THREE.Group();
    g.position.set(0, altarY, altarZ);
    g.visible = false;
    scene.add(g);
    jiuhuaHallGroups[cfg.id] = g;

    if (cfg.id === 'roushen') {
      g.add(buildKsitigarbhaStatue(1.42));
      const diting = buildDitingBeast();
      diting.position.set(-3.4, 0, 0.65);
      diting.rotation.y = 0.35;
      g.add(diting);
      g.add(buildPagodaMini(3.9, -0.2));
    } else if (cfg.id === 'zhiyuan') {
      g.add(buildKsitigarbhaStatue(1.32));
      const left = buildKsitigarbhaStatue(0.84);
      left.position.set(-3.75, 0, 0);
      const right = buildKsitigarbhaStatue(0.84);
      right.position.set(3.75, 0, 0);
      g.add(left, right);
    } else {
      g.add(buildKsitigarbhaStatue(1.34));
      g.add(buildPagodaMini(-4.6, 0.2));
      g.add(buildPagodaMini(4.6, 0.2));
    }
  });

  /* ================= 5. 名刹切换引擎（雍和宫 ↔ 九华山） ================= */
  let currentTemple = 'yonghegong';
  let activeJiuhuaHall = 'roushen';

  function selectJiuhuaHall(hallId, moveCamera) {
    const cfg = JIUHUA_HALLS.find(h => h.id === hallId) || JIUHUA_HALLS[1];
    activeJiuhuaHall = cfg.id;

    Object.keys(jiuhuaHallGroups).forEach(k => {
      jiuhuaHallGroups[k].visible = (currentTemple === 'jiuhua' && k === cfg.id);
    });
    if (typeof api.setPlaqueText === 'function') api.setPlaqueText(cfg.plaque);
    if (typeof api.setHallCouplet === 'function') api.setHallCouplet(cfg.coupletUp, cfg.coupletDown);
    if (hallLight) hallLight.intensity = cfg.hallInt;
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
    if (hallMenuBtn) hallMenuBtn.textContent = cfg.short + ' ▾';

    if (moveCamera) {
      playSound('bell');
      camState.inHallView = true;
      camState.dist = cfg.camDist;
      camState.pitch = cfg.camPitch;
      camState.yaw = 0.08;
      const viewTxt = document.getElementById('view-txt');
      if (viewTxt) viewTxt.textContent = '出庭院';
      walkPlayerTo(0, -11.8, '', HALL_Y + 0.12);
      showToast('已步入九华山「' + cfg.short + '」· ' + cfg.deity, 3000);
    }
  }

  function applyTemple(templeId, silent) {
    const isJiuhua = templeId === 'jiuhua';
    currentTemple = isJiuhua ? 'jiuhua' : 'yonghegong';
    try { localStorage.setItem(TEMPLE_STORAGE_KEY, currentTemple); } catch (e) {}

    if (typeof api.setTempleMode === 'function') api.setTempleMode(currentTemple);
    jiuhuaWorldGroup.visible = isJiuhua;

    // 切换徽派黄墙黛瓦 vs 皇城红墙黄瓦
    if (isJiuhua) {
      palaceRedMat.map = jiuhuaWallTex;
      palaceRedMat.color.setHex(0xffffff);
      palaceRedMat.needsUpdate = true;

      goldRoofMat.map = jiuhuaRoofTex;
      goldRoofMat.color.setHex(0xffffff);
      goldRoofMat.metalness = 0.18;
      goldRoofMat.roughness = 0.56;
      goldRoofMat.needsUpdate = true;

      ginkgoCardMat.color.setHex(0x88c47e);
      fallenGinkgoMat.color.setHex(0x7ca86e);
    } else {
      palaceRedMat.map = origPalaceWallMap;
      palaceRedMat.color.copy(origPalaceWallColor);
      palaceRedMat.needsUpdate = true;

      goldRoofMat.map = origGoldRoofMap;
      goldRoofMat.color.copy(origGoldRoofColor);
      goldRoofMat.metalness = origGoldRoofMetal;
      goldRoofMat.roughness = origGoldRoofRough;
      goldRoofMat.needsUpdate = true;

      ginkgoCardMat.color.copy(origGinkgoColor);
      fallenGinkgoMat.color.copy(origFallenColor);
    }

    // 同步顶部品牌、按钮与网页标题
    const sealEl = document.querySelector('.brand-seal');
    const brandNameEl = document.querySelector('.brand-name');
    const templeBtnSpan = document.querySelector('#btn-temple span');
    const viewStatueBtn = document.getElementById('view-statue');
    if (isJiuhua) {
      document.title = '安徽 · 九华山 | 3D 地藏道场云海祈福';
      if (sealEl) sealEl.textContent = '华';
      if (brandNameEl) brandNameEl.innerHTML = '安徽<span class="brand-site"> · 九华山</span>';
      if (templeBtnSpan) templeBtnSpan.textContent = '地藏道场 · 九华山';
      if (viewStatueBtn) viewStatueBtn.disabled = true;
    } else {
      document.title = '北京 · 雍和宫 | 3D 线上祈福求事业';
      if (sealEl) sealEl.textContent = '雍';
      if (brandNameEl) brandNameEl.innerHTML = '北京<span class="brand-site"> · 雍和宫</span>';
      if (templeBtnSpan) templeBtnSpan.textContent = '求事业 · 雍和宫';
      if (viewStatueBtn) viewStatueBtn.disabled = false;
    }

    // 同步左侧五殿按钮文案与点击绑定
    const tabs = document.querySelectorAll('.hall-tab');
    if (isJiuhua) {
      tabs.forEach((btn, idx) => {
        const h = JIUHUA_HALLS[idx];
        if (!h) return;
        btn.textContent = h.tabLabel;
        btn.onclick = () => selectJiuhuaHall(h.id, true);
      });
      selectJiuhuaHall(activeJiuhuaHall, false);
    } else {
      Object.keys(jiuhuaHallGroups).forEach(k => { jiuhuaHallGroups[k].visible = false; });
      tabs.forEach((btn, idx) => {
        const h = YONGHE_TAB_LABELS[idx];
        if (!h) return;
        btn.textContent = h.label;
        btn.onclick = () => {
          if (typeof api.selectYongheHall === 'function') api.selectYongheHall(h.id, true);
        };
      });
      if (typeof api.selectYongheHall === 'function') api.selectYongheHall('yonghegong', false);
      const hallMenuBtn = document.getElementById('hall-menu');
      if (hallMenuBtn) hallMenuBtn.textContent = '雍和宫 ▾';
    }

    // 更新名刹巡礼弹窗选中状态
    document.querySelectorAll('.temple-item[data-temple]').forEach(card => {
      const active = card.dataset.temple === currentTemple;
      card.classList.toggle('active', active);
      const badge = card.querySelector('.t-badge');
      if (badge) badge.textContent = active ? '当前所在' : '点击前往';
    });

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
      walkPlayerTo(0, 12.6, '');
      showToast(
        isJiuhua
          ? '已登临「安徽 · 九华山」莲花佛国 · 漫步云海山寺，可巡拜肉身宝殿与撞响古钟'
          : '已返回「北京 · 雍和宫」红墙黄瓦 · 巡拜中轴五殿',
        3600
      );
    }
  }

  // 绑定名刹巡礼弹窗点击
  document.querySelectorAll('.temple-item[data-temple]').forEach(card => {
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

  /* ================= 6. 每帧动画：云海流动 & 古钟余摆 ================= */
  onTick.push((t, dt) => {
    if (currentTemple !== 'jiuhua') return;
    for (const cb of cloudBands) {
      cb.mesh.position.x = cb.baseX + Math.sin(t * 0.08 * cb.speed + cb.phase) * 7.5;
    }
    if (bellSwing > 0.005) {
      bellMesh.rotation.z = Math.sin(t * 7.5) * 0.14 * bellSwing;
      bellSwing *= Math.exp(-dt * 1.4);
    } else {
      bellMesh.rotation.z = 0;
    }
  });

  api.switchTemple = applyTemple;
  api.getCurrentTemple = () => currentTemple;

  // 若用户上次停留在九华山，自动恢复
  try {
    const saved = localStorage.getItem(TEMPLE_STORAGE_KEY);
    if (saved === 'jiuhua') applyTemple('jiuhua', true);
  } catch (e) {}
})();
