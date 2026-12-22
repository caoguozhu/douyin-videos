// 声音：按键、鼠标、敲门等都是真实录音（来源见 素材/来源.md），按时间轴摆放，再放进同一个“房间”里
const path = require('path'), fs = require('fs');
const R = 44100, 库 = path.join(__dirname, '..', '素材', '声音');
function 读(n) { // 16 位单声道 wav
  const b = fs.readFileSync(path.join(库, n + '.wav')), i = b.indexOf('data') + 8, a = new Float32Array((b.length - i) >> 1);
  for (let k = 0; k < a.length; k++) a[k] = b.readInt16LE(i + k * 2) / 32768; return a;
}
function 合成(tl) {
  const N = Math.ceil(tl.total * R), L = new Float32Array(N), Q = new Float32Array(N), S = new Float32Array(N);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, 缓 = {};
  const 取 = n => 缓[n] ||= 读(n);
  // 放一个声音：音量、左右位置、音高、进房间混响的量
  const 放 = (n, t, g, pan = 0, 速 = 1, 湿 = 0.25) => {
    const a = 取(n), s = Math.floor(t * R), gl = g * Math.sqrt((1 - pan) / 2) * 1.414, gr = g * Math.sqrt((1 + pan) / 2) * 1.414;
    for (let i = 0; i * 速 < a.length - 1 && s + i < N; i++) { const p = i * 速, k = p | 0, v = a[k] + (a[k + 1] - a[k]) * (p - k); if (s + i < 0) continue; L[s + i] += v * gl; Q[s + i] += v * gr; S[s + i] += v * g * 湿; }
  };
  const 循环 = (n, 量) => { const a = 取(n), F = R; const len = a.length - F; for (let i = 0; i < N; i++) { const g = 量(i / R); if (g < 1e-5) continue; const p = i % len; let v = a[p]; if (p < F && i >= len) v = v * Math.sqrt(p / F) + a[len + p] * Math.sqrt(1 - p / F); const q = (p + 9973) % len; L[i] += v * g; Q[i] += a[q] * g; } };
  let 上键 = -1; const 键 = (t, g) => { let k; do k = Math.floor(rnd() * 24); while (k === 上键); 上键 = k; 放('key' + String(k).padStart(2, '0'), t - 0.004, g * (0.75 + rnd() * 0.5), -0.15 + rnd() * 0.3, 0.96 + rnd() * 0.08, 0.2); };
  const 断 = (tl.ops.find(o => o.type === 'off') || { t: 1e9 }).t, 乐 = tl.ops.filter(o => o.type === 'music');
  // 电脑风扇：断电那一刻，慢慢停下来
  循环('fan', t => 0.085 * Math.min(1, t / 0.6) * (t < 断 ? 1 : Math.max(0.22, 1 - (t - 断) / 1.1)) * Math.min(1, (tl.total - t) / 0.6));
  if (乐.length) { let g = 0, i = 0, 到 = 0; const 表 = new Float32Array(Math.ceil(tl.total * 100) + 2); for (let k = 0; k < 表.length; k++) { while (i < 乐.length && 乐[i].t <= k / 100) 到 = 乐[i++].on ? 1 : 0; if (k / 100 > 断) 到 = 0; g += (到 - g) * (到 > g ? 0.0022 : 0.02); 表[k] = g; } 循环('tension', t => 0.26 * 表[(t * 100) | 0]); }
  // 窗外很远的虫鸣，压得很低；断电后屋里安静了才听得清
  for (let t0 = 0.5; t0 < tl.total; t0 += 0.9 + rnd() * 0.8) { const f = 4300 + rnd() * 120, g = 0.0035 * (0.6 + rnd() * 0.6) * (t0 > 断 + 0.8 ? 2 : 1); for (let c = 0; c < 9; c++) { const s = Math.floor((t0 + c * 0.034) * R); for (let i = 0; i < 0.02 * R && s + i < N; i++) { const v = g * Math.sin(Math.PI * i / (0.02 * R)) ** 2 * Math.sin(2 * Math.PI * f * i / R); L[s + i] += v * 0.5; Q[s + i] += v; S[s + i] += v * 0.6; } } }
  for (const o of tl.ops) switch (o.type) {
    case 'sms': 放('msg', o.t, 0.2, -0.2, 1.15, 0.12); break;
    case 'call': for (let k = 0; k < o.n; k++) 放('ring', o.t + k * 3.1, 0.22, -0.5, 1, 0.9); break;
    case 'hang': for (let k = 0; k < 4; k++) { const s = Math.floor((o.t + 0.3 + k * 0.7) * R); for (let i = 0; i < 0.35 * R && s + i < N; i++) { const v = 0.05 * Math.min(1, i / 200, (0.35 * R - i) / 200) * Math.sin(2 * Math.PI * 450 * i / R); L[s + i] += v; Q[s + i] += v; } } break;
    case 'phone': { // 拨号音（真实电话的双音频频率）和回铃音
      const 表 = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336] };
      const 音 = (t0, d, fs, g) => { const s = Math.floor(t0 * R), n = Math.floor(d * R); for (let i = 0; i < n && s + i < N; i++) { const e = Math.min(1, i / 200, (n - i) / 200), v = g * e * fs.reduce((a, f) => a + Math.sin(2 * Math.PI * f * i / R), 0); L[s + i] += v; Q[s + i] += v; S[s + i] += v * 0.2; } };
      [...o.num].forEach((c, i) => 音(o.t + i * 0.17, 0.1, 表[c], 0.035)); for (let k = 0; k < 2; k++) 音(o.t + 0.6 + o.num.length * 0.17 + k * 4, 1, [450], 0.05); break;
    }
    case 'type': o.keys.forEach(([t, k]) => 键(t, k === 's' ? 0.17 : 0.12)); break;
    case 'key': 键(o.t, 0.2); break;
    case 'click': 放('click', o.t - 0.01, 0.2, 0.2, 1, 0.2); break;
    case 'chat': if (o.who === '对方') 放('msg', o.t, 0.27, 0, 1, 0.12); break;
    case 'pic': 放('msg', o.t, 0.27, 0, 1, 0.12); break;
    case 'toast': 放('online', o.t, 0.25, 0.1, 1.12, 0.12); break;
    case 'invite': for (let k = 0; k < 2; k++) 放('online', o.t + k * 0.9, 0.22, 0, 0.9, 0.12); break;
    case 'shake': 放('buzz', o.t, 0.5, 0, 1, 0.2); break;
    case 'erase': 键(o.t, 0.3); break;
    case 'beat': 放('boom', o.t, 0.2 + o.k * 0.05, 0, 0.9, 0.3); break;
    case 'close': 放('boom', o.t, 0.45, 0, 1, 0.3); break;
    case 'tool': if (!o.calm) 放('boom', o.t, 0.4, 0, 0.85, 0.3); break;
    case 'lab': {
      if (o.k === 'vault') for (let i = 0, 上 = -1; i < 620; i++) { const u = i / 620, 页 = Math.floor(u ** 1.7 * 150); if (页 !== 上) { 上 = 页; 键(o.t + 0.7 + u * 6.2, 0.035 + 0.05 * u); } } // 翻页声越来越密
      const 落 = { vault: 8.3, sigs: 5.5, sun: 6.6, flow: 6.4, photo: 2.6, three: 6, trap: 0.4, tall: 5.2 }[o.k] / (o.rate || 1); if (o.tags) o.tags.forEach((_, i) => 键(o.t + (o.raw ? 2.6 : 0.7) + i * (o.step || 1.15), 0.22)); 放('boom', o.t + 落, 0.42, 0, 0.9, 0.3); if (o.k === 'sigs') for (let i = 0; i < o.n; i++) 键(o.t + 0.15 + i * 0.045, 0.06); break;
    }
    case 'pop': 放('online', o.t, 0.22, 0.3, 1.1, 0.12); break;
    case 'mark': o.tags.forEach((_, i) => 键(o.t + 0.4 + i * 1.3, 0.22)); break;
    case 'block': 放('buzz', o.t, 0.5, 0, 1, 0.2); 放('boom', o.t + 0.05, 0.5, 0, 0.8, 0.3); break;
    case 'pass': 放('online', o.at, 0.25, 0, 1.2, 0.12); break;
    case 'page': if (o.k === 'quiz') for (let s = o.t; s < o.end; s += 1) 放('key05', s, 0.05 + 0.10 * (s - o.t) / (o.end - o.t), 0.3, 0.7, 0.3); break;
    case 'ring': 放('boom', o.t + 1.2, 0.42, 0, 0.8, 0.3); break;
    case 'flicker': 放('static', o.t, 0.3, 0, 1, 0.15); 放('switch', o.t + 0.02, 0.12, 0.4, 1.3, 0.5); break;
    case 'door': 放('boom', o.t, 0.5, 0, 0.7, 0.4); break;
    case 'drop': 放('switch', o.t, 0.25, 0, 1.4, 0.2); break;
    case 'off': 放('switch', o.t, 0.8, 0.5, 0.85, 0.7); break;
    case 'sound': 放(o.id, o.t, ({ knock: 0.6, creak: 0.2, shutter: 0.25, unplug: 0.5 })[o.id] || 0.45, -0.4, 1, 0.9); break;
  }
  // 小房间混响：梳状 + 全通
  const 混 = (偏) => { let o = new Float32Array(N); for (const [d, g] of [[1116, .77], [1188, .76], [1277, .75], [1356, .74], [1491, .72], [1617, .70]]) { const b = new Float32Array(d + 偏); let p = 0, lp = 0; for (let i = 0; i < N; i++) { const y = b[p]; lp = y * 0.6 + lp * 0.4; b[p] = S[i] + lp * g; p = (p + 1) % b.length; o[i] += y / 6; } } for (const d of [556, 441, 225]) { const b = new Float32Array(d + 偏); let p = 0; for (let i = 0; i < N; i++) { const y = b[p]; b[p] = o[i] + y * 0.5; o[i] = y - o[i] * 0.5; p = (p + 1) % b.length; } } return o; };
  const a = 混(0), c = 混(23), b = Buffer.alloc(44 + N * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
  const 限 = v => Math.tanh(v * 3.4 * (tl.loud || 1)) * 0.9; // 整体响度在这里调
  for (let i = 0; i < N; i++) { b.writeInt16LE(Math.round(限(L[i] + a[i] * 0.8) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(限(Q[i] + c[i] * 0.8) * 32767), 46 + i * 4); }
  return b;
}
module.exports = { 合成 };
