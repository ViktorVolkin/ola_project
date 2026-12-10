// Read-only staging audit. Run from repo root with Node 24 and existing Playwright.
import { writeFile } from 'node:fs/promises';
import { imageQuality, imageTarget } from '../studio/lib/image-quality.mjs';
const output = process.argv[2] ?? 'ola-image-audit-006f.json';
const base = process.env.OLA_AUDIT_ORIGIN ?? 'http://localhost:3001';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw Error('Use a local staging build origin.');
const query = '*[_type in ["product","homePage","aboutPage","weddingsPage","balloonsPage","contactPage","bouquetsPage"] && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]';
const endpoint = new URL('https://zhn2ddaj.api.sanity.io/v2025-02-19/data/query/staging');
endpoint.searchParams.set('query',query); endpoint.searchParams.set('perspective','published');
const headers = process.env.OLA_AUDIT_READ_TOKEN ? {Authorization:`Bearer ${process.env.OLA_AUDIT_READ_TOKEN}`} : {};
const response = await fetch(endpoint,{headers,signal:AbortSignal.timeout(60000)});
if (!response.ok) throw Error(`Staging query failed: HTTP ${response.status}. For private dataset use OLA_AUDIT_READ_TOKEN locally.`);
const {result: docs} = await response.json();
if (!Array.isArray(docs) || !docs.length) throw Error('No staging documents returned.');
const inventory=[];
function visit(value,doc,path=[]){
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {value.forEach((v,i)=>visit(v,doc,[...path,i]));return;}
  if (value._type==='image' || (typeof value.asset?._ref==='string' && value.asset._ref.startsWith('image-'))) {
    const target=imageTarget(doc._type,path), quality=imageQuality(value,target);
    inventory.push({id:doc._id,type:doc._type,slug:doc.slug?.current,path:path.join('.'),active:doc.active,asset:value.asset?._ref,status:!target?'UNUSED':!quality?'NOT VERIFIED':quality.message?'WARNING':'PASS',quality});
    return;
  }
  for(const [key,v] of Object.entries(value)) visit(v,doc,[...path,key]);
}
docs.forEach(d=>visit(d,d));
const active=docs.filter(d=>d._type==='product'&&d.active===true);
const invalidSlugs=active.filter(d=>!(/^[a-z0-9][a-z0-9-]{0,95}$/.test(d.slug?.current??''))).map(d=>d._id);
const slugs=[...new Set(active.map(d=>d.slug?.current).filter(s=>/^[a-z0-9][a-z0-9-]{0,95}$/.test(s??'')))];
const routes=['','/about','/bouquets','/balloons','/weddings-events','/contact','/catalog',...slugs.map(s=>`/catalog/${s}`)];
const report={date:new Date().toISOString(),dataset:'staging',documentCount:docs.length,activeProducts:active.length,invalidSlugs,inventory,coverage:{inventory:'All returned published documents, including inactive products; drafts excluded',browser:'English all routes at 390/2x and 1440/1x; editorial templates also 768/2x; other locales not measured; offscreen carousel slides not necessarily requested',limitations:'Browser geometry and observed requests only; visual composition, field LCP/CLS, decoded response dimensions, and every gallery state require separate checks'},pages:[]};
const save=()=>writeFile(output,JSON.stringify(report,null,2));
await save();
if(process.env.OLA_AUDIT_INVENTORY_ONLY==='1'){console.log(`Inventory saved: ${output}`);process.exit(0);}
const {chromium}=await import('@playwright/test');
const browser=await chromium.launch({headless:true});
try {
 for(const route of routes){
  for(const [width,dpr] of (route.startsWith('/catalog/')?[[390,2],[1440,1]]:[[390,2],[768,2],[1440,1]])){
   const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:dpr});
   const result={route:`/en${route}`,width,dpr,requests:[],images:[],errors:[]};
   try{
    const page=await context.newPage();
    page.on('pageerror',e=>result.errors.push(e.message));
    const cdp=await context.newCDPSession(page); await cdp.send('Network.enable');
    const requests=new Map();
    cdp.on('Network.responseReceived',e=>{if(e.type==='Image')requests.set(e.requestId,{url:e.response.url,status:e.response.status,mime:e.response.mimeType});});
    cdp.on('Network.loadingFinished',e=>{const r=requests.get(e.requestId);if(r)r.bytes=e.encodedDataLength;});
    await page.addInitScript(()=>{window.__olaVitals={lcp:null,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__olaVitals.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__olaVitals.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}});
    const res=await page.goto(base+result.route,{waitUntil:'domcontentloaded',timeout:30000});result.status=res?.status();
    await page.waitForLoadState('load',{timeout:15000}).catch(()=>{});await page.waitForTimeout(500);
    result.initialVitals=await page.evaluate(()=>window.__olaVitals);
    // Trigger normal lazy-loading without opening dialogs or changing CMS state.
    await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight&&y<150000;y+=650){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,70));}});
    await page.waitForTimeout(500);
    result.images=await page.locator('img').evaluateAll(imgs=>imgs.map(i=>{const r=i.getBoundingClientRect();return {src:i.getAttribute('src'),currentSrc:i.currentSrc,srcset:i.getAttribute('srcset'),pictureSources:[...(i.closest('picture')?.querySelectorAll('source')??[])].map(s=>({srcset:s.srcset,sizes:s.sizes,media:s.media})),sizes:i.getAttribute('sizes'),loading:i.loading,fetchPriority:i.fetchPriority,cssWidth:r.width,cssHeight:r.height,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,complete:i.complete,objectFit:getComputedStyle(i).objectFit,alt:i.alt};}));
    result.requests=[...requests.values()];result.finalVitals=await page.evaluate(()=>window.__olaVitals);
    result.broken=result.images.filter(i=>i.cssWidth>0&&i.cssHeight>0&&i.complete&&!i.naturalWidth);
   }catch(e){result.errors.push(String(e));}finally{await context.close();}
   report.pages.push(result);console.log(`${result.route} ${width}/${dpr}: ${result.status??'ERROR'}; ${result.images.length} images; ${result.errors.length} errors`);await save();
  }
 }
}finally{await browser.close();await save();}
console.log(`Audit saved: ${output}`);
