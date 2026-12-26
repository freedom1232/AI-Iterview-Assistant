import {bank,clip,criteria,nextQuestion,probeFor,assess} from './coach.js'

export const interviewers=['业务面试官','HR 面试官','技术面试官','压力面试官','部门负责人']
export const difficulty=['基础','标准','挑战']
const priorities=[
 ['产品价值','你如何确定这件事比其他需求更值得做？','比较收益、成本与被放弃的方案。'],
 ['团队沟通','为了让同伴理解你的想法，你具体做过什么？','描述分歧、你说过的话以及共同决定。'],
 ['技术边界','如果最关键的技术环节失效，你会怎样发现并处理？','说明异常信号、降级路径和验证标准。'],
 ['反例检验','如果换一个样本后结论相反，你会怎样解释？','主动说明样本限制和需要补充的证据。'],
 ['资源配置','如果人力和时间都减半，你会保留哪项投入？','说明目标、资源限制和停止投入的条件。']
]
const signals=[
 [/100\s*[%％]|完全解决|绝对|零失误|零错误|从未出错/,'绝对表述','这句话适用的样本范围是什么？有没有未覆盖的情况？','说明测试范围和反例，谨慎使用绝对表述。'],
 [/\d+\s*(?:[%％]|\/\d+|倍|名|人|条|次|秒|个|天|万|页|款|位|分钟|小时)/,'数据依据','数字从哪里来？能用一条具体记录还原统计过程吗？','说清统计对象、时间范围和计算口径。'],
 [/团队|我们|协助|参与|共同/,'个人贡献','团队产出里，哪一部分能由你当场展示或解释？','区分集体决策和个人交付。'],
 [/熟悉|掌握|擅长|精通|善于/,'能力佐证','最近一次使用这项能力时，你亲手解决了哪个问题？','给出最近一次具体应用的过程和结果。'],
 [/上线|发布|落地|从\s*0\s*到\s*1|主导|成功交付/,'使用效果','交付后谁实际用了这个成果？你怎样知道它有用？','没有真实使用数据时，区分已完成的工作和验证计划。'],
 [/Agent|RAG|微调|大模型|智能体/i,'技术边界','哪些步骤需要模型判断？哪些可以用固定规则完成？','解释技术选择、失败条件和替代方案。']
]
export const scrub=text=>String(text||'').replace(/[\w.+-]+@[\w.-]+|https?:\/\/\S+|(?:\+?86[- ]?)?1\d{10}|[\dX]{15,18}/gi,'').trim()
const sentences=t=>t.split(/[\n。！？；]+/).map(v=>v.trim()).filter(Boolean)
export function parseResume(text){
 const rows=sentences(scrub(text)).filter(r=>!/(姓名|电话|微信|地址|身份证|邮箱)/.test(r))
 const entries=[],risks=[],groups=[['项目或经历',/项目|实习|平台|助手|系统|工具|应用/],['职责与行动',/负责|访谈|设计|分析|主导|参与|开发|实现|搭建|验证/],['成果与数据',/提升|上线|通过|降低|增加|减少|完成|改进|\d+\s*[%％]/],['技能线索',/熟悉|掌握|擅长|精通|SQL|Python|Figma|Java/i]]
 for(const [title,reg] of groups)entries.push({title,lines:rows.filter(s=>reg.test(s)).slice(0,4)})
 for(const [i,[reg,tag,query,hint]] of signals.entries()){
   const quote=rows.find(s=>reg.test(s))
   if(!quote)continue
   const hit=quote.search(reg),start=Math.max(0,hit-32)
   const excerpt=(start?'…':'')+clip(quote.slice(start),76)
   risks.push({key:'risk'+i,tag,quote:excerpt,hint,text:'简历里写到“'+excerpt+'”。'+query,mode:1})
 }
 const reversed=rows.find(line=>{
   const m=line.match(/(20\d\d)[./年-](\d{1,2})月?\s*[-~—–至]\s*(20\d\d)[./年-](\d{1,2})/)
   return m&&+m[2]<=12&&+m[4]<=12&&(+m[1]*12+Number(m[2])>+m[3]*12+Number(m[4]))
 })
 if(reversed){
   const quote=clip(reversed,90)
   risks.unshift({key:'timeline',tag:'日期顺序',quote,hint:'请核对开始与结束日期，可能填反了。',text:'关于“'+quote+'”，能按实际时间还原你的参与阶段吗？',mode:1})
 }
 return {entries,risks}
}

