const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');
const origin = 'http://127.0.0.1:8081';
const widths = [320, 390, 768, 980, 1280, 1920];
const routes = [
  { route: '/', marker: 'home-screen', action: 'home-card-studio' },
  { route: '/studio', marker: 'studio-screen', action: 'studio-play-toggle' },
  { route: '/metronome', marker: 'metronome-screen', action: 'metronome-play-pause' },
  { route: '/tuner', marker: 'tuner-screen', action: 'tuner-note' },
  { route: '/settings', marker: 'settings-screen', action: 'theme-section-toggle' },
  { route: '/hymnals', marker: 'hymnals-screen', action: 'hymnals-add-pdf' },
];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const target = (await fetch('http://127.0.0.1:9222/json').then((r) => r.json()))
    .find((item) => item.type === 'page' && item.url?.startsWith(origin));
  if (!target) throw new Error('Chrome target not found');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
  let seq = 0;
  const pending = new Map();
  ws.on('message', (raw) => {
    const message = JSON.parse(raw.toString());
    if (message.id && pending.has(message.id)) {
      const callback = pending.get(message.id);
      pending.delete(message.id);
      message.error ? callback.reject(new Error(message.error.message)) : callback.resolve(message.result);
    }
  });
  function send(method, params = {}) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); reject(new Error('timeout ' + method)); }
      }, 10000);
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result?.value;
  }
  const results = [];
  for (const route of routes) {
    await send('Page.navigate', { url: origin + route.route });
    await wait(1200);
    let markerReady = false;
    for (let i = 0; i < 30; i++) {
      markerReady = await evaluate("!!document.querySelector('[data-testid=\"" + route.marker + "\"]')");
      if (markerReady) break;
      await wait(200);
    }
    if (!markerReady) throw new Error('Screen not rendered: ' + route.route);

    if (route.route === '/studio') {
      await evaluate("document.querySelector('[data-testid=\"studio-open-library\"]')?.click(); true");
      await wait(150);
      await evaluate("document.querySelector('[data-testid=\"library-example\"]')?.click(); true");
      await wait(300);
    }
    if (route.route === '/hymnals') {
      await evaluate("document.querySelector('[data-testid=\"hymnals-open-demo-pdf\"]')?.click(); true");
      await wait(500);
    }

    for (const width of widths) {
      await send('Emulation.setDeviceMetricsOverride', {
        width, height: 900, deviceScaleFactor: 1, mobile: width < 520,
        screenWidth: width, screenHeight: 900,
      });
      await wait(500);
      const measurement = await evaluate(
        "(() => {" +
        "const root=document.querySelector('[data-testid=\"" + route.marker + "\"]');" +
        "const r=root?.getBoundingClientRect();" +
        "const e=document.querySelector('[data-testid=\"" + route.action + "\"]');" +
        "const a=e?.getBoundingClientRect();" +
        "return {route:'" + route.route + "',width:innerWidth,documentWidth:document.documentElement.scrollWidth," +
        "horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1," +
        "rootWidth:r?.width??null," +
        "primaryAction:a?{x:a.x,y:a.y,width:a.width,height:a.height,visible:a.bottom>0&&a.top<innerHeight}:null," +
        "scoreKeys:document.querySelectorAll('[data-testid^=key-]').length," +
        "pdfPage:!!document.querySelector('[data-testid=hymnals-pdf-page]')};})()"
      );
      results.push(measurement);
    }
  }
  const report = {
    widths,
    routes: routes.map((x) => x.route),
    results,
    overflowCases: results.filter((x) => x.horizontalOverflow),
  };
  fs.writeFileSync(
    path.join(process.cwd(), 'docs/evidence/phase-2/redesign/responsive-report.json'),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify({
    measurements: results.length,
    overflowCases: report.overflowCases,
    pdfRenderedAt: results.filter((x) => x.route === '/hymnals' && x.pdfPage).length,
  }, null, 2));
  ws.close();
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
