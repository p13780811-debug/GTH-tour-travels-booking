import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("flagship reuses the existing theme initialization without adding visible UI",()=>{
 const root=read("src/components/home/FlagshipHome.tsx"),toggle=read("src/components/ThemeToggle.tsx");
 assert.equal((root.match(/<ThemeToggle syncOnly \/>/g)||[]).length,1);
 assert.match(toggle,/localStorage.getItem\(\s*"theme-mode"/);
 assert.match(toggle,/if \(syncOnly\) return null/);
 assert.ok(toggle.indexOf("useEffect(")<toggle.indexOf("if (syncOnly) return null"));
});
