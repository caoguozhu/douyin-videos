// 用法：node make.js [剧本路径]；不写就把“剧本”文件夹里最近修改的那个做成视频
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');
const { 编译, 解码 } = require('./compile'), { 合成 } = require('./audio');
const 根 = path.join(__dirname, '..'), FPS = 30;

async function 开浏览器() {
  const 试 = [{ channel: 'msedge' }, { channel: 'chrome' }, { executablePath: '/opt/pw-browsers/chromium' }];
  for (const o of 试) try { return await chromium.launch(o); } catch {}
  throw new Error('没找到 Edge 或 Chrome 浏览器，请先装一个。');
}
async function main() {
  let 剧本 = process.argv[2];
  if (!剧本) {
    const d = path.join(根, '剧本');
    剧本 = fs.readdirSync(d).filter(f => f.endsWith('.txt')).map(f => path.join(d, f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
    if (!剧本) throw new Error('“剧本”文件夹里没有 .txt 文件');
  }
  const 名 = path.basename(剧本, '.txt'), tl = 编译(解码(fs.readFileSync(剧本)));
  console.log(`剧本：${名}，成片约 ${tl.total.toFixed(1)} 秒，开始生成……`);
  const 出 = path.join(根, '成片'); fs.mkdirSync(出, { recursive: true });
  const wav = path.join(出, 名 + '.声音.tmp'), mp4 = path.join(出, 名 + '.mp4');
  fs.writeFileSync(wav, 合成(tl));
  const br = await 开浏览器();
  try {
    const page = await br.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(pathToFileURL(path.join(__dirname, 'stage.html')).href);
    await page.evaluate(x => { window.TL = x; }, tl);
    const ff = spawn(require('@ffmpeg-installer/ffmpeg').path, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-',
      '-f', 'wav', '-i', wav, '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const 完 = new Promise((ok, no) => { ff.on('error', no); ff.on('close', c => c ? no(new Error('视频合成失败；如果正在播放旧成片，请先关掉播放器')) : ok()); });
    完.catch(() => {}); ff.stdin.on('error', () => {});
    const 总 = Math.ceil(tl.total * FPS); let img, 报 = -1;
    for (let i = 0; i < 总 && ff.exitCode === null; i++) {
      if (await page.evaluate(t => draw(TL, t), i / FPS) || !img) img = await page.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(img)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), 完]);
      const p = Math.floor(i / 总 * 10); if (p > 报) { 报 = p; console.log(`  ${p * 10}%`); }
    }
    ff.stdin.end(); await 完;
  } finally { await br.close(); fs.rmSync(wav, { force: true }); }
  console.log('完成：' + mp4);
  if (process.platform === 'win32') spawn('explorer', [mp4], { detached: true, stdio: 'ignore' }).unref();
}
main().catch(e => { console.error('\n出错了：' + e.message); process.exit(1); });
