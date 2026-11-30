import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const source=readFileSync(new URL("../next.config.ts",import.meta.url),"utf8");
function config(flag){const mod={exports:{}};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module:mod,exports:mod.exports,process:{env:{GTH_CLOUDFLARE_EXTERNALS_PROBE:flag}}});return mod.exports.default;}
test("Cloudflare images bypass native optimizer without changing other deployment image behavior",()=>{assert.equal(config("1").images.unoptimized,true);assert.equal(config(undefined).images.unoptimized,undefined);assert.equal(config("0").images.unoptimized,undefined);assert.equal(JSON.stringify(config("1").images.remotePatterns),JSON.stringify(config(undefined).images.remotePatterns));});
