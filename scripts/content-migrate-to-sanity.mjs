import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {published} from './content-diff.mjs';
import {pages,compare,technicalIds,leaves,mappingSource} from './content-diff/core.mjs';
import {assertMapping} from './content-sync.mjs';
import {inspectJSON} from './content-sync/json.mjs';
import {locales,hash,inventorySchema,classifyText,classifyImage,validateDocuments,countBy,proposalFor,guardAltImage,assertFrozen,object} from './content-migrate-to-sanity/core.mjs';
import {strictJSON,imageConstants,localImage,assetInfo,sourceFiles,fingerprints} from './content-migrate-to-sanity/sources.mjs';
import {readerCoverage} from './content-migrate-to-sanity/readers.mjs';

export function argumentsFor(args) {
  const options = {approvedPlan:null,approvedSha256:null};
  const seen = new Set();
  for (let i=0;i<args.length;i++) {
    const key = args[i];
    if (!['--dry-run','--approved-plan','--approved-sha256'].includes(key) || seen.has(key)) throw Error('Only read-only dry-run is supported; --write is deliberately unavailable');
    seen.add(key);
    if (key === '--dry-run') continue;
    const value = args[++i];
    if (!value || value.startsWith('--')) throw Error('Missing argument');
    options[key === '--approved-plan' ? 'approvedPlan' : 'approvedSha256'] = value;
  }
  if (!!options.approvedPlan !== !!options.approvedSha256 || options.approvedSha256 && !/^[a-f0-9]{64}$/.test(options.approvedSha256)) throw Error('Both pinned approval arguments required');
  return options;
}
export function readOnlyTransport(config, fetcher = fetch, requests = []) {
  if (!/^[a-z0-9-]+$/.test(config.projectId || '') || !/^[a-z0-9_-]+$/.test(config.dataset || '')) throw Error('Invalid public configuration');
  const host = `${config.projectId}.api.sanity.io`, pathname = `/v2025-02-19/data/query/${config.dataset}`;
  return async (url, options = {}) => {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.host !== host || u.pathname !== pathname || u.username || u.password || u.hash || options.method !== 'GET' || options.body !== undefined) throw Error('Read-only transport refused request');
    if (!['published','raw'].includes(u.searchParams.get('perspective'))) throw Error('Explicit read perspective required');
    requests.push({method:'GET',host,path:pathname,perspective:u.searchParams.get('perspective')});
    return fetcher(u,{...options,redirect:'error'});
  };
}
async function query(config, text, perspective, transport, token) {
  const url = new URL(`https://${config.projectId}.api.sanity.io/v2025-02-19/data/query/${config.dataset}`);
  url.searchParams.set('query',text); url.searchParams.set('perspective',perspective);
  const response = await transport(url,{method:'GET',signal:AbortSignal.timeout(10000),...(token ? {headers:{Authorization:`Bearer ${token}`}} : {})});
  if (!response.ok) throw Error('Read request failed');
  const body = await response.json();
  if (!Array.isArray(body.result)) throw Error('Invalid read response');
  return body.result;
}
function clean(doc) {
  if (Array.isArray(doc)) return doc.map(clean);
  if (object(doc)) return Object.fromEntries(Object.entries(doc).filter(([k])=>k !== '_system').map(([k,v])=>[k,clean(v)]));
  return doc;
}
export async function planMigration(dependencies = {}) {
  const root = path.resolve(dependencies.root || process.cwd());
  const schemaBefore = hash(await fs.readFile(path.join(root,'studio/sanity.config.js')));
  const config = dependencies.config || (await import('./../studio/sanity.config.js')).default;
  const paths = await sourceFiles(root), before = await fingerprints(root,paths);
  if (before['studio/sanity.config.js'] !== schemaBefore || before['scripts/content-diff/mapping.json'] !== hash(mappingSource)) throw Error('Stale loaded schema/mapping input');
  const mapping = await strictJSON(path.join(root,'scripts/content-diff/mapping.json'));
  assertMapping(mapping,pages);
  const imageMapping = await strictJSON(path.join(root,'scripts/content-migrate-to-sanity/images.json'));
  const report = {version:1,createdAt:new Date().toISOString(),mode:'read-only-plan',applied:false,executable:false,target:{projectId:config.projectId,dataset:config.dataset},selection:[...pages],locales:[...locales],source:{files:before,assets:{}},remote:{perspective:'published',status:'pending',documents:[],assetsStatus:'pending',draftsStatus:'unknown',drafts:[]},requests:[],records:[],images:[],coverage:{schema:{},localOnly:[],seo:[],sharedEditorial:[],decorativeAlts:[],unsupported:[]},proposals:[],blockers:[],matrix:[],totals:{}};
  const block = (kind,page = null) => report.blockers.push({kind,page});
  const schemas = {}, locals = {}, ids = {}, constants = {}, localAssets = {};
  for (const page of pages) {
    schemas[page] = inventorySchema(config.schema.types.find(t=>t.name===`${page}Page`));
    report.coverage.schema[page] = schemas[page];
    ids[page] = technicalIds(page,root);
    locals[page] = {};
    for (const locale of locales) locals[page][locale] = await strictJSON(path.join(root,`src/i18n/messages/${page}/${locale}.json`));
    for (const p of schemas[page].unsupported) { report.coverage.unsupported.push({page,path:p,status:'UNSUPPORTED_FIELD'}); block('UNSUPPORTED_FIELD',page); }
    constants[page] = imageConstants(await fs.readFile(path.join(root,`src/content/${page}.ts`),'utf8'),page === 'bouquets' ? 'bouquetImages' : `${page}Images`);
    localAssets[page] = {};
    for (const [cms,selector] of Object.entries(imageMapping[page] || {})) {
      if (!schemas[page].images.includes(cms)) throw Error('Image mapping not in schema');
      try {
        const info = await assetInfo(root,localImage(constants[page],selector));
        localAssets[page][cms] = info;
        report.source.assets[info.path] = info.sha256;
      } catch { localAssets[page][cms] = null; block(`MISSING_ASSET:${cms}`,page); }
    }
  }
  const transport = readOnlyTransport(config,dependencies.fetcher,report.requests);
  let docs = null, assets = [], drafts = [];
  try {
    docs = clean(await published(config,pages,transport));
    report.remote.status = 'ok';
  } catch { docs = null; report.remote.status = 'NETWORK_UNAVAILABLE'; block('NETWORK_UNAVAILABLE'); }
  if (docs) {
    try {
      validateDocuments(docs,pages);
      report.remote.documents = docs.map(d=>({id:d._id,type:d._type,revision:d._rev,updatedAt:d._updatedAt ?? null,sha256:hash(JSON.stringify(d))}));
    } catch { docs = null; report.remote.status = 'INVALID_COHORT'; block('INVALID_COHORT'); }
  }
  if (docs) {
    try {
      assets = await query(config,'*[_type == "sanity.imageAsset"]{_id,_type,_rev,sha1hash,size,mimeType,metadata{dimensions}}','published',transport);
      if (assets.some(a=>!object(a) || a._type !== 'sanity.imageAsset' || typeof a._id !== 'string') || new Set(assets.map(a=>a._id)).size !== assets.length) throw Error('Invalid asset response');
      report.remote.assetsStatus = 'ok';
      report.remote.assetMetadataSha256 = hash(JSON.stringify([...assets].sort((a,b)=>a._id.localeCompare(b._id))));
    } catch { report.remote.assetsStatus = 'NETWORK_UNAVAILABLE'; block('ASSET_METADATA_UNAVAILABLE'); }
    const token = dependencies.readToken ?? process.env.SANITY_API_READ_TOKEN;
    if (token) {
      try {
        drafts = clean(await query(config,`*[_id in [${pages.map(p=>JSON.stringify(`drafts.${p}Page`)).join(',')}]]`,'raw',transport,token));
        if (drafts.some(d=>!pages.some(p=>d._id===`drafts.${p}Page` && d._type===`${p}Page`) || typeof d._rev !== 'string') || new Set(drafts.map(d=>d._id)).size !== drafts.length) throw Error('Invalid draft result');
        report.remote.draftsStatus = 'authenticated_read';
        report.remote.drafts = drafts.map(d=>({id:d._id,revision:d._rev,sha256:hash(JSON.stringify(d))}));
      } catch { report.remote.draftsStatus = 'unavailable'; block('DRAFT_READ_UNAVAILABLE'); }
    } else block('DRAFT_VISIBILITY_UNKNOWN');
  }
  for (const page of pages) {
    const doc = docs?.find(d=>d._id===`${page}Page`);
    const draft = drafts.find(d=>d._id===`drafts.${page}Page`);
    const remoteStatus = !docs ? report.remote.status : !doc ? 'MISSING_DOCUMENT' : null;
    if (docs && !doc) block('MISSING_DOCUMENT',page);
    if (draft) block('DRAFT_CONFLICT',page);
    for (const locale of locales) {
      const comparisons = compare(page,locale,locals[page][locale],doc || {},schemas[page].text,ids[page]);
      const mapped = comparisons.filter(r=>r.localPath && r.sanityPath);
      for (const field of schemas[page].text) {
        const path = `${field}.${locale}`, source = mapped.filter(r=>r.sanityPath === path);
        if (source.length > 1) throw Error('Duplicate text correspondence');
        const s = source[0], classified = classifyText(doc || {},path,s?.localValue);
        const row = {page,locale,kind:/alt\d*$|imageAlt$/i.test(field)?'alt':'text',path,localFile:s?.localFile ?? null,localPath:s?.localPath ?? null,localValue:s?.localValue ?? null,cmsValue:classified.value ?? null,cmsPresent:classified.present ?? false,parents:classified.parents,status:remoteStatus || (!s ? 'UNMAPPED_SCHEMA' : classified.status),draftGuard:draft ? 'DRAFT_CONFLICT' : report.remote.draftsStatus === 'authenticated_read' ? 'verified_absent' : 'unknown'};
        report.records.push(row);
      }
      for (const r of comparisons.filter(r=>!r.sanityPath || !r.localPath && !schemas[page].text.some(p=>r.sanityPath===`${p}.${locale}`))) {
        report.coverage.localOnly.push({page,locale,localPath:r.localPath,cmsPath:r.sanityPath,value:r.localValue ?? r.sanityValue,status:r.status === 'LOCAL_ONLY' ? 'CODE_OWNED_UI' : 'UNMAPPED_LOCAL_OR_RAW',reason:r.reason});
      }
      for (const field of ['title','description','ogImage']) report.coverage.seo.push({page,locale,field,status:'BLOCKED_SCHEMA',localSource:field==='title'?'src/app/[locale]/layout.tsx: inherited site.name; no per-page SEO title':null,reason:'No SEO schema slot or six-page metadata reader. No description/OG source; no generated business copy.'});
    }
    for (const cmsPath of schemas[page].images) {
      const local = localAssets[page][cmsPath];
      const c = classifyImage(doc || {},cmsPath,local,assets,report.remote.assetsStatus === 'ok');
      const row = {page,kind:'image',path:cmsPath,local:local ?? null,cmsValue:c.value ?? null,cmsPresent:c.present ?? false,parents:c.parents,status:remoteStatus || (Object.hasOwn(imageMapping[page],cmsPath) && !local ? 'MISSING_ASSET' : c.status),assetId:c.assetId ?? null,draftGuard:draft ? 'DRAFT_CONFLICT' : report.remote.draftsStatus === 'authenticated_read' ? 'verified_absent' : 'unknown',presentation:'Preserve existing image objects/crop/hotspot. Missing-slot identity only; no guessed crop/hotspot conversion; visual approval pending.'};
      report.images.push(row);
      if (['bouquets','contact'].includes(page)) report.coverage.decorativeAlts.push({page,path:cmsPath,status:'INTENTIONAL_DECORATIVE_EMPTY',value:'',reason:'Current component/source uses empty alt; no missing localized alt to invent'});
    }
    report.records = report.records.map(r=>r.page===page ? guardAltImage(r,report.images) : r);
    const proposal = proposalFor(doc,[...report.records.filter(r=>r.page===page),...report.images.filter(r=>r.page===page)],draft ? 'conflict' : report.remote.draftsStatus === 'authenticated_read' ? 'verified_absent' : 'unknown');
    if (proposal) report.proposals.push(proposal);
  }
  for (const page of pages) {
    if (report.records.some(r=>r.page===page && ['UNMAPPED_SCHEMA','INVALID_EXISTING'].includes(r.status)) || report.images.some(r=>r.page===page && ['INVALID_EXISTING','MISSING_ASSET','NO_LOCAL_VALUE'].includes(r.status)) || report.coverage.localOnly.some(r=>r.page===page && r.status==='UNMAPPED_LOCAL_OR_RAW')) block('COVERAGE_OR_EXISTING_VALUE_GAP',page);
  }
  if (report.records.some(r=>r.kind==='alt' && r.status==='EMPTY_FILLABLE' && !r.migrationEligible)) block('ALT_IMAGE_IDENTITY_REVIEW_REQUIRED');
  if (report.images.some(r=>['UPLOAD_NEEDED','EMPTY_REUSE_ASSET'].includes(r.status))) block('NEW_IMAGE_PRESENTATION_REVIEW_REQUIRED');
  block('SEO_BLOCKED_SCHEMA');
  block('SHARED_EDITORIAL_NO_CMS_SLOT');
  for (const locale of locales) {
    const common = await strictJSON(path.join(root,`src/i18n/messages/${locale}.json`));
    for (const [p,v] of leaves(common)) report.coverage.sharedEditorial.push({locale,path:p,value:v,status:p==='Footer.description'?'UNMAPPED_EDITORIAL':'CODE_OWNED_UI',reason:p==='Footer.description'?'Shared editorial footer has no existing CMS document/slot':'Shared UI outside six editorial singletons; not imported'});
  }
  report.coverage.readers = readerCoverage(await strictJSON(path.join(root,'scripts/content-migrate-to-sanity/readers.json')),schemas,before,report.records,report.images);
  for (const page of pages) if (report.coverage.readers.records.some(r=>r.page===page && r.status!=='CMS_BINDING_PRESENT')) block('READER_COVERAGE_GAP',page);
  const after = await fingerprints(root,paths);
  if (JSON.stringify(before) !== JSON.stringify(after)) { block('STALE_SOURCE'); report.proposals = []; }
  for (const [p,digest] of Object.entries(report.source.assets)) if (hash(await fs.readFile(path.join(root,p))) !== digest) { block('STALE_ASSET'); report.proposals = []; }
  for (const page of pages) for (const locale of locales) {
    const rows = report.records.filter(r=>r.page===page && r.locale===locale);
    report.matrix.push({page,locale,total:rows.length,counts:countBy(rows)});
  }
  report.totals = {pageLocales:report.matrix.length,textLeaves:report.records.length,text:countBy(report.records),structurallyEligibleMissingText:report.records.filter(r=>r.status==='EMPTY_FILLABLE' && r.migrationEligible).length,altImageReviewHeld:report.records.filter(r=>r.kind==='alt' && r.status==='EMPTY_FILLABLE' && !r.migrationEligible).length,sharedImageSlots:report.images.length,images:countBy(report.images),seoSlots:report.coverage.seo.length,seo:countBy(report.coverage.seo),localOnly:countBy(report.coverage.localOnly),sharedEditorial:countBy(report.coverage.sharedEditorial)};
  return {report,raw:{published:docs,assets,drafts:report.remote.draftsStatus === 'authenticated_read' ? drafts : null}};
}
export function human(report) {
  return ['# Sanity migration — read-only stage one',`\nCaptured: ${report.createdAt}`,`Target: ${report.target.projectId}/${report.target.dataset}; published=${report.remote.status}; drafts=${report.remote.draftsStatus}.`, '\nNo CMS writes, uploads or publishing. This planner has no write mode.', '\n| Page | Locale | Schema leaves | Status counts |','|---|---|---:|---|',...report.matrix.map(r=>`| ${r.page} | ${r.locale} | ${r.total} | ${JSON.stringify(r.counts)} |`),'\n## Separate totals',JSON.stringify(report.totals,null,2),'\n## Approval blockers',...report.blockers.map(b=>`- ${b.kind}${b.page ? ` (${b.page})` : ''}`),'\nSEO slots are unsupported by the current schema; no fields were invented. Filled-different values remain CMS-owned and are never proposed for replacement. Shared photos are counted once, not per locale. See conflicts.json, asset-plan.json, coverage.json and plan.json for every exact field and value.','\n## Reader coverage — separate from CMS fill counts',report.coverage.readers.scope,JSON.stringify(report.coverage.readers.totals),...report.coverage.readers.pages.map(p=>`- ${p.page}: ${p.status}. ${p.evidence} ${p.limitations}`),'\n| Page | CMS leaf | Reader status | CMS fill status |','|---|---|---|---|',...report.coverage.readers.records.filter(r=>r.status!=='CMS_BINDING_PRESENT').map(r=>`| ${r.page} | ${r.path} | ${r.status} | ${r.cmsStatus} |`),'\nSANITY-FIRST-R1: all listed Weddings category descriptions remain local even when CMS is filled. Adapter remediation requires separate owner permission; no frontend/schema/resolver change is authorized here. Valid binding does not prove active resolver source, rendering, visual parity or fallback independence.','\n## Execution plan (future, separately authorized)','1. Review reader-coverage gaps: separately authorize and verify future adapter remediation before claiming Sanity-first consumption. Review conflicts, mapping, translations, photo rights, decorative alt policy and SEO/shared-editorial schema decisions.','2. Obtain authorized draft visibility; defer all draft-bearing documents. Choose published vs draft target explicitly. No implicit singleton creation.','3. Freeze a new complete plan including source/schema/asset hashes, exact project/dataset, published/draft revisions; approve its byte SHA256 independently after actual Supervisor PASS.','4. Before any side effect, take an independent pre-apply dataset export including assets, pin its snapshot identity and verify a recovery target/restore procedure. Implement/review the separate apply entry point: preflight the entire frozen cohort, all hashes/revisions/drafts and all assets BEFORE any upload/write. Reuse exact verified assets, explicitly approve uploads, then bind returned asset IDs.','5. Use revision-CAS transaction(s), initialization of absent/null objects only, and missing-leaf patches; never replace populated objects/arrays. Uploads are not transaction-atomic and may orphan assets on later failure; report/reconcile, do not auto-delete. No automatic publication of drafts.','6. Read back every changed document/asset. Rerun the audit/idempotence check; validate EN/RU/SR mobile/desktop text, alt, responsive crops and hotspot before future fallback retirement. Current stage proves no visual parity.','\nDaily independent backups and fallback retirement are future tasks, not implemented here.'].join('\n')+'\n';
}
export async function main(args) {
  let options;
  try { options = argumentsFor(args); } catch (e) { console.error(e.message); return 2; }
  let approved, bytes;
  // Pin bytes before any remote read. No report is ever applied by this CLI.
  if (options.approvedPlan) {
    try {
      bytes = await fs.readFile(options.approvedPlan);
      if(hash(bytes)!==options.approvedSha256) throw Error('hash');
      approved = inspectJSON(bytes.toString('utf8')).value;
      if(approved.mode !== 'read-only-plan' || approved.applied !== false) throw Error('not a plan');
    } catch { console.error('Pinned approval file invalid'); return 1; }
  }
  let result;
  try { result = await planMigration(); } catch { console.error('Local/schema/configuration failure; no remote writes possible'); return 1; }
  const {report,raw} = result;
  if (approved) {
    try { assertFrozen(approved,report,options.approvedSha256,bytes); report.approvalCheck = 'MATCH'; }
    catch { report.approvalCheck = 'STALE'; report.blockers.push({kind:'FROZEN_PLAN_STALE',page:null}); }
  }
  const directory = path.join('reports/sanity-migration',new Date().toISOString().replaceAll(':','-')+'-'+randomUUID().slice(0,8));
  await fs.mkdir(directory,{recursive:true});
  const planBytes = JSON.stringify(report,null,2)+'\n';
  const files = {'plan.json':planBytes,'plan.sha256':hash(planBytes)+'\n','raw-published.json':JSON.stringify(raw,null,2)+'\n','conflicts.json':JSON.stringify([...report.records,...report.images].filter(r=>['FILLED_DIFFERENT','INVALID_EXISTING','UNMAPPED_SCHEMA','MISSING_ASSET','FILLED_ASSET_UNVERIFIED','MISSING_DOCUMENT','NETWORK_UNAVAILABLE','INVALID_COHORT'].includes(r.status) || r.draftGuard === 'DRAFT_CONFLICT' || r.kind==='alt' && r.status==='EMPTY_FILLABLE' && !r.migrationEligible),null,2)+'\n','asset-plan.json':JSON.stringify(report.images,null,2)+'\n','coverage.json':JSON.stringify(report.coverage,null,2)+'\n','REPORT.md':human(report)};
  for (const [file,content] of Object.entries(files)) await fs.writeFile(path.join(directory,file),content,{flag:'wx'});
  console.log(JSON.stringify({directory,planSha256:hash(planBytes),totals:report.totals,blockers:report.blockers,approvalCheck:report.approvalCheck ?? null},null,2));
  // A completed audit with unresolved approval blockers is not migration readiness.
  return report.blockers.length || report.records.some(r=>['UNMAPPED_SCHEMA','INVALID_EXISTING'].includes(r.status)) ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
