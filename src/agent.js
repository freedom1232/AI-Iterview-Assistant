import {assess, bank, clip, criteria, match, probeFor} from './coach.js'
import {questionFor, retrieve} from './knowledge.js'
import {choose, conflict, infer, scrub} from './practice.js'

const memoryQuestions = [
  '请选一段与岗位相关的经历，当时谁遇到了什么困难？有哪些限制？',
  '请选一段与岗位相关的经历，当时你要达成什么目标，承担了什么责任？',
  '请选一段与岗位相关的经历，具体说说你亲自做的一件事和它的交付物。',
  '请选一段与岗位相关的经历。你怎样核实结果，哪些结论还有待验证？',
]

function previousFocus(role, reports) {
  const answers = reports.filter(report => report.role === role).slice(0, 5)
    .flatMap(report => report.turns.filter(turn => turn.a?.trim()))
  if (!answers.length) return null
  const counts = Array(criteria.length).fill(0)
  for (const {a, q, revision} of answers) {
    assess(revision || a, q).hits.forEach((hit, index) => {
      if (!hit) counts[index]++
    })
  }
  const missing = Math.max(...counts)
  if (!missing) return null
  const index = counts.indexOf(missing)
  return {index, label: criteria[index][0], missing, answered: answers.length}
}

export function planInterview(cfg, reports = []) {
  const {missing, found, source} = match(cfg)
  const focus = previousFocus(cfg.role, reports)
  const skills = [...missing, ...found].slice(0, 3)
  const topics = []
  if (focus) {
    topics.push({
      key: 'agent-memory-' + focus.index,
      tag: '补练' + focus.label,
      text: memoryQuestions[focus.index],
      hint: criteria[focus.index][1],
      reason: `同岗位近期已保存的 ${focus.answered} 条回答中，有 ${focus.missing} 条未识别到「${focus.label}」线索。`,
    })
  }
  if (cfg.mode !== 2 && !cfg.seed) {
    for (const skill of skills) {
      topics.push({
        key: 'agent-skill-' + skill,
        tag: skill,
        text: `针对「${skill}」，你能举一个亲手做过的例子吗？如果还没实践，你会如何验证第一步？`,
        hint: '说明当时的任务、个人动作以及可以检查的产出。',
        reason: missing.includes(skill)
          ? `「${skill}」出现在${source}中，简历里没有识别到对应线索。`
          : `简历提到了「${skill}」，可以用具体经历核实。`,
      })
    }
  }
  const opening = choose(cfg, [])
  return {focus, topics, opening, total: cfg.total, source}
}

function decision(action, question, reason, tools) {
  return {action, question, reason, tools}
}

export function openInterview(plan) {
  const reason = plan.opening.text.startsWith('简历里写到')
    ? '从简历中找到的一段经历开始，再根据回答调整。'
    : '从所选面试类型的开场题开始，再根据回答调整。'
  return withTrace(decision('open', plan.opening, reason, ['岗位与简历对照', '同岗位练习记录汇总']), 'plan')
}

const actionNames = {
  open: '制定计划', probe: '追问回答', knowledge: '查本地知识库',
  switch: '切换话题', clarify: '核对数据口径', challenge: '检查反例',
}

function withTrace(candidate, route, extra = {}) {
  return {
    ...candidate.question,
    agent: {
      action: candidate.action, label: actionNames[candidate.action],
      reason: candidate.reason, tools: candidate.tools, route, ...extra,
    },
  }
}

function sameQuestion(a, b) {
  const normalize = value => value.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
  return normalize(a) === normalize(b)
}

