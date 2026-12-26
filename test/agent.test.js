import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/coach.js'
import {advanceInterview, availableDecisions, openInterview, planInterview} from '../src/agent.js'

const cfg = {...sample, mode: 0, level: 1, persona: 0, total: 5, ai: false}
const plan = planInterview(cfg)
const opening = openInterview(plan)
const unable = async () => { throw Object.assign(Error('offline'), {status: 503}) }
const answer = a => [{q: opening, a}]

test('the plan opens on a resume excerpt and prioritizes unmet role requirements', () => {
  assert.equal(opening.agent.action, 'open')
  assert.match(opening.text, /简历里写到/)
  assert.equal(plan.topics[0].tag, '数据分析')
  assert.match(plan.topics[0].reason, /职位描述/)
})

test('memory uses revised answers from the same role and stores only a summary', () => {
  const reports = [
    {role: cfg.role, turns: [{q: opening, a: '省略过程', revision: '在课程项目里，我负责整理资料，最终完成了文档。'}]},
    {role: cfg.role, turns: [{q: opening, a: '在课程项目里，我负责整理资料。'}, {q: opening, a: ''}]},
    {role: '其他岗位', turns: [{q: opening, a: '另一个岗位的材料'}]},
  ]
  const learned = planInterview(cfg, reports)
  assert.deepEqual(learned.focus, {index: 3, label: '结果', missing: 1, answered: 2})
  assert.equal(learned.topics[0].tag, '补练结果')
  assert.doesNotMatch(JSON.stringify(learned), /省略过程|完成了文档|另一个岗位的材料/)
  const [next] = availableDecisions(cfg, learned, answer(''))
  assert.equal(next.question.tag, '补练结果')
})

test('a vague answer receives a probe and the next round returns to plan coverage', async () => {
  const turns = answer('我参加了。')
  const {question, engine} = await advanceInterview({...cfg, ai: true}, plan, turns, undefined, unable)
  assert.equal(question.agent.action, 'probe')
  assert.equal(question.agent.route, 'rules')
  assert.deepEqual(engine, {used: 0, failed: 0, tokens: 0})
  const next = await advanceInterview(cfg, plan, [...turns, {q: question, a: '还是有很多。'}])
  assert.equal(next.question.agent.action, 'switch')
  assert.equal(next.question.tag, '数据分析')
})

test('a concrete technical answer can trigger a cited knowledge question', async () => {
  const {question} = await advanceInterview(cfg, plan, answer('在问答项目里，我负责设计 RAG 检索并核对引用，结果发现切片错误。'))
  assert.equal(question.agent.action, 'knowledge')
  assert.equal(question.sourceId, 'retrieval')
})

test('cross-turn metric clarification bypasses the model', async () => {
  const turns = [...answer('通过率为 60%。'), {q: plan.topics[0], a: '通过率为 80%。'}]
  const {question, engine} = await advanceInterview({...cfg, ai: true}, plan, turns, undefined, async () => {
    assert.fail('the metric guard should bypass the model')
  })
  assert.equal(question.agent.action, 'clarify')
  assert.match(question.text, /60%.*80%/)
  assert.equal(engine.failed, 0)
})

test('a model can select a different valid tool and receives only bounded context', async () => {
  const {question, engine} = await advanceInterview({...cfg, ai: true}, plan, answer('我负责 RAG。'), undefined, async (task, _, q, a, focus, signal, details) => {
    assert.equal(task, 'route')
    assert.ok(details.actions.some(item => item.action === 'knowledge'))
    assert.doesNotMatch(details.history, /我负责 RAG/)
    return {action: 'switch', tokens: 12}
  })
  assert.equal(question.agent.action, 'switch')
  assert.equal(question.agent.route, 'model')
  assert.deepEqual(engine, {used: 1, failed: 0, tokens: 12})
})

test('unsupported, unavailable, and cancelled model decisions all keep a rule question', async () => {
  const turns = answer('在课程项目中，我负责材料。')
  const controller = new AbortController()
  controller.abort()
  const runs = [
    [undefined, async () => ({action: 'delete'}), /无效/],
    [undefined, unable, /不可用/],
    [controller.signal, async () => ({action: 'switch'}), /切换/],
  ]
  for (const [signal, ask, reason] of runs) {
    const {question, engine} = await advanceInterview({...cfg, ai: true}, plan, turns, signal, ask)
    assert.equal(question.agent.action, 'probe')
    assert.match(question.agent.routeFallback, reason)
    assert.equal(engine.failed, 1)
  }
})

test('generated follow-ups that repeat a question are replaced with the chosen rule probe', async () => {
  const turns = [{q: {...opening, text: '你整理了什么资料？'}, a: '在课程项目里，我负责整理资料。'}]
  const {question, engine} = await advanceInterview({...cfg, ai: true}, plan, turns, undefined, async task =>
    task === 'route' ? {action: 'probe'} : {text: '你整理了什么资料？'})
  assert.equal(question.agent.route, 'model')
  assert.equal(question.agent.action, 'probe')
  assert.ok(question.agent.questionFallback)
  assert.notEqual(question.text, turns[0].q.text)
  assert.deepEqual(engine, {used: 1, failed: 1, tokens: 0})
})

test('a valid generated follow-up records the model calls and uses the generated question', async () => {
  const {question, engine} = await advanceInterview({...cfg, ai: true}, plan, answer('在课程项目里，我负责整理资料。'), undefined, async task =>
    task === 'route' ? {action: 'probe', tokens: 10} : {text: '你怎样核对这些资料？', tokens: 18})
  assert.equal(question.text, '你怎样核对这些资料？')
  assert.equal(question.agent.generated, true)
  assert.deepEqual(engine, {used: 2, failed: 0, tokens: 28})
})

test('three interview modes respect an eight-question budget without repeating questions', async () => {
  for (const mode of [0, 1, 2]) {
    const full = {...cfg, mode, total: 8, level: 2}
    const longPlan = planInterview(full)
    let q = openInterview(longPlan)
    const turns = []
    for (let index = 0; index < full.total; index++) {
      turns.push({q, a: index % 2 ? '项目里我负责设计助教工具，结果发现 RAG 存在漏检。' : ''})
      if (index < full.total - 1) ({question: q} = await advanceInterview(full, longPlan, turns))
    }
    assert.equal(new Set(turns.map(turn => turn.q.key)).size, 8)
    assert.equal(new Set(turns.map(turn => turn.q.text)).size, 8)
    assert.equal(turns[2].q.agent.action, 'challenge')
  }
})
