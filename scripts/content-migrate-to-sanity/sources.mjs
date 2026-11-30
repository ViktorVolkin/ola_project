import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import sharp from 'sharp';
import {inspectJSON} from '../content-sync/json.mjs';
import {hash} from './core.mjs';

export async function strictJSON(file) { return inspectJSON(await fs.readFile(file,'utf8')).value; }
// Deliberately only data syntax from the inspected declarations. No eval/import of
// frontend modules, JSX, aliases, server-only or fallback adapters.
export function imageConstants(source, name) {
  const ast = ts.createSourceFile('content.ts',source,ts.ScriptTarget.Latest,true);
  let declaration;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) {
      if (declaration) throw Error('Duplicate image declaration');
      declaration = node.initializer;
    }
    ts.forEachChild(node,visit);
  }
  visit(ast);
  function value(n) {
    if (!n) throw Error('Missing image declaration');
    if (ts.isAsExpression(n)) return value(n.expression);
    if (ts.isStringLiteral(n) || ts.isNumericLiteral(n)) return ts.isNumericLiteral(n) ? Number(n.text) : n.text;
    if (ts.isObjectLiteralExpression(n)) return Object.fromEntries(n.properties.map(p => {
      if (!ts.isPropertyAssignment(p)) throw Error('Unsupported image syntax');
      return [p.name.getText(ast).replace(/^['"]|['"]$/g,''),value(p.initializer)];
    }));
    if (ts.isArrayLiteralExpression(n)) return n.elements.map(value);
    if (name === 'bouquetImages' && ts.isCallExpression(n) && n.expression.getText(ast) === 'image' && n.arguments.length === 3 && n.arguments.every(a => ts.isStringLiteral(a) || ts.isNumericLiteral(a))) {
      const [file,width,height] = n.arguments.map(value);
      return {src:`/assets/images/bouquets/${file}.jpg`,width,height,alt:''};
    }
    throw Error('Unsupported image syntax');
  }
  return value(declaration);
}
export function localImage(constants, selector) {
  return selector.split('.').reduce((v,k) => v?.[k],constants);
}
export async function assetInfo(root, selected) {
  const publicPath = typeof selected === 'string' ? selected : selected?.src;
  if (!publicPath?.startsWith('/assets/') || publicPath.includes('..') || publicPath.includes('\\')) throw Error('Invalid local image path');
  const file = path.resolve(root,'public',publicPath.slice(1));
  const real = await fs.realpath(file);
  if (real !== file) throw Error('Symlinked asset refused');
  const bytes = await fs.readFile(file), metadata = await sharp(bytes).metadata();
  const mime = {jpeg:'image/jpeg',png:'image/png',webp:'image/webp'}[metadata.format];
  if (!mime || !metadata.width || !metadata.height) throw Error('Unsupported local asset');
  return {path:`public${publicPath}`,sha256:hash(bytes),sha1:hash(bytes,'sha1'),size:bytes.length,mime,width:metadata.width,height:metadata.height};
}
export async function sourceFiles(root) {
  const files = new Set(['package.json','package-lock.json','studio/package.json','studio/package-lock.json','studio/README.md','studio/sanity.config.js','src/i18n/request.ts','src/app/[locale]/layout.tsx','scripts/content-diff.mjs','scripts/content-diff/core.mjs','scripts/content-diff/mapping.json','scripts/content-sync/json.mjs','tests/unit/content-migrate-to-sanity.test.mjs','scripts/content-migrate-to-sanity.mjs']);
  async function walk(dir) {
    for (const entry of await fs.readdir(path.join(root,dir),{withFileTypes:true})) {
      const p = `${dir}/${entry.name}`;
      if (entry.isDirectory()) await walk(p);
      else if (/\.(ts|tsx|json|mjs|css|md)$/.test(entry.name)) files.add(p);
    }
  }
  for (const dir of ['src/content','scripts/content-migrate-to-sanity']) await walk(dir);
  for (const page of ['home','about','weddings','balloons','bouquets','contact']) {
    for (const locale of ['en','ru','sr']) files.add(`src/i18n/messages/${page}/${locale}.json`);
    const title = page[0].toUpperCase()+page.slice(1);
    for (const dir of [`src/components/pages/${title}Page`,`src/components/widgets/${title}Blocks`]) {
      try { await walk(dir); } catch (error) { if(error.code !== 'ENOENT') throw error; }
    }
    files.add(`src/app/[locale]/${page === 'home' ? '' : page === 'weddings' ? 'weddings-events/' : page+'/'}page.tsx`);
  }
  for (const locale of ['en','ru','sr']) files.add(`src/i18n/messages/${locale}.json`);
  return [...files].sort();
}
export async function fingerprints(root, files) {
  return Object.fromEntries(await Promise.all(files.map(async p => [p,hash(await fs.readFile(path.join(root,p)))])));
}
