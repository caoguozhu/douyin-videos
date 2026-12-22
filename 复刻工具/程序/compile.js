// 把剧本变成时间轴：什么时刻，发生什么。画面和声音都照这份时间轴来。
const { pinyin } = require('pinyin-pro');
const fs = require('fs'), path = require('path');
const 影子点 = require('./影子点.json');   // 物证照片里杆子底、杆子顶、影子尖的位置，和照片一起渲染出来的

const 节奏 = { 每字阅读: 0.12, 最短阅读: 0.9, 打字: 1, AI每字: 0.05, AI思考: 1.1, 镜头: 0.8, 黑屏: 3 };
// 每个窗口的位置，和鼠标会去的地方。舞台是 1920×1080
const 窗口 = {
  网页: { id: 'bbs', at: [700, 300] }, 聊天: { id: 'chat', at: [1200, 742] }, AI: { id: 'ai', at: [430, 752] },
  分析: { id: 'lab', at: [960, 700] }, 好友: { id: 'add', at: [900, 480] },
  照片: { id: 'photo', at: [880, 500] }, 视频: { id: 'cam', at: [1130, 560] }, 路由器: { id: 'router', at: [900, 640] },
};
const 旧点 = { 确定: [1120, 822], 验证框: [560, 520], 提交: [905, 520], 好友框: [900, 610], 发送: [1690, 826], AI发送: [872, 792], 聊天框: [1180, 752], AI框: [420, 742], 弹窗: [1770, 1300], 刷新: [372, 118], 图片: [1120, 590], 接受: [1290, 585], 关分析: [1826, 98] };
const 说明 = {
  时间: 1, 镜头: 1, 字幕: 1, 对方: 1, 我: 1, 问AI: 1, AI: 1, 关闭聊天: 0, 停: 1, 黑屏: 1, 名字: 1, 系统: 1, 抖动: 0, 我打字: 1, 删字: 0, 工具: 1, 越界: 1,
  帖子: 1, 回帖: 1, 滚动: 1, 上线: 0, 发照片: 1, 看照片: 0, 照片信息: 1, 藏头: 1, 视频: 0, 闪灯: 0, 开门: 0, 断线: 0, 设备: 1, 断电: 0, 声音: 1, 配乐: 1,
  换人: 1, 群聊: 1, 新闻: 1, 空间: 1, 验证页: 1, 填答案: 1, 看图: 1, 三路查: 1, 拆局: 1, 推身高: 1, 加好友: 1, 拦截: 1,
  风格: 1, 对齐: 1, 标题条: 1, 附件: 1, 弹窗: 1, 好友列表: 1, 选中: 1, 查找: 1, 文件夹: 1, 标照片: 1, 相册: 1, 大图: 1, 推近: 1, 问AI框: 1, 清空AI框: 0, 关窗: 1,
  桌面: 1, 查卷宗: 1, 比签名: 1, 看影子: 1, 查资金: 1, 圈出: 1,
};
const 照片表 = { 发卡: 'clip', 银行: 'yard', 雨夜车: 'rain', 老板车: 'boss', 车主车: 'club', 模糊原片: 'rainraw', 居民楼: 'home', 病房: 'ward', 病房倒影: 'ward2', 小票: 'slip', 缴费单: 'bill', 挂件: 'drop', 车内: 'cabin' };
const 锚 = require('./照片点.json');   // 每张照片上，车牌、后视镜等东西在哪
// “录屏”风格的桌面是 1280×720（舞台坐标 ÷1.5），窗口摆法和原来不同，鼠标落点单独列
const 录屏点 = { 确定: [1250, 657], 验证框: [1080, 250], 提交: [1392, 250], 好友框: [1300, 380], 发送: [1500, 746], AI发送: [770, 992], 聊天框: [1080, 690], AI框: [300, 955], 弹窗: [1700, 980], 刷新: [930, 60], 图片: [1080, 420], 接受: [1290, 585], 关分析: [1838, 40] };
const 录屏窗 = { 网页: [1300, 300], 聊天: [1160, 500], AI: [430, 700], 分析: [960, 600], 好友: [1250, 480], 照片: [1300, 400], 列表: [1770, 330], 查找: [1100, 210], 文件夹: [1300, 230] };
const 另窗 = { 列表: 'qq', 查找: 'find', 文件夹: 'dir' };
const 图比 = 名 => { const b = fs.readFileSync(path.join(__dirname, '..', '素材', '图片', 名 + '.jpg')); for (let i = 2; i < b.length;) { const m = b[i + 1], L = b.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC3) return b.readUInt16BE(i + 7) / b.readUInt16BE(i + 5); i += 2 + L; } return 1.5; };
const 声音表 = { 敲门: 'knock', 关窗: 'window', 重音: 'boom' };

