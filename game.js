'use strict';
// ───────── 블루 로그북: 다이빙 ─────────
const PXM = 40;          // 1m = 40px
const TS = 8;            // 게임 1초 = 실제 8초
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ── 그림
const IMG = {}; let imgLeft = 0, imgTotal = 0;
function loadImg(k, src) { imgTotal++; imgLeft++; const im = new Image(); im.onload = im.onerror = () => { imgLeft--; }; im.src = src; IMG[k] = im; }
Object.keys(SPC).forEach(k => loadImg(k, 'img/sp/' + k + '.webp'));
['jeju', 'zone0', 'zone1', 'zone2', 'zone3', 'diver', 'rock'].forEach(k => loadImg('bg_' + k, 'img/bg/' + k + '.webp'));
const ok = im => im && im.complete && im.naturalWidth > 0;

// ── 뷜만 ZHL-16C (질소 10개 조직), GF 85
const ZH = [[5, 1.1696, .5578], [8, 1, .6514], [12.5, .8618, .7222], [18.5, .7562, .7825], [27, .62, .8126], [38.3, .5043, .8434], [54.3, .441, .8693], [77, .4, .891], [109, .375, .9092], [146, .35, .9222]];
const GF = .85, PH2O = .0627;
function surfTis() { return ZH.map(() => (1 - PH2O) * .79); }
function tisStep(tis, P, fN2, min) { const pi = (P - PH2O) * fN2; for (let i = 0; i < ZH.length; i++) tis[i] += (pi - tis[i]) * (1 - Math.pow(2, -min / ZH[i][0])); }
function ceilingM(tis) { let c = 0; for (let i = 0; i < ZH.length; i++) { const [, a, b] = ZH[i]; const pt = (tis[i] - a * GF) / (GF / b - GF + 1); c = Math.max(c, (pt - 1) * 10); } return c; }
function ndlMin(tis, P, fN2) { if (ceilingM(tis) > 0) return 0; const t = tis.slice(); for (let m = 1; m <= 99; m++) { tisStep(t, P, fN2, 1); if (ceilingM(t) > 0) return m - 1; } return 99; }
function n2Load(tis) { let mx = 0; for (let i = 0; i < ZH.length; i++) { const [, a, b] = ZH[i]; const M = a + 1 / b; mx = Math.max(mx, (tis[i] - .74) / (M - .74)); } return clamp(mx, 0, 1); }

// ── 지형
function floorAt(st, x) {
  const p = st.pr; let d = p[p.length - 1][1];
  for (let i = 0; i < p.length - 1; i++) if (x >= p[i][0] && x <= p[i + 1][0]) { const k = (x - p[i][0]) / (p[i + 1][0] - p[i][0]); d = lerp(p[i][1], p[i + 1][1], k * k * (3 - 2 * k)); break; }
  const steep = p.some((q, i) => i && Math.abs(q[1] - p[i - 1][1]) / (q[0] - p[i - 1][0] + .01) > 3 && x > p[i - 1][0] - 2 && x < q[0] + 2);
  return d + (steep ? 0 : Math.sin(x * .45 + st.L) * .35 + Math.sin(x * 1.3) * .15);
}
function solidAt(st, x) { let f = floorAt(st, x); const w = st.wreck; if (w && x > w.x0 && x < w.x1) { const k = Math.min(x - w.x0, w.x1 - x); f = Math.min(f, w.top + Math.max(0, 4 - k) * 1.5); } return f; }

