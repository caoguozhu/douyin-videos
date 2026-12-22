// “老桌面”风格的剧本 → 时间轴。镜头固定，靠开关窗口讲故事；字幕按字数停留
const 说明 = { 风格: 1, 字幕: 1, 停: 1, 对齐: 1, 重音: 0, 配乐: 1, 声音: 1, 黑屏: 0, 标题: 1, 拨号: 1, 新桌面: 1, 问AI: 1, AI: 1, 文件: 1, 引文: 1, 运行: 0, 穿越: 1, 看日期: 0,
  上线: 1, 对方: 1, 我: 1, 对方发图: 1, 看图: 1, 指: 1, 图注: 1, 打电话: 1, 案卷: 1, 倒计时: 1, 比对: 1, 倒影: 1, 正在输入: 1, 关: 1,
  等到: 1, 摄像头: 1, 门缝: 1, 圈好友: 0, 收圈: 0, 摄像头图标: 0, 对方看到: 1, AI大: 0, AI小: 0, 发短信: 1, 短信: 1, 短信输入: 1, 短信图: 1, 证据: 1, 旧文件: 1, 文件夹: 0, 选中: 1, 删除框: 1, 删掉: 0,
  鼠标: 1, 抢鼠标: 1, 拔网线: 0, 来电: 1, 接通: 1, 通话到: 1, 对照: 1, 挂断: 0 };
const 窗 = { 日期: 'date', 图: 'view', 电话: 'dial', 案卷: 'case', 比对: 'cmp', 倒影: 'ref', 聊天: 'chat', 摄像头: 'cam', 门缝: 'gap', 证据: 'proof', 文件夹: 'dir', 删除框: 'del' };
const 关点 = { date: [1278, 236], view: [1400, 68], dial: [1313, 303] };
const 声音表 = { 敲门: 'knock', 关窗: 'window', 重音: 'boom', 开门: 'creak', 卷帘门: 'shutter', 拔线: 'unplug', 干扰: 'glitch' };

