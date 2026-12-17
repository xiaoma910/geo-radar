"use strict";
const $=id=>document.getElementById(id), H=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const paths={gap:'M4 19V5h16v14zM4 10h16M10 10v9',qs:'M3 4h18v13H8l-5 4zM9 9q3-5 6-1t-3 4m0 2v.4',doc:'M4 4h6l2 3h9v13H4zM8 12h8m-8 4h6',ai:'M3 4v16h18M7 15l4-5 4 2 6-7',tech:'M4 3h16v18H4zM4 8h16M7 14h3l2-3 2 6 1-3h2',check:'M5 12l4 4L19 6',edit:'M5 15L17 3l4 4L9 19l-6 2zM14 6l4 4',more:'M6 9l6 6 6-6',save:'M12 2v14M6 10l6 6 6-6M3 17v4h18v-4',load:'M12 16V2M6 8l6-6 6 6M3 17v4h18v-4',add:'M12 4v16M4 12h16',book:'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',list:'M4 6l2 2 3-5M12 6h9M4 15l2 2 3-5M12 15h9',x:'M6 6l12 12M6 18 18 6',dot:'M5 12h14'};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const btn=(id,s,cl='',ic='',i='')=>`<button type="button" class="${cl}" data-act="${id}" data-id="${i}">${ic?ico(ic):''}${H(s)}</button>`;
const tag=(s,c='')=>`<span class="tag ${c}">${H(s)}</span>`;
const note=(s,c='')=>`<div class="note ${c}">${s}</div>`;
const anchor=(url,s='查看原文')=>demo?(url?'<small>'+H(s==='查看原文'?url:s)+' · 虚构</small>':''):/^https?:\/\//i.test(url)&&domain(url)?`<a href="${H(url)}" target="_blank" rel="noreferrer">${H(s)} ↗</a>`:'';
const table=(heads,rows)=>`<div class="tablewrap"><table class="reg"><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>${rows.length?'':'<div class="empty">暂无数据</div>'}</div>`;
const opt=(a,val)=>a.map(s=>`<option ${val===s?'selected':''}>${H(s)}</option>`).join('');
const inp=(key,title,value='',rows=0,req=true,ph='')=>`<label>${title}${rows?`<textarea name="${key}" rows="${rows}" placeholder="${H(ph)}" ${req?'required':''}>${H(value)}</textarea>`:`<input name="${key}" value="${H(value)}" placeholder="${H(ph)}" ${req?'required':''}>`}</label>`;
const sel=(key,label,choices,v)=>`<label>${label}<select name="${key}">${opt(choices,v)}</select></label>`;
const title=(s,h,b='')=>`<div class="spread lead"><div><h1>${s}</h1><p>${h}</p></div><div class="row">${b}</div></div>`;
const card=(name,body,b='')=>`<section class="card"><div class="sub spread"><h2>${name}</h2>${b}</div>${body}</section>`;
const stamp=()=>new Date().toLocaleDateString('sv-SE');
const kind={web:'官网',kb:'内部资料',ext:'外部文章'};
const navs={gap:'内容缺口',qs:'客户问题库',doc:'资料与采集',tech:'官网技术诊断',ai:'AI 可见度',globe:'外部信源',list:'改进清单'};
const demo=document.body.dataset.mode==='demo',portable=!!document.body.dataset.portable;
const online=!demo&&!portable&&location.hostname==='127.0.0.1'&&location.protocol==='http:';
const otherPage=demo?(portable?'GEO-Radar.html':'index.html'):(portable?'GEO-Radar-Demo.html':'demo.html');
const switchLink='<a class="switch" target="_blank" rel="noopener noreferrer" href="'+otherPage+'">'+(demo?'打开真实分析':'查看虚构演示')+' ↗</a>';
const liveBtn=(...args)=>demo?'':btn(...args);
let p=demo?sample():null,view='gap',selected=0,filter='全部状态',search='',dirty=false,stats=[],platform='全部平台',scope='全部问题',timer;
const hasWeb=()=>p.docs.some(d=>d.type==='web'&&d.body.trim());
const hasFacts=()=>p.facts.split('\n').some(s=>parts(s).length>1);
const canCompare=()=>p.qs.length&&hasWeb();
function startPage(){
  return `<section class="welcome"><div class="welcomeTop"><span class="eyebrow">GEO RADAR　 /　真实分析</span>
  <h1>从你的品牌开始</h1><p>创建空白项目，或载入上次保存的项目文件。<br>所有分析只使用你提供的材料与主动采集的网页。</p>
  <div class="row">${btn('blank','创建真实项目','primary','add')}${btn('restore','载入项目','','load')}</div></div>
  <div class="steps">${[['qs','整理客户问题','导入脱敏的咨询记录或搜索词，确认需要核对的要点。'],['doc','比对三类资料','导入官网正文、内部资料和外部文章，按问题核对证据。'],['ai','记录 AI 回答','按同一组问题收集基线与复测回答，比较提及和引用。']].map(([ic,t,s],i)=>'<div><span>'+ico(ic)+' 0'+(i+1)+'</span><h2>'+t+'</h2><p>'+s+'</p></div>').join('')}</div>
  <div class="safeFoot">本地处理　·　关闭页面前请保存项目文件　·　演示在独立标签页打开</div></section>`
}
const ids=['web','kb','ext'];
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3600)}
function render(){
  $('company').innerHTML=p?`<button data-act="settings"><span><strong>${H(p.name)}</strong><small>${H(p.domain)}</small></span>${ico('more')}</button>`:'';
  $('menu').innerHTML=p?Object.entries(navs).map(([id,label],i)=>(i===0?'<small>内容分析</small>':i===3?'<small>诊断与追踪</small>':'')+btn(id,label,id===view?'active':'',id)).join(''):btn('blank','创建项目','','add')+btn('restore','载入项目','','load');
  $('bottom').innerHTML=btn('guide','使用指南','','book')+(p&&!demo?btn('blank','新建真实项目','','add'):'');
  $('bar').innerHTML=`<div class="row">${tag(demo?'虚构演示':'真实分析',demo?'amber':'green')}<small>${demo?'所有企业、资料与指标均为模拟，仅供演示':online?'本地采集已连接':'仅在本机处理'}</small></div><div class="row">${dirty?tag('未保存','amber'):''}${p&&!demo?btn('restore','载入','','load')+btn('save','保存项目','','save'):''}${switchLink}</div>`;
  if(!p){$('screen').innerHTML=startPage();return}
  const index=prepare(p.docs);
  stats=hasWeb()?p.qs.map((q,i)=>({...gap(q,index),i})).sort((a,b)=>b.priority-a.priority):[];
  if((view==='gap'||view==='list')&&!canCompare()){
    $('screen').innerHTML=title(navs[view],'暂无分析结果。准备好问题和官网正文后，系统将自动对比。')+
    '<div class="stack">'+card('客户问题库','<div class="pad spread"><p>'+ (p.qs.length?'已收集 '+p.qs.length+' 个问题。':'先录入客户原话，确认核对要点。')+'</p>'+btn('qs','整理问题','primary','qs')+'</div>')+
    card('官网正文','<div class="pad spread"><p>'+(hasWeb()?'已导入官网正文。':'导入资料时选择「官网」。仅有网址或标题时无法判断内容缺口。')+'</p>'+btn('doc','准备资料','primary','doc')+'</div>')+
    note('你也可以单独使用「官网技术诊断」和「AI 可见度」。未采集的数据不会参与统计。')+'</div>';return
  }
  $('screen').innerHTML=({gap:gaps,doc:docs,qs:questions,tech:technical,ai:tracking,globe:external,list:tasks})[view]();
  if(view==='gap')list();
}
function changed(){dirty=true;render()}
function go(id){view=id;render();window.scrollTo(0,0)}
function show(name,content){
  $('modal').innerHTML=`<div class="spread top"><h2>${demo?tag("虚构演示","amber")+"　":""}${name}</h2>${btn('close','关闭','link','x')}</div>${content}`;
  if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0
}
function form(name,body,fn,label='保存并重算'){
  show(name,`<form id="editor">${body}<div id="error" class="note notice" hidden></div><div class="spread">${btn('close','取消')}<button class="primary">${label}</button></div></form>`);
  const f=$('editor'); f.onsubmit=async e=>{
    e.preventDefault();const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
    const submit=f.querySelector('button.primary');submit.disabled=true;
    try{rejectDemo(JSON.stringify(data));if(await fn(data)===false)return;$('modal').close();changed()}
    catch(err){if($('error')){$('error').textContent=err.message;$('error').hidden=false}}
    finally{submit.disabled=false}
  }
}
function download(name,data){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function outcsv(name,rows){
  const label=demo?'DEMO_ONLY · 虚构演示':'真实分析 · 样本计算';
  rows=rows.map((r,i)=>[i?label:'数据模式',...r]);
  download((demo?'DEMO_ONLY-虚构演示-':'LIVE-')+name+'.csv','\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^\s*(?=[=+@-])/,"'").replace(/"/g,'""')+'"').join(',')).join('\r\n'))
}
const statusTag=s=>tag(s,({'已命中':'green','可补官网':'blue','外部待核':'amber','缺少依据':'rose','部分缺失':'amber'})[s]||'');
function gaps(){
 const n=stats.length,full=stats.filter(s=>s.status==='已命中').length,ready=stats.filter(s=>s.status==='可补官网').length,other=n-full-ready;
 const kb=p.docs.some(d=>d.type==='kb'&&d.body.trim());
 const stat=(k,v,s,ic,c)=>`<div class="stat card"><div class="spread"><label>${k}</label><span class="sym ${c}">${ico(ic)}</span></div><div class="num">${v}</div><small>${s}</small><div class="track"><i class="${c}" style="width:${n&&Number.isFinite(v)?100*v/n:0}%"></i></div></div>`;
 return title('内容缺口分析','逐题对比官网、内部资料和外部文章，找到优先补充的内容。',btn('export','导出分析','','save')+liveBtn('import','导入资料','primary','add'))+
 `<div class="stats">${stat('问题样本',n,'已对比 '+p.docs.length+' 份资料','qs','blue')}${stat('官网要点齐全',full,'全部核对词有命中','check','green')}${stat('可补官网',kb?ready:'—',kb?'内部有可核实线索':'尚未导入内部资料','doc','blue')}${stat('需进一步调研',other,'外部待核或缺少依据','globe','amber')}</div>
 <div class="split"><section class="card"><div class="sub stack"><div class="spread"><h2>问题优先级</h2>${liveBtn('addQ','添加问题','link','add')}</div>
 <div class="filters"><input type="search" id="find" placeholder="搜索问题或型号" value="${H(search)}"><select aria-label="状态" id="status">${opt(['全部状态','可补官网','已命中','外部待核','部分缺失','缺少依据','待拆解'],filter)}</select></div></div><div id="items" class="list"></div></section><div id="side" class="card"></div></div>
 <p class="hint foot">${demo?'本页所有分析均基于虚构数据。':''}结果仅限导入样本。按提问次数和未命中比例排序，字面命中需人工复核。</p>`
}
function list(){
 const shown=stats.filter(s=>(filter==='全部状态'||s.status===filter)&&norm(s.q.text+' '+s.q.anchor).includes(norm(search)));
 const active=shown.find(s=>s.i===selected)||shown[0];
 if(active)selected=active.i;
 $('items').innerHTML=shown.map(({i,q,status,seen,terms})=>`<button class="pick ${selected===i?'active':''}" data-act="pick" data-id="${i}"><b>${H(q.text)}</b><div class="spread"><div class="row">${statusTag(status)}<small>${H(q.source)} · ${q.n} 次</small></div><small>官网 ${seen.web.size} / ${terms.length}</small></div></button>`).join('')||'<div class="empty">暂无匹配，请调整筛选或添加问题。</div>';
 $('side').innerHTML=active?detail(active):'<div class="empty">选中问题后将在此显示证据</div>';
 $('find').oninput=e=>{search=e.target.value;list()};
 $('status').onchange=e=>{filter=e.target.value;list()};
}
function detail(s){
 const {q,i,terms,seen,blocks}=s;
 const available=new Set(p.docs.filter(d=>d.body.trim()).map(d=>d.type));
 return `<div class="focus"><div class="spread"><span>${demo?"模拟 · ":""}证据对照　/　${s.status}</span>${liveBtn('editQ','编辑要点','','edit',i)}</div><h2>${H(q.text)}</h2><small>限定主题　${H(q.anchor||'全库检索')}　 ·　${H(q.source)}</small></div>
 <div class="pad stack"><table class="matrix"><thead><tr><th>核对要点</th><th>官网</th><th>内部资料</th><th>外部文章</th></tr></thead><tbody>${terms.map(t=>`<tr><td>${H(t)}</td>${ids.map(k=>`<td>${!available.has(k)?'<small>未导入</small>':seen[k].has(t)?'<span title="有命中" class="yes">'+ico('check')+'</span>':'<span class="no" title="未命中">'+ico('dot')+'</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 ${note('<b>建议行动</b>'+s.actions.map(t=>'<p>'+H(t)+'</p>').join(''))}
 <div><div class="spread" style="margin-bottom:10px"><h3>命中证据</h3>${btn('trial','试改后复查','link','edit',i)}</div>${ids.map(k=>`<details ${k==='web'?'open':''}><summary>${kind[k]}　<small>${blocks[k].length} 个片段</small></summary>${quote(blocks[k])}</details>`).join('')}</div></div>`
}
function quote(rows){
 return rows.slice(0,18).map(({d,v,hits})=>`<div class="quote"><b>${H(d.title)}</b>　${anchor(d.url)}<br>${H(v)}<br><small>命中 · ${H(hits.join(' / '))}</small></div>`).join('')||'<small>没有找到匹配片段</small>'
}
function trial(i){
 const s=stats.find(x=>x.i===i);
 show('试改后复查',`<div class="stack"><b>${H(s.q.text)}</b><small>请勿粘贴敏感信息。仅在这里试算，关闭后丢弃草稿。</small><textarea id="draft" rows="5" placeholder="写入修改后的段落">${H(demo&&i===0?p.draft:'')}</textarea><div id="trialResult"></div>${note('补入关键词只能使要点命中。发布前仍须核实数据、来源及对外权限。')}</div>`);
 const calc=()=>{const t=gap(s.q,prepare([...p.docs,{title:'草稿',type:'web',body:$('draft').value}]));
 $('trialResult').innerHTML='<h2>官网命中　'+s.seen.web.size+' / '+s.terms.length+'　→　'+t.seen.web.size+' / '+s.terms.length+'</h2><p>仍缺少　'+H(t.missing.join('、')||'无')+'</p>'};
 $('draft').oninput=calc;calc();
}
function questions(){
 return title('客户问题库','按咨询、搜索词和公开 FAQ 等来源归类，记录观察次数。',liveBtn('extract','从资料提取')+liveBtn('importQ','批量导入')+liveBtn('addQ','添加问题','primary','add'))+
 '<div class="stack">'+note('工单与销售原话能说明客户实际问过。公开 FAQ 和社区问题可用来选题，搜索词反映检索意图。次数按导入记录计算，不等于独立客户数。')+
 card('已收集 '+p.qs.length+' 个问题',table(['问题','来源 / 次数','限定主题','核对要点','操作'],p.qs.map((q,i)=>`<tr><td class="title">${H(q.text)}</td><td>${H(q.source)} · ${q.n}</td><td>${H(q.anchor||'全部')}</td><td>${H(q.terms||'待补充')}</td><td>${liveBtn('editQ','编辑','link','',i)}${btn('inspect',hasWeb()?'分析':'准备资料','link','',i)}</td></tr>`)))+'</div>'
}
function qform(i){
 const q=p.qs[i]||{text:'',source:'',n:1,terms:'',anchor:''};
 form(i<0?'添加问题':'编辑问题与核对要点',inp('text','问题原文',q.text,2)+inp('source','来源',q.source)+inp('n','观察次数',q.n)+btn('guess','自动拆解主题与要点','blue')+inp('anchor','限定主题（可选，多个主题需同时出现）',q.anchor,0,false,'填写产品型号')+inp('terms','核对要点，逗号分隔',q.terms,2,false,'开发套件,测试条件,费用|价格')+note('逗号表示不同要点，竖线 | 表示同义词。系统按短句或标题限定主题，再匹配正文。自动推荐的词请复核。')+(i>=0?btn('removeQ','移除此问题','danger','',i):''),d=>{
   if(!d.text||!d.source||!Number.isSafeInteger(+d.n)||+d.n<1)throw Error('请确认问题、来源和正整数次数');
   if(!d.terms){const g=infer(d.text);d.terms=g.terms;d.anchor=d.anchor||g.anchor}
   const next={...d,n:+d.n,done:false};
   if(i>=0)p.qs[i]=next;else p.qs.push(next);
   filter='全部状态';search='';selected=i<0?p.qs.length-1:i
 })
}
function insertQs(qs){
 let n=0;
 for(const item of qs){
   const {text,source}=item;if(!qid(text))continue;
   const prev=p.qs.find(q=>qid(q.text)===qid(text)&&q.source===source);
   if(prev)prev.n+=item.n;
   else {p.qs.push({...infer(text),...item,done:false});n++}
 }
 toast('新增 '+n+' 题，已合并同一来源的重复问法');view='qs'
}
function collect(){
 const rows=[];
 for(const d of p.docs)for(const text of getQs(d.body)){
   const source='提取 · '+d.title;
   if(!p.qs.some(x=>qid(x.text)===qid(text)&&x.source===source))rows.push({text,source,n:1});
 }
 if(!rows.length)return show('从资料提取问题',note('没有新的候选问句。请先导入包含“如何、怎么、哪些”等问题原文的 FAQ、客户访谈或社区帖子。'));
 form('候选问题 · 请勾选',note('句式识别只提供线索。请排除无关内容和重复问法。')+rows.slice(0,250).map((r,i)=>`<label class="row"><input style="width:auto" type="checkbox" name="c${i}">${H(r.text)} <small>${H(r.source)}</small></label>`).join(''),d=>{const take=rows.filter((r,i)=>d['c'+i]);if(!take.length)throw Error('请勾选候选问题');insertQs(take)},'加入问题库')
}
function qbulk(){
 form('批量导入问题',inp('source','资料来源','')+inp('text','每行一题，或粘贴带表头的 CSV / Excel 内容','',7,false,'每行填写一条原始问题')+'<input name="file" type="file" accept=".txt,.csv,.tsv">'+note('识别“问题 / 查询 / Query / Question”列，另可提供“来源、次数、限定主题、要点”。次数默认 1。相同来源、忽略标点后相同的问题会合并。'),async d=>{
  const raw=d.file.size?await d.file.text():d.text;
  rejectDemo(raw);if(!raw.trim())throw Error('请添加问题');
  const header=raw.split(/[\r\n]/)[0].toLowerCase().split(/[,\t]/).map(s=>s.trim().replaceAll('"',''));
  const pos=header.findIndex(s=>['问题','查询','搜索查询','热门查询','query','queries','question','top queries'].includes(s));
  const rs=pos<0?raw.split(/\r?\n/).map(s=>[s]):csv(raw).slice(1);
  const mapped=rs.map(a=>{
    let n=Number(a[header.indexOf('次数')]);
    return {text:(a[Math.max(pos,0)]||'').trim(),source:a[header.indexOf('来源')]||d.source,n:Number.isSafeInteger(n)&&n>0?n:1,
      ...(a[header.indexOf('限定主题')]?{anchor:a[header.indexOf('限定主题')]}:{}),...(a[header.indexOf('要点')]?{terms:a[header.indexOf('要点')]}:{})}
  }).filter(q=>q.text);
  if(!mapped.length)throw Error('无有效问题');insertQs(mapped)
 },'导入并拆解')
}
function docs(){
 return title('资料与采集',demo?'查看虚构官网、内部记录和第三方文章，了解证据来自哪里。':'将产品知识、公开页面和第三方文章分开存放。更新后，全部问题自动重新比对。',liveBtn('fetch','批量采集网址','','globe')+liveBtn('import','导入资料','primary','add'))+
 '<div class="stack">'+note(demo?'演示材料仅供阅读，真实资料请在独立的真实分析页导入。':'支持 TXT、Markdown、HTML、CSV 和粘贴正文。内部文档仅在本机分析。请先去掉客户个人信息。')+
 ids.map(k=>card(kind[k]+'　'+p.docs.filter(d=>d.type===k).length,table(['来源','资料标题','正文字数','操作'],p.docs.map((d,i)=>k!==d.type?'':`<tr><td>${tag(d.origin==='模拟'?'模拟':d.origin==='网页采集'?'网页采集':'导入 · '+d.origin,d.origin==='模拟'?'amber':d.origin==='网页采集'?'green':'blue')}</td><td class="title"><b>${H(d.title)}</b>　${anchor(d.url)}</td><td>${d.body.length}</td><td>${btn('read','查看','link','',i)} ${liveBtn('delete','移除','link danger','',i)}</td></tr>`).filter(Boolean)))).join('')+'</div>'
}
function parsePage(raw,res){
 const tmp=document.createElement('template');tmp.innerHTML=raw;
 const dom=tmp.content,find=s=>dom.querySelector(s),all=s=>Array.from(dom.querySelectorAll(s));
 const title=find('title')?.textContent.trim()||'';
 const audit={title,desc:!!find('meta[name="description" i]')?.getAttribute('content')?.trim(),canonical:!!find('link[rel~="canonical" i]')?.getAttribute('href'),h1:all('h1').length,h2:all('h2').length,status:res?.status||0,bot:res?.robots?.agents?.['OAI-SearchBot']?.allow===false?'限制':res?.robots?.agents?.['OAI-SearchBot']?'未见禁止':'未检测',sitemaps:res?.robots?.sitemaps??null,robots:all('meta[name="robots" i],meta[name="googlebot" i]').map(m=>m.content).concat(res?.xrobots||'').join(' ').trim(),when:stamp()};
 all('nav,style,script,noscript,aside,svg,template,footer,header,title,iframe,form,[hidden]').forEach(el=>el.remove());
 all('h1,h2,h3,section,p,div,li,td,br').forEach(e=>e.after('\n'));
 const body=(find('main')||find('article')||dom).textContent.split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
 return {title,body,audit}
}
const typeKey=v=>ids.find(k=>kind[k]===v||k===v);
function mergeDocs(arr){
 for(const d of arr){
   const i=d.url?p.docs.findIndex(x=>x.url===d.url&&d.type===x.type):-1;
   if(i<0)p.docs.push(d);else if(d.origin==='Spider 元数据'&&p.docs[i].body)p.docs[i].audit=d.audit;else p.docs[i]=d;
 }
 p.qs.forEach(q=>q.done=false)
}
function docForm(){
 form('导入资料',sel('type','资料归属',Object.values(kind),'内部资料')+inp('title','标题（粘贴时可填）','',0,false)+inp('url','原始链接（可选）','',0,false)+inp('body','粘贴正文或 HTML，也可选择多个文件','',5,false)+
 '<input type="file" multiple name="files" accept=".html,.htm,.md,.txt,.csv,.tsv">'+note('UTF-8 文件。CSV 表头为“标题、正文”，可另加“类型、网址”。支持 Screaming Frog 英文版 Internal CSV（Address、Status Code）。仅有元数据时只做官网诊断。同类同网址会替换旧记录，资料更新会重开复核。'),
 async d=>{
   const arr=[],files=[...$('editor').elements.files.files];
   function parse(s,name){
     if(!s.trim())return;
     rejectDemo(s);
     if(/\.(csv|tsv)$/i.test(name)||!name&&/^(标题|类型|网址|title|address)[,\t]/i.test(s)){
       const [heads,...rs]=csv(s);
       const col=(...args)=>heads.findIndex(h=>args.includes(h.toLowerCase()));
       const ti=col('标题','title','title 1'),bi=col('正文','body','text','page text','markdown'),ui=col('网址','url','address'),ki=col('类型','type');
              if(bi<0&&ui>=0&&col('status code')>=0){
         for(const r of rs){
           if(!r[ui]||!/html/i.test(r[col('content type')]||'html'))continue;
           const get=(...keys)=>r[col(...keys)]||'';
           const num=tag=>heads.filter((v,i)=>v.toLowerCase().startsWith(tag+'-')&&/^\d+$/.test(v.slice(3))&&r[i]).length;
           arr.push({type:'web',title:get('title 1')||r[ui],url:r[ui],body:'',origin:'Spider 元数据',audit:{
             title:get('title 1'),status:Number(get('status code')),desc:!!get('meta description 1'),canonical:!!get('canonical link element 1'),h1:num('h1'),h2:num('h2'),bot:'未测',when:'CSV 导入',robots:get('meta robots 1')
           }})
         }
         return
       }
       if(bi<0)throw Error('CSV 缺少正文列。只有网址时请用批量采集。');
       for(const r of rs)if(r[bi])arr.push({type:typeKey(r[ki]||d.type),title:r[ti]||r[ui]||'导入文章',body:r[bi],url:r[ui]||'',origin:'CSV'});
     }else{
       const h=/\.html?$/i.test(name)||/<(?:html|body|h1|p|div|title|main)\b/i.test(s)?parsePage(s):{body:s};
       arr.push({...h,type:typeKey(d.type),title:(!name&&d.title)||h.title||name||s.slice(0,28),url:!name?d.url:'',origin:h.audit?'HTML':'文本'})
     }
   }
   parse(d.body,'');for(const f of files)parse(await f.text(),f.name);
   if(arr.some(x=>!x.type))throw Error('类型请填官网、内部资料或外部文章');
   if(!arr.length)throw Error('请提供有效正文或文件');
   mergeDocs(arr);toast('已处理 '+arr.length+' 份资料，重新计算全部问题')
 },'导入并重算')
}
function batch(){
 if(!online)return show('免费采集公开网页','<div class="stack"><p>当前为离线版。先保存项目，双击同目录的「启动网页采集.bat」，在自动打开的本地页面载入项目。需要 Python 3.10+，无需密钥。</p>'+note('也可以在此直接导入本地 HTML 文件或含正文的 CSV。')+liveBtn('import','导入本地文件','primary')+'</div>');
 form('批量采集公开网页',sel('type','资料归属',['官网','外部文章'])+inp('urls','公开网址，每行一个，单批最多 15 个','',6,true,'每行填写一个公开网页的完整地址')+note('逐页检查 robots.txt 并读取静态 HTML。只提交 URL，不上传问题和知识库。相同类型及网址会更新，资料更新会重开复核。')+'<div id="progress" class="text"></div>',async d=>{
   const urls=uniq(d.urls.split(/\s+/)).filter(Boolean);
   if(!urls.length||urls.length>15||urls.some(x=>!/^https?:\/\//i.test(x)||!domain(x)))throw Error('请提供 1–15 个完整公开网址');
   const dialog=$('modal'),pr=$('progress'),out=[],errs=[];
   for(let i=0;i<urls.length;i++){
     if(!pr.isConnected||!dialog.open)return false;
     pr.textContent='正在读取 '+(i+1)+' / '+urls.length;
     try{
       const r=await fetch('/audit',{method:'POST',headers:{'Content-Type':'application/json','X-GEO-Lens':'audit'},body:JSON.stringify({url:urls[i]}),signal:AbortSignal.timeout(30000)});
       const info=await r.json();if(!r.ok)throw Error(info.error);
       const h=parsePage(info.html,info);rejectDemo(h.body);out.push({...h,title:h.title||info.url,url:info.url,type:typeKey(d.type),origin:'网页采集'})
     }catch(e){errs.push(urls[i]+' · '+e.message)}
     if(i+1<urls.length)await new Promise(r=>setTimeout(r,800))
   }
   if(!pr.isConnected||!dialog.open)return false;
   if(out.length){mergeDocs(out);changed()}
   show('采集完成',note('成功 '+out.length+' 页，失败 '+errs.length+' 页。失败页面未参与本次更新。')+'<p class="text">'+H(errs.join('\n'))+'</p>');return false
 },'开始采集')
}
function technical(){
 const pages=p.docs.filter(d=>d.type==='web'&&d.audit);
 return title('官网技术诊断','按页检查静态 HTML。网络状态需通过实际采集或爬虫报告获取。',liveBtn('fetch','批量采集网址','primary','globe'))+
 '<div class="stack">'+note('纯文本和普通 CSV 未做网页诊断。HTTP 200 仅证明本次请求成功，robots.txt 只做常用规则近似判断，站点地图仅统计声明数。')+
 card((demo?'模拟页面检查 · ':'页面检查 · ')+pages.length,table(['页面 / 检查日期','HTTP','OAI-SearchBot','H1 / H2','描述','Canonical','详情'],pages.map(d=>{
 const a=d.audit;return `<tr><td class="title">${H(d.title)}<br><small>${H(a.when)} · ${H(d.origin)}</small></td><td>${tag(a.status||'未测',a.status===200?'green':a.status?'rose':'')}</td><td>${H(a.bot)}</td><td>${H(a.h1)} / ${H(a.h2)}</td><td>${a.desc?'有':'未见'}</td><td>${a.canonical?'有':'未见'}</td><td>${btn('read','检查','link','',p.docs.indexOf(d))}</td></tr>`})))+
 (demo?note(H(p.observation),'notice'):'')+'</div>'
}
function readDoc(i){
 const d=p.docs[i],a=d.audit;
 show(H(d.title),'<div class="stack">'+(a?note('Title　'+H(a.title||'未见')+'<br>索引指令　'+H(a.robots||'未发现')+'<br>Sitemap 声明　'+H(a.sitemaps??'未测')+'<br>H1 / H2　'+H(a.h1)+' / '+H(a.h2)+'<br>页面描述　'+(a.desc?'有':'未发现')+'　规范网址　'+(a.canonical?'有':'未发现')+'<br>请复核标题和正文是否一致，按页面用途评估缺失项。'):'')+anchor(d.url)+'<p class="text">'+H(d.body)+'</p></div>')
}
const stages=['基线','复测'];
function records(){return p.answers.filter(a=>!!a.sim===demo&&(platform==='全部平台'||platform===a.platform)&&(scope==='全部问题'||score(a,p).branded===(scope==='品牌词')))}
function trend(a){
 if(!a.length)return card('提及率与官网引用率','<div class="empty">暂无数据 · '+(p.answers.length?'请调整筛选条件。':'记录第一条回答后才能计算提及率和引用率。')+'</div>');
 const group=new Map();
 for(const r of a){const key=JSON.stringify([r.q,r.platform]);if(!group.has(key))group.set(key,[[],[]]);group.get(key)[stages.indexOf(r.stage)].push(score(r,p))}
 const same=[...group.values()].filter(([l,r])=>l.length&&l.length===r.length);
 const rate=(arr,k)=>arr.length?arr.filter(x=>x[k]).length+' / '+arr.length+'　'+parseFloat((100*arr.filter(x=>x[k]).length/arr.length).toFixed(1))+'%':'—';
 const all=stages.map(stage=>a.filter(r=>r.stage===stage).map(r=>score(r,p)));
 const totals=all.map((v,i)=>!v.length?stages[i]+'　暂无数据':stages[i]+' '+v.length+' 条 · 提及 '+rate(v,'mention')+' · 官网 '+rate(v,'cite')).join('<br>');
 if(!same.length)return note('<b>'+(demo?'模拟数据':'样本计算')+' · 各阶段全部样本</b><br>'+totals)+card('阶段对比','<div class="empty">暂无可比数据 · 请补齐同平台、同问题、同样本量的基线和复测回答。</div>');
 return note('<b>'+(demo?'模拟数据':'样本计算')+' · 各阶段全部样本</b><br>'+totals)+card((demo?'模拟数据 · ':'样本计算 · ')+'可比问题 · '+same.length+' 组',table(['阶段','有效回答','提及品牌','引用官网','频段疑点'],stages.map((stage,i)=>{
 const arr=same.flatMap(g=>g[i]);return `<tr><td>${stage}</td><td>${arr.length}</td><td>${rate(arr,'mention')}</td><td>${rate(arr,'cite')}</td><td>${hasFacts()?arr.filter(f=>f.alerts.length).length:"未配置"}</td></tr>`
 }))+'<div class="pad hint">已选 '+a.length+' 条，'+(a.length-same.reduce((n,g)=>n+2*g[0].length,0))+' 条未纳入对比。仅比较同平台、同题且两期样本数相同的组。每条回答每项最多计一次，分母含无引用回答。频段疑点仅供复核。</div>')
}
function toolbar(){
 return `<div class="filters"><select id="platform" aria-label="平台">${opt(['全部平台',...uniq(p.answers.filter(a=>!!a.sim===demo).map(a=>a.platform))],platform)}</select><select id="scope" aria-label="问题分组">${opt(['非品牌词','品牌词','全部问题'],scope)}</select></div>`
}
function tracking(){
 const a=records();
 return title('AI 可见度','分平台比较基线与复测。提及按品牌名识别，官网引用按来源域名识别。',liveBtn('importAI','导入 CSV')+liveBtn('addAI','记录回答','primary','add'))+
 '<div class="stack">'+toolbar()+(demo?note('虚构演示 · 以下回答、链接和指标全部模拟。对比两轮提及率与引用率，再查看标红的频段疑点。','notice'):note('请保留回答原文、实际引用链接和测试日期。记录平台时注明地区、网页或 API 及联网模式。'))+
 trend(a)+card(demo?'模拟问答样本':'手动记录与导入样本',table(['阶段','问题与回答','品牌','官网','核验'],a.map(r=>{
  const f=score(r,p);
  return `<tr><td>${H(r.stage)}<br><small>${H(r.platform)} · ${H(r.date)}</small><br>${tag(demo?'模拟':r.origin==='手动记录'?'手动记录':'导入',demo?'amber':'blue')}</td><td class="title">${H(r.q)}<br><small>${H(r.answer)}</small><br>${refs(r).map(u=>anchor(u,domain(u))).join(' ')}</td><td>${f.mention?tag('提及','green'):'—'}</td><td>${f.cite?tag('引用','blue'):'—'}</td><td>${f.alerts.length?tag('需核对','rose')+'<br>'+H(f.alerts.join('；')):hasFacts()?'未触发':'未配置核对表'}${demo?'':btn('rmAI','移除','link danger','',p.answers.indexOf(r))}</td></tr>`
 })))+'</div>'
}
function aiForm(bulk){
 const body=bulk?inp('raw','粘贴 CSV 或 Excel，第一行使用下方列名','',7,false,'阶段,平台,日期,问题,回答,来源')+'<input type="file" name="file" accept=".csv,.tsv">'+note('阶段,平台,日期,问题,回答,来源<br>阶段填基线或复测。来源列用空格分隔完整链接，无引用时留空。相同的行也视为独立采样，请勿重复导入。'):
 sel('stage','采样阶段',stages)+inp('platform','平台及测试设置',p.answers.filter(a=>!a.sim).at(-1)?.platform||'')+inp('date','采样日期',stamp())+
 sel('from','从问题库选择',['自定义',...p.qs.map(q=>q.text)])+inp('q','原始问题','',2)+inp('answer','回答正文（去掉来源列表）','',4)+inp('urls','明确引用的完整链接，每行一个','',2,false);
 form('添加真实回答',body,async d=>{
   let rows=[d];if(bulk){
     const raw=d.file.size?await d.file.text():d.raw;rejectDemo(raw);
     const [hd,...rest]=csv(raw);
     rows=rest.map(a=>Object.fromEntries(['stage','platform','date','q','answer','urls'].map((k,i)=>[k,a[hd.indexOf(['阶段','平台','日期','问题','回答','来源'][i])]||''])))
   }
   if(!rows.length||rows.some(r=>!stages.includes(r.stage)||!r.q||!r.answer||!r.date||!r.platform||r.urls.split(/\s+/).filter(Boolean).some(l=>!/^https?:\/\//i.test(l)||!domain(l))))throw Error('请检查阶段、列名、必填信息和链接格式。');
   p.answers.push(...rows.map(r=>({...r,origin:bulk?'导入':'手动记录'})));platform='全部平台';scope='全部问题'
 },'添加记录');
 if(!bulk)$('editor').elements.from.onchange=e=>{$('editor').elements.q.value=e.target.selectedIndex?e.target.value:''}
}
function external(){
 const counts=new Map();
 for(const a of records())for(const u of refs(a)){
   const k=domain(u);
   if(!counts.has(k))counts.set(k,[]);
   counts.get(k).push(u)
 }
 const relevant=stats.filter(s=>s.blocks.ext.length);
 return title('外部信源','先看回答引用了谁，再决定哪些问题值得邀请第三方核实。',liveBtn('fetch','采集外部页面','','globe'))+
 '<div class="stack">'+toolbar()+note((demo?'当前为模拟引用。':'')+'按每条回答的不同链接汇总。同一域名可以贡献多个页面。引用次数无法证明来源的独立性。')+
 card(demo?'模拟引用域名':'引用域名',table(['网站','链接次数','独立页面','来源'],[...counts].sort((a,b)=>b[1].length-a[1].length).map(([k,r])=>`<tr><td>${H(k)}</td><td>${r.length}</td><td>${uniq(r).length}</td><td>${k===domain(p.domain)||k.endsWith('.'+domain(p.domain))?'官网':'外部'}　${anchor(r[0],'示例')}</td></tr>`)))+
 card('资料库中的外部线索',table(['主题','外部样本','建议'],relevant.map(s=>`<tr><td class="title">${H(s.q.text)}</td><td>${H(s.blocks.ext[0].d.title)} · ${H(s.blocks.ext[0].d.origin)}</td><td>复核出处，再考虑独立评测或开发者答疑。${btn('inspect','查看证据','link','',s.i)}</td></tr>`)))+'</div>'
}
function tasks(){
 const todo=stats.filter(s=>s.status!=='已命中');
 return title('改进清单','按证据分配人工核查和内容编辑。资料更新后需重新复核。',btn('export','导出清单','primary','save'))+
 card('待处理 '+todo.filter(s=>!s.q.done).length+' 项',table(['状态','客户问题','下一步','进度'],todo.map(s=>`<tr><td>${statusTag(s.status)}</td><td class="title">${H(s.q.text)}<br>${btn('inspect','查看证据','link','',s.i)}</td><td class="title">${H(s.actions.join(' '))}</td><td>${demo?tag('待复核','amber'):liveBtn('done',s.q.done?'已处理':'标记完成',s.q.done?'green':'','',s.i)}</td></tr>`)))
}
function settings(blank){
 if(demo)return show('虚构企业档案',note('本企业、型号与所有验证资料均为虚构。演示模式仅供查看与试算。','notice')+'<div class="pad text">'+H([p.name,p.domain,p.facts].join('\n'))+'</div>');
 const b=blank?{}:p;
 form(blank?'创建真实项目':'品牌与核验资料',inp('name','品牌名称',b.name)+inp('domain','官网根域名',b.domain,0,true,'填写官网域名')+inp('aliases','其他名称，逗号分隔',b.aliases,0,false)+inp('facts','频段核对表，每行一个型号和 GHz 频段',b.facts,4,false,'型号,频段（可选）')+note('这里的基准用于标出 AI 回答中可疑的频段表述。只检查同一句里的型号与 GHz 数据，不自动判定产品准确率。'),d=>{
   if(!domain(d.domain).includes('.')||domain(d.domain).endsWith('.example')||!d.name)throw Error('请填写品牌名称和有效域名');
   d.domain=domain(d.domain);
   if(blank){if(!reset({...d,mode:'live',qs:[],docs:[],answers:[]}))return false}
   else Object.assign(p,d)
 })
}
function reset(obj){
 if(demo||!isLiveProject({...obj,format:'geo-radar-2'}))return false;
 if(dirty&&!confirm('切换将丢失未保存的更改，确定继续？'))return false;
 p=obj;selected=0;platform='全部平台';scope='全部问题';filter='全部状态';search='';view='gap';dirty=false;$('modal').close();render();return true
}
function restore(){
 const input=document.createElement('input');input.type='file';input.accept='.json';
 input.onchange=async()=>{
 try{
 const raw=await input.files[0].text();
 const obj=JSON.parse(raw);
 if(!isLiveProject(obj))return toast('仅接受真实项目。不能载入演示或模式不明的文件。');
 const ok=(v,fields)=>v&&fields.every(k=>typeof v[k]==='string');
 if(!ok(obj,['name','aliases','domain','facts'])||!obj.name.trim()||!domain(obj.domain).includes('.')||
 !obj.docs.every(d=>ok(d,['type','title','body','url','origin'])&&ids.includes(d.type))||
 !obj.qs.every(q=>ok(q,['text','source','terms','anchor'])&&Number.isSafeInteger(q.n)&&q.n>0)||
 !obj.answers.every(r=>ok(r,['q','answer','stage','platform','urls','date'])&&stages.includes(r.stage)))throw Error();
 reset({...obj,mode:'live',format:'geo-radar-2'})
 }catch{toast('文件无效，请选择本工具保存的 JSON 项目。')}
 };input.click()
}
function guide(){
 show('使用指南',`<div class="stack">
 ${note('演示与真实分析在独立标签页运行。演示只允许查看和试算。真实分析没有预置数据，不需要付费接口。')}
 <p><b>01　问题从哪里来？</b><br>优先导入已脱敏的销售或 FAE 记录。可从 FAQ、社区文章自动提取疑问句，勾选后入库。搜索词或竞品文章只用来扩充候选选题。</p>
 <p><b>02　如何自动找差距？</b><br>选择问题，看官网、内部、外部三列，展开命中证据。缺口按样本判断，内部有资料也要确认发布权限。点“试改后复查”看覆盖变化。</p>
 <p><b>03　如何验证业务效果？</b><br>查看官网诊断和 AI 可见度。手工收集相同问题的基线与复测回答，导入后自动比较。引用不代表答案正确。外部信源和改进清单帮助安排下一轮核实。</p>
 <p><b>04　换成自己的材料</b><br>打开真实分析，创建项目。导入网页和内部资料，再导入问题。关闭前保存 JSON，下一次载入即可接着复测。文件含原文，请勿提交 GitHub。</p>
 <small>匹配采用型号、分句、同义词和字面规则。未命中可能源于表达差异。没有自动发布、后台采样或模型推理。</small></div>`)
}
const commands={
 close:()=>$('modal').close(),guide,settings:()=>settings(false),
 blank:()=>settings(true),restore,
 save:()=>{download('GEO-Radar-LIVE-'+stamp()+'.json',JSON.stringify({...p,mode:'live',format:'geo-radar-2'},null,2));dirty=false;render();toast('请确认项目已下载到本地')},
 export:()=>outcsv('GEO-内容缺口-'+stamp(),[['问题','来源','次数','主题','要点','官网命中','内部命中','外部命中','未命中','状态','建议','进度','官网证据','内部证据','外部证据'],...stats.filter(s=>view!=='list'||s.status!=='已命中').map(s=>[s.q.text,s.q.source,s.q.n,s.q.anchor,s.q.terms,...ids.map(k=>[...s.seen[k]].join('、')),s.missing.join('、'),s.status,s.actions.join(' '),s.q.done?'已处理':'未标记',...ids.map(k=>uniq(s.blocks[k].map(r=>r.d.title+' '+r.d.url)).join(' | '))])]),
 import:docForm,fetch:batch,read:readDoc,delete:i=>{if(confirm('移除该资料并重新分析？')){p.docs.splice(i,1);p.qs.forEach(q=>q.done=false);changed()}},
 addQ:()=>qform(-1),editQ:qform,guess:()=>{const f=$('editor').elements,g=infer(f.text.value);f.terms.value=g.terms;f.anchor.value=g.anchor},
 removeQ:i=>{if(confirm('从问题库移除？')){p.qs.splice(i,1);$('modal').close();changed()}},
 pick:i=>{selected=i;list();if(innerWidth<=760)$('side').scrollIntoView({block:'start'})},
 inspect:i=>{if(!hasWeb())return go('doc');selected=i;filter='全部状态';search='';go('gap')},
 trial,extract:collect,importQ:qbulk,done:i=>{p.qs[i].done=!p.qs[i].done;changed()},
 addAI:()=>aiForm(false),importAI:()=>aiForm(true),rmAI:i=>{if(confirm('移除这条回答？')){p.answers.splice(i,1);platform='全部平台';changed()}}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;if(Object.hasOwn(navs,a))go(a);else if(!demo||['guide','close','settings','read','inspect','pick','trial','export'].includes(a))commands[a](Number(b.dataset.id))});
document.addEventListener('change',e=>{const v=e.target.value;switch(e.target.id){case 'platform':platform=v;break;case 'scope':scope=v;break;default:return}render()});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
render();
