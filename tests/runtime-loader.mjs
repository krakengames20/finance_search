// Test-only TS/TSX loader. Production uses the normal Vinext build.
import {registerHooks} from 'node:module';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import ts from 'typescript';
const root=fileURLToPath(new URL('../',import.meta.url));
registerHooks({
 resolve(specifier,context,next){
  const candidate=specifier.startsWith('@/')?path.join(root,specifier.slice(2)):specifier.startsWith('.')&&context.parentURL?.startsWith('file:')?fileURLToPath(new URL(specifier,context.parentURL)):null;
  if(candidate&&!candidate.includes('/node_modules/'))for(const extension of ['', '.ts','.tsx','.mjs'])if(existsSync(candidate+extension)&&/\.(tsx?|mjs)$/.test(candidate+extension))return {url:pathToFileURL(candidate+extension).href,shortCircuit:true};
  return next(specifier,context);
 },
 load(url,context,next){if(url.startsWith('file:')&&/\.tsx?$/.test(url)&&!url.includes('/node_modules/'))return {format:'module',source:ts.transpileModule(readFileSync(fileURLToPath(url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText,shortCircuit:true};return next(url,context)}
});