export function conflict(turns){
 const byMetric=new Map()
 for(const {a} of turns){
   for(const [,metric,value] of a.matchAll(/(通过率|完成率|准确率|留存率|转化率|召回率|满意度|成功率)(?:是|为|达到|约|有|大约|最终为|最终是|：|\s)*(\d+(?:\.\d+)?)\s*[%％]/g)){
     if(byMetric.has(metric)&&byMetric.get(metric)!==Number(value))
       return {key:'clarify',tag:'口径澄清',text:'此前你提到'+metric+'为 '+byMetric.get(metric)+'%，这次提到 '+value+'%。它们对应的阶段或样本有什么不同？',hint:'可能是不同批次或前后对照，请交代时间、样本与分母。',fixed:true}
     byMetric.set(metric,Number(value))
   }
 }
 return null
}

const chain=[
 ['方案取舍','在这个决定中，哪种备选方案最有竞争力？你为什么没有选它？','给出一个当时有可能被采用的替代方案。'],
 ['方法验证','用一条原始记录还原你验证这个判断的过程，可以吗？','重现输入、预期和实际结果。'],
 ['结果归因','如果没有你刚才说的做法，结果还会发生吗？如何判断？','考虑干扰因素，选一个合理的对照。'],
 ['边界反思','你见过的最棘手的反例是什么？它推翻了哪条假设？','说清原假设、反例和变化。'],
 ['迁移能力','同样的方法用到另一类用户身上，要先改变什么？','解释人群差异及验证成本。'],
 ['复盘计划','如果下周重做，你会优先验证哪一件事？','说出样本、行动、成功信号和停止条件。']
]
export function choose(cfg,turns){
 const n=turns.length,last=turns.at(-1),used=turns.map(t=>t.q.key)
 const fallback=()=>nextQuestion(cfg,turns)
 if(!n){
   if(cfg.seed)return cfg.seed
   if(!cfg.mode&&cfg.persona===1)return bank[7]
   if(!cfg.mode&&cfg.persona===2&&!cfg.resume)return bank[9]
   return fallback()
 }
 if(!last.a)return fallback()
 const clarify=conflict(turns)
 if(clarify&&!used.includes('clarify'))return clarify
 const context='你提到“'+clip(scrub(last.a),24)+'”。'
 const themed=(vec,key)=>({tag:vec[0],text:context+vec[1],hint:vec[2],key})
 if(n===1&&cfg.persona>0)return themed(priorities[cfg.persona],'role'+cfg.persona)
 if(n===1)return probeFor(last.a,used)
 if(cfg.level===2&&n===2)return themed(['挑战追问','如果这个结论不成立，最可能被哪条证据推翻？','指出假设及可证伪的条件。'],'challenge')
 if(cfg.mode===1||cfg.seed?.mode===1){
   if(n===2&&/误判|假阴性|规则|回退/.test(last.a))
     return themed(['评测可信度','评测规则变动后，怎样区分规则纠错和模型能力提升？','保留原始输出，用新旧规则交叉复判。'],'audit')
   return themed(chain[n-2],'chain'+n)
 }
 if(n===3&&!used.includes('role'+cfg.persona))return themed(priorities[cfg.persona||0],'role'+(cfg.persona||0))
 return fallback()
}

