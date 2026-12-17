"use strict";
// Loaded by demo.html only. Identifiers and URLs are reserved for this exercise.
function sample(){
 const site='https://q7lab.example', lab='https://board-review.example';
 const page=(title,path,body,h1,h2,desc,canonical)=>({
   type:'web',origin:'模拟',title,url:site+path,body,
   audit:{title,status:200,bot:'未见禁止',h1,h2,desc,canonical,when:'模拟快照',robots:'',sitemaps:1}
 });
 const doc=(type,title,body,path)=>({type,title,body,url:path?lab+path:'',origin:'模拟'});
 const docs=[
   page('QX7100 低功耗无线芯片','/qx7100','QX7100 支持 2.4 GHz 频段，面向电池供电的无线温湿度节点。配备 I²C 接口。',1,2,true,true),
   page('QX7100 开发套件','/kit','QX7100 开发套件提供 USB 供电、串口日志和低功耗模式切换。开发教程含固件烧录说明。',1,3,true,false),
   page('QX7200 无线控制器','/qx7200','QX7200 支持 2.4 GHz 频段。提供 SPI 接口和串口驱动，规格书列出工作温度范围。',1,2,true,true),
   page('选型手册','/compare','QX7100 与 QX7200 的选型对比表列出存储容量与通信接口。',0,1,false,false),
   page('样品服务','/support','QX7100 样品申请需提供项目阶段、数量和应用场景。',1,1,true,true),
   doc('kb','QX7100 功耗验证记录','QX7100 实测报告记录了休眠功耗。测试条件为室温、固定供电并断开调试器。请先核对报告版本与公开权限。'),
   doc('kb','QX7100 样品流程','QX7100 的交付周期由渠道库存决定，提交需求后由销售确认。'),
   doc('ext','QX7100 续航估算笔记','QX7100 的电池续航测算应区分采样和休眠阶段。','/power'),
   doc('ext','QX7200 移植笔记','QX7200 的驱动移植要核对操作系统版本和编译选项。','/driver')
 ];
 const qs=[
   ['QX7100 开发套件如何验证休眠功耗？','技术咨询',18,'QX7100','开发套件,供电,实测报告,测试条件'],
   ['QX7100 怎么申请样品，交期多久？','销售咨询',13,'QX7100','样品申请,交付周期'],
   ['QX7200 驱动支持哪些操作系统？','社区讨论',10,'QX7200','驱动,操作系统,编译选项'],
   ['QX7100 电池续航怎么估算？','站内搜索',9,'QX7100','电池续航,测算'],
   ['QX7200 提供哪些质保服务？','销售咨询',6,'QX7200','质保,退换流程'],
   ['QX7100 与 QX7200 如何选型？','技术咨询',8,'QX7100,QX7200','选型,接口,对比表'],
   ['QX7200 支持哪种接口，工作温度如何查询？','技术咨询',5,'QX7200','接口,工作温度,规格书'],
   ['QX7100 开发教程包含故障排查吗？','社区讨论',7,'QX7100','开发教程,故障排查'],
   ['QX7100 的固件可以远程升级吗？','技术咨询',4,'QX7100','远程升级,版本回滚'],
   ['QX7100 工作在哪个频段？','站内搜索',3,'QX7100','频段']
 ].map(([text,source,n,anchor,terms])=>({text,source,n,anchor,terms,done:false}));
 const prompts=['无线温湿度节点可以选哪些芯片？','如何估算无线节点的续航？','如何选择无线控制器？','申请芯片样品要准备什么？'];
 const answers=[
   ['可评估七号星栅的 QX7100，工作在 2.4 GHz。',site+'/qx7100'],
   ['根据不同功耗阶段估算。',lab+'/power'],
   ['可以对比接口和存储容量。',site+'/compare'],
   ['准备项目阶段和目标数量。',''],
   ['七号星栅的 QX7100 支持 5 GHz。',site+'/qx7100'],
   ['七号星栅方案可以分阶段测算。',lab+'/power'],
   ['建议比较接口和存储容量。',lab+'/driver'],
   ['七号星栅要求填写项目阶段和数量。',site+'/support']
 ].map(([answer,urls],i)=>({sim:true,stage:i<4?'基线':'复测',platform:'模拟问答平台',date:i<4?'第 1 轮':'第 2 轮',q:prompts[i%4],answer,urls}));
 return {mode:'demo',name:'七号星栅半导体',domain:'q7lab.example',aliases:'七号星栅',facts:'QX7100,2.4GHz\nQX7200,2.4GHz',docs,qs,answers,
   observation:'模拟观察　选型手册缺少 H1 和页面描述，可优先检查页面标题层次。单个标签不能决定 AI 是否引用。',
   draft:'QX7100 的实测报告附有测试条件，包含供电电压和调试器连接状态。'};
}
