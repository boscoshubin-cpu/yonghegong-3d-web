'use strict';

(() => {
  const LANG_KEY = 'yhg_lang';
  let currentLang = 'zh';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'zh') currentLang = saved;
  } catch (e) {}

  // 静态元素精准中英对照（按选择器）
  const STATIC_TEXT = [
    ['.brand-name', 'Beijing · Yonghe Temple'],
    ['.seal-mini-tag', 'Seals'],
    ['#view-statue span', 'Statues'],
    ['#btn-zen span', 'Zen'],
    ['#btn-zen-exit span', 'Show UI'],
    ['#btn-pouch span', 'More'],
    ['#btn-journal span', 'Journal'],
    ['#btn-cushion span', 'Cushion'],
    ['#btn-models span', '3D Models'],
    ['#btn-temple span', 'Temples · Yonghe'],
    ['#hint-bar', 'WASD / Arrows to walk · Click path to move · Drag to orbit'],
    ['#fate-float-txt', 'Matched · Tap to view profile & chat'],
    ['#exit-statue span', 'Back to Hall'],
    ['.figure-select-label', 'Statue'],
    ['.statue-plaque-tag', 'Five-Hall Statues · Close-Up'],
    ['.statue-plaque-hint', 'Drag left/right or press ◀ ▶ to orbit and inspect gilded details'],
    ['#drop-banner', 'Release to import realistic 3D model (.glb / .gltf)'],
    ['.intro-title', 'Beijing · Yonghe Temple'],
    ['.intro-sub', 'Five-Hall Sacred Statues · Virtual Pilgrimage'],
    ['.move-hint', 'Walk · WASD'],
    ['#incense-marker span:last-child', 'Incense'],

    // 五殿标签
    ['.hall-tab[data-hall="yonghemen"]', '① Yonghe Gate · Maitreya'],
    ['.hall-tab[data-hall="yonghegong"]', '② Main Hall · Three Buddhas'],
    ['.hall-tab[data-hall="yongyou"]', '③ Yongyou · Medicine Buddha'],
    ['.hall-tab[data-hall="falun"]', '④ Falun · Tsongkhapa'],
    ['.hall-tab[data-hall="wanfu"]', '⑤ Wanfu · 18m Maitreya'],

    // 底部操作坞
    ['.dock-btn[data-act="hands"] .dock-txt', 'Namaste'],
    ['.dock-btn[data-act="bow"] .dock-txt', 'Bow'],
    ['.dock-btn[data-act="incense"] .dock-txt', 'Incense'],
    ['.dock-btn[data-act="wheel"] .dock-txt', 'Wheel'],
    ['.dock-btn[data-act="beads"] .dock-txt', 'Beads'],
    ['.dock-btn[data-act="wood"] .dock-txt', 'Woodfish'],
    ['.dock-btn[data-act="sit"] .dock-txt', 'Meditate'],
    ['.dock-btn[data-act="lot"] .dock-txt', 'Fortune'],
    ['.dock-btn[data-act="fate"] .dock-txt', 'Destiny'],

    // 灵签弹窗
    ['#lot-overlay .card-head h3', 'Yonghe · Imperial Fortune'],
    ['#lot-overlay .card-head p', 'Hold a sincere wish · Receive your crimson oracle slip'],
    ['.wish-tab[data-wish="career"]', 'Career'],
    ['.wish-tab[data-wish="wealth"]', 'Wealth'],
    ['.wish-tab[data-wish="love"]', 'Love'],
    ['.wish-tab[data-wish="health"]', 'Health'],
    ['.wish-tab[data-wish="study"]', 'Study'],
    ['.wish-tab[data-wish="peace"]', 'Peace'],
    ['.wish-tab[data-wish="travel"]', 'Travel'],
    ['.wish-tab[data-wish="random"]', 'Fate Draw'],
    ['#reshake-lot', 'Reshake'],
    ['#save-lot-poster', 'Save Poster'],
    ['#ok-lot', 'Accept'],

    // 五殿集印帖弹窗
    ['#stamps-overlay .card-head h3', 'Five-Hall Pilgrimage Seals'],
    ['#save-stamps-poster', 'Save HD Seal Poster (PNG)'],

    // 手串弹窗
    ['#beads-overlay .card-head h3', 'Yonghe Prayer Beads'],

    // 手记弹窗
    ['#journal-overlay .card-head h3', 'Pilgrimage Journal'],
    ['.wardrobe-title', 'Robes (unlocked by merit · click to wear)'],

    // 名刹切换弹窗
    ['#temple-overlay .card-head h3', 'Sacred Temples'],
    ['#temple-overlay .card-head p', 'One temple, one wish · 3D pilgrimage'],
    ['#temple-overlay .temple-item:nth-child(1) .t-name', 'Beijing · Yonghe Temple'],
    ['#temple-overlay .temple-item:nth-child(1) .t-desc', 'Crimson walls & golden tiles · Career & harmony'],
    ['#temple-overlay .temple-item:nth-child(1) .t-badge', 'Current'],
    ['#temple-overlay .temple-item:nth-child(2) .t-name', 'Hangzhou · Lingyin Temple'],
    ['#temple-overlay .temple-item:nth-child(2) .t-desc', 'Feilai Peak ancient monastery · Peace & destiny'],
    ['#temple-overlay .temple-item:nth-child(2) .t-badge', 'Coming Soon'],
    ['#temple-overlay .temple-item:nth-child(3) .t-name', 'Suzhou · Hanshan Temple'],
    ['#temple-overlay .temple-item:nth-child(3) .t-desc', 'Evening bell at Maple Bridge · Study & calm'],
    ['#temple-overlay .temple-item:nth-child(3) .t-badge', 'Planned'],

    // 3D 模型中心弹窗
    ['#models-overlay .card-head h3', '3D Model Studio'],
    ['#models-overlay .card-head p', 'Import local .glb models or place them in models/'],
    ['.model-slot[data-slot="buddha"] .m-name', 'Main Hall · Gilded Buddha'],
    ['.statue-credits', 'View Five-Hall Statue Credits'],
    ['.model-slot[data-slot="visitor"] .m-name', 'My Avatar · Pilgrim'],
    ['.model-slot[data-slot="companion"] .m-name', 'Companion · Fellow Pilgrim'],
    ['#rot-buddha', 'Rotate 90°'],
    ['#rot-visitor', 'Rotate 90°'],
    ['#rot-companion', 'Rotate 90°'],
    ['#reset-buddha', 'Reset'],
    ['#reset-visitor', 'Reset'],
    ['#reset-companion', 'Reset'],
    ['#anim-visitor', 'Skeletal animations: Auto Idle / Walk / Bow / Sit'],

    // 求姻缘弹窗
    ['#fate-overlay .card-head h3', 'Yonghe · Red Ribbon Match'],
    ['#fate-sub', 'Tie a red ribbon to match live with another online visitor'],
    ['#btn-fate-start', 'Tie Ribbon · Start Matching'],
    ['#fate-wait-title', 'Seeking destiny beneath the Red Ribbon Tree…'],
    ['#btn-fate-demo', 'Try Demo Match'],
    ['#btn-fate-cancel', 'Cancel'],
    ['#btn-fate-ribbon', 'Tie Ribbon'],
    ['#btn-fate-bow', 'Pray Together'],
    ['#btn-fate-scene', 'View in 3D'],
    ['#btn-fate-next', 'Next Match'],
    ['#fate-chat-form button', 'Send'],

    // 打坐与禅座弹窗
    ['#sit-open-gallery', 'Cushions'],
    ['#sit-tap-wood', 'Woodfish'],
    ['#sit-tap-bell', 'Chime'],
    ['#cushion-overlay .card-head h3', 'Meditation Cushion Gallery'],
    ['#cushion-sub', 'Auto-upgrades with meditation time · Click to equip']
  ];

  // Placeholder 英文对照
  const PLACEHOLDERS = [
    ['#stamp-wish-input', 'Write a wish for your seal poster (optional)'],
    ['#fate-nick', 'e.g. Serenity / Alex'],
    ['#fate-city', 'Enter city, e.g. Beijing'],
    ['#fate-wish', 'May I meet a kindred spirit across every season'],
    ['#fate-chat-input', 'Say hello to your match…']
  ];

  // 动态文案精准/模式翻译器（用于其他脚本实时更新的 DOM 文本）
  const EXACT_EN = {
    '晴昼': 'Autumn Sun',
    '宫廷金秋': 'Autumn Sun',
    '京秋金昼': 'Autumn Sun',
    '斜阳红墙': 'Golden Dusk',
    '夜宫灯影': 'Lantern Night',
    '京冬飞雪': 'Winter Snow',
    '有声': 'Sound',
    '静音': 'Muted',
    '进大殿': 'Enter Hall',
    '出庭院': 'Courtyard',
    '2人共修': '2 Visitors',
    '8人同拜': '8 Visitors',
    '收起': 'Hide',
    '展开': 'More',
    '工具 ▾': 'Tools ▾',
    '更多动作': 'More',
    '收起动作': 'Less',
    '已盖御印': 'Stamped',
    '前往礼拜': 'Visit Hall',
    '男': 'Male',
    '女': 'Female',
    '不限': 'Any',
    '北京': 'Beijing',
    '上海': 'Shanghai',
    '杭州': 'Hangzhou',
    '深圳': 'Shenzhen',
    '成都': 'Chengdu',
    '广州': 'Guangzhou',
    '逛展': 'Museums',
    '咖啡': 'Coffee',
    '徒步': 'Hiking',
    '摄影': 'Photo',
    '读书': 'Reading',
    '美食': 'Food',
    '电影': 'Film',
    '音乐': 'Music',
    '旅行': 'Travel',
    '健身': 'Fitness',
    '鎏金铜质：关': 'Gilded Bronze: Off',
    '鎏金铜质：开': 'Gilded Bronze: On',
    '呼吸引导：开': 'Breath Guide: On',
    '呼吸引导：关': 'Breath Guide: Off',
    '缓缓吸气 · 4s': 'Inhale slowly · 4s',
    '轻轻屏息 · 2s': 'Hold gently · 2s',
    '舒缓呼气 · 4s': 'Exhale softly · 4s',
    '上': 'Top',
    '吉': 'Good',
    '中': 'Fair',
    '平': 'Calm',
    '慎': 'Care'
  };

  const HALL_EN = {
    yonghemen: {
      title: 'Yonghe Gate Hall · Laughing Maitreya',
      wish: 'Blessing: Joyful spirit · Welcoming benefactors',
      desc: 'Gilded Maitreya welcoming visitors at the southern gate with serenity and abundance.'
    },
    yonghegong: {
      title: 'Main Hall · Three Buddhas of Time',
      wish: 'Blessing: Career ascent · Steady prosperity',
      desc: 'Shakyamuni in earth-touching mudra flanked by Dipamkara (past) and Maitreya (future).'
    },
    yongyou: {
      title: 'Yongyou Hall · Medicine Buddha',
      wish: 'Blessing: Peace, safety & lasting health',
      desc: 'Dedicated to Bhaisajyaguru, guardian of physical harmony, vitality, and family peace.'
    },
    falun: {
      title: 'Falun Hall · Master Tsongkhapa',
      wish: 'Blessing: Wisdom, clarity & academic success',
      desc: 'Home to the gilded bronze statue of Master Tsongkhapa and the sacred dharma scriptures.'
    },
    wanfu: {
      title: 'Wanfu Pavilion · 18m Sandalwood Maitreya',
      wish: 'Blessing: Boundless fortune · Wishes fulfilled',
      desc: 'Towering Maitreya carved from a single massive white sandalwood trunk—icon of Yonghe Temple.'
    }
  };

  const RANK_EN = [
    ['上上签', 'Supreme Fortune'],
    ['上吉签', 'Great Fortune'],
    ['中上签', 'Good Fortune'],
    ['中吉签', 'Fair Fortune'],
    ['中平签', 'Balanced Oracle'],
    ['慎行签', 'Cautious Oracle']
  ];

  // 记录原始中文文本以便随时无缝切回中文
  const origText = new WeakMap();
  const origPlaceholder = new WeakMap();

  function rememberAndSet(el, enText) {
    if (!el) return;
    if (!origText.has(el)) origText.set(el, el.textContent);
    if (currentLang === 'en') {
      if (el.textContent !== enText) el.textContent = enText;
    } else {
      const zh = origText.get(el);
      if (zh !== undefined && el.textContent !== zh) el.textContent = zh;
    }
  }

  function translateDynamicText(str) {
    if (!str) return str;
    const trimmed = str.trim();
    if (EXACT_EN[trimmed]) return EXACT_EN[trimmed];
    if (trimmed.endsWith(' ▾') && trimmed.length <= 8) return 'Halls ▾';
    if (trimmed.startsWith('累计福德：')) return 'Total Merit: ' + trimmed.slice(5);
    if (trimmed.startsWith('今日已集 ')) {
      const m = trimmed.match(/(\d+)\s*\/\s*5/);
      return m ? ('Collected ' + m[1] + ' / 5 seals today · Pray in each hall to stamp') : trimmed;
    }
    if (trimmed.startsWith('五殿御印已圆满')) {
      return 'All 5 imperial seals collected · Ready to save your HD poster';
    }
    if (trimmed.includes('/ 108 颗')) {
      return trimmed.replace('颗', 'beads');
    }
    if (trimmed.startsWith('已满 ') && trimmed.endsWith(' 圈')) {
      return trimmed.replace('已满 ', 'Completed ').replace(' 圈', ' rounds');
    }
    if (trimmed.startsWith('本次 ')) {
      return trimmed
        .replace('本次 ', 'Session ')
        .replace(' · 累计 ', ' · Total ')
        .replace(/分/g, 'm ')
        .replace(/秒/g, 's');
    }
    if (trimmed.startsWith('距「')) {
      const m = trimmed.match(/还差\s*(.+)$/);
      return m ? ('Next cushion tier in ' + m[1].replace(/分/g, 'm ').replace(/秒/g, 's')) : trimmed;
    }
    for (const [zhRank, enRank] of RANK_EN) {
      if (trimmed.startsWith(zhRank)) {
        const rest = trimmed.slice(zhRank.length).replace(/^\s*·\s*/, '');
        return enRank + (rest ? ' · ' + rest : '');
      }
    }
    if (trimmed.startsWith('解曰：')) return 'Oracle: ' + trimmed.slice(3);
    if (trimmed.startsWith('宜：')) return 'Guidance: ' + trimmed.slice(2);
    return null;
  }

  function applyDynamicTranslations() {
    const dynIds = [
      'mood-txt', 'sound-txt', 'view-txt', 'crowd-txt', 'deity-toggle',
      'hall-menu', 'tool-menu', 'action-menu', 'gild-buddha', 'sit-breath-toggle',
      'breath-txt', 'journal-merit', 'stamps-sub', 'bead-count-txt', 'bead-round-txt',
      'sit-timer-txt', 'sit-next-txt', 'lot-seal', 'lot-rank', 'lot-decode', 'lot-advice'
    ];
    dynIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (currentLang === 'en') {
        const cur = el.textContent;
        if (!el.dataset.zhOrig || translateDynamicText(cur) !== null) {
          if (translateDynamicText(cur) !== null) el.dataset.zhOrig = cur;
        }
        const tr = translateDynamicText(el.dataset.zhOrig || cur);
        if (tr && el.textContent !== tr) el.textContent = tr;
      } else if (el.dataset.zhOrig) {
        if (el.textContent !== el.dataset.zhOrig) el.textContent = el.dataset.zhOrig;
      }
    });

    // 当前五殿铭牌
    const activeTab = document.querySelector('.hall-tab.active');
    const hallId = (activeTab && activeTab.dataset.hall) || 'yonghegong';
    const dTitle = document.getElementById('deity-title');
    const dWish = document.getElementById('deity-wish');
    const dDesc = document.getElementById('deity-desc');
    if (currentLang === 'en' && HALL_EN[hallId]) {
      if (dTitle) {
        if (!dTitle.dataset.zhOrig || /[\u4e00-\u9fa5]/.test(dTitle.textContent)) dTitle.dataset.zhOrig = dTitle.textContent;
        if (dTitle.textContent !== HALL_EN[hallId].title) dTitle.textContent = HALL_EN[hallId].title;
      }
      if (dWish) {
        if (!dWish.dataset.zhOrig || /[\u4e00-\u9fa5]/.test(dWish.textContent)) dWish.dataset.zhOrig = dWish.textContent;
        if (dWish.textContent !== HALL_EN[hallId].wish) dWish.textContent = HALL_EN[hallId].wish;
      }
      if (dDesc) {
        if (!dDesc.dataset.zhOrig || /[\u4e00-\u9fa5]/.test(dDesc.textContent)) dDesc.dataset.zhOrig = dDesc.textContent;
        if (dDesc.textContent !== HALL_EN[hallId].desc) dDesc.textContent = HALL_EN[hallId].desc;
      }
    } else if (currentLang === 'zh') {
      [dTitle, dWish, dDesc].forEach(el => {
        if (el && el.dataset.zhOrig && el.textContent !== el.dataset.zhOrig) el.textContent = el.dataset.zhOrig;
      });
    }

    // 集印列表按钮 + 求姻缘选项标签
    document.querySelectorAll('.stamp-go-btn, .stamp-done-tag, #fate-gender-row .seg-btn, #fate-seek-row .seg-btn, #fate-city-chips .q-chip, #fate-hobby-chips .q-chip').forEach(el => {
      if (currentLang === 'en') {
        const cur = el.textContent.trim();
        if (EXACT_EN[cur]) {
          el.dataset.zhOrig = cur;
          el.textContent = EXACT_EN[cur];
        }
      } else if (el.dataset.zhOrig) {
        el.textContent = el.dataset.zhOrig;
      }
    });
  }

  let applying = false;
  function applyLanguage(lang) {
    applying = true;
    currentLang = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (e) {}
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
    document.body.classList.toggle('lang-en', currentLang === 'en');
    document.title = currentLang === 'en'
      ? 'Beijing · Yonghe Temple | 3D Virtual Pilgrimage'
      : '北京 · 雍和宫 | 3D 线上祈福求事业';

    const langTxt = document.getElementById('lang-txt');
    if (langTxt) langTxt.textContent = currentLang === 'en' ? '中文' : 'EN';

    for (const [sel, en] of STATIC_TEXT) {
      rememberAndSet(document.querySelector(sel), en);
    }
    for (const [sel, enPh] of PLACEHOLDERS) {
      const el = document.querySelector(sel);
      if (!el) continue;
      if (!origPlaceholder.has(el)) origPlaceholder.set(el, el.getAttribute('placeholder') || '');
      el.setAttribute('placeholder', currentLang === 'en' ? enPh : origPlaceholder.get(el));
    }
    applyDynamicTranslations();
    applying = false;
  }

  // 监听动态 DOM 更新（切殿/切天色/摇签/打坐/集印刷新时保持英文同步）
  const observer = new MutationObserver(() => {
    if (applying || currentLang !== 'en') return;
    applying = true;
    applyDynamicTranslations();
    applying = false;
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  const langBtn = document.getElementById('btn-lang');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      const next = currentLang === 'en' ? 'zh' : 'en';
      applyLanguage(next);
      if (window.YHG3D && window.YHG3D.showToast) {
        window.YHG3D.showToast(next === 'en' ? 'Switched to English UI' : '已切换为中文界面', 1800);
      }
    });
  }

  // 初始应用已保存语言
  if (currentLang === 'en') applyLanguage('en');
})();