// ── 다이빙 시작
let V = null;
function startDive(site, opt) {
  const suit = SUITS[opt.suit], tank = TANKS[opt.tank], fO2 = opt.gas === 'ean32' ? .32 : .21;
  const lim = opt.course && opt.course.lim ? opt.course.lim : certLim();
  V = {
    st: site, suit, tank, fO2, fN2: 1 - fO2, lim, course: opt.course || null,
    x: 6, y: 0, vx: 0, vy: 0, dir: 1, bcd: 8, bar: 200, sac: S.sac, t: 0, maxD: 0, sumD: 0,
    tis: S.tis.slice(), ceil: 0, ndl: 99, ndlT: 0, viol: [], warn: {}, touch: 0, touchCd: 0, fastT: 0, fastN: 0, stopT: 0, stopOk: false,
    photos: [], seen: {}, fish: [], schools: [], parts: [], silt: 0, cam: { x: 0, y: -200 }, hooked: false, inp: { x: 0, y: 0 }, tgt: null, keys: {},
    bud: { an: { face: 1, want: 1, pitch: 0, kp: 2, amp: .2 }, x: 3, y: .3, vx: 0, vy: 0, bar: 200, dir: 1, sig: null, sigT: 0, nextAsk: rnd(140, 220), lostT: 0, okN: 0, missN: 0, said70: false, said50: false, airT: 0 },
    an: { face: 1, want: 1, pitch: 0, kp: 0, amp: .2 }, surfT: 0, done: false, breath: 0, lung: 0, msgT: 0, flash: 0, snap: null, startTis: S.tis.slice(), cold: 1 + Math.max(0, suit.warm - site.temp) * .03, ooa: false, depT: 0, ppT: 0, decoT: 0, boatX: 6
  };
  V.cold = 1 + Math.max(0, (suit.warm - site.temp)) * .035;
  V.qw = {}; V.qN = 0; V.qCd = 1.5; V.q = null; V.qRes = []; V.it = S.items || {}; V.mis = opt.mis || []; V.found = []; V.hookPh = false;
  const got = (S.finds && S.finds[site.id]) || [];
  V.finds = (FINDS[site.id] || []).map((f, i) => ({ i, x: f[0], n: f[1], d: f[2], y: solidAt(site, f[0]) - .25, got: got.includes(i) }));
  initTrip(V); spawnLife(V.st); Encounters.prepare(V); Ocean.init(V);

  MODE = 'dive'; showDiveUI(true);
  msg(`${site.n} · 수온 ${site.temp}°C · 시야 ${V.st.vis.toFixed(1)}m`, 3);
  if(V.ocean)msg('왼쪽 스틱 이동 · 화면을 밀어 둘러보기 · ↓ 하강',4);
  else if (!S.logs.length) V.tutorial10=setTimeout(() => V && !V.ocean && !V.mixed10 && msg('왼쪽 아래 배기(−)를 눌러 BCD 공기를 빼면 천천히 가라앉아요', 5), 3200);
}
function makeMissions(st) {
  const pool = [], sp = st.sp.map(x => x[0]).filter(id => !['whaleshark', 'mola'].includes(id) || Math.random() < .3);
  const nm = id => SPC[id].n;
  const ph = pick(sp.filter(id => SPC[id].r >= 1)); if (ph) pool.push({ k: 'photo', id: ph, n: 3, t: `${nm(ph)} 사진 ★3 이상`, dp: 60, first: 1 });
  const rare = sp.filter(id => SPC[id].r >= 2 && id !== ph); if (rare.length) { const id = pick(rare); pool.push({ k: 'see', id, t: `${nm(id)} 만나기`, dp: 50 + SPC[id].r * 10 }); }
  pool.push({ k: 'touch0', t: '바닥·산호에 한 번도 닿지 않기', dp: 50 }, { k: 'air', n: 80, t: '공기 80bar 이상 남기고 출수', dp: 40 }, { k: 'stop', t: '급상승 경보 없이 안전 정지 3분', dp: 50 }, { k: 'time', n: 40, t: '잠수 시간 40분 이상', dp: 40 }, { k: 'find', t: '숨은 물건 1개 찾기', dp: 60 }, { k: 'ph5', n: 5, t: '서로 다른 생물 5종 사진', dp: 60 }, { k: 'bud', t: '버디 OK 신호에 모두 답하기', dp: 40 });
  if (st.hook) pool.push({ k: 'hook', t: '리프 훅을 걸고 상어 사진 찍기', dp: 80, first: 1 });
  const first = pool.filter(m => m.first), rest = pool.filter(m => !m.first).sort(() => Math.random() - .5);
  return [pick(first)].concat(rest).filter(Boolean).slice(0, 3);
}
function misDone(m, v, r) {
  if (m.k === 'photo') return v.photos.some(p => p.id === m.id && p.stars >= m.n);
  if (m.k === 'see') return !!v.seen[m.id];
  if (m.k === 'find') return v.found.length > 0;
  if (m.k === 'ph5') return new Set(v.photos.map(p => p.id)).size >= 5;
  if (m.k === 'hook') return v.hookPh;
  if (!r) return null; // 끝나야 알 수 있음
  if (m.k === 'touch0') return r.touch === 0 && r.min >= 15;
  if (m.k === 'air') return r.bar1 >= m.n;
  if (m.k === 'stop') return r.stop && v.fastN === 0 && !v.viol.some(x => x.k === 'fast');
  if (m.k === 'time') return r.min >= m.n;
  if (m.k === 'bud') return v.bud.okN >= 1 && v.bud.missN === 0;
  return false;
}
function lvOf(xp) { let l = 0; LEVELS.forEach((x, i) => { if (xp >= x[0]) l = i; }); return l; }
function certLim() { return S.cert.deep ? 40 : S.cert.aow ? 30 : 18; }
function dsz(sp) { return sp.m < 1 ? .32 + sp.m * .9 : sp.m * .85; }

function spawnLife(st) {
  const F = V.fish;
  st.sp.forEach(([id, cnt, mode, n]) => {
    const sp = SPC[id]; let c = Math.floor(cnt) + (Math.random() < cnt % 1 ? 1 : 0);
    for (let i = 0; i < c; i++) {
      if (mode === 'school') { const x = id === 'sardine' && st.id === 'moalboal' ? 84 + i * 10 : rnd(40, st.L - 40), fl = floorAt(st, x); const cy = id === 'sardine' ? (st.id === 'moalboal' ? 10 : clamp(fl - 6, 6, 22)) : clamp(fl - rnd(2, 4), 3, 30); V.schools.push({ id, sp, cx: x, cy, hx: x, n: n || 30, ph: Math.random() * 9, mem: [], r: id === 'sardine' ? 4 : 2.5 }); continue; }
      const f = { id, sp, ph: Math.random() * 9, vx: 0, vy: 0, dir: Math.random() < .5 ? 1 : -1, st: 'idle', tt: rnd(5, 40), seen: 0 };
      if (mode === 'wall') { f.x = rnd(238, 340); f.y = rnd(13, 30); f.kind = 'pelagic'; f.hx = 290; f.span = 55; }
      else if (mode === 'station') { f.x = st.station + rnd(-6, 6); f.y = floorAt(st, st.station) - rnd(3, 6); f.kind = 'station'; f.a = Math.random() * TAU; }
      else if (mode === 'pass') { f.kind = 'pass'; f.x = -40; f.y = 7; f.when = rnd(60, 260); f.dir = 1; }
      else {
        f.x = rnd(15, st.L - 10); const fl = solidAt(st, f.x); f.kind = sp.kind;
        if (sp.kind === 'bottom') f.y = fl - dsz(sp) * .35;
        else if (sp.kind === 'reef') f.y = fl - rnd(.6, 2.6);
        else if (sp.kind === 'turtle') { f.y = fl - .4; f.rest = 1; }
        else if (sp.kind === 'drift') f.y = rnd(3, Math.min(16, fl - 2));
        else f.y = rnd(5, Math.max(6, fl - 2));
        f.hx = f.x; f.hy = f.y; f.span = sp.kind === 'pelagic' ? rnd(30, 70) : 5;
      }
      F.push(f);
    }
  });
  V.schools.forEach(s => { for (let i = 0; i < s.n; i++) s.mem.push({ a: Math.random() * TAU, rr: Math.sqrt(Math.random()), z: rnd(-1, 1), ph: Math.random() * 9, ox: 0, oy: 0 }); });
}

