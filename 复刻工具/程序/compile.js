// 把剧本文字变成时间轴。所有节奏参数都集中在“节奏”里，想快想慢改这里。
const { pinyin } = require('pinyin-pro');

const 节奏 = {
  每字阅读: 0.13, 最短阅读: 1.0, 打字每词: 0.26, 发送前停顿: 0.35,
  AI思考: 0.9, AI每字: 0.055, AI段后: 0.7, 镜头: 0.7, 黑屏: 3.2,
};
const 命令 = ['时间', '镜头', '字幕', '对方', '我', '问AI', 'AI', '关闭聊天', '停', '黑屏',
  '名字', '系统', '抖动', '我打字', '删字', '工具', '越界', '藏头'];
const 可空 = ['关闭聊天', '抖动', '删字'];
const 要聊天窗口 = ['对方', '我', '名字', '系统', '抖动', '我打字', '删字'];
const 鼠标 = {
  chat: { input: [1180, 735], send: [1690, 813] },
  ai: { input: [420, 745], send: [872, 790] },
};
const 阅读 = s => Math.max(节奏.最短阅读, [...s].length * 节奏.每字阅读);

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
    if (!命令.includes(cmd)) 出错(`不认识 [${cmd}]，可用的有：${命令.join('、')}`);
    if (!arg && !可空.includes(cmd)) 出错('后面缺内容');
    if (cmd === '停' && !(Number(arg) >= 0)) 出错('[停] 后面要写秒数，比如 1.5');
    if (cmd === '时间' && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(arg)) 出错('时间要写成 21:46 这样（英文冒号）');
    if (cmd === '镜头' && !['聊天', 'AI', '全景'].includes(arg)) 出错('镜头只能是：聊天、AI、全景');
    out.push({ cmd, arg });
  });
  if (!out.length) throw new Error('剧本是空的');
  return out;
}

// 模拟输入法：两个汉字一组，先逐个冒出拼音，再上屏
function 打字(text, t) {
  const steps = []; let done = '';
  for (const w of text.match(/[\u4e00-\u9fff]{1,2}|[^\u4e00-\u9fff]/gu) || []) {
    if (/[\u4e00-\u9fff]/.test(w)) {
      const py = pinyin(w, { toneType: 'none', type: 'array' }).join("'");
      const n = 3;
      for (let k = 1; k <= n; k++) {
        steps.push({ t, text: done, py: py.slice(0, Math.ceil(py.length * k / n)), cand: w });
        t += 节奏.打字每词 / n;
      }
    } else t += 0.08;
    done += w;
    steps.push({ t, text: done });
  }
  return { steps, end: t };
}

function 编译(text) {
  const ops = []; let t = 0.6, clock = { t: 0, s: 21 * 3600 }, closed = false, 草稿 = null;
  const add = (type, o = {}) => ops.push({ type, t, ...o });
  const hhmmss = () => {
    const s = Math.floor(clock.s + t - clock.t) % 86400;
    return [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
  };
  const 输入并发送 = (box, arg) => {
    add('mouse', { to: 鼠标[box].input }); t += 0.35;
    const r = 打字(arg, t);
    add('type', { box, steps: r.steps, end: r.end + 节奏.发送前停顿 });
    t = r.end; add('mouse', { to: 鼠标[box].send });
    t += 节奏.发送前停顿; add('send');
  };
  let 上一条 = '';
  for (const { cmd, arg } of 解析(text)) {
    if (closed && 要聊天窗口.includes(cmd)) throw new Error(`聊天窗口已经关了，后面不能再写 [${cmd}]`);
    if (草稿 && ['我', '我打字', '关闭聊天'].includes(cmd)) throw new Error(`[我打字] 之后要先写 [删字]，才能写 [${cmd}]`);
    switch (cmd) {
      case '名字': add('name', { text: arg }); break;
      case '系统': t += 0.4; add('sys', { text: arg }); t += 1.2; break;
      case '抖动': t += 0.3; add('shake', { end: t + 0.7 }); t += 1.2; break;
      case '我打字': {
        add('mouse', { to: 鼠标.chat.input }); t += 0.35;
        const r = 打字(arg, t);
        草稿 = { type: 'type', t, box: 'chat', steps: r.steps, end: 1e9 };
        ops.push(草稿); t = r.end; add('mouse', { to: 鼠标.chat.send }); t += 0.5; break;
      }
      case '删字':
        if (!草稿) throw new Error('[删字] 前面要先有 [我打字]');
        草稿.end = t; 草稿 = null; add('erase'); t += 0.4; break;
      case '工具': case '越界': {
        const [title, c, res] = arg.split('|').map(s => s.trim());
        add('tool', { title, cmd: c || '', res: res || '', calm: cmd === '工具' }); t += 1.8; break;
      }
      case '藏头': {
        const lines = arg.split('|').map(s => s.trim()).filter(Boolean);
        const 亮 = t + lines.length * 0.35 + 0.6;
        add('acro', { lines, hot: 亮 });
        t = 亮; lines.forEach(() => { add('beat'); t += 0.5; }); t += 0.8; break;
      }
      case '时间': { const [h, m] = arg.split(':').map(Number); clock = { t, s: h * 3600 + m * 60 }; add('clock', { s: clock.s }); break; }
      case '镜头': add('cam', { to: arg, d: 节奏.镜头 }); t += 节奏.镜头 + 0.1; break;
      case '字幕': { const d = 阅读(arg) + 0.4; add('sub', { text: arg, end: t + d }); t += d; break; }
      case '停': t += Number(arg); break;
      case '黑屏': add('black', { text: arg, end: t + 节奏.黑屏 }); t += 节奏.黑屏; break;
      case '对方': t += 0.5; add('chat', { who: '对方', text: arg, time: hhmmss() }); t += 阅读(arg); break;
      case '我': 输入并发送('chat', arg); add('chat', { who: '我', text: arg, time: hhmmss() }); t += 0.6; break;
      case '问AI': 输入并发送('ai', arg); add('aiuser', { text: arg }); t += 0.5; break;
      case 'AI': {
        if (上一条 !== 'AI') { add('think', { end: t + 节奏.AI思考 }); t += 节奏.AI思考; }
        const n = [...arg.replace(/\*\*/g, '')].length;
        add('ai', { text: arg, end: t + n * 节奏.AI每字 }); t += n * 节奏.AI每字 + 节奏.AI段后; break;
      }
      case '关闭聊天': {
        const [title, cmdline, res] = arg.split('|').map(s => s.trim());
        add('close'); closed = true;
        if (title) add('tool', { title, cmd: cmdline || '', res: res || '' });
        t += 1.6; break;
      }
    }
    上一条 = cmd;
  }
  return { ops, total: t + 0.4 };
}
module.exports = { 编译, 解析, 解码 };
