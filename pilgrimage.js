'use strict';

(() => {
  const api = window.YHG3D;

  // =========================================================================
  // 1. 电影开场推镜 + 锦囊菜单收纳 + 默认折叠铭牌（让 3D 视野释放 40%+）
  // =========================================================================
  if (api && api.camState) {
    const targetDist = api.camState.dist;
    api.camState.dist = Math.min(22, targetDist + 5.2);
    const startT = performance.now();
    const introGlide = now => {
      const p = Math.min(1, (now - startT) / 1150);
      const ease = 1 - Math.pow(1 - p, 3);
      api.camState.dist = targetDist + 5.2 * (1 - ease);
      if (p < 1) requestAnimationFrame(introGlide);
    };
    requestAnimationFrame(introGlide);
  }

  // 默认折叠佛祖说明详情（保留殿名+主求，点击展开可看全文）
  const deityCard = document.querySelector('.deity-card');
  const deityToggle = document.getElementById('deity-toggle');
  if (deityCard && deityToggle && window.innerWidth > 700) {
    deityCard.classList.add('collapsed');
    deityToggle.textContent = '展开';
  }

  // 顶部「锦囊」收纳抽屉（电脑端收纳低频工具，手机竖屏与原有工具菜单兼容）
  const pouchBtn = document.getElementById('btn-pouch');
  const pouchMenu = document.getElementById('pouch-menu');
  if (pouchBtn && pouchMenu) {
    const togglePouch = open => {
      const next = typeof open === 'boolean' ? open : pouchMenu.classList.contains('hidden');
      pouchMenu.classList.toggle('hidden', !next);
      pouchBtn.setAttribute('aria-expanded', String(next));
      pouchBtn.classList.toggle('active', next);
    };
    pouchBtn.addEventListener('click', e => {
      e.stopPropagation();
      togglePouch();
    });
    pouchMenu.addEventListener('click', e => {
      if (e.target.closest('button')) togglePouch(false);
    });
    document.addEventListener('pointerdown', e => {
      if (!pouchMenu.classList.contains('hidden') && !pouchMenu.contains(e.target) && !pouchBtn.contains(e.target)) {
        togglePouch(false);
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !pouchMenu.classList.contains('hidden')) togglePouch(false);
    });
  }

  // =========================================================================
  // 2. 五殿集印巡礼主线（每殿礼佛/敬香/转经/敲木鱼/静坐自动盖朱砂御印）
  // =========================================================================
  const HALL_SEALS = [
    { id: 'yonghemen', name: '雍和门殿', deity: '弥勒佛', wish: '笑口常开 · 贵人相迎', seal: '喜' },
    { id: 'yonghegong', name: '雍和宫殿', deity: '三世佛', wish: '事业高升 · 正财顺遂', seal: '业' },
    { id: 'yongyou', name: '永佑殿', deity: '药师佛', wish: '平安顺遂 · 福寿安康', seal: '安' },
    { id: 'falun', name: '法轮殿', deity: '宗喀巴大师', wish: '智慧圆满 · 学业精进', seal: '慧' },
    { id: 'wanfu', name: '万福阁', deity: '18米檀木大佛', wish: '万福骈臻 · 所愿皆成', seal: '福' }
  ];

  const todayKey = (() => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  })();

  const STAMP_STORE = 'yhg_pilgrimage_stamps_v1';
  let stampState = { date: todayKey, halls: {}, wish: '' };
  try {
    const raw = JSON.parse(localStorage.getItem(STAMP_STORE) || 'null');
    if (raw && raw.date === todayKey && raw.halls) {
      stampState = raw;
    } else if (raw && raw.wish) {
      stampState.wish = raw.wish;
    }
  } catch (e) {}

  function saveStamps() {
    try { localStorage.setItem(STAMP_STORE, JSON.stringify(stampState)); } catch (e) {}
  }

  function getActiveHallId() {
    const active = document.querySelector('.hall-tab.active');
    return (active && active.dataset.hall) || 'yonghegong';
  }

  function countStamped() {
    return HALL_SEALS.filter(h => !!stampState.halls[h.id]).length;
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
  }

  function playBell() {
    try {
      const a = new Audio('./assets/bell.mp3');
      a.volume = 0.48;
      a.play().catch(() => {});
    } catch (e) {}
  }

  function renderStampHUD() {
    const count = countStamped();
    const numEl = document.getElementById('seal-count');
    if (numEl) numEl.textContent = count + '/5';
    const beadsEl = document.getElementById('seal-beads');
    if (beadsEl) {
      beadsEl.innerHTML = HALL_SEALS.map(h =>
        '<i class="seal-bead' + (stampState.halls[h.id] ? ' on' : '') + '" title="' + h.name + '"></i>'
      ).join('');
    }
    const listEl = document.getElementById('stamp-grid');
    if (listEl) {
      listEl.innerHTML = HALL_SEALS.map(h => {
        const done = !!stampState.halls[h.id];
        return '<div class="stamp-item' + (done ? ' done' : '') + '">' +
          '<div class="stamp-chop' + (done ? ' stamped' : '') + '">' + h.seal + '</div>' +
          '<div class="stamp-info">' +
            '<div class="stamp-name">' + h.name + ' · ' + h.deity + '</div>' +
            '<div class="stamp-wish">' + h.wish + '</div>' +
          '</div>' +
          (done
            ? '<span class="stamp-done-tag">已盖御印</span>'
            : '<button class="mini-btn stamp-go-btn" data-go-hall="' + h.id + '" type="button">前往礼拜</button>') +
        '</div>';
      }).join('');
      listEl.querySelectorAll('.stamp-go-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetTab = document.querySelector('.hall-tab[data-hall="' + btn.dataset.goHall + '"]');
          if (targetTab) targetTab.click();
          if (stampsOverlay) stampsOverlay.classList.add('hidden');
          if (api && api.showToast) api.showToast('已移步至「' + (HALL_SEALS.find(x => x.id === btn.dataset.goHall)?.name || '') + '」，任选礼佛或敬香即可盖印');
        });
      });
    }
    const subEl = document.getElementById('stamps-sub');
    if (subEl) {
      subEl.textContent = count === 5
        ? '五殿御印已圆满 · 可一键保存今日专属高清祈福海报'
        : '今日已集 ' + count + ' / 5 枚朱砂御印 · 在各殿敬香礼佛自动盖印';
    }
  }

  function awardHallStamp(hallId) {
    const info = HALL_SEALS.find(h => h.id === hallId);
    if (!info || stampState.halls[hallId]) return;
    stampState.halls[hallId] = Date.now();
    saveStamps();
    renderStampHUD();
    vibrate([18, 30, 22]);
    const total = countStamped();
    if (total === 5) {
      playBell();
      if (api && api.showToast) api.showToast('五殿御印圆满集齐！点击顶部「集印 5/5」可保存今日御制祈福海报', 4200);
    } else if (api && api.showToast) {
      api.showToast('已得「' + info.name + ' · ' + info.seal + '字御印」（' + total + '/5）', 2600);
    }
  }

  // 打开五殿集印帖弹窗
  const sealPill = document.getElementById('seal-pill');
  const stampsOverlay = document.getElementById('stamps-overlay');
  const closeStamps = document.getElementById('close-stamps');
  const stampWishInput = document.getElementById('stamp-wish-input');
  if (stampWishInput) {
    stampWishInput.value = stampState.wish || '';
    stampWishInput.addEventListener('input', () => {
      stampState.wish = stampWishInput.value.trim().slice(0, 32);
      saveStamps();
    });
  }
  if (sealPill && stampsOverlay) {
    sealPill.addEventListener('click', () => {
      renderStampHUD();
      stampsOverlay.classList.remove('hidden');
    });
  }
  if (closeStamps && stampsOverlay) {
    closeStamps.addEventListener('click', () => stampsOverlay.classList.add('hidden'));
    stampsOverlay.addEventListener('click', e => {
      if (e.target === stampsOverlay) stampsOverlay.classList.add('hidden');
    });
  }
  if (api && Array.isArray(api.allOverlays) && stampsOverlay) {
    api.allOverlays.push(stampsOverlay);
  }

  // =========================================================================
  // 3. 监听祈福动作：自动盖印 + 木鱼/手串连击触觉爽感
  // =========================================================================
  let comboCount = 0;
  let comboTimer = null;
  const RITUAL_ACTS = new Set(['hands', 'bow', 'incense', 'wheel', 'wood', 'sit', 'beads']);
  document.querySelectorAll('.dock-btn[data-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (RITUAL_ACTS.has(act)) {
        awardHallStamp(getActiveHallId());
      }
      if (act === 'wood') {
        vibrate(14);
        comboCount++;
        clearTimeout(comboTimer);
        comboTimer = setTimeout(() => { comboCount = 0; }, 3200);
        if (comboCount === 18 || comboCount === 36 || comboCount === 108) {
          playBell();
          vibrate([20, 30, 35]);
          if (api && api.showToast) api.showToast('木鱼连敲 ' + comboCount + ' 声 · 殿堂清音回荡，心神澄明', 2600);
        } else if (comboCount >= 5 && comboCount % 5 === 0) {
          if (api && api.showToast) api.showToast('心静福生 · 木鱼连击 ×' + comboCount, 1200);
        }
      }
    });
  });

  const beadStage = document.getElementById('bead-stage');
  if (beadStage) {
    beadStage.addEventListener('pointerdown', () => vibrate(10));
  }

  // =========================================================================
  // 4. 手机「摇一摇」出签（在灵签弹窗打开时自动响应晃动）
  // =========================================================================
  const lotOverlay = document.getElementById('lot-overlay');
  const reshakeBtn = document.getElementById('reshake-lot');
  let lastShakeAt = 0;
  window.addEventListener('devicemotion', e => {
    if (!lotOverlay || lotOverlay.classList.contains('hidden')) return;
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    const force = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
    const now = Date.now();
    if (force > 29 && now - lastShakeAt > 1200) {
      lastShakeAt = now;
      vibrate([25, 35, 25]);
      if (reshakeBtn) reshakeBtn.click();
    }
  });

  // =========================================================================
  // 5. 高清宣纸灵签海报 + 五殿御印圆满海报（纯本地 Canvas 一键导出 PNG）
  // =========================================================================
  function downloadCanvasPng(canvas, filename) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (api && api.showToast) api.showToast('高清海报已保存：' + filename, 2600);
  }

  function wrapLines(ctx, text, maxW) {
    const out = [];
    let line = '';
    for (const ch of String(text || '')) {
      if (ctx.measureText(line + ch).width > maxW && line) {
        out.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line) out.push(line);
    return out;
  }

  function exportLotPoster() {
    const W = 1080, H = 1620;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // 故宫黑漆朱红渐变外底
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a100e');
    bg.addColorStop(0.5, '#1c0b0a');
    bg.addColorStop(1, '#120706');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 宣纸洒金内页
    const px = 76, py = 92, pw = W - 152, ph = H - 184;
    const paper = ctx.createLinearGradient(px, py, px, py + ph);
    paper.addColorStop(0, '#fbf3df');
    paper.addColorStop(0.5, '#f4e6c6');
    paper.addColorStop(1, '#ead6ae');
    ctx.fillStyle = paper;
    ctx.fillRect(px, py, pw, ph);

    // 洒金箔点
    for (let i = 0; i < 120; i++) {
      const gx = px + 24 + ((i * 197) % (pw - 48));
      const gy = py + 24 + ((i * 313) % (ph - 48));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(202, 154, 62, 0.24)' : 'rgba(176, 126, 42, 0.14)';
      ctx.fillRect(gx, gy, 3 + (i % 5), 2 + (i % 4));
    }

    // 双重宫廷描金边框
    ctx.strokeStyle = '#9c2c1f';
    ctx.lineWidth = 4;
    ctx.strokeRect(px + 22, py + 22, pw - 44, ph - 44);
    ctx.strokeStyle = 'rgba(176, 126, 46, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 34, py + 34, pw - 68, ph - 68);

    const serif = '"Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
    const sans = '"PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';

    // 顶部题签
    ctx.fillStyle = '#8b2419';
    ctx.font = '600 32px ' + serif;
    ctx.fillText('北 京 · 雍 和 宫 · 御 制 灵 签', W / 2, py + 112);

    const lotNo = (document.getElementById('lot-no')?.textContent || '第一签 · 乾宫').trim();
    const lotSeal = (document.getElementById('lot-seal')?.textContent || '上').trim();
    const lotRank = (document.getElementById('lot-rank')?.textContent || '上上签').trim();
    const lotPoemLines = (document.getElementById('lot-poem')?.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
    const lotDecode = (document.getElementById('lot-decode')?.textContent || '').trim();
    const lotAdvice = (document.getElementById('lot-advice')?.textContent || '').trim();

    ctx.fillStyle = '#7e5a2b';
    ctx.font = '500 26px ' + serif;
    ctx.fillText(lotNo, W / 2, py + 168);

    // 朱砂方印
    const sx = W / 2 - 58, sy = py + 210;
    ctx.fillStyle = '#a8271b';
    ctx.fillRect(sx, sy, 116, 116);
    ctx.strokeStyle = '#f6dfb0';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx + 8, sy + 8, 100, 100);
    ctx.fillStyle = '#fff6e2';
    ctx.font = '700 62px ' + serif;
    ctx.fillText(lotSeal, W / 2, sy + 80);

    // 签级标题
    ctx.fillStyle = '#8f1f14';
    ctx.font = '700 52px ' + serif;
    ctx.fillText(lotRank, W / 2, sy + 196);

    // 金色分隔线
    ctx.strokeStyle = 'rgba(156, 44, 31, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 220, sy + 236);
    ctx.lineTo(W / 2 + 220, sy + 236);
    ctx.stroke();

    // 签诗正文
    ctx.fillStyle = '#2d1512';
    ctx.font = '600 40px ' + serif;
    let cy = sy + 324;
    for (const line of lotPoemLines) {
      ctx.fillText(line, W / 2, cy);
      cy += 76;
    }

    // 解曰框
    const boxY = cy + 36;
    ctx.fillStyle = 'rgba(156, 44, 31, 0.06)';
    ctx.fillRect(px + 78, boxY, pw - 156, 250);
    ctx.strokeStyle = 'rgba(168, 120, 46, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 78, boxY, pw - 156, 250);

    ctx.fillStyle = '#4a2822';
    ctx.font = '500 28px ' + sans;
    let dy = boxY + 62;
    for (const l of wrapLines(ctx, lotDecode, pw - 220)) {
      ctx.fillText(l, W / 2, dy);
      dy += 44;
    }
    ctx.fillStyle = '#9a2a1d';
    ctx.font = '600 28px ' + sans;
    for (const l of wrapLines(ctx, lotAdvice, pw - 220)) {
      ctx.fillText(l, W / 2, dy + 16);
      dy += 44;
    }

    // 底部落款与日期
    ctx.fillStyle = '#7e5d34';
    ctx.font = '500 24px ' + serif;
    ctx.fillText(todayKey + '  ·  诚心祈愿 · 所愿皆遂', W / 2, py + ph - 76);

    downloadCanvasPng(c, '雍和宫御制灵签-' + todayKey + '.png');
  }

  function exportStampsPoster() {
    const W = 1080, H = 1920;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5a1410');
    bg.addColorStop(0.45, '#3b0d0b');
    bg.addColorStop(1, '#1d0706');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 双层描金画框
    ctx.strokeStyle = 'rgba(239, 208, 132, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = 'rgba(239, 208, 132, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 66, W - 132, H - 132);

    const serif = '"Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
    const sans = '"PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';

    ctx.fillStyle = '#f8e3ae';
    ctx.font = '700 58px ' + serif;
    ctx.fillText('北 京 · 雍 和 宫', W / 2, 186);

    ctx.fillStyle = 'rgba(248, 227, 174, 0.78)';
    ctx.font = '500 30px ' + serif;
    ctx.fillText('中 轴 五 殿 巡 礼 御 印 帖', W / 2, 246);

    const stampedNum = countStamped();
    ctx.fillStyle = '#efd084';
    ctx.font = '600 28px ' + sans;
    ctx.fillText(todayKey + '  ·  已集御印 ' + stampedNum + ' / 5', W / 2, 310);

    // 五殿卡片 + 朱砂御印
    let y = 390;
    for (const h of HALL_SEALS) {
      const done = !!stampState.halls[h.id];
      ctx.fillStyle = done ? 'rgba(255, 244, 214, 0.1)' : 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(110, y, W - 220, 178);
      ctx.strokeStyle = done ? 'rgba(239, 208, 132, 0.52)' : 'rgba(239, 208, 132, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(110, y, W - 220, 178);

      // 左侧文字
      ctx.textAlign = 'left';
      ctx.fillStyle = done ? '#fff3d2' : 'rgba(255, 244, 222, 0.55)';
      ctx.font = '600 38px ' + serif;
      ctx.fillText(h.name + ' · ' + h.deity, 152, y + 78);
      ctx.fillStyle = done ? '#efd084' : 'rgba(255, 244, 222, 0.4)';
      ctx.font = '400 26px ' + sans;
      ctx.fillText(h.wish, 152, y + 132);

      // 右侧朱砂御印
      const rx = W - 252, ry = y + 34;
      ctx.textAlign = 'center';
      if (done) {
        ctx.fillStyle = '#b8281c';
        ctx.fillRect(rx, ry, 110, 110);
        ctx.strokeStyle = '#ffe5aa';
        ctx.lineWidth = 3;
        ctx.strokeRect(rx + 7, ry + 7, 96, 96);
        ctx.fillStyle = '#fff6e0';
        ctx.font = '700 58px ' + serif;
        ctx.fillText(h.seal, rx + 55, ry + 76);
      } else {
        ctx.strokeStyle = 'rgba(239, 208, 132, 0.25)';
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(rx, ry, 110, 110);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(239, 208, 132, 0.32)';
        ctx.font = '400 24px ' + sans;
        ctx.fillText('待礼拜', rx + 55, ry + 64);
      }
      y += 206;
    }

    // 个人心愿栏
    ctx.textAlign = 'center';
    const wishTxt = stampState.wish || '红墙黄瓦 · 愿所求皆如愿，所行化坦途';
    ctx.fillStyle = '#f8e3ae';
    ctx.font = '600 32px ' + serif;
    ctx.fillText('「 ' + wishTxt + ' 」', W / 2, y + 92);

    ctx.fillStyle = 'rgba(248, 227, 174, 0.62)';
    ctx.font = '400 24px ' + sans;
    ctx.fillText('3D 线上北京雍和宫 · 五殿造像祈福巡礼', W / 2, H - 110);

    downloadCanvasPng(c, '雍和宫五殿御印帖-' + todayKey + '.png');
  }

  const saveLotBtn = document.getElementById('save-lot-poster');
  if (saveLotBtn) saveLotBtn.addEventListener('click', exportLotPoster);

  const saveStampsBtn = document.getElementById('save-stamps-poster');
  if (saveStampsBtn) saveStampsBtn.addEventListener('click', exportStampsPoster);

  renderStampHUD();
})();
