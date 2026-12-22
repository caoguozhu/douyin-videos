const assert = require('assert'), fs = require('fs'), path = require('path');
const { 编译, 解析, 解码 } = require('./compile');
const d = path.join(__dirname, '..', '剧本');
for (const f of fs.readdirSync(d).filter(f => f.endsWith('.txt'))) {
  const tl = 编译(解码(fs.readFileSync(path.join(d, f))));
  tl.ops.reduce((a, o) => (assert(o.t >= a, '时间轴必须递增'), o.t), 0);
  assert(tl.total > 1);
}
assert.throws(() => 解析('[对方] 你好\n[瞎写] x'), /第 2 行/);
assert.throws(() => 解析('没有命令'), /第 1 行/);
assert.throws(() => 编译('[关闭聊天]\n[对方] 在吗'), /已经关了/);
assert.throws(() => 编译('[删字]'), /我打字/);
assert.throws(() => 编译('[我打字] 好\n[我] 在'), /删字/);
assert.strictEqual(编译('[我打字] 好\n[停] 1\n[删字]').ops.find(o => o.type === 'type').end < 5, true);
{ // 《红发卡》的暗线不能被改坏
  const 句 = 解析(解码(fs.readFileSync(path.join(d, '红发卡.txt'))));
  const 首字 = c => 句.filter(x => x.cmd === c).map(x => x.arg[0]).join('');
  assert(首字('对方').startsWith('别来他在看')); assert(首字('我').endsWith('等我'));
}
{ // 《二十三个签名》：真凶第三句话露馅，圈出的必须正好是这句；前面不能有别人先提到 23
  const 句 = 解析(解码(fs.readFileSync(path.join(d, '二十三个签名.txt')))), 他 = 句.filter(x => x.cmd === '对方'), k = Number(句.find(x => x.cmd === '圈出').arg);
  assert(他[k - 1].arg.includes('23张收据')); assert(句.some(x => x.cmd === 'AI' && x.arg.includes('22张')), '要交代起诉书只有22张'); assert(!句.some(x => x.cmd === '我' && x.arg.includes('23')), '“我”不能告诉周律师是23张'); const 数 = 句.findIndex(x => x.cmd === '查卷宗'), 露 = 句.indexOf(他[k - 1]);
  assert(露 < 数, '要在 AI 数出来之前露馅'); assert(句.slice(0, 数).every(x => x === 他[k - 1] || !/23(?!:)/.test(x.arg) || x.cmd === '时间'), '别人不能先提到 23');
}
assert.throws(() => 编译('[对方] 在\n[圈出] 2'), /一共说了 1 句/);
assert.throws(() => 编译('[看影子] 16:20 | 09:10'), /前面早/);
assert.throws(() => 编译('[查卷宗] 2000 | 3'), /1386/);
assert.throws(() => 编译('[发照片] a.jpg | 月亮'), /照片只能是/);
{ // 分到各账户的钱，加起来要等于总数
  const o = 编译('[查资金] 87万 | 11 | 某人').ops.find(o => o.type === 'lab'); assert.strictEqual(o.amt.reduce((a, b) => a + b), 870000); assert(o.amt.every(v => v > 0));
}
{ // 影子算出来的时间，要和真实太阳位置对得上（北纬 30.6°，7 月 19 日 16:20，影长 ÷ 杆高）
  const φ = 30.6 * Math.PI / 180, δ = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * 484 / 365), 时角 = (15 * (16 + 20 / 60 + (4 * (114.3 - 120) - 6) / 60 - 12)) * Math.PI / 180;
  const 高 = Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(时角)); assert(Math.abs(1 / Math.tan(高) - require('./影子点.json').ratio) < 0.05);
}
assert.throws(() => 编译('[填答案] 是 | 5'), /验证页/);
assert.throws(() => 编译('[看图] 看 | 月亮 | 车牌=x'), /能分析的照片/);
assert.throws(() => 编译('[看图] 看 | 雨夜车 | 天线=x'), /能标/);
assert.throws(() => 编译('[拆局] 只有一段'), /8 段/);
assert.throws(() => 编译('[换人] 甲 | 猫'), /头像只能是/);
{ // 倒计时要正好停在写的秒数；拦截以后聊天关掉，换人能重新打开
  const o = 编译('[验证页] 问 | 180\n[停] 2\n[填答案] 是 | 5').ops.find(o => o.type === 'page'); assert(o.left === 5 && o.end > o.t && o.ok > o.end);
  assert.throws(() => 编译('[加好友] 1 | 好\n[拦截] 停\n[对方] 在'), /已经关了/); 编译('[加好友] 1 | 好\n[拦截] 停\n[换人] 甲\n[对方] 在');
}
{ // 录屏风格：[对齐] 要落在写的秒数上；练习片每一镜和原片相差不超过 6 秒
  const o = 编译('[风格] 录屏\n[对方] 在吗\n[对齐] 9\n[黑屏] 完'); assert(o.style === '录屏' && Math.abs(o.ops.find(o => o.type === 'black').t - 9) < 0.01);
  assert.throws(() => 编译('[清空AI框]'), /问AI框/); assert.throws(() => 编译('[标照片] 车主车 | 车牌=x'), /发照片/);
  const 练 = 编译(解码(fs.readFileSync(path.join(d, '练习_盲区第一幕.txt')))); assert(Math.abs(练.total - 420) < 3); for (const w of 练.late) assert(parseFloat(w.match(/晚了 ([\d.]+)/)[1]) < 6, w);
}
{ // 剧本里用到的照片都要在素材里
  const 图 = path.join(__dirname, '..', '素材', '图片'); for (const f of fs.readdirSync(d).filter(f => f.endsWith('.txt'))) for (const o of 编译(解码(fs.readFileSync(path.join(d, f)))).ops) if (o.img) assert(fs.existsSync(path.join(图, o.img + '.jpg')), '缺照片：' + o.img);
}
{ // 老桌面风格：案情时间不能自相矛盾，照片都在，写错会报第几行
  const tl = 编译(解码(fs.readFileSync(path.join(d, '别打那个电话.txt')))), 旧 = tl.ops.find(o => o.type === 'old'), 数 = tl.ops.find(o => o.type === 'count'); assert.strictEqual(tl.style, '老桌面');
  const 尾 = 旧.s + tl.total - 旧.t; assert(旧.s > 21 * 3600 + 8 * 60, '要在 21:08 偷拍之后'); assert(尾 < 数.to, '倒计时不能在片子里走完');
  for (const o of tl.ops) if (o.img) assert(fs.existsSync(path.join(__dirname, '..', '素材', '图片', o.img + '.jpg')), '缺照片：' + o.img);
  { // 第一集：电话在 21:20 之后才响，正好通话 19 秒，没有超过 20 秒的空等
    const 集 = 编译(解码(fs.readFileSync(path.join(d, '..', '剧本草稿', '别打那个电话_第一集.txt')))), 一 = k => 集.ops.find(o => o.type === k), 钟 = 一('old'), 秒 = o => 钟.s + o.t - 钟.t;
    assert.ok(秒(一('offline')) < 21 * 3600 + 1200 && 秒(一('call')) >= 21 * 3600 + 1200); assert.strictEqual(一('hang').sec, 19);
    const 话 = 集.ops.filter(o => o.type === 'sub'); for (let i = 1; i < 话.length; i++) assert.ok(话[i].t - 话[i - 1].t < 20, `“${话[i].text}”之前空太久`);
  }
  assert.throws(() => 编译('[风格] 老桌面\n[瞎写] x'), /第 2 行/); assert.throws(() => 编译('[风格] 老桌面\n[对方] 在'), /上线/); assert.throws(() => 编译('[风格] 老桌面\n[关] 图'), /没有打开/);
}
assert.strictEqual(解析('\n# 备注\n【我】 好')[0].arg, '好');
assert.strictEqual(解码(Buffer.from([0xc4, 0xe3])), '你');
assert.strictEqual(解码(Buffer.from('\uFEFF你')), '你');
assert.throws(() => 编译('[闪灯]'), /视频/);
assert.throws(() => 编译('[断电]\n[AI] 在'), /断电之后/);
assert.throws(() => 解析('[镜头] 天上'), /镜头只能是/);
assert.deepStrictEqual(编译('[我] 你好啊'), 编译('[我] 你好啊')); // 同一剧本每次结果一致
{ // 声音里不能有坏数据，也不能爆音
  const b = require('./audio').合成(编译('[我] 你好\n[对方] 在\n[对方] 吗\n[藏头] 2\n[声音] 敲门')); let m = 0, 满 = 0;
  for (let i = 44; i < b.length; i += 2) { const v = Math.abs(b.readInt16LE(i)); m = Math.max(m, v); if (v > 29000) 满++; }
  assert(满 < 40, '爆音采样点：' + 满); assert(m > 1500 && m < 32700, '音量异常：' + m);
}
console.log('测试通过');
