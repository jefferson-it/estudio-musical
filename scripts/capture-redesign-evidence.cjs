const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');

const origin = 'http://127.0.0.1:8081';
const outDir = path.join(process.cwd(), 'docs/evidence/phase-2/redesign');
fs.mkdirSync(outDir, { recursive: true });
const errors = [];
let requestId = 0;
const pending = new Map();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const targets = await fetch('http://127.0.0.1:9222/json').then((response) => response.json());
  const target = targets.find((item) => item.type === 'page' && item.url?.startsWith(origin));
  if (!target) throw new Error('Chrome DevTools target not found for ' + origin);

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });

  ws.on('message', (raw) => {
    const message = JSON.parse(raw.toString());
    if (message.method === 'Runtime.exceptionThrown') {
      errors.push({
        type: 'exception',
        text: message.params.exceptionDetails?.exception?.description ||
          message.params.exceptionDetails?.text || 'Runtime exception',
      });
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push({
        type: 'console',
        text: (message.params.args || []).map((arg) => arg.value || arg.description || '').join(' '),
      });
    }
    if (message.id && pending.has(message.id)) {
      const callbacks = pending.get(message.id);
      pending.delete(message.id);
      message.error ? callbacks.reject(new Error(message.error.message)) : callbacks.resolve(message.result);
    }
  });

  function send(method, params = {}) {
    const id = ++requestId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        reject(new Error('CDP timeout: ' + method));
      }, 15000);
    });
  }

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result?.value;
  }

  async function setViewport(width, height) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 520,
      screenWidth: width,
      screenHeight: height,
    });
  }

  async function shot(name) {
    const image = await send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
    });
    fs.writeFileSync(path.join(outDir, name), Buffer.from(image.data, 'base64'));
  }

  async function openRoute(route, width, height, theme) {
    await setViewport(width, height);
    await send('Page.navigate', { url: origin + route });
    await wait(2800);
    const settings = JSON.stringify({
      themePreference: theme,
      themeId: 'classic',
      textSize: 'normal',
      highContrast: false,
      reduceMotion: false,
    });
    await evaluate(
      "localStorage.setItem('@studio-music/terms-acceptance/v1'," +
      "JSON.stringify({version:'2026.1-provisorio',acceptedAt:new Date().toISOString()}));" +
      "localStorage.setItem('@studio-music/settings/v1'," + JSON.stringify(settings) + ");" +
      "location.reload(); true"
    );
    await wait(2800);
  }

  async function ready(testId) {
    for (let i = 0; i < 60; i++) {
      const exists = await evaluate(
        "!!document.querySelector('[data-testid=\"" + testId + "\"]')"
      );
      if (exists) return true;
      await wait(300);
    }
    throw new Error('Missing screen marker: ' + testId);
  }

  async function captureScreen(route, marker, name, width, height, theme, interaction) {
    await openRoute(route, width, height, theme);
    await ready(marker);
    if (interaction) await interaction();
    await wait(450);
    await shot(name);
    return evaluate(
      "(() => {" +
      "const root=document.querySelector('[data-testid=\"" + marker + "\"]');" +
      "const r=root?.getBoundingClientRect();" +
      "const a=root?.querySelector('button,[role=button]')?.getBoundingClientRect();" +
      "return {viewport:{width:innerWidth,height:innerHeight}," +
      "document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}," +
      "horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1," +
      "root:r?{x:r.x,y:r.y,width:r.width,height:r.height}:null," +
      "firstAction:a?{x:a.x,y:a.y,width:a.width,height:a.height,visible:a.bottom>0&&a.top<innerHeight}:null};" +
      "})()"
    );
  }

  const screenshots = [];
  const geometry = [];
  const variants = [
    { width: 1440, height: 900, label: 'desktop' },
    { width: 390, height: 844, label: 'mobile' },
  ];
  const pages = [
    { route: '/', marker: 'home-screen', prefix: 'home' },
    { route: '/studio', marker: 'studio-screen', prefix: 'studio' },
    { route: '/metronome', marker: 'metronome-screen', prefix: 'metronome' },
    { route: '/tuner', marker: 'tuner-screen', prefix: 'tuner' },
    { route: '/settings', marker: 'settings-screen', prefix: 'settings' },
  ];

  for (const page of pages) {
    for (const viewport of variants) {
      for (const theme of ['light', 'dark']) {
        const name = 'redesign-' + page.prefix + '-' + viewport.label + '-' + theme + '.png';
        const interaction = page.prefix === 'studio'
          ? async () => {
              const visible = await evaluate("!!document.querySelector('[data-testid=\"library-example\"]')");
              if (!visible) await evaluate("document.querySelector('[data-testid=\"studio-open-library\"]')?.click(); true");
              await wait(200);
              await evaluate("document.querySelector('[data-testid=\"library-example\"]')?.click(); true");
            }
          : page.prefix === 'settings'
            ? async () => { await evaluate("document.querySelector('[data-testid=\"theme-section-toggle\"]')?.click(); true"); }
            : undefined;
        geometry.push({
          screenshot: name,
          ...(await captureScreen(page.route, page.marker, name, viewport.width, viewport.height, theme, interaction)),
        });
        screenshots.push(name);
      }
    }
  }

  const shelfName = 'redesign-studio-shelf-popup-desktop-light.png';
  await openRoute('/studio', 1440, 900, 'light');
  await ready('studio-screen');
  await evaluate("document.querySelector('[data-testid=\"studio-open-library\"]')?.click(); true");
  await wait(350);
  await shot(shelfName);
  screenshots.push(shelfName);

  for (const viewport of variants) {
    for (const theme of ['light', 'dark']) {
      const name = 'redesign-hymnals-' + viewport.label + '-' + theme + '-pdf.png';
      geometry.push({
        screenshot: name,
        ...(await captureScreen(
          '/hymnals',
          'hymnals-screen',
          name,
          viewport.width,
          viewport.height,
          theme,
          async () => {
            const empty = await evaluate("!!document.querySelector('[data-testid=\"hymnals-open-demo-pdf\"]')");
            if (empty) await evaluate("document.querySelector('[data-testid=\"hymnals-open-demo-pdf\"]')?.click(); true");
            await wait(1100);
          },
        )),
      });
      screenshots.push(name);
    }
  }

  const responsive = [];
  for (const width of [320, 390, 768, 980, 1280, 1920]) {
    await openRoute('/', width, 900, 'light');
    await ready('home-screen');
    responsive.push(await evaluate(
      "(() => {const e=document.querySelector('[data-testid=\"home-card-studio\"]');const r=e?.getBoundingClientRect();" +
      "return {width:innerWidth,documentWidth:document.documentElement.scrollWidth," +
      "horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1," +
      "primaryAction:r?{x:r.x,y:r.y,width:r.width,height:r.height,visible:r.bottom>0&&r.top<innerHeight}:null};})()"
    ));
  }

  fs.writeFileSync(path.join(outDir, 'capture-report.json'), JSON.stringify({
    screenshots, geometry, responsive, consoleErrors: errors,
  }, null, 2));
  console.log(JSON.stringify({
    screenshotCount: screenshots.length, screenshots, responsive, consoleErrors: errors,
  }, null, 2));
  ws.close();
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