function msg(t, sec = 2.2) { const el = $('dmsg'); el.textContent = t; el.classList.add('on'); clearTimeout(msg.tm); msg.tm = setTimeout(() => el.classList.remove('on'), sec * 1000); }
function warnOnce(k, t, gap = 12) { if (V.warn[k] > V.t) return; V.warn[k] = V.t + gap * TS; msg(t, 2.6); beep(k === 'fast' ? 2 : 1); }
function violate(k, t) { if (V.viol.some(v => v.k === k)) return; V.viol.push({ k, t }); msg(t, 3.5); beep(3); }

// ── 갱신
function exitStatus(v){
  const b=$('exitBtn'),info=$('exitInfo');
  b.classList.toggle('returning',!!v.returning);
  const label=v.returning?'출수 취소':'출수하기';
  if(b.textContent!==label)b.textContent=label;
  const state=!v.returning?'':v.ceil>0?'감압 대기':v.maxD>10&&!v.stopOk&&Math.abs(v.y-5)<.5?'정지 '+Math.ceil(Math.max(0,180-v.stopT))+'초':'자동 출수 중';
  if(info.textContent!==state)info.textContent=state;
}
function diveUpdate(dt) {
  const v = V; if (!v || v.done) return;
  const dtr = dt * TS, st = v.st; v.t += dtr; currents(v,dt);
  // 입력
  let ix = 0, iy = 0; if (v.keys.l) ix--; if (v.keys.r) ix++; if (v.keys.u) iy--; if (v.keys.d) iy++;
  if (v.tgt) { const wx = (v.tgt.x / DK + v.cam.x) / PXM, wy = (v.tgt.y / DK + v.cam.y) / PXM, dx = wx - v.x, dy = wy - v.y, l = Math.hypot(dx, dy); if (l > .25) { ix = dx / l; iy = dy / l; } }
  let across=0;if(v.ocean)[ix,iy,across]=Ocean.steer(v,dt);
  const il = Math.hypot(ix, iy,across); if (il > 1) { ix /= il; iy /= il; }
  v.inp.x = ix; v.inp.y = iy;
  if(!v.ocean){if (v.keys.inf) bcdAdj(dt, 1); if (v.keys.def) bcdAdj(dt, -1);}
  // 부력
  const P = 1 + v.y / 10;
  v.breath += dtr / 4.5; const ph = v.breath % 1; v.lung = Math.sin(v.breath * TAU) * .5;
  if (Math.floor(v.breath) !== Math.floor(v.breath - dtr / 4.5) && v.y > .5) exhale(v.x + v.dir * .5, v.y - .4, 6);
  const W = v.suit.b / 1.5 + v.tank.lift * .75;
  const Bk = v.bcd / P + v.suit.b / P + v.lung + v.tank.lift * (200 - v.bar) / 200 - W;
  v.Bk = Bk;
  // 해류 (바닥 가까이는 약함, 블루코너는 벽 끝으로 갈수록 셈)
  let cur = st.cur; if (st.hook) cur *= v.x < 120 ? .4 : v.x < 236 ? 1.2 : .6; const nearF = clamp((solidAt(st, v.x) - v.y) / 3, .25, 1); cur *= nearF;
  // 목표 속도 (m/s, 실제)
  const fin = .3 * (1 + Math.min(S.logs.length, 30) * .006) * (v.it.fins ? 1.15 : 1);
  let tvx = ix * fin + cur, tvy = (iy > 0 ? iy * .22 : iy * .12) - Bk * .06;
  v.an.dpv = !!(v.keys.dpv && v.it.dpv);
  if (v.an.dpv && Math.random() < dtr * 2) v.parts.push({ k: 'bub', x: v.x - v.dir * 1, y: v.y + rnd(-.2, .2), vx: -v.dir * .2, vy: -.05, life: 30, s: rnd(1, 2.5) });
  if (v.an.dpv) { const dx = il > .2 ? ix : v.dir; tvx = dx * 1.05 + cur * .5; tvy += (il > .2 ? iy : 0) * .12; }
  if(v.ocean){tvy=iy>0?iy*.21:iy*.12;if(v.an.dpv)tvx=ix*1.05+cur*.5;if(!iy)v.vy*=Math.exp(-dtr*2)}
  if(v.returning){
    const goal=v.ceil>0?v.ceil+.6:v.maxD>10&&!v.stopOk?5:0;
    v.hooked=false;tvx=0;tvy=clamp((goal-v.y)*.48,-.13,.15);
    v.vy=clamp(v.vy,-.13,.15);
    exitStatus(v);
  }
  if (v.y <= 0.02 && tvy < 0) tvy = 0;
  if (v.hooked) { tvx = 0; tvy = 0; }
  v.vx += (tvx - v.vx) * (1 - Math.exp(-dtr / 1.2)); v.vy += (tvy - v.vy) * (1 - Math.exp(-dtr / 2));
  v.dir = v.an.want;
  v.x = clamp(v.x + v.vx * dtr, 1, st.L - 1); v.y = Math.max(0, v.y + v.vy * dtr);
  if (v.y === 0 && v.vy < 0) v.vy = 0;
  const fl = v.ocean?Ocean.ground(st,v.x,v.ocean.z):solidAt(st, v.x);
  v.touchCd -= dtr;
  if (v.y > fl - .55) { const hit = v.vy > .07 || (Math.abs(v.vx) > .22 && v.inp.y >= -.1 && Math.hypot(v.inp.x, v.inp.y) > .3); v.y = fl - .55; v.vy = Math.min(0, v.vy); if (hit && v.touchCd <= 0) { v.touch++; v.touchCd = 6; v.silt = Math.min(1, v.silt + .5); for (let i = 0; i < 26; i++) v.parts.push({ k: 'silt', x: v.x + rnd(-1, 1), y: fl - rnd(0, .6), vx: rnd(-.15, .15), vy: rnd(-.12, -.02), life: rnd(8, 16) * TS }); warnOnce('touch', st.coral === 'kelp' ? '바닥에 닿았어요. 부력을 조금 더 띄워요' : '산호에 닿았어요! 부력을 조절해 떠 있어요', 6); } }
  v.silt = Math.max(0, v.silt - dtr / 90);
  // 공기
  const work = v.an.dpv ? .9 : (1 + .55 * il * (v.it.fins ? .8 : 1) + (v.hooked ? .1 : 0));
  let sacNow = v.sac * work * v.cold;
  if (!v.ooa) v.bar -= sacNow * P / 60 * dtr / v.tank.L;
  else { v.bud.bar -= sacNow * P / 60 * dtr / 12; }
  v.bud.bar -= 16 * P * (v.ooa ? 1 : 1) / 60 * dtr / 12;
  if (v.bar <= 0 && !v.ooa) { v.bar = 0; const bd = Math.hypot(v.bud.x - v.x, v.bud.y - v.y); if (bd < 4) { v.ooa = true; violate('ooa', '공기가 떨어졌어요! 버디의 보조 호흡기로 숨 쉬며 같이 올라가요'); } else { violate('cesa', '공기가 떨어졌는데 버디가 멀어요. 비상 수영 상승!'); endDive('cesa'); return; } }
  if (v.bar < 70 && v.bar > 50) warnOnce('b70', '공기 70bar. 이제 돌아갈 준비를 해요', 40);
  if (v.bar <= 50 && v.y > 6) warnOnce('b50', '공기 50bar 아래! 천천히 올라가 안전 정지를 해요', 25);
  // 감압
  tisStep(v.tis, P, v.fN2, dtr / 60);
  v.ndlT -= dt; if (v.ndlT <= 0) { v.ndlT = .4; v.ceil = ceilingM(v.tis); v.ndl = ndlMin(v.tis, P, v.fN2); }
  if (v.ceil > 0) { if (!v.warn.deco) { v.warn.deco = 1; msg('무감압 한계를 넘었어요! 표시된 감압 정지 수심 아래에 머물러요', 4); beep(3); } if (v.y < v.ceil - .4) { v.decoT += dtr; if (v.decoT > 20) violate('deco', '감압 정지 수심보다 위로 올라왔어요'); } }
  else if (v.ndl <= 3 && v.y > 8) warnOnce('ndl', `무감압 한계 ${v.ndl}분! 조금 얕은 곳으로 올라가요`, 20);
  // 상승 속도
  const rate = -v.vy * 60; v.rate = rate;
  if (rate > 10.5 && v.y > .8) { v.fastT += dtr; warnOnce('fast', '상승이 너무 빨라요! 배기(−)로 BCD 공기를 빼요', 4); if (v.fastT > 6) { v.fastN++; v.fastT = 0; if (rate > 18 || v.fastN >= 3) violate('fast', '급상승! 감압병 위험이 커요'); } } else v.fastT = Math.max(0, v.fastT - dtr * .5);
  // 수심 한계·산소 분압
  if (v.y > v.lim + .5) { v.depT += dtr; warnOnce('lim', `자격 수심 ${v.lim}m를 넘었어요. 올라가요`, 8); if (v.depT > 25) violate('lim', `자격 수심 ${v.lim}m 초과`); } else v.depT = Math.max(0, v.depT - dtr);
  if (v.fO2 > .21 && (P * v.fO2) > 1.4) { v.ppT += dtr; warnOnce('ppo2', '산소 분압 1.4 초과! 나이트록스 최대 수심 34m 위로 올라가요', 6); if (v.ppT > 15) violate('ppo2', '나이트록스 최대 수심 초과'); }
  v.maxD = Math.max(v.maxD, v.y); v.sumD += v.y * dtr;
  // 안전 정지
  const needStop = v.maxD > 10;
  if (needStop && !v.stopOk && v.y >= 2.8 && v.y <= 6.5 && v.ceil <= 0 && v.t > 120) { v.stopT += dtr; if (v.stopT >= 180) { v.stopOk = true; msg('안전 정지 3분 완료! 천천히 수면으로 올라가요', 3); beep(0); } }
  // 수면·출수
  if(v.returning&&v.y<.12&&v.ceil<=0&&(!needStop||v.stopOk)){v.y=0;endDive('ok');return}
  if (v.y < .25 && v.ceil > 0 && v.t > 90) violate('deco', '감압을 다 하지 않고 수면에 올라왔어요');
  // 리프 훅
  const canHook = st.hook && v.x > st.hook[0] && v.x < st.hook[1] && v.y > fl - 2.2;
  $('hookBtn').classList.toggle('off', !canHook && !v.hooked);
  $('hookBtn').textContent = v.hooked ? '훅 풀기' : '리프 훅';
  if (v.hooked && !canHook) v.hooked = false;
  v.finds.forEach(f => { if (!f.got && Math.hypot(f.x - v.x, f.y - v.y,v.ocean?.z||0) < 1.4) { f.got = true; v.found.push(f.i); msg(`숨은 물건 발견! ${f.n}`, 3); beep(0); for (let i = 0; i < 14; i++) v.parts.push({ k: 'bub', x: f.x + rnd(-.3, .3), y: f.y, vx: rnd(-.05, .05), vy: rnd(-.3, -.1), life: 40, s: rnd(1, 2.5) }); } });
  updateBuddy(dtr, P);
  animDiver(v.an, v.vx, v.vy, v.inp, dt); const bi = { x: clamp(v.bud.vx * 4, -1, 1), y: clamp(v.bud.vy * 4, -1, 1) }; animDiver(v.bud.an, v.bud.vx, v.bud.vy, bi, dt);
  updateLife(dt, dtr);
  // 입자
  for (let i = v.parts.length - 1; i >= 0; i--) { const p = v.parts[i]; p.life -= dtr; p.x += p.vx * dtr; p.y += p.vy * dtr; if (p.k === 'bub') { p.vy -= .02 * dtr; p.x += Math.sin(p.y * 3 + i) * .002 * dtr; if (p.y < 0) p.life = 0; } else p.vx += (cur * .6 - p.vx) * .02; if (p.life <= 0) v.parts.splice(i, 1); }
  if (v.parts.length > 500) v.parts.splice(0, 100);
  // 카메라
  const vw = VW / DK, vh = VH / DK, tx = v.x * PXM - vw * (.5 - v.dir*(v.lens===1?.13:.05)) + v.vx * TS * PXM * .2, ty = v.y * PXM - vh * .45;
  v.cam.x += (clamp(tx, 0, st.L * PXM - vw) - v.cam.x) * Math.min(1, dt * 3);
  v.cam.y += (clamp(ty, -vh * .35, (st.pr.reduce((a, p) => Math.max(a, p[1]), 0) + 6) * PXM - vh) - v.cam.y) * Math.min(1, dt * 3);
  v.flash -= dt;
  hudDive();
  if(!v.returning && v.mode===1 && v.t>6*TS && v.y>1) knowTick(v, dt);
}
function bcdAdj(dt, s) { const v = V; if (!v) return; const P = 1 + v.y / 10; if (s > 0) { if (v.bar > 1) v.bcd = Math.min(16, v.bcd + dt * TS * .6 * P / P * 1); } else { v.bcd = Math.max(0, v.bcd - dt * TS * 1.1); if (v.bcd > 0 && Math.random() < dt * 20) v.parts.push({ k: 'bub', x: v.x - v.dir * .1, y: v.y - .6, vx: rnd(-.02, .02), vy: -.25, life: 60, s: rnd(1, 2.4) }); } }
function exhale(x, y, n) { for (let i = 0; i < n; i++) V.parts.push({ k: 'bub', x: x + rnd(-.1, .1), y: y + rnd(-.1, .1), vx: rnd(-.02, .02), vy: rnd(-.35, -.2), life: 80, s: rnd(1.2, 3.2) }); }

