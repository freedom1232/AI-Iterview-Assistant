// This test only submits fictional prompts to the local service, never to a remote endpoint.
import {writeFileSync} from 'node:fs'
const url='http://127.0.0.1:4185'
const cases=[
 ['我访谈了八名同学，发现政策条目分散。','需求来源','访谈|同学|政策|分散|用户'],
 ['我们选了八个测试样本。修正规则以后，通过率从7/8变成8/8。','评测可信度','规则|样本|测试|评测|误判|通过'],
 ['项目中我用 SQL 查出活跃用户下降。','统计口径','活跃|SQL|用户|下降|数据'],
 ['我负责前端缓存，首屏加载变快了。','技术取舍','缓存|首屏|加载|前端|速度'],
 ['我主导了一次活动，大家的反响不错。','效果验证','活动|反响|反馈|效果|评价'],
 ['同伴和我在交付日期上有分歧，我推动了两次沟通。','团队协作','同伴|交付|沟通|分歧|日期|冲突'],
 ['我从问卷里发现用户偏好简化操作。','样本代表性','简化|问卷|操作|用户|样本'],
 ['我们放弃了个性化推荐功能，改进了搜索。','优先级','推荐|搜索|个性化|放弃|权衡'],
 ['为了提高可读性，我调整了界面的字号和配色。','验证方法','界面|可读|配色|字号|设计|阅读'],
 ['我用检索增强生成减少政策问答里的幻觉。','失败样本','幻觉|问答|检索|生成|政策|回答']
]
const results=[]
for(const [answer,focus,topic] of cases)for(const task of ['question','review']){
 const res=await fetch(url+'/api/coach',{method:'POST',headers:{'Origin':url,'X-OfferPilot':'local','Content-Type':'application/json'},
 body:JSON.stringify({role:'AI 产品实习生',style:'业务面试官 · 标准',task,question:'请介绍你在这个项目里的贡献。',answer,focus})})
 const data=await res.json()
 const text=data.text||''
 const used=res.ok&&!(task==='review'&&/我(们|的|负责|通过|整理|参与|详细|在|使用|把|提出|对|进行|是|做)/.test(text))
 results.push({task,focus,answer,status:res.status,used,topic:used&&new RegExp(topic,'i').test(text),...data})
}
for(const task of ['question','review']){
 const rows=results.filter(v=>v.task===task)
 console.log(task,rows.filter(x=>x.used).length,'accepted, topic matches',rows.filter(x=>x.topic).length)
}
writeFileSync('test/evaluation.json',JSON.stringify(results,null,2)+'\n')
