// The original story keeps its existing keys. Other stories use independent namespaces.
const storyFields=['riftStory','riftBattle','hunterXP','riftLooks','riftPortraits','riftDrafts']
const storyIndex=()=>JSON.parse(localStorage.riftLibrary||'null')||{active:'original',items:[{id:'original',title:'첫 번째 이야기'}]}
const storyId=storyIndex().active
const storyKey=(id,key)=>id==='original'?key:'story.'+id+'.'+key
// A dev page takes a read-only snapshot, then writes only to this tab's memory.
const devMode=typeof location!=='undefined'&&new URLSearchParams(location.search).get('dev')==='1'
const sandbox=devMode?Object.fromEntries(storyFields.map(k=>[k,k==='riftBattle'?null:localStorage.getItem(storyKey(storyId,k))])):null
const storyStorage={
 removeItem(key){if(devMode){sandbox[key]=null;return}localStorage.removeItem(storyKey(storyId,key))}
}
for(const field of storyFields)Object.defineProperty(storyStorage,field,{
 get(){return devMode?sandbox[field]:localStorage.getItem(storyKey(storyId,field))},
 set(value){
  if(devMode){sandbox[field]=value;return}
  if(storyIndex().items.some(it=>it.id===storyId))localStorage.setItem(storyKey(storyId,field),value)
 }
})
function stories(){
 if(devMode)return toggleDeveloper()
 const {items}=storyIndex()
 show(`<section class="library"><h3>내 이야기</h3>
 <small>이 브라우저에 저장돼요. AI 설정과 사용량은 모든 이야기에서 공유합니다.</small>
 <button class="on" onclick="storyName()">＋ 새 이야기</button>
 ${items.map(({id,title},i)=>{
  const read=key=>JSON.parse(localStorage.getItem(storyKey(id,key))||'null')
  const s=read('riftStory'),combat=read('riftBattle')
  return `<article><small>${id===storyId?'진행 중 · ':''}${combat?'전투 '+combat.t+'턴':s?.page==='hub'?'DAY '+(s.career?.day||1)+' · 공략 '+s.clears+'회':'시작 준비'}</small>
  <h3>${esc(title)}</h3><p>${esc(s?.name||'미등록 헌터')} · ${esc(s?.city||'도시 미설정')}</p>
  <button onclick="changeStory(${i})">${id===storyId?'계속하기':'이야기 열기'}</button>
  <div class="row"><button onclick="storyName(${i})">이름 변경</button><button onclick="confirmStory(${i},false)">초기화</button><button onclick="confirmStory(${i},true)">삭제</button></div></article>`
 }).join('')}</section>`)
 modal.scrollTop=0
}
function saveLibrary(data){
 if(devMode)return false
 try{localStorage.riftLibrary=JSON.stringify(data);return true}
 catch{show('브라우저 저장 공간을 확인해 주세요.');return false}
}
function storyName(i){
 const data=storyIndex()
 show(`<form id="nameStory"><h3>${i==null?'새 이야기':'이름 변경'}</h3><label>이야기 제목<input maxlength="30" required value="${esc(data.items[i]?.title||'')}" placeholder="예술의 도시, 첫 번째 균열"></label><button class="on">${i==null?'새 이야기 시작':'저장'}</button></form><button onclick="stories()">목록으로</button>`)
 modal.querySelector('form').onsubmit=ev=>{
  ev.preventDefault()
  const title=ev.target.querySelector('input').value.trim()
  if(!title)return
  if(i!=null){data.items[i].title=title;if(saveLibrary(data)){titleScreen();stories()}return}
  data.active=crypto.randomUUID()
  data.items.push({id:data.active,title})
  if(saveLibrary(data))loadStory()
 }
}
function loadStory(){
 sessionStorage.enterStory=storyIndex().active
 location.reload()
}
function changeStory(i){
 const data=storyIndex()
 data.active=data.items[i].id
 if(saveLibrary(data))data.active===storyId?enterGame():loadStory()
}
function confirmStory(i,remove){
 const data=storyIndex(),item=data.items[i],oldId=item.id,label=remove?'삭제':'초기화'
 show(`<h3>이야기 ${label}</h3><strong>${esc(item.title)}</strong>
 <p>이 이야기의 세계관, 헌터, 동료, 대화, 장비, 숙련도와 전투 기록이 모두 사라져요. ${remove?'이야기도 목록에서 삭제돼요.':'제목은 남아요.'} 되돌릴 수 없어요.</p>
 <small>다른 이야기와 공통 AI 설정 및 사용량은 유지돼요.</small>
 <button onclick="stories()" autofocus>취소</button><button id="eraseStory">이 이야기만 ${label}</button>`)
 modal.querySelector('#eraseStory').onclick=async()=>{
  if(remove)data.items.splice(i,1)
  else item.id=crypto.randomUUID()
  if(!data.items.length)data.items.push({id:crypto.randomUUID(),title:'새 이야기'})
  if(!data.items.some(it=>it.id===data.active))data.active=remove?data.items[0].id:item.id
  if(!saveLibrary(data))return
  for(const key of storyFields)localStorage.removeItem(storyKey(oldId,key))
  await eraseOriginals(oldId)
  location.reload()
 }
}
// Invalidate open management forms if a different tab edits the library.
window.addEventListener('storage',event=>{
 if(event.key==='riftLibrary'&&(!storyIndex().items.some(it=>it.id===storyId)||document.querySelector('#modal[open] .library,#modal[open] #nameStory,#modal[open] #eraseStory')))location.reload()
})
