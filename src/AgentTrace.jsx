import React from 'react'
import {library} from './knowledge'

const routes = {plan: '本地计划', model: '本机 Qwen 选定', rules: '本机规则选定'}

export function AgentPlan({plan}) {
  if (!plan) return null
  return <details className="agentDetails">
    <summary>面试计划</summary>
    <p>开场练习「{plan.opening.tag}」，共 {plan.total} 题。后续根据回答调整。</p>
    {plan.topics.length > 0 && <p>待覆盖方向 · {plan.topics.map(topic => topic.tag).join('、')}</p>}
    {plan.focus && <p>近期同岗位已保存记录中，{plan.focus.answered} 条回答里有 {plan.focus.missing} 条缺少「{plan.focus.label}」线索。</p>}
  </details>
}

export function AgentTrace({question, open = false}) {
  const trace = question.agent
  if (!trace) return null
  const source = library.find(item => item.id === question.sourceId)
  return <details className="agentDetails" open={open || undefined}>
    <summary>Agent 决策 · {trace.label}</summary>
    <p>{trace.reason}</p>
    <small>{routes[trace.route]} · {trace.tools.join('、')}</small>
    {trace.routeFallback && <p>决策回退 · {trace.routeFallback}</p>}
    {trace.questionFallback && <p>保留规则追问 · {trace.questionFallback}</p>}
    {source && <p><a href={source.url} target="_blank" rel="noreferrer">参考来源 · {source.source}</a></p>}
  </details>
}
