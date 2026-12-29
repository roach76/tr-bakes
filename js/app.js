const $=i=>document.getElementById(i);
let unit='C';
const byId=Object.fromEntries(bakes.map(b=>[b.id,b]));
const recipeList=bakes.filter(b=>b.ingredients);
const el=(t,x)=>Object.assign(document.createElement(t),{textContent:x||''});

// ---- what this device remembers (ticks and settings) ----
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const ticks=new Set(load('trb-ticks',[]));
let showGrams=load('trb-grams',false);
const scales={};

// ---- scaled amounts and cup weights (extras, shown beside the source amounts) ----
const FR={'½':1/2,'¼':1/4,'¾':3/4,'⅓':1/3,'⅔':2/3,'⅛':1/8,'⅞':7/8};
const NUM='(?:\\d[\\d,]*(?:\\.\\d+)?[½¼¾⅓⅔⅛⅞]?|[½¼¾⅓⅔⅛⅞])';
const value=s=>{const f=FR[s.slice(-1)],n=f?s.slice(0,-1):s;return (n?+n.replace(/,/g,''):0)+(f||0)};
function amount(v){
 if(v>=20)return String(Math.round(v));
 const whole=Math.floor(v),steps=[[0,''],[1/16,'1/16'],[1/8,'⅛'],[1/4,'¼'],[1/3,'⅓'],[1/2,'½'],[2/3,'⅔'],[3/4,'¾'],[7/8,'⅞'],[1,'']];
 const [f,sign]=steps.reduce((a,c)=>Math.abs(v-whole-c[0])<Math.abs(v-whole-a[0])?c:a);
 const n=whole+(f===1?1:0);
 return sign?(n?n+(sign.includes('/')?' ':''):'')+sign:String(n);
}
// temperatures, percentages and sizes are not amounts, so they are left alone
const scaleText=(s,k)=>s.replace(new RegExp(NUM+'(?![\\d,.½¼¾⅓⅔⅛⅞]|(?:–'+NUM+')?\\s?(?:°|%|cm\\b|inch))','g'),m=>amount(value(m)*k))
 // keep "cup" and "egg" matching the new number
 .replace(/([\d½¼¾⅓⅔⅛⅞]+) (?:(cup)s?\b|(egg)s?(?= \+|,|$))/g,(m,n,cup,egg)=>n+' '+(cup||egg)+(value(n)>1?'s':''));
// grams per cup, from King Arthur Baking's ingredient weight chart; null means no figure used
const CUP=[[/evaporated|caster/,null],[/cake flour|bread flour|all-purpose flour/,120],[/wheat flour/,113],[/brown sugar/,213],[/powdered sugar/,113],[/sugar/,198],[/sour cream/,227],[/butter/,227],[/chocolate chips/,170],[/banana/,227],[/\boil\b/,198],[/milk|water/,227]];
function cupGrams(line,k){
 if(/\d\s?(g|ml)\b/i.test(line))return '';
 const m=line.match(new RegExp('('+NUM+')(?:–('+NUM+'))? cups? (.*)'));
 const hit=m&&CUP.find(c=>c[0].test(m[3]));
 if(!hit||!hit[1])return '';
 return '≈ '+[m[1],m[2]].filter(Boolean).map(x=>Math.round(value(x)*k*hit[1])).join('–')+' g';
}
function extraFor(line,k){
 const scaled=k===1?'':scaleText(line,k),out=[];
 if(scaled&&scaled!==line)out.push('×'+amount(k)+': '+scaled);
 if(showGrams){const g=cupGrams(line,k);if(g)out.push(g)}
 return out.join(' · ');
}

// ---- converter ----
for(const [key,label] of [...cats,['other','Other']]){const g=document.createElement('optgroup');g.label=label;g.append(...bakes.filter(b=>b.cat===key).map(b=>new Option(b.name,b.id)));$('item').append(g)}
$('item').value=bakes[0].id;
const current=()=>byId[$('item').value];
function setFlavours(){const f=current().addOns;$('flwrap').hidden=!f;
 $('flavour').replaceChildren(...['Plain',...(f||[]).map(x=>x[0])].map((n,i)=>new Option(n,i)));$('flavour').value='0'}
