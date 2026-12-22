// AI 的分析窗口：读卷宗、比签名、看影子、追资金。都在一块画布上画，只由时间决定
const LAB = (() => {
  const W = 1174, H = 636, 纸 = '#e9e2d0', 橙 = '#e08a5f', 红 = '#ff5a48', 灰 = '#8d8577', 白 = '#f3eee2', 绿 = '#7fc08a';
  let 清 = 0; const 字体 = z => 清 ? `${z >= 32 ? '700 ' : ''}${z >= 32 ? z * .9 : z * .94}px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif` : `${z}px Song${z > 12 ? 16 : 12}`;
  const io = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, cl = x => Math.max(0, Math.min(1, x)), out = x => 1 - (1 - cl(x)) ** 3;
  const h = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const T = (g, s, x, y, c = 白, z = 16, al = 'left') => { g.font = 字体(z); g.fillStyle = c; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, Math.round(x), Math.round(y)); };
  const 底 = g => { g.globalAlpha = 1; g.fillStyle = '#1b1915'; g.fillRect(0, 0, W, H); g.strokeStyle = '#26231d'; g.lineWidth = 1; g.beginPath(); for (let x = .5; x < W; x += 32) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = .5; y < H; y += 32) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); };
  const 签 = (g, s, x, y, z, 抖) => { // 抖：每次签名自然的差别；null 表示一模一样
    g.save(); g.translate(x, y); if (抖 !== null) { g.rotate((h(抖, 1) - .5) * .16); g.scale(.92 + h(抖, 2) * .18, .9 + h(抖, 3) * .22); }
    g.font = `${z}px Hand`; g.textAlign = 'left'; g.textBaseline = 'middle'; let cx = -g.measureText(s).width / 2;
    [...s].forEach((c, i) => { g.save(); const w = g.measureText(c).width; g.translate(cx + w / 2, 0); if (抖 !== null) { g.translate((h(抖, 10 + i) - .5) * z * .22, (h(抖, 20 + i) - .5) * z * .24); g.rotate((h(抖, 30 + i) - .5) * .3); g.transform(1, 0, (h(抖, 40 + i) - .5) * .4, .88 + h(抖, 50 + i) * .26, 0, 0); } g.fillText(c, -w / 2, 0); g.restore(); cx += w * .92; }); g.restore();
  };
  // 一页账：横格、数字、签名
  const 页 = (g, n, x, y, w, 高, 名) => {
    g.fillStyle = h(n, 9) < .3 ? '#ded5bd' : 纸; g.fillRect(x, y, w, 高); const 类 = n % 3;
    T(g, ['记账凭证', '现金收据', '询问笔录'][类], x + w / 2, y + 30, '#5a2a20', 16, 'center'); T(g, `第 ${n} 页`, x + w - 12, y + 高 - 12, '#6d6558', 12, 'right');
    g.strokeStyle = '#a99c80'; g.lineWidth = 1; g.beginPath(); for (let r = 0; r < 12; r++) { const Y = Math.round(y + 48 + r * 25) + .5; g.moveTo(x + 12, Y); g.lineTo(x + w - 12, Y); } if (类 < 2) for (const c of [.36, .7]) { const X = Math.round(x + w * c) + .5; g.moveTo(X, y + 48); g.lineTo(X, y + 323); } g.stroke();
    for (let r = 0; r < 11; r++) { const Y = y + 66 + r * 25; if (类 === 2) { T(g, [...Array(15)].map((_, i) => '问答款项经手会计当日不清楚记得签字领取时间说'[Math.floor(h(n * 31 + r, i) * 22)]).join(''), x + 18, Y, '#4b463c', 12); continue; } g.fillStyle = '#2f3b63'; g.font = '19px Hand'; g.textAlign = 'left'; T(g, ['收款', '付款', '转存', '提现', '利息', '调拨'][Math.floor(h(n, r) * 6)], x + 20, Y, '#4b463c', 12); T(g, `2005-${1 + Math.floor(h(n, r + 40) * 7)}-${1 + Math.floor(h(n, r + 60) * 28)}`, x + w * .39, Y, '#4b463c', 12); T(g, (h(n, r + 20) * 9e4 + 100).toFixed(2), x + w - 18, Y, '#2f3b63', 12, 'right'); }
    if (类 < 2) { g.fillStyle = '#23305c'; 签(g, 名, x + w - 78, y + 高 - 42, 34, n); }
  };
  const 图 = {
    // 1386 页铺成一面墙，一眼扫过去
    vault(g, x, o) {
      底(g); const n = o.n, 列 = 42, 行 = Math.ceil(n / 列), cw = 17, ch = Math.min(18, 594 / 行), 读 = Math.floor(n * (x < .7 ? 0 : cl((x - .7) / 6.2) ** 1.7)), 完 = 读 >= n, 毕 = x - 6.9;
      for (let i = 0; i < n; i++) {
        const c = i % 列, r = Math.floor(i / 列), 现 = cl((x - (c + r) * .006) / .15); if (!现) continue; const X = 22 + c * cw, Y = 22 + r * ch, 坏 = o.bad.includes(i), 新 = !完 && i < 读 && 读 - i < 90;
        g.globalAlpha = 现; g.fillStyle = i >= 读 ? '#4a453b' : 坏 ? 红 : 新 ? '#fff3dc' : 完 ? '#6e675a' : '#a59b86'; g.fillRect(X, Y, 13, ch - 4); if (i < 读 && !坏) { g.fillStyle = '#00000038'; for (let k = 2; k < ch - 6; k += 3) g.fillRect(X + 2, Y + k, 5 + h(i, k) * 5, 1); }
        if (坏 && 完) { const p = .5 + .5 * Math.sin(Math.min(毕, 3) * 7); g.globalAlpha = .35 + .4 * p; g.strokeStyle = 红; g.lineWidth = 2; g.strokeRect(X - 2, Y - 2, 17, ch); }
      }
      g.globalAlpha = 1; const R = 770; T(g, '已读', R, 40, 灰, 12); g.font = 字体(48); g.fillStyle = 白; g.textAlign = 'left'; g.fillText(String(读).padStart(4, '0'), R, 88); T(g, `/ ${n} 页`, R + 106, 88, 灰);
      T(g, '用时', R + 250, 40, 灰, 12); g.font = 字体(48); g.fillStyle = 完 ? 橙 : 白; g.fillText(`${String(Math.floor(o.sec * cl((x - .7) / 6.2))).padStart(2, '0')} 秒`, R + 250, 88);
      if (!完) 页(g, x < .7 ? 1 : 读 + 1, R, 112, 370, 470, o.name);
      else { const L = ['账目  平', '日期  连续', `签名  ${o.m} 张有问题`]; L.forEach((s, i) => { const k = 毕 - .3 - i * .55; if (k > 0) { g.globalAlpha = cl(k / .2); g.fillStyle = i < 2 ? '#2a2720' : '#46201a'; g.fillRect(R, 130 + i * 74, 370, 58); g.fillStyle = i < 2 ? 绿 : 红; g.fillRect(R, 130 + i * 74, 5, 58); T(g, s, R + 24, 165 + i * 74, i < 2 ? 白 : '#ffc9bf'); } }); g.globalAlpha = 1; }
    },
    // 左：真签名叠在一起是糊的。右：收据签名叠在一起，一笔不差
    sigs(g, x, o) {
      底(g); const n = o.n, 叠 = i => io((x - 2.1 - i * .06) / .9), z = 118;
      for (let k = 0; k < 2; k++) {
        const ox = k * W / 2, cx = ox + W / 4, cy = 300; if (k) { g.fillStyle = '#38342b'; g.fillRect(W / 2, 40, 1, H - 80); }
        T(g, k ? `收据上的签名 × ${n}` : `平时的签名 × ${n}`, cx, 52, k ? 橙 : 白, 16, 'center');
        for (let i = 0; i < n; i++) {
          const 出 = cl((x - .15 - i * .045) / .18); if (!出) continue; const c = i % 4, r = Math.floor(i / 4), p = 叠(i), X = ox + 82 + c * 141, Y = 110 + r * 84, S = 44 + (z - 44) * p;
          g.globalAlpha = 出 * (1 - p); g.fillStyle = '#d9d0ba'; g.fillRect(X - 62, Y - 30, 124, 62); g.globalAlpha = 出 * (p < .5 ? 1 : k ? .55 : .24); g.fillStyle = p < .5 ? '#23305c' : 白; if (p > .5) g.globalAlpha *= cl((p - .5) * 3);
          else g.globalAlpha *= 1 - p; 签(g, o.name, X + (cx - X) * p, Y + (cy - Y) * p, S, k ? null : i + 100);
        }
        g.globalAlpha = 1; const q = cl((x - 4.7 - k * .8) / .25); if (q > 0) { g.globalAlpha = q; T(g, k ? `${n} 张，一笔不差` : '没有两个一样', cx, 470, k ? 红 : 绿, 16, 'center'); T(g, k ? '重合 100%' : '重合 31%', cx, 500, 灰, 12, 'center'); g.globalAlpha = 1; }
        if (k && x > 5.5) { const s = 1 + .5 * (1 - out((x - 5.5) / .25)); g.save(); g.translate(cx, cy); g.scale(s, s); g.strokeStyle = 红; g.lineWidth = 3; g.globalAlpha = cl((x - 5.5) / .2); g.strokeRect(-190, -92, 380, 184); g.restore(); }
      }
    },
    // 影子就是钟
    sun(g, x, o, im) {
      底(g); const px = 24, py = 20, pw = 795, ph = 596, P = q => [px + q[0] * pw, py + q[1] * ph], q = o.pt; g.drawImage(im.yard, px, py, pw, ph); g.fillStyle = `rgba(20,18,14,${.34 * cl((x - .8) / .5)})`; g.fillRect(px, py, pw, ph);
      const 线 = (a, b, k, c, w = 3) => { if (k <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); g.stroke(); }, F = P(q.foot), A = P(q.top), B = P(q.tip);
      const 牌 = (s, X, Y, k, c) => { if (k <= 0) return; g.globalAlpha = cl(k / .2); g.font = 字体(16); const w = g.measureText(s).width + 16; g.fillStyle = '#1b1915e8'; g.fillRect(X, Y - 19, w, 26); T(g, s, X + 8, Y, c); g.globalAlpha = 1; };
      线(F, A, out((x - 1) / .7), 白); 牌('杆高 1.00', A[0] - 104, A[1] + 60, x - 1.5, 白); 线(F, B, out((x - 1.9) / .9), 橙, 4); 牌(`影长 ${q.ratio.toFixed(2)}`, (F[0] + B[0]) / 2 - 30, B[1] + 44, x - 2.6, 橙);
      if (x > 3.2) { g.setLineDash([7, 6]); 线(A, [A[0] + (B[0] - A[0]) * -.62, A[1] + (B[1] - A[1]) * -.62], out((x - 3.2) / .5), '#ffd98a', 2); 线(A, B, out((x - 3.4) / .5), '#ffd98a', 2); g.setLineDash([]); }
      牌('门朝南，影子朝东', px + 18, py + ph - 20, x - 4, 白);
      const R = 850; T(g, '照片上写的', R, 60, 灰); g.font = 字体(64); g.fillStyle = x > 6.6 ? '#6d665a' : 白; g.textAlign = 'left'; g.fillText(o.a, R, 122); if (x > 6.6) { const k = out((x - 6.6) / .3); g.fillStyle = 红; g.fillRect(R - 4, 98, 172 * k, 4); }
      const L = [['太阳高度', '38°', 3.6], ['太阳方位', '正西', 4.2], ['北纬 30.6° · 7月19日', '', 4.7]]; L.forEach(([a, b, s], i) => { if (x > s) { T(g, a, R, 190 + i * 34, 灰); T(g, b, R + 200, 190 + i * 34, 白); } });
      if (x > 5) { const [h1, m1] = o.a.split(':').map(Number), [h2, m2] = o.b.split(':').map(Number), k = io((x - 5.1) / 1.4), m = Math.round(h1 * 60 + m1 + (h2 * 60 + m2 - h1 * 60 - m1) * k), 定 = x > 6.6; T(g, '影子说的', R, 340, 定 ? 橙 : 灰); g.font = 字体(96); g.fillStyle = 定 ? 橙 : 白; g.textAlign = 'left'; g.fillText(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, R, 436); if (定) T(g, `差了 ${Math.floor((h2 * 60 + m2 - h1 * 60 - m1) / 60)} 小时 ${(h2 * 60 + m2 - h1 * 60 - m1) % 60} 分`, R, 480, 白); }
    },
    // 钱散进很多账户，又流回一个
    flow(g, x, o) {
      底(g); const n = o.n, A = [130, 318], Z = [960, 318], M = [...Array(n)].map((_, i) => [390 + h(i, 3) * 330, 46 + i * (H - 92) / (n - 1)]);
      const 弧 = (a, b, k, c, w) => { if (k <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); const N = 40; for (let i = 0; i <= N * k; i++) { const u = i / N, s = u * u * (3 - 2 * u), X = a[0] + (b[0] - a[0]) * u, Y = a[1] + (b[1] - a[1]) * s; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); };
      const 点 = (a, b, u) => { const s = u * u * (3 - 2 * u); g.fillStyle = '#ffd98a'; g.fillRect(a[0] + (b[0] - a[0]) * u - 2, a[1] + (b[1] - a[1]) * s - 2, 4, 4); };
      M.forEach((m, i) => { const s = .8 + i * .11, e = 2.7 + i * .16; 弧(A, m, out((x - s) / .7), '#6f6656', 2); 弧(m, Z, out((x - e) / .8), '#b8683f', 2); if (x > s + .7) for (let k = 0; k < 2; k++) { const u = (x * .55 + h(i, k)) % 1; 点(A, m, u); if (x > e + .8) 点(m, Z, (u + .5) % 1); } });
      M.forEach((m, i) => { const k = x - .8 - i * .11 - .6; if (k > 0) { g.globalAlpha = cl(k / .2); g.fillStyle = '#2d2921'; g.fillRect(m[0] - 78, m[1] - 15, 156, 30); g.strokeStyle = '#6f6656'; g.lineWidth = 1; g.strokeRect(m[0] - 77.5, m[1] - 14.5, 155, 29); T(g, `账户 ${String(i + 1).padStart(2, '0')}`, m[0] - 66, m[1] + 5, 灰, 12); T(g, `${(o.amt[i]).toLocaleString('en-US')}`, m[0] + 66, m[1] + 5, 白, 12, 'right'); g.globalAlpha = 1; } });
      g.fillStyle = '#46392b'; g.fillRect(A[0] - 84, A[1] - 48, 168, 96); T(g, '储蓄所', A[0], A[1] - 14, 灰, 12, 'center'); g.font = 字体(32); g.fillStyle = 白; g.fillText(o.sum, A[0], A[1] + 24);
      const k = x - 4.9; if (k > 0) { const s = 1 + .25 * (1 - out(k / .3)), 开 = k > 1.5; g.save(); g.translate(...Z); g.scale(s, s); g.globalAlpha = cl(k / .2); g.fillStyle = 开 ? '#5a2119' : '#46392b'; g.fillRect(-150, -74, 330, 148); g.strokeStyle = 开 ? 红 : 橙; g.lineWidth = 3; g.strokeRect(-150, -74, 330, 148); T(g, '最后都进了这个账户', 15, -40, 灰, 12, 'center'); T(g, '户主', 15, -10, 白, 16, 'center'); g.font = 字体(48); g.fillStyle = 开 ? '#ffd9d1' : '#8d8577'; g.textAlign = 'center'; g.fillText(开 ? o.name : '＊＊＊', 15, 48); g.restore(); }
    },
  };
  const 大 = (g, s, x, y, c = 白, z = 32, al = 'left') => { g.font = 字体(z); g.fillStyle = c; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, Math.round(x), Math.round(y)); };
  const 行 = (s, n) => { const o = []; for (let c = [...s]; c.length;) { let k = Math.min(n, c.length); if ('，。；：、！？'.includes(c[k])) k++; o.push(c.splice(0, k).join('')); } return o; };
  const 红签 = (g, s, x, y, k) => { if (k <= 0) return; g.globalAlpha = cl(k / .15); g.font = 字体(16); const w = g.measureText(s).width + 16, X = Math.max(4, Math.min(W - w - 4, x)); g.fillStyle = '#c8201a'; g.fillRect(X, y, w, 26); T(g, s, X + 8, y + 19, '#fff'); g.globalAlpha = 1; };
  const 糊 = {}; // 模糊、过曝的“原始画面”，只做一次
  const 原 = (名, im) => 糊[名] ||= (() => { const c = document.createElement('canvas'); c.width = 160; c.height = Math.round(160 * im.height / im.width); const g = c.getContext('2d'), h = c.height; g.filter = 'grayscale(1) contrast(.75) blur(1.6px)'; g.drawImage(im, 0, 0, 160, h); g.filter = 'none'; for (const [x, y, r] of [[.62, .58, .42], [.79, .57, .34]]) { const q = g.createRadialGradient(x * 160, y * h, 2, x * 160, y * h, r * 160); q.addColorStop(0, '#ffffffff'); q.addColorStop(.35, '#ffffffd8'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 160, h); } g.strokeStyle = '#ffffff40'; for (let i = 0; i < 70; i++) { const x = h2(i) * 160, y = h2(i + 99) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 9); g.stroke(); } return c; })();
  const h2 = i => h(i, 7);
  Object.assign(图, {
    // 一张照片：先看原样，扫一遍变清楚，再把看出来的东西一个个框出来
    photo(g, x, o, im) {
      底(g); const I = im[o.img], 旁 = o.side.length > 0, pw = 旁 ? 830 : Math.min(1130, 596 * I.width / I.height), ph = Math.min(600, pw * I.height / I.width), px = 旁 ? 20 : (W - pw) / 2, py = (H - ph) / 2, 扫 = o.raw ? io((x - .7) / 1.7) : 1;
      g.drawImage(I, px, py, pw, ph);
      if (扫 < 1) { const 左 = pw * 扫, R = o.raw === 'glare' ? 原(o.img, I) : im[o.raw]; g.save(); g.beginPath(); g.rect(px + 左, py, pw - 左, ph); g.clip(); g.drawImage(R, px, py, pw, ph); g.restore(); g.fillStyle = '#9fe8d8'; g.fillRect(px + 左 - 1, py, 3, ph); g.fillStyle = '#9fe8d822'; g.fillRect(px + 左 - 46, py, 46, ph); }
      T(g, 扫 < 1 && o.raw ? '原始画面' : o.raw ? '还原后' : '原图', px + 10, py + 20, '#fff', 12);
      const 步 = o.step || 1.15, s0 = o.raw ? 2.6 : .7; o.tags.forEach(([名, X, Y, w = .1, hh = .1], i) => { const k = x - s0 - i * 步; if (k <= 0) return; const q = out(k / .3), cx = px + X * pw, cy = py + Y * ph, bw = w * pw * (2.4 - 1.4 * q), bh = hh * ph * (2.4 - 1.4 * q); g.globalAlpha = q; g.strokeStyle = '#ff3b2e'; g.lineWidth = 3; g.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh); g.globalAlpha = 1; 红签(g, 名, cx - w * pw / 2, i === 1 || i === 2 ? cy - hh * ph / 2 - 32 : cy + hh * ph / 2 + 6, k - .25); });
      const s1 = s0 + o.tags.length * 步; let Y = 60; o.side.forEach((s, i) => { const k = x - s1 - i * .7, 强 = s.startsWith('!'); const L = 行(强 ? s.slice(1) : s, 强 ? 9 : 17); if (k > 0) { g.globalAlpha = cl(k / .2); g.fillStyle = 强 ? '#46201a' : '#2a2720'; const hh = L.length * (强 ? 40 : 25) + 22; g.fillRect(866, Y, 290, hh); g.fillStyle = 强 ? 红 : 绿; g.fillRect(866, Y, 5, hh); L.forEach((q, j) => 强 ? 大(g, q, 882, Y + 43 + j * 40, '#ffd0c6') : T(g, q, 882, Y + 30 + j * 25)); g.globalAlpha = 1; } Y += L.length * (强 ? 40 : 25) + 36; });
    },
    // 三条路一起跑，最后指向同一个东西
    three(g, x, o, im) {
      底(g); const 源 = [['rain', .10, .70, .42], ['cabin', .27, .33, .48], ['drop', 0, 0, 1]], cw = 368;
      源.forEach(([n, ix, iy, 比], i) => { const X = 20 + i * 383, k = x - .2 - i * 1.5; if (k <= 0) return; const I = im[n]; g.globalAlpha = cl(k / .25); T(g, `${'①②③'[i]} ${o.a[i]}`, X, 34, 白); g.fillStyle = '#0e0d0b'; g.fillRect(X, 50, cw, 250);
        const z = io((k - .5) / 1.2), W0 = I.width, H0 = W0 * 250 / cw, w1 = W0 * (1 - z * (1 - 比)), h1 = w1 * 250 / cw, sx = W0 * ix * z, sy = Math.min(I.height - h1, (I.height - H0) / 2 * (1 - z) + I.height * iy * z); g.imageSmoothingEnabled = true; g.drawImage(I, sx, Math.max(0, sy), w1, h1, X, 50, cw, 250); g.strokeStyle = k > 1.8 ? 绿 : '#5b5547'; g.lineWidth = 2; g.strokeRect(X, 50, cw, 250);
        g.fillStyle = '#38342b'; g.fillRect(X, 316, cw, 6); g.fillStyle = k > 1.8 ? 绿 : 橙; g.fillRect(X, 316, cw * out(k / 1.8), 6); T(g, k > 1.8 ? ['地上掉了东西', '以前挂在这里', '拼出来了'][i] : '正在找……', X, 346, k > 1.8 ? 绿 : 灰); g.globalAlpha = 1; });
      const k = x - 5.6; if (k > 0) { for (let i = 0; i < 3; i++) { g.strokeStyle = 橙; g.lineWidth = 2; g.beginPath(); g.moveTo(204 + i * 383, 362); g.lineTo(204 + i * 383 + (587 - 204 - i * 383) * out(k / .5), 362 + 68 * out(k / .5)); g.stroke(); } const s = 1 + .3 * (1 - out((k - .4) / .3)); if (k > .4) { g.save(); g.translate(587, 505); g.scale(s, s); g.globalAlpha = cl((k - .4) / .2); g.fillStyle = '#46201a'; g.fillRect(-300, -72, 600, 144); g.strokeStyle = 红; g.lineWidth = 3; g.strokeRect(-300, -72, 600, 144); 大(g, o.a[3], 0, 14, '#ffe0d8', 64, 'center'); T(g, o.a[4], 0, 48, '#d9a79d', 16, 'center'); g.restore(); } }
    },
    // 对方的局，一层层摊开
    trap(g, x, o) {
      底(g); for (let c = 0; c < 2; c++) { const X = 30 + c * 567, 色 = c ? '#d99a2b' : 红, a = o.a.slice(c * 4, c * 4 + 4), k0 = x - .3 - c * 3.6; if (k0 <= 0) continue; g.globalAlpha = cl(k0 / .2); g.fillStyle = 色; g.fillRect(X, 34, 96, 28); T(g, c ? '第二层' : '第一层', X + 48, 54, '#1b1915', 16, 'center'); 大(g, a[0], X, 112, 白); g.globalAlpha = 1;
        a.slice(1).forEach((s, i) => { const k = k0 - .6 - i * .85; if (k <= 0) return; const Y = 140 + i * 158, q = out(k / .3); g.globalAlpha = q; g.fillStyle = i === 2 ? (c ? '#1c3a24' : '#4a1712') : '#28241d'; g.fillRect(X + (1 - q) * 30, Y, 540, 128); g.fillStyle = i === 2 && c ? 绿 : 色; g.fillRect(X + (1 - q) * 30, Y, 5, 128); T(g, i === 2 ? (c ? '所以' : '结果') : `第 ${i + 1} 步`, X + 24, Y + 30, 灰, 12); 行(s, 30).forEach((r, j) => T(g, r, X + 24, Y + 60 + j * 28)); g.globalAlpha = 1; if (i < 2 && k > .5) T(g, '↓', X + 270, Y + 150, 灰, 16, 'center'); }); }
    },
    // 坐着有多高，站起来就有多高
    tall(g, x, o) {
      底(g); const Y0 = 580, 比 = 2.45, 人 = (X, cm, c, a) => { const q = cm * 比; g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(X, Y0 - q + q * .068, q * .068, 0, 7); g.fill(); g.beginPath(); g.roundRect(X - q * .125, Y0 - q * .845, q * .25, q * .36, q * .05); g.fill(); g.beginPath(); g.roundRect(X - q * .11, Y0 - q * .54, q * .10, q * .54, 6); g.roundRect(X + q * .01, Y0 - q * .54, q * .10, q * .54, 6); g.fill(); g.beginPath(); g.roundRect(X - q * .175, Y0 - q * .835, q * .045, q * .38, 8); g.roundRect(X + q * .13, Y0 - q * .835, q * .045, q * .38, 8); g.fill(); g.globalAlpha = 1; };
      T(g, '出事那一刻，驾驶座', 40, 42, 白); g.strokeStyle = '#6f6656'; g.lineWidth = 10; g.lineJoin = 'round'; g.beginPath(); g.moveTo(120, 200); g.lineTo(145, 470); g.lineTo(330, 480); g.stroke(); g.fillStyle = '#6f6656'; g.beginPath(); g.roundRect(92, 146, 46, 76, 12); g.fill(); g.lineWidth = 7; g.beginPath(); g.ellipse(395, 330, 16, 72, -.45, 0, 7); g.stroke();
      const p = cl((x - .6) / .4); g.globalAlpha = p; g.fillStyle = 橙; g.beginPath(); g.arc(196, 206, 34, 0, 7); g.fill(); g.beginPath(); g.roundRect(158, 246, 84, 210, 26); g.fill(); g.fillStyle = '#26231d'; g.beginPath(); g.ellipse(200, 182, 38, 15, 0, 0, 7); g.fill(); g.fillRect(206, 178, 52, 9); g.strokeStyle = 橙; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(212, 284); g.lineTo(300, 340); g.lineTo(380, 312); g.moveTo(210, 440); g.lineTo(340, 444); g.stroke(); g.lineCap = 'butt'; g.globalAlpha = 1;
      const v = out((x - 1.5) / .6); if (x > 1.5) { g.strokeStyle = '#ffd98a'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(80, 168); g.lineTo(80 + 390 * v, 168); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(60, 168); g.lineTo(60, 168 + 290 * v); g.stroke(); if (v >= 1) { T(g, '头顶低于头枕', 300, 156, '#ffd98a'); T(g, '坐高 89 厘米', 72, 510, '#ffd98a'); } }
      g.fillStyle = '#38342b'; g.fillRect(500, 30, 1, H - 60); if (x > 2.8) { T(g, '站起来', 530, 42, 白); for (let c = 0; c <= 190; c += 10) { const y = Y0 - c * 比; g.fillStyle = '#4a453b'; g.fillRect(560, y, c % 50 ? 10 : 22, 1); if (c % 50 === 0) T(g, String(c), 552, y + 5, 灰, 12, 'right'); } g.fillStyle = '#6f6656'; g.fillRect(560, Y0, 580, 2);
        人(690, o.a, '#7d7566', cl((x - 3) / .3)); T(g, `${o.name}  ${o.a}`, 690, 612, 白, 16, 'center'); if (x > 4) { const c = o.b * out((x - 4) / .8); 人(870, Math.max(20, c), 红, 1); T(g, `开车的人  ${Math.round(c)}`, 870, 612, '#ffb9ad', 16, 'center'); }
        if (x > 5.2) { const k = cl((x - 5.2) / .25), y1 = Y0 - o.a * 比, y2 = Y0 - o.b * 比; g.globalAlpha = k; g.strokeStyle = '#ffd98a'; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(600, y1); g.lineTo(990, y1); g.moveTo(800, y2); g.lineTo(990, y2); g.stroke(); g.setLineDash([]); g.fillStyle = '#46201a'; g.fillRect(960, 250, 190, 118); g.strokeStyle = 红; g.lineWidth = 3; g.strokeRect(960, 250, 190, 118); T(g, '矮了', 1055, 282, '#d9a79d', 16, 'center'); 大(g, `${o.a - o.b} 厘米`, 1055, 326, '#ffe0d8', 32, 'center'); T(g, '不是同一个人', 1055, 354, '#ffb9ad', 16, 'center'); g.globalAlpha = 1; } }
    },
  });
  return { 字: v => { 清 = v; }, 画: (g, o, x, im) => 图[o.k](g, x, o, im) };
})();