function updateBuddy(dtr, P) {
  const v = V, b = v.bud, st = v.st;
  const tx = v.x - v.dir * 1.8, ty = Math.max(.2, v.y - .5), dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
  let sp = d > 1 ? Math.min(d > 6 ? 1.1 : .42, d * .12) : 0;
  if (b.sig && b.sig.k === 'look' && b.sig.f) { const f = b.sig.f; const gx = f.x - 1.5 * Math.sign(f.x - b.x || 1), gy = f.y - .8; const l = Math.hypot(gx - b.x, gy - b.y); if (l > .6) { b.vx += ((gx - b.x) / l * .3 - b.vx) * .05; b.vy += ((gy - b.y) / l * .2 - b.vy) * .05; } else { b.vx *= .9; b.vy *= .9; } }
  else { b.vx += ((d ? dx / d * sp : 0) + st.cur * .5 - b.vx) * (1 - Math.exp(-dtr / 2)); b.vy += ((d ? dy / d * sp * .6 : 0) - b.vy) * (1 - Math.exp(-dtr / 2)); }
  if (v.hooked) { b.vx *= .8; }
  b.x += b.vx * dtr; b.y = Math.max(0, b.y + b.vy * dtr); const fl = solidAt(st, b.x); if (b.y > fl - .7) b.y = fl - .7;
  b.dir = b.an.want;
  b.ph = (b.ph || 0) + dtr / 4.2; if (Math.floor(b.ph) !== Math.floor(b.ph - dtr / 4.2) && b.y > .5) exhale(b.x + b.dir * .5, b.y - .4, 5);
  const sep = Math.hypot(b.x - v.x, b.y - v.y);
  if (sep > 9) { b.lostT += dtr; warnOnce('bud', '버디와 너무 떨어졌어요. 버디 쪽으로 가요', 15); if (b.lostT > 90) violate('buddy', '버디를 잃어버렸어요'); } else b.lostT = Math.max(0, b.lostT - dtr * 2);
  // 신호
  b.sigT -= dtr;
  if (b.sig && b.sigT <= 0) { if (b.sig.k === 'ok') { b.missN++; msg('버디의 OK 신호에 답하지 않았어요'); } b.sig = null; $('okBtn').classList.add('off'); }
  if (!b.sig && v.t > b.nextAsk && v.y > 3) { b.sig = { k: 'ok' }; b.sigT = 25; b.nextAsk = v.t + rnd(200, 320); $('okBtn').classList.remove('off'); beep(0); }
  if (!b.sig && v.t > 40) { const f = v.fish.find(f => SPC[f.id].r >= 2 && !v.seen[f.id] && Math.hypot(f.x - b.x, f.y - b.y) < 9 && !f.gone && (f.kind !== 'pass' || f.on)); if (f && Math.random() < dtr * .02) { b.sig = { k: 'look', f }; b.sigT = 30; msg(`버디가 무언가를 가리켜요!`, 2.5); } }
  if (b.bar < 70 && !b.said70) { b.said70 = true; b.sig = { k: '70' }; b.sigT = 6; msg('버디 신호: 공기 70bar 남았어요', 3); }
  if (b.bar < 50 && !b.said50) { b.said50 = true; b.sig = { k: 'up' }; b.sigT = 8; msg('버디 신호: 엄지 위로! 올라가자는 뜻이에요', 3.5); }
  if (b.said50 && v.y > 8) { b.airT += dtr; if (b.airT > 150) violate('budair', '버디 공기가 부족한데 계속 깊은 곳에 있었어요'); }
  if (b.bar < 0) b.bar = 0;
}
function buddyOk() { const b = V && V.bud; if (!b || !b.sig || b.sig.k !== 'ok') return; b.okN++; b.sig = { k: 'okr' }; b.sigT = 2.5 * TS; $('okBtn').classList.add('off'); beep(0); msg('OK! 버디도 OK 신호를 돌려줘요'); }

