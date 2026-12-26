import assert from "node:assert/strict";

export async function checkForecasts(browser,origin,out){
  for(const width of [390,768,1440])for(const theme of ["day","night"]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme==="night"?"dark":"light"});
    try{
      await context.addInitScript(mode=>localStorage.setItem("theme-mode",mode),theme);
      await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const page=await context.newPage();
      const response=await page.goto(origin+"/predictions",{waitUntil:"domcontentloaded",timeout:60000});
      assert.ok(response?.ok(),"Predictions must load");
      const panel=page.locator("#compare-form");
      await panel.locator("select:enabled").first().waitFor({timeout:30000});
      for(const [sport,n] of [["football",3],["tennis",2],["atp",2],["cricket",3]]){
        await panel.locator("select").first().selectOption(sport);
        await panel.locator("progress").nth(n-1).waitFor();
        const shares=await panel.locator("progress").evaluateAll(nodes=>nodes.map(el=>el.value));
        assert.equal(shares.length,n);
        assert.equal(shares.reduce((sum,v)=>sum+v,0),100);
        assert.equal(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
      }
      await panel.locator("select").nth(1).selectOption("2");
      await panel.locator('progress[aria-label="India estimate"]').waitFor({timeout:8000});
      await panel.locator("summary").click();
      assert.ok((await panel.locator("details a").count())===2);
      await panel.screenshot({path:out+"/sports-"+width+"-"+theme+".png"});
      console.log("PASS sports forecasts",width,theme);
    }finally{await context.close();}
  }
}
