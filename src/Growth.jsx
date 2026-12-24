import React,{useState} from 'react'
import {UsersRound,ChartNoAxesCombined,Play,BookMarked,Download,UserRoundPlus,Check,Trash2} from 'lucide-react'
import {bank} from './coach'
import {coverage,extractWeak,stats,evidence} from './practice'
import CountUp from './CountUp'

const version='offerpilot.v3.'
export const defaultUser={id:'default',name:'默认档案'}
export const keyFor=(id,suffix='reports')=>id==='default'&&suffix==='reports'?'offerpilot.reports.v1':version+id+'.'+suffix
export function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function profiles(){return [defaultUser,...read(version+'profiles',[])]}
export function addEvent(id,name){
 const k=keyFor(id,'events')
 const history=read(k,[])
 return write(k,[...history.slice(-999),{name,at:Date.now()}])
}
export function Users({current,select}){
 const [name,setName]=useState(''),[err,setErr]=useState('')
 const people=profiles()
 function create(e){
   e.preventDefault()
   if(!name.trim()||people.some(p=>p.name===name.trim()))return setErr('请填写一个没有用过的昵称。')
   const user={name:name.trim(),id:crypto.randomUUID()}
   if(!write(version+'profiles',[...people.slice(1),user]))return setErr('无法保存，请检查浏览器存储。')
   select(user)
 }
 return <>
 <p>仅用于区分本机练习者。没有密码保护，共用浏览器的人也能切换和查看。</p>
 {people.map(p=><button className="profileItem" key={p.id} onClick={()=>select(p)}>{p.name}{current.id===p.id&&<Check/>}</button>)}
 <form onSubmit={create}><label htmlFor="newuser">新建档案</label>
 <input id="newuser" placeholder="输入昵称，不需要真实姓名" maxLength={15} value={name} onChange={e=>setName(e.target.value)}/>
 {err&&<p role="alert">{err}</p>}
 <div className="actions"><button className="primary"><UserRoundPlus/>创建并切换</button></div></form>
 </>
}

