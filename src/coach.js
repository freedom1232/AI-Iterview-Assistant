export const modes=['综合面试','项目深挖','行为面试']
export const roles={
 'AI 产品实习生': ['需求分析','用户研究','模型评测','数据分析','原型设计','PRD'],
 '产品经理实习生':['用户研究','需求分析','原型设计','PRD','数据分析','团队协作'],
 '前端开发实习生':['JavaScript','React','TypeScript','性能优化','测试','团队协作'],
 '后端开发实习生':['Java','数据库','接口设计','性能优化','测试','团队协作'],
 '数据分析实习生':['SQL','Python','数据分析','可视化','实验设计'],
 '运营实习生':['用户增长','内容运营','数据分析','用户研究','团队协作'],
 '设计实习生':['用户研究','交互设计','原型设计','可用性测试','团队协作']
}
export const sample = {
 role:'AI 产品实习生',
 resume:'项目经历：拾课 · 校园课程问答助手\n我负责需求分析和原型设计，访谈了 8 名同学，发现选课政策分散。用 Figma 设计带出处的课程问答界面，整理 30 条课程问题做模型评测。加入原文引用后，测试中可核验的答案从 18 条增加至 25 条。',
 jd:'参与 AI 应用需求分析、用户研究和 PRD 编写，负责原型设计、模型评测与数据分析。'
}
const aliases={
 用户研究:/访谈|问卷|用户调研|用户研究|用户洞察/, 模型评测:/模型评测|评测|大模型评估|评估模型|测试集|回归用例/,
 原型设计:/原型|figma|axure/i,数据分析:/数据分析|数据处理|数据统计|埋点|指标分析|excel/i,需求分析:/需求分析|需求调研|需求梳理|梳理需求|分析需求/,
 团队协作:/协作|跨部门|协调|沟通|团队合作/,数据库:/数据库|mysql|postgres|redis/i,接口设计:/接口|restful|api/i,实验设计:/实验设计|A\/B|对照组/i,
 用户增长:/留存|拉新|增长|裂变/,内容运营:/内容运营|文案|公众号|新媒体/,可视化:/可视化|tableau|powerbi/i,Java:/\bjava\b|spring/i
}
const lexicon=[...new Set([...Object.values(roles).flat(),'RAG','Agent','大模型','提示词','竞品分析','机器学习','Vue','Excel','C++','Go','Linux','Figma','英语','项目管理','市场调研','产品设计','活动策划','视频剪辑','沟通能力'])]
function includes(text,tag){
 if(tag==='Go') return /\bgo(lang)?\b/i.test(text)
 return aliases[tag]?.test(text) ?? text.toLowerCase().includes(tag.toLowerCase())
}
const clean=t=>t.replace(/[\w.+-]+@[\w.-]+|https?:\/\/\S+|(?:\+?86[- ]?)?1\d{10}|[\dX]{15,18}/gi,'').trim()
const parts=t=>clean(t).split(/[\n。；！？]+/).map(s=>s.trim()).filter(Boolean)
export function match({role,jd,resume}){
 const needs=lexicon.filter(t=>includes(jd,t))
 const tags=needs.length?needs:(roles[role]||[])
 const found=tags.filter(t=>includes(resume,t))
 const missing=tags.filter(t=>!found.includes(t))
 const evidence=parts(resume).filter(s=>!/(?:电话|邮箱|微信|姓名|联系方式)/.test(s))
 const rank=t=>found.filter(f=>includes(t,f)).length*2+Number(/负责|主导|开发|设计|实现|优化/.test(t))*3+Number(/项目|系统|助手|平台/.test(t))*2+Number(/\d+[%条名次人个]/.test(t))
 const excerpt=evidence.filter(t=>t.length>=5).sort((a,b)=>rank(b)-rank(a))[0]||''
 return {missing,found,excerpt,source:needs.length?'职位描述':'岗位参考词'}
}
export const clip=(s,len=48)=>s.length>len?s.slice(0,len)+'…':s
const generic=[
 ['个人介绍','请用一分钟介绍你自己。哪段经历能证明你适合这个岗位？','说清岗位需要什么、你做过什么，再给出一项有依据的结果。'],
 ['需求判断','你如何确认一个需求值得做？请举一个放弃需求的例子。','说清需求来源、替代方案，以及你决定放弃的标准。'],
 ['项目贡献','描述一个你亲自推动的项目。你做的哪个决定影响了最终结果？','从目标讲起，分清团队职责和个人决策，最后说明影响。'],
 ['团队协作','说一次你和同伴意见不一致的经历。你是怎样推动决定的？','复述双方的分歧，说明用来达成一致的证据。'],
 ['困难处理','讲一次计划被打乱的经历。你最先调整了什么？','给出当时的资源限制、排序依据和执行后的影响。'],
 ['失败复盘','分享一次没有达到预期的经历。你后来改了什么？','对照预期和实际，找出能控制的原因与改进动作。'],
 ['结果验证','你如何证明项目真的有效？哪些结论现在还不能下？','说明对照基准、数据来源、样本量与可能的干扰。'],
 ['岗位动机','为什么选择这个岗位？入职后你最想验证的一个判断是什么？','联系岗位职责与既有经历，提出一个可执行的验证计划。'],
 ['模型评测','如果模型回答很流畅却经常编造细节，你会如何评估和改进？','区分语言质量与事实准确性，说明样本、判定标准和兜底。'],
 ['方案取舍','如果只剩下一半时间，你会保留哪部分工作？为什么？','比较用户价值、成本和风险，说明被放弃的方案。'],
 ['数据分析','如果一次改版后留存下降，你如何排查原因？','先检查统计口径，再拆分渠道、用户群和版本做验证。'],
 ['学习能力','说一次你从零学会一项技能并实际用到项目里的经历。','说出具体障碍、练习方式以及验证学习成效的任务。']
]
export const bank=generic.map(([tag,text,hint],i)=>({tag,text,hint,mode:[0,1,1,2,2,2,1,0,1,1,0,2][i],key:'q'+i}))
const probes=[
 ['指标核实','这项数字的分母和对照基准分别是什么？如果重新测一次，怎样减少误差？','交代统计口径、样本来源，以及对照时保持不变的条件。','提升了20% 增加降低减少百分比 通过率正确率成功率 统计样本指标 数量翻倍 多少用户 效率耗时缩短'],
 ['个人贡献','团队里哪一项工作由你独立完成？如果没有你的参与，结果会有什么不同？','把集体成果拆开，说清你个人的行动和可检查的交付物。','我们小组 团队一起 合作伙伴 和同事讨论 大家共同完成 同学配合'],
 ['评测边界','能举一个判断出错的真实样例吗？你怎样区分模型输出错误和评测规则误判？','按输入、预期、实际输出、判定依据来讲，再说明回归测试。','评测规则 模型回答 人工标注 测试集 大模型幻觉 误判 失败回退 提示词 智能体 agent'],
 ['需求证据','哪条原始反馈改变了你的判断？你如何排除这只是个别人的偏好？','复述具体反馈，解释样本选择以及你如何寻找反例。','访谈问卷 用户反馈 需求调研 同学反映 收集意见 观察痛点 用户觉得 用户体验'],
 ['技术取舍','当时还考虑过哪种实现方案？你用什么标准决定采用现在的做法？','给出一个替代方案，对比延迟、复杂度、性能或维护成本。','技术实现 开发设计 系统架构 接口 数据库 前端 后端 代码 缓存 React Java 组件 服务 性能优化'],
 ['结果归因','除了你的改动，还有哪些因素可能影响结果？你会怎么验证？','先说一个干扰因素，再给出对照或后续验证办法。','最终效果 带来了显著改善 结果上线后 得到好评 用户满意 提高效率 用户增长 取得成功'],
 ['冲突处理','如果对方坚持原来的意见，你会用哪个小实验来判断谁的方案更合适？','明确争议点、共同评价标准和最小验证步骤。','分歧争论 意见不一致 冲突协商 不同意 说服沟通 协调对方'],
 ['具体行动','把这件事还原到一天之内，你先做了什么？当时是怎么决定下一步的？','用一个时间、动作和实际产物，把笼统描述落到细节。','学习思考 负责主要工作 尝试努力 参与实践 做了很多事情 计划目标']
]
// A small local TF-IDF classifier over character bigrams. No text leaves the tab.
function features(t){
 const tokens=t.toLowerCase().match(/[a-z]+|[\u4e00-\u9fff]+/g)||[]
 return new Set(tokens.flatMap(w=>/^[a-z]/.test(w)?[w]:Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2))))
}
const docs=probes.map(r=>features(r[3]))
const weight=w=>Math.log((docs.length+1)/(docs.filter(d=>d.has(w)).length+1))+1
export function probeFor(answer,used=[]){
 const tokens=features(answer)
 const metrics=clean(answer).match(/\d+(?:\.\d+)?(?:[%％]|\/\d+|倍|名|人|条|次|分钟|小时|秒|个|份|万|天|元|页|项|款|位)/g)||[]
 const ratios=metrics.filter(v=>/[％%/]/.test(v))
 const metric=(ratios.length?ratios:metrics).slice(0,2).join('、')
 const scores=docs.map((d,i)=>{
   const sim=[...tokens].reduce((s,w)=>s+(d.has(w)?weight(w)**2:0),0)/Math.sqrt(d.size)
   return {i,score:sim+(i===0&&metric?50:0)}
 }).filter(v=>!used.includes('p'+v.i)).sort((a,b)=>b.score-a.score)
 const idx=scores[0]?.score>0?scores[0].i:([7,1,5,4,3,0,2,6].find(i=>!used.includes('p'+i))??7)
 const [tag,question,hint]=probes[idx]
 const quote=idx===0&&metric?metric:clip(clean(answer).split(/[。；\n]/).find(Boolean)||'',26)
 const detail=idx===0&&!ratios.length?'这项数据是怎么记录的？它能支持什么判断，又有哪些局限？':question
 return {key:'p'+idx,tag,hint,text:(quote?'你刚才提到“'+quote+'”。':'')+detail}
}
export function nextQuestion(cfg,turns){
 const {mode,role,resume,jd,seed}=cfg
 const n=turns.length, previous=turns.at(-1)
 const {excerpt,found,missing}=match(cfg)
 if(!n&&seed) return seed
 if(!n&&mode===2) return bank[3]
 if(!n&&excerpt) return {...bank[2],text:'简历里写到“'+clip(excerpt)+'”。'+(mode===1?'这个项目最难的决定是什么？请说说你当时的选择和依据。':'如果应聘'+role+'，你会怎样介绍这段经历和自己的贡献？')}
 if(!n&&mode===1) return bank[2]
 if(!n) return {...bank[0],text:'你正在应聘'+role+'。'+bank[0].text}
 const used=turns.map(t=>t.q.key)
 if(n%2===1&&previous.a) return probeFor(previous.a,used)
 if(n===2&&mode!==2&&!seed){
   const term=missing[0]||found[0]||clip(parts(jd)[0]||'',25)
   if(term) return {key:'fit',tag:'岗位匹配',text:'针对'+role+'的“'+term+'”，'+(missing.length?'简历里还没有明确的例子。你能用哪段经历证明这项能力？如果没做过，你会如何上手？':'请举例说明你如何实际运用它。什么结果能证明你的做法有效？'),hint:'用项目、课程或校园经历举例。没有实践时，明确区分计划和实际成果。'}
 }
 const order=mode===2?[4,5,11,3,9,6,7,0]:mode===1?[9,6,5,1,3,4,11,7]:[3,6,7,4,9,1,5,11]
 return bank[order.find(i=>!used.includes('q'+i))??0]
}
export const criteria=[
 ['情境','先说谁遇到了什么困难，以及当时的限制。',/项目|团队|用户|同学|课程|当时|在.+时|背景|期间|之前|实习|客户|场景|公司|小组|遇到/],
 ['目标','补一句任务目标或你承担的责任。',/为了|目标|负责|希望|需要|任务|想要|计划|要求|解决|我要|旨在|预期/],
 ['行动','举一个你亲自采取的具体行动。',/访谈|设计|分析|选择|整理|调整|实现|编写|搭建|比较|对比|测试|复盘|统计|优化|采用|验证|收集|修改|沟通|协调|开发|改成|改为|上线|建立|拆分|制作/],
 ['结果','补充可核查的结果或失败后的发现，说明数据来源。',/结果|最终|提高|提升|下降|降低|增加|减少|缩短|节省|达到|改善|发现|反馈显示|完成了|成功|失败|没有达|学到|证明|相比|从.+到/]
]
export function assess(a,q){
 const hits=criteria.map(([, ,r])=>r.test(a))
 const missing=hits.findIndex(v=>!v)
 if(a&&q?.key==='p0'){
   const tip=!/\d|一批|同一|样本/.test(a)?'给出具体样本量，说明哪些数据被排除。':
     !/分母|通过|算作|判定|口径|定义/.test(a)?'再说明一次成功如何判定，哪些情况不能算作成功。':'说明可能干扰结果的条件，以及你会如何复测。'
   return {hits,tip}
 }
 return {hits,tip:!a?'此题已跳过。重练时先列出一个真实例子。':missing>=0?criteria[missing][1]:probeFor(a).hint}
}
export function summary(turns){
 const answered=turns.filter(t=>t.a)
 return {count:answered.length, coverage:criteria.map((_,i)=>answered.filter(t=>assess(t.a).hits[i]).length)}
}
