import fs from 'node:fs';
import ts from 'typescript';

export const pages = ['home', 'about', 'weddings', 'balloons', 'bouquets', 'contact'];
export const statuses = ['MATCH', 'DIFFERENT', 'LOCAL_ONLY', 'SANITY_ONLY', 'SANITY_EMPTY', 'UNMAPPED'];
const labels = {
  home: ['shopBouquets','letOlaChoose','servicesLabel','viewAllBouquets','viewBouquet','moodRailLabel','letOlaCreate','aboutOla','exploreEvents'],
  about: ['ourStory','exploreBouquets','messageUs','principlesLabel'],
  weddings: ['home','planEvent','ourProcess','discussEvent','contactWhatsapp','categoriesLabel'],
  balloons: ['home','exploreSets','categoriesLabel','enquire','askSets','createGift'],
};
export const mappingSource = fs.readFileSync(new URL('./mapping.json', import.meta.url), 'utf8');
const explicitMapping = JSON.parse(mappingSource);
const extras = {balloons:'balloons.title',card:'card.title',chocolates:'chocolates.title',balloonAlt:'balloons.alt',cardAlt:'card.alt',chocolateAlt:'chocolates.alt'};

// Read the actual code-owned order rather than reconstructing it from translated copy.
export function technicalIds(page, root = process.cwd()) {
  if (!['weddings','balloons'].includes(page)) return {};
  const source = ts.createSourceFile(`${page}.ts`, fs.readFileSync(`${root}/src/content/${page}.ts`, 'utf8'), ts.ScriptTarget.Latest, true);
  const result = {};
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && ['categoryIds','inspirationIds','favouriteIds','extraIds'].includes(node.name.text)) {
      let init = node.initializer;
      if (init && ts.isAsExpression(init)) init = init.expression;
      if (!init || !ts.isArrayLiteralExpression(init) || !init.elements.every(ts.isStringLiteral)) throw Error('Invalid technical ID declaration');
      result[node.name.text] = init.elements.map(x => x.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  const required = page === 'weddings' ? ['categoryIds','inspirationIds'] : ['categoryIds','favouriteIds','extraIds'];
  if (required.some(k => !result[k]?.length)) throw Error('Missing technical ID declaration');
  return result;
}
export function schemaPaths(type) {
  if (!type || !Array.isArray(type.fields)) throw Error('Missing page schema');
  const out = [];
  function visit(fields, path = '') {
    for (const field of fields) {
      const p = path ? `${path}.${field.name}` : field.name;
      if (field.type === 'object' && Array.isArray(field.fields)) {
        if (['en','ru','sr'].every(l => field.fields.some(f => f.name === l && ['string','text'].includes(f.type)))) out.push(p);
        else visit(field.fields, p);
      } else if (['string','text'].includes(field.type)) out.push(p);
      else if (field.type !== 'image') throw Error('Unsupported schema field type');
    }
  }
  visit(type.fields);
  return out;
}
export function leaves(value, path = '', out = []) {
  if (typeof value === 'string' || value === null || typeof value === 'number' || typeof value === 'boolean') out.push([path,value]);
  else if (Array.isArray(value)) value.forEach((v,i) => leaves(v, path ? `${path}.${i}` : `${i}`,out));
  else if (value && typeof value === 'object') for (const [k,v] of Object.entries(value)) leaves(v,path ? `${path}.${k}` : k,out);
  return out;
}
function mapped(page, path, ids) {
  if (['contact','bouquets'].includes(page)) return {path};
  if (!path.startsWith('content.')) return labels[page]?.includes(path) ? {path:`labels.${path}`} : null;
  let p = path.slice(8), provenance;
  if (page === 'home') p = p.replace(/^extras\.([^.]*)$/, (all,k) => extras[k] ? `extras.${extras[k]}` : all);
  if (page === 'about') {
    const before = p;
    p = p.replace(/^story\.paragraphs\.(\d+)$/, (_,i) => `story.paragraph${Number(i)+1}`)
      .replace(/^principles\.(\d+)\.label$/, (_,i) => `principles.item${Number(i)+1}.label`)
      .replace(/^style\.imageAlts\.(\d+)$/, (_,i) => `style.alt${Number(i)+1}`)
      .replace(/^why\.reasons\.(\d+)\./, (_,i) => `why.reason${Number(i)+1}.`);
    if (p !== before) provenance = 'index-based fixed schema slot';
  }
  if (page === 'weddings' || page === 'balloons') {
    const rules = page === 'weddings' ? [['categories', 'categoryIds'],['inspiration.items','inspirationIds']] : [['categories','categoryIds'],['favourites.items','favouriteIds'],['personalisation.extras','extraIds']];
    for (const [prefix,key] of rules) {
      const parts = p.split('.'), prefixParts = prefix.split('.');
      if (prefixParts.every((v,i) => parts[i] === v) && /^\d+$/.test(parts[prefixParts.length] || '')) {
        const id = ids[key]?.[Number(parts[prefixParts.length])];
        if (!id) return null;
        p = [...prefixParts.filter(x => !['items','extras'].includes(x)),id,...parts.slice(prefixParts.length+1)].join('.');
        provenance = `technical ID ${id} from ${page}.ts order`;
        break;
      }
    }
    if (page === 'weddings' && /^process\.steps\.\d+\./.test(p)) {
      p = p.replace(/^process\.steps\.(\d+)\./, (_,i) => `process.step${Number(i)+1}.`);
      provenance = 'index-based fixed schema slot';
    }
  }
  return {path:p, provenance};
}
function get(obj,path) {
  let value = obj;
  for (const k of path.split('.')) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value,k)) return {present:false,value:null};
    value = value[k];
  }
  return {present:true,value};
}
function rawExtraLeaves(value, locale, path = '', out = []) {
  if (typeof value === 'string') { out.push([path,value]); return out; }
  if (!value || typeof value !== 'object') return out;
  for (const [key,v] of Object.entries(value)) {
    if (key.startsWith('_') || ['asset','crop','hotspot'].includes(key) || (['en','ru','sr'].includes(key) && key !== locale)) continue;
    rawExtraLeaves(v,locale,path ? `${path}.${key}` : key,out);
  }
  return out;
}
export function compare(page, locale, local, doc, schema, ids = {}) {
  const records = [], used = new Set(), declared = new Set(schema);
  const file = `src/i18n/messages/${page}/${locale}.json`;
  for (const [localPath,localValue] of leaves(local)) {
    const m = mapped(page,localPath,ids);
    const cms = m && explicitMapping[page]?.[localPath] === m.path && declared.has(m.path) ? `${m.path}.${locale}` : null;
    if (!cms) {
      const deliberate = page === 'home' && localPath === 'viewMoodBouquet';
      records.push({page,localFile:file,localPath,sanityPath:null,status:deliberate?'LOCAL_ONLY':'UNMAPPED',localValue,sanityValue:null,localPresent:true,sanityPresent:false,reason:deliberate?'UI interpolation has no CMS field':'No explicit schema correspondence'});
      continue;
    }
    used.add(m.path);
    const raw = get(doc,cms);
    let status, reason;
    if (typeof localValue !== 'string' || (raw.present && raw.value !== null && typeof raw.value !== 'string')) { status='UNMAPPED'; reason='Malformed non-string value'; }
    else if (!raw.present || raw.value === null || !raw.value.trim()) status='SANITY_EMPTY';
    else status = localValue === raw.value ? 'MATCH' : 'DIFFERENT';
    records.push({page,localFile:file,localPath,sanityPath:cms,status,localValue,sanityValue:raw.value,localPresent:true,sanityPresent:raw.present,...(m.provenance && {provenance:m.provenance}),...(reason && {reason})});
  }
  for (const path of schema) if (!used.has(path)) {
    const cms = `${path}.${locale}`, raw = get(doc,cms);
    records.push({page,localFile:null,localPath:null,sanityPath:cms,status:'UNMAPPED',localValue:null,sanityValue:raw.value,localPresent:false,sanityPresent:raw.present,reason:'Schema text field has no established local correspondence'});
  }
  const known = new Set(schema.map(p => `${p}.${locale}`));
  for (const [path,value] of rawExtraLeaves(doc,locale)) if (!known.has(path)) records.push({page,localFile:null,localPath:null,sanityPath:path,status:'UNMAPPED',localValue:null,sanityValue:value,localPresent:false,sanityPresent:true,reason:'Raw text is outside mapped schema; metadata, asset references and other locales excluded'});
  return records;
}
export function commonRecords(locale, local) {
  return leaves(local).map(([path,value]) => ({page:'common',localFile:`src/i18n/messages/${locale}.json`,localPath:path,sanityPath:null,status:typeof value === 'string'?'LOCAL_ONLY':'UNMAPPED',localValue:value,sanityValue:null,localPresent:true,sanityPresent:false,reason:'Shared dictionary is outside the six page CMS documents'}));
}
export function counts(records) { return Object.fromEntries(statuses.map(s => [s,records.filter(r=>r.status===s).length])); }
export const columns = ['locale','selection','incomplete','page','localFile','localPath','sanityPath','status','localValue','sanityValue','localPresent','sanityPresent','provenance','reason'];
export function csv(records) {
  const field = v => `"${String(v ?? '').replaceAll('"','""')}"`;
  return [columns.map(field).join(','),...records.map(r => columns.map(k => field(r[k])).join(','))].join('\n')+'\n';
}
