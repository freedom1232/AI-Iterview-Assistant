import React,{useState} from 'react'
import {Bookmark,CheckCircle2,Download,RotateCcw} from 'lucide-react'
import CountUp from './CountUp'
import {criteria,assess,summary} from './coach'
import {Radar} from './Growth'
import {Reflect} from './Reflect'
import {AgentPlan,AgentTrace} from './AgentTrace'
export function Review({report,saved,save,go,retry,change,model,onEditing}){
 const {turns,role}=report
 const {count,coverage}=summary(turns)
 const [err,setErr]=useState('')
 const weak=coverage.indexOf(Math.min(...coverage))
 function download(){
   const rows=turns.map(({q,a,revision,advice},i)=>[i+1+'. '+q.text,a||'（跳过）','练习建议：'+assess(a,q).tip,'回答提示：'+q.hint,revision&&'改写：'+revision,advice&&'Qwen 建议：'+advice.text].filter(Boolean).join('\n'))
   const url=URL.createObjectURL(new Blob([[role+' · 面试复盘',new Date(report.date).toLocaleString('zh-CN'),...rows].join('\n\n')],{type:'text/plain;charset=utf-8'}))
   const link=document.createElement('a');link.href=url;link.download='OfferPilot-复盘-'+report.date+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 return <div className="report">
 <section className="panel">
 <div className="between wrapline"><h1>面试复盘</h1><div className="row"><button className="quiet" onClick={download}><Download/>导出</button>
 <button className="link" disabled={saved} onClick={()=>{if(!save(report))setErr('保存失败，请检查浏览器存储空间或导出文本。')}}>{saved?<><CheckCircle2/>已保存</>:<><Bookmark/>保存复盘</>}</button></div></div>
 {err&&<p role="alert">{err}</p>}
 <p>{role} · 计划 {report.total} 题，作答 <CountUp to={count} duration={.55}/> 题，跳过 {turns.length-count} 题</p>
 <h2>回答结构</h2>
 <div className="breakdown">{criteria.map(([c],i)=><div key={c}><span>{c}</span><progress aria-label={c+'覆盖题数'} max={count||1} value={coverage[i]}/><small>{coverage[i]} / {count} 题</small></div>)}</div>
 <small>按回答中的关键词统计，可能漏判。只反映表达线索，不评价真实性和录用概率。</small>
 <p className="hint">{!count?'还没有提交回答，试试先用一句话说明你做了什么。':coverage[weak]===count?'每个回答都包含四类线索。下次试着讲清哪些结果还无法验证。':'下次重点练习「'+criteria[weak][0]+'」。'+criteria[weak][1]}</p>
 <h2>六维回答线索</h2>
 <Radar turns={turns}/>
 <small>展开维度查看原句。每项检查两种表达线索，未涉及的维度不计分。以上分析基于首次作答。</small>
 <p>保存后题目和回答会留在此浏览器，可能含简历摘录。改写和标记后请重新保存。</p>
 {report.engine&&<small>{report.plan?'本机模型调用':'本机追问'} · 采用 {report.engine.used} 次 · 回退 {report.engine.failed} 次 · {report.engine.tokens} tokens</small>}
 <AgentPlan plan={report.plan}/>
 </section>
 <section className="panel"><h2>逐题回看</h2>
 {turns.map(({q,a},i)=>{
   const {hits,tip}=assess(a,q)
   return <article key={i}><div className="between"><b className="blue">{i+1} / {turns.length} · {q.tag}</b><button className="link" onClick={()=>retry(q)}><RotateCcw/>重练此题</button></div>
   <h3>{q.text}</h3><small>{turns[i].origin||"本地题库"}</small><p className="answer">{a||'已跳过'}</p>
   <AgentTrace question={q}/>
   <small>识别到的线索　{criteria.filter((_,j)=>hits[j]).map(c=>c[0]).join('、')||'暂无'}</small>
   <p><strong>改进建议　</strong>{tip}</p><p><strong>本题思路　</strong>{q.hint}</p><Reflect turn={turns[i]} report={report} model={model} change={patch=>change(report.id,i,patch)} editing={open=>onEditing(i,open)}/></article>
 })}
 <div className="actions wrapline"><button className="quiet" onClick={()=>go(2)}>查看记录</button><button className="quiet" onClick={()=>go(3)}>成长中心</button>
 {!saved&&<button className="link" onClick={()=>{if(!save(report))setErr('保存失败，请检查浏览器存储空间或导出文本。')}}>保存当前复盘</button>}<button className="primary" onClick={()=>go(0)}>再练一场</button></div>
 </section></div>
}
