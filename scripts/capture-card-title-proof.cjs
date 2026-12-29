const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');

const origin = 'http://127.0.0.1:8081';
const outDir = path.join(process.cwd(), 'docs/evidence/phase-2/screenshots');
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const targets = await fetch('http://127.0.0.1:9222/json').then((r) => r.json());
  const target = targets.find((item) => item.type === 'page' && item.url?.startsWith(origin));
  if (!target) throw new Error('Chrome target for Studio Music not found');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
  let id = 0;
  const pending = new Map();
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
    }
  });
  function send(method, params = {}) {
    const requestId = ++id;
    return new Promise((resolve, reject) => {
      pending.set(requestId, { resolve, reject });
      ws.send(JSON.stringify({ id: requestId, method, params }));
      setTimeout(() => { if (pending.has(requestId)) { pending.delete(requestId); reject(new Error('CDP timeout ' + method)); } }, 10000);
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result?.value;
  }
  const states = [
    { width: 320, height: 720, theme: 'light', name: 'home-card-title-320-light.png' },
    { width: 360, height: 800, theme: 'light', name: 'home-card-title-360-light.png' },
    { width: 390, height: 844, theme: 'dark', name: 'home-card-title-390-dark.png' },
    { width: 768, height: 900, theme: 'light', name: 'home-card-title-768-light.png' },
  ];
  const measurements = [];
  const errors = [];
  await send('Runtime.enable');
  for (const state of states) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: state.width, height: state.height, deviceScaleFactor: 1,
      mobile: state.width < 520, screenWidth: state.width, screenHeight: state.height,
    });
    await send('Page.navigate', { url: origin + '/' });
    await new Promise((resolve) => setTimeout(resolve, 1400));
    await evaluate(
      "localStorage.setItem('@studio-music/terms-acceptance/v1', JSON.stringify({version:'2026.1-provisorio',acceptedAt:new Date().toISOString()}));" +
      "localStorage.setItem('@studio-music/settings/v1', JSON.stringify({themePreference:'" + state.theme + "',themeId:'classic',textSize:'normal',highContrast:false,reduceMotion:false})); true"
    );
    await send('Page.reload', { ignoreCache: true });
    await new Promise((resolve) => setTimeout(resolve, 1800));
    const geometry = await evaluate("(() => { const card=document.querySelector('[data-testid=home-card-metronome]'); if(!card) return {found:false}; const title=[...card.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Metrônomo'); if(!title) return {found:true,titleFound:false}; const r=title.getBoundingClientRect(), c=card.getBoundingClientRect(), css=getComputedStyle(title); return {found:true,titleFound:true,viewport:{width:innerWidth,height:innerHeight},card:{x:c.x,y:c.y,width:c.width,height:c.height},title:{x:r.x,y:r.y,width:r.width,height:r.height,scrollWidth:title.scrollWidth,clientWidth:title.clientWidth,fontSize:css.fontSize,lineHeight:css.lineHeight,whiteSpace:css.whiteSpace,overflow:css.overflow},singleLine:r.height<=parseFloat(css.lineHeight||'0')+1,noTextClip:title.scrollWidth<=title.clientWidth+1,withinCard:r.left>=c.left&&r.right<=c.right+1}; })()");
    measurements.push({ ...state, ...geometry });
    const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(path.join(outDir, state.name), Buffer.from(shot.data, 'base64'));
  }
  fs.writeFileSync(path.join(outDir, 'home-card-title-measurements.json'), JSON.stringify({ measurements, errors }, null, 2));
  console.log(JSON.stringify({ measurements, errors }, null, 2));
  ws.close();
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
