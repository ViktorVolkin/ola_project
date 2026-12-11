// Local source export only; no environment files, auth, installs, CMS or Git writes.
import {copySourceInputs} from "../qa/source-export.mjs";
import {cpSync, existsSync, mkdirSync, symlinkSync, writeFileSync, renameSync} from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
const root=process.cwd(), output=process.argv[2];
const persistent="/root/deliverables/ola-sanity-attribute-optimization-002-pilot/source-exports/";
if (!output || !path.isAbsolute(output) || (!output.startsWith("/tmp/ola-attribute-pilot-") && !output.startsWith(persistent)) || output.includes("..") || existsSync(output)) throw Error("NEW task-owned source export required");
mkdirSync(path.dirname(output),{recursive:true});
mkdirSync(output);
copySourceInputs(root,output);
for (const name of ["studio/schemaTypes/shared/pilotArrays.js","studio/sanity.pilot.config.js","studio/sanity.cli.js","studio/tsconfig.json","studio/package.json","scripts/sanity-attribute-pilot"]) {
  mkdirSync(path.dirname(path.join(output,name)),{recursive:true});
  cpSync(path.join(root,name),path.join(output,name),{recursive:true,filter:src=>!src.includes('__pycache__'),errorOnExist:true,force:false});
}
if (process.argv.includes("--baseline")) {
  // Read only the original tracked source, never checkout/reset/stash.
  const files=execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8"}).split("\0");
  for (const name of files.filter(name=>name.startsWith("src/") || name.startsWith("studio/schemaTypes/") || name.startsWith("tests/"))) {
    writeFileSync(path.join(output,name),execFileSync("git",["show",`HEAD:${name}`],{cwd:root,maxBuffer:16*1024*1024}));
  }
  // Baseline means HEAD tests as well as HEAD application source. Retain the
  // copied new tests as inert evidence, not incompatible baseline TS members.
  for (const name of ["tests/unit/sanity-attribute-pilot.fixture.ts","tests/unit/sanity-attribute-pilot.test.ts"]) renameSync(path.join(output,name),path.join(output,name+".baseline-unused.txt"));
}
// Deliberate installed-dependency reuse, not a clean npm installation claim.
symlinkSync(path.join(root,"node_modules"),path.join(output,"node_modules"),"dir");
symlinkSync(path.join(root,"studio/node_modules"),path.join(output,"studio/node_modules"),"dir");
// Keep generated .next, Next typegen and tsc state solely in this new source tree.
writeFileSync(path.join(output,"SOURCE-EXPORT.json"),JSON.stringify({sourceRoot:root,sourceHead:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),baseline:process.argv.includes("--baseline"),environmentFiles:false,installedDependenciesReused:true},null,2));
console.log(output);
