// Gameplay additions use the existing state, rules, and save mechanism.
function carriedPlain(){return String(S?.c?.equipment||'').split(/[\n、,，;；]+/).map(x=>x.trim()).filter(Boolean)}
const carriedFlags={'手機':'hasPhone','打火機':'hasLighter','手電筒':'hasFlashlight','書本':'hasBook','座椅布':'seatCloth','金屬椅架':'seatFrame','球棒':'bat','行李箱':'suitcase'};
function hasCarriedItem(name){return !!S&&(!!S.flags[carriedFlags[name]]||carriedPlain().includes(name))}
function throwableItems(){return [...new Set([...carriedPlain(),...Object.keys(carriedFlags).filter(hasCarriedItem)])]}
function consumeCarried(name){let f=carriedFlags[name];if(f&&S.flags[f]){S.flags[f]=false;if(name==='球棒')S.flags.batTaken=true;if(name==='座椅布')S.flags.seatRemoved=true;let light={手機:'phone',打火機:'lighter',手電筒:'flashlight'}[name];if(light&&S.flags.activeLight===light){S.flags.activeLight=null;S.flags.light=false}let scatter={手機:'phone',打火機:'lighter',手電筒:'flashlight',書本:'book'}[name];if(scatter&&S.scattered)S.scattered[scatter]=null;return}let a=carriedPlain(),i=a.indexOf(name);if(i>=0){a.splice(i,1);S.c.equipment=a.join('、')}}
const gameplayChoices=choices,gameplayAction=action;
choices=function(){if(!S||S.ending)return [];if(S.flags.outside){let a=[];if(canInvestigate('window_exterior'))a.push(['window_spot','仔細觀察後方（偵查）']);a.push(['window_return','返回車廂']);return a}let a=gameplayChoices(),hadLure=a.some(([id])=>id==='lure');a=a.filter(([id])=>id!=='lure');if(hadLure)for(let name of throwableItems())a.push(['throw_item:'+encodeURIComponent(name),'投擲「'+name+'」轉移注意力']);if(S.car>=3&&S.car<=6)a.push(['window_climb','爬出車窗觀察後方（偵查）']);if((S.car===4||S.flags.carry)&&!S.flags.attendantDead&&!S.flags.driverSecured&&hasCarriedItem('手銬'))a.push(['cuff_attendant','用手銬限制乘務員']);if(S.car===1&&S.flags.driverIntervening&&hasCarriedItem('手銬'))a.push(['driver_cuff','用手銬阻止乘務員']);if(S.car===4&&!S.flags.awake&&!S.flags.attendantDead&&!S.seen.first&&hasCarriedItem('急救包'))a.push(['first_aidkit','使用急救包（急救 +10）']);return a};
function exteriorSpot(){let ok=itemCheck('window_exterior','spot');if(ok){S.flags.mouthSeen=true;S.flags.rearDanger=true;add('黑色巨口正在吞噬列車');say('你探出車窗，終於看清黑暗：一張巨大的黑色血盆大口正緩慢啃食後方車廂。')}else say(canInvestigate('window_exterior')?'疾風與漆黑遮住視線，你暫時看不清後方。':'黑暗與疾風掩蓋了一切，你已無法再看清後方。');sceneCacheKey=''}
action=function(id){if(!S||S.ending)return;if(id==='window_climb'){if(S.car<3||S.car>6)return;S.windowCamera={...camera};S.flags.outside=true;camera={x:0,z:0,yaw:0,pitch:0};sceneCacheKey='';if(canInvestigate('window_exterior'))exteriorSpot();else say('你抓緊窗框探出車外，風聲掩蓋了一切。');return}if(id==='window_spot'){if(S.flags.outside&&canInvestigate('window_exterior'))exteriorSpot();return}if(id==='window_return'){if(!S.flags.outside)return;S.flags.outside=false;camera=S.windowCamera||{x:0,z:2.55,yaw:0,pitch:0};sceneCacheKey='';say('你抓住窗框，吃力地爬回車廂。');return}
if(id==='read_book'){if(!S.flags.hasBook)return;say('你翻開書本。這是一本破舊的列車旅行手記，紙頁受潮，字跡模糊。最後一頁寫著：「當窗外只剩黑暗，記得聆聽車廂深處的呼吸。」');return}
if(id==='cuff_attendant'||id==='driver_cuff'){if(!hasCarriedItem('手銬')||S.flags.attendantDead||S.flags.driverSecured)return;S.flags.driverSecured=true;S.flags.driverHeld=false;S.flags.driverIntervening=false;say('你用手銬限制乘務員的行動，將他安置在碰不到操作台的地方。他仍認為列車應該停下。');return}
if(id==='first_aidkit'){if(!hasCarriedItem('急救包')||S.flags.attendantDead||S.seen.first)return;let previous=check;check=function(skill,modifier=0){return previous(skill,modifier+(skill==='first'?10:0))};try{return gameplayAction('first')}finally{check=previous}}
if(id.startsWith('throw_item:')){let name;try{name=decodeURIComponent(id.slice(11))}catch{return}if(S.car!==2||!hasCarriedItem(name)||S.flags.monsterDefeated)return;consumeCarried(name);S.flags.passed=true;S.flags.alert=false;S.flags.chasing=false;S.flags.encounterActive=false;say('你將「'+name+'」遠遠扔向車廂另一頭。聲響吸引了怪物，你趁空檔通過車廂。');return}
return gameplayAction(id)};
Object.assign(choiceEnglish,{window_climb:'Climb outside and look back (Spot Hidden)',window_spot:'Examine the rear of the train (Spot Hidden)',window_return:'Return inside',cuff_attendant:'Restrain the attendant with handcuffs',driver_cuff:'Stop the attendant with handcuffs',first_aidkit:'Use first-aid kit (First Aid +10)'});

