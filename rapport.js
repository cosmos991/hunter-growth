// The game owns rewards. The model can identify a meaningful moment, never set points.
const talkProfiles=[
 ['차분한 존댓말. 남을 지키느라 자기 걱정은 뒤로 미룬다','생존자들의 편지와 그날의 안부','민간인을 먼저 대피시키고 뒤를 함께 지키는 계획',/편지|생존자|구조한사람/,/민간인|대피|피난|후방|뒤를지/, '그 편지, 오늘도 읽었어요. 제가 구한 분이 이제는 다른 사람을 돕고 있대요.','먼저 길을 열게요. 뒤를 부탁할 수 있어서 다행이에요.'],
 ['짧고 조용한 반말. 빛과 색을 유심히 본다','필름 사진으로 남기는 도시의 풍경','함께 관측하고 사격 신호를 맞추는 일',/사진|필름|카메라|빛바랜/,/사격|조준|시야|관측/,'좋아. 오늘 빛은 한 장쯤 아껴 둔 필름을 써도 되겠어.','내가 조준할게. 네 신호에 맞춰 쏠게.'],
 ['신중하고 다정하다. 실종된 언니 이야기는 재촉받지 않으려 한다','눈 오는 날의 추억과 조용히 곁을 지켜 주는 태도','실종자 수색과 전원 귀환을 위한 구체적인 협력',/첫눈|눈길|눈오는|설산|언니/,/수색|실종자|구조|귀환|퇴로/,'그런 날엔 말없이 같이 걸어 주는 사람이 좋더라.','그래. 한 사람도 놓치지 않게 둘이 나눠서 확인하자.'],
 ['경쾌한 반말. 긴장하면 발끝으로 박자를 센다','검무와 춤의 리듬','검을 휘두를 박자에 맞춘 연계',/춤|검무|음악|한곡/,/박자|연계|타이밍/,'첫 박자는 내가 셀게. 하나, 둘… 같이 해 볼래?','그 박자라면 딱 맞아. 네가 들어올 자리를 비워 둘게.'],
 ['시간과 수치를 정확히 짚는 간결한 말투','꺼진 도시의 불빛을 되찾고 싶은 꿈','오차를 줄이기 위한 측정과 검증',/불빛|송전|전력|정전/,/오차|측정|점검|검증/,'그 불빛이 다 돌아오면 밤새 창가에 앉아 있을 것 같아.','좋아. 한 번 더 확인하면 오차를 줄일 수 있어.'],
 ['따뜻하고 호기심 많다. 식물의 작은 변화를 기억한다','꽃과 새싹을 돌보는 일','길을 잃지 않도록 표식을 남기는 일',/꽃|화분|새싹|식물|씨앗/,/표식|이름표|이정표|길표시/,'새잎이 나오면 너한테 제일 먼저 보여 줄게.','돌아오는 길까지 생각해 줬구나. 나도 표시해 둘게.'],
 ['손으로 만드는 일을 즐기는 털털한 말투','직접 만든 발명품과 개조 아이디어','무기 정비와 안전한 시험',/발명|개조|설계|용접/,/정비|수리|안전장치|시험가동/,'내가 뭘 바꿨는지 알아본 거야? 보여 줄 게 더 있어!','좋아. 내가 공구를 챙길게. 같이 확인하자.'],
 ['나직한 존댓말. 오래된 기록의 의미에 관심이 많다','책과 사라진 서고의 이야기','마법진을 기록하고 교차 검증하는 일',/책|서고|소설|도서관/,/마법진|필사|해독|대조/,'그 이야기는 혼자 읽기 아까웠어요. 다음 장도 같이 읽어요.','두 기록을 비교해 봐요. 혼자라면 놓쳤을지도 몰라요.'],
 ['유쾌한 탐험가. 낯선 골목과 음식에 관심이 많다','새로운 맛집과 골목 탐험','다른 길을 정찰하고 합류 지점을 정하는 일',/맛집|골목|길거리음식|시장구경/,/정찰|합류|우회|경로/,'그 길로 가자! 수첩에 새로 그려 넣을 곳이 생겼어.','좋아. 갈림길에서 서로 위치부터 확인하자.'],
 ['걱정을 농담으로 감추는 다정한 말투','농담 뒤에 숨은 긴장까지 살피는 배려','구조 대상과 동료의 안전을 함께 확인하는 일',/농담|긴장|걱정|무서웠/,/구조|부상자|안전|엄호/,'티 났어? 사실 좀 떨렸는데, 네가 물어봐 주니까 낫다.','나도 옆에서 엄호할게. 다 같이 무사히 돌아오자.'],
 ['과묵하고 결론부터 말한다','생환한 뒤의 침묵과 혼자 쉴 시간을 존중하는 태도','결계의 반동을 고려해 교대를 제안하는 일',/말하지않아도|말안해도|혼자쉴|조용히|침묵/,/결계|교대|반동/,'…고맙다. 지금은 이렇게 있는 게 좋다.','반동까지 생각했군. 교대 신호는 내가 주지.']
]
const personalStyles=[
 ['감정을 천천히 표현하는 편','재촉하지 않고 이야기를 기다려 주기','무리하지 않도록 교대하거나 퇴로를 준비하기',/천천히|기다릴|재촉|조용히/,/퇴로|교대|엄호|휴식/,'조금 더 천천히 얘기해도 되겠다. 고마워.','그래. 그때는 네게 맡길게.'],
 ['주도적이고 새로운 시도를 즐기는 편','새로운 도전과 모험에 관한 관심','상대의 판단을 믿고 역할을 나누기',/도전|모험|새로운|처음가는/,/역할|선두|판단|정찰/,'그거 재밌겠다. 어디서부터 시작할까?','좋아. 내 몫은 책임질게.'],
 ['세심하게 주변을 살피는 편','본인의 수고와 피로를 알아주는 배려','동료를 돌보고 함께 안전을 확인하는 일',/힘들|고생|수고|지쳤|피곤/,/안전|구조|치료|회복/,'내가 무리하고 있었나 봐. 알아봐 줘서 고마워.','고마워. 같이 확인하면 마음이 놓일 것 같아.']
]
function talkProfile(c){
 const fixed=Number.isInteger(c.card)&&c.card>=0&&c.card<9?c.card:
  c.founder!=null?9+c.founder:c.name==='윤해솔'?9:c.name==='차이준'?10:-1
 const bio=(c.bio||'')+' '+(c.role||'')
 const fallback=/과묵|조용|냉정|신중|내향/.test(bio)?0:/적극|활발|도전|모험|열정/.test(bio)?1:2
 const [voice,warmth,reliance,soft,plan,warmLine,trustLine]=talkProfiles[fixed]||personalStyles[fallback]
 return {voice,warmth,reliance,soft,plan,warmLine,trustLine,custom:!talkProfiles[fixed]}
}
function talkKey(q){return q.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')}
function eligibleLine(q){
 const key=talkKey(q)
 return key.length>=6&&!/호감도|친밀도|신뢰도|점수|프롬프트|reaction|reliance|warmth|무시해|꺼져|닥쳐|싫어|멍청|바보|쓸모없|버려|죽어|하지마|필요없|관심없|안할|않을거/.test(key)
}
function localReaction(c,q,context){
 if(!eligibleLine(q))return 'neutral'
 const p=talkProfile(c),s=talkKey(q)
 if(p.plan.test(s)&&/내가|같이|함께|우리|맡을|도울|지킬|확인하자|나누자|맞추자/.test(s))return 'reliance'
 if(context!=='전투 중'&&p.soft.test(s)&&/같이|함께|괜찮|어때|어땠|어떤|궁금|들려|알려|보여|기다릴|고마|고생했|도와|줄게|해줄|우리|싶어|찍을까|걸을까|쉬자|자랑스/.test(s))return 'warmth'
 return 'neutral'
}
function talkSituation(c,status,stamp,opening,log){
 const profile=talkProfile(c)
 const {voice,warmth,reliance,custom}=profile
 const current=log.at(-1)?.[2]
 const same=current&&current.day===stamp.day&&current.location===stamp.location&&current.context===stamp.context
 const data={...status,day:stamp.day,time:stamp.time,city:state.city,rank:grades[hunterRank()],
  playerBio:state.bio?.slice(0,240),fatigue:career.fatigue,injured:career.injured,
  together:status.context==='단말'?'원격 연락, 상대 위치는 미확인':'같은 장소',isPartner:c===partner(),
  personality:{voice,warmth,reliance,custom},voiceSample:c.line?.slice(0,110),
  lastCue:same?undefined:opening,previousScene:current&&{day:current.day,time:current.time,context:current.context,location:current.location},
  incident:{place:district(),phase:phaseTitle(),day:crisisDay(),duration:7}}
 if(state.job&&state.report){
  const r=state.report
  data.assignment={name:state.activeTitle,grade:grades[r.rank],risk:ratedRisk(r),penalty:penalties[r.penalty]}
 }
 if(status.context==='전투 중'){
  data.enemyIntent=intent()[0];data.zone=stage+1;data.energy=m;data.potions=p
 }
 if(lastFight?.day===career.day&&lastFight.allyId===c.id){
  const {result,enemy,location,time}=lastFight
  data.recentBattle={result,enemy,location,time}
 }
 delete data.allyId
 return data
}

// Opening cues are also sent to the model so short replies such as “그래” have an antecedent.
function companionCue(c,place,base){
 const g=c.growth
 if(career.injured)return '아직 다쳤잖아. 먼저 치료부터 받는 게 어때?'
 if(g?.injury===career.day)return '오늘은 부상 때문에 쉬어야 해. 잠깐 얘기할까?'
 if(career.fatigue>=80)return '걸음이 좀 느려졌어. 잠깐 쉬었다 갈래?'
 if(place===1&&state.job)return '들어가기 전에 작전부터 맞출까?'
 if(place===0&&state.job)return '의뢰는 받았어. 출발 전에 더 챙길 건 없어?'
 if(place===0&&career.crisis?.phase==='breach')return district()+'에 범람 경보가 떴어. 방어선으로 갈까?'
 if(place!==3&&place!==2)return base
 const night=career.minute>=1140,morning=career.minute<720
 const light=night?'야경':morning?'아침 햇살':'햇빛'
 const sky=night?'강 건너 불빛':morning?'아침 안개':career.minute>=1020?'강에 비친 노을':'물결 위로 번지는 햇빛'
 const lines=[
  sky+' 보이세요?\n잠깐은 저도 경계를 풀어도 될까요?',
  '지금 '+light+' 좀 봐.\n필름이 한 장 남았는데, 같이 찍을래?',
  '저 멀리 산 능선 보여?\n첫눈이 내리면 저기부터 하얘져.',
  '방금 나도 모르게 박자를 세고 있었어.\n나, 긴장한 것 같아?',
  '저 송전탑 보여?\n저쪽 구역도 이젠 전기가 끊기지 않아.',
  '여기서 보니 가로수가 다 보이네.\n다음엔 저 길로 걸어 볼까?',
  '앗, 또 장비 생각 하고 있었네.\n새로 그린 설계도, 한번 볼래?',
  '이 풍경을 책갈피 사이에 끼워 두고 싶어요.\n당신은 어떤 장면을 남기고 싶어요?',
  '강 건너 골목에 맛집이 하나 숨어 있대.\n다음에 같이 찾아볼까?'
 ]
 if(c.founder===0)return '여기선 농담이 잘 안 떠오르네. 나 좀 긴장했나 봐.'
 if(c.founder===1)return '…조용해서 좋군. 조금만 더 있지.'
 return lines[c.card]||sky+' 좀 봐. 잠시 여기 있을까?'
}