function 解码(buf) {
  let s;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch { s = new TextDecoder('gbk').decode(buf); } // 旧版记事本的 ANSI 编码
  return s.replace(/^\uFEFF/, '');
}

function 解析(text) {
  const out = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const m = line.match(/^[\[【](.+?)[\]】]\s*(.*)$/);
    const 出错 = why => { throw new Error(`剧本第 ${i + 1} 行有问题：${why}\n  ${line}`); };
    if (!m) 出错('每行要以 [命令] 开头');
    const [, cmd, arg] = m;
    if (!(cmd in 说明)) 出错(`不认识 [${cmd}]，可用的有：${Object.keys(说明).join('、')}`);
    if (!arg && 说明[cmd]) 出错('后面缺内容');
    if (['停', '滚动', '藏头', '圈出', '对齐'].includes(cmd) && !(Number(arg) >= 0)) 出错(`[${cmd}] 后面要写数字`);
    if (cmd === '时间' && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(arg)) 出错('时间要写成 21:46 这样（英文冒号）');
    if (cmd === '镜头' && !['全景', '房间', 'AI上', '网页全'].includes(arg) && !窗口[arg] && !另窗[arg]) 出错(`镜头只能是：房间、全景、${Object.keys(窗口).join('、')}`);
    if (cmd === '声音' && !声音表[arg]) 出错(`声音只能是：${Object.keys(声音表).join('、')}`);
    if (cmd === '配乐' && !['紧张', '停'].includes(arg)) 出错('配乐只能是：紧张、停');
    out.push({ cmd, arg, n: i + 1 });
  });
  if (!out.length) throw new Error('剧本是空的');
  return out;
}