Object.assign(translations,{
'填寫姓名、選擇職業；可隨機擲骰或自行輸入屬性，並分配技能點數。':'Enter a name and occupation. Roll or enter attributes, then allocate skill points.',
'可隨機擲骰，也可以自行輸入及調整屬性。':'Roll random attributes or enter and adjust them yourself.',
'分配技能點數':'Allocate skill points','選擇職業技能並輸入增加的點數；個人興趣點數可用於任何技能。':'Select occupation skills and assign points. Personal interest points may be used for any skill.',
'職業技能':'Occupation skill','技能':'Skill','基礎':'Base','職業加點':'Occupation points','興趣加點':'Interest points','總值':'Total','車外':'Outside the train','手銬':'Handcuffs','急救包':'First-aid kit','筆記本':'Notebook',
'你翻開書本。這是一本破舊的列車旅行手記，紙頁受潮，字跡模糊。最後一頁寫著：「當窗外只剩黑暗，記得聆聽車廂深處的呼吸。」':'You open a worn train travel journal. Its damp pages are faded. The last page reads: “When only darkness remains outside, listen for the breathing deep within the train.”',
'你探出車窗，終於看清黑暗：一張巨大的黑色血盆大口正緩慢啃食後方車廂。':'Leaning out, you make out an enormous black maw slowly devouring the carriages behind you.',
'疾風與漆黑遮住視線，你暫時看不清後方。':'Wind and darkness obscure your view of the rear of the train.',
'黑暗與疾風掩蓋了一切，你已無法再看清後方。':'The darkness and rushing wind hide everything from view.',
'你抓緊窗框探出車外，風聲掩蓋了一切。':'You grip the window frame and lean outside. The wind drowns out everything.',
'你抓住窗框，吃力地爬回車廂。':'You grip the window frame and climb back inside.',
'你用手銬限制乘務員的行動，將他安置在碰不到操作台的地方。他仍認為列車應該停下。':'You restrain the attendant with handcuffs and move him away from the controls. He still believes the train should stop.'
});
const gameplayTranslateChoice=translateChoice;
translateChoice=function(id,label){if(gameLanguage==='en'&&id.startsWith('throw_item:'))return 'Throw '+translate(decodeURIComponent(id.slice(11)))+' to distract the monster';return gameplayTranslateChoice(id,label)};
