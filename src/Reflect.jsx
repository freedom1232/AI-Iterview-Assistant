import React,{useState} from 'react'
import {Check,BookMarked,PencilLine,Cpu} from 'lucide-react'
import {assess,criteria} from './coach'
import {notes,delta,infer} from './practice'

export function Reflect({turn,report,change,model,editing}){
 const {q,a,weak,revision,voice,advice}=turn
 const [draft,setDraft]=useState(revision||'')
 const [opened,setOpen]=useState(false)
 const [busy,setBusy]=useState(false)
 const [err,setErr]=useState('')
 const comparison=revision?delta(a,revision):null
 function edit(v){setOpen(v);editing(v)}
 async function ask(){
   setBusy(true);setErr('')
   try{
    const res=await infer('review',report,q,a,'表达和证据')
    if(/我(们|的|负责|通过|整理|参与|详细|在|使用|把|提出|对|进行|是|做)/.test(res.text))throw Error()
    change({advice:res})
   }catch{setErr('未获得可靠的本机模型建议，请参考上方规则反馈或再次尝试。')}
   finally{setBusy(false)}
 }
 return <div className="reflection">
 {voice&&<p>最近一段录音 · {voice.seconds} 秒 · 约 {voice.rate} 字/分 · 停顿 ≥ 1 秒 {voice.pauses} 次 · 常用填充词 {voice.fillers} 次</p>}
 {a&&<details><summary>逐句批注</summary>{notes(a).map(({line,suggestion},i)=><div key={i} className="sentence"><span>{line}</span><small>{suggestion}</small></div>)}</details>}
 {advice&&<p className="hint"><b>本机 Qwen 建议　</b>{advice.text}<br/><small>请核实建议是否符合实际经历 · {advice.ms} ms · {advice.tokens} tokens</small></p>}
 {err&&<small role="alert">{err}</small>}
 <div className="row wrapline">
 {a&&<button className="link" disabled={opened} onClick={()=>{setDraft(revision||'');edit(true)}}><PencilLine/>{revision?'再次改写':'二次作答'}</button>}
 <button className={weak?'link':'quiet'} aria-pressed={!!weak} onClick={()=>change({weak:!weak})}><BookMarked/>{weak?'已加入薄弱题库':'加入薄弱题库'}</button>
 {a&&model==='ready'&&<button className="quiet" disabled={busy} onClick={ask}><Cpu/>{busy?'本机分析中…':advice?'重新生成建议':'请本机模型点评'}</button>}
 </div>
 {opened&&<div className="draft">
 <textarea aria-label="改写回答" placeholder="用自己的真实经历重答一次。可补充背景、责任、行动或结果。" value={draft} maxLength={3000} onChange={e=>setDraft(e.target.value)}/>
 <div className="actions"><button className="quiet" onClick={()=>edit(false)}>取消</button>
 <button className="primary" disabled={!draft.trim()||draft.trim()===a||draft.trim()===revision} onClick={()=>{change({revision:draft.trim(),changed:Date.now()});edit(false)}}><Check/>对比两次回答</button></div>
 </div>}
 {comparison&&!opened&&<div className="answer"><b>改写后</b><p>{revision}</p>
 {criteria.map(([name],i)=><div className="between" key={name}><span>{name}</span><span>{assess(a).hits[i]?'有线索':'未发现'} → {assess(revision).hits[i]?'有线索':'未发现'}</span></div>)}
 <small>新增 {comparison.added.join('、')||'无'}　减少 {comparison.lost.join('、')||'无'}。请核实新增细节，关键词增多不代表内容真实。</small></div>}
 </div>
}
