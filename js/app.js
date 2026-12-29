const $=i=>document.getElementById(i);
let unit='C';
for(const [,label,list] of [...cats,['','Other',[14]]]){const g=document.createElement('optgroup');g.label=label;g.append(...list.map(i=>new Option(items[i][0],i)));$('item').append(g)}
$('item').value='0';
let cat='all';
const chips=[['all','All'],...cats.map(c=>[c[0],c[1]]),['nooven','No oven'],['trend','Trending']];
const chipEls=chips.map(([k,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{cat=k;applyFilter()};return b});
$('chips').append(...chipEls);
function applyFilter(){
 chipEls.forEach((b,n)=>b.setAttribute('aria-pressed',chips[n][0]===cat));
 const groups=[...$('recipes').children];
 groups.forEach((g,n)=>g.hidden=!(cat==='all'||cat===cats[n][0]));
 $('rcard').hidden=groups.every(g=>g.hidden);
 const t=[...$('trending').children];
 t.forEach((d,n)=>d.hidden=!(cat==='all'||cat==='trend'||cat===trendCat[n]));
 $('tcard').hidden=t.every(d=>d.hidden);
 $('flournote').hidden=cat!=='noflour';
}
function setFlavours(){const f=flavours[$('item').value];$('flwrap').hidden=!f;
 $('flavour').replaceChildren(...['Plain',...(f||[]).map(x=>x[0])].map((n,i)=>new Option(n,i)));$('flavour').value='0'}
const chosen=()=>(flavours[$('item').value]||[])[$('flavour').value-1];
const toF=c=>Math.round((c*9/5+32)/5)*5;
// preset [top, bottom] for the chosen item in the given unit
function preset(u){const i=$('item').value,x=items[i];return [x[1],x[2]].map(v=>u==='F'?presetF[i]||toF(v):v)}
function fill(){setFlavours();[$('top').value,$('bot').value]=preset(unit);calc()}
function calc(){
 const t=parseFloat($('top').value),b=parseFloat($('bot').value),F=unit==='F';
 const lo=F?120:50,hi=F?570:300;
 const ok=[t,b].every(x=>x>=lo&&x<=hi);
 const r=x=>Math.round(x/5)*5+'°'+unit;
 const it=items[$('item').value],size=$('size').value,cuts=+$('pan').value+(size==='l');
 const low=['9','11','16','17','18'].includes($('item').value),w=low?.65:.5,delicate=!!it[6];
 const avg=t*(1-w)+b*w-cuts*(F?15:10);
 $('mode').textContent=delicate?'Set your oven, fan OFF, to':'Set your fan oven to';
 $('altl').textContent=delicate?'If the fan can’t be switched off':'Without fan';
 const stated=sourceFan[$('item').value],asPreset=preset(unit).every((v,n)=>v===[t,b][n]);
 const fanTemp=stated&&asPreset?stated[F?1:0]-cuts*(F?15:10):avg-(F?25:20);
 $('fan').textContent=ok?r(delicate?avg:fanTemp):'–';
 $('conv').textContent=ok?r(delicate?fanTemp:avg):'–';
 const k={s:.8,m:1,l:1.25}[size];
 $('time').textContent=it[3]?(it[3]===it[4]?Math.round(it[3]*k):Math.round(it[3]*k)+'–'+Math.round(it[4]*k))+' min':'Follow recipe';
 $('why').textContent=ok?[delicate?'Delicate bake: no-fan figure shown first.':'',low?'Bottom heat counts for 65% for this bake.':'',stated&&asPreset?'Fan figure is the one the source gives.':'',cuts?'Includes '+cuts*(F?15:10)+'°'+unit+' reduction for pan or size.':''].filter(Boolean).join(' '):'';
 let tips=[];
 if(!ok)tips=['Enter both temperatures between '+lo+' and '+hi+'°'+unit+'.'];
 else{
  const d=t-b,big=F?35:20,huge=F?70:40;
  if(d>=big)tips.push('Recipe favours top heat: place the tray one rack higher.');
  else if(d<=-big)tips.push('Recipe favours bottom heat: place the tray one rack lower.');
  else tips.push('Use the middle rack.');
  if(Math.abs(d)>=huge)tips.push('The gap is large, so one temperature may not match the result. Watch the top and base closely.');
  tips.push(it[5]);
  const stage={4:'two temperatures: hotter for the first 5 minutes',8:'two temperatures: hotter for the first 10 minutes',11:'two temperatures: hotter while the oven preheats',18:'two temperatures: cooler for the second half',19:'two temperatures: cooler once uncovered',23:'two temperatures: preheat hotter, then this figure'}[$('item').value];
  if(stage)tips.unshift('This source uses '+stage+'. Follow the “Source oven” line in the recipe.');
  const fl=chosen();
  if(fl){tips.unshift(fl[0]+': '+fl[1]);if(/cheese|cheddar|parmesan|feta|sugar/i.test(fl[1]))tips.push('Cheese and sugar brown faster, so check early.')}
  if($('pan').selectedIndex===3)tips.push('Aluminium heats quickly and evenly: no temperature cut, but check the base a few minutes early. Pick the dark option if yours is dark or anodised.');
  if(it[6])tips.unshift('This bake is sensitive to fan air, so switch the fan off if you can.');
  if(it[3])tips.push('Start checking '+(it[3]<=20?'2–3':'5')+' minutes before the shorter time.');
  if(!['9','13'].includes($('item').value))tips.push('If the top browns too fast, cover loosely with foil.');
 }
 drawRecipes();drawTrending();applyFilter();
 $('tips').replaceChildren(...tips.map(x=>Object.assign(document.createElement('li'),{textContent:x})));
 showMine();
}
let drawn='';
const el=(t,x)=>Object.assign(document.createElement(t),{textContent:x||''});
const cards=()=>[...$('recipes').children].flatMap(g=>[...g.children].filter(x=>x.dataset&&x.dataset.i!==undefined));
function showMine(){
 cards().forEach(d=>{const m=d.querySelector('.mine'),on=String(d.dataset.i)===$('item').value;m.hidden=!on;if(!on)return;
  const stage=$('tips').textContent.includes('two temperatures');
  const b=document.createElement('button');b.type='button';b.textContent='Change pan, size or temperatures';b.onclick=()=>$('conv-top').scrollIntoView({behavior:'smooth'});
  const p=x=>Object.assign(document.createElement('p'),{textContent:x});
  m.replaceChildren(p($('mode').textContent),Object.assign(p($('fan').textContent),{className:'big'}),p($('altl').textContent+': '+$('conv').textContent+' · '+$('time').textContent),...(stage?[p('One-temperature guide only: this source changes temperature partway, see “Source oven”.')]:[]),b)});
}
function drawRecipes(){
 const key=unit;if(key===drawn)return;drawn=key;
 const openId=cards().find(d=>d.open)?.dataset.i;
 $('recipes').replaceChildren(...cats.map(([,label,ids])=>{const g=el('section');g.append(el('h2',label),...ids.map(i=>{
  const [prep,size,ing,steps,url,site,rating,oven]=recipes[i],it=items[i];
  const d=el('details');d.dataset.i=i;d.open=String(i)===String(openId);
  d.ontoggle=()=>{if(!d.open)return;cards().forEach(o=>{if(o!==d)o.open=false});if(String(i)!==$('item').value){$('item').value=i;fill()}};
  const mine=el('div');mine.className='mine';mine.hidden=true;
  const list=(tag,a)=>{const l=el(tag);l.append(...a.map(x=>el('li',x)));return l};
  const link=el('a',url);link.href=url;link.target='_blank';link.rel='noopener';
  const src=el('p','Source: '+site+' ('+rating+') ');src.append(link);
  d.append(el('summary',it[0]),mine,el('p','Makes / tin: '+size),el('p','Source oven: '+oven),src,
   el('h3','Ingredients'),list('ul',ing),el('h3','Method'),list('ol',steps));
  const fl=flavours[i];
  if(fl)d.append(el('h3','Optional add-ons (mine, not from the source)'),list('ul',fl.map(x=>x[0]+': '+x[1])));
  return d}));return g}));
}
let trendUnit='';
function drawTrending(){
 if(trendUnit===unit)return;trendUnit=unit;
 $('trending').replaceChildren(...trending.map(([name,why,bake,ing,steps,url,text])=>{
  const d=el('details'),list=(tag,a)=>{const l=el(tag);l.append(...a.map(x=>el('li',x)));return l};
  const link=el('a',url);link.href=url;link.target='_blank';link.rel='noopener';
  const src=el('p');src.append('Source: '+text+' ',link);
  const t=bake?'Bake: fan '+Math.round((unit==='F'?bake[0]*9/5+32:bake[0])/5)*5+'°'+unit+' for '+bake[1]+' min.':'No oven needed.';
  d.append(el('summary',name),el('p',why),el('p',t),el('h3','Ingredients'),list('ul',ing),el('h3','Method'),list('ol',steps),src);
  return d}));
}
function setUnit(u){
 if(u===unit)return;
 const from=preset(unit),to=preset(u);
 ['top','bot'].forEach((id,n)=>{const v=parseFloat($(id).value);if(!isNaN(v))$(id).value=v===from[n]?to[n]:u==='F'?toF(v):Math.round((v-32)*5/9/5)*5});
 unit=u;$('uc').setAttribute('aria-pressed',u==='C');$('uf').setAttribute('aria-pressed',u==='F');calc();
}
$('uc').onclick=()=>setUnit('C');$('uf').onclick=()=>setUnit('F');
document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const i=$(b.dataset.f);i.value=(parseFloat(i.value)||0)+ +b.dataset.d;calc()});
$('top').oninput=$('bot').oninput=$('pan').onchange=$('size').onchange=calc;
$('item').onchange=()=>{cat='all';fill();cards().forEach(d=>d.open=d.dataset.i==$('item').value)};$('flavour').onchange=calc;
fill();
