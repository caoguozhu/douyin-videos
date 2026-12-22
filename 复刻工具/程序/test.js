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
assert.strictEqual(解析('\n# 备注\n【我】 好')[0].arg, '好');
assert.strictEqual(解码(Buffer.from([0xc4, 0xe3])), '你');
assert.strictEqual(解码(Buffer.from('\uFEFF你')), '你');
console.log('测试通过');
