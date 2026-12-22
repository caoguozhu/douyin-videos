// 出片：draw(时间轴, 秒) 把那一刻的画面摆好。每个窗口一层，内容没变就不重画
const 层 = {}, 根 = document.getElementById('d');
let 台 = null;
const 设 = (id, html, z, 父 = 台) => { let e = 层[id]; if (!e) { e = 层[id] = document.createElement('div'); e.id = id; e.h = null; 父.appendChild(e); } if (z !== undefined && e.z !== z) { e.z = z; e.style.zIndex = z; e.变 = 1; } if (e.h !== html) { e.h = html; e.innerHTML = html; e.变 = 1; } return e; };
const 字符 = s => s.replace(/[&<]/g, c => ({ '&': '&amp;', '<': '&lt;' }[c]));
async function load() {
  根.innerHTML = '<div id="lay" style="position:absolute;inset:0"></div>'; 台 = document.getElementById('lay'); document.body.style.background = '#000';
  await Promise.all([...document.fonts].map(f => f.load().catch(() => {})));
}
const 缓 = u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
const 时 = s => [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0'));
const 名图 = (f, 样 = '') => `<img src="${P + f}.jpg" style="${样}">`;
const 新条 = (on, a, b) => `<div class="nb">${['st', 'se', 'ai', 'fo', 'gl', 'mu'].map(n => U(n)).join('')}<span>${b}<br>${a.replace(/-/g, '/')}</span></div>`;

async function draw(tl, t) {
  const s = { 场: '黑', ai: [], 聊: [], 开: [], 步: {}, 手: [1180, 640] }; let 入 = null, 名 = '', 看 = null, 注 = '', 拨 = null, 卷 = null, 钟 = null, 数 = null, 输 = false, 题 = null, 字 = null, 弹 = null, 新 = null, 跳 = null, 跑 = false, 按 = -9;
  for (const o of tl.ops) { if (o.t > t) break; switch (o.type) {
    case 'new': s.场 = '新'; 新 = o; break;
    case 'ask': s.ai.push({ k: 'me', x: o.text }); 入 = null; break;
    case 'ai': s.ai.push({ k: 'ai', x: [...o.text].slice(0, Math.ceil((t - o.t) * o.cps)).join('') }); break;
    case 'file': s.ai.push({ k: 'file', o }); break; case 'quote': s.ai.push({ k: 'quote', x: o.text }); break; case 'run': 跑 = true; break;
    case 'type': 入 = t < o.end + .35 ? o : null; break;
    case 'jump': 跳 = t < o.t + o.d ? o : null; break;
    case 'old': s.场 = '旧'; 钟 = o; s.ai = []; s.开 = []; break;
    case 'black': s.场 = '黑'; break; case 'title': 题 = o; break;
    case 'open': s.开 = s.开.filter(x => x !== o.id).concat(o.id); 弹 = null; break; case 'shut': s.开 = s.开.filter(x => x !== o.id); if (o.id === 'view') 注 = ''; break;
    case 'toast': 弹 = o; break; case 'chatwith': 名 = o.name; break;
    case 'chat': s.聊.push(o); break; case 'pic': s.聊.push({ ...o, who: '对方', pic: o.img }); break;
    case 'view': 看 = o; 注 = ''; break; case 'note': 注 = o.text; break; case 'dialto': 拨 = o; break; case 'casefile': 卷 = o; break;
    case 'count': 数 = o; break; case 'step': s.步[o.id] = o.k; break; case 'typing': 输 = t < o.end; break;
    case 'sub': 字 = t < o.end ? o : null; break; case 'click': 按 = o.t; break;
    case 'mouse': { const u = Math.min(1, (t - o.t) / o.d), e = 缓(u), dx = o.to[0] - o.from[0], dy = o.to[1] - o.from[1], b = Math.sin(Math.PI * e) * o.bend; s.手 = [o.from[0] + dx * e - dy * b, o.from[1] + dy * e + dx * b]; break; }
  } }
  // 穿越的 1.5 秒：新旧画面乱闪
  let 场 = s.场, 抖 = '', 滤 = '', 纹 = '';
  if (跳) { const f = Math.floor((t - 跳.t) * 6), h = [0, 1, 0, 1, 2, 3, 3, 3, 3][f] ?? 3; 场 = h === 2 ? '黑' : h === 3 ? '旧' : '新'; 抖 = h === 1 ? `translate(${f * 37 % 90 - 45}px,${f * 23 % 30 - 15}px) skewX(${f % 2 ? 3 : -3}deg)` : ''; 滤 = h === 1 ? 'saturate(.35) contrast(1.25)' : h === 3 && f < 7 ? 'contrast(1.6) grayscale(.7)' : ''; 纹 = '<div class="gl"></div>'; }
  const 钟秒 = 钟 ? 钟.s + t - 钟.t : 0, hm = 时(钟 ? 钟秒 : 21 * 3600 + 14 * 60).slice(0, 2).join(':');
  const 拼 = to => { if (!入 || 入.to !== to) return null; let c = { text: '' }; for (const x of 入.steps) if (x.t <= t) c = x; return c; };
  // 底：老桌面或新桌面
  设('base', 场 === '旧' ? `<div id="old" style="background:url(${P}sky.jpg) center/cover">${desk}${pal}</div>` : 场 === '新' && 新 ? `<div id="new">${新条(1, 新.date, 新.time)}</div>` : '', 1);
  const 话 = 大 => s.ai.map((m, i) => m.k === 'me' ? `<div class="me">${字符(m.x)}</div>` : m.k === 'ai' ? `<div>${字符(m.x)}</div>` : m.k === 'file' ? `<div class="fc hot">${U('tx')}<div>${m.o.name}<small>创建时间 <b>${m.o.time}</b>　签名 <b>${m.o.by}</b></small></div></div>` : `<div class="qt">“${m.x}”</div><div class="go ${跑 ? 'on' : ''}">运行</div>`).join('');
  const 新入 = 拼('ai');
  设('nai', 场 === '新' ? `<div class="m" style="left:410px;top:70px;width:1100px;height:850px;font-size:28px"><div class="h">${U('ai')}AI 助手<i>–□×</i></div><div class="bd">${话()}</div><div class="inp">${新入 ? `<b>${字符(新入.text)}${新入.py || ''}|</b>` : '有问题，尽管问'}</div></div>` : '', 5);
  // 老桌面上的窗口
  const 旧 = 场 === '旧', 开 = 旧 ? s.开 : [], z = id => 20 + 开.indexOf(id), 在 = id => 开.includes(id);
  const 头 = 'im', 聊 = s.聊.slice(-9), 我入 = 拼('chat');
  设('wai', 旧 && s.ai.length ? `<div class="m" style="left:268px;top:96px;width:470px;font-size:26px"><div class="h">${U('ai')}AI 助手<i>–×</i></div><div class="bd">${话()}</div></div>` : '', 10);
  if (在('chat')) {
    const 记 = 聊.map(o => `<h6 class="${o.who === '我' ? 'me' : ''}">${o.who === '我' ? '周野' : 名}　${o.at}</h6><p>${o.pic ? 名图(o.pic, 'height:118px') : 字符(o.text)}</p>`).join('');
    const ime = 我入?.py ? im(我入.py, 我入.cand) : '';
    let h = chat(766, 96, 名, 'cat', '……', [], 我入 ? 字符(我入.text) : '', ime);
    h = h.replace('<div class="lg">', `<div class="lg"><div style="position:absolute;left:16px;right:40px;bottom:6px">${记}${输 ? `<h6 style="color:#7a8794;padding:4px 0 8px;font-size:24px">${名} 正在输入${'.'.repeat(1 + Math.floor(t * 2.5) % 3)}</h6>` : ''}</div>`);
    设('chat', h, z('chat'));
  } else 设('chat', '');
  设('date', 在('date') ? dateW(钟.mo, 钟.y, 钟.day, 时(钟秒)) : '', 在('date') ? z('date') : 0);
  设('view', 在('view') ? view(330, 46, 看.img, 看.name).replace(/<\/div>$/, `${注 ? `<div class="pill" style="bottom:72px">${U('ai')}${注}</div>` : ''}</div>`) : '', 在('view') ? z('view') : 0);
  设('dial', 在('dial') ? `<div class="w" style="left:900px;top:282px;width:436px;height:372px"><div class="c">${U('ph')}<span>网络电话</span>${b3}</div><div style="padding:26px 30px;font-size:22px"><div style="display:flex;gap:18px;align-items:center;background:#fff;border:1.5px solid #7f9db9;padding:16px"><svg style="width:70px;height:70px" viewBox="0 0 40 40"><use href="#gea"/></svg><div>${拨.name}<br><b style="font-size:27px">${拨.num}</b></div></div><div style="height:62px;font-size:19px;color:#555;padding-top:18px">按“拨打”开始通话</div><div style="display:flex;gap:18px;justify-content:center"><div class="xb" style="position:static;width:160px;height:50px;line-height:46px;font-size:23px;color:#1a7a1a;font-weight:700">拨打</div><div class="xb" style="position:static;width:120px;height:50px;line-height:46px;font-size:21px">取消</div></div></div></div>` : '', 在('dial') ? z('dial') : 0);
  设('case', 在('case') ? `<div class="m cs" style="left:300px;top:170px;width:830px"><div class="h">${U('ai')}${卷.title}</div>${(r => r.map((x, i) => `<p class="${r[i + 1]?.[0] === '!' || x[0] === '!' ? 'hot' : ''}">${字符(x.replace(/^!\s*/, '　　　 '))}</p>`).join(''))(卷.rows)}</div>` : '', 在('case') ? z('case') : 0);
  const k = 732 / 1152, 圈 = (c, x, y, d, n) => s.步.cmp >= n ? `<i class="${c}" style="left:${x * k}px;top:${y * k}px;width:${d}px;height:${d}px"></i>` : '', 签 = (n, x) => s.步.cmp >= n ? `<span class="${n === 2 ? 'ty' : 'tb2'}" style="${n === 2 ? 'background:#fff5d3' : 'background:#e3f2ff'}">${x}</span>` : '';
  const 半 = (n, f, q, a, b, 亮) => `<div style="${亮 ? '' : 'opacity:.12'}"><div class="im2">${名图(f)}${q}</div><p><b>${n}</b>${b}${a}</p></div>`;
  设('cmp', 在('cmp') ? `<div style="position:absolute;inset:0;background:#0006"></div><div id="ai" style="top:78px;height:812px"><h2>${U('ai')}照片比对<small>${s.步.cmp ? '两张照片，同一根电线杆' : '先看拍摄角度'}</small></h2><div class="pr">${半('刚收到的', '修车铺_夜里摄像头', 圈('y', 517, 235, 74, 2) + 圈('b', 341, 470, 84, 1), 签(2, '玻璃上的台灯'), 签(1, '电线杆在左'), 1)}${半('傍晚那张', '修车铺_傍晚对面', 圈('y', 633, 225, 60, 2) + 圈('b', 822, 355, 84, 1), 签(2, '三楼亮灯的窗'), 签(1, '电线杆在右'), s.步.cmp >= 1)}</div><div class="en">${['从高处俯拍，隔着玻璃。', '他在马路对面的楼上。', '拍照的人，就在三楼这扇窗里。'][s.步.cmp]}<small>${s.步.cmp === 2 ? '位置已对上　是谁：未知' : '正在比对'}</small></div></div>` : '', 在('cmp') ? z('cmp') : 0);
  设('ref', 在('ref') ? `<div style="position:absolute;inset:0;background:#0006"></div><div class="m" style="left:230px;top:110px;width:1460px;height:706px"><div class="h">${U('ai')}玻璃上的倒影（局部放大）</div><div class="rf"><div class="z">${名图('修车铺_夜里窗口原图')}<i></i></div><dl><div><dt>台灯</dt><dd>有，和你桌上的一样</dd></div><div><dt>人</dt><dd class="r">没有</dd></div>${s.步.ref >= 1 ? '<div><dt>设备</dt><dd>本机摄像头</dd></div><div><dt>拍摄时间</dt><dd class="r">今天 21:08</dd></div>' : ''}</dl></div></div>` : '', 在('ref') ? z('ref') : 0);
  // 任务栏、弹窗、倒计时
  const 钮 = []; if (旧) { 钮.push(['im', '来信2008']); if (s.ai.length) 钮.push(['ai', 'AI 助手']); if (在('chat')) 钮.push(['cat', `与 ${名} 聊天中`]); if (在('view')) 钮.push(['pi', 看.name + ' - 图…']); if (在('date')) 钮.push(['pc', '日期和时间 属性']); if (在('dial')) 钮.push(['ph', '网络电话']); }
  设('tbar', 旧 ? bar(钮, 在('cmp') || 在('ref') || 在('case') ? 1 : 钮.length - 1, hm) : '', 60);
  设('toast', 旧 && 弹 && t - 弹.t < 5 ? `<div class="nt" style="bottom:${47 - 150 * (1 - Math.min(1, (t - 弹.t) / .3))}px">${U('im').replace('<svg', '<svg style="width:22px;height:22px;display:inline-block;vertical-align:-4px"')} 来信2008${U('cat', 'a')}<div><b>${弹.name}</b><br>(${弹.id})<br>上线了。</div></div>` : '', 50);
  设('cnt', 旧 && 数 ? `<div class="cd">离上次打电话<b>${时(Math.max(0, 数.to - 钟秒 + .999)).slice(1).join(':')}</b></div>` : '', 70);
  const 标 = ['ms2', 场 === '黑' || 跳 ? '' : ms(0, 0)]; const e = 设(...标, 99); const 位 = `translate(${s.手[0].toFixed(1)}px,${s.手[1].toFixed(1)}px) scale(${t - 按 < .1 ? .9 : 1})`; if (e.位 !== 位) { e.位 = 位; e.style.transform = 位; e.style.transformOrigin = '0 0'; if (场 !== '黑') e.变 = 1; }
  设('blk', 场 === '黑' && !跳 ? (题 ? `<h1>${题.text}</h1><h3>${题.sub}</h3>` : ' ') : '', 80).style.display = 场 === '黑' ? '' : 'none'; if (层.blk.场 !== 场) { 层.blk.场 = 场; 层.blk.变 = 1; }
  设('gli', 纹, 85);
  设('sub', 字 ? `<p>${字.who ? `<small>${字.who}</small>` : ''}${字符(字.text)}</p>` : '', 90); 设('tag', '<b>原创虚构剧情　画面含 AI 生成内容</b>', 91);
  if (台.抖 !== 抖 + 滤) { 台.抖 = 抖 + 滤; 台.style.transform = 抖; 台.style.filter = 滤; 层.blk.变 = 1; }
  let 变 = false; for (const e of Object.values(层)) if (e.变) { 变 = true; e.变 = 0; await Promise.all([...e.querySelectorAll('img')].map(i => i.decode().catch(() => {}))); }
  return 变;
}