function updateLife(dt, dtr) {
  const v = V, st = v.st, dspd = Math.hypot(v.vx, v.vy), fast = dspd > .3;
  v.fish.forEach(f => {
    const sp = f.sp, dx = f.x - v.x, dy = f.y - v.y, d = Math.hypot(dx, dy) || .01;
    const shy = sp.shy * (fast ? 1.6 : dspd < .12 ? .6 : 1);
    f.ph += dtr * .5;
    if (!v.ocean && d < 6) { const k = sp.camo ? clamp(1 - (d - 1) / 2.5, 0, 1) : 1; if (k > .5 && !v.seen[f.id]) { v.seen[f.id] = 1; if (!S.spc[f.id]) msg(`처음 보는 생물: ${sp.n}`, 2.2); } }
    if(f.entry){Encounters.circuit(f,v,dtr);return}
    if (f.kind === 'bottom') { if (f.id === 'nudi') f.x += Math.sin(f.ph * .05) * .0006 * dtr; if (d < shy && sp.shy > .4) { f.hide = Math.min(1, (f.hide || 0) + dtr * .3); } else f.hide = Math.max(0, (f.hide || 0) - dtr * .05); return; }
    if (f.kind === 'station') { f.a += dtr * .05; const cx = st.station, cy = floorAt(st, cx) - 4.5; let tx = cx + Math.cos(f.a) * 6, ty = cy + Math.sin(f.a * 2) * 1.5; if (d < shy) { tx += dx / d * 3; ty -= 2; } f.vx = (tx - f.x) * .08; f.vy = (ty - f.y) * .08; f.dir = Math.sin(f.a) < 0 ? 1 : -1; }
    else if (f.kind === 'pass') { if (!f.on) { if (v.t > f.when) { f.on = 1; f.x = v.x - 30; f.y = clamp(v.y + rnd(-1, 2), 4, 12); msg('저 멀리 거대한 그림자가… 고래상어예요!', 3); beep(0); } return; } f.vx = .45; f.vy = Math.sin(f.ph * .1) * .03; f.dir = 1; if (f.x > st.L + 30) { f.on = 0; f.when = 1e9; } }
    else if (f.kind === 'pelagic') { f.tt -= dtr; if (f.tt <= 0 || Math.abs(f.x - f.hx) > f.span) { f.dir = f.x > f.hx ? -1 : 1; f.tt = rnd(20, 60); f.ty = clamp(f.y + rnd(-4, 4), 4, solidAt(st, f.x) - 2); } let tvx = f.dir * (sp.big ? .35 : .5) * (sp.m < 1 ? .7 : 1), tvy = ((f.ty || f.y) - f.y) * .03; if (d < shy) { tvx += dx / d * .5; tvy += dy / d * .3; } f.vx += (tvx - f.vx) * .02 * dtr; f.vy += (tvy - f.vy) * .02 * dtr; }
    else if (f.kind === 'turtle') { f.tt -= dtr; if (f.rest) { f.vx *= .9; f.vy = 0; f.y = solidAt(st, f.x) - .4; if (f.tt <= 0 || d < shy * .6) { f.rest = 0; f.up = 1; f.tt = rnd(50, 90); } } else { const ty = f.up ? .3 : solidAt(st, f.x) - .5; f.vx += (f.dir * .25 - f.vx) * .02 * dtr; f.vy += (clamp((ty - f.y) * .05, -.15, .15) - f.vy) * .03 * dtr; if (f.up && f.y < .6) { f.up = 0; } if (!f.up && f.y > solidAt(st, f.x) - .7 && f.tt <= 0) { f.rest = 1; f.tt = rnd(60, 160); } if (d < shy) { f.vx += dx / d * .01 * dtr; } } }
    else if (f.kind === 'drift') { f.vx = st.cur * .8 + Math.sin(f.ph * .2) * .03; f.vy = Math.sin(f.ph * .3) * .02; if (d < 1.1) warnOnce('jelly', '해파리에 너무 가까워요. 쏘이지 않게 피해요', 10); }
    else { // reef
      f.tt -= dtr; const fl = solidAt(st, f.x);
      if (d < shy) { f.vx += dx / d * .03 * dtr; f.vy += (Math.min(dy / d, 0) * .3 + .6) * .02 * dtr; f.st = 'flee'; }
      else { if (f.tt <= 0) { f.tx = f.hx + rnd(-f.span, f.span); f.ty = solidAt(st, f.tx) - rnd(.5, 2.4); f.tt = rnd(8, 25); } if (f.tx !== undefined) { f.vx += ((f.tx - f.x) * .03 - f.vx) * .03 * dtr; f.vy += ((f.ty - f.y) * .03 - f.vy) * .03 * dtr; } }
      if (f.y > fl - .3) f.y = fl - .3;
      f.vx = clamp(f.vx, -.4, .4); f.vy = clamp(f.vy, -.25, .25);
    }
    f.x += f.vx * dtr; f.y += f.vy * dtr;
    if (f.kind !== 'pass') { const fl = solidAt(st, f.x); f.y = clamp(f.y, .3, fl - dsz(sp) * .25); }
    if (Math.abs(f.vx) > .03 && f.kind !== 'station') f.dir = f.vx > 0 ? 1 : -1;
  });
  v.schools.forEach(s => {
    s.ph += dtr * .02; const dx = s.cx - v.x, dy = s.cy - v.y, d = Math.hypot(dx, dy);
    if(s.nursery){s.cx=s.hx+Math.sin(s.ph)*1.1;} else if (s.id !== 'sardine') { s.cx = s.hx + Math.sin(s.ph * .7) * 6; s.cy += Math.sin(s.ph) * .002 * dtr; }
    else { s.cx += Math.sin(s.ph * .5) * .004 * dtr; }
    if (!v.ocean && d < 6 && s.id === 'sardine' && d < 3 && !v.seen.sardine) v.seen.sardine = 1;
    if (!v.ocean && d < s.r + 3 && !v.seen[s.id]) { v.seen[s.id] = 1; if (!S.spc[s.id]) msg(`처음 보는 생물: ${s.sp.n} 떼`, 2.2); }
    s.mem.forEach(m => { m.a += dtr * (s.id === 'sardine' ? .06 : .02) * (m.rr > .5 ? 1 : 1.3); const bx = s.cx + Math.cos(m.a) * s.r * m.rr * 1.6, by = s.cy + Math.sin(m.a) * s.r * m.rr * .7 + m.z * .5; const ex = bx - v.x, ey = by - v.y, ed = Math.hypot(ex, ey); const push = ed < 2.4 ? (2.4 - ed) * 1.1 : 0; m.ox += ((ed ? ex / ed * push : 0) - m.ox) * .05 * dtr; m.oy += ((ed ? ey / ed * push : 0) - m.oy) * .05 * dtr; m.x = bx + m.ox; m.y = by + m.oy; m.dir = -Math.sin(m.a) > 0 ? 1 : -1; });
  });
}

