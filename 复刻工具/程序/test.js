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