// 固定种子的随机数：同一个剧本每次生成的结果完全一样
function 随机(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 常用字按拼音归类，给输入法当候选（GB2312 一级字）
const 同音 = {};
{ const d = new TextDecoder('gbk');
  for (let a = 0xB0; a <= 0xD7; a++) for (let b = 0xA1; b <= (a === 0xD7 ? 0xF9 : 0xFE); b++) {
    const c = d.decode(Uint8Array.of(a, b)), p = pinyin(c, { toneType: 'none' }); (同音[p] ||= []).push(c);
  } }

// 真人打字：每个字母间隔不同，词与词之间会停，偶尔按错再退格
function 打字(text, t, rnd, 快 = 1) {
  const steps = [], keys = []; let done = '';
  const 间隔 = (m, s) => 节奏.打字 * 快 * m * Math.exp(s * (rnd() + rnd() + rnd() - 1.5));
  const 按 = k => keys.push([t, k]);
  const 段 = text.match(/[\u4e00-\u9fff]{1,2}|[^\u4e00-\u9fff]/gu) || [];
  const 错在 = [...text].length > 7 ? 1 + Math.floor(rnd() * (段.length - 2)) : -1;
  段.forEach((w, wi) => {
    if (/[\u4e00-\u9fff]/.test(w)) {
      const 音 = pinyin(w, { toneType: 'none', type: 'array' }), 全 = 音.join('');
      const 分 = n => { let o = '', c = 0; 音.forEach((p, i) => { const s = p.slice(0, Math.max(0, n - c)); if (s) o += (i ? "'" : '') + s; c += p.length; }); return o; };
      const 候选 = n => { const 完 = n >= 全.length, 首 = [...w][0], o = 完 ? [w] : []; if (!o.includes(首)) o.push(首); for (const c of 同音[音[0]] || []) if (o.length < 5 && !o.includes(c)) o.push(c); return o; };
      if (wi) t += 间隔(0.13, 0.9);
      for (let n = 1; n <= 全.length; n++) {
        if (wi === 错在 && n === 全.length && n > 1) {
          按('k'); steps.push({ t, text: done, py: 分(n - 1) + 'vgx'[Math.floor(rnd() * 3)], cand: 候选(n - 1).slice(0, 2) }); t += 间隔(0.3, 0.3);
          按('k'); steps.push({ t, text: done, py: 分(n - 1), cand: 候选(n - 1) }); t += 间隔(0.16, 0.3);
        }
        按('k'); steps.push({ t, text: done, py: 分(n), cand: 候选(n) }); t += 间隔(0.082, 0.7);
      }
      t += 间隔(0.07, 0.6); 按('s');
    } else { t += 间隔(0.12, 0.6); 按('k'); }
    done += w; steps.push({ t, text: done });
  });
  return { steps, keys, end: t };
}

const 旁长 = s => s.length * 0.7;
function 编译(text) {
  if (/^\s*[\[【]风格[\]】]\s*老桌面\s*$/m.test(text)) return require('./老桌面编译')(text, { 打字, 随机 });
  const ops = [], rnd = 随机(2008); let t = 0.3, 钟 = { t: 0, s: 21 * 3600 }, 关了 = false, 草稿 = null, 手 = [1000, 620], 前台 = '', 上 = '', 相机有 = false, 照片有 = false, 断了 = false, 我名 = '林建平', 分析前 = '', 对方数 = 0, 验 = null, 录 = false, 点 = 旧点, 找 = null, 草AI = null, 底 = null, 回 = 0; const 晚 = [];
  const add = (type, o = {}) => { const x = { type, t, ...o }; ops.push(x); return x; };
  const 时分秒 = () => { const s = Math.floor(钟.s + t - 钟.t) % 86400; return [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':'); };
  const 阅读 = s => Math.max(节奏.最短阅读, [...s].length * 节奏.每字阅读);
  const 拆 = s => s.split('|').map(x => x.trim());
  // 鼠标：越远走得越久，落点每次略有偏差，路线带一点弧度
  const 移 = (p, 偏 = 5) => {
    const to = [p[0] + (rnd() - 0.5) * 2 * 偏, p[1] + (rnd() - 0.5) * 偏], D = Math.hypot(to[0] - 手[0], to[1] - 手[1]);
    if (D < 14) return;
    const d = 0.2 + 0.105 * Math.log2(1 + D / 30) + rnd() * 0.08;
    add('mouse', { from: 手, to, d, bend: (rnd() - 0.4) * 0.14 }); 手 = to; t += d + 0.06 + rnd() * 0.08;
  };
  const 点击 = btn => { add('click', { btn }); t += 0.12; };
  const 到前台 = id => { if (前台 !== id) { add('raise', { id }); 前台 = id; } };
  let 在房间 = true; const 镜长 = 名 => 录 ? .8 : 名 === '房间' || 在房间 ? 2.4 : 节奏.镜头;   // 从屋里推进屏幕要慢一点
  const 看 = 名 => { if (录 && ['AI上', '网页全', '列表', '查找', '文件夹'].includes(名)) { add('cam', { to: { AI上: 'aitop', 网页全: 'page', ...另窗 }[名], d: .8 }); return; } add('cam', { to: 名 === '房间' ? 'room' : 名 === '全景' ? 'all' : 名 === '角落' ? 'corner' : 窗口[名].id, d: 镜长(名) }); 在房间 = 名 === '房间'; };
  const 输入 = (box, arg) => {
    到前台(box); 移(box === 'chat' ? 点.聊天框 : 点.AI框, 30); if (上 !== '我' && 上 !== '问AI') { 点击(''); t += 0.15; }
    const r = 打字(arg, t, rnd, 录 ? .62 : 1), o = add('type', { box, steps: r.steps, keys: r.keys, end: 1e9 }); t = r.end + 0.12; return o;
  };
  const 发送 = (box, arg) => {
    const o = 输入(box, arg); t += 0.1;
    if (box === 'chat' && 上 === '我') { add('key'); t += 0.05; }           // 连着发的时候直接按回车
    else { 移(box === 'chat' ? 点.发送 : 点.AI发送); 点击(box + 'send'); }
    o.end = t;
  };
  for (const { cmd, arg, n } of 解析(text)) {
    const 错 = w => { throw new Error(`剧本第 ${n} 行有问题：${w}`); };
    if (关了 && ['对方', '我', '名字', '系统', '抖动', '我打字', '删字', '发照片', '藏头', '群聊'].includes(cmd)) 错(`聊天窗口已经关了，后面不能再写 [${cmd}]`);
    if (草稿 && ['我', '我打字', '关闭聊天'].includes(cmd)) 错(`[我打字] 之后要先写 [删字]，才能写 [${cmd}]`);
    if (['闪灯', '开门', '断线'].includes(cmd) && !相机有) 错(`[${cmd}] 前面要先有 [视频]`);
    if (断了 && !['黑屏', '停', '声音'].includes(cmd)) 错('断电之后只能写 [黑屏]、[停]、[声音]');
    底 = null;
    switch (cmd) {
      case '风格': if (arg !== '录屏') 错('风格只能写：录屏'); 录 = true; 点 = 录屏点; t = 0; 到前台('ai'); break;
      case '对齐': { const 到 = Number(arg); if (回 > 到 + 0.3) 晚.push(`第 ${n} 行 [对齐] ${到}：晚了 ${(回 - 到).toFixed(1)} 秒`); if (录 && 上 === '问AI' && 到 - t > .8) add('think', { end: 到, sec: Math.round(到 - t) }); t = Math.max(到, 回); break; }
      case '标题条': { const [text, 秒] = 拆(arg); add('cap', { text, end: t + (Number(秒) || 3) }); break; }
      case '附件': { const [name, size] = 拆(arg); if (!size) 错('要写成 文件名 | 大小'); const d = 0.9; add('drag', { name, end: t + d + 0.15 }); const to = [330, 900]; add('mouse', { from: 手, to, d, bend: -0.08 }); 手 = to; t += d + 0.15; add('file', { name, size }); 到前台('ai'); break; }
      case '弹窗': { const [title, when, body, 图, 秒] = 拆(arg); if (!照片表[图]) 错('没有这张照片'); add('pop', { title, when, body, img: 照片表[图], end: t + (Number(秒) || 3) }); break; }
      case '好友列表': { const a = 拆(arg), 像 = { 男: 'm', 女: 'g', 妈: 'mom', 店: 'shop', 群: 'club', 空: 'none' }, 行 = x => (x || '').split(/[;；]/).map(v => v.trim()).filter(Boolean).map(v => { const [m, p, z] = v.split(/[:：]/); return [m, 像[p] || 'p', z || '']; }); if (a.length < 5) 错('要写成 我名 | 签名 | 好友;… | 群;… | 群成员;…'); add('contacts', { me: a[0], sig: a[1], f: 行(a[2]), g: 行(a[3]), m: a[4].split(/[;；]/).map(v => v.trim()) }); break; }
      case '选中': add('sel', { text: arg }); 移([1740, 300 + rnd() * 60], 10); 点击(''); break;
      case '查找': { 找 = add('find', { no: arg, hit: 1e9, end: 1e9 }); t += 0.9; 移([1100, 218], 8); 点击(''); const r = 打字(arg, t + 0.1, rnd, 录 ? .62 : 1); add('type', { box: 'find', steps: r.steps, keys: r.keys, end: r.end + 0.5 }); t = r.end + 0.3; 移([1385, 218], 6); 点击(''); 找.hit = t + 0.2; t += 1; break; }
      case '文件夹': { const [name, ...files] = 拆(arg); if (!files.length) 错('要写成 文件夹名 | 文件 | 文件…'); add('dir', { name, files, s1: 2.6, s2: 3.6, s3: 5.2, s4: 8 }); 到前台('dir'); 看('文件夹'); break; }
      case '标照片': { const [图, ...标] = 拆(arg), P = 锚[图], 片 = ops.filter(o => o.type === 'pic').at(-1); if (!P) 错(`能标的照片：${Object.keys(锚).join('、')}`); if (!片) 错('前面要先有 [发照片]'); add('mark', { 片, tags: 标.map(x => { const m = x.match(/^(.+?)[=＝](.+)$/); if (!m || !P[m[1]]) 错(`要写成 位置=说明，能标：${Object.keys(P).join('、')}`); return [m[2], ...P[m[1]]]; }) }); break; }
      case '相册': { const [who, body, ...图] = 拆(arg); add('page', { k: 'album', title: who, body, pics: 图.map(v => { const [m, p] = v.split(/[=＝]/); if (!照片表[p] && !/^#/.test(p || '')) 错('要写成 名字=照片'); return [m, 照片表[p] || p]; }), top: who + '的空间', url: 'http://zone.lingang.local/u/30774/album' }); 到前台('bbs'); break; }
      case '大图': { const [图, title, from] = 拆(arg); if (!照片表[图]) 错('没有这张照片'); add('page', { k: 'view', img: 照片表[图], body: title, from, top: '相册', url: 'http://zone.lingang.local/u/30774/album/12' }); 到前台('bbs'); break; }
      case '问AI框': 草AI = 输入('ai', arg); break;
      case '清空AI框': { if (!草AI) 错('前面要先有 [问AI框]'); const 字 = [...草AI.steps.at(-1).text]; for (let i = 字.length - 1; i >= 0; i--) { t += 0.07 + rnd() * 0.04; 草AI.steps.push({ t, text: 字.slice(0, i).join('') }); 草AI.keys.push([t, 'k']); } t += 0.3; 草AI.end = t; 草AI = null; 上 = '清'; break; }
      case '关窗': for (const v of arg.split(/\s+/)) { const id = { ...另窗, 网页: 'bbs', 聊天: 'chat', 照片: 'photo' }[v]; if (!id) 错('能关的：网页 聊天 照片 文件夹'); add('close', { id }); if (前台 === id) 前台 = ''; } break;
      case '推近': { const v = 拆(arg).map(Number); if (v.length !== 3 || v.some(x => !(x > 0))) 错('要写成 横 | 竖 | 倍数'); add('cam', { to: v, d: .7 }); break; }
      case '时间': { const [h, m] = arg.split(':').map(Number); 钟 = { t, s: h * 3600 + m * 60 }; add('clock', { s: 钟.s }); break; }
      case '名字': { const [text, 像] = 拆(arg); add('name', { text, av: 像 === '男' ? 'm' : 'g' }); break; }
      case '换人': { const [text, 像, 签] = 拆(arg), 图 = { 男: 'm', 女: 'g', 妈: 'mom', 店: 'shop', 群: 'club', 空: 'none' }; if (像 && !图[像]) 错(`头像只能是：${Object.keys(图).join('、')}`); add('who', { text, av: 图[像] || 'p', sig: 签 }); 关了 = false; 到前台('chat'); break; }
      case '群聊': { const [who, text] = 拆(arg); if (!text) 错('要写成 谁 | 说了什么'); 到前台('chat'); t += 0.5; add('chat', { who: '对方', by: who, text, time: 时分秒() }); 对方数++; 底 = t + .2; t += 录 ? 阅读(text) * .55 : 阅读(text); break; }
      case '新闻': { const [title, from, body, 图] = 拆(arg); if (图 && !照片表[图]) 错('没有这张照片'); add('page', { k: 'news', title, from, body, img: 照片表[图], top: '本地新闻', url: 'http://news.lingang.local/2012/1217/' }); 到前台('bbs'); break; }
      case '空间': { const [who, body, 图, when, via] = 拆(arg); if (!照片表[图]) 错('没有这张照片'); add('page', { k: 'zone', title: who, body, img: 照片表[图], from: when, via, top: who + '的空间', url: 'http://zone.lingang.local/u/30774/' }); 到前台('bbs'); break; }
      case '验证页': { const [q, 秒] = 拆(arg); if (!(Number(秒) > 0)) 错('要写成 问题 | 180'); 验 = add('page', { k: 'quiz', title: q, from: Number(秒), top: '身份验证', url: 'http://verify.lingang.local/q/1218', end: 1e9, left: 5, ans: null, ok: 1e9 }); 到前台('bbs'); break; }
      case '填答案': {
        if (!验) 错('[填答案] 前面要先有 [验证页]'); const [a, 剩] = 拆(arg); if (!(Number(剩) > 0)) 错('要写成 答案 | 剩几秒'); 到前台('bbs'); 看('网页'); t += 0.6; 移(点.验证框, 12); 点击('');
        const r = 打字(a, t + 0.1, rnd, 录 ? .62 : 1); add('type', { box: 'quiz', steps: r.steps, keys: r.keys, end: 1e9 }); t = r.end + 0.2; 移(点.提交, 8); 点击('quiz'); 验.end = t; 验.left = Number(剩); 验.ok = t + 0.5; add('pass', { at: t + 0.5 }); t += 2.2; break;
      }
      case '加好友': { const [号, 话] = 拆(arg); if (!话) 错('要写成 号码 | 验证信息'); add('add', { no: 号 }); 到前台('add'); 看('好友'); t += 1.6; 移(点.好友框, 12); 点击(''); const r = 打字(话, t + 0.15, rnd, 录 ? .62 : 1); add('type', { box: 'add', steps: r.steps, keys: r.keys, end: 1e9 }); t = r.end + 0.5; 移(点.确定, 6); t += 0.35; break; }
      case '拦截': { const [a, b, c] = 拆(arg); add('block', { a, b: b || '', c: c || '' }); t += 3.4; add('close', { id: 'add' }); add('close', { id: 'chat' }); if (找) 找.end = t; 关了 = true; if (前台 === 'add' || 前台 === 'chat') 前台 = ''; t += 0.6; break; }
      case '看图': case '三路查': case '拆局': case '推身高': {
        const a = 拆(arg); let o, dur;
        if (cmd === '看图') {
          const 图 = 照片表[a[1]], P = 锚[a[1]]; if (!图 || !P) 错(`能分析的照片：${Object.keys(锚).join('、')}`); const 标 = [], 旁 = [];
          for (const x of a.slice(2)) { const m = x.match(/^(.+?)[=＝](.+)$/); if (!m) 错('标注要写成 位置=说明'); if (m[1] === '旁') 旁.push(m[2]); else { if (!P[m[1]]) 错(`这张照片能标：${Object.keys(P).join('、')}`); 标.push([m[2], ...P[m[1]]]); } }
          o = { k: 'photo', img: 图, raw: a[1] === '雨夜车' ? 'glare' : a[1] === '病房倒影' ? 'ward' : '', tags: 标, side: 旁, title: 'AI 助手 - ' + a[0] }; dur = 3 + 标.length * 1.15 + 旁.length * 0.7;
        }
        if (cmd === '三路查') { if (a.length !== 5) 错('要写成 一路 | 二路 | 三路 | 找到什么 | 说明'); o = { k: 'three', a, title: 'AI 助手 - 三路同时查' }; dur = 9.6; }
        if (cmd === '拆局') { if (a.length !== 8) 错('要写两列，每列一个标题加三句，共 8 段'); o = { k: 'trap', a, title: 'AI 助手 - 这是个局' }; dur = 9.5; }
        if (cmd === '推身高') { const [甲, 高1, 高2] = a; if (!(高1 > 0 && 高2 > 0)) 错('要写成 名字 | 182 | 171'); o = { k: 'tall', name: 甲, a: +高1, b: +高2, title: 'AI 助手 - 坐高反推身高' }; dur = 8.4; }
        if (录 && cmd === '看图') {   // 参考片里标注一个一个出，镜头跟着推过去
          const 步 = o.step = a[1] === '雨夜车' ? 2.3 : 1.9, s0 = o.raw ? 2.6 : .7, 比 = 图比(o.img), pw = o.side.length ? 830 : Math.min(1130, 596 * 比), ph = Math.min(600, pw / 比), px = o.side.length ? 20 : (1174 - pw) / 2, py = (636 - ph) / 2;
          dur = s0 + o.tags.length * 步 + 旁长(o.side) + 1.2; o.tags.forEach((g, i) => { ops.push({ type: 'cam', t: t + s0 + i * 步 - .3, to: [53 + px + g[1] * pw, 43 + py + g[2] * ph, 1.75], d: .7 }); });
          if (o.side.length) ops.push({ type: 'cam', t: t + s0 + o.tags.length * 步, to: 'lab', d: .7 });
        }
        if (录 && cmd !== '看图') {   // 字小，先一栏一栏推近，再退回全貌
          o.rate = { three: 1.1, trap: 1.4, tall: 1.9 }[o.k]; dur /= o.rate;
          const 推 = { three: [[.3, 300, 215, 1.9], [2, 640, 215, 1.9], [3.8, 980, 215, 1.9], [5.6]], trap: [[.4, 350, 240, 1.75], [4.6, 930, 240, 1.75], [8]], tall: [] }[o.k];
          for (const [d, x, y, z] of 推) ops.push({ type: 'cam', t: t + d / o.rate + .02, to: x ? [x, y, z] : 'lab', d: .7 });
        }
        if (前台 !== 'lab') 分析前 = 前台; add('lab', { ...o, dur }); 前台 = 'lab'; add('raise', { id: 'lab' }); 看('分析'); t += dur + 1; break;
      }
      case '桌面': add('icons', { names: 拆(arg) }); break;
      case '停': t += Number(arg); break;
      case '声音': add('sound', { id: 声音表[arg] }); t += 0.9; break;
      case '配乐': add('music', { on: arg === '紧张' }); break;
      case '镜头': {
        if (前台 === 'lab' && arg !== '分析' && 窗口[arg]) { 移(点.关分析, 4); 点击(''); add('close', { id: 'lab' }); 前台 = 分析前; }
        const 久 = 镜长(arg); 看(arg); if (arg === '全景' || arg === '房间') { t += 久; break; }
        if (录 && !窗口[arg]) { t += 久; break; }
        const w = 录 ? { id: 窗口[arg].id, at: 录屏窗[arg] || 窗口[arg].at } : 窗口[arg]; if (前台 !== w.id) { t += 0.15; 移(w.at, 40); 点击(''); 到前台(w.id); t += 0.35; } else t += 久; break;
      }
      case '字幕': { const d = 阅读(arg) + (录 ? 1.4 : 0.7); add('sub', { text: arg, end: t + d }); t += 录 ? 0.3 : d; break; }   // 录屏时字幕压在画面上，剧情不停
      case '黑屏': { const d = Math.max(节奏.黑屏, 阅读(arg) + 1.2); add('black', { text: arg, end: t + d }); t += d; break; }
      case '帖子': { const [title, who, body, pic] = 拆(arg); add('post', { title, who, body: body || '', pic: !!pic }); 到前台('bbs'); break; }
      case '滚动': 移([760, 560], 30); add('scroll', { by: Number(arg) }); t += 1.1; break;
      case '回帖': {
        const [who, body] = 拆(arg); 移(点.刷新); 点击('refresh'); add('reload', { end: t + 0.55 }); t += 0.55; add('cam', { to: 'bbs2', d: 节奏.镜头 });
        add('reply', { who, body, time: 时分秒().slice(0, 5) }); t += 0.35 + 阅读(body); break;
      }
      case '上线': 看('角落'); t += 0.5; add('toast', { end: t + 3.2 }); t += 1.7; 移(点.弹窗, 20); t += 0.2; 点击(''); ops.filter(o => o.type === 'toast').at(-1).end = t; add('sys', { text: '对方已上线' }); 到前台('chat'); t += 0.15; 看('聊天'); t += 节奏.镜头; break;
      case '系统': t += 0.4; add('sys', { text: arg }); t += 1.2; break;
      case '对方': {
        到前台('chat'); t += 0.35; const 写 = 录 ? 0.7 : Math.min(2.4, 0.7 + [...arg].length * 0.07) * (0.85 + rnd() * 0.3);
        add('typing', { end: t + 写 }); t += 写; add('chat', { who: '对方', text: arg, time: 时分秒() }); 对方数++; 底 = t + .3; t += 阅读(arg); break;
      }
      case '我': 发送('chat', arg); add('chat', { who: '我', text: arg, time: 时分秒() }); t += 0.5; break;
      case '我打字': 草稿 = 输入('chat', arg); 移(点.发送); t += 0.25; break;
      case '删字': if (!草稿) 错('[删字] 前面要先有 [我打字]'); 草稿.end = t; 草稿 = null; add('erase'); t += 0.5; break;
      case '发照片': 到前台('chat'); { const [text, 图, 谁] = 拆(arg); if (图 && !照片表[图]) 错(`照片只能是：${Object.keys(照片表).join('、')}`); if (!录) { add('typing', { end: t + 1.1 }); t += 1.1; } add('pic', { text, by: 谁, img: 照片表[图] || 'clip', time: 时分秒() }); } 底 = t + .3; t += 1.1; break;
      case '看照片': 移(点.图片, 12); 点击(''); t += 0.02; 点击(''); 到前台('photo'); 照片有 = true; add('load'); t += 0.1; 看('照片'); t += 1.7; break;
      case '照片信息': if (!照片有) 错('[照片信息] 前面要先有 [看照片]'); 移([1150, 420], 20); 点击(''); add('info', { rows: 拆(arg) }); t += 1.0 + 拆(arg).length * 0.35; break;
      case '抖动': t += 0.3; add('shake', { end: t + 0.65 }); t += 1.1; break;
      case '问AI': 发送('ai', arg); add('aiuser', { text: arg }); t += 0.45; break;
      case 'AI': {
        if (录 ? 上 === '问AI' : 上 !== 'AI') { const d = 节奏.AI思考 * (录 ? .7 : 1) * (0.8 + rnd() * 0.6); add('think', { end: t + d }); t += d; } else t += 0.25;
        const 总 = [...arg.replace(/\*\*/g, '')].length, ch = []; let c = 0;   // 一小段一小段地冒，快慢不匀
        const a = add('ai', { text: arg, ch });
        while (c < 总) { const k = 1 + Math.floor(rnd() * 4); c = Math.min(总, c + k); ch.push([t, c]); t += k * 节奏.AI每字 * (录 ? .52 : 1) * (0.45 + rnd() * 1.1) + (rnd() < 0.07 ? 0.16 : 0); }
        a.end = t; 底 = t + .2; t += 录 ? 0.3 : 0.45 + 总 * 0.035; break;
      }
      case '工具': case '越界': { const [title, c, res] = 拆(arg); add('tool', { title, cmd: c || '', res: res || '', calm: cmd === '工具' }); t += 1.7; break; }
      case '关闭聊天': { const [title, c, res] = 拆(arg); add('close', { id: 'chat' }); 关了 = true; if (前台 === 'chat') 前台 = ''; 到前台('ai'); if (title) add('tool', { title, cmd: c || '', res: res || '' }); t += 1.6; break; }
      case '藏头': { const k = Number(arg), o = add('acro', { n: k, hot: t + 1.3 }); t = o.hot; for (let i = 0; i < k; i++) { add('beat', { k: i }); t += 0.55; } t += 1.6; o.end = t; t += 0.6; break; }
      case '视频': 到前台('chat'); add('invite', { end: 1e9 }); t += 1.3; 移(点.接受); 点击('accept'); ops.filter(o => o.type === 'invite').at(-1).end = t; add('call'); 相机有 = true; 到前台('cam'); t += 0.1; 看('视频'); t += 3.4; break;
      case '闪灯': add('flicker', { end: t + 1.3 }); t += 1.5; break;
      case '开门': add('flicker', { end: t + 1.3 }); t += 0.7; add('door'); t += 2.6; break;
      case '断线': add('drop'); t += 1.2; break;
      case '设备': add('devices', { rows: arg.split(';').map(拆) }); 到前台('router'); t += 0.1; 看('路由器'); t += 节奏.镜头 + 0.4; break;
      case '查卷宗': case '比签名': case '看影子': case '查资金': {
        const a = 拆(arg), 数 = (v, 名) => { const k = Number(v); if (!(k > 0 && Number.isInteger(k))) 错(`${名}要写整数`); return k; }; let o, dur;
        if (cmd === '查卷宗') { const n = 数(a[0], '页数'), m = 数(a[1], '有问题的张数'); if (n > 1386 || m > n) 错('页数最多 1386，有问题的不能比总数多'); if (a[2]) 我名 = a[2]; const bad = []; while (bad.length < m) { const i = Math.floor((0.06 + rnd() * 0.93) * n); if (!bad.includes(i)) bad.push(i); } o = { k: 'vault', n, m, bad, name: 我名, sec: 数(a[3] || '41', '秒数'), title: `AI 助手 - 正在读卷宗（${n} 页）` }; dur = 10; }
        if (cmd === '比签名') { 我名 = a[0]; const n = 数(a[1], '张数'); if (n > 24) 错('签名最多 24 张'); o = { k: 'sigs', name: a[0], n, title: 'AI 助手 - 签名比对' }; dur = 6.6; }
        if (cmd === '看影子') { if (!a.every(x => /^\d\d:\d\d$/.test(x)) || a.length !== 2 || a[0] >= a[1]) 错('要写成 09:10 | 16:20，前面早、后面晚'); o = { k: 'sun', a: a[0], b: a[1], pt: 影子点, title: 'AI 助手 - 影子推算时间' }; dur = 7.4; }
        if (cmd === '查资金') { const n = 数(a[1], '账户数'), 总 = parseFloat(a[0]) * 1e4; if (n < 2 || n > 14 || !(总 > 0)) 错('要写成 87万 | 11 | 户主，账户 2 到 14 个'); const w = Array.from({ length: n }, () => 0.5 + rnd()), 和 = w.reduce((x, y) => x + y), amt = w.map(x => Math.round(总 * x / 和 / 100) * 100); amt[0] += 总 - amt.reduce((x, y) => x + y); o = { k: 'flow', sum: a[0], n, name: a[2], amt, title: 'AI 助手 - 资金流向' }; dur = 7.6; }
        if (前台 !== 'lab') 分析前 = 前台; add('lab', { ...o, dur }); 前台 = 'lab'; add('raise', { id: 'lab' }); 看('分析'); t += dur + 1; break;
      }
      case '圈出': { const k = Number(arg); if (!(k >= 1 && k <= 对方数)) 错(`对方到这里一共说了 ${对方数} 句`); 到前台('chat'); const o = add('ring', { n: k }); t += 4.2; o.end = t; break; }
      case '断电': add('off'); 断了 = true; t += 2.2; break;
    }
    回 = 底 ?? t; 上 = cmd;
  }
  ops.forEach((o, i) => { o.i = i; }); ops.sort((a, b) => a.t - b.t || a.i - b.i);
  for (const o of ops) if (o.片) { o.pic = o.片.i; delete o.片; }
  return { ops, total: t + 0.6, style: 录 ? '录屏' : '', late: 晚 };
}
module.exports = { 编译, 解析, 解码 };