// ── 사진
function shoot() {
  const v = V; if (!v || v.done || v.flash > 0) return;
  if(v.ocean){if(!v.q)v.ocean.capture=true;return} v.flash = .35; beep(4);
  const [reach,fw]=optic(v),fx=v.x+v.dir*reach,fy=v.y+.1,fh=fw*2.3/3.4;
  const cands = [];
  v.fish.forEach(f => { if (f.kind === 'pass' && !f.on) return; const s = dsz(f.sp); if (Math.abs(f.x - fx) < fw / 2 + s * .2 && Math.abs(f.y - fy) < fh / 2 + s * .2) cands.push({ id: f.id, f, s }); });
  v.schools.forEach(s => { const inF = s.mem.filter(m => Math.abs(m.x - fx) < fw / 2 && Math.abs(m.y - fy) < fh / 2).length; if (inF >= 4) cands.push({ id: s.id, f: { x: fx, y: fy, vx: 0, vy: 0, hide: 0 }, s: fw * .5, school: inF }); });
  if (!cands.length) { v.snap = { stars: 0 }; msg('프레임 안에 생물이 없어요. 생물을 다이버 앞쪽 네모 안에 두고 찍어요'); return; }
  let best = null;
  cands.forEach(c => {
    const sp = SPC[c.id], d = Math.hypot(c.f.x - v.x, c.f.y - v.y);
    if (sp.camo && d > (v.it.lamp ? 4.5 : 2.6)) return;
    const fill = clamp(c.s / fw, 0, 2), fillS = c.school ? clamp(c.school / 14, .3, 1) : fill < .15 ? fill / .15 * .4 : fill > 1.3 ? .7 : 1;
    const cen = 1 - clamp(Math.hypot((c.f.x - fx) / (fw / 2), (c.f.y - fy) / (fh / 2)) * .5, 0, .6);
    const still = 1 - clamp(Math.hypot(c.f.vx, c.f.vy) * 1.2, 0, .4);
    const macro = sp.macro ? (d < (v.it.macro ? 2.6 : 1.6) ? 1 : .35) : 1, light = v.it.strobe ? 1.08 : 1 - clamp(v.y / 60, 0, .3), silt = 1 - v.silt * .5, hide = 1 - (c.f.hide || 0) * .6;
    const sc = fillS * cen * (v.it.gyro?(1+still)/2:still) * macro * light * silt * hide;
    const stars = clamp(Math.round(sc * 5.4) + (sp.macro && v.it.macro ? 1 : 0), 1, 5);
    if (!best || stars > best.stars || (stars === best.stars && sp.r > SPC[best.id].r)) best = { id: c.id, stars, action:moment9(c) };
  });
  if (!best) { v.snap = { stars: 0 }; msg('너무 멀어 위장한 생물이 잘 안 보여요'); return; }
  v.snap = { ...best, fx, fy, fw, fh };
  if (v.hooked && (best.id === 'shark' || best.id === 'whitetip')) v.hookPh = true;
}
// 그리고 난 뒤 화면에서 사진을 잘라 저장
function grabSnap(c) {
  const v = V, sn = v.snap; v.snap = null; if (!sn || !sn.stars) return;
  const sx = ((sn.fx - sn.fw / 2) * PXM - v.cam.x) * DK * DPR, sy = ((sn.fy - sn.fh / 2) * PXM - v.cam.y) * DK * DPR, sw = sn.fw * PXM * DK * DPR, sh = sn.fh * PXM * DK * DPR;
  const t = document.createElement('canvas'); t.width = 240; t.height = 162; const tc = t.getContext('2d');
  if (v.it.strobe) tc.filter = 'brightness(1.2) saturate(1.4) contrast(1.06)';
  try { tc.drawImage(cv, sx, sy, sw, sh, 0, 0, 240, 162); } catch (e) {}
  const url = t.toDataURL('image/jpeg', .72);
  const prev = v.photos.find(p => p.id === sn.id);
  if (!prev || prev.stars < sn.stars) { if (prev) v.photos.splice(v.photos.indexOf(prev), 1); v.photos.push({ id: sn.id, stars: sn.stars, img: url }); }
  if(sn.action && sn.stars>=3)v.special.add(sn.action); showPolaroid(url, SPC[sn.id].n+(sn.action?" · "+sn.action:""), sn.stars);
}

