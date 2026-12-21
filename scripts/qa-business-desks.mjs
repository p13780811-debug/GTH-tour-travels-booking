import assert from "node:assert/strict";

export async function checkBusiness(browser,base,out){
  const origin=new URL(base).origin;
  for(const width of [390,768,1440])for(const theme of ["day","night"]){
    const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme==="day"?"light":"dark"});
    try{
      const writes=[];
      await page.route("**/*",route=>{
        const req=route.request(),url=new URL(req.url());
        if(url.pathname==="/api/business"||url.hostname.endsWith(".supabase.co")){
          writes.push(url.pathname);
          return route.abort();
        }
        return url.origin===origin?route.continue():route.abort();
      });
      await page.addInitScript(mode=>localStorage.setItem("theme-mode",mode),theme);
      const response=await page.goto(origin+"/business",{waitUntil:"domcontentloaded"});
      assert.equal(response.status(),200);
      const main=page.locator("main").filter({hasText:"Your working day"}).last();
      await main.getByRole("button",{name:"Open free desk"}).click({timeout:12000});
      for(const label of ["Mumbai Property","Tender","Travel"]){
        await main.locator("button[aria-pressed]").filter({hasText:label}).click();
        await main.getByRole("heading",{name:label+" desk",exact:true}).waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+" overflows "+width);
      }
      const field=name=>main.locator('form#entry [name="'+name+'"]');
      await field("title").fill("QA private draft");
      await field("place").fill("Tokyo");
      await field("amount").fill("125");
      await field("units").fill("3");
      await main.getByRole("button",{name:"Add record"}).click();
      await main.getByText(/INR 375/).waitFor({timeout:10000});
      await main.getByRole("button",{name:"Edit",exact:true}).click();
      await field("amount").fill("150");
      await main.getByRole("button",{name:"Save changes"}).click();
      await main.getByText(/INR 450/).waitFor();
      const [download]=await Promise.all([page.waitForEvent("download"),main.getByText("Export CSV",{exact:true}).click()]);
      assert.equal(download.suggestedFilename(),"gth-travel.csv");
      const [file]=await Promise.all([page.waitForEvent("download"),main.getByText("Save all desks",{exact:true}).click()]);
      const [event]=await Promise.all([page.waitForEvent("download"),main.getByText("Add to calendar",{exact:true}).click()]);
      assert.equal(event.suggestedFilename(),"gth-travel.ics");
      await page.screenshot({path:out+"/business-"+width+"-"+theme+".png",fullPage:true});
      page.once("dialog",dialog=>dialog.accept());
      await main.getByRole("button",{name:"Delete",exact:true}).click();
      await main.getByText(/Add your first record/).waitFor();
      await main.locator('input[type="file"]').setInputFiles(await file.path());
      await main.getByText(/INR 450/).waitFor({timeout:10000});
      assert.deepEqual(writes,[]);
      console.log("Business demo passed",width,theme);
    }catch(error){
      await page.screenshot({path:out+"/business-failure-"+width+"-"+theme+".png",fullPage:true}).catch(()=>{});
      throw error;
    }finally{await page.close()}
  }
}
