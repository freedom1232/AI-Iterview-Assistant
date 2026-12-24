import test from 'node:test'
import assert from 'node:assert/strict'
import {match,nextQuestion,sample,summary,probeFor} from '../src/coach.js'
test('JD requirements are separated from project mentions',()=>{
 const result=match(sample)
 assert.ok(result.found.includes('模型评测'))
 assert.ok(result.missing.includes('PRD'))
 assert.ok(result.missing.includes('数据分析'))
})
test('personal contact details are removed before creating prompts',()=>{
 const cfg={...sample,mode:0,resume:'手机号 13800138000\n我负责项目设计 13800138000 demo@example.com'}
 assert.doesNotMatch(nextQuestion(cfg,[]).text,/13800|@/)
})
test('different answers select different follow-ups',()=>{
 assert.match(probeFor('做了 5 次复测，从60%提升到80%').text,/60%、80%/)
 assert.doesNotMatch(probeFor('访谈了8名学生').text,/分母/)
 assert.equal(probeFor('负责模型评测，回归任务最终通过 8/8').tag,'指标核实')
 assert.equal(probeFor('我们小组团队一起合作完成').tag,'个人贡献')
 assert.equal(probeFor('访谈调研收集用户反馈').tag,'需求证据')
 assert.equal(probeFor('模型评测时有规则误判').tag,'评测边界')
})
test('all modes can complete eight questions without repeats or empty skips',()=>{
 for(const mode of [0,1,2]) for(const a of ['', '我用访谈收集需求']){
   const turns=[]
   for(let i=0;i<8;i++){
     const q=nextQuestion({...sample,mode},turns)
     assert.ok(q.text && !turns.some(t=>t.q.key===q.key))
     turns.push({q,a})
   }
 }
})
test('skipped answers are excluded from counts',()=>{
 assert.deepEqual(summary([{a:''},{a:'项目目标是提高效率，我设计了原型。'}]),{count:1,coverage:[1,1,1,1]})
})
