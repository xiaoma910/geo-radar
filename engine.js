"use strict";
const vocab=['开发套件|开发板套件|评估套件|开发包|dev-box|devkit','实测报告|实测数据|测试报告|实测结果','测试条件|测试环境|试验条件','样品申请|申请样品|申请试样|样片申请|申请样片','交付周期|交货期|交期|多久到货','电池续航|电池寿命|续航时间|续航','选型|如何选择|怎么选|选择依据','对比表|对照表|比较表','人体存在|人存|人体在场','误触发率|误报率','智能照明|智能灯控','功耗|耗电','接口|通信方式|通讯方式','模组|模块','价格|定价|报价','开发教程|入门教程','固件名|固件命名','驱动|driver','频段|24ghz|60ghz|77ghz','芯片|soc','测算|估算','方案评估|方案验证','规格书|datasheet|数据手册','供电|电源','工作温度|温度范围','精度|准确度','质保|保修'].map(x=>x.split('|'));
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().trim().replace(/(\d)\s+(ghz|mhz)/g,'$1$2');
const uniq=v=>Array.from(new Set(v));
const parts=s=>uniq(String(s||'').split(/[,，;；、\n]/).map(t=>t.trim()).filter(Boolean));
function matches(hay,s){
  const t=norm(s);
  if(!t)return false;
  if(!/^[a-z\d]|[a-z\d]$/.test(t))return hay.includes(t);
  let i=hay.indexOf(t);
  while(i>=0){
    if(!(/^[a-z\d]/.test(t)&&/[a-z0-9]/.test(hay[i-1]||''))&&!(/[a-z\d]$/.test(t)&&/[a-z0-9]/.test(hay[i+t.length]||'')))return true;
    i=hay.indexOf(t,i+1)
  }
  return false
}
function infer(text){
  const ids=uniq(text.normalize('NFKC').toUpperCase().match(/\b[A-Z]+[0-9][A-Z0-9]*(?:-[A-Z0-9]+)*\b/g)||[]);
  let tokens=vocab.filter(group=>group.some(t=>matches(norm(text),t))).map(g=>g[0]);
  const raw=text.replace(/如何|为什么|什么|有没有|怎么|哪[些个种]|是否|提供|需要|区别|多少|可以|比较|支持|一款|有无|适合|能否|哪些|以及|相关|我们|关于|了解|[吗呢的和与了在是有要对]|[^\u4e00-\u9fa5a-zA-Z0-9\-]/g,' ').split(/\s+/).filter(s=>s.length>=2&&s.length<=16);
  if(!tokens.length||!ids.length&&tokens.length<2)tokens=uniq([...tokens,...raw.filter(s=>!ids.includes(s.toUpperCase()))]).slice(0,6);
  return {anchor:ids.join(','),terms:tokens.filter(s=>!ids.includes(s.toUpperCase())).join(',')};
}
function getQs(s){
  const out=[];
  for(let ln of s.split(/[\n。！？?!]/g).map(l=>l.trim())){
    ln=ln.replace(/^(?:Q\d*|问题\d*|问|客户|用户|[\d\-#*]+)[、.．:：\s]+/i,'').trim();
    if(ln.length>3&&ln.length<=120&&/什么|如何|怎么|为啥|为何|哪些|能否|是否|多久|多少|有没有|吗$|哪[种个款]|怎样|why |how |what |which /i.test(ln))out.push(ln+'？')
  }
  return uniq(out)
}
const qid=s=>norm(s).replace(/[\p{P}\p{S}\s]/gu,'');
function prepare(docs){
  const index=[];
  for(const d of docs){
    for(const ln of d.body.split(/[\r\n。！？?!]+/).map(s=>s.trim()).filter(Boolean)){
      if(/为什么|怎么|如何|哪些|是否|多久|多少|有没有|吗$/.test(ln)&&ln.length<70)continue;
      for(let j=0;j<ln.length;j+=270){
        const v=ln.slice(j,j+320);
        index.push({d,v,hay:norm(v),title:norm(d.title)})
      }
    }
  }
  return index
}
function gap(q,index){
  const keys=parts(q.anchor), terms=parts(q.terms);
  const groups=terms.map(s=>s.includes('|')?s.split('|'):vocab.find(g=>g[0]===s)||[s]);
  const blocks={kb:[],web:[],ext:[]};
  const anchors=keys.map(k=>k.split('|'));
  const passes=hay=>anchors.every(group=>group.some(k=>matches(hay,k)));
  for(const row of index){
    const {d,hay,title}=row;
    if(!passes(hay)&&!passes(title))continue;
    const hits=terms.filter((_,i)=>groups[i].some(t=>matches(hay,t)));
    if(hits.length)blocks[d.type].push({...row,hits})
  }
  const seen={};
  for(const type of ['web','kb','ext']){
    blocks[type].sort((a,b)=>b.hits.length-a.hits.length);
    seen[type]=new Set(blocks[type].flatMap(r=>r.hits));
  }
  const missing=terms.filter(t=>!seen.web.has(t));
  const ready=missing.filter(t=>seen.kb.has(t));
  const outside=missing.filter(t=>!seen.kb.has(t)&&seen.ext.has(t));
  const unknown=missing.filter(t=>!seen.kb.has(t)&&!seen.ext.has(t));
  let status=!terms.length?'待拆解':!missing.length?'已命中':ready.length?'可补官网':outside.length?'外部待核':seen.web.size?'部分缺失':'缺少依据';
  const actions=[];
  if(ready.length)actions.push('请产品团队确认「'+ready.join('、')+'」能否公开，补进'+(blocks.web[0]?'《'+blocks.web[0].d.title+'》':'选型指南或 FAQ')+'。');
  if(outside.length)actions.push('请技术人员核实外部资料中的「'+outside.join('、')+'」，必要时邀请独立评测。');
  if(unknown.length)actions.push('向 FAE 索取「'+unknown.join('、')+'」的依据，确认适用条件。');
  if(!actions.length)actions.push(terms.length?'检查命中段落能否直接回答问题，并核实版本、数值与例外条件。':'编辑这条问题，补充需要核对的要点。');
  return {q,terms,missing,seen,blocks,status,actions,priority:missing.length?(q.n||1)+missing.length/terms.length:0};
}
function domain(s){
  try {const u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s);return /^https?:$/.test(u.protocol)?u.hostname.replace(/^www\./,'').replace(/\.$/,''):''}catch{return ''}
}
const refs=a=>uniq(a.urls.split(/[\s,，;；]+/).filter(v=>/^https?:\/\//i.test(v)&&domain(v)));
function score(a,p){
  const b=domain(p.domain), cite=!!b&&refs(a).some(r=>domain(r)===b||domain(r).endsWith('.'+b));
  const aliases=[p.name,...parts(p.aliases)].filter(Boolean);
  const has=s=>aliases.some(t=>matches(norm(s),t));
  const alerts=[];
  for(const l of p.facts.split('\n')){
    const [model,freq]=parts(l);
    if(!model||!freq)continue;
    for(const x of a.answer.split(/[。；;!?\n]/)){
      if(!matches(norm(x),model))continue;
      const f=uniq(norm(x).match(/\d+(?:\.\d+)?ghz/g)||[]);
      if(f.length&&!f.includes(norm(freq)))alerts.push(model+' 同句出现 '+f.join('/')+'，基准为 '+freq+'，需复核频段语境');
    }
  }
  return {cite,mention:has(a.answer),branded:has(a.q),alerts:uniq(alerts)}
}
function csv(s){
  const rows=[]; let quoted=false, r=[], t='';
  s=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const sep=s.split('\n')[0].includes('\t')?'\t':',';
  for(let i=0;i<=s.length;i++){
    const c=i<s.length?s[i]:'\n';
    if(c==='"'&&quoted&&s[i+1]==='"'){t+='"';i++}
    else if(c==='"'&&(quoted||!t))quoted=!quoted;
    else if(!quoted&&(c===sep||c==='\n')){
      r.push(t.trim());t='';
      if(c==='\n'){if(r.some(Boolean))rows.push(r);r=[]}
    }else t+=c;
  }
  if(quoted)throw Error('CSV 引号不完整');
  return rows;
}

// Reject marked demonstration exports before parsing or changing the current project.
function rejectDemo(raw){
  if(/DEMO_ONLY|虚构演示|模拟问答平台|(?:^|[.\w-])\.example(?![.\w-])/i.test(raw))
    throw Error('检测到演示标记或虚构域名，请使用真实资料。');
}
function isLiveProject(obj){
  if(!obj||!Array.isArray(obj.docs)||!Array.isArray(obj.answers)||!Array.isArray(obj.qs))return false;
  const v1=obj.format==='geo-radar-1'&&obj.example===false&&obj.mode===undefined;
  const v2=obj.format==='geo-radar-2'&&obj.mode==='live'&&!obj.example;
  if(!v1&&!v2)return false;
  if(obj.answers.some(a=>!a||a.sim)||obj.docs.some(d=>!d||d.sim||d.origin==='模拟')||obj.qs.some(q=>!q||q.sim))return false;
  try{rejectDemo(JSON.stringify(obj))}catch{return false}
  return true
}
