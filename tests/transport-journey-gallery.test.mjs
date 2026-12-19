import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import vm from "node:vm";
import ts from "typescript";

const require=createRequire(import.meta.url);
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
function load(path,imports={}){
  const mod={exports:{}};
  const code=ts.transpileModule(read(path),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true
  }}).outputText;
  vm.runInNewContext(code,{module:mod,exports:mod.exports,URL,URLSearchParams,Date,
    require:name=>Object.hasOwn(imports,name)?imports[name]:require(name)},{timeout:3000});
  return mod.exports;
}
const routing=load("src/lib/travel/transport-marketplace-context.ts",{
  "../router/deepLinkFactory":load("src/lib/router/deepLinkFactory.ts")
});
const Gallery=load("src/components/travel/JourneyGallery.tsx",{
  "@/lib/travel/transport-marketplace-context":routing,
  "@/lib/travel/journey-gallery-data":load("src/lib/travel/journey-gallery-data.ts"),
  "./DestinationSightCarousel.module.css":{}
}).default;
const index=JSON.parse(read("src/lib/media/local-asset-index.json"));
const services={train:["train"],bus:["bus"],ferry:["ferry"],cars:["qeeq","localrent"],transfers:["kiwitaxi","intui","quick-transfer","transfer"]};
for(const [mode,allowed] of Object.entries(services)){
  test(mode+" renders one banner and five unique local photos with explicit booking handoffs",()=>{
    const page=read("src/app/"+mode+"/page.tsx");
    assert.ok(page.includes('canonical: "/'+mode+'"'));
    assert.ok(page.includes('<JourneyGallery mode="'+mode+'"'));
    assert.ok(page.includes(mode==="cars"?"<TravelpayoutsCarWidget":mode==="transfers"?"<TransferProviderWidgets":'<FlagshipTransportPage mode="'+mode+'"'));
    const html=renderToStaticMarkup(createElement(Gallery,{mode}));
    assert.doesNotMatch(html,/cache|fallback|internal|debug|placeholder|commission-generating|\d+% off|style=/i);
    assert.equal((html.match(/<button /g)||[]).length,2);
    const photos=[...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(([,url])=>{
      assert.match(url,/^\/images\/cities\/[a-z-]+\.jpg$/);
      const bytes=readFileSync(new URL("../public"+url,import.meta.url));
      assert.ok(bytes.length>1000);
      assert.ok(index[url]);
      return createHash("sha256").update(bytes).digest("hex");
    });
    assert.equal(new Set(photos).size,6);
    const links=[...html.matchAll(/<a [^>]*href="([^"]+)" target="_blank" rel="noopener noreferrer"/g)];
    assert.equal(links.length,6);
    for(const [,href] of links){
      const url=new URL(href.replaceAll("&amp;","&"),"https://www.gthproglobal.com");
      assert.equal(url.origin,"https://www.gthproglobal.com");
      assert.ok(allowed.some(service=>url.pathname==="/transport/book/"+service));
      assert.match(url.searchParams.get("to"),/, [A-Z]{2}$/);
      if(["train","bus"].includes(mode))assert.ok(url.searchParams.get("from"));
      if(mode==="transfers")assert.match(url.searchParams.get("to"),/ [A-Z]{3}, /);
      assert.equal(url.searchParams.has("date"),false);
    }
  });
}
