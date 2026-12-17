'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT || process.env.SANSA3D_PORT || 18766);
const host = process.env.HOST || process.env.SANSA3D_HOST || '0.0.0.0';
const root = __dirname;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.hdr': 'application/octet-stream',
  '.wasm': 'application/wasm'
};

const STATIC_CACHE_EXTS = new Set(['.mp3', '.wav', '.png', '.jpg', '.jpeg', '.webp', '.glb', '.gltf', '.bin', '.wasm']);

/* ================= 基础公网防刷与限流 ================= */
const ipBuckets = new Map();
function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}
function checkRateLimit(req, limitPerMin) {
  const ip = getClientIp(req);
  const now = Date.now();
  let b = ipBuckets.get(ip);
  if (!b || now > b.resetAt) {
    b = { count: 0, resetAt: now + 60000 };
    ipBuckets.set(ip, b);
  }
  b.count++;
  return b.count <= limitPerMin;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, b] of ipBuckets.entries()) {
    if (now > b.resetAt) ipBuckets.delete(ip);
  }
}, 120000).unref();

function cleanText(str, maxLen) {
  return String(str || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function writeSse(res, eventName, payload) {
  if (!res || res.writableEnded) return;
  try {
    res.write('event: ' + eventName + '\n');
    res.write('data: ' + JSON.stringify(payload) + '\n\n');
  } catch (e) {}
}

/* ================= A. 全员实时同屏世界服务 (50人/殿自动分殿) ================= */
const MAX_PER_HALL = 50;
const worldSse = new Map();     // uid -> res
const worldPlayers = new Map(); // uid -> { uid, temple, hall, nickname, gender, robe, x, z, rotY, pose }

function pickHall(temple) {
  const prefix = (temple === 'jiuhua' ? 'jiuhua' : 'yonghegong') + ':';
  const counts = new Map();
  for (const p of worldPlayers.values()) {
    counts.set(p.hall, (counts.get(p.hall) || 0) + 1);
  }
  for (let i = 1; i <= 20; i++) {
    const name = prefix + '大殿' + i;
    if ((counts.get(name) || 0) < MAX_PER_HALL) return name;
  }
  return prefix + '大殿1';
}

function playersInHall(hall, excludeUid) {
  const list = [];
  for (const p of worldPlayers.values()) {
    if (p.hall === hall && p.uid !== excludeUid) list.push(p);
  }
  return list;
}

function countInHall(hall) {
  let n = 0;
  for (const p of worldPlayers.values()) if (p.hall === hall) n++;
  return n;
}

function broadcastHall(hall, excludeUid, eventName, payload) {
  for (const p of worldPlayers.values()) {
    if (p.hall === hall && p.uid !== excludeUid) {
      writeSse(worldSse.get(p.uid), eventName, payload);
    }
  }
}

/* ================= A2. 时辰秘境 · 香客时间胶囊存储 ================= */
const CAPSULE_SEALS = new Set(['day', 'dusk', 'night', 'snow']);
const capsuleStore = [
  {
    id: 'seed_day_1',
    author: '京华听松',
    city: '北京',
    seal: 'day',
    wish: '愿今年所谋之事如秋阳朗照，步步生金，贵人自来。',
    blessings: 12,
    createdAt: Date.now() - 86400000 * 3
  },
  {
    id: 'seed_day_2',
    author: '青禾居士',
    city: '杭州',
    seal: 'day',
    wish: '在雍和宫殿前晒了十分钟太阳，愿掘出这只愿瓶的你万事顺遂。',
    blessings: 9,
    createdAt: Date.now() - 86400000 * 2
  },
  {
    id: 'seed_dusk_1',
    author: '晚照归舟',
    city: '南京',
    seal: 'dusk',
    wish: '斜阳染红墙时许下的愿：慢一点也没关系，终会抵达想去的地方。',
    blessings: 15,
    createdAt: Date.now() - 86400000 * 2
  },
  {
    id: 'seed_dusk_2',
    author: '疏影横斜',
    city: '成都',
    seal: 'dusk',
    wish: '愿工作少些内耗，多些欢喜，傍晚总有好风相迎。',
    blessings: 7,
    createdAt: Date.now() - 86400000
  },
  {
    id: 'seed_night_1',
    author: '夜泊听钟',
    city: '苏州',
    seal: 'night',
    wish: '深夜来雍和宫点一盏心灯，愿所有熬过的夜都化作明晨的底气。',
    blessings: 18,
    createdAt: Date.now() - 86400000 * 4
  },
  {
    id: 'seed_night_2',
    author: '望舒',
    city: '上海',
    seal: 'night',
    wish: '若你在夜色里掘出这瓶星光，愿你今夜好眠，明朝无忧。',
    blessings: 11,
    createdAt: Date.now() - 43200000
  },
  {
    id: 'seed_snow_1',
    author: '踏雪寻梅',
    city: '哈尔滨',
    seal: 'snow',
    wish: '红墙落雪最宜藏愿：愿旧岁风霜尽散，来年花开满途。',
    blessings: 21,
    createdAt: Date.now() - 86400000 * 5
  },
  {
    id: 'seed_snow_2',
    author: '知秋',
    city: '北京',
    seal: 'snow',
    wish: '把一张上上签封在雪里，谁在雪天挖到，便把这份好运分你一半。',
    blessings: 14,
    createdAt: Date.now() - 36000000
  }
];

/* ================= B. 雍和宫求姻缘 · 在线实时配对服务 (SSE + JSON) ================= */
const sseClients = new Map();
const waitingQueue = [];
const activeRooms = new Map();
const userRoomMap = new Map();

function sendSse(uid, eventName, payload) {
  writeSse(sseClients.get(uid), eventName, payload);
}

function broadcastStats() {
  const payload = { online: Math.max(sseClients.size, worldPlayers.size), waiting: waitingQueue.length };
  for (const uid of sseClients.keys()) sendSse(uid, 'stats', payload);
}

function removeFromQueue(uid) {
  const idx = waitingQueue.findIndex(u => u.uid === uid);
  if (idx !== -1) waitingQueue.splice(idx, 1);
}

function leaveRoom(uid) {
  const rid = userRoomMap.get(uid);
  if (!rid) return;
  userRoomMap.delete(uid);
  const room = activeRooms.get(rid);
  if (!room) return;
  activeRooms.delete(rid);
  for (const u of room.users) {
    if (u.uid !== uid) {
      userRoomMap.delete(u.uid);
      sendSse(u.uid, 'partner_left', { roomId: rid });
    }
  }
}

function isGenderCompatible(a, b) {
  const aOk = !a.seekGender || a.seekGender === '不限' || a.seekGender === b.gender;
  const bOk = !b.seekGender || b.seekGender === '不限' || b.seekGender === a.gender;
  return aOk && bOk;
}

function scoreMatch(a, b) {
  let score = 78;
  const common = (a.hobbies || []).filter(h => (b.hobbies || []).includes(h));
  if (a.city && b.city && a.city.trim() === b.city.trim()) score += 12;
  score += Math.min(9, common.length * 4);
  return { score: Math.min(99, score), common };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 32 * 1024) { req.destroy(); reject(new Error('Body too large')); }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function jsonOut(res, code, obj) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  let urlObj;
  try {
    urlObj = new URL(req.url, 'http://localhost');
  } catch (e) {
    res.writeHead(400); res.end('Bad URL'); return;
  }
  const pathname = urlObj.pathname;

  if (pathname === '/health') {
    jsonOut(res, 200, {
      status: 'ok',
      service: 'yonghegong-3d-web',
      worldOnline: worldPlayers.size,
      fateOnline: sseClients.size,
      waiting: waitingQueue.length,
      rooms: activeRooms.size,
      uptimeSec: Math.floor(process.uptime())
    });
    return;
  }

  /* ---- 全员实时同屏接口 ---- */
  if (pathname === '/api/world/events' && req.method === 'GET') {
    const uid = cleanText(urlObj.searchParams.get('uid'), 64);
    if (!uid) { jsonOut(res, 400, { error: 'missing uid' }); return; }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(': connected\n\n');

    const temple = urlObj.searchParams.get('temple') === 'jiuhua' ? 'jiuhua' : 'yonghegong';
    const prev = worldPlayers.get(uid);
    const hall = (prev && prev.temple === temple) ? prev.hall : pickHall(temple);
    const pObj = {
      uid,
      temple,
      hall,
      nickname: cleanText(urlObj.searchParams.get('nickname'), 16) || '有缘香客',
      gender: urlObj.searchParams.get('gender') === '女' ? '女' : '男',
      robe: cleanText(urlObj.searchParams.get('robe'), 16) || 'saffron',
      x: Math.max(-24, Math.min(24, Number(urlObj.searchParams.get('x')) || 0)),
      z: Math.max(-22, Math.min(26, Number(urlObj.searchParams.get('z')) || 12)),
      rotY: Math.PI,
      pose: 'idle'
    };

    worldSse.set(uid, res);
    worldPlayers.set(uid, pObj);
    if (prev && prev.hall !== hall) {
      broadcastHall(prev.hall, uid, 'player_leave', {
        uid,
        hallCount: countInHall(prev.hall),
        totalOnline: worldPlayers.size
      });
    }

    const hCount = countInHall(hall);
    writeSse(res, 'world_init', {
      hall,
      hallCount: hCount,
      totalOnline: worldPlayers.size,
      players: playersInHall(hall, uid)
    });
    broadcastHall(hall, uid, 'player_join', {
      player: pObj,
      hallCount: hCount,
      totalOnline: worldPlayers.size
    });

    const hb = setInterval(() => {
      if (res.writableEnded) { clearInterval(hb); return; }
      try { res.write(': ping\n\n'); } catch (e) {}
    }, 20000);

    req.on('close', () => {
      clearInterval(hb);
      if (worldSse.get(uid) === res) {
        worldSse.delete(uid);
        const cur = worldPlayers.get(uid);
        worldPlayers.delete(uid);
        if (cur) {
          broadcastHall(cur.hall, uid, 'player_leave', {
            uid,
            hallCount: countInHall(cur.hall),
            totalOnline: worldPlayers.size
          });
        }
      }
    });
    return;
  }

  if (pathname === '/api/world/state' && req.method === 'POST') {
    if (!checkRateLimit(req, 150)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const uid = cleanText(body.uid, 64);
      const p = worldPlayers.get(uid);
      if (p) {
        if (typeof body.x === 'number' && Number.isFinite(body.x)) p.x = Math.max(-24, Math.min(24, body.x));
        if (typeof body.z === 'number' && Number.isFinite(body.z)) p.z = Math.max(-22, Math.min(26, body.z));
        if (typeof body.rotY === 'number' && Number.isFinite(body.rotY)) p.rotY = body.rotY;
        if (body.pose) p.pose = cleanText(body.pose, 16) || 'idle';
        if (body.robe) p.robe = cleanText(body.robe, 16) || p.robe;
        if (body.nickname) p.nickname = cleanText(body.nickname, 16) || p.nickname;
        broadcastHall(p.hall, uid, 'player_update', p);
      }
      jsonOut(res, 200, { ok: true });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  if (pathname === '/api/world/greet' && req.method === 'POST') {
    if (!checkRateLimit(req, 40)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const fromUid = cleanText(body.fromUid, 64);
      const toUid = cleanText(body.toUid, 64);
      const fromName = cleanText(body.fromName, 16) || '有缘香客';
      if (toUid && worldSse.has(toUid)) {
        writeSse(worldSse.get(toUid), 'player_greet', { fromUid, fromName });
      }
      jsonOut(res, 200, { ok: true });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  /* ---- 时辰秘境 · 香客时间胶囊接口 ---- */
  if (pathname === '/api/capsule/list' && req.method === 'GET') {
    const seal = cleanText(urlObj.searchParams.get('seal'), 12);
    const list = seal && CAPSULE_SEALS.has(seal)
      ? capsuleStore.filter(c => c.seal === seal)
      : capsuleStore;
    jsonOut(res, 200, {
      capsules: list.slice(-60).map(c => ({
        id: c.id,
        author: c.author,
        city: c.city,
        seal: c.seal,
        wish: c.wish,
        blessings: c.blessings,
        createdAt: c.createdAt,
        x: c.x,
        z: c.z
      }))
    });
    return;
  }

  if (pathname === '/api/capsule/bury' && req.method === 'POST') {
    if (!checkRateLimit(req, 20)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const wish = cleanText(body.wish, 80);
      if (!wish) { jsonOut(res, 400, { error: 'empty wish' }); return; }
      const seal = CAPSULE_SEALS.has(body.seal) ? body.seal : 'day';
      const uid = cleanText(body.uid, 64);
      const item = {
        id: 'cap_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        uid,
        author: cleanText(body.author, 16) || '有缘香客',
        city: cleanText(body.city, 12) || '京城',
        seal,
        wish,
        x: typeof body.x === 'number' && Number.isFinite(body.x) ? Number(Math.max(-22, Math.min(22, body.x)).toFixed(2)) : 0,
        z: typeof body.z === 'number' && Number.isFinite(body.z) ? Number(Math.max(-18, Math.min(22, body.z)).toFixed(2)) : 8,
        blessings: 0,
        createdAt: Date.now()
      };
      capsuleStore.push(item);
      if (capsuleStore.length > 220) capsuleStore.splice(8, capsuleStore.length - 220);
      const p = uid && worldPlayers.get(uid);
      if (p) {
        broadcastHall(p.hall, uid, 'capsule_buried', {
          id: item.id,
          author: item.author,
          seal: item.seal,
          x: item.x,
          z: item.z
        });
      }
      jsonOut(res, 200, { ok: true, capsule: { id: item.id, author: item.author, city: item.city, seal: item.seal, wish: item.wish, blessings: 0, createdAt: item.createdAt } });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  if (pathname === '/api/capsule/bless' && req.method === 'POST') {
    if (!checkRateLimit(req, 40)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const id = cleanText(body.id, 64);
      const fromName = cleanText(body.fromName, 16) || '有缘香客';
      const item = capsuleStore.find(c => c.id === id);
      if (!item) { jsonOut(res, 200, { ok: true, blessings: 1 }); return; }
      item.blessings = (item.blessings || 0) + 1;
      if (item.uid && worldSse.has(item.uid)) {
        writeSse(worldSse.get(item.uid), 'capsule_blessed', {
          id: item.id,
          fromName,
          blessings: item.blessings
        });
      }
      jsonOut(res, 200, { ok: true, blessings: item.blessings });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  /* ---- 求姻缘在线配对接口 ---- */
  if (pathname === '/api/fate/events' && req.method === 'GET') {
    const uid = cleanText(urlObj.searchParams.get('uid'), 64);
    if (!uid) { jsonOut(res, 400, { error: 'missing uid' }); return; }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(': connected\n\n');
    sseClients.set(uid, res);
    broadcastStats();

    const hb = setInterval(() => {
      if (res.writableEnded) { clearInterval(hb); return; }
      try { res.write(': ping\n\n'); } catch (e) {}
    }, 20000);

    req.on('close', () => {
      clearInterval(hb);
      if (sseClients.get(uid) === res) sseClients.delete(uid);
      removeFromQueue(uid);
      leaveRoom(uid);
      broadcastStats();
    });
    return;
  }

  if (pathname === '/api/fate/join' && req.method === 'POST') {
    if (!checkRateLimit(req, 30)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const uid = cleanText(body.uid, 64);
      if (!uid) { jsonOut(res, 400, { error: 'missing uid' }); return; }
      removeFromQueue(uid);
      leaveRoom(uid);

      const user = {
        uid,
        nickname: cleanText(body.nickname, 16) || '京城有缘人',
        gender: body.gender === '女' ? '女' : '男',
        seekGender: ['男', '女', '不限'].includes(body.seekGender) ? body.seekGender : '不限',
        city: cleanText(body.city, 12) || '北京',
        hobbies: Array.isArray(body.hobbies)
          ? body.hobbies.map(x => cleanText(x, 10)).filter(Boolean).slice(0, 6)
          : [],
        wish: cleanText(body.wish, 48) || '愿得一人心，携手共白首',
        joinedAt: Date.now()
      };

      let bestIdx = -1;
      let bestMeta = null;
      for (let i = 0; i < waitingQueue.length; i++) {
        const cand = waitingQueue[i];
        if (cand.uid === uid) continue;
        if (!isGenderCompatible(user, cand)) continue;
        const meta = scoreMatch(user, cand);
        if (!bestMeta || meta.score > bestMeta.score) {
          bestIdx = i;
          bestMeta = meta;
        }
      }

      if (bestIdx !== -1) {
        const partner = waitingQueue.splice(bestIdx, 1)[0];
        const roomId = 'fate_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        activeRooms.set(roomId, { id: roomId, users: [user, partner] });
        userRoomMap.set(user.uid, roomId);
        userRoomMap.set(partner.uid, roomId);

        const sameCity = user.city === partner.city;
        const reason = sameCity
          ? '同在' + user.city + (bestMeta.common.length ? ' · 共好「' + bestMeta.common.slice(0, 2).join('、') + '」' : ' · 同刻入宫祈缘')
          : (bestMeta.common.length ? '共好「' + bestMeta.common.slice(0, 2).join('、') + '」· 千里同心' : '同刻在雍和宫求缘 · 缘起当下');

        const payloadForPartner = { roomId, partner: user, commonHobbies: bestMeta.common, score: bestMeta.score, reason };
        const payloadForUser = { roomId, partner, commonHobbies: bestMeta.common, score: bestMeta.score, reason };

        sendSse(partner.uid, 'matched', payloadForPartner);
        sendSse(user.uid, 'matched', payloadForUser);
        broadcastStats();
        jsonOut(res, 200, { status: 'matched', ...payloadForUser });
        return;
      }

      waitingQueue.push(user);
      broadcastStats();
      jsonOut(res, 200, { status: 'waiting', waiting: waitingQueue.length, online: Math.max(sseClients.size, worldPlayers.size) });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  if (pathname === '/api/fate/leave' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const uid = cleanText(body.uid, 64);
      removeFromQueue(uid);
      leaveRoom(uid);
      broadcastStats();
      jsonOut(res, 200, { ok: true });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  if (pathname === '/api/fate/action' && req.method === 'POST') {
    if (!checkRateLimit(req, 60)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const uid = cleanText(body.uid, 64);
      const act = cleanText(body.action, 24) || 'ribbon';
      const rid = userRoomMap.get(uid);
      const room = rid && activeRooms.get(rid);
      if (room) {
        const sender = room.users.find(u => u.uid === uid);
        for (const u of room.users) {
          if (u.uid !== uid) sendSse(u.uid, 'partner_action', { action: act, from: sender ? sender.nickname : '有缘人' });
        }
      }
      jsonOut(res, 200, { ok: true });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  if (pathname === '/api/fate/chat' && req.method === 'POST') {
    if (!checkRateLimit(req, 60)) { jsonOut(res, 429, { error: 'too many requests' }); return; }
    try {
      const body = await readJsonBody(req);
      const uid = cleanText(body.uid, 64);
      const text = cleanText(body.text, 120);
      const rid = userRoomMap.get(uid);
      const room = rid && activeRooms.get(rid);
      if (room && text) {
        const sender = room.users.find(u => u.uid === uid);
        for (const u of room.users) {
          if (u.uid !== uid) sendSse(u.uid, 'chat', { from: sender ? sender.nickname : '有缘人', text, ts: Date.now() });
        }
      }
      jsonOut(res, 200, { ok: true });
    } catch (e) {
      jsonOut(res, 400, { error: 'invalid payload' });
    }
    return;
  }

  // 静态文件服务
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const file = path.join(root, safePath);
  if (!file.startsWith(root)) { res.writeHead(403); res.end('Forbidden'); return; }
  const baseName = path.basename(file);
  if (baseName === 'server.cjs' || baseName === 'Dockerfile' || baseName === 'docker-compose.yml' || baseName === 'ecosystem.config.cjs' || baseName === 'render.yaml' || baseName === 'package.json') {
    res.writeHead(404); res.end('Not Found'); return;
  }

  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404); res.end('Not Found'); return; }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mime[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': STATIC_CACHE_EXTS.has(ext) ? 'public, max-age=604800' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin'
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
});

function shutdown() {
  for (const res of sseClients.values()) { try { res.end(); } catch (e) {} }
  for (const res of worldSse.values()) { try { res.end(); } catch (e) {} }
  sseClients.clear();
  worldSse.clear();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(port, host, () => {
  console.log('北京 · 雍和宫 3D 实时同屏与求姻缘服务已启动  http://' + host + ':' + port + '/');
});