const chosen=()=>(current().addOns||[])[$('flavour').value-1];
const toF=c=>Math.round((c*9/5+32)/5)*5;
// preset [top, bottom] for the chosen item in the given unit
function preset(u){const b=current();return [b.top,b.bottom].map(v=>u==='F'?b.fahrenheit||toF(v):v)}
function fill(){setFlavours();[$('top').value,$('bot').value]=preset(unit);calc()}
function calc(){
 const t=parseFloat($('top').value),b=parseFloat($('bot').value),F=unit==='F';
 const lo=F?120:50,hi=F?570:300;
 const ok=[t,b].every(x=>x>=lo&&x<=hi);
 const r=x=>Math.round(x/5)*5+'°'+unit;
 const it=current(),size=$('size').value,cuts=+$('pan').value+(size==='l');
 const w=it.bottomWeight||.5,delicate=!!it.fanSensitive;
 const avg=t*(1-w)+b*w-cuts*(F?15:10);
 $('mode').textContent=delicate?'Set your oven, fan OFF, to':'Set your fan oven to';
 $('altl').textContent=delicate?'If the fan can’t be switched off':'Without fan';
 const stated=it.sourceFan,asPreset=preset(unit).every((v,n)=>v===[t,b][n]);
 const fanTemp=stated&&asPreset?stated[F?1:0]-cuts*(F?15:10):avg-(F?25:20);
 $('fan').textContent=ok?r(delicate?avg:fanTemp):'–';
 $('conv').textContent=ok?r(delicate?fanTemp:avg):'–';
 const k={s:.8,m:1,l:1.25}[size];
 $('time').textContent=it.min?(it.min===it.max?Math.round(it.min*k):Math.round(it.min*k)+'–'+Math.round(it.max*k))+' min':'Follow recipe';
 $('why').textContent=ok?[delicate?'Delicate bake: no-fan figure shown first.':'',w>.5?'Bottom heat counts for 65% for this bake.':'',stated&&asPreset?'Fan figure is the one the source gives.':'',cuts?'Includes '+cuts*(F?15:10)+'°'+unit+' reduction for pan or size.':''].filter(Boolean).join(' '):'';
 let tips=[];
 if(!ok)tips=['Enter both temperatures between '+lo+' and '+hi+'°'+unit+'.'];
 else{
  const d=t-b,big=F?35:20,huge=F?70:40;
  if(d>=big)tips.push('Recipe favours top heat: place the tray one rack higher.');
  else if(d<=-big)tips.push('Recipe favours bottom heat: place the tray one rack lower.');
  else tips.push('Use the middle rack.');
  if(Math.abs(d)>=huge)tips.push('The gap is large, so one temperature may not match the result. Watch the top and base closely.');
  tips.push(it.tip);
  if(it.twoTemps)tips.unshift('This source uses '+it.twoTemps+'. Follow the “Source oven” line in the recipe.');
  const fl=chosen();
  if(fl){tips.unshift(fl[0]+': '+fl[1]);if(/cheese|cheddar|parmesan|feta|sugar/i.test(fl[1]))tips.push('Cheese and sugar brown faster, so check early.')}
  if($('pan').selectedIndex===3)tips.push('Aluminium heats quickly and evenly: no temperature cut, but check the base a few minutes early. Pick the dark option if yours is dark or anodised.');
  if(delicate)tips.unshift('This bake is sensitive to fan air, so switch the fan off if you can.');
  if(it.min)tips.push('Start checking '+(it.min<=20?'2–3':'5')+' minutes before the shorter time.');
  if(!it.noFoil)tips.push('If the top browns too fast, cover loosely with foil.');
 }
 drawRecipes();drawTrending();applyFilter();
 $('tips').replaceChildren(...tips.map(x=>el('li',x)));
 showMine();
}

