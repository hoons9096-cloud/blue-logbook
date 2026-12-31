'use strict';
// ───────── 블루 로그북: 그리기 ─────────
let cv, ctx, VW = 0, VH = 0, DPR = 1, DK = 1, MODE = 'home';
const floorPats = {}, tintedCache = {};
const strips = {};
function floorStrip(bg) {
  if (strips[bg] !== undefined) return strips[bg];
  const im = IMG['bg_' + bg]; if (!ok(im)) return null;
  const iw = im.naturalWidth, ih = im.naturalHeight, sh = Math.round(ih * .2);
  const t = document.createElement('canvas'); t.width = 1024; t.height = 256; const tc = t.getContext('2d');
  tc.drawImage(im, 0, ih - sh, iw * .6, sh, 0, 0, 512, 256); tc.save(); tc.translate(1024, 0); tc.scale(-1, 1); tc.drawImage(im, 0, ih - sh, iw * .6, sh, 0, 0, 512, 256); tc.restore();
  // 위쪽 가장자리를 부드럽게
  tc.globalCompositeOperation = 'destination-in'; const g = tc.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.1, 'rgba(0,0,0,1)'); g.addColorStop(.75, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); tc.fillStyle = g; tc.fillRect(0, 0, 1024, 256);
  return (strips[bg] = t);
}
function floorPat(c, bg) {
  if (floorPats[bg] !== undefined) return floorPats[bg];
  const im = IMG['bg_' + bg]; if (!ok(im)) return null;
  const iw = im.naturalWidth, ih = im.naturalHeight, sh = Math.round(ih * .16);
  const t = document.createElement('canvas'); t.width = 512; t.height = 256; const tc = t.getContext('2d');
  tc.drawImage(im, 0, ih - sh, iw / 2, sh, 0, 0, 256, 256); tc.save(); tc.translate(512, 0); tc.scale(-1, 1); tc.drawImage(im, 0, ih - sh, iw / 2, sh, 0, 0, 256, 256); tc.restore();
  return (floorPats[bg] = c.createPattern(t, 'repeat'));
}
let rockP = null; function rockPat(c) { if (!rockP && ok(IMG.bg_rock)) rockP = c.createPattern(IMG.bg_rock, 'repeat'); return rockP; }
function buddyImg() {
  if (tintedCache.bud) return tintedCache.bud; const im = IMG.bg_diver; if (!ok(im)) return null;
  const t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const tc = t.getContext('2d');
  tc.filter = 'hue-rotate(150deg) saturate(1.2)'; tc.drawImage(im, 0, 0); return (tintedCache.bud = t);
}
function waterRGB(st, depth) { const [r, g, b] = st.tint; const k = clamp(depth / 40, 0, 1); return [Math.round(lerp(r + 30, 2, k)), Math.round(lerp(g + 60, 18, k)), Math.round(lerp(b + 60, 40, k))]; }

function drawSp(c, id, x, y, len, dir, t, alpha = 1, rot = 0) {
  const im = IMG[id]; if (!ok(im)) { c.fillStyle = '#9ab'; c.beginPath(); c.ellipse(x, y, len / 2, len / 6, 0, 0, TAU); c.fill(); return; }
  const sp = SPC[id], wide = id === 'manta' || id === 'eagleray';
  const w = wide ? len * 1.05 : len, h = w * im.naturalHeight / im.naturalWidth;
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1); if (rot) c.rotate(rot);
  if (wide) { const fl = Math.sin(t * 1.4); c.scale(1, 1 + fl * .08); c.rotate(fl * .03); }
  else if (sp.kind === 'bottom') { c.rotate(Math.sin(t * .5) * .02); }
  else if (id === 'jelly') { const p = Math.sin(t * 2); c.scale(1 - p * .05, 1 + p * .07); }
  else { const p = Math.sin(t * (sp.m > 1 ? 2.2 : 5)); c.transform(1, p * (sp.m > 1 ? .02 : .035), 0, 1, 0, 0); }
  c.globalAlpha = alpha; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
}