module.exports = function 编译老桌面(text, { 打字, 随机 }) {
  const ops = [], rnd = 随机(2008); let t = 0.4, 手 = [1180, 640], 旧 = false, 有聊天 = false, 钟 = null, 通 = null; const 开着 = new Set();
  const add = (type, o = {}) => { const x = { type, t, ...o }; ops.push(x); return x; };
  const 移 = to => { const D = Math.hypot(to[0] - 手[0], to[1] - 手[1]); if (D < 10) return; const d = 0.2 + 0.1 * Math.log2(1 + D / 30) + rnd() * 0.08; add('mouse', { from: 手, to, d, bend: (rnd() - 0.4) * 0.14 }); 手 = to; t += d + 0.1; };
  const 点 = p => { 移(p); add('click'); t += 0.14; };
  const 时刻 = () => { const s = Math.floor(钟.s + t - 钟.t); return [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':'); };
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(); if (!line || line.startsWith('#')) return;
    const 错 = why => { throw new Error(`剧本第 ${i + 1} 行有问题：${why}\n  ${line}`); };
    const m = line.match(/^[\[【](.+?)[\]】]\s*(.*)$/); if (!m) 错('每行要以 [命令] 开头');
    const [, cmd, arg] = m, a = arg.split('|').map(x => x.trim());
    if (!(cmd in 说明)) 错(`“老桌面”风格不认识 [${cmd}]，可用的有：${Object.keys(说明).join('、')}`);
    if (说明[cmd] && !arg) 错('后面缺内容');
    if (['停', '对齐', '正在输入'].includes(cmd) && !(Number(arg) >= 0)) 错(`[${cmd}] 后面要写数字`);
    const 要旧 = () => { if (!旧) 错('这个要放在 [穿越] 之后'); }, 图 = k => { if (!a[k]) 错('缺照片名'); return a[k]; };
    const 开 = id => { 开着.add(id); add('open', { id }); };
    switch (cmd) {
      case '字幕': { const m = a[0].match(/^([^：“]{1,6})：(.+)$/), s = m ? m[2] : a[0], d = a[1] ? Number(a[1]) : Math.max(1.5, [...s].length * 0.15 + 0.75); if (!(d > 0)) 错('秒数要写数字'); add('sub', { who: m ? m[1] : '', text: s, end: t + d - 0.08 }); t += d; break; }
      case '停': t += Number(arg); break;
      case '对齐': if (Number(arg) < t) 错(`已经到 ${t.toFixed(1)} 秒了`); t = Number(arg); break;
      case '重音': add('beat', { k: 5 }); break;
      case '配乐': if (!['紧张', '停'].includes(arg)) 错('配乐只能是：紧张、停'); add('music', { on: arg === '紧张' }); break;
      case '声音': if (!声音表[arg]) 错(`声音只能是：${Object.keys(声音表).join('、')}`); add('sound', { id: 声音表[arg] }); break;
      case '黑屏': add('black'); add('close'); break;
      case '标题': add('title', { text: a[0], sub: a[1] || '' }); break;
      case '拨号': if (!/^\d{3,12}$/.test(arg)) 错('只写数字'); add('phone', { num: arg }); t += 0.6; break;
      case '新桌面': if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(arg)) 错('要写成 2026-10-17 23:40'); add('new', { date: arg.slice(0, 10), time: arg.slice(11) }); t += 0.7; break;
      case '问AI': { const k = 打字(arg, t, rnd, 0.55); add('type', { to: 'ai', steps: k.steps, keys: k.keys, end: k.end }); t = k.end + 0.25; add('key'); add('ask', { text: arg }); t += 0.7; break; }
      case 'AI': add('ai', { text: arg, cps: 22 }); t += 0.25; break;
      case '文件': add('file', { name: a[0], time: a[1], by: a[2] }); add('key'); t += 0.4; break;
      case '引文': add('quote', { text: arg }); break;
      case '运行': 移([492, 588]); add('click'); add('run'); t += 0.5; break;
      case '穿越': { const m = arg.match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)$/); if (!m) 错('要写成 2008-10-17 21:14:30'); add('jump', { d: 1.5 }); add('flicker'); t += 1.5; 旧 = true; 钟 = { t, s: +m[4] * 3600 + +m[5] * 60 + +m[6] }; add('old', { y: +m[1], mo: +m[2], day: +m[3], s: 钟.s }); 手 = [1180, 640]; t += 0.5; break; }
      case '看日期': 要旧(); 点([1842, 1058]); add('click'); t += 0.15; 开('date'); t += 0.3; break;
      case '上线': 要旧(); add('toast', { name: a[0], id: a[1] || '' }); t += 1; 点([1720, 975]); 有聊天 = true; add('chatwith', { name: a[0] }); 开('chat'); t += 0.5; break;
      case '对方': if (!有聊天) 错('要先 [上线]'); add('chat', { who: '对方', text: arg, at: 时刻() }); t += 0.5; break;
      case '我': { if (!有聊天) 错('要先 [上线]'); const k = 打字(arg, t, rnd, 0.8); add('type', { to: 'chat', steps: k.steps, keys: k.keys, end: k.end }); t = k.end + 0.3; add('key'); add('chat', { who: '我', text: arg, at: 时刻() }); t += 0.4; break; }
      case '对方发图': if (!有聊天) 错('要先 [上线]'); add('pic', { img: 图(0), name: a[1] || '', at: 时刻() }); t += 0.5; break;
      case '看图': 要旧(); 点([980, 560]); add('click'); add('view', { img: 图(0), name: a[1] || '' }); 开('view'); t += 0.35; if (a[2]) 移([330 + 4 + 64 + Number(a[2]) * 955 / 1152, 46 + 43 + 10 + Number(a[3]) * 716 / 864]); break;
      case '指': 移([Number(a[0]), Number(a[1])]); break;
      case '图注': add('note', { text: arg }); t += 0.25; break;
      case '打电话': 要旧(); if (a[2] === '慢') { add('mouse', { from: 手, to: [190, 720], d: 1.6, bend: 0.03 }); 手 = [190, 720]; t += 1.7; } 点([190, 720]); add('click'); add('dialto', { name: a[0], num: a[1] || '' }); 开('dial'); t += 0.35; if (a[2] !== '慢') 移([1130, 582]); break;
      case '案卷': add('casefile', { title: a[0], rows: a.slice(1) }); 开('case'); t += 0.3; break;
      case '倒计时': { 要旧(); const m = arg.match(/^(\d\d):(\d\d)$/); if (!m) 错('要写成 21:20'); add('count', { to: +m[1] * 3600 + +m[2] * 60 }); break; }
      case '比对': case '倒影': { const id = 窗[cmd], 步 = { 比对: ['左', '杆', '灯'], 倒影: ['台灯', '设备', '身高'] }[cmd], k = 步.indexOf(arg); if (k < 0) 错(`只能写：${步.join('、')}`); add('step', { id, k }); if (!开着.has(id)) 开(id); add('key'); t += 0.35; break; }
      case '正在输入': add('typing', { end: t + Number(arg) }); t += Number(arg); break;
      case '等到': { 要旧(); const m = arg.match(/^(\d\d):(\d\d):(\d\d)$/); if (!m) 错('要写成 21:19:50'); const d = 钟.t + m[1] * 3600 + m[2] * 60 + +m[3] - 钟.s; if (d < t - 0.01) 错(`电脑时钟已经走到 ${时刻()} 了`); t = d; break; }
      case '摄像头': 要旧(); add('cam', { img: 图(0) }); if (!开着.has('cam')) { 开('cam'); add('key'); t += 0.4; } break;
      case '门缝': case '证据': { const id = 窗[cmd], 步 = { 门缝: ['并排', '放大'], 证据: ['照片', '死亡时间', '小票', '结论'] }[cmd], k = 步.indexOf(a[0]); if (k < 0) 错(`只能写：${步.join('、')}`); add('step', { id, k, x: a[1] && +a[1], y: a[2] && +a[2], w: a[3] && +a[3] }); if (!开着.has(id)) 开(id); add('key'); t += 0.35; break; }
      case '圈好友': 移([1700, 352]); add('ringpal', { on: 1 }); break; case '收圈': add('ringpal', { on: 0 }); break;
      case '摄像头图标': 要旧(); add('camon'); add('key'); break;
      case '对方看到': add('ghost', { end: t + Number(arg) }); break;
      case 'AI大': case 'AI小': add('aiwide', { on: cmd === 'AI大' }); t += 0.15; break;
      case '发短信': { const k = 打字(arg, t, rnd, 0.6); add('type', { to: 'ai', steps: k.steps, keys: k.keys, end: k.end }); t = k.end + 0.25; add('key'); add('ask', { text: arg, sms: 1 }); t += 0.4; break; }
      case '短信': add('sms', { text: arg }); t += 0.2; break; case '短信图': add('sms', { img: 图(0) }); t += 0.3; break;
      case '短信输入': add('smstyping', { end: t + Number(arg) }); t += Number(arg); break;
      case '旧文件': add('file', { name: a[0], time: a[1], by: a[2] }); add('key'); t += 0.3; break;
      case '文件夹': 要旧(); 开('dir'); t += 0.3; break; case '选中': add('pick', { name: arg }); add('click'); t += 0.3; break;
      case '删除框': add('delbox', { name: arg }); 开('del'); t += 0.3; break; case '删掉': add('click'); add('gone'); add('shut', { id: 'del' }); 开着.delete('del'); t += 0.2; break;
      case '鼠标': case '抢鼠标': { const [x, y, d] = a.map(Number); if (!(d > 0)) 错('要写成 横 | 竖 | 秒'); add('mouse', { from: 手, to: [x, y], d, bend: 0.03, shake: cmd === '抢鼠标' ? 1 : 0 }); 手 = [x, y]; t += d; break; }
      case '拔网线': add('offline'); add('sound', { id: 'unplug' }); break;
      case '来电': { const k = Number(a[1] || 3); add('call', { num: a[0], n: k, at: 时刻().slice(0, 5) }); break; }
      case '接通': 通 = add('talk', { num: arg }); add('sound', { id: 'unplug' }); break;
      case '通话到': if (!通) 错('要先 [接通]'); if (通.t + Number(arg) < t) 错(`已经通话 ${(t - 通.t).toFixed(1)} 秒了`); t = 通.t + Number(arg); break;
      case '挂断': if (!通) 错('要先 [接通]'); add('hang', { sec: Math.round(t - 通.t) }); break;
      case '对照': add('under', { text: arg }); break;
      case '关': { const id = 窗[arg]; if (!id) 错(`只能关：${Object.keys(窗).join('、')}`); if (!开着.has(id)) 错(`${arg} 没有打开`); if (关点[id]) 点(关点[id]); add('shut', { id }); 开着.delete(id); t += 0.25; break; }
    }
  });
  ops.forEach((o, i) => { o.i = i; }); ops.sort((x, y) => x.t - y.t || x.i - y.i);
  return { ops, total: t + 0.4, style: '老桌面', late: [], loud: 2 };
};
