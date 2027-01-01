// Only stable references go into the story save. Object URLs last one page.
const portraitFiles=new Map()
function originalStore(mode,run){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('hunterPortraits',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('images')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result
   try{
    const tx=db.transaction('images',mode)
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
    run(tx.objectStore('images'))
   }catch(error){reject(error)}
   finally{db.close()}
  }
 })
}
function mountPortrait(id,{file,thumb}){
 const url=URL.createObjectURL(file)
 portraitFiles.set(id,{url,thumbnail:URL.createObjectURL(thumb)})
}
async function loadPortraits(){
 const refs=Object.values(customArt).filter(a=>a?.originalId)
 if(!refs.length)return
 try{
  await originalStore('readonly',store=>{
   for(const {originalId:id} of refs){
    const req=store.get([storyId,id])
    req.onsuccess=()=>{if(req.result)mountPortrait(id,req.result)}
   }
  })
 }catch(error){console.warn(error)}
 if(refs.some(a=>!portraitFiles.has(a.originalId)))slot.textContent+=' · 일부 원본을 불러오지 못했어요'
}
async function portraitData(file){
 if(!file?.size)return null
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPG, WebP 파일을 선택하세요.')
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,360/image.width,640/image.height)
 canvas.width=Math.max(1,Math.round(image.width*scale))
 canvas.height=Math.max(1,Math.round(image.height*scale))
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 image.close()
 const thumb=await new Promise(done=>canvas.toBlob(done,'image/webp',.92))
 const originalId=crypto.randomUUID(),record={file,thumb:thumb||file}
 if(!devMode)await originalStore('readwrite',store=>store.put(record,[storyId,originalId]))
 mountPortrait(originalId,record)
 return {originalId}
}
async function releasePortrait(ref){
 const id=ref?.originalId
 if(!id)return
 const entry=portraitFiles.get(id)
 if(entry){
  URL.revokeObjectURL(entry.url)
  URL.revokeObjectURL(entry.thumbnail)
  portraitFiles.delete(id)
 }
 if(!devMode)await originalStore('readwrite',store=>store.delete([storyId,id])).catch(console.warn)
}
function eraseOriginals(id){
 return originalStore('readwrite',store=>store.delete(IDBKeyRange.bound([id],[id,[]]))).catch(console.warn)
}
