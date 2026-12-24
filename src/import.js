export async function parseFile(file) {
  if (!file || file.size > 5*1024*1024) throw Error('文件需小于 5 MB，也可以直接粘贴项目经历。')
  const ext = file.name.split('.').pop().toLowerCase()
  let text = ''
  if (ext==='txt') text = await file.text()
  else if (ext==='docx') {
    const {unzipSync,strFromU8} = await import('fflate')
    const xml = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: f => f.name==='word/document.xml' && f.originalSize < 8e6
    })['word/document.xml']
    if(!xml) throw Error('未找到 Word 正文，请粘贴简历文本。')
    const dom = new DOMParser().parseFromString(strFromU8(xml),'application/xml')
    const tags = (root,name)=>Array.from(root.getElementsByTagNameNS('*',name))
    text=tags(dom,'p').map(p=>tags(p,'t').map(t=>t.textContent).join('')).join('\n')
  } else if (ext==='pdf') {
    const pdf = await import('pdfjs-dist')
    pdf.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
    const task = pdf.getDocument({data:await file.arrayBuffer(), isEvalSupported:false})
    try {
      const doc = await task.promise
      if(doc.numPages>15) throw Error('请使用 15 页以内的简历。')
      for(let i=1;i<=doc.numPages;i++){
        const page=await doc.getPage(i)
        text+=(await page.getTextContent()).items.map(t=>(t.str||'')+(t.hasEOL?'\n':'')).join('')+'\n'
      }
    } finally { await task.destroy() }
  } else throw Error('请上传 PDF、DOCX 或 TXT 文件。')
  if(!text.trim()) throw Error('没有识别到文字。扫描件请改用粘贴文本。')
  if(text.length>18000) throw Error('正文超过 18000 字，请只粘贴需要练习的经历。')
  return text.trim()
}
