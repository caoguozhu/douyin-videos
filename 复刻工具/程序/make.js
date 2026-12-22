// 用法：node make.js [剧本路径] [--片段 开始秒 结束秒]；不写剧本就用“剧本”文件夹里最近修改的那个
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), os = require('os');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');
const { 编译, 解码 } = require('./compile'), { 合成 } = require('./audio');
const 根 = path.join(__dirname, '..'), FPS = 24;

async function 开浏览器() {
  const args = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'];   // 有显卡用显卡，没有就用处理器硬算
  for (const o of [{ channel: 'msedge' }, { channel: 'chrome' }, { executablePath: '/opt/pw-browsers/chromium' }]) try { return await chromium.launch({ ...o, args }); } catch {}
  throw new Error('没找到 Edge 或 Chrome 浏览器，请先装一个。');
}
async function main() {
  const 参 = process.argv.slice(2), 段 = 参.indexOf('--片段'); let 起 = 0, 止 = Infinity;
  if (段 >= 0) { [起, 止] = 参.splice(段, 3).slice(1).map(Number); }
  let 剧本 = 参[0];
  if (!剧本) {
    const d = path.join(根, '剧本');
    剧本 = fs.readdirSync(d).filter(f => f.endsWith('.txt')).map(f => path.join(d, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
    if (!剧本) throw new Error('“剧本”文件夹里没有 .txt 文件');
  }
  const 名 = path.basename(剧本, '.txt') + (段 >= 0 ? `_${起}-${止}` : ''), tl = 编译(解码(fs.readFileSync(剧本)));
  止 = Math.min(止, tl.total);
  for (const w of tl.late) console.log('提醒：' + w);
  console.log(`剧本：${名}，全长约 ${tl.total.toFixed(1)} 秒，开始生成……`);
  const 出 = path.join(根, '成片'); fs.mkdirSync(出, { recursive: true });
  const wav = path.join(出, 名 + '.声音.tmp'), mp4 = path.join(出, 名 + '.mp4');
  fs.writeFileSync(wav, 合成(tl));
  const 图 = {}; for (const f of fs.readdirSync(path.join(根, '素材', '图片')).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4))) 图[f] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(根, '素材', '图片', f + '.jpg')).toString('base64');
  const 屋 = {}; for (const f of ['lamp', 'room', 'screen']) 屋[f] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(根, '素材', '房间', f + '.jpg')).toString('base64');
  const 四角 = JSON.parse(fs.readFileSync(path.join(根, '素材', '房间', 'quad.json')));
  const br = await 开浏览器();
  try {
    // 几个页面分段同时画，再按顺序拼起来
    const 工 = Math.max(1, Math.min(4, os.cpus().length - 1)), 首 = Math.round(起 * FPS), 尾 = Math.ceil(止 * FPS), 块 = 15;
    const 页 = await Promise.all(Array.from({ length: 工 }, async () => {
      // 每组两个页面：“桌面”画电脑屏幕里的内容，“摄影机”把它装进屋里的显示器再拍下来
      const 开 = async (文件, width, height) => { const p = await br.newPage({ viewport: { width, height } }); p.on('pageerror', e => console.error('画面出错：' + e.message)); await p.goto(pathToFileURL(path.join(__dirname, 文件)).href); return p; };
      const 桌面 = await 开(tl.style === '老桌面' ? '老桌面.html' : 'desktop.html', ...(tl.style ? [1920, 1080] : [1280, 960])), 摄影机 = tl.style ? null : await 开('film.html', 1920, 1080);   // 录屏风格直接截桌面，不用摄影机
      await 桌面.evaluate(async ([t, m]) => { window.TL = t; await load(m); }, [tl, 图]);
      if (摄影机) await 摄影机.evaluate(([t, r, q]) => init(t, r, q), [tl, 屋, 四角]); return { 桌面, 摄影机, 有: false };
    }));
    const ff = spawn(require('@ffmpeg-installer/ffmpeg').path, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-',
      '-ss', String(起), '-f', 'wav', '-i', wav, '-shortest', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', mp4],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const 完 = new Promise((ok, no) => { ff.on('error', no); ff.on('close', c => c ? no(new Error('视频合成失败；如果正在播放旧成片，请先关掉播放器')) : ok()); });
    完.catch(() => {}); ff.stdin.on('error', () => {});
    const 画块 = async (p, a) => {
      const r = [];
      for (let i = a; i < Math.min(尾, a + 块); i++) {
        const t = i / FPS; let 新 = null;
        if (!p.摄影机) { if (await p.桌面.evaluate(t => draw(TL, t), t) || !p.图) p.图 = await p.桌面.screenshot({ type: 'jpeg', quality: 95 }); r.push(p.图); continue; }
        if (await p.桌面.evaluate(t => draw(TL, t), t) || !p.有) { 新 = 'data:image/jpeg;base64,' + (await p.桌面.screenshot({ type: 'jpeg', quality: 97 })).toString('base64'); p.有 = true; }
        r.push(Buffer.from(await p.摄影机.evaluate(([t, s]) => shot(t, s), [t, 新]), 'base64'));
      }
      return r;
    };
    let 报 = -1; const 队 = []; let 下 = 首; const 闲 = [...页];
    const 派 = () => { while (闲.length && 下 < 尾 && 队.length < 工 * 3) { const p = 闲.pop(), a = 下; 下 += 块; const j = 画块(p, a).finally(() => { 闲.push(p); 派(); }); j.catch(() => {}); 队.push({ a, j }); } };
    派();
    while (队.length) {
      const { a, j } = 队[0]; const 帧 = await j; 队.shift(); 派();
      if (ff.exitCode !== null) break;
      for (const f of 帧) if (!ff.stdin.write(f)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), 完]);
      const q = Math.floor((a - 首) / (尾 - 首) * 10); if (q > 报) { 报 = q; console.log(`  ${q * 10}%`); }
    }
    ff.stdin.end(); await 完;
  } finally { await br.close(); fs.rmSync(wav, { force: true }); }
  console.log('完成：' + mp4);
  if (process.platform === 'win32') spawn('explorer', [mp4], { detached: true, stdio: 'ignore' }).unref();
}
main().catch(e => { console.error('\n出错了：' + e.message); process.exit(1); });