// ---- recipe cards ----
let cardEls={},trendEls={};
const cards=()=>Object.values(cardEls);
const allCards=()=>[...cards(),...Object.values(trendEls)];
const setHash=h=>history.replaceState(null,'',h?'#'+h:location.pathname+location.search);
function opened(d,id){
 if(!d.open){if(location.hash==='#'+id)setHash('');return}
 allCards().forEach(o=>{if(o!==d)o.open=false});
 setHash(id);
 if(byId[id]&&id!==$('item').value){$('item').value=id;fill()}
}
function tickable(tag,id,kind,lines){
 const list=el(tag);
 list.append(...lines.map((text,n)=>{
  const key=id+':'+kind+':'+n,li=el('li'),lab=el('label'),box=el('input');
  lab.className='tick';box.type='checkbox';box.checked=ticks.has(key);
  box.onchange=()=>{box.checked?ticks.add(key):ticks.delete(key);save('trb-ticks',[...ticks])};
  lab.append(box,el('span',text));li.append(lab);return li}));
 return list;
}
// ingredient list with its scaling controls
function ingredients(id,lines){
 const wrap=el('div'),out=el('div'),pick=el('select'),gl=el('label'),g=el('input'),note=el('p');
 wrap.className='ing';note.className='note';gl.className='tick';
 pick.setAttribute('aria-label','Scale amounts');
 pick.append(...[[.5,'Half'],[1,'Source amounts'],[1.5,'One and a half'],[2,'Double']].map(([v,n])=>new Option(n,v)));
 pick.value=scales[id]||1;g.type='checkbox';
 gl.append(g,el('span','Show cups in grams'));
 const draw=()=>{const k=+pick.value;g.checked=showGrams;
  const list=tickable('ul',id,'i',lines);
  list.children&&[...list.children].forEach((li,n)=>{const x=extraFor(lines[n],k);if(x){const s=el('span',x);s.className='extra';li.append(s)}});
  out.replaceChildren(list);
  note.textContent=k!==1||showGrams?'Scaled amounts and gram weights are mine, approximate and untested. Tin size and baking time may need changing.':''};
 pick.onchange=()=>{scales[id]=+pick.value;draw()};
 g.onchange=()=>{showGrams=g.checked;save('trb-grams',showGrams);allCards().forEach(c=>c.redraw())};
 wrap.append(pick,gl,note,out);draw();wrap.redraw=draw;return wrap;
}
function card(id,name,before,lines,steps,after){
 const d=el('details');d.dataset.id=id;d.id=id;d.ontoggle=()=>opened(d,id);
 const ing=ingredients(id,lines),method=el('div');d.redraw=ing.redraw;
 const drawSteps=()=>method.replaceChildren(tickable('ol',id,'s',steps));drawSteps();
 const bar=el('div'),copy=el('button','Copy link'),clear=el('button','Clear ticks');
 bar.className='tools';copy.type=clear.type='button';
 copy.onclick=()=>{const url=location.href.split('#')[0]+'#'+id;
  const fail=()=>{copy.textContent='Copy from the address bar';setHash(id)};
  navigator.clipboard?navigator.clipboard.writeText(url).then(()=>copy.textContent='Link copied',fail):fail()};
 clear.onclick=()=>{for(const k of [...ticks])if(k.startsWith(id+':'))ticks.delete(k);save('trb-ticks',[...ticks]);ing.redraw();drawSteps()};
 bar.append(copy,clear);
 d.append(el('summary',name),...before,el('h3','Ingredients'),ing,el('h3','Method'),method,...after,bar);
 return d;
}
const sourceLink=url=>{const a=el('a',url);a.href=url;a.target='_blank';a.rel='noopener';return a};
let drawn='';
function showMine(){
 cards().forEach(d=>{const m=d.querySelector('.mine'),on=d.dataset.id===$('item').value;m.hidden=!on;if(!on)return;
  const b=el('button','Change pan, size or temperatures');b.type='button';b.onclick=()=>$('conv-top').scrollIntoView({behavior:'smooth'});
  m.replaceChildren(el('p',$('mode').textContent),Object.assign(el('p',$('fan').textContent),{className:'big'}),el('p',$('altl').textContent+': '+$('conv').textContent+' · '+$('time').textContent),...(current().twoTemps?[el('p','One-temperature guide only: this source changes temperature partway, see “Source oven”.')]:[]),b)});
}
function drawRecipes(){
 if(unit===drawn)return;drawn=unit;
 const openId=cards().find(d=>d.open)?.dataset.id;
 cardEls={};
 $('recipes').replaceChildren(...cats.map(([key,label])=>{const g=el('section');g.dataset.cat=key;
  g.append(el('h2',label),...recipeList.filter(b=>b.cat===key).map(b=>{
   const mine=el('div');mine.className='mine';mine.hidden=true;
   const src=el('p','Source: '+b.site+' ('+b.rating+') ');src.append(sourceLink(b.url));
   const after=b.addOns?[el('h3','Optional add-ons (mine, not from the source)'),el('ul')]:[];
   if(b.addOns)after[1].append(...b.addOns.map(x=>el('li',x[0]+': '+x[1])));
   const d=card(b.id,b.name,[mine,el('p','Makes / tin: '+b.yield),el('p','Source oven: '+b.sourceOven),src],b.ingredients,b.steps,after);
   d.open=b.id===openId;
   return cardEls[b.id]=d}));
  return g}));
}
let trendUnit='';
function drawTrending(){
 if(trendUnit===unit)return;trendUnit=unit;
 const openId=Object.values(trendEls).find(d=>d.open)?.dataset.id;
 trendEls={};
 $('trending').replaceChildren(...trending.map(x=>{
  const temp=x.bake&&Math.round((unit==='F'?x.bake[0]*9/5+32:x.bake[0])/5)*5+'°'+unit;
  const t=x.bake?'Bake: fan '+temp+(x.bakeNote?' ('+x.bakeNote+')':'')+' for '+x.bake[1]+' min.':'No oven needed.';
  const src=el('p','Source: '+x.site+' ');src.append(sourceLink(x.url));
  const d=card(x.id,x.name,[el('p',x.why),el('p',t)],x.ingredients,x.steps,[src]);
  d.open=x.id===openId;
  return trendEls[x.id]=d}));
}

