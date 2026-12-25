const $=s=>document.querySelector(s)
let a=0,i=Math.max(0,catalog.findIndex(([h])=>h[0]===location.hash.slice(1))),j=0
const T=(en,ar)=>a?ar:en
function add(el,tag,text){const item=document.createElement(tag);item.textContent=text;el.append(item);return item}
function button(el,txt,act,on){const b=add(el,'button',txt);b.onclick=act;b.setAttribute('aria-pressed',String(on));return b}
function move(k){i=k;j=0;history.replaceState(null,'','#'+catalog[i][0][0]);render();$('#stage').scrollIntoView({block:'nearest'})}
function render(){
 const [h,...rows]=catalog[i],name=h[0]
 document.documentElement.lang=T('en','ar');document.documentElement.dir=T('ltr','rtl')
 $('#language').textContent=T('العربية','English')
 $('h1').textContent=T('What are you working on?','ما التحدي الذي تعمل عليه؟')
 $('#intro').textContent=T('Choose a task to explore a six-step example with sample data.','اختر مهمة لاستكشاف مثال من ست خطوات ببيانات افتراضية.')
 for(const sel of ['#choices','#brand','#grid'])$(sel).replaceChildren()
 catalog.forEach(([r],k)=>{
 const preview=r[8].endsWith('vercel.app')
 const status=preview?T('In development','قيد التطوير'):T('Available','متاح')
 button($('#choices'),r[1+a],()=>{move(k);$('#choices').children[k].focus({preventScroll:true})},k===i)
 const line=add($('#grid'),'div','')
 button(line,r[0],()=>{move(k);$('#play').focus()},i===k);add(line,'span',r[3+a]);add(line,'small',status)
 if(k===i){$('#visit').textContent=preview?T('Preview site ↗','معاينة الموقع ↗'):T('Open product ↗','افتح التطبيق ↗');$('#visit').href='https://'+r[8];$('#purpose').textContent=r[5+a]+' · '+status}
 })
 const img=add($('#brand'),'img','');img.src='../e20e-family/mark-'+(i+1)+'.svg';img.alt=''
 add($('#brand'),'strong',name)
 $('#question').textContent=h[3+a]
 $('#play').textContent=T('▶ Watch in English','▶ شاهد بالإنجليزية')
 const bot=document.createElement('ea-companion');bot.setAttribute('character',name);bot.setAttribute('rotate','');bot.setAttribute('live','');bot.tabIndex=0;bot.setAttribute('aria-label',name+T(' · Use arrow keys to rotate',' · استخدم الأسهم للتدوير'))
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)bot.setAttribute('paused','')
 const still=add(bot,'img','');still.src='../family/'+name+'.webp';still.alt=name
 $('#cast').replaceChildren(bot)
 $('#case').textContent=T('Example','مثال افتراضي')+' · '+name
 $('#compare').textContent=T('Compare all seven tools','قارن الأدوات السبع')
 $('#partners').textContent=T('Strategic partners','الشركاء الاستراتيجيون')
 $('#steps').replaceChildren()
 rows.forEach((row,k)=>button($('#steps'),(k+1)+' · '+row[a],()=>{j=k;step()},k===j))
 $('#cinema').textContent=T('All films','كل الأفلام')
 step()
}
function step(){
 const row=catalog[i][j+1]
 for(const [k,b] of Array.from($('#steps').children).entries())b.setAttribute('aria-pressed',String(k===j))
 $('#answer').replaceChildren();add($('#answer'),'strong',row[a]);add($('#answer'),'p',row[2+a])
 $('#next').textContent=j===5?T('Start again','ابدأ مجددًا'):T('Next step','الخطوة التالية')
 $('ea-companion').setAttribute('pose',j===5?'wave':'study')
}
$('#language').onclick=()=>{a=1-a;render()}
$('#next').onclick=()=>{j=(j+1)%6;step()}
$('#play').onclick=()=>{
 const name=catalog[i][0][0],v=$('video')
 v.replaceChildren();v.src='../films/'+name+'.mp4';v.poster='../films/'+name+'.jpg'
 const track=add(v,'track','');track.kind='captions';track.srclang='en';track.label='English';track.src='../films/'+name+'.en.vtt';track.default=true
 $('dialog').showModal();v.play().catch(()=>{})
}
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclose=()=>$('video').pause()
render()