function Trend({reports}){
 const series=reports.filter(r=>coverage(r)!==null).slice(0,8).reverse()
 if(!series.length)return <p>保存至少一场有作答的练习后，这里会显示趋势。</p>
 const points=series.map((r,i)=>({x:series.length===1?245:32+i*426/(series.length-1),y:126-coverage(r),v:coverage(r),date:new Date(r.date).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}))
 return <figure><svg viewBox="0 0 490 164" aria-label="最近八场回答结构覆盖趋势" role="img">
 {[26,76,126].map(y=><path key={y} d={'M15 '+y+'H475'} stroke="#dce2ed" strokeDasharray="4 5"/>)}
 <polyline fill="none" stroke="#305cef" strokeWidth="3" points={points.map(t=>t.x+','+t.y).join(' ')}/>
 {points.map(({x,y,v,date},i)=><g key={i}><circle cx={x} cy={y} fill="#305cef" r="5"/>
 <text x={x} y={y-10}>{v}%</text><text x={x} y="151">{date}</text></g>)}
 </svg><figcaption>每场以已答题目为准，统计四类表达线索的覆盖比例，优先使用改写稿。不同岗位和难度不宜直接比较。</figcaption></figure>
}
export function Radar({turns}){
 const data=evidence(turns)
 const xy=(i,r)=>[150+r*Math.sin(i*Math.PI/3),124-r*Math.cos(i*Math.PI/3)]
 const ring=r=>data.map((d,i)=>xy(i,r??(d.value||0)*41).join(',')).join(' ')
 return <div className="radar">
 <svg viewBox="0 0 300 255" role="img" aria-label="六维回答线索图">
 {[41,82].map(r=><polygon key={r} points={ring(r)} fill="#f5f8ff" stroke="#cbd9f8"/>)}
 {data.map((d,i)=><line key={d.name} x1="150" y1="124" x2={xy(i,82)[0]} y2={xy(i,82)[1]} stroke="#cbd9f8"/>)}
 <polygon points={ring()} fill="#305cef30" stroke="#305cef" strokeWidth="2"/>
 {data.map(({name,value},i)=><g key={name}><text x={xy(i,114)[0]} y={xy(i,106)[1]+5}>{name}</text>
 {value!==null&&<circle cx={xy(i,value*41)[0]} cy={xy(i,value*41)[1]} r="3" fill="#305cef"/>}</g>)}
 </svg><div>{data.map(d=><details key={d.name}><summary>{d.name}　{d.value===null?'未涉及':d.value+' / 2'}</summary>
 {d.quotes.map(s=><p key={s}>“{s}”</p>)}<small>{d.tip}</small></details>)}</div></div>
}
const plans=['只考虑免费版','每月 9 元以内','每月 10–19 元','每月 20 元及以上','暂时不确定']
function Operations({user}){
 const k=keyFor(user.id,'survey')
 const [vote,setVote]=useState(()=>read(k,null))
 const [error,setError]=useState('')
 const all=profiles().map(p=>({events:read(keyFor(p.id,'events'),[]),reports:read(keyFor(p.id),[]),vote:read(keyFor(p.id,'survey'),null)}))
 const recent=all.flatMap(p=>p.events).filter(e=>Date.now()-e.at<7*86400000)
 const count=n=>recent.filter(e=>e.name===n).length
 const completed=all.filter(p=>stats(p.reports).recent>0).length
 const counts=plans.map(plan=>all.filter(p=>p.vote===plan).length)
 const rows=[['开始练习',count('start')],['进入复盘',count('review')],['首次保存',count('save')],['完成改写',count('rewrite')]]
 function download(){
  const blob=new Blob([JSON.stringify({generated:new Date().toISOString(),periodDays:7,counts:Object.fromEntries(rows),improvedProfiles:completed,allTimeSurvey:Object.fromEntries(plans.map((x,i)=>[x,counts[i]]))},null,2)],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='本机训练统计.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 return <section className="panel"><div className="between wrapline"><h2><UsersRound/>本机数据看板</h2><button className="link" onClick={download}><Download/>导出汇总</button></div>
 <p>最近 7 天，<b>{completed}</b> 个本机档案完成了有效改写。仅统计已保存复盘中新增表达线索多于丢失线索的改写。</p>
 <div className="numbers">{rows.map(([label,n])=><div key={label}><small>{label}</small><strong>{n}</strong></div>)}</div>
 <small>以上为本浏览器所有档案的操作次数，每个档案最多保留最近 1000 次。无跨设备去重，仅用于本机产品验证。</small>
 <h3>付费意愿调研</h3><p>如果提供更深入的项目追问和个性化训练，你每月愿意支付多少？自愿参与，仅在本机记录，不会扣费。</p>
 {plans.map((plan,i)=><button key={plan} className="profileItem" aria-pressed={vote===plan} onClick={()=>{if(write(k,plan))setVote(plan);else setError('保存失败')}}><span>{plan}</span><small>{counts[i]} 票</small>{vote===plan&&<Check/>}</button>)}
 <small>每个档案保留一票，累计统计，随时可改。</small>
 {vote&&<button className="quiet withdraw" onClick={()=>{if(write(k,null))setVote(null)}}>撤回我的选择</button>}{error&&<p role="alert">{error}</p>}
 </section>
}
export function Growth({list,user,practice,unmark}){
 const [tab,setTab]=useState(0)
 const s=stats(list),weak=extractWeak(list)
 const plan=s.weak.filter(w=>w.n).slice(0,3)
 return <>
 <div className="between wrapline growthHead"><h1>成长中心</h1><div className="row">{['训练概览','薄弱题库','运营验证'].map((name,i)=><button className={tab===i?'link':'quiet'} key={name} onClick={()=>setTab(i)} aria-pressed={tab===i}>{name}</button>)}</div></div>
 {tab===0?<div className="growth">
 <div className="panel"><h2><ChartNoAxesCombined/>{user.name} 的练习趋势</h2>
 <div className="numbers">{[['保存场次',s.saved],['已答题目',s.answered],['时长（分）',s.minutes],['改写进步',s.better]].map(([label,n])=><div key={label}><small>{label}</small><strong><CountUp to={n} duration={.45}/></strong></div>)}</div>
 <Trend reports={list}/>
 <p>共改写 {s.revised} 题，{s.better} 题的表达线索净增加。只统计已保存复盘和每题最近一次改写。</p></div>
 <section className="panel"><h2><BookMarked/>下一场练什么</h2>
 {plan.length?plan.map(w=><article key={w.title}><b>{w.title} · {w.n} 题缺少线索</b><p>{w.tip}</p><button className="link" onClick={()=>practice(bank[{'情境':1,'目标':9,'行动':2,'结果':6}[w.title]])}><Play/>针对练习</button></article>):<><p>{s.answered?'暂未发现结构缺口。试着用反例验证你的判断。':'先练习一次项目介绍，保存后再查看针对性建议。'}</p><button className="primary" onClick={()=>practice(bank[2])}>练习项目介绍</button></>}
 {weak.length>0&&<button className="link withdraw" onClick={()=>setTab(1)}>查看 {weak.length} 道标记题</button>}
 </section></div>:tab===1?<section className="panel"><h2>薄弱题库</h2>
 {!weak.length&&<p>在逐题复盘中点“加入薄弱题库”，就可以在这里重练。</p>}
 {weak.map((t,i)=><article key={i}><small>{t.role} · {t.q.tag}</small><h3>{t.q.text}</h3><div className="row"><button className="link" onClick={()=>practice(t.q,t.role)}><Play/>重练</button><button className="quiet" onClick={()=>unmark(t)}><Trash2/>移出题库</button></div></article>)}</section>:<Operations user={user}/>}
 </>
}