// ── 출수
function endDive(kind) {
  const v = V; if (!v || v.done) return; v.done = true;
  if (kind !== 'cesa' && v.ceil > 0) violate('deco', '감압을 다 하지 않고 출수했어요');
  if (kind !== 'cesa' && v.maxD > 10 && !v.stopOk) v.noStop = 1;
  const r = {
    mixed10:!!v.mixed10,first10:!!v.ocean,no: S.logs.length + 1, site: v.st.id, siteN: v.st.n, day: S.day, maxD: +v.maxD.toFixed(1), avgD: +(v.sumD / Math.max(1, v.t)).toFixed(1), min: Math.round(v.t / 60), bar0: 200, bar1: Math.max(0, Math.round(v.bar)), temp: v.st.temp, vis: v.st.vis,
    suit: v.suit.n, gas: v.fO2 > .21 ? 'EAN32' : '공기', seen: Object.keys(v.seen), photos: v.photos.map(p => ({ id: p.id, stars: p.stars })), viol: v.viol.map(x => x.t), touch: v.touch, stop: v.stopOk, noStop: !!v.noStop, budOk: v.bud.okN, budMiss: v.bud.missN, cesa: kind === 'cesa'
  };
  r.violN = v.viol.length;
  // 점수
  let sc = 100; sc -= v.viol.length * 30; sc -= Math.min(30, v.touch * 6); sc -= r.noStop ? 15 : 0; sc -= r.bar1 < 50 ? 15 : 0; sc -= v.bud.missN * 5; sc -= v.fastN * 4;
  sc += Math.min(15, v.photos.reduce((a, p) => a + p.stars, 0)); sc = clamp(Math.round(sc), 0, 115);
  r.score = sc; r.grade = sc >= 100 ? 'S' : sc >= 85 ? 'A' : sc >= 65 ? 'B' : sc >= 40 ? 'C' : 'D';
  r.viol = v.viol.map(x => x.t); r.viol0 = v.viol.length === 0;
  r.csd = clubDelta(r, v.st); S.cs = (S.cs || CS0) + r.csd; r.cs = S.cs; r.cupR = typeof cupApply === 'function' ? cupApply(r) : null;
  // 미션·보상
  r.qz = v.qRes.map(x => ({ t: KNOW_T[KNOW.find(q => q.id === x.id).t], ok: x.ok }));
  r.mis = v.mis.map(m => ({ t: m.t, dp: m.dp, ok: !!misDone(m, v, r) }));
  S.finds = S.finds || {}; const fl = S.finds[v.st.id] || (S.finds[v.st.id] = []); r.found = v.found.map(i => FINDS[v.st.id][i][1]); v.found.forEach(i => { if (!fl.includes(i)) fl.push(i); });
  // 과정
  let certGot = null;
  if (v.course && v.course.ok && v.course.ok({ maxD: v.maxD, viol: v.viol.length, touch: v.touch })) { S.cert[v.course.id] = 1; certGot = v.course.id; }
  // 도감
  const newSp = [];
  r.seen.forEach(id => { if (!S.spc[id]) { S.spc[id] = { first: r.no, st: 0 }; newSp.push(id); } S.spc[id].cnt = (S.spc[id].cnt || 0) + 1; });
  const newPh = [];
  v.photos.forEach(p => { const e = S.spc[p.id] || (S.spc[p.id] = { first: r.no, st: 0 }); if (p.stars > e.st) { e.st = p.stars; savePhoto(p.id, p.img); newPh.push(p); } });
  // 공기 소비 실력 (경험이 쌓이면 SAC가 줄어요)
  S.sac = Math.max(11, +(S.sac - (v.viol.length ? 0 : .35)).toFixed(2));
  const misDp = r.mis.filter(m => m.ok).reduce((a, m) => a + m.dp, 0); S.misDone = (S.misDone || 0) + r.mis.filter(m => m.ok).length;
  r.dp = Math.round(Math.max(10, r.score * .8) + v.photos.reduce((a, p) => a + p.stars * 4, 0) + misDp + v.found.length * 50 + newSp.length * 10 + v.qRes.filter(x => x.ok).length * 15);
  tripScore(v,r); const lv0 = lvOf(S.xp || 0); S.dp = (S.dp || 0) + r.dp; S.xp = (S.xp || 0) + r.dp; r.lvUp = lvOf(S.xp) > lv0 ? lvOf(S.xp) : 0;
  S.tis = v.tis.slice(); S.logs.push(r); S.totalMin += r.min; S.maxD = Math.max(S.maxD || 0, r.maxD);
  if (S.course && S.course === (v.course && v.course.id)) S.course = null;
  r.lics = AUTO_LIC.filter(l => !S.cert[l.id] && l.ok(S)).map(l => { S.cert[l.id] = 1; return l.id; });
  r.rec = records(S);
  S.badges = S.badges || {}; r.badges = BADGES.filter(b => !S.badges[b.id] && b.ok(S, r)).map(b => { S.badges[b.id] = 1; return b.id; });
  persist();
  setTimeout(() => { MODE = 'home'; showDiveUI(false); V = null; showResult(r, newSp, newPh, certGot); }, 600);
}

