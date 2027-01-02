// Rest takes place between missions. Prices and payouts are in-game won.
career.cash??=100000
career.contacts??=[]
const won=value=>value.toLocaleString('ko-KR')+'원'
const gatePay=rank=>50000+rank*25000
const breaks=[
 {name:'집에서 낮잠',minutes:120,relief:55,price:0,scene:0,detail:'장비를 내려놓고 빗소리를 들으며 낮잠을 잡니다.'},
 {name:'호텔에서 휴식',minutes:120,relief:100,price:80000,scene:1,detail:'협회 제휴 호텔에서 치료를 받고 푹 쉽니다. 부상도 회복합니다.',heal:true},
 {name:'함께 쉬기',minutes:90,relief:45,price:0,scene:2,detail:'루프톱 카페에서 함께 시간을 보냅니다. 친밀도 +3'},
 {name:'잠깐 쉬기',minutes:60,relief:25,price:0,detail:'지금 있는 곳에서 숨을 고릅니다.'}
]
function clockAt(minute){
 return [Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function restBlock(option){
 if(career.minute+option.minutes>1380)return '23시 초과'
 if(career.cash<option.price)return '잔액 부족'
 if(!career.fatigue&&!(career.injured&&option.heal)&&option.scene!==2)return '피로 없음'
 return ''
}
function restArt(scene){
 return scene===undefined?'':`<div class="restScene scene${scene}" aria-hidden="true"></div>`
}
function restMenu(){
 show(`<section class="breaks"><div class="row"><h3>휴식</h3><strong>${won(career.cash)}</strong></div>
 <div class="row"><small>DAY ${career.day}　${timeLabel()}</small><small>${career.injured?'부상 · ':''}피로 ${career.fatigue} / 100</small></div>
 ${breaks.map((o,i)=>`<button class="pause" onclick="restDetails(${i})" ${restBlock(o)?'disabled':''}>${restArt(o.scene)}
 <span>${o.name}<small>${o.minutes}분 · 피로 −${o.relief}${i===1?' · 부상 회복':i===2?' · 친밀도 +3':''}</small></span>
 <em>${restBlock(o)||(o.price?won(o.price):'무료 〉')}</em></button>`).join('')}
 <button onclick="sleep()">집에서 취침 · 다음 날 07:00<small>무료 · 피로와 부상 회복 · 의뢰 유지</small></button>
 <small>게이트 공략 시 등급별로 50,000~200,000원을 받아요.</small></section>`)
 modal.scrollTop=0
}
function restDetails(i){
 const o=breaks[i]
 if(restBlock(o))return restMenu()
 const together=i===2
 const previous=career.contacts
 show(`${restArt(o.scene)}<h3>${o.name}</h3>
 <p>${o.detail}</p>
 <div class="restStats"><div class="row">시간<strong>${timeLabel()} → ${clockAt(career.minute+o.minutes)}</strong></div>
 <div class="row">피로<strong>${career.fatigue} → ${Math.max(0,career.fatigue-o.relief)}</strong></div>
 <div class="row">비용<strong>${o.price?won(o.price):'무료'}</strong></div></div>
 ${together?`<label>함께할 사람<select id="friend">${previous.map((c,j)=>`<option value="${j}">${esc(c.name)} · 친밀도 ${c.bond}</option>`).join('')}<option value="-1">새로운 사람</option></select></label>
 <input id="friendName" maxlength="16" placeholder="이름이나 별명을 입력하세요" aria-label="함께할 사람 이름">
 <small id="friendNotice">이름과 친밀도는 이 기기에 저장돼요.</small>
 <button onclick="takeBreak(2,0)" class="on">오늘 있었던 일 이야기하기</button><button onclick="takeBreak(2,1)">함께 야경 바라보기</button>`:`<button class="on" onclick="takeBreak(${i})">${o.price?won(o.price)+' 결제 후 ':''}휴식하기</button>`}
 <button onclick="restMenu()">다른 휴식 보기</button>`)
 if(together){
  const select=modal.querySelector('#friend')
  select.onchange=()=>{modal.querySelector('#friendName').hidden=select.value!=='-1'}
  select.onchange()
 }
 modal.scrollTop=0
}
function takeBreak(i,topic=0){
 const o=breaks[i]
 if(restBlock(o))return restMenu()
 let contact
 if(i===2){
  const chosen=career.contacts[modal.querySelector('#friend').value]
  const name=chosen?.name||modal.querySelector('#friendName').value.trim()
  if(!name||name===state.name){
   modal.querySelector('#friendNotice').textContent='본인과 다른 이름을 입력해 주세요.'
   return
  }
  contact=career.contacts.find(c=>c.name===name)||{name,bond:0}
 }
 if(!spend(o.minutes,0))return
 const before=career.fatigue,healed=o.heal&&career.injured
 career.cash-=o.price
 career.fatigue=Math.max(0,before-o.relief)
 if(o.heal)career.injured=false
 let line=['잠에서 깨니 창밖의 빗소리가 한결 잦아들었다.','따뜻한 물에 몸을 담그고 나니 어깨가 한결 가벼워졌다.','','가만히 눈을 감고 천천히 호흡을 가다듬었다.'][i]
 if(contact){
  if(!career.contacts.includes(contact))career.contacts.push(contact)
  const familiar=journal(contact).events.some(entry=>entry.kind==='휴식')
  remember(contact,'휴식',topic?'루프톱 카페에서 나란히 야경을 바라봤다.':'루프톱 카페에서 하루 동안 있었던 일을 이야기했다.',3)
  const reply=topic?(familiar?'“저번에 우리가 앉았던 자리, 기억나?”':'“여기서 보니 저 멀리 게이트도 별처럼 보이네.”'):(familiar?'“지난번에 해 준 얘기, 그 뒤로 어떻게 됐어?”':'“오늘 하루는 어땠어? 천천히 얘기해 봐.”')
  line='<strong>'+esc(contact.name)+'</strong><br>'+reply+'<br>친밀도 +3 · 누적 '+contact.bond
 }
 page('hub')
 show(`${restArt(o.scene)}<h3>${o.name} 완료</h3><p>${line}</p>${contact?`<button class="on" onclick="chat('휴식',career.contacts[${career.contacts.indexOf(contact)}])">이야기 이어가기</button>`:''}<strong>${timeLabel()}　피로 ${before} → ${career.fatigue}${healed?' · 부상 회복':''}</strong>${o.price?'<p>잔액 '+won(career.cash)+'</p>':''}`)
 modal.scrollTop=0
}
