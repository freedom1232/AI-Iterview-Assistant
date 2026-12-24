// Original study notes. The URLs are references, never fetched during practice.
const items=[
 ['retrieval','AI 应用','RAG 与事实核对','RAG 检索 召回 切片 幻觉 引用 知识库 向量 检索增强',
 '检索先为回答提供材料，生成模型仍可能曲解原文。核对正确资料是否被召回，再检查回答里的每个事实是否有引用支持。找不到有效资料时应说明缺口。',
 '知识库里有答案，助手却回答错了。怎样区分检索问题和生成问题？',
 'Lewis 等，Retrieval-Augmented Generation','https://arxiv.org/abs/2005.11401'],
 ['ranking','AI 应用','召回与重排序','召回率 向量 排序 重排 排名 recall top-k 文档检索',
 '召回率衡量相关材料被找回的比例，精确率衡量返回结果中相关材料的比例。把候选数固定后，比较相关材料出现在前几名的频率与延迟。',
 '检索返回的材料变多了，最终答案却更差，你会检查哪些环节？',
 'Stanford，Evaluation of retrieval sets','https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-unranked-retrieval-sets-1.html'],
 ['agent','AI 应用','Agent 和固定工作流','agent 工作流 智能体 规划 工具调用 路由 调用失败',
 '固定工作流预先规定执行顺序。智能体可以依据中间结果决定下一步。先验证是否需要动态规划，再定义允许调用的工具、退出条件和失败回退。',
 '哪一步需要模型自己选择工具？如果工具连续失败，你会在什么条件下停止？',
 'Anthropic，Building effective agents','https://www.anthropic.com/engineering/building-effective-agents'],
 ['evaluation','AI 应用','评测口径和误判','评测 通过率 黄金任务 样本 回归 判定 误判 模型能力 假阴性 回退 评估',
 '固定输入、模型版本和原始输出，分别用新旧规则复判。规则纠错能改变通过数，不能单独证明模型变好。模型失败后的规则结果应独立统计。',
 '同一批样本在规则修订后从 7/8 变成 8/8，如何确认变化的原因？',
 'OpenAI，Evaluation best practices','https://platform.openai.com/docs/guides/evaluation-best-practices'],
 ['context','AI 应用','上下文与成本','token 令牌 上下文 时延 延迟 成本 推理 速度 模型选型',
 '输入和输出都占用上下文。固定同一批任务，分别记录首字延迟、全程延迟、有效输出率和资源开销。缩短提示后要检查早期事实是否遗漏。',
 '连续对话越来越慢，如何缩减历史而不损失关键约束？',
 'OpenAI，Latency optimization','https://platform.openai.com/docs/guides/latency-optimization'],
 ['interview','用户研究','用过去的行为核实需求','访谈 调研 问卷 需求痛点 需求分析 样本偏差 用户反馈 观察 痛点',
 '询问最近一次具体经历，包括触发场景、替代办法和付出的代价。记录实际行为和受访者观点的区别，并主动寻找不符合判断的样本。',
 '如果同学都说喜欢你的原型，怎样确认他们会真的使用？',
 'GOV.UK，Using in-depth interviews','https://www.gov.uk/service-manual/user-research/using-in-depth-interviews'],
 ['usability','用户研究','可用性测试','原型设计 易用性 可用性 交互 任务完成 产品设计 用户体验 测试任务',
 '先说明目标而不提示按钮位置，观察受试者能否独立完成。记录错误、求助和完成时间。将参与者需要帮助的任务与独立完成分开统计。',
 '怎样设计一个不诱导用户的测试任务，判断新交互是否好用？',
 'GOV.UK，Using moderated usability testing','https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing'],
 ['metric','数据分析','比率的分母与基线','留存率 完成率 活跃 转化率 指标 口径 分母 数据来源 数据分析 基线 增长',
 '先定义观察对象、去重方式、起止时间和分母。比较两个比率时检查样本来源，区分百分点和相对变化。短期相关不能直接推出因果关系。',
 '完成率提升了，参与用户却减少了。你需要核对哪些数据？',
 'Google Analytics，Cohort exploration','https://support.google.com/analytics/answer/9670133'],
 ['experiment','数据分析','实验与因果判断','A/B 实验 随机 对照 因果 归因 置信区间 干扰因素',
 '提前确定主要指标、分组单位和停止条件。比较前先检查分配比例、样本污染和同期活动。差异很小也要解释不确定性和业务意义。',
 '改版与促销同一天上线，怎样判断转化变化是由什么引起的？',
 'Microsoft Research，Experimentation Platform','https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/'],
 ['query','数据分析','SQL 聚合与去重','SQL 数据库 分组 去重 连接 查询 重复 统计用户',
 '先确认每张表一行代表什么。多对多连接可能放大事件数，预先聚合后再连接。分别核对记录数与不同用户数，明确空值的处理方式。',
 '连接两张明细表后订单量翻倍，怎样找到误差来源？',
 'PostgreSQL，Table Expressions','https://www.postgresql.org/docs/current/queries-table-expressions.html'],
 ['speed','工程实践','页面性能与体验','缓存 性能优化 首屏 单页 前端 加载 性能 体验指标',
 '选择能代表用户实际体验的指标。将实验室测量与真实访问数据分开，比较相同设备、网络和页面类型，关注慢用户而不只看平均值。',
 '你说首屏变快了，如何验证低端设备上的体验也得到改善？',
 'web.dev，Web Vitals','https://web.dev/articles/vitals'],
 ['delivery','工程实践','接口失败和重复提交','HTTP 后端 接口 API 重试 幂等 订单 重复提交',
 '超时不代表服务器没有处理操作。区分只读和会改变状态的请求，确认重试是否安全，并为重复提交提供清晰的结果查询与恢复方式。',
 '用户重复点击提交，怎样避免产生两条业务记录？',
 'MDN，Idempotent','https://developer.mozilla.org/en-US/docs/Glossary/Idempotent'],
 ['scope','产品决策','MVP 与优先级','MVP 优先级 放弃 取舍 核心价值 产品判断 产品经理 资源 方案选择',
 '明确最需要验证的假设，再决定最少做什么。用同一套标准比较用户价值、证据强弱、成本和风险。说明哪些结果会让团队调整或停止投入。',
 '如果只能保留一项功能，你会留下什么，如何验证这个选择？',
 'GOV.UK，How the alpha phase works','https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works'],
 ['pricing','产品决策','从支付意愿到商业验证','付费 订阅 商业化 定价 价格 成本 收入 盈亏平衡',
 '意愿问卷只记录态度。验证定价时区分表达兴趣、实际试用和付费行为。估算单次贡献时，扣除推理、服务及其他随使用增长的成本。',
 '很多人说愿意付费，你还需要哪种证据来决定是否推出订阅？',
 '美国小企业管理局，Break-even point','https://www.sba.gov/breakevenpointcalculator'],
 ['limits','AI 应用','敏感信息与人工审核','隐私 权限 安全 敏感 个人信息 人工确认 人工审核',
 '在输入端减少不必要的个人信息。限制工具能执行的动作，高影响操作先展示具体变更并请求确认。评测要覆盖拒绝、失败和人工接管路径。',
 '如果用户上传的材料里含个人信息，哪些步骤必须在本地完成？',
 'NIST，AI Risk Management Framework','https://www.nist.gov/itl/ai-risk-management-framework']
]
export const library=items.map(([id,area,title,keys,note,question,source,url])=>({
 id,area,title,keys:keys.toLowerCase().split(' '),note,question,source,url
}))
export function retrieve(query,limit=2){
 const text=query.toLowerCase()
 return library.map(doc=>({doc,score:doc.keys.reduce((sum,term)=>sum+(text.includes(term)?Math.min(term.length,5):0),0)}))
   .filter(v=>v.score>0).sort((a,b)=>b.score-a.score).slice(0,limit).map(v=>v.doc)
}
export const questionFor=doc=>({key:'read:'+doc.id,mode:1,tag:doc.title,text:doc.question,hint:doc.note,sourceId:doc.id})
export function relevant(q,answer){
 const fixed=library.find(d=>d.id===q.sourceId)
 const docs=retrieve(answer+' '+q.tag+' '+q.text,2)
 return fixed?[fixed,...docs.filter(d=>d!==fixed)].slice(0,2):docs
}
