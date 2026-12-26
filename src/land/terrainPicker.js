// Isometric swatches for the terrain library.
const line=(d,stroke='#405444',width=1.2)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const peak=(x,y,h,c='#8293a2')=>`<path d="M${x-13} ${y}l13 -${h} 14 ${h} -14 5Z" fill="${c}"/><path d="M${x} ${y-h}v${h+5}l14 -5Z" fill="#243e50" opacity=".26"/>`;
const tree=(x,y,c='#41875d')=>`<path d="M${x} ${y}v-12" stroke="#815b43" stroke-width="2.5"/><ellipse cx="${x}" cy="${y-13}" rx="7" ry="6" fill="${c}"/><ellipse cx="${x-3}" cy="${y-16}" rx="4" ry="3.5" fill="#fff" opacity=".19"/>`;
const waves=(c='#e2f7f5')=>line('M30 35l8 3 8 -3m9 8 8 3 8 -3m-9 -13 8 3 8 -3',c,1.8);
const flower=(x,y,c)=>`<path d="M${x} ${y}v-6" stroke="#54845a" stroke-width="1.5"/><circle cx="${x}" cy="${y-7}" r="3.5" fill="${c}"/><circle cx="${x}" cy="${y-7}" r="1.3" fill="#f4d98a"/>`;
const crystal=(x,y,c)=>`<path d="M${x} ${y-19}l5 7 -2 12 -7 1 -2 -12Z" fill="${c}"/><path d="M${x} ${y-19}l1 19 3 0 2 -12Z" fill="#fff" opacity=".35"/>`;
function motif(id){
 switch(id){
 case 'grass':return line('M35 36l-3 -5m3 5 3 -6m13 14 -2 -5m2 5 3 -4m13 -8 -2 -5m2 5 3 -4','#578e48',1.8);
 case 'meadow':return flower(36,36,'#e991b1')+flower(52,44,'#b49be2')+flower(64,32,'#f6cb69')+flower(73,39,'#e991b1');
 case 'savanna':return tree(49,35,'#a1a54e')+line('M62 44l-2 -5m2 5 3 -6','#997b3d',1.8);
 case 'sand':return line('M27 34q10 -7 21 0t24 0m-35 8q10 -6 21 0t21 0','#ba9154',1.7);
 case 'canyon':return peak(43,37,17,'#bc7951')+peak(62,40,22,'#a85e42')+line('M34 31l16 3m4 -2 17 2','#e6ac76');
 case 'stone':return peak(42,37,19)+peak(62,40,25,'#a0aabc');
 case 'snow':return peak(43,37,21,'#dbe8f2')+peak(62,41,25,'#edf5fa')+line('M35 27l8 -11 8 11m2 -2 9 -9 8 10','#fff',2);
 case 'ice':return crystal(42,37,'#8ed8ed')+crystal(57,41,'#bcebf6')+crystal(70,35,'#70c0de');
 case 'crystal':return crystal(40,36,'#a897e9')+crystal(55,43,'#7965cd')+crystal(68,35,'#c0a8ed');
 case 'volcano':return peak(54,42,27,'#815052')+line('M54 15l-5 12 5 2 -6 10m9 -17 5 10 -3 4','#ff8641',2.5);
 case 'moss':return tree(40,34)+tree(61,42,'#568e4d')+tree(72,34,'#6c9e5a');
 case 'jungle':return tree(38,38,'#27834e')+tree(55,43,'#379b58')+tree(69,35,'#59a75a');
 case 'mushroom':return [ [39,36],[59,42],[69,33] ].map(([x,y])=>`<path d="M${x-2} ${y}v-9h4v9Z" fill="#ead1bd"/><path d="M${x-8} ${y-9}q8 -12 16 0Z" fill="#a66eb6"/><circle cx="${x-2}" cy="${y-13}" r="1.5" fill="#f0cbea"/>`).join('');
 case 'swamp':return waves('#b1cbb0')+line('M37 35v-9m0 5 -4 -5m32 14v-9m0 5 4 -5','#507e5b',2);
 case 'coral':return waves()+line('M44 35v-12m0 7 -6 -5m6 2 5 -6m15 19V28m0 7 -5 -4','#f29b84',2.6);
 default:return waves();
 }
}
export function terrainArt(t){
 return `<svg viewBox="0 0 108 66" aria-hidden="true" class="terrain-art">
 <path d="M12 31 54 48 96 31v8L54 57 12 39Z" fill="${t.soil}"/>
 <path d="M54 48 96 31v8L54 57Z" fill="#263b42" opacity=".24"/>
 <path d="M12 31 54 13 96 31 54 49Z" fill="${t.top}"/>
 <path d="M12 31 54 49 96 31" fill="none" stroke="${t.edge}" stroke-width="2"/>
 ${motif(t.id)}</svg>`;
}
const storageKey='world-land-picker-v2';
const normalize=s=>s.toLocaleLowerCase('en-US').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
export function mountTerrainPicker(types,onSelect){
 const $=id=>document.getElementById(id),byId=new Map(types.map(t=>[t.id,t]));
 let prefs={recent:[],pins:types.slice(0,5).map(t=>t.id)},selected='grass',tab='all',category='all';
 try{let saved=JSON.parse(localStorage.getItem(storageKey));if(saved){
 for(let k of ['recent','pins'])if(Array.isArray(saved[k]))prefs[k]=[...new Set(saved[k].filter(id=>byId.has(id)))].slice(0,k==='pins'?types.length:8);
 }}catch{}
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}};
 function choose(id,close=false){
 if(!byId.has(id))return;
 selected=id;prefs.recent=[id,...prefs.recent.filter(x=>x!==id)].slice(0,8);save();
 onSelect(byId.get(id));renderDock();if(close)$('palette-dialog').close();
 }
 function renderDock(){
 let t=byId.get(selected);
 $('current-terrain').innerHTML=terrainArt(t)+`<span><small>Selected terrain</small><strong></strong></span>`;
 $('current-terrain').querySelector('strong').textContent=t.name;
 $('current-terrain').title='Open terrain library';
 let pinned=prefs.pins.filter(id=>id!==selected);
 let quick=[...new Set([...pinned.slice(0,2),...prefs.recent,...pinned,...types.map(t=>t.id)])].filter(id=>id!==selected).slice(0,4);
 $('quick-terrain').replaceChildren();
 quick.forEach((id,i)=>{
 let item=byId.get(id),b=document.createElement('button');b.className='quick-tile';b.type='button';
 b.innerHTML=terrainArt(item)+`<span class="quick-key">${i+1}</span>`;
 b.title=item.name+' · Key '+(i+1);b.setAttribute('aria-label',b.title);b.onclick=()=>choose(id);$('quick-terrain').append(b);
 });
 }
 function renderLibrary(){
 const query=normalize($('terrain-search').value.trim()),list=$('palette-list');
 let items=types.filter(t=>(tab!=='recent'||prefs.recent.includes(t.id))&&(tab!=='pins'||prefs.pins.includes(t.id))&&
 (category==='all'||t.category===category)&&(!query||normalize(t.name+' '+t.category+' '+(t.description||'')).includes(query)));
 if(tab==='recent')items.sort((a,b)=>prefs.recent.indexOf(a.id)-prefs.recent.indexOf(b.id));
 if(tab==='pins')items.sort((a,b)=>prefs.pins.indexOf(a.id)-prefs.pins.indexOf(b.id));
 $('palette-result').textContent=items.length+(items.length===1?' terrain type':' terrain types');
 document.querySelectorAll('[data-picker-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.pickerTab===tab);b.setAttribute('aria-pressed',String(b.dataset.pickerTab===tab))});
 document.querySelectorAll('[data-category]').forEach(b=>{b.classList.toggle('active',b.dataset.category===category);b.setAttribute('aria-pressed',String(b.dataset.category===category))});
 list.replaceChildren();
 if(!items.length){let p=document.createElement('p');p.className='empty-picker';p.textContent='No matching terrain types.';list.append(p);return}
 for(let t of items){
 let card=document.createElement('div');card.className='terrain-card'+(t.id===selected?' selected':'');
 let b=document.createElement('button');b.className='terrain-choice';b.type='button';
 b.innerHTML=terrainArt(t);
 let name=document.createElement('strong');name.textContent=t.name;b.append(name);
 let sub=document.createElement('small');sub.textContent=t.category;b.append(sub);
 b.setAttribute('aria-pressed',String(t.id===selected));b.onclick=()=>choose(t.id,true);
 let pin=document.createElement('button');pin.className='pin-terrain';pin.type='button';
 let pinned=prefs.pins.includes(t.id);pin.textContent=pinned?'★':'☆';pin.title=pinned?'Unpin':'Pin terrain';
 pin.setAttribute('aria-label',pin.title+' '+t.name);pin.setAttribute('aria-pressed',String(pinned));
 pin.onclick=()=>{prefs.pins=pinned?prefs.pins.filter(id=>id!==t.id):[t.id,...prefs.pins];save();renderDock();renderLibrary()};
 card.append(b,pin);list.append(card);
 }
 }
 function renderCategories(){
 let row=$('picker-categories');row.replaceChildren();
 for(let cat of ['all',...new Set(types.map(t=>t.category))]){
 let b=document.createElement('button');b.type='button';b.dataset.category=cat;b.textContent=cat==='all'?'All types':cat;
 b.onclick=()=>{category=cat;renderLibrary()};row.append(b);
 }
 }
 function open(){
 tab='all';category='all';$('terrain-search').value='';renderCategories();renderLibrary();
 $('palette-dialog').showModal();$('terrain-search').focus();
 }
 $('open-palette').onclick=open;$('current-terrain').onclick=open;
 $('close-palette').onclick=()=>$('palette-dialog').close();
 $('terrain-search').oninput=renderLibrary;
 document.querySelectorAll('[data-picker-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.pickerTab;category='all';renderLibrary()});
 document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 if($('palette-dialog').open||$('rules-dialog').open)return;
 if(e.key.toLowerCase()==='b'){e.preventDefault();open()}
 else if(/^[1-4]$/.test(e.key)){let b=$('quick-terrain').children[Number(e.key)-1];if(b){e.preventDefault();b.click()}}
 });
 onSelect(byId.get(selected));renderDock();
}
