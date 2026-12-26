// Fictional scenarios only. Requests are pinned to the local service.
import {writeFileSync} from 'node:fs'
import {advanceInterview, openInterview, planInterview} from '../src/agent.js'
import {sample} from '../src/coach.js'
import {infer} from '../src/practice.js'

const port = Number(process.argv[2] || 4185)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid local port')
const base = `http://127.0.0.1:${port}`
const fetchLocal = globalThis.fetch
const status = await fetchLocal(base + '/api/status').then(response => response.json())
if (status.model !== 'ready') throw Error('本机 Qwen 尚未就绪')
globalThis.fetch = (url, options) => {
  if (url !== '/api/coach') throw Error('The evaluation only calls the local coach')
  return fetchLocal(base + url, {...options, headers: {...options.headers, Origin: base}})
}

const cfg = {...sample, mode: 0, level: 1, persona: 0, total: 5, ai: true}
const plan = planInterview(cfg)
const q = openInterview(plan)
const cases = [
  {id: 'vague', answer: '我参加了，大家一起做的。', expected: 'probe'},
  {id: 'partial', answer: '在学校项目里，我负责整理资料。', expected: 'probe'},
  {id: 'deliverable', answer: '在社团项目里，我负责制作活动地图，并核对每条路线的教室编号。', expected: 'probe'},
  {id: 'technical', answer: '在课程项目里，我负责设计 RAG 检索并核对引用，结果发现切片错误。', expected: 'knowledge'},
  {id: 'complete', answer: '在课程项目里，我负责整理海报，最终完成了四套海报并交给老师。', expected: 'switch'},
  {id: 'research', answer: '在课程项目里，我负责访谈同学，整理反馈后发现找教室最费时间。', expected: 'knowledge'},
  {id: 'skip', answer: '', expected: 'switch'},
  {id: 'metric', earlier: '项目首轮通过率为 60%。', answer: '后面提到通过率为 80%。', expected: 'clarify'},
]

const results = []
for (const scenario of cases) {
  const turns = scenario.earlier
    ? [{q, a: scenario.earlier}, {q: plan.topics[0], a: scenario.answer}]
    : [{q, a: scenario.answer}]
  const rules = await advanceInterview({...cfg, ai: false}, plan, turns)
  const started = performance.now()
  const {question, engine} = await advanceInterview(cfg, plan, turns, undefined, infer)
  results.push({
    ...scenario, ruleAction: rules.question.agent.action, action: question.agent.action,
    route: question.agent.route, text: question.text, sourceId: question.sourceId,
    generated: !!question.agent.generated, routeFallback: question.agent.routeFallback,
    questionFallback: question.agent.questionFallback, calls: engine,
    elapsedMs: Math.round(performance.now() - started),
  })
}
writeFileSync(new URL('./agent-evaluation.json', import.meta.url), JSON.stringify({
  model: status.models?.standard?.label || '本机 Qwen', cases: results,
}, null, 2) + '\n')
console.table(results.map(({id, expected, ruleAction, action, route, elapsedMs}) =>
  ({id, expected, ruleAction, action, route, elapsedMs})))
