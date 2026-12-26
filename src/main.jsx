import React, {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AudioLines, BookOpen, History, Settings2, BriefcaseBusiness, FileText, UploadCloud, ShieldCheck, Check, ChevronDown, ClipboardList, Play, MessagesSquare, ScanSearch, UsersRound, Clock3, X, PencilLine, Trash2, Lightbulb, CircleHelp, Search, Timer, ChevronRight} from 'lucide-react'
import {Review} from './Review'
import {roles,modes,bank,match,sample,summary} from './coach'
import {parseFile} from './import'
import {ChartNoAxesCombined, UserRound, Cpu, Save, ListChecks} from 'lucide-react'
import {choose,parseResume,interviewers,difficulty,infer} from './practice'
import {Users,Growth,profiles,keyFor,read,write,addEvent,defaultUser} from './Growth'
import {Voice} from './Voice'
import {advanceInterview, openInterview, planInterview} from './agent'
import {AgentPlan, AgentTrace} from './AgentTrace'
import './style.css'
import './v3.css'


const icons=[MessagesSquare,ScanSearch,UsersRound]
const desc=['自我介绍、岗位匹配与情景问答','围绕项目决策、个人贡献持续追问','练习协作、冲突处理与失败复盘']
const pages=['模拟面试','专项题库','练习记录','成长中心']
const tabs=[AudioLines,BookOpen,History,ChartNoAxesCombined]
const initial={role:Object.keys(roles)[0],jd:'',resume:'',mode:0,total:5,level:1,persona:0,ai:false,agent:true}
function clock(sec){return [Math.floor(sec/60),sec%60].map(v=>String(v).padStart(2,'0')).join(':')}
function Overlay({title,close,children}){
 const ref=useRef()
 useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} aria-label={title} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
  <div className="dialogbody"><div className="between"><h2>{title}</h2><button className="icon" aria-label="关闭" onClick={close}><X/></button></div>{children}</div>
 </dialog>
}
function Shell({page,go,children,user,pick}){
 const [help,setHelp]=useState(false)
 return <>
  <header><div className="wrap bar">
   <button className="brand" onClick={()=>go(0)}><img src="/pilot.svg" alt=""/>OfferPilot</button>
   <nav>{pages.map((p,i)=>{const I=tabs[i];return <button key={p} aria-current={page===i?'page':undefined} onClick={()=>go(i)}><I/>{p}</button>})}</nav>
   <div className="tools"><button className="quiet" onClick={()=>setHelp(true)}><CircleHelp/>使用帮助</button><span className="line"/><button className="local" onClick={()=>pick()}><UserRound/><span>{user.name}</span></button></div>
  </div></header>
  <main className="wrap">{children}</main>
  {help&&<Overlay title="怎样练习" close={()=>setHelp(false)}>
   <h3>准备一段经历</h3><p>选择岗位，导入简历或粘贴项目内容。没有材料时可以载入虚构示例，或直接按岗位练习。</p>
   <h3>回答与追问</h3><p>用文字回答，按 Ctrl / ⌘ + Enter 提交。Agent 根据答题情况安排后续题目，面试进度旁可查看每步决策。启用 Qwen 后，本机模型可以选择下一步并生成追问，失败时会显示回退。录音最多两分钟，识别后请核对文本。</p>
   <h3>怎么看反馈</h3><p>复盘会查找情境、目标、行动和结果的表达线索。它可能漏判，也不能判断经历的真实性。</p>
   <h3>隐私与保存</h3><p>文件在当前浏览器内解析。手动暂存会保留简历文本、题目和草稿，保存复盘会保留问答。都存在本浏览器，不保存录音。各档案共享设备，训练次数与自愿调研仅用于本机统计。</p>
  </Overlay>}
 </>
}
function Hero({title,sub}){
 return <section className="hero"><h1>{title}</h1><p>{sub}</p></section>
}
function Setup({cfg,setCfg,begin,status,draft,resumeDraft,discard}){
 const [custom,setCustom]=useState(!roles[cfg.role])
 const [edit,setEdit]=useState(!!cfg.resume)
 const [busy,setBusy]=useState(false),[drag,setDrag]=useState(false)
 const [error,setError]=useState(''),[preview,setPreview]=useState(false)
 const [name,setName]=useState('')
 const fileRef=useRef()
 const patch=x=>setCfg(prev=>({...prev,...x}))
 const result=React.useMemo(()=>match(cfg),[cfg])
 const analysis=React.useMemo(()=>parseResume(cfg.resume),[cfg.resume])
 const [ignore,setIgnore]=useState([])
 const risks=analysis.risks.filter(v=>!ignore.includes(v.text))
 const canStart=!!cfg.role.trim()&&!busy
 async function upload(file){
  if(!file||busy)return
  setBusy(true);setError('')
  try{const resume=await parseFile(file);patch({resume});setEdit(true);setName(file.name)}
  catch(e){setError(/[\u4e00-\u9fff]/.test(e.message)?e.message:'读取失败。请检查文件是否加密或损坏，也可以粘贴文字。')}
  finally{setBusy(false)}
 }
 function example(){
  patch(sample);setEdit(true);setCustom(false);setError('');setName('虚构示例')
 }
 return <>
  <Hero title="模拟面试" sub="结合简历和目标岗位，练习面试官可能追问的细节。"/>
  {draft&&<section className="panel resumeDraft between wrapline"><b>上次暂存 · {draft.cfg.role} · 第 {draft.turns.length+1} 题</b><div className="row"><button className="quiet" onClick={()=>setPreview('discard')}>删除草稿</button><button className="link" onClick={resumeDraft}>继续练习</button></div></section>}
  <div className="grid">
   <section className="panel prepare">
    <div className="between heading"><h2><ClipboardList/>面试资料</h2><button className="link" disabled={busy} onClick={()=>cfg.jd||cfg.resume?setPreview('example'):example()}><FileText/>使用示例</button></div>
    <label htmlFor="role">目标岗位</label>
    <div className="select"><BriefcaseBusiness/><select id="role" value={custom?'custom':cfg.role} onChange={e=>{const c=e.target.value==='custom';setCustom(c);patch({role:c?'':e.target.value})}}>
     {Object.keys(roles).map(r=><option key={r}>{r}</option>)}<option value="custom">自定义岗位</option>
    </select><ChevronDown/></div>
    {custom&&<input maxLength={48} aria-label="自定义岗位" value={cfg.role} onChange={e=>patch({role:e.target.value})} placeholder="输入目标职位名称"/>}
    <label htmlFor="jd">职位描述 <span>（选填）</span></label>
    <textarea id="jd" value={cfg.jd} maxLength={4000} onChange={e=>patch({jd:e.target.value})} placeholder="粘贴招聘信息中的岗位职责和任职要求，便于针对性提问…"/>
    <div className="between resumeLabel"><label htmlFor={edit?'resume':'file'}>个人简历 <span>（选填）</span></label>
    <button className="link" disabled={busy} onClick={()=>{if(edit&&cfg.resume){fileRef.current.click()}else{setEdit(!edit);setError('')}}}>{edit?<UploadCloud/>:<PencilLine/>}{edit?'上传文件':'粘贴文本'}</button></div>
    <input type="file" id="file" hidden ref={fileRef} accept=".txt,.docx,.pdf" disabled={busy} onChange={e=>{upload(e.target.files[0]);e.target.value=''}}/>
    {!edit?<button className={'drop '+(drag?'drag':'')} disabled={busy} onClick={()=>fileRef.current.click()} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);upload(e.dataTransfer.files[0])}}>
      <UploadCloud/><span>{busy?'正在本地解析…':<><b>点击上传</b> 或拖拽简历到这里</>}</span><small>支持 PDF、DOCX、TXT，最大 5 MB</small>
    </button>:<>
     <textarea aria-label="简历文本" id="resume" maxLength={18000} value={cfg.resume} disabled={busy} placeholder="粘贴项目经历、个人职责和成果，建议先删去联系方式。" onChange={e=>patch({resume:e.target.value})}/>
     <div className="between file"><small>{busy?'正在解析…':(name||'简历文本')+' · '+cfg.resume.length+' 字'}</small><button className="quiet" disabled={busy} onClick={()=>{patch({resume:''});setName('');setEdit(false);setError('')}}>清空</button></div>
    </>}
    {error&&<p role="alert">{error}</p>}
    {cfg.resume.trim()?<div className="between wrapline"><button className="match link" onClick={()=>setPreview('match')}><ScanSearch/>查看岗位匹配分析<ChevronRight/></button>
    <button className="match link" onClick={()=>setPreview('risks')}>简历解析与风险（{risks.length}）<ChevronRight/></button></div>:<small className="row privacy"><ShieldCheck/>简历仅在本机解析，不会上传</small>}
    <button className="engine" role="switch" aria-checked={cfg.ai&&status.model==='ready'} disabled={status.model!=='ready'} onClick={()=>patch({ai:!cfg.ai})}><Cpu/><span>本机 Qwen 追问与决策<small>{status.model==='ready'?(cfg.ai?'已开启 · 推理仅在本机':'可选 · 默认使用本机规则'):status.model==='starting'?'模型加载中':'模型未就绪，使用规则模式'}</small></span><i/></button>
   </section>
   <section className="panel config">
    <h2 className="heading"><Settings2/>面试设置</h2>
    <fieldset><legend>面试类型</legend><div className="choices">
    {modes.map((m,i)=>{const I=icons[i];return <button key={m} aria-pressed={cfg.mode===i} onClick={()=>patch({mode:i})}>
     <I/><span className="description"><b>{m}</b><small>{desc[i]}</small></span><i>{cfg.mode===i&&<Check/>}</i>
    </button>})}
    </div></fieldset>
    <fieldset><legend>题目数量</legend><div className="counts">{[3,5,8].map(n=><button key={n} aria-pressed={cfg.total===n} onClick={()=>patch({total:n})}>{n} 题</button>)}</div></fieldset>
    <div className="duo">{[['面试官','persona',interviewers],['难度','level',difficulty]].map(([label,key,choices])=><div key={key}><label htmlFor={key}>{label}</label><div className="select"><select id={key} value={cfg[key]} onChange={e=>patch({[key]:Number(e.target.value)})}>{choices.map((t,i)=><option key={t} value={i}>{t}</option>)}</select><ChevronDown/></div></div>)}</div>

    <div className="start">
     <button className="primary full" disabled={!canStart} onClick={()=>begin({...cfg,ai:cfg.ai&&status.model==='ready',role:cfg.role.trim()})}><Play fill="currentColor"/>开始模拟面试</button>
     <small className="row time"><Clock3/>{!cfg.role.trim()?'请填写目标岗位':'预计 '+(cfg.total*2)+' 分钟 · 支持提前结束'}</small>
    </div>
   </section>
  </div>
  {preview==='discard'&&<Overlay title="删除暂存练习？" close={()=>setPreview(false)}><p>其中的资料和回答将从本浏览器删除，无法恢复。</p><button className="primary" onClick={()=>{discard();setPreview(false)}}>确认删除</button></Overlay>}
  {preview==='risks'&&<Overlay title="简历解析与风险" close={()=>setPreview(false)}>
   <p>仅根据简历措辞提示可能的追问。可忽略不适用的提示，或编辑简历原文后重新分析。</p>
   <details><summary>查看结构化简历</summary>{analysis.entries.map(g=><div key={g.title}><h3>{g.title}</h3><p>{g.lines.join('。')||'暂未识别'}</p></div>)}</details>
   {!risks.length&&<p>暂无待处理提示。可以补充项目职责、决策和数据。</p>}
   {risks.map(q=><article key={q.key}><b>{q.tag}</b><p>“{q.quote}”</p><p>{q.hint}</p>
    <div className="between"><button className="quiet" onClick={()=>setIgnore([...ignore,q.text])}>忽略这条</button><button className="link" disabled={!canStart} onClick={()=>begin({...cfg,mode:1,seed:q})}>围绕此处深挖</button></div></article>)}
   {ignore.length>0&&<button className="link" onClick={()=>setIgnore([])}>恢复已忽略提示</button>}
  </Overlay>}
  {preview==='example'&&<Overlay title="载入示例资料？" close={()=>setPreview(false)}><p>现有岗位、职位描述和简历将替换为虚构的校园问答助手项目。</p><button className="primary" onClick={()=>{example();setPreview(false)}}>替换并查看</button></Overlay>}
  {preview==='match'&&<Overlay title="岗位匹配分析" close={()=>setPreview(false)}>
   <p>{cfg.role} · 按{result.source}查找。词语出现不代表已经掌握。</p>
   <h3>简历里找到的线索</h3><p>{result.found.join('、')||'暂无对应词，可以补充更具体的职责和方法。'}</p>
   <h3>建议准备例子的要求</h3><p>{result.missing.join('、')||(result.found.length?'参考词均有提及，试着为每项准备具体证据。':'暂无可识别的要求，请补充职位描述。')}</p>
   {result.excerpt&&<><h3>可供追问的简历原文</h3><p>{result.excerpt}</p></>}
   <button className="primary" onClick={()=>setPreview(false)}>返回准备</button>
  </Overlay>}
 </>
}
function Session({cfg,finish,cancel,status,saveDraft,hasDraft}){
 const start=cfg.resumeFrom
  const plan=cfg.plan
 const [turns,setTurns]=useState(start?.turns||[]),[answer,setAnswer]=useState(start?.answer||''),[hint,setHint]=useState(false)
 const [seconds,setSeconds]=useState(start?.seconds||0),[confirm,setConfirm]=useState('')
 const [q,setQ]=useState(()=>start?.q||(plan?openInterview(plan):choose(cfg,[]))),[waiting,setWaiting]=useState(false)
 const [voice,setVoice]=useState(null),[recording,setRecording]=useState(false)
 const [engine,setEngine]=useState(start?.engine||{used:0,failed:0,tokens:0})
 const [notice,setNotice]=useState(''),input=useRef(),controller=useRef(),alive=useRef(true),submitting=useRef(false)
 const last=turns.length+1===cfg.total
 const lock=waiting||recording
 useEffect(()=>{
   const t=Date.now()
   const id=setInterval(()=>setSeconds((start?.seconds||0)+Math.floor((Date.now()-t)/1000)),1000)
   return ()=>{alive.current=false;clearInterval(id);controller.current?.abort()}
 },[])
 function done(list){
  finish({id:crypto.randomUUID(),date:Date.now(),seconds,role:cfg.role,mode:cfg.mode,level:cfg.level,persona:cfg.persona,turns:list,total:cfg.total,engine,plan})
 }
 async function submit(skip=false){
  if(lock||submitting.current||(!answer.trim()&&!skip))return
  submitting.current=true
  const next=[...turns,{q,a:skip?'':answer.trim(),origin:q.origin||'本机规则',voice:skip?null:voice}]
  if(last)return done(next)
  setConfirm('');setNotice('')
  let follow
  if(plan){
    if(cfg.ai&&!skip){
      setWaiting(true)
      controller.current=new AbortController()
    }
    const signal=controller.current?.signal
    const result=await advanceInterview(cfg,plan,next,signal)
    if(!alive.current)return
    follow=result.question
    setEngine(e=>({used:e.used+result.engine.used,failed:e.failed+result.engine.failed,tokens:e.tokens+result.engine.tokens}))
    setWaiting(false)
  }else{
   follow=choose(cfg,next)
   if(cfg.ai&&!skip&&!follow.fixed&&(cfg.mode===1||next.length%2===1)){
    setWaiting(true)
    controller.current=new AbortController()
    try{
      const result=await infer('question',cfg,q,answer,follow.tag,AbortSignal.any([controller.current.signal,AbortSignal.timeout(50000)]))
      if(next.some(t=>t.q.text===result.text))throw Error()
      follow={...follow,text:result.text,origin:'本机 Qwen · '+(result.ms/1000).toFixed(1)+' 秒',hint:'回到上一段回答，先回应追问，再用具体证据说明你的判断。'}
      setEngine(e=>({...e,used:e.used+1,tokens:e.tokens+(result.tokens||0)}))
    }catch{
      follow={...follow,origin:'模型未采用 · 已回退到规则'}
      setEngine(e=>({...e,failed:e.failed+1}))
    }
    if(!alive.current)return
    setWaiting(false)
   }
  }
  controller.current=null
  setQ(follow);setTurns(next);setAnswer('');setVoice(null);setHint(false);window.scrollTo(0,0)
  requestAnimationFrame(()=>{submitting.current=false;input.current?.focus()})
 }
 function pause(){
  const {resumeFrom,...setup}=cfg
  if(!saveDraft({cfg:setup,turns,answer,q,seconds,engine}))setNotice('暂存失败，请检查本地存储空间。')
  setConfirm('')
 }
 return <div className="sessionGrid"><section className="panel practice">
  <div className="between"><h2>{cfg.role} · {cfg.seed?'专项练习':modes[cfg.mode]}</h2><span className="row"><Timer/>{clock(seconds)}</span></div>
  <progress aria-label="当前题目进度" value={turns.length+1} max={cfg.total}/>
  <div className="between wrapline"><b className="blue">第 {turns.length+1} / {cfg.total} 题 · {q.tag}</b><div className="row">
   <button className="quiet" disabled={lock} onClick={()=>setConfirm('pause')}><Save/>暂存</button><button className="quiet" disabled={lock} onClick={()=>setConfirm('exit')}>结束练习</button></div></div>
  <h1 aria-live="polite">{q.text}</h1>
  <div className="between wrapline"><small>{q.origin||'本机规则'} · {interviewers[cfg.persona]} · {difficulty[cfg.level]}</small>
  {cfg.level===0?<small className="row"><Lightbulb/>基础提示</small>:cfg.level===1&&<button className="link" aria-expanded={hint} onClick={()=>setHint(!hint)}><Lightbulb/>{hint?'收起提示':'回答提示'}</button>}</div>
  {(hint||cfg.level===0)&&<p className="hint">{q.hint}</p>}
  <textarea ref={input} aria-label="你的回答" disabled={waiting} maxLength={3000} value={answer} placeholder="输入回答，或在下方录音后校对转写内容…" onChange={e=>setAnswer(e.target.value)} onKeyDown={e=>{if(!e.nativeEvent.isComposing&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit()}}}/>
  <div className="between"><small>Ctrl / ⌘ + Enter 提交</small><small>{answer.length} / 3000</small></div>
  <Voice key={turns.length} asr={status.speech} question={q.text} disable={waiting} locked={setRecording} append={(t,v)=>{setAnswer(old=>[old,t].filter(Boolean).join('。').slice(0,3000));setVoice(v)}}/>
  {notice&&<p role="alert">{notice}</p>}
  <div className="actions">{waiting?<><small role="status">{plan?'本机 Qwen 正在选择下一步…':'本机 Qwen 正在生成追问…'}</small><button className="link" onClick={()=>controller.current?.abort()}>改用规则</button></>:<>
    <button className="quiet" disabled={lock} onClick={()=>answer.trim()?setConfirm('skip'):submit(true)}>跳过此题</button>
    <button className="primary" disabled={lock||!answer.trim()} onClick={()=>submit()}>{last?'提交并复盘':'提交回答'}</button></>}</div>
  {turns.length>0&&<details><summary>之前的回答（{turns.length}）</summary>{turns.map(({q,a},i)=><div key={i}><h3>{q.text}</h3><p>{a||'已跳过'}</p></div>)}</details>}
  {confirm==='pause'&&<Overlay title="暂存并返回首页？" close={()=>setConfirm('')}><p>简历文本、问题和当前回答将以明文存入此浏览器，不保留录音。{hasDraft?'原有暂存将被覆盖。':''}</p><button className="primary" onClick={pause}>确认暂存</button></Overlay>}
  {confirm&&confirm!=='pause'&&<Overlay title={confirm==='skip'?'跳过当前题目？':'提前结束练习？'} close={()=>setConfirm('')}>
   <p>当前未提交的回答将丢失。{confirm==='exit'&&turns.length>0?'已提交的回答会进入复盘。':''}</p>
   <div className="actions"><button className="quiet" onClick={()=>setConfirm('')}>继续回答</button><button className="primary" onClick={()=>confirm==='skip'?submit(true):turns.length?done(turns):cancel()}>{confirm==='skip'?'确认跳过':turns.length?'结束并复盘':'退出练习'}</button></div>
  </Overlay>}
 </section>
 <aside className={plan?'panel path agentPath':'panel path'}><h2><ListChecks/>面试进度</h2>
 {Array.from({length:cfg.total},(_,i)=><div className={'step '+(i===turns.length?'now':'')} key={i}>
 <span>{i<turns.length?(turns[i].a?<Check/>:<X/>):i+1}</span>
 {i<turns.length?turns[i].q.tag:i===turns.length?q.tag:'待提问'}</div>)}
 <small>{cfg.level===2?'挑战模式隐藏提示。':'可随时暂存，稍后从这道题继续。'}</small>
 <AgentPlan plan={plan}/>
 <AgentTrace key={turns.length} question={q} open/>
 </aside></div>
}
function Library({practice}){
 const [key,setKey]=useState(''),[mode,setMode]=useState(-1)
 const questions=bank.filter(q=>(mode===-1||mode===q.mode)&&(q.text+q.tag).includes(key.trim()))
 return <>
 <Hero title="专项题库" sub="选一道开场题，再根据你的回答追问。每次练习 3 题。"/>
 <section className="panel">
 <div className="between filters"><div className="row">{['全部',...modes].map((v,i)=><button key={v} className={i-1===mode?'link':'quiet'} aria-pressed={i-1===mode} onClick={()=>setMode(i-1)}>{v}</button>)}</div><div className="select"><Search/><input placeholder="搜索题目" aria-label="搜索题目" value={key} onChange={e=>setKey(e.target.value)}/></div></div>
 {questions.map(q=><article key={q.key} className="between"><div><small>{q.tag}</small><h3>{q.text}</h3></div><button className="link" onClick={()=>practice(q)}><Play/>练习</button></article>)}
 {!questions.length&&<p>没有匹配的题目，换个关键词或切换到全部。</p>}
 </section></>
}
function Records({list,update,inspect,go}){
 const [deleting,setDeleting]=useState(null),[error,setError]=useState('')
 return <>
 <Hero title="练习记录" sub="在这台设备上保存的面试复盘，随时可以回看和重练。"/>
 <section className="panel">
 {list.length===0?<div className="empty"><History/><h2>还没有保存的复盘</h2><p>完成一场练习后，点击“保存复盘”即可留在这里。</p><button className="primary" onClick={()=>go(0)}>去模拟面试</button></div>:<>
 <h2>已保存 {list.length} 场</h2>
 {list.map(r=><article className="between" key={r.id}>
 <button className="record" onClick={()=>inspect(r)}><b>{r.role} · {r.turns[0].q.tag}</b>
 <small>{new Date(r.date).toLocaleString('zh-CN')} · {summary(r.turns).count} 题作答 · {clock(r.seconds)}</small></button>
 <div className="row"><button className="link" onClick={()=>inspect(r)}>回看</button>
 <button className="icon" aria-label="删除记录" onClick={()=>setDeleting(r.id)}><Trash2/></button></div></article>)}</>}
 {deleting&&<Overlay title="删除这次复盘？" close={()=>setDeleting(null)}><p>本浏览器中的这次问答和反馈将被删除，无法恢复。</p>
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button className="quiet" onClick={()=>setDeleting(null)}>取消</button><button className="primary" onClick={()=>{if(update(list.filter(r=>r.id!==deleting)))setDeleting(null);else setError('删除失败，请检查浏览器存储设置。')}}>确认删除</button></div></Overlay>}
 </section></>
}
function App(){
 const [user,setUser]=useState(()=>profiles().find(p=>p.id===read('offerpilot.current',null))||defaultUser)
 function select(p){write('offerpilot.current',p.id);setUser(p)}
 return <Workspace key={user.id} user={user} select={select}/>
}
function Workspace({user,select}){
 const [page,setPage]=useState(0),[cfg,setCfg]=useState(initial),[active,setActive]=useState(null)
 const key=keyFor(user.id),draftKey=keyFor(user.id,'draft')
 const [draft,setDraft]=useState(()=>read(draftKey,null))
 const [list,setList]=useState(()=>read(key,[])),[report,setReport]=useState(null),[pending,setPending]=useState(null)
 const [picking,setPicking]=useState(false),[status,setStatus]=useState({model:'starting',speech:'starting'})
 const [error,setError]=useState(''),[editing,setEditing]=useState({})
 const saved=report&&list.includes(report)
 const changed=active||(report&&(!saved||Object.values(editing).some(Boolean)))
 function move(fn){window.scrollTo(0,0);setReport(null);setEditing({});setActive(null);setPending(null);setError('');fn()}
 function request(fn){if(changed)setPending(()=>fn);else move(fn)}
 const go=i=>request(()=>setPage(i))
 function begin(config){
  if(!config.resumeFrom){
   config={...config,role:config.role.trim()||initial.role,ai:config.ai&&status.model==='ready'}
   if(config.agent)config.plan=planInterview(config,list)
   addEvent(user.id,'start')
  }
  move(()=>{setPage(0);setActive(config)})
 }
 function update(next){
  if(!write(key,next)){setError('保存到浏览器失败，请检查存储空间。');return false}
  setList(next);return true
 }
 function setLocalDraft(value){
   if(!write(draftKey,value)){setError('无法更新本机草稿。');return false}
   setDraft(value);return true
 }
 function save(r){
   const before=list.find(t=>t.id===r.id)
   const next=before?list.map(t=>t===before?r:t):[r,...list]
   if(!update(next))return false
   if(!before)addEvent(user.id,'save')
   r.turns.forEach((t,i)=>{if(t.revision&&t.changed!==before?.turns[i].changed)addEvent(user.id,'rewrite')})
   return true
 }
 function change(id,i,patch){
   setReport(old=>old?.id===id?{...old,turns:old.turns.map((t,j)=>j===i?{...t,...patch}:t)}:old)
 }
 function unmark(target){
   update(list.map(r=>r.id===target.reportId?{...r,turns:r.turns.map(t=>t.q===target.q?{...t,weak:false}:t)}:r))
 }
 function practice(q,role){begin({...initial,persona:cfg.persona,level:cfg.level,ai:cfg.ai,role:role||cfg.role||initial.role,mode:q.mode??1,total:3,seed:q})}
 useEffect(()=>{
   let live=true,timer
   async function poll(){
    let obj
    try{
     const res=await fetch('/api/status',{cache:'no-store'})
     obj=await res.json()
     if(!obj.model||!obj.speech)throw Error()
    }catch{obj={model:'offline',speech:'offline'}}
    if(live){
      setStatus(obj)
      timer=setTimeout(poll,Object.values(obj).includes('starting')?1200:30000)
    }
   }
   poll()
   return ()=>{live=false;clearTimeout(timer)}
 },[])
 useEffect(()=>{
  const prevent=e=>{e.preventDefault();e.returnValue=''}
  if(changed) window.addEventListener('beforeunload',prevent)
  return ()=>window.removeEventListener('beforeunload',prevent)
 },[changed])
 return <Shell page={page} go={go} user={user} pick={()=>setPicking(true)}>
 {error&&<p role="alert">{error}</p>}
 {active?<Session cfg={active} status={status} hasDraft={!!draft}
  saveDraft={value=>{if(!setLocalDraft(value))return false;move(()=>setPage(0));return true}}
  cancel={()=>move(()=>setPage(0))} finish={r=>{addEvent(user.id,'review');if(active.resumeFrom)setLocalDraft(null);move(()=>setReport(r))}}/>:
 report?<Review report={report} saved={saved} save={save} go={go} change={change} model={status.model}
  onEditing={(i,open)=>setEditing(prev=>({...prev,[i]:open}))}
  retry={q=>request(()=>begin({...initial,ai:cfg.ai,role:report.role,mode:report.mode,total:3,seed:q}))}/>:
 page===0?<Setup cfg={cfg} setCfg={setCfg} begin={begin} status={status} draft={draft} resumeDraft={()=>begin({...draft.cfg,resumeFrom:draft})} discard={()=>setLocalDraft(null)}/>:
 page===1?<Library practice={practice}/>:
 page===3?<Growth list={list} user={user} practice={practice} unmark={unmark}/>:
 <Records go={go} list={list} update={update} inspect={r=>move(()=>setReport(r))}/>}
 {picking&&<Overlay title="本机练习档案" close={()=>setPicking(false)}><Users current={user} select={p=>{
    setPicking(false)
    if(user.id===p.id)return
    const switchProfile=()=>select(p)
    if(changed||cfg.resume||cfg.jd)setPending(()=>switchProfile)
    else switchProfile()
 }}/></Overlay>}
 {pending&&<Overlay title="离开当前练习？" close={()=>setPending(null)}><p>{active?'本场未暂存的进度将丢失。你可以先暂存或结束练习。':report?'未保存的复盘或编辑会丢失。':'切换档案后，当前填写的面试资料会清空。'}</p>
 <div className="actions"><button className="quiet" onClick={()=>setPending(null)}>留下</button><button className="primary" onClick={()=>move(pending)}>确认离开</button></div></Overlay>}
 </Shell>
}
createRoot(document.getElementById('root')).render(<App/>)
