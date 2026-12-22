// AI 的分析窗口：读卷宗、比签名、看影子、追资金。都在一块画布上画，只由时间决定
const LAB = (() => {
  const W = 1174, H = 636, 纸 = '#e9e2d0', 橙 = '#e08a5f', 红 = '#ff5a48', 灰 = '#8d8577', 白 = '#f3eee2', 绿 = '#7fc08a';
  const io = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, cl = x => Math.max(0, Math.min(1, x)), out = x => 1 - (1 - cl(x)) ** 3;
  const h = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const T = (g, s, x, y, c = 白, z = 16, al = 'left') => { g.font = `${z}px Song${z > 12 ? 16 : 12}`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, Math.round(x), Math.round(y)); };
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
      g.globalAlpha = 1; const R = 770; T(g, '已读', R, 40, 灰, 12); g.font = '48px Song16'; g.fillStyle = 白; g.textAlign = 'left'; g.fillText(String(读).padStart(4, '0'), R, 88); T(g, `/ ${n} 页`, R + 106, 88, 灰);
      T(g, '用时', R + 250, 40, 灰, 12); g.font = '48px Song16'; g.fillStyle = 完 ? 橙 : 白; g.fillText(`${String(Math.floor(o.sec * cl((x - .7) / 6.2))).padStart(2, '0')} 秒`, R + 250, 88);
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
      底(g); const px = 24, py = 20, pw = 795, ph = 596, P = q => [px + q[0] * pw, py + q[1] * ph], q = o.pt; g.drawImage(im, px, py, pw, ph); g.fillStyle = `rgba(20,18,14,${.34 * cl((x - .8) / .5)})`; g.fillRect(px, py, pw, ph);
      const 线 = (a, b, k, c, w = 3) => { if (k <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); g.stroke(); }, F = P(q.foot), A = P(q.top), B = P(q.tip);
      const 牌 = (s, X, Y, k, c) => { if (k <= 0) return; g.globalAlpha = cl(k / .2); g.font = '16px Song16'; const w = g.measureText(s).width + 16; g.fillStyle = '#1b1915e8'; g.fillRect(X, Y - 19, w, 26); T(g, s, X + 8, Y, c); g.globalAlpha = 1; };
      线(F, A, out((x - 1) / .7), 白); 牌('杆高 1.00', A[0] - 104, A[1] + 60, x - 1.5, 白); 线(F, B, out((x - 1.9) / .9), 橙, 4); 牌(`影长 ${q.ratio.toFixed(2)}`, (F[0] + B[0]) / 2 - 30, B[1] + 44, x - 2.6, 橙);
      if (x > 3.2) { g.setLineDash([7, 6]); 线(A, [A[0] + (B[0] - A[0]) * -.62, A[1] + (B[1] - A[1]) * -.62], out((x - 3.2) / .5), '#ffd98a', 2); 线(A, B, out((x - 3.4) / .5), '#ffd98a', 2); g.setLineDash([]); }
      牌('门朝南，影子朝东', px + 18, py + ph - 20, x - 4, 白);
      const R = 850; T(g, '照片上写的', R, 60, 灰); g.font = '64px Song16'; g.fillStyle = x > 6.6 ? '#6d665a' : 白; g.textAlign = 'left'; g.fillText(o.a, R, 122); if (x > 6.6) { const k = out((x - 6.6) / .3); g.fillStyle = 红; g.fillRect(R - 4, 98, 172 * k, 4); }
      const L = [['太阳高度', '38°', 3.6], ['太阳方位', '正西', 4.2], ['北纬 30.6° · 7月19日', '', 4.7]]; L.forEach(([a, b, s], i) => { if (x > s) { T(g, a, R, 190 + i * 34, 灰); T(g, b, R + 200, 190 + i * 34, 白); } });
      if (x > 5) { const [h1, m1] = o.a.split(':').map(Number), [h2, m2] = o.b.split(':').map(Number), k = io((x - 5.1) / 1.4), m = Math.round(h1 * 60 + m1 + (h2 * 60 + m2 - h1 * 60 - m1) * k), 定 = x > 6.6; T(g, '影子说的', R, 340, 定 ? 橙 : 灰); g.font = '96px Song16'; g.fillStyle = 定 ? 橙 : 白; g.textAlign = 'left'; g.fillText(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, R, 436); if (定) T(g, `差了 ${Math.floor((h2 * 60 + m2 - h1 * 60 - m1) / 60)} 小时 ${(h2 * 60 + m2 - h1 * 60 - m1) % 60} 分`, R, 480, 白); }
    },
    // 钱散进很多账户，又流回一个
    flow(g, x, o) {
      底(g); const n = o.n, A = [130, 318], Z = [960, 318], M = [...Array(n)].map((_, i) => [390 + h(i, 3) * 330, 46 + i * (H - 92) / (n - 1)]);
      const 弧 = (a, b, k, c, w) => { if (k <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); const N = 40; for (let i = 0; i <= N * k; i++) { const u = i / N, s = u * u * (3 - 2 * u), X = a[0] + (b[0] - a[0]) * u, Y = a[1] + (b[1] - a[1]) * s; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); };
      const 点 = (a, b, u) => { const s = u * u * (3 - 2 * u); g.fillStyle = '#ffd98a'; g.fillRect(a[0] + (b[0] - a[0]) * u - 2, a[1] + (b[1] - a[1]) * s - 2, 4, 4); };
      M.forEach((m, i) => { const s = .8 + i * .11, e = 2.7 + i * .16; 弧(A, m, out((x - s) / .7), '#6f6656', 2); 弧(m, Z, out((x - e) / .8), '#b8683f', 2); if (x > s + .7) for (let k = 0; k < 2; k++) { const u = (x * .55 + h(i, k)) % 1; 点(A, m, u); if (x > e + .8) 点(m, Z, (u + .5) % 1); } });
      M.forEach((m, i) => { const k = x - .8 - i * .11 - .6; if (k > 0) { g.globalAlpha = cl(k / .2); g.fillStyle = '#2d2921'; g.fillRect(m[0] - 78, m[1] - 15, 156, 30); g.strokeStyle = '#6f6656'; g.lineWidth = 1; g.strokeRect(m[0] - 77.5, m[1] - 14.5, 155, 29); T(g, `账户 ${String(i + 1).padStart(2, '0')}`, m[0] - 66, m[1] + 5, 灰, 12); T(g, `${(o.amt[i]).toLocaleString('en-US')}`, m[0] + 66, m[1] + 5, 白, 12, 'right'); g.globalAlpha = 1; } });
      g.fillStyle = '#46392b'; g.fillRect(A[0] - 84, A[1] - 48, 168, 96); T(g, '储蓄所', A[0], A[1] - 14, 灰, 12, 'center'); g.font = '32px Song16'; g.fillStyle = 白; g.fillText(o.sum, A[0], A[1] + 24);
      const k = x - 4.9; if (k > 0) { const s = 1 + .25 * (1 - out(k / .3)), 开 = k > 1.5; g.save(); g.translate(...Z); g.scale(s, s); g.globalAlpha = cl(k / .2); g.fillStyle = 开 ? '#5a2119' : '#46392b'; g.fillRect(-150, -74, 330, 148); g.strokeStyle = 开 ? 红 : 橙; g.lineWidth = 3; g.strokeRect(-150, -74, 330, 148); T(g, '最后都进了这个账户', 15, -40, 灰, 12, 'center'); T(g, '户主', 15, -10, 白, 16, 'center'); g.font = '48px Song16'; g.fillStyle = 开 ? '#ffd9d1' : '#8d8577'; g.textAlign = 'center'; g.fillText(开 ? o.name : '＊＊＊', 15, 48); g.restore(); }
    },
  };
  return { 画: (g, o, x, im) => 图[o.k](g, x, o, im) };
})();
