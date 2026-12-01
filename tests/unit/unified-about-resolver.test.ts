import {existsSync, readFileSync} from "node:fs";
import {dirname, resolve, relative} from "node:path";
import ts from "typescript";
import {expect, it} from "vitest";

it("emitted runtime import graph cannot reach editorial JSON/getters or retired resolver selection", () => {
  const seen = new Set<string>();
  function visit(file: string) {
    if (seen.has(file)) return; seen.add(file);
    if (file.endsWith('.json')) return;
    const emitted = ts.transpileModule(readFileSync(file, 'utf8'), {fileName: file, compilerOptions: {module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022}}).outputText;
    const ast = ts.createSourceFile(file, emitted, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
    const imports: string[] = [];
    function scan(node: ts.Node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) imports.push(node.moduleSpecifier.text);
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) imports.push(node.arguments[0].text);
      ts.forEachChild(node, scan);
    }
    scan(ast);
    for (const spec of imports) {
      if (!spec.startsWith('@/') && !spec.startsWith('.')) continue;
      const base = spec.startsWith('@/') ? resolve('src', spec.slice(2)) : resolve(dirname(file), spec);
      const target = [base, ...['.ts','.tsx','.json','/index.ts','/index.tsx'].map(ext => base+ext)].find(candidate => existsSync(candidate) && /\.(tsx?|json)$/.test(candidate));
      if (target) visit(target);
    }
  }
  for (const page of ['Home','About','Weddings','Balloons','Bouquets','Contact']) visit(resolve(`src/components/pages/${page}Page/${page}Page.tsx`));
  visit(resolve('src/i18n/request.ts')); visit(resolve('src/app/[locale]/layout.tsx'));
  const paths = [...seen].map(file => relative(process.cwd(),file));
  expect(paths.length).toBeGreaterThan(60);
  expect(paths.filter(path => /i18n\/messages\/(home|about|weddings|balloons|bouquets|contact)\//.test(path))).toEqual([]);
  expect(paths.filter(path => /^src\/content\/(home|about|weddings|balloons)\.ts$/.test(path))).toEqual([]);
  expect(paths.filter(path => path.includes('/resolver/'))).toEqual([]);
  expect(paths).toContain('src/content/sanity/client.ts');
});