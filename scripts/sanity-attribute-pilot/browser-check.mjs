// Real local Chromium, explicitly synthetic public-page fixtures; no Studio,
// draft-mode requests, credentials, mutation or remote asset/API transport.
import {chromium} from "@playwright/test";
import {readFileSync, writeFileSync, mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
const root="/root/deliverables/ola-sanity-attribute-optimization-002-pilot";
const phase=process.argv[2];
if (!["before","after"].includes(phase)) throw Error("phase required");
const run=process.argv[3] ?? "initial";
if (!/^[a-z0-9-]+$/.test(run)) throw Error("safe run label required");
const out=`${root}/browser/${run}/${phase}`;mkdirSync(out,{recursive:true});
const image=readFileSync(`${root}/synthetic-browser-image.png`);
const browser=await chromium.launch({headless:true});
const results=[];
try {
  for (const locale of ["en","ru","sr"]) for (const width of [390,1440]) for (const route of ["bouquets","balloons"]) {
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce",deviceScaleFactor:1});
    const page=await context.newPage();
    const errors=[],blocked=[],assets=[],assetReads=[];
    page.on("response",response=>{
      const url=new URL(response.url());
      if (url.hostname==="localhost" && url.pathname.startsWith("/_next/static/") && /\.(js|css|woff2?)(?:\?|$)/.test(url.pathname)) assetReads.push(response.body().then(body=>assets.push({url:url.pathname+url.search,sha256:createHash("sha256").update(body).digest("hex"),bytes:body.length})).catch(()=>{}));
    });
    page.on("pageerror",error=>errors.push(error.message));
    await context.route("**/*",async request=>{
      const url=new URL(request.request().url());
      if (url.pathname==="/_next/image" || url.hostname==="cdn.sanity.io") return request.fulfill({status:200,contentType:"image/png",body:image});
      if (url.hostname!=="localhost") {blocked.push(url.origin+url.pathname);return request.abort();}
      if (url.pathname.startsWith("/api/draft-mode/")) throw Error("Draft route forbidden");
      return request.continue();
    });
    const response=await page.goto(`http://localhost:3001/${locale}/${route}`,{waitUntil:"networkidle",timeout:120000});
    if (response.status()!==200) throw Error(`HTTP ${response.status()}`);
    await page.addStyleTag({content:"nextjs-portal {display:none !important}"});
    await page.evaluate(async()=>{await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]);});
    for (let y=0;y<await page.evaluate(()=>document.body.scrollHeight);y+=800) {await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(70);}
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(700);
    const measurements=await page.evaluate(()=>{
      const rect=element=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height};};
      return {locale:document.documentElement.lang,text:document.querySelector("main").innerText,
        geometry:[...document.querySelectorAll("main h1,main h2,main h3,main img")].map(element=>({tag:element.tagName,text:element.tagName==="IMG" ? element.getAttribute("alt") : element.textContent,rect:rect(element),fit:getComputedStyle(element).objectFit,position:getComputedStyle(element).objectPosition,src:element.tagName==="IMG" ? element.getAttribute("src") : null})),
        cardLinks:[...document.querySelectorAll('main a[href*="collection="]')].map(a=>a.getAttribute("href")),
        publicAnnotations:document.querySelectorAll("main [data-sanity]").length,
        dimensions:{width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,height:document.body.scrollHeight}};
    });
    if (!measurements.text.includes("SYNTHETIC")) throw Error("Fixture marker absent");
    if (measurements.publicAnnotations!==0 || errors.length || blocked.length) throw Error(JSON.stringify({errors,blocked,annotations:measurements.publicAnnotations}));
    const screenshot=`${out}/${route}-${locale}-${width}.png`;
    await page.screenshot({path:screenshot,fullPage:true,animations:"disabled"});
    await Promise.all(assetReads);
    results.push({route,locale,width,status:response.status(),measurements,screenshot,errors,blocked,servedAssets:assets.sort((a,b)=>a.url.localeCompare(b.url))});
    writeFileSync(`${out}/results.json`,JSON.stringify({provenance:"SYNTHETIC local Next webpack development export, native UI; HTTP fixture/image optimizer intercepted; not staging/real CMS",browserVersion:browser.version(),results},null,2));
    console.log(`${phase} ${route} ${locale} ${width} PASS`);
    await context.close();
  }
} finally {await browser.close();}
