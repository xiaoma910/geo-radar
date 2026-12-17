const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
const file=name=>pathToFileURL(path.resolve(name)).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const context=await browser.newContext({acceptDownloads:true,viewport:{width:1410,height:912}});
 const errors=[],requests=[];
 context.on('page',pg=>pg.on('pageerror',e=>errors.push(e.message)));
 context.on('request',r=>requests.push(r.url()));
 context.setDefaultTimeout(3500);
 const page=await context.newPage();
 const button=(p,k)=>p.locator('[data-act="'+k+'"]').first();
 const click=async(p,k)=>button(p,k).click();
 const body=pg=>pg.locator('body').innerText();
 const assertNoDemo=async pg=>{assert(!/QX71|q7lab|七号星栅|模拟问答平台/.test(await body(pg)))};
 const put=async(k,v)=>page.locator('#editor [name="'+k+'"]').fill(v);
 const submit=async()=>page.locator('#editor button.primary').click();
 const shot=async(pg,name)=>pg.screenshot({path:path.resolve(name),fullPage:true});
 const dl=async(pg,k)=>{
 const [d]=await Promise.all([pg.waitForEvent('download'),click(pg,k)]);
 return [d.suggestedFilename(),fs.readFileSync(await d.path(),'utf8')]};
 const load=async obj=>{
 const [dialog]=await Promise.all([page.waitForEvent('filechooser'),click(page,'restore')]);
 await dialog.setFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
 await page.waitForTimeout(200)};
 await page.goto(file('GEO-Radar.html'));await assertNoDemo(page);
 assert.equal(await page.evaluate(()=>typeof sample),'undefined');
 await shot(page,'preview-live.png');
 const [d]=await Promise.all([context.waitForEvent('page'),page.locator('.switch').click()]);
 await d.waitForSelector('#items .pick');
 await shot(d,'preview.png');
 assert.equal(await d.evaluate(()=>!!window.opener),false);
 assert.equal(await d.locator('#items .pick').count(),10);
 await click(d,'trial');assert.match(await body(d),/4 \/ 4/);await click(d,'close');
 const [csvFile,report]=await dl(d,'export');assert.match(csvFile,/DEMO_ONLY/);
 assert.equal(report.trim().split('\n').filter(s=>s.includes('DEMO_ONLY')).length,10);
 const example=await d.evaluate(()=>sample());
 for(const k of ['tech','ai','globe','doc','list','qs','gap']){
  await click(d,k);
  assert.equal(await d.locator('[data-act="import"],[data-act="restore"],[data-act="save"],[data-act="importAI"],[data-act="addQ"],[data-act="fetch"],[data-act="addAI"]').count(),0);
  if(k==='ai'){assert.match(await body(d),/75%/);await shot(d,'preview-ai.png')}
 }
 await page.bringToFront();await click(page,'blank');await put('name','BrowserTest');await put('domain','browser.test');await submit();
 await page.waitForSelector('nav [data-act="ai"]');
 for(const k of ['tech','ai','globe','doc','list','qs','gap']){
  await click(page,k);await assertNoDemo(page);
  if(k==='ai'){assert.match(await body(page),/暂无数据/);assert.doesNotMatch(await body(page),/\d%/)}
 }
 await click(page,'qs');await click(page,'importQ');await put('source','原始问题');await put('text',report);await submit();
 assert.match(await page.locator('#error').innerText(),/演示标记/);await click(page,'close');
 await click(page,'importQ');await put('source','用户反馈');await put('text','XZ900 是否提供开发套件？');await submit();
 await click(page,'gap');assert.match(await body(page),/暂无分析结果/);
 await click(page,'doc');await click(page,'import');await page.selectOption('select[name=type]','官网');await put('body','XZ900 提供开发套件。');await submit();
 await click(page,'gap');assert.match(await body(page),/已命中/);assert.match(await body(page),/未导入/);
 await click(page,'ai');await click(page,'importAI');await put('raw','阶段,平台,日期,问题,回答,来源\n基线,Test,2026-12-01,问题,回答,\n');await submit();
 assert.match(await body(page),/0%/);assert.match(await body(page),/复测.*暂无数据/);
 const [name,j]=await dl(page,'save');assert.match(name,/LIVE/);
 const live=JSON.parse(j);assert.equal(live.mode,'live');assert.equal(live.docs.length,1);assert.equal(live.qs.length,1);assert.equal(live.answers.length,1);
 for(const other of [example,{...example,format:'geo-radar-1',example:true},{...live,answers:example.answers}]){
  await load(other);assert.match(await page.locator('#toast').innerText(),/仅接受真实项目/);await assertNoDemo(page)
 }
 await page.reload();await load(live);await page.waitForSelector('#items .pick');await assertNoDemo(page);
 await click(page,'ai');assert.match(await body(page),/0%/);
 assert.equal(await d.locator('#items .pick').count(),10);
 for(const pg of [d,page]){
   await pg.bringToFront();await pg.setViewportSize({width:390,height:844});
   for(const k of ['gap','ai','list','doc','tech','qs','globe']){
    await click(pg,k);assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),k);
   }
 }
 await page.bringToFront();await page.goto(file('index.html'));assert(!requests.includes(file('data.js')));
 await d.goto(file('demo.html'));assert.equal(await d.locator('#items .pick').count(),10);
 assert.deepEqual(errors,[]);assert(!requests.some(x=>/^http/.test(x)));
 console.log('Edge desktop and mobile checks passed. No requests to external sites.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
