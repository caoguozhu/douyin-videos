// 全部音效用程序合成，没有版权问题：键盘声、消息提示音、低频氛围、重音
function 合成(tl) {
  const R = 44100, N = Math.ceil(tl.total * R), a = new Float32Array(N);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741824 - 1;
  const put = (t, d, f) => { const s = Math.floor(t * R); for (let i = 0; i < d * R && s + i < N; i++) a[s + i] += f(i / R); };
  const sin = (f, x) => Math.sin(2 * Math.PI * f * x);
  for (let i = 0; i < N; i++) {
    const x = i / R, fade = Math.min(1, x / 2, (tl.total - x) / 1);
    a[i] = fade * 0.05 * (sin(55, x) + 0.6 * sin(82.6, x) * (0.6 + 0.4 * sin(0.13, x)) + 0.35 * sin(110.7, x));
  }
  const 咔 = (t, v) => put(t, 0.04, x => v * rnd() * Math.exp(-x * 160));
  const 重音 = t => put(t, 1.8, x => 0.55 * sin(48 + 30 * Math.exp(-x * 12), x) * Math.exp(-x * 2.6));
  for (const o of tl.ops) {
    if (o.type === 'type') o.steps.forEach(s => 咔(s.t, 0.16));
    if (o.type === 'shake') put(o.t, 0.7, x => 0.3 * Math.sign(sin(95, x)) * (sin(9, x) > 0 ? 1 : 0.2) * (1 - x / 0.7));
    if (o.type === 'sys') put(o.t, 0.5, x => 0.22 * sin(x < 0.13 ? 660 : 990, x) * Math.exp(-x * 7));
    if (o.type === 'send') 咔(o.t, 0.3);
    if (o.type === 'chat' && o.who === '对方') [[0, 880], [0.12, 1175]].forEach(([d, f]) => put(o.t + d, 0.35, x => 0.2 * sin(f, x) * Math.exp(-x * 11)));
    if (['close', 'black', 'erase', 'beat'].includes(o.type) || (o.type === 'tool' && !o.calm)) 重音(o.t);
  }
  const b = Buffer.alloc(44 + N * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) b.writeInt16LE(Math.round(Math.tanh(a[i]) * 32000), 44 + i * 2);
  return b;
}
module.exports = { 合成 };