export function notes(answer){
 return sentences(answer).map(line=>{
  const cues=criteria.filter(c=>c[2].test(line)).map(c=>c[0])
  const suggestion=/我们|大家|团队/.test(line)&&!/(我负责|我个人|我独立)/.test(line)?'把团队动作和你个人的贡献分开。':
   /\d+\s*(?:%|％|\/|倍)/.test(line)&&!/样本|基线|分母|对照|口径/.test(line)?'补充样本来源、分母或统计周期。':
   /很多|较好|不错|显著|大幅|挺好|比较好/.test(line)?'用一次观察或可核查的变化替代笼统描述。':
   cues.length?'已提到'+cues.join('、')+'。':'这句话与问题的关系还可以说得更明确。'
  return {line,cues,suggestion}
 })
}
export const dimensions=[
 ['产品判断',/需求|决策|优先|取舍|方案|目标|产品/,[/因为|原因|依据|观察|发现/,/放弃|取舍|优先|备选|对比|选择/],'补充决策依据和放弃的选项。'],
 ['用户洞察',/用户|访谈|痛点|需求|调研/,[/访谈|观察|反馈|调研|问卷/,/发现|痛点|原话|反例|困难|抱怨/],'引用一次具体观察，说明哪条判断因此改变。'],
 ['AI 理解',/模型|Agent|AI|评测|RAG/i,[/模型|提示词|检索|规则|推理/,/评测|样本|失败|误判|回退|幻觉|兜底/],'用一条失败样本说明模型边界和兜底。'],
 ['数据分析',/指标|数据|样本|统计|增长|%|％|口径|分母|提升/,[/\d+|统计|比例/,/基线|口径|对照|样本|分母|相比|条件/],'说清计算方法，以及前后对照是否可比。'],
 ['项目证据',/项目|经历|贡献|团队|负责|交付/,[/我(负责|做|独立|主导|个人|提出|整理|设计|分析|用|选择|验证)/,/文档|原型|记录|报告|数据|验证|测试|例子|样本|反馈|代码/],'把个人动作和可复查的交付物对应起来。'],
 ['逻辑表达',/./,[/当时|为了|因为|先|目标|问题|背景|项目/,/结果|因此|所以|后来|最终|发现|但是|最后/],'用前因和结果串起动作。']
]
export function evidence(turns){
 return dimensions.map(([name,re,terms,tip])=>{
   const relevant=turns.filter(({q,a})=>a&&re.test(q.tag+q.text+a))
   const quotes=terms.map(t=>relevant.flatMap(v=>sentences(v.a)).find(l=>t.test(l))).filter(Boolean)
   return {name,quotes:[...new Set(quotes)],value:relevant.length?quotes.length:null,tip}
 })
}
export function delta(a,b){
 const before=assess(a).hits,after=assess(b).hits
 const added=criteria.filter((_,i)=>!before[i]&&after[i]).map(x=>x[0])
 const lost=criteria.filter((_,i)=>before[i]&&!after[i]).map(x=>x[0])
 return {added,lost,improved:!!a.trim()&&added.length>lost.length}
}
export const coverage=report=>{
 const a=report.turns.filter(t=>t.a)
 return a.length?Math.round(100*a.reduce((s,t)=>s+assess(t.revision||t.a).hits.filter(Boolean).length,0)/(4*a.length)):null
}
export const extractWeak=reports=>reports.flatMap(r=>r.turns.filter(t=>t.weak).map(t=>({...t,role:r.role,reportId:r.id})))
export function stats(reports,now=Date.now()){
 const turns=reports.flatMap(r=>r.turns)
 const answered=turns.filter(t=>t.a)
 const revisions=answered.filter(t=>t.revision)
 const improved=revisions.filter(t=>delta(t.a,t.revision).improved)
 const weak=criteria.map(([title,tip],i)=>({title,tip,n:answered.filter(t=>!assess(t.revision||t.a).hits[i]).length})).sort((a,b)=>b.n-a.n)
 return {saved:reports.length,answered:answered.length,revised:revisions.length,better:improved.length,
   recent:improved.filter(t=>t.changed>=now-7*86400000&&t.changed<=now).length,weak,
   minutes:Math.round(reports.reduce((s,r)=>s+r.seconds,0)/60)}
}
export function speechInfo(text,seconds,pauses){
 return {seconds,pauses,rate:seconds>0?Math.round(text.replace(/[\s，。！？,.!?]/g,'').length*60/seconds):0,
 fillers:(text.match(/然后|就是|那个|嗯|呃/g)||[]).length}
}
export async function infer(task,cfg,q,answer,focus,signal,details={}){
 const request=await fetch('/api/coach',{method:'POST',signal:signal||AbortSignal.timeout(50000),headers:{'X-OfferPilot':'local','Content-Type':'application/json'},
 body:JSON.stringify({task,role:scrub(cfg.role),question:scrub(q.text),style:interviewers[cfg.persona||0]+' · '+difficulty[cfg.level??1],answer:scrub(answer).slice(0,520),focus,...details})})
 if(!request.ok)throw Object.assign(Error('本机模型忙碌或未生成合适内容'),{status:request.status})
 const result=await request.json()
 if(task==='route'?!result.action:!result.text)throw Error('无回答')
 return result
}
