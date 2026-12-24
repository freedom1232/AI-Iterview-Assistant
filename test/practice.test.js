import test from 'node:test'
import assert from 'node:assert/strict'
import {parseResume,choose,notes,delta,stats,speechInfo,evidence,conflict,coverage,extractWeak} from '../src/practice.js'
import {sample,match,bank} from '../src/coach.js'

for(const [example,tag] of [
 ['协助销售整理材料','个人贡献'], ['我们开发了管理系统','个人贡献'],['精通 SQL','能力佐证'],['熟悉数据分析','能力佐证'],['擅长协调研发','能力佐证'],['通过 8/8','数据依据'],['验证了 100% 的结果','绝对表述'],['用户等待下降 30 秒','数据依据'],['负责平台上线','使用效果'],['主导开发活动页','使用效果'],['完成 RAG 工具','技术边界'],['设计智能体','技术边界'],['开发 Agent 工具','技术边界'],['2026.10–2025.01 项目','日期顺序'],['2026年10月至2026年3月 实习','日期顺序']
])test('简历引用 '+example,()=>{
 const item=parseResume('电话 13800000000\n'+example).risks.find(v=>v.tag===tag)
 assert.ok(item?.text.includes(example))
 assert.ok(!item.text.includes('1380000'))
})

for(const term of ['需求分析','用户研究','模型评测','原型设计','SQL','Java','接口设计','实验设计','用户增长','团队协作','竞品分析','JavaScript','可视化','数据库','RAG']){
 test('岗位要求 '+term,()=>{
  assert.ok(match({resume:'项目中使用'+term+'能力',jd:term,role:'测试'}).found.includes(term))
  assert.ok(match({resume:'',jd:term,role:'测试'}).missing.includes(term))
 })
}

for(let i=0;i<5;i++)for(const [name,mode,level,seed] of [
 ['综合',0,1,null],['深挖',1,1,null],['挑战',1,2,null],['专项',2,0,bank[4]]
])test('多轮 '+name+' / '+i,()=>{
 const cfg={...sample,mode,level,persona:i,seed}
 const turns=[]
 for(let n=0;n<8;n++){
   const q=choose(cfg,turns)
   assert.ok(q.text&&q.hint)
   assert.ok(!turns.some(t=>t.q.text===q.text),q.text)
   turns.push({q,a:'我负责模型评测，通过率为80%，测试含八个样本。'})
 }
})
for (const term of ['通过率','准确率','留存率','成功率','完成率'])for(const [val,expected] of [['76%',true],['80%',false],['没统计',false]]){
 test('跨轮数据 '+term+val,()=>{
   const reply=conflict([{a:term+'为80%'},{a:term+'是'+val}])
   assert.equal(!!reply,expected)
   if(expected)assert.ok(reply.text.includes('80%')&&reply.text.includes(val))
 })
}
for(const [a,b,improved] of [
 ['我参加了活动','在项目中我负责需求分析，最终实现了目标。',true],
 ['项目','项目',false],['项目','',false],['','我负责需求分析',false],
 ['我们主导','',''],['项目','我负责',false],['项目','项目中我负责',true],['项目','项目中我测试',true],
 ['项目','项目结果',true],['目标','目标达到了',true],['测试','我负责测试',true],['最终','我负责，最终',true],
 ['需求','需求分析',true],['访谈','用户访谈',true],['项目负责测试结果','负责',false]
])test('改写比较 '+a+' -> '+b,()=>{
 assert.equal(delta(a,b).improved,!!improved)
})
for(const marker of ['abc@example.com','13800138000','https://example.org/abc','123456789012345678','姓名：某同学','电话：12345','微信：testid','身份证：某某','邮箱：test','地址：某地区']){
 test('隐私 '+marker,()=>{
  assert.ok(!JSON.stringify(parseResume(marker+'\n我负责调研和访谈')).includes(marker))
 })
}
test('空复盘不计算覆盖率',()=>assert.equal(coverage({turns:[{a:''}]}),null))
test('跳过的题目仍可标记',()=>assert.equal(extractWeak([{turns:[{a:'',weak:true}]}]).length,1))
test('雷达图保留未涉及状态',()=>assert.ok(evidence([]).every(d=>d.value===null)))
test('建议引用真实原句',()=>assert.equal(evidence([{a:'我设计了原型',q:bank[2]}])[4].quotes[0],'我设计了原型'))
test('逐句分析数字',()=>assert.ok(notes('增长20%。')[0].suggestion.includes('样本')))
test('个人贡献提示',()=>assert.ok(notes('大家共同开发。')[0].suggestion.includes('个人')))
test('最近七天与历史改写区分',()=>assert.equal(stats([{turns:[{a:'项目',revision:'我负责项目',changed:1}],seconds:10}]).recent,0))
test('语音统计',()=>assert.deepEqual(speechInfo('嗯，然后',3,1),{seconds:3,pauses:1,rate:60,fillers:2}))
test('答题时长四舍五入',()=>assert.equal(stats([{turns:[],seconds:70}]).minutes,1))
test('跳过问题后继续',()=>assert.ok(choose({...sample,mode:0},[{a:'',q:bank[2]}]).text))
