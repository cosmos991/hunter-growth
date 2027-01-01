importScripts('anime-lbp.js','track.js?v=game2')
const clamp=x=>Math.max(0,Math.min(1,x))
onmessage=async({data:{file,id}})=>{
 try{
  const image=await createImageBitmap(file)
  const c=new OffscreenCanvas(image.width,image.height)
  c.getContext('2d').drawImage(image,0,0);image.close()
  postMessage({id,result:estimate(c,-1)})
 }catch{postMessage({id,result:null})}
}