// Expose only candidates the application can execute in this round.
export function availableDecisions(cfg, plan, turns) {
  const last = turns.at(-1)
  const unused = q => turns.every(turn => turn.q.key !== q.key && !sameQuestion(turn.q.text, q.text))
  const planned = plan.topics.find(unused)
  const bankTopic = bank.find(q => q.mode === cfg.mode && unused(q)) || bank.find(unused)
  const nextTopic = planned || bankTopic
  // A session supports up to eight questions and the bank contains twelve.
  const change = decision('switch', nextTopic, planned?.reason || '安排一道尚未练习的题，扩大面试覆盖。', ['面试计划与题库'])
  if (!last.a) return [{...change, reason: '上一题已跳过，继续尚未覆盖的话题。'}]

  const mismatch = conflict(turns)
  if (mismatch && unused(mismatch)) {
    return [decision('clarify', mismatch, '同名指标出现了两个数值，需要确认是否来自不同阶段或样本。', ['跨轮指标对照'])]
  }
  if (cfg.level === 2 && turns.length === 2) {
    const challenge = choose(cfg, turns)
    if (challenge.key === 'challenge' && unused(challenge)) {
      return [decision('challenge', challenge, '挑战模式要求检验一条结论的反例。', ['反例题库'])]
    }
  }

  // Reserve the next round for coverage after a drill.
  if (['probe', 'knowledge', 'clarify', 'challenge'].includes(last.q.agent?.action)) return [change]
  const {hits} = assess(last.a, last.q)
  const absent = criteria.filter((_, index) => !hits[index]).map(([name]) => name)
  const probe = turns.length === 1 && cfg.persona > 0
    ? choose(cfg, turns)
    : probeFor(last.a, turns.map(turn => turn.q.key))
  const probeCandidate = decision('probe', probe, absent.length
    ? `上一答缺少可识别的${absent.join('、')}线索，先追问「${probe.tag}」。`
    : `上一答提供了具体线索，继续核实「${probe.tag}」。`, ['回答线索分析', '规则追问'])
  const doc = retrieve(scrub(last.a), Infinity).find(item => unused(questionFor(item)))
  const knowledge = doc && decision('knowledge', questionFor(doc), `上一答匹配本地条目「${doc.title}」，用一道情景题检验理解。`, ['本地知识库检索'])
  if (absent.length >= 3 && !knowledge && unused(probe)) return [probeCandidate]
  const candidates = absent.length >= 2
    ? [probeCandidate, knowledge, change]
    : [knowledge, absent.length ? probeCandidate : null, change]
  return candidates.filter(candidate => candidate && unused(candidate.question))
}

function failure(error, signal) {
  if (signal?.aborted) return '已切换为规则'
  if (error?.name === 'TimeoutError' || error?.status === 504) return '本机模型超时'
  if (error?.status === 422) return '模型结果未通过检查'
  return '本机模型不可用或结果无效'
}

function routeContext(turns) {
  return turns.slice(-4).map(({q, a}) => {
    const cues = criteria.filter((_, i) => assess(a, q).hits[i]).map(([label]) => label)
    return clip(scrub(q.tag), 32) + '：' + (a ? cues.join('、') || '无表达线索' : '已跳过')
  }).join('；')
}

export async function advanceInterview(cfg, plan, turns, signal, ask = infer) {
  const candidates = availableDecisions(cfg, plan, turns)
  let selected = candidates[0]
  let route = 'rules'
  const engine = {used: 0, failed: 0, tokens: 0}
  const trace = {}
  const last = turns.at(-1)
  const context = {history: routeContext(turns)}
  if (cfg.ai && candidates.length > 1) {
    try {
      const result = await ask('route', cfg, last.q, last.a, '', signal, {
        ...context,
        actions: candidates.map(({action, question, reason}) => ({
          action, detail: scrub(`${question.tag}。${reason}`),
        })),
      })
      const candidate = candidates.find(item => item.action === result.action)
      if (!candidate || signal?.aborted) throw Error('route')
      selected = candidate
      route = 'model'
      engine.used++
      engine.tokens += result.tokens || 0
    } catch (error) {
      trace.routeFallback = failure(error, signal)
      engine.failed++
    }
  }
  let question = withTrace(selected, route, trace)
  if (trace.routeFallback) question.origin = '决策回退 · 本机规则'
  if (cfg.ai && route === 'model' && selected.action === 'probe') {
    try {
      const result = await ask('question', cfg, last.q, last.a, selected.question.tag, signal, {
        ...context,
        direction: selected.question.hint,
      })
      if (signal?.aborted || typeof result.text !== 'string' ||
          !/^[^？?\n]+？$/.test(result.text) || result.text.length > 55 ||
          turns.some(({q}) => sameQuestion(q.text, result.text))) throw Error('question')
      question = {
        ...question, text: result.text,
        origin: '本机 Qwen 追问',
        agent: {...question.agent, generated: true, tools: [...question.agent.tools.slice(0, -1), '本机 Qwen 追问校验']},
      }
      engine.used++
      engine.tokens += result.tokens || 0
    } catch (error) {
      question.agent.questionFallback = failure(error, signal)
      question.origin = '追问回退 · 本机规则'
      engine.failed++
    }
  }
  return {question, engine}
}
