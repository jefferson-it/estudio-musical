const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');

const origin = 'http://127.0.0.1:8081';
const outDir = path.join(process.cwd(), 'docs/evidence/phase-2/screenshots');
fs.mkdirSync(outDir, { recursive: true });
const consoleErrors = [];
let sequence = 0;
const pending = new Map();

async function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
async function connect() {
  let targets = [];
  for (let i = 0; i < 40; i++) {
    try { targets = await fetch('http://127.0.0.1:9222/json').then((r) => r.json()); if (targets.length) break; } catch {}
    await wait(250);
  }
  const target = targets.find((item) => item.type === 'page' && item.url?.startsWith(origin)) ?? targets.find((item) => item.type === 'page');
  if (!target) throw new Error('Chrome DevTools target unavailable');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
  ws.on('message', (raw) => {
    const message = JSON.parse(raw.toString());
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      const line = (message.params.args || []).map((arg) => arg.value || arg.description || '').join(' ');
      if (message.params.type === 'error' || /same key|Encountered two children/.test(line)) consoleErrors.push({ type: message.params.type, line });
    }
    if (message.method === 'Runtime.exceptionThrown') consoleErrors.push({ type: 'exception', line: message.params.exceptionDetails?.exception?.description || message.params.exceptionDetails?.text || 'Runtime exception' });
    if (message.id && pending.has(message.id)) {
      const p = pending.get(message.id); pending.delete(message.id);
      message.error ? p.reject(new Error(message.error.message)) : p.resolve(message.result);
    }
  });
  return { ws, send(method, params = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error('CDP timeout: ' + method)); } }, 10000);
    });
  }};
}
(async () => {
  const cdp = await connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  async function evaluate(expression) {
    const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result?.value;
  }
  async function setViewport(width, height) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 520, screenWidth: width, screenHeight: height });
  }
  async function boot(width, height, theme, arrangement = 'stacked') {
    await setViewport(width, height);
    await cdp.send('Page.navigate', { url: origin + '/studio' });
    await wait(1800);
    await evaluate(`localStorage.setItem('@studio-music/terms-acceptance/v1', JSON.stringify({version:'2026.1-provisorio',acceptedAt:new Date().toISOString()})); localStorage.setItem('@studio-music/settings/v1', JSON.stringify({themePreference:'${theme}',themeId:'classic',textSize:'normal',highContrast:false,reduceMotion:false})); localStorage.setItem('@studio-music/studio-layout/v2', JSON.stringify({arrangement:'${arrangement}',keyboardHeight:180,sideKeyboardRatio:0.42,keyboardScale:1,showNoteNames:true,pageMode:'single',scoreZoom:1})); location.reload(); true`);
    await wait(2200);
    for (let i = 0; i < 30; i++) {
      const ready = await evaluate(`!!document.querySelector('[data-testid="studio-open-library"]')`);
      if (ready) break;
      await wait(350);
    }
    await evaluate(`document.querySelector('[data-testid="studio-open-library"]')?.click(); true`);
    await wait(350);
    await evaluate(`document.querySelector('[data-testid="library-example"]')?.click(); true`);
    await wait(900);
    let audioProof = null;
    if (width === 1365 && theme === 'light') {
      await evaluate(`(() => {
        window.__studioAudioProbe = { started: 0, connections: 0 };
        const originalCreate = AudioContext.prototype.createOscillator;
        const originalConnect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function(...args) {
          window.__studioAudioProbe.connections += 1;
          return originalConnect.apply(this, args);
        };
        AudioContext.prototype.createOscillator = function() {
          const oscillator = originalCreate.call(this);
          const originalStart = oscillator.start.bind(oscillator);
          oscillator.start = (...args) => { window.__studioAudioProbe.started += 1; return originalStart(...args); };
          return oscillator;
        };
        document.querySelector('[data-testid="key-white-C2"]')?.click();
      })()`);
      await wait(100);
      const keyAudio = await evaluate('window.__studioAudioProbe');
      const buttonBefore = await evaluate(`(() => { const e=document.querySelector('[data-testid="studio-play-toggle"]'); return e ? {found:true,disabled:e.getAttribute('aria-disabled')||e.getAttribute('disabled'),label:e.getAttribute('aria-label'),text:e.textContent} : {found:false}; })()`);
      await evaluate(`document.querySelector('[data-testid="studio-play-toggle"]')?.click(); true`);
      await wait(5000);
      const playbackAudio = await evaluate('window.__studioAudioProbe');
      const buttonAfter = await evaluate(`(() => { const e=document.querySelector('[data-testid="studio-play-toggle"]'); return e ? {label:e.getAttribute('aria-label'),text:e.textContent} : {found:false}; })()`);
      await evaluate(`document.querySelector('[data-testid="studio-play-toggle"]')?.click(); true`);
      audioProof = { keyOscillatorStarts: keyAudio?.started ?? 0, playbackOscillatorStarts: (playbackAudio?.started ?? 0) - (keyAudio?.started ?? 0), oscillatorConnections: playbackAudio?.connections ?? 0, buttonBefore, buttonAfter };
    }
    const geometry = await evaluate(`(() => {
      const rect = (selector) => { const e=document.querySelector(selector); if(!e)return null; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,bottom:r.bottom}; };
      const keys=[...document.querySelectorAll('[data-testid^="key-"]')].map(e=>{const r=e.getBoundingClientRect();return {id:e.getAttribute('data-testid'),x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}}).filter(k=>k.width>0&&k.height>0);
      const keyboardRect=keys.length?{x:Math.min(...keys.map(k=>k.x)),y:Math.min(...keys.map(k=>k.y)),width:Math.max(...keys.map(k=>k.right))-Math.min(...keys.map(k=>k.x)),height:Math.max(...keys.map(k=>k.bottom))-Math.min(...keys.map(k=>k.y))}:null;
      return {viewport:{width:innerWidth,height:innerHeight,bodyHeight:document.body.scrollHeight,docHeight:document.documentElement.scrollHeight},score:rect('[data-testid="music-staff"]'),staff:rect('[data-testid="music-staff"]'),keyboard:keyboardRect,keys,allKeysInside:!!keyboardRect&&keys.every(k=>k.x>=0&&k.right<=innerWidth+1&&k.y>=0&&k.bottom<=innerHeight+1),verticalOverflow:document.documentElement.scrollHeight>innerHeight+1};
    })()`);
    if (audioProof) geometry.audioProof = audioProof;
    const name = `studio-${width > height ? 'landscape' : 'portrait'}-${theme}${arrangement === 'side' ? '-side' : ''}`;
    await screenshot(cdp, path.join(outDir, name + '.png'));
    return { name, geometry };
  }
  async function screenshot(cdp, file) {
    const data = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.writeFileSync(file, Buffer.from(data.data, 'base64'));
  }

  async function bootHome(width, height, theme, name) {
    await setViewport(width, height);
    await cdp.send('Page.navigate', { url: origin + '/' });
    await wait(1400);
    await evaluate("localStorage.setItem('@studio-music/terms-acceptance/v1', JSON.stringify({version:'2026.1-provisorio',acceptedAt:new Date().toISOString()})); localStorage.setItem('@studio-music/settings/v1', JSON.stringify({themePreference:'" + theme + "',themeId:'classic',textSize:'normal',highContrast:false,reduceMotion:false})); location.reload(); true");
    await wait(1800);
    for (let i=0;i<25;i++) { if (await evaluate("!!document.querySelector('[data-testid=\"home-card-studio\"]')")) break; await wait(250); }
    await screenshot(cdp, path.join(outDir, name + '.png'));
  }

  const results = [];
  await bootHome(1440, 900, 'light', 'home-desktop-light');
  await bootHome(1440, 900, 'dark', 'home-desktop-dark');
  await bootHome(390, 844, 'light', 'home-mobile-light');
  await bootHome(390, 844, 'dark', 'home-mobile-dark');
  results.push(await boot(1365, 768, 'light'));
  await evaluate(`document.querySelector('[data-testid="studio-open-settings"]')?.click(); true`);
  await wait(300);
  await evaluate(`Array.from(document.querySelectorAll('[role="button"]')).find(e => e.textContent?.trim() === 'Lado a lado')?.click(); true`);
  await evaluate(`Array.from(document.querySelectorAll('[role="button"]')).find(e => e.textContent?.trim() === 'Duas')?.click(); true`);
  await evaluate(`document.querySelector('[data-testid="studio-popup-confirm"]')?.click(); true`);
  await wait(500);
  await screenshot(cdp, path.join(outDir, 'studio-landscape-side-by-side-two-pages.png'));
  await evaluate(`document.querySelector('[data-testid="studio-open-settings"]')?.click(); true`);
  await wait(300);
  await screenshot(cdp, path.join(outDir, 'studio-landscape-light-som-popup.png'));
  await evaluate(`document.querySelector('[data-testid="studio-popup-close"]')?.click(); true`);
  await wait(250);
  await boot(1365, 768, 'light');
  await screenshot(cdp, path.join(outDir, 'studio-keyboard-handle-landscape.png'));

  results.push(await boot(1365, 768, 'dark'));
  results.push(await boot(1365, 768, 'light', 'side'));
  await screenshot(cdp, path.join(outDir, 'studio-desktop-side-by-side.png'));
  results.push(await boot(844, 390, 'light', 'side'));
  await screenshot(cdp, path.join(outDir, 'studio-mobile-landscape-side-fallback.png'));
  results.push(await boot(390, 844, 'light'));
  await evaluate(`document.querySelector('[data-testid="studio-open-settings"]')?.click(); true`);
  await wait(300);
  await screenshot(cdp, path.join(outDir, 'studio-portrait-light-som-popup.png'));

  results.push(await boot(390, 844, 'dark'));
  await evaluate(`document.querySelector('[data-testid="studio-open-settings"]')?.click(); true`);
  await wait(300);
  await screenshot(cdp, path.join(outDir, 'studio-portrait-dark-som-popup.png'));
  await evaluate(`document.querySelector('[data-testid="studio-popup-close"]')?.click(); true`);
  await wait(250);
  await screenshot(cdp, path.join(outDir, 'studio-keyboard-handle-portrait.png'));

  // Popup da estante integrado ao Estúdio, sem desmontar o teclado.
  await setViewport(1365, 900);
  await cdp.send('Page.navigate', { url: origin + '/studio?openLibrary=1' });
  await wait(2200);
  await screenshot(cdp, path.join(outDir, 'library-popup-desktop.png'));
  await setViewport(390, 844);
  await cdp.send('Page.navigate', { url: origin + '/studio?openLibrary=1' });
  await wait(1800);
  await screenshot(cdp, path.join(outDir, 'library-popup-mobile.png'));
  await setViewport(1365, 900);
  await cdp.send('Page.navigate', { url: origin + '/studio?openLibrary=1' });
  await wait(1800);
  await evaluate(`document.querySelector('[data-testid="library-pdf-example"]')?.click(); true`);
  await wait(1200);
  await screenshot(cdp, path.join(outDir, 'library-local-pdf-opened.png'));

  // Três documentos institucionais: desktop e mobile.
  for (const route of ['terms', 'privacy', 'cookies']) {
    await setViewport(1440, 900);
    await cdp.send('Page.navigate', { url: origin + '/legal/' + route });
    await wait(1200);
    await screenshot(cdp, path.join(outDir, 'legal-' + route + '-desktop.png'));
    await setViewport(390, 844);
    await wait(250);
    await screenshot(cdp, path.join(outDir, 'legal-' + route + '-mobile.png'));
  }

  fs.writeFileSync(path.join(outDir, 'layout-measurements.json'), JSON.stringify({ results, consoleErrors }, null, 2));
  console.log(JSON.stringify({ screenshots: fs.readdirSync(outDir), results, consoleErrors }, null, 2));
  cdp.ws.close();
})().catch((error) => { console.error(error); process.exitCode = 1; });