// ── 상황 문제: 다이빙 중 맞는 순간에 오픈워터 지식 문제를 냄
const DANGER = ['scorpion', 'lion', 'moray', 'shark', 'whitetip', 'jelly', 'barracuda'];
function knowTick(v, dt) {
  if (v.returning || v.q || v.done || v.qN >= 3) return; v.qCd -= dt; if (v.qCd > 0) return;
  const b = v.bud, st = v.st, W = k => !v.qw[k];
  let k = null;
  if (v.t < 6 * TS && v.y < 1.2) k = st.cur > .1 && W('cur') ? 'cur' : (Math.random() < .5 ? 'pre' : 'surf');
  else if (b.sig && b.sig.k === 'ok' && b.sigT > 20 && W('sig')) k = 'sig';
  else if (v.warn.fast && W('fast')) k = 'fast';
  else if (v.bar < 50 && W('low')) k = 'low';
  else if (v.bar < 100 && W('air')) k = 'air';
  else if (v.ndl < 5 && v.y > 5 && v.ceil <= 0 && W('ndl')) k = 'ndl';
  else if (b.lostT > 25 && W('bud')) k = 'bud';
  else if (v.y > 18.5 && W('deep')) k = 'deep';
  else if (v.y >= 10 && W('d10')) k = 'd10';
  else if (v.y > 3 && v.y < 9 && v.vy > .05 && v.t < 240 * TS && W('desc')) k = 'desc';
  else if (v.stopT > 30 && W('stop')) k = 'stop';
  else if (v.touch > 0 && W('touch')) k = 'touch';
  else if (v.photos.length && W('cam')) k = 'cam';
  else if (W('ani') && v.fish.some(f => DANGER.includes(f.id) && !f.gone && Math.hypot(f.x - v.x, f.y - v.y) < 5)) k = 'ani';
  else if (v.y > 5 && floorAt(st, v.x) - v.y > 9 && W('mid')) k = 'mid';
  else if (st.temp < 20 && v.y > 5 && v.t > 600 * TS && W('cold')) k = 'cold';
  if (!k) return;
  v.qw[k] = 1; if (k === 'pre' || k === 'surf' || k === 'cur') v.qw.pre = v.qw.surf = v.qw.cur = 1;
  const q = pickKnow(k); if (!q) return;
  v.qN++; v.q = q; v.keys = {}; v.tgt = null; askKnow(q, ok => { v.qRes.push({ id: q.id, ok }); v.q = null; v.qCd = 25; });
}
function pickKnow(w) { const L = KNOW.filter(q => q.w === w); if (!L.length) return null; const n = L.filter(q => !(S.qz || {})[q.id]); return pick(n.length ? n : L); }

