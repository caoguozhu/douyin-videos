// 把剧本变成时间轴：什么时刻，发生什么。画面和声音都照这份时间轴来。
const { pinyin } = require('pinyin-pro');

const 节奏 = { 每字阅读: 0.12, 最短阅读: 0.9, 打字: 1, AI每字: 0.05, AI思考: 1.1, 镜头: 0.8, 黑屏: 3 };
// 每个窗口的位置，和鼠标会去的地方。舞台是 1920×1080
const 窗口 = {
  网页: { id: 'bbs', at: [700, 300] }, 聊天: { id: 'chat', at: [1200, 742] }, AI: { id: 'ai', at: [430, 752] },
  照片: { id: 'photo', at: [880, 500] }, 视频: { id: 'cam', at: [1130, 560] }, 路由器: { id: 'router', at: [900, 640] },
};
const 点 = { 发送: [1690, 826], AI发送: [872, 792], 聊天框: [1180, 752], AI框: [420, 742], 弹窗: [1770, 940], 刷新: [372, 118], 图片: [1120, 590], 接受: [1290, 585] };
const 说明 = {
  时间: 1, 镜头: 1, 字幕: 1, 对方: 1, 我: 1, 问AI: 1, AI: 1, 关闭聊天: 0, 停: 1, 黑屏: 1, 名字: 1, 系统: 1, 抖动: 0, 我打字: 1, 删字: 0, 工具: 1, 越界: 1,
  帖子: 1, 回帖: 1, 滚动: 1, 上线: 0, 发照片: 1, 看照片: 0, 照片信息: 1, 藏头: 1, 视频: 0, 闪灯: 0, 开门: 0, 断线: 0, 设备: 1, 断电: 0, 声音: 1, 配乐: 1,
};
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
    if (['停', '滚动', '藏头'].includes(cmd) && !(Number(arg) >= 0)) 出错(`[${cmd}] 后面要写数字`);
    if (cmd === '时间' && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(arg)) 出错('时间要写成 21:46 这样（英文冒号）');
    if (cmd === '镜头' && arg !== '全景' && !窗口[arg]) 出错(`镜头只能是：全景、${Object.keys(窗口).join('、')}`);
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
function 打字(text, t, rnd) {
  const steps = [], keys = []; let done = '';
  const 间隔 = (m, s) => 节奏.打字 * m * Math.exp(s * (rnd() + rnd() + rnd() - 1.5));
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

function 编译(text) {
  const ops = [], rnd = 随机(2008); let t = 0.3, 钟 = { t: 0, s: 21 * 3600 }, 关了 = false, 草稿 = null, 手 = [1000, 620], 前台 = '', 上 = '', 相机有 = false, 照片有 = false, 断了 = false;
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
  const 看 = 名 => { add('cam', { to: 名 === '全景' ? 'all' : 名 === '角落' ? 'corner' : 窗口[名].id, d: 节奏.镜头 }); };
  const 输入 = (box, arg) => {
    到前台(box); 移(box === 'chat' ? 点.聊天框 : 点.AI框, 30); if (上 !== '我' && 上 !== '问AI') { 点击(''); t += 0.15; }
    const r = 打字(arg, t, rnd), o = add('type', { box, steps: r.steps, keys: r.keys, end: 1e9 }); t = r.end + 0.12; return o;
  };
  const 发送 = (box, arg) => {
    const o = 输入(box, arg); t += 0.1;
    if (box === 'chat' && 上 === '我') { add('key'); t += 0.05; }           // 连着发的时候直接按回车
    else { 移(box === 'chat' ? 点.发送 : 点.AI发送); 点击(box + 'send'); }
    o.end = t;
  };
  for (const { cmd, arg, n } of 解析(text)) {
    const 错 = w => { throw new Error(`剧本第 ${n} 行有问题：${w}`); };
    if (关了 && ['对方', '我', '名字', '系统', '抖动', '我打字', '删字', '发照片', '藏头'].includes(cmd)) 错(`聊天窗口已经关了，后面不能再写 [${cmd}]`);
    if (草稿 && ['我', '我打字', '关闭聊天'].includes(cmd)) 错(`[我打字] 之后要先写 [删字]，才能写 [${cmd}]`);
    if (['闪灯', '开门', '断线'].includes(cmd) && !相机有) 错(`[${cmd}] 前面要先有 [视频]`);
    if (断了 && !['黑屏', '停', '声音'].includes(cmd)) 错('断电之后只能写 [黑屏]、[停]、[声音]');
    switch (cmd) {
      case '时间': { const [h, m] = arg.split(':').map(Number); 钟 = { t, s: h * 3600 + m * 60 }; add('clock', { s: 钟.s }); break; }
      case '名字': add('name', { text: arg }); break;
      case '停': t += Number(arg); break;
      case '声音': add('sound', { id: 声音表[arg] }); t += 0.9; break;
      case '配乐': add('music', { on: arg === '紧张' }); break;
      case '镜头': {
        看(arg); if (arg === '全景') { t += 节奏.镜头; break; }
        const w = 窗口[arg]; if (前台 !== w.id) { t += 0.15; 移(w.at, 40); 点击(''); 到前台(w.id); t += 0.35; } else t += 节奏.镜头; break;
      }
      case '字幕': { const d = 阅读(arg) + 0.7; add('sub', { text: arg, end: t + d }); t += d; break; }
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
        到前台('chat'); t += 0.35; const 写 = Math.min(2.4, 0.7 + [...arg].length * 0.07) * (0.85 + rnd() * 0.3);
        add('typing', { end: t + 写 }); t += 写; add('chat', { who: '对方', text: arg, time: 时分秒() }); t += 阅读(arg); break;
      }
      case '我': 发送('chat', arg); add('chat', { who: '我', text: arg, time: 时分秒() }); t += 0.5; break;
      case '我打字': 草稿 = 输入('chat', arg); 移(点.发送); t += 0.25; break;
      case '删字': if (!草稿) 错('[删字] 前面要先有 [我打字]'); 草稿.end = t; 草稿 = null; add('erase'); t += 0.5; break;
      case '发照片': 到前台('chat'); add('typing', { end: t + 1.1 }); t += 1.1; add('pic', { text: arg, time: 时分秒() }); t += 1.1; break;
      case '看照片': 移(点.图片, 12); 点击(''); t += 0.02; 点击(''); 到前台('photo'); 照片有 = true; add('load'); t += 0.1; 看('照片'); t += 1.7; break;
      case '照片信息': if (!照片有) 错('[照片信息] 前面要先有 [看照片]'); 移([1150, 420], 20); 点击(''); add('info', { rows: 拆(arg) }); t += 1.0 + 拆(arg).length * 0.35; break;
      case '抖动': t += 0.3; add('shake', { end: t + 0.65 }); t += 1.1; break;
      case '问AI': 发送('ai', arg); add('aiuser', { text: arg }); t += 0.45; break;
      case 'AI': {
        if (上 !== 'AI') { const d = 节奏.AI思考 * (0.8 + rnd() * 0.6); add('think', { end: t + d }); t += d; } else t += 0.25;
        const 总 = [...arg.replace(/\*\*/g, '')].length, ch = []; let c = 0;   // 一小段一小段地冒，快慢不匀
        const a = add('ai', { text: arg, ch });
        while (c < 总) { const k = 1 + Math.floor(rnd() * 4); c = Math.min(总, c + k); ch.push([t, c]); t += k * 节奏.AI每字 * (0.45 + rnd() * 1.1) + (rnd() < 0.07 ? 0.16 : 0); }
        a.end = t; t += 0.45 + 总 * 0.035; break;
      }
      case '工具': case '越界': { const [title, c, res] = 拆(arg); add('tool', { title, cmd: c || '', res: res || '', calm: cmd === '工具' }); t += 1.7; break; }
      case '关闭聊天': { const [title, c, res] = 拆(arg); add('close', { id: 'chat' }); 关了 = true; if (前台 === 'chat') 前台 = ''; 到前台('ai'); if (title) add('tool', { title, cmd: c || '', res: res || '' }); t += 1.6; break; }
      case '藏头': { const k = Number(arg), o = add('acro', { n: k, hot: t + 1.3 }); t = o.hot; for (let i = 0; i < k; i++) { add('beat', { k: i }); t += 0.55; } t += 1.6; o.end = t; t += 0.6; break; }
      case '视频': 到前台('chat'); add('invite', { end: 1e9 }); t += 1.3; 移(点.接受); 点击('accept'); ops.filter(o => o.type === 'invite').at(-1).end = t; add('call'); 相机有 = true; 到前台('cam'); t += 0.1; 看('视频'); t += 3.4; break;
      case '闪灯': add('flicker', { end: t + 1.3 }); t += 1.5; break;
      case '开门': add('flicker', { end: t + 1.3 }); t += 0.7; add('door'); t += 2.6; break;
      case '断线': add('drop'); t += 1.2; break;
      case '设备': add('devices', { rows: arg.split(';').map(拆) }); 到前台('router'); t += 0.1; 看('路由器'); t += 节奏.镜头 + 0.4; break;
      case '断电': add('off'); 断了 = true; t += 2.2; break;
    }
    上 = cmd;
  }
  ops.forEach((o, i) => { o.i = i; }); ops.sort((a, b) => a.t - b.t || a.i - b.i);
  return { ops, total: t + 0.6 };
}
module.exports = { 编译, 解析, 解码 };