// ---- categories and search ----
let cat='all';
const chips=[['all','All'],...cats,['nooven','No oven'],['trend','Trending']];
const chipEls=chips.map(([k,label])=>{const b=el('button',label);b.type='button';b.onclick=()=>{cat=k;applyFilter()};return b});
$('chips').append(...chipEls);
const words=x=>[x.name,...x.ingredients,...(x.addOns||[]).map(a=>a[0])].join(' ').toLowerCase();
function applyFilter(){
 const q=($('search').value||'').toLowerCase().split(/\s+/).filter(Boolean);
 const found=x=>q.every(w=>words(x).includes(w));
 chipEls.forEach((b,n)=>b.setAttribute('aria-pressed',chips[n][0]===cat));
 const groups=[...$('recipes').children];
 groups.forEach(g=>{let any=false;
  for(const b of recipeList.filter(x=>x.cat===g.dataset.cat)){const show=found(b);cardEls[b.id].hidden=!show;any=any||show}
  g.hidden=!any||!(cat==='all'||cat===g.dataset.cat)});
 $('rcard').hidden=groups.every(g=>g.hidden);
 let trends=false;
 for(const x of trending){const show=(cat==='all'||cat==='trend'||cat===x.cat)&&found(x);trendEls[x.id].hidden=!show;trends=trends||show}
 $('tcard').hidden=!trends;
 $('nomatch').hidden=!($('rcard').hidden&&$('tcard').hidden);
 $('flournote').hidden=cat!=='noflour';
}

// ---- links, units, screen ----
function openFromHash(){
 const id=location.hash.slice(1),d=cardEls[id]||trendEls[id];
 if(!d)return;
 cat='all';$('search').value='';applyFilter();
 d.open=true;opened(d,id);d.scrollIntoView();
}
function setUnit(u){
 if(u===unit)return;
 const from=preset(unit),to=preset(u);
 ['top','bot'].forEach((id,n)=>{const v=parseFloat($(id).value);if(!isNaN(v))$(id).value=v===from[n]?to[n]:u==='F'?toF(v):Math.round((v-32)*5/9/5)*5});
 unit=u;$('uc').setAttribute('aria-pressed',u==='C');$('uf').setAttribute('aria-pressed',u==='F');calc();
}
// keeps the screen on while cooking, where the browser allows it
let lock=null;
async function keepAwake(){
 if(!$('wake').checked){await lock?.release();lock=null;return}
 try{lock=await navigator.wakeLock.request('screen')}catch{$('wake').checked=false}
}
$('wakewrap').hidden=!('wakeLock' in navigator);
$('wake').onchange=keepAwake;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&$('wake').checked)keepAwake()});

$('uc').onclick=()=>setUnit('C');$('uf').onclick=()=>setUnit('F');
document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const i=$(b.dataset.f);i.value=(parseFloat(i.value)||0)+ +b.dataset.d;calc()});
$('top').oninput=$('bot').oninput=$('pan').onchange=$('size').onchange=calc;
$('item').onchange=()=>{cat='all';$('search').value='';fill();allCards().forEach(d=>d.open=d.dataset.id===$('item').value)};$('flavour').onchange=calc;
$('search').oninput=applyFilter;
addEventListener('hashchange',openFromHash);
fill();openFromHash();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
