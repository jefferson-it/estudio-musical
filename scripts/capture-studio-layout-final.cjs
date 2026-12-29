const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');

const origin = 'http://127.0.0.1:8081';
const outDir = path.join(process.cwd(), 'docs/evidence/phase-2/screenshots');
fs.mkdirSync(outDir, { recursive: true });
const errors = [];
let id = 0;
const pending = new Map();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const targets = await fetch('http://127.0.0.1:9222/json').then((r) => r.json());
  const target = targets.find((item) => item.type === 'page' && item.url?.startsWith(origin));
  if (!target) throw new Error('Chrome target for Studio Music not found');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push((msg.params.args || []).map((x) => x.value || x.description || '').join(' '));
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
  async function viewport(width, height) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 520, screenWidth: width, screenHeight: height });
  }
  async function screenshot(name) {
    const result = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(path.join(outDir, name), Buffer.from(result.data, 'base64'));
  }
  async function loadStudio(width, height, theme, arrangement) {
    await viewport(width, height);
    const prefs = { arrangement, keyboardHeight: 180, keyboardScale: 1, sideKeyboardRatio: 0.42, showNoteNames: true, pageMode: 'single', scoreZoom: 1 };
    const expression =
      "localStorage.setItem('@studio-music/terms-acceptance/v1', JSON.stringify({version:'2026.1-provisorio',acceptedAt:new Date().toISOString()}));" +
      "localStorage.setItem('@studio-music/settings/v1', JSON.stringify({themePreference:'" + theme + "',themeId:'classic',textSize:'normal',highContrast:false,reduceMotion:false}));" +
      "localStorage.setItem('@studio-music/studio-layout/v2', " + JSON.stringify(JSON.stringify(prefs)) + ");" +
      "location.reload(); true";
    await evaluate(expression);
    await wait(2200);
    await evaluate("document.querySelector('[data-testid=studio-open-library]')?.click(); true");
    await wait(250);
    await evaluate("document.querySelector('[data-testid=library-example]')?.click(); true");
    await wait(800);
  }
  async function collectGeometry() {
    return evaluate("(() => { const rect=s=>{const e=document.querySelector(s); if(!e)return null; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};}; const keys=[...document.querySelectorAll('[data-testid^=key-]')].map(e=>{const r=e.getBoundingClientRect();return {id:e.getAttribute('data-testid'),width:r.width,height:r.height,right:r.right,bottom:r.bottom,x:r.x,y:r.y};}); const score=rect('[data-testid=studio-score-panel]'); const staff=rect('[data-testid=music-staff]'); const keyboard=rect('[data-testid=studio-keyboard-panel]'); return {viewport:{width:innerWidth,height:innerHeight,bodyHeight:document.body.scrollHeight,documentHeight:document.documentElement.scrollHeight,verticalOverflow:document.documentElement.scrollHeight>innerHeight+1},score,staff,keyboard,keyCount:keys.length,whiteKeyCount:keys.filter(k=>k.id.startsWith('key-white-')).length,blackKeyCount:keys.filter(k=>k.id.startsWith('key-black-')).length,allKeysVisible:keys.length>0&&keys.every(r=>r.width>0&&r.height>0&&r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1)}; })()");
  }

  const states = [
    { width: 1365, height: 768, theme: 'light', arrangement: 'stacked', name: 'studio-proof-landscape-light-stacked.png' },
    { width: 1365, height: 768, theme: 'dark', arrangement: 'stacked', name: 'studio-proof-landscape-dark-stacked.png' },
    { width: 390, height: 844, theme: 'light', arrangement: 'stacked', name: 'studio-proof-portrait-light-stacked.png' },
    { width: 390, height: 844, theme: 'dark', arrangement: 'stacked', name: 'studio-proof-portrait-dark-stacked.png' },
    { width: 1365, height: 768, theme: 'light', arrangement: 'side', name: 'studio-proof-landscape-light-side.png' },
    { width: 1365, height: 768, theme: 'dark', arrangement: 'side', name: 'studio-proof-landscape-dark-side.png' },
    { width: 844, height: 390, theme: 'light', arrangement: 'side', name: 'studio-proof-mobile-landscape-stacked.png' },
  ];
  const measurements = [];
  await send('Page.navigate', { url: origin + '/studio' });
  await wait(900);
  for (const state of states) {
    await loadStudio(state.width, state.height, state.theme, state.arrangement);
    measurements.push({ name: state.name, ...(await collectGeometry()) });
    await screenshot(state.name);
  }
  fs.writeFileSync(path.join(outDir, 'layout-final-measurements.json'), JSON.stringify({ measurements, errors }, null, 2));
  console.log(JSON.stringify({ measurements, errors }, null, 2));
  ws.close();
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
