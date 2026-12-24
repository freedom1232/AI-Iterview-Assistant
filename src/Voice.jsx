import React,{useEffect,useRef,useState} from 'react'
import {Mic,Square,Volume2,VolumeX} from 'lucide-react'
import {speechInfo} from './practice'

export function Voice({question,asr,append,locked,disable}){
 const [stage,setStage]=useState('idle'),[elapsed,setElapsed]=useState(0)
 const [url,setUrl]=useState(''),[err,setErr]=useState(''),[talk,setTalk]=useState(false)
 const track=useRef(),rec=useRef(),alive=useRef(true),timer=useRef(),blobUrl=useRef(),player=useRef(),controller=useRef()
 const voice=window.speechSynthesis
 const stopStream=()=>track.current?.getTracks().forEach(t=>t.stop())
 useEffect(()=>()=>{alive.current=false;controller.current?.abort();clearInterval(timer.current)
   if(rec.current?.state==='recording')rec.current.stop()
   stopStream();voice?.cancel();if(blobUrl.current)URL.revokeObjectURL(blobUrl.current)
 },[])
 function speak(){
  setErr('')
  if(talk){voice.cancel();setTalk(false);return}
  const local=voice?.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang))
  if(!local)return setErr('系统没有可用的离线普通话语音。请阅读题目，或安装系统中文语音包。')
  player.current?.pause()
  const msg=new SpeechSynthesisUtterance(question)
  msg.voice=local;msg.lang=local.lang;msg.rate=.98
  msg.onend=()=>setTalk(false);msg.onerror=()=>setTalk(false)
  setTalk(true);voice.speak(msg)
 }
 async function start(){
  setErr('');voice?.cancel();setTalk(false);player.current?.pause()
  locked(true);setStage('ask');setElapsed(0)
  try{
   track.current=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true}})
   if(!alive.current){stopStream();return}
   const chunks=[]
   const r=rec.current=new MediaRecorder(track.current)
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onstop=()=>{stopStream();clearInterval(timer.current)
    if(alive.current)decode(new Blob(chunks,{type:r.mimeType}))
   }
   r.start();setStage('record')
   const began=Date.now()
   timer.current=setInterval(()=>{const t=Math.floor((Date.now()-began)/1000)
    setElapsed(t);if(t>=120&&r.state==='recording')r.stop()
   },250)
  }catch{stopStream();setErr('无法使用麦克风，请检查浏览器权限或改用文字。');setStage('idle');locked(false)}
 }
 async function decode(blob){
  setStage('busy')
  if(blobUrl.current)URL.revokeObjectURL(blobUrl.current)
  setUrl(blobUrl.current=URL.createObjectURL(blob))
  try{
    const pcm=await new OfflineAudioContext(1,16000,16000).decodeAudioData(await blob.arrayBuffer())
    const floats=pcm.getChannelData(0)
    const samples=Int16Array.from(floats,v=>Math.round(Math.max(-1,Math.min(1,v))*32767))
    controller.current=new AbortController()
    const res=await fetch('/api/speech',{method:'POST',headers:{'X-OfferPilot':'local','Content-Type':'application/octet-stream'},body:samples,signal:AbortSignal.any([controller.current.signal,AbortSignal.timeout(50000)])})
    if(!res.ok)throw Error()
    const {text,seconds,pauses}=await res.json()
    if(!text)return setErr('未识别到清晰语音。可回放、重录或手动输入。')
    if(alive.current)append(text,speechInfo(text,seconds,pauses))
  }catch{setErr('转写失败，可以听回放后手动输入。')}
  finally{if(alive.current){locked(false);setStage('idle')}}
 }
 return <div className="voice">
  <div className="row wrapline">
   <button className="quiet" disabled={stage!=='idle'||disable} onClick={speak}>{talk?<VolumeX/>:<Volume2/>}{talk?'停止朗读':'朗读题目'}</button>
   {stage==='record'?<button className="stop" onClick={()=>rec.current.stop()}><Square/>停止并转写 · {elapsed} 秒</button>:
   <button className="link" disabled={asr!=='ready'||stage!=='idle'||disable} onClick={start}><Mic/>{stage==='ask'?'等待授权':stage==='busy'?'本机转写中…':asr==='ready'?(url?'再次录音':'语音回答'):'离线转写未就绪'}</button>}
   <small>仅本机 · 最长 2 分钟</small>
  </div>
  {url&&<audio ref={player} controls src={url} aria-label="回放本题录音"/>}
  {url&&<small>确认转写内容后再提交。再次录音会追加文字，替换回放和语音统计。换题后清除录音。</small>}
  {err&&<p role="alert">{err}</p>}
 </div>
}
