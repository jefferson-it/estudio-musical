const puppeteer=require('/home/jefferson/.npm/_npx/4b4c857f6efdfb61/node_modules/puppeteer');
const fs=require('fs'),path=require('path'),http=require('http');
const root='/tmp/studio-engraving-web-final';
const out=path.resolve('docs/evidence/phase-2/score-engraving');
const origin='http://127.0.0.1:5094';
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,origin); let p=path.join(root,u.pathname);
 if (/^\/fixture\/\d+$/.test(u.pathname)) {const n=u.pathname.split('/').pop();const d=fs.readdirSync('.catalog-dist/versions').find(v=>fs.existsSync('.catalog-dist/versions/'+v+'/hymns/hino-'+n+'/score.musicxml'));p=path.resolve('.catalog-dist/versions',d,'hymns','hino-'+n,'score.musicxml');}
 if(!fs.existsSync(p)||fs.statSync(p).isDirectory())p=path.join(root,'index.html');
 const ext=path.extname(p);res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2','.wav':'audio/wav'})[ext]||'application/octet-stream');
 fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(5094,'127.0.0.1',r));
 const browser=await puppeteer.launch({headless:true,executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});
 try{
 const page=await browser.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const version=fs.readdirSync('.catalog-dist/versions').find(v=>fs.existsSync('.catalog-dist/versions/'+v+'/hymns/hino-1/score.musicxml'));
 const score=n=>path.resolve('.catalog-dist/versions',version,'hymns','hino-'+n,'score.musicxml');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function boot(w,h,zoom,n){
 await page.setViewport({width:w,height:h});
 await page.goto(origin+'/studio');
 await page.evaluate((zoom)=>{localStorage.setItem('@studio-music/terms-acceptance/v1',JSON.stringify({version:'2026.1-provisorio',acceptedAt:new Date().toISOString()}));localStorage.setItem('@studio-music/settings/v1',JSON.stringify({themePreference:'dark',themeId:'classic',textSize:'normal',highContrast:false,reduceMotion:false}));localStorage.setItem('@studio-music/studio-layout/v2',JSON.stringify({arrangement:'stacked',keyboardHeight:180,pageMode:'single',scoreZoom:zoom}));},zoom);
 await page.goto(origin+'/studio?fileUri='+encodeURIComponent(origin+'/fixture/'+n)+'&fileName=hino-'+n+'.musicxml');
 try{await page.waitForSelector('[data-testid="music-staff"]',{timeout:15000});}catch(e){console.log(await page.evaluate(()=>document.body.innerText.slice(0,2200)));throw e;}await wait(500);
 }
 const results=[];
 for(const [name,w,h,z,n] of [['hino-1-desktop',1920,1080,1,1],['hino-1-full-app',1600,1500,1,1],['hino-1-landscape',844,390,.75,1],['hino-277-dense',1365,768,1.25,277]]){
 await boot(w,h,z,n);
 const svg=await page.$('[data-testid="music-staff"]');
 const geometry=await svg.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,viewBox:el.getAttribute('viewBox'),notes:el.querySelectorAll('[data-testid^="note-"]').length,voices:[...new Set([...el.querySelectorAll('[data-testid^="note-"]')].map(n=>n.getAttribute('data-testid').split('-').slice(1,2).join('-')))]}));
 await page.screenshot({path:path.join(out,name+'.png')});
 if(name==='hino-1-desktop'){
 const cdp=await page.createCDPSession(); const box=await svg.boundingBox();
 const data=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:box.x,y:box.y,width:box.width,height:box.height,scale:1}});
 fs.writeFileSync(path.join(out,'hino-1-page.png'),Buffer.from(data.data,'base64'));
 // Export SVG from the live DOM and render the same nodes in an isolated document for full-page evidence (not an app screenshot).
 const markup=await svg.evaluate(e=>new XMLSerializer().serializeToString(e));
 const full=await browser.newPage();await full.setViewport({width:Math.ceil(box.width),height:Math.ceil(box.height)});
 await full.setContent('<body style="margin:0">'+markup+'</body>');
 await full.screenshot({path:path.join(out,'hino-1-page-isolated.png')});await full.close();
 }
 if(name==='hino-277-dense'){
 const next=await page.$('[data-testid="studio-page-next"]');
 if(next){await next.click();await wait(500);await page.screenshot({path:path.join(out,'hino-277-next-page.png')});}
 }
 results.push({name,geometry,zoom:z});
 }
 fs.writeFileSync(path.join(out,'visual-measurements.json'),JSON.stringify({results,errors},null,2));console.log(JSON.stringify({results,errors},null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