function diveDraw(c) {
  const v = V, st = v.st; DK = Math.min(VW / 360, VH / 600);
  const camD = (v.cam.y + VH / DK * .45) / PXM;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  // 배경 사진
  const im = IMG['bg_' + st.bg];
  if (ok(im)) {
    const iw = im.naturalWidth, ih = im.naturalHeight, sc = VH * 1.15 / ih, w = iw * sc, h = ih * sc;
    const off = -(v.cam.x * DK * .25) % (w * 2), oy = -clamp(v.cam.y / (34 * PXM), -.2, 1) * (h - VH) * .9;
    for (let k = -1; k < Math.ceil(VW / w) + 2; k++) { const x = off + k * w; if (x > VW || x + w < 0) continue; if (((k % 2) + 2) % 2) { c.save(); c.translate(x + w, oy); c.scale(-1, 1); c.drawImage(im, 0, 0, w, h); c.restore(); } else c.drawImage(im, x, oy, w, h); }
  } else { c.fillStyle = '#0b4a6a'; c.fillRect(0, 0, VW, VH); }
  const [wr, wg, wb] = waterRGB(st, camD);
  c.fillStyle = `rgba(${wr},${wg},${wb},${clamp(.15 + camD / 50, .15, .7)})`; c.fillRect(0, 0, VW, VH);
  // 수면 빛줄기
  c.save(); c.globalCompositeOperation = 'lighter';
  const ra = clamp(.16 - camD / 220, 0, .16);
  if (ra > 0) for (let i = 0; i < 8; i++) { const bx = ((i * 197 - v.cam.x * .3 * DK) % (VW + 400) + VW + 400) % (VW + 400) - 200, wv = 30 + hash(i) * 60, sw = Math.sin(v.t * .02 + i) * 40; const top = -v.cam.y * DK; const g = c.createLinearGradient(0, top, 0, VH); g.addColorStop(0, `rgba(230,250,255,${ra * (.6 + hash(i * 3) * .6)})`); g.addColorStop(1, 'rgba(230,250,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(bx, top); c.lineTo(bx + wv, top); c.lineTo(bx + wv * 2 + sw + VH * .3, VH); c.lineTo(bx + sw + VH * .3, VH); c.fill(); }
  c.restore();
  // 월드
  c.setTransform(DK * DPR, 0, 0, DK * DPR, -v.cam.x * DK * DPR, -v.cam.y * DK * DPR);
  const x0 = v.cam.x - 40, x1 = v.cam.x + VW / DK + 40;
  // 수면
  if (v.cam.y < 40) {
    const g = c.createLinearGradient(0, v.cam.y - 10, 0, 0); g.addColorStop(0, 'rgba(200,240,255,.95)'); g.addColorStop(1, 'rgba(150,215,240,.75)');
    c.fillStyle = g; c.fillRect(x0, v.cam.y - 20, x1 - x0, -v.cam.y + 20);
    c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = Math.floor(x0 / 24) * 24; x < x1; x += 24) { c.beginPath(); c.ellipse(x + Math.sin(v.t * .08 + x) * 6, 1, 13, 2.2, 0, 0, TAU); c.fill(); }
    // 보트 (아래에서 본 실루엣)
    const bx = v.boatX * PXM; c.fillStyle = 'rgba(20,35,50,.85)'; c.beginPath(); c.moveTo(bx - 150, -4); c.lineTo(bx + 150, -4); c.quadraticCurveTo(bx + 140, 26, bx + 90, 30); c.lineTo(bx - 110, 30); c.quadraticCurveTo(bx - 150, 24, bx - 150, -4); c.fill();
    c.strokeStyle = 'rgba(200,210,220,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 120, 28); c.lineTo(bx - 120, 70); c.moveTo(bx - 104, 28); c.lineTo(bx - 104, 70); for (let k = 36; k < 70; k += 9) { c.moveTo(bx - 120, k); c.lineTo(bx - 104, k); } c.stroke();
  }
  // 하강줄
  { const bx = v.boatX * PXM + 40, fy = floorAt(st, v.boatX + 1) * PXM; c.strokeStyle = 'rgba(230,200,120,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx, 20); c.quadraticCurveTo(bx + 20, fy * .5, bx + 10, fy); c.stroke(); }
  // 다시마 (뒤)
  if (st.coral === 'kelp') drawKelp(c, x0, x1, v, .55);
  // 바닥
  const strip = floorStrip(st.bg), rp = rockPat(c), X0 = Math.floor(x0 / 8) * 8;
  const path = () => { c.beginPath(); c.moveTo(X0, 80 * PXM); for (let x = X0; x <= x1 + 8; x += 8) c.lineTo(x, floorAt(st, x / PXM) * PXM); c.lineTo(x1 + 8, 80 * PXM); c.closePath(); };
  path(); c.fillStyle = '#2a2a26'; c.fill();
  c.save(); path(); c.clip();
  if (rp) { rp.setTransform(new DOMMatrix([.55, 0, 0, .55, 0, 0])); c.fillStyle = rp; c.fillRect(X0, 0, x1 - X0 + 8, 80 * PXM); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${st.tint[0] + 90},${st.tint[1] + 70},${st.tint[2] + 40})`; c.fillRect(X0, 0, x1 - X0 + 8, 80 * PXM); c.globalCompositeOperation = 'source-over'; }
  if (strip) for (let x = X0; x <= x1; x += 8) { const fy = floorAt(st, (x + 4) / PXM) * PXM, sx = ((x % 1024) + 1024) % 1024; c.drawImage(strip, sx, 0, 8, 256, x, fy - 26, 8.6, 190); }
  for (let x = X0; x < x1; x += 8) { const fy = floorAt(st, x / PXM) * PXM; const g = c.createLinearGradient(0, fy, 0, fy + 420); g.addColorStop(0, 'rgba(255,250,230,.08)'); g.addColorStop(.12, 'rgba(0,0,0,0)'); g.addColorStop(.45, 'rgba(0,8,20,.45)'); g.addColorStop(1, 'rgba(0,8,20,.8)'); c.fillStyle = g; c.fillRect(x, fy - 4, 8, 430); }
  c.restore();
  if (st.coral === 'soft') drawSoftCoral(c, x0, x1, v);
  if (st.wreck) { drawWreck(c, st.wreck, v); drawSoftCoral(c, Math.max(x0, st.wreck.x0 * PXM + 170), Math.min(x1, st.wreck.x1 * PXM - 50), v, st.wreck.top * PXM + 2); }
  // 숨은 물건 반짝임
  v.finds.forEach(f => { if (f.got) return; const px = f.x * PXM, py = f.y * PXM; if (px < x0 || px > x1) return; const d = Math.hypot(f.x - v.x, f.y - v.y), near = clamp(1 - d / (v.it.lamp ? 14 : 8), 0, 1); if (near <= 0) return; const tw = (.5 + .5 * Math.sin(v.t * .9 + f.x)) * near; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(px, py, 0, px, py, 26); g.addColorStop(0, `rgba(255,240,190,${.55 * tw})`); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, py, 26, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,250,220,${tw})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px - 10 * tw, py); c.lineTo(px + 10 * tw, py); c.moveTo(px, py - 10 * tw); c.lineTo(px, py + 10 * tw); c.stroke(); c.restore(); c.fillStyle = 'rgba(40,35,30,.85)'; c.beginPath(); c.ellipse(px, py + 4, 9, 4, 0, 0, TAU); c.fill(); });
  // 생물 (멀수록 먼저)
  v.schools.forEach(s => { s.mem.forEach(m => { if (m.x * PXM < x0 || m.x * PXM > x1) return; const sz = dsz(s.sp) * PXM * (1 + m.z * .12); drawSp(c, s.id, m.x * PXM, m.y * PXM, sz, m.dir, v.t * .1 + m.ph, .55 + (m.z + 1) * .22); }); });
  const in3D=Encounters.side(c,v);
  v.fish.slice().sort((a, b) => SPC[b.id].m - SPC[a.id].m).forEach(f => {
    if (in3D?.has(f)||(f.kind === 'pass' && !f.on)) return;
    const s = dsz(f.sp) * PXM, px = f.x * PXM, py = f.y * PXM; if (px + s < x0 || px - s > x1) return;
    let al = 1; const d = Math.hypot(f.x - v.x, f.y - v.y);
    if (f.sp.camo) al = clamp(.18 + (1 - (d * (v.it.lamp ? .55 : 1) - 1) / 3) * f.sp.camo + (1 - f.sp.camo), .18, 1);
    if (f.hide) al *= 1 - f.hide * .5;
    if (f.id === 'jelly') al *= .8;
    const rot = f.kind === 'turtle' && !f.rest ? clamp(f.vy * 3, -.4, .4) * f.dir : f.kind === 'station' ? Math.sin(f.a * 2) * .1 : 0;
    drawSp(c, f.id, px, py, s, f.dir, v.t * .12 + f.ph, al, rot);
  });
  // 버디
  const b = v.bud, bi = buddyImg();
  seascape(c,v); drawFriend(c,v);
  drawDiverImg(c, bi, b.x * PXM, b.y * PXM, b.an);
  if (b.sig) drawSignal(c, b, v);
  // 나
  drawDiverImg(c, IMG.bg_diver, v.x * PXM, v.y * PXM, v.an);
  if (v.hooked) { c.strokeStyle = 'rgba(240,240,220,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(v.x * PXM - v.dir * 10, v.y * PXM + 6); c.lineTo(v.x * PXM - v.dir * 10 + 30, solidAt(st, v.x) * PXM); c.stroke(); }
  // 뷰파인더
  { const [reach,width]=optic(v),fx=(v.x+v.dir*reach)*PXM,fy=(v.y+.1)*PXM,fw=width*PXM,fh=fw*2.3/3.4, L = 12; const framed=f=>Math.abs(f.x*PXM-fx)<fw/2&&Math.abs(f.y*PXM-fy)<fh/2;
  const focus=v.fish.some(f=>framed(f)&&(!f.sp.camo||Math.hypot(f.x-v.x,f.y-v.y)<(v.it.lamp?4.5:2.6)))||v.schools.some(s=>s.mem.filter(framed).length>=4);
  c.strokeStyle=focus?'#73ffca':'rgba(255,255,255,.62)'; c.lineWidth = 1.5; c.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { const cx = fx + sx * fw / 2, cy = fy + sy * fh / 2; c.moveTo(cx - sx * L, cy); c.lineTo(cx, cy); c.lineTo(cx, cy - sy * L); }); c.stroke(); }
  // 입자
  v.parts.forEach(p => { const px = p.x * PXM, py = p.y * PXM; if (px < x0 || px > x1) return; if (p.k === 'bub') { c.strokeStyle = 'rgba(235,250,255,.65)'; c.lineWidth = .9; c.beginPath(); c.arc(px, py, p.s, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(px - p.s * .4, py - p.s * .5, 1, 1); } else { c.fillStyle = `rgba(170,150,120,${clamp(p.life / (TS * 10), 0, .22)})`; c.beginPath(); c.arc(px, py, 2 + (1 - p.life / (TS * 16)) * 7, 0, TAU); c.fill(); } });
  // 바다 눈
  c.fillStyle = 'rgba(230,240,240,.4)'; for (let i = 0; i < 70; i++) { const px = v.cam.x + ((hash(i) * 1200 - v.cam.x * .2 + v.t * .4) % 1200 + 1200) % 1200 * (VW / DK / 1200), py = v.cam.y + ((hash(i + 70) * 900 + v.t * (.6 + hash(i) * .6)) % 900) * (VH / DK / 900); c.fillRect(px, py, 1.5, 1.5); }
  if (st.coral === 'kelp') drawKelp(c, x0, x1, v, 1);
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (v.snap) grabSnap(c);
  // 시야 (멀수록 물빛에 묻힘)
  const vis = st.vis * (1 - v.silt * .6) * PXM * DK, sx = (v.x * PXM - v.cam.x) * DK, sy = (v.y * PXM - v.cam.y) * DK;
  const [fr, fg, fb] = waterRGB(st, v.y);
  const g = c.createRadialGradient(sx, sy, vis * .25, sx, sy, vis); g.addColorStop(0, `rgba(${fr},${fg},${fb},0)`); g.addColorStop(1, `rgba(${fr},${fg},${fb},.88)`);
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  // 깊을수록 붉은빛이 먼저 사라짐
  c.globalCompositeOperation = 'multiply'; const k = clamp(v.y / 30, 0, 1); c.fillStyle = `rgb(${Math.round(255 - k * 150)},${Math.round(255 - k * 45)},${Math.round(255 - k * 10)})`; c.fillRect(0, 0, VW, VH); c.globalCompositeOperation = 'source-over';
  if (v.flash > 0) { c.fillStyle = `rgba(255,255,255,${v.flash * 1.6})`; c.fillRect(0, 0, VW, VH); }
  const vg = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.hypot(VW, VH) * .6); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,25,.45)'); c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
  // 가이드 화살표
  if (v.it.guide) { let best = null, bd = 35; const cand = v.fish.filter(f => !(f.kind === 'pass' && !f.on)).map(f => ({ id: f.id, x: f.x, y: f.y })).concat(v.schools.map(s => ({ id: s.id, x: s.cx, y: s.cy }))); cand.forEach(f => { if (S.spc[f.id] || v.seen[f.id]) return; const d = Math.hypot(f.x - v.x, f.y - v.y); if (d < bd && d > 4) { bd = d; best = f; } }); if (best) { const a = Math.atan2(best.y - v.y, best.x - v.x), R = Math.min(VW, VH) * .36, px = VW / 2 + Math.cos(a) * R, py = VH * .5 + Math.sin(a) * R; c.save(); c.translate(px, py); c.rotate(a); c.globalAlpha = .7 + Math.sin(v.t) * .2; c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.fill(); c.restore(); c.globalAlpha = 1; c.fillStyle = '#ffe08a'; c.font = '700 11px "Pretendard Variable",sans-serif'; c.textAlign = 'center'; c.fillText(`새 생물 ${Math.round(bd)}m`, px, py + 22); } }
  if (v.bar < 50) { c.strokeStyle = `rgba(255,80,100,${.3 + Math.sin(v.t) * .2})`; c.lineWidth = 6; c.strokeRect(3, 3, VW - 6, VH - 6); }
}
// 다이버: 다리를 잘게 나눠 번갈아 차는 플러터 킥, 몸 기울기, 몸 돌리기
function drawDiverImg(c, im, x, y, an) {
  if (!im) return; const iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight;
  const w = 1.9 * PXM * 1.15, k = w / iw, h = ih * k;
  c.save(); c.translate(x, y + (an.lift || 0)); c.rotate(an.pitch); c.scale(an.face, 1);
  const hip = iw * .42, ox = -w * .55, oy = -h / 2, A = an.amp * ih * .1;
  // 몸통
  c.drawImage(im, hip, 0, iw - hip, ih, ox + hip * k, oy, (iw - hip) * k, h);
  // 다리 두 쪽 (위·아래), 발끝으로 갈수록 크게 흔들림
  const step = 6;
  for (let sx = 0; sx < hip; sx += step) {
    const f = Math.pow(1 - sx / hip, 1.6), split = ih * (.6 - sx / iw * .05);
    const d1 = Math.sin(an.kp - f * 1.2) * A * f, d2 = Math.sin(an.kp + Math.PI - f * 1.2) * A * f;
    c.drawImage(im, sx, split, step, ih - split, ox + sx * k, oy + split * k + d2, step * k + .6, (ih - split) * k);
    c.drawImage(im, sx, 0, step, split, ox + sx * k, oy + d1, step * k + .6, split * k);
  }
  c.restore();
}
// 방향 돌리기: 손을 반대쪽으로 잠깐 유지해야 시작하고(떨림 방지), 머리를 들어 위로 둥글게 도는 U턴으로 보여줌
function animDiver(an, vx, vy, inp, dt) {
  const wantNow = inp.x > .35 ? 1 : inp.x < -.35 ? -1 : 0;
  if (!an.turn && wantNow && wantNow !== an.want) { an.hold = (an.hold || 0) + dt; if (an.hold > .12) { an.turn = 1; an.tp = 0; an.from = an.want; an.want = wantNow; an.hold = 0; } } else if (!an.turn) an.hold = 0;
  let sx = an.want, extra = 0, lift = 0;
  if (an.turn) {
    an.tp += dt / .5; const p = Math.min(1, an.tp), e = p * p * (3 - 2 * p), s = Math.sin(e * Math.PI);
    const sign = e < .5 ? an.from : an.want; sx = sign * (.38 + .62 * Math.abs(Math.cos(e * Math.PI)));
    extra = -s * .85 * sign; lift = -s * 6;
    if (p >= 1) an.turn = 0;
  }
  an.face = sx; an.lift = lift;
  const sp = Math.hypot(vx, vy), work = clamp(Math.hypot(inp.x, inp.y) + (an.dpv ? .3 : 0) + (an.turn ? .5 : 0), 0, 1);
  an.amp += ((work > .1 ? .55 + work * .45 : .12) - an.amp) * Math.min(1, dt * 4);
  an.kp += dt * (work > .1 ? 5.5 + work * 3 : 1.6);
  const tp = clamp(-vy * 2.2 - (inp.y || 0) * .35, -.55, .55) * -an.want;
  an.base = (an.base || 0) + (tp * (sp > .02 || inp.y ? 1 : .3) - (an.base || 0)) * Math.min(1, dt * 3);
  an.pitch = an.base + extra;
}
function drawSignal(c, b, v) {
  const x = b.x * PXM, y = b.y * PXM - 46; const t = { ok: 'OK?', okr: 'OK!', look: '저기 봐!', '70': '공기 70', up: '올라가자 ▲' }[b.sig.k] || '';
  c.font = '700 13px "Pretendard Variable",sans-serif'; const w = c.measureText(t).width + 16;
  c.fillStyle = b.sig.k === 'up' || b.sig.k === '70' ? 'rgba(255,200,90,.92)' : 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(x - w / 2, y - 12, w, 22, 11); c.fill();
  c.fillStyle = '#0a2a44'; c.textAlign = 'center'; c.fillText(t, x, y + 4);
  if (b.sig.k === 'look' && b.sig.f) { const f = b.sig.f, a = Math.atan2(f.y * PXM - b.y * PXM, f.x * PXM - x); c.save(); c.translate(x + Math.cos(a) * 30, b.y * PXM + Math.sin(a) * 30); c.rotate(a); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(12, 0); c.lineTo(-4, -7); c.lineTo(-4, 7); c.fill(); c.restore(); }
}
function drawKelp(c, x0, x1, v, layer) {
  const st = v.st; c.save(); c.lineCap = 'round';
  for (let x = Math.floor(x0 / 55) * 55; x < x1; x += 55) {
    const h = hash(x * .13 + layer * 7); if (h > (layer < 1 ? .7 : .25)) continue;
    const px = x + h * 40, fy = floorAt(st, px / PXM) * PXM, L = (layer < 1 ? 5 : 3.5 + h * 3) * PXM, sw = Math.sin(v.t * .05 + x) * 26;
    c.strokeStyle = layer < 1 ? 'rgba(40,60,30,.45)' : 'rgba(70,85,35,.85)'; c.lineWidth = layer < 1 ? 5 : 7;
    c.beginPath(); c.moveTo(px, fy); c.bezierCurveTo(px + sw * .3, fy - L * .4, px + sw, fy - L * .7, px + sw * 1.2, fy - L); c.stroke();
    c.fillStyle = layer < 1 ? 'rgba(45,65,30,.4)' : 'rgba(90,100,40,.75)';
    for (let k = .3; k < 1; k += .17) { const t = k, bx = px + sw * t * 1.1, by = fy - L * t; c.beginPath(); c.ellipse(bx + 9, by, 13, 4, .5 + Math.sin(v.t * .05 + k * 5) * .2, 0, TAU); c.fill(); }
  }
  c.restore();
}
function drawSoftCoral(c, x0, x1, v, fixY) {
  const st = v.st, cols = ['#e86a9a', '#c66ad8', '#f08a4b', '#f4b6c8', '#d9503f'];
  for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) {
    const h = hash(x * .37 + 3); if (h > .55) continue;
    const px = x + h * 30, fy = fixY || floorAt(st, px / PXM) * PXM + 3, col = cols[Math.floor(hash(x) * 5)], s = 10 + hash(x * 2.1) * 16;
    if (hash(x * 5.3) < .3) { // 부채산호
      c.strokeStyle = col; c.globalAlpha = .55; c.lineWidth = 1.1; const fan = (bx, by, a, L, d) => { if (d > 4) return; const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke(); fan(ex, ey, a - .35, L * .75, d + 1); fan(ex, ey, a + .35, L * .75, d + 1); }; fan(px, fy, -Math.PI / 2 + Math.sin(v.t * .03 + x) * .05, s * .8, 0); c.globalAlpha = 1;
    } else { // 연산호 덩어리
      c.globalAlpha = .7; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .28, rr = s * (.5 + hash(x + k) * .5); const g = c.createRadialGradient(px + Math.cos(a) * rr * .6, fy + Math.sin(a) * rr * .6, 0, px + Math.cos(a) * rr * .6, fy + Math.sin(a) * rr * .6, rr * .45); g.addColorStop(0, '#fff2f6'); g.addColorStop(.35, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(px + Math.cos(a) * rr * .6, fy + Math.sin(a) * rr * .6, rr * .45, 0, TAU); c.fill(); } c.globalAlpha = 1;
    }
  }
}
function drawWreck(c, w, v) {
  const X0 = w.x0 * PXM, X1 = w.x1 * PXM, T = w.top * PXM, B = w.bot * PXM + 30, rp = rockPat(c);
  c.save(); c.beginPath(); c.moveTo(X0, B); c.lineTo(X0 + 20, T + 30); c.quadraticCurveTo(X0 + 30, T, X0 + 160, T); c.lineTo(X1 - 40, T); c.lineTo(X1, T + 40); c.lineTo(X1 - 10, B); c.closePath();
  c.fillStyle = '#4a4038'; c.fill(); c.clip();
  if (rp) { c.globalAlpha = .7; rp.setTransform(new DOMMatrix([.6, 0, 0, .6, 0, 0])); c.fillStyle = rp; c.fillRect(X0, T, X1 - X0, B - T); c.globalAlpha = 1; }
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#9a6a48'; c.fillRect(X0, T, X1 - X0, B - T); c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(0, T, 0, B); g.addColorStop(0, 'rgba(255,240,210,.12)'); g.addColorStop(1, 'rgba(0,5,15,.65)'); c.fillStyle = g; c.fillRect(X0, T, X1 - X0, B - T);
  c.fillStyle = 'rgba(5,10,15,.85)'; for (let x = X0 + 90; x < X1 - 60; x += 70) { c.beginPath(); c.arc(x, T + 70, 9, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(5,10,15,.9)'; c.fillRect(X0 + 380, T + 120, 90, 60);
  c.restore();
  // 난간과 돛대
  c.strokeStyle = 'rgba(70,55,45,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(X0 + 160, T); c.lineTo(X1 - 40, T); for (let x = X0 + 170; x < X1 - 40; x += 26) { c.moveTo(x, T); c.lineTo(x, T - 18); } c.moveTo(X0 + 160, T - 18); c.lineTo(X1 - 40, T - 18); c.stroke();
  c.lineWidth = 7; c.beginPath(); c.moveTo(X0 + 300, T); c.lineTo(X0 + 330, T - 160); c.moveTo(X0 + 320, T - 110); c.lineTo(X0 + 380, T - 100); c.stroke();
}

