// V5 collection controls. All changes go through the native workspace history.
(() => {
'use strict';
const products={
 letters:['Wall letters','custom-wall-letters'],initials:['Big initial','custom-initial'],
 'bag-tags':['Bag tag','custom-bag-tag'],bumpers:['Bottle boot','custom-bottle-bumper'],
 deskplates:['Desk plate','custom-desk-plate'],magnets:['Name magnet','custom-name-magnet'],
 ornaments:['Ornament','custom-christmas-ornament'],beads:['Bead garland','custom-name-bead-garland']
};
// Full filament palette, two-colour school palette, type, finish, tag shape, garland starter.
const themes=[
 ['Pastel Rainbow',['Pastel Rose','Baby Blue','Lilac','Butter','Mint'],['Pastel Rose','Purple'],'lilita','sniglet','matte','heart','rainbow'],
 ['Block World',['Green','Olive','Caramel','Lime','Charcoal'],['Green','Black'],'block','titan','matte','rect','natural'],
 ['Ocean Explorers',['Blue','Aqua','Ice Blue','Navy'],['Blue','Lumi White'],'poppins','coiny','matte','round','babyboy'],
 ['Dino Trail',['Green','Terracotta','Sage','Mustard'],['Green','Yellow'],'lilita','sniglet','dragon','shield','boho'],
 ['Race Day',['Red','Black','White','Grey'],['Red','Lumi White'],'block','alfa','matte','luggage','mono'],
 ['Neon Arcade',['Purple','Pink','Aqua','Yellow'],['Purple','Yellow'],'block','rammetto','matte','rect','party'],
 ['Berry Knit',['Purple','Pastel Rose','Blush','Cream'],['Purple','Pastel Rose'],'pacifico','sniglet','knit','heart','babygirl'],
 ['Sunset',['Orange','Coral','Peach','Butter'],['Orange','Black'],'poppins','sniglet','fuzzy','round','pastelparty']
];
const $=id=>document.getElementById(id), copy=x=>JSON.parse(JSON.stringify(x));
function el(tag,cls,txt){const n=document.createElement(tag);n.className=cls;if(txt!=null)n.textContent=txt;return n}
function button(txt,fn,cls=''){const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b}
function read(k){try{return JSON.parse(sessionStorage.getItem('y5:'+k))}catch{return null}}
function write(k,d){try{sessionStorage.setItem('y5:'+k,JSON.stringify(d));return true}catch{return false}}
function links(box,source,d,skip=[]){
 for(const [k,[label,h]] of Object.entries(products)){
  if(k===source||skip.includes(h))continue;
  const a=el('a','y5-link',label+' →');a.href='../'+k+'/#your-set';
  a.onclick=e=>{if(!write('next:'+k,d)){e.preventDefault();box.prepend(el('p','','Allow browser storage to carry your name across.'))}};
  box.append(a)
 }
}
const kind=window.RT3D_SHOP?.kind;
if(!Object.hasOwn(products,kind)||!$('work'))return;
const school=['bag-tags','bumpers'].includes(kind);
const faces=[["coiny","Coiny"],["pixel","Press Start 2P"],["righteous","Righteous"],["luckiest","Luckiest Guy"],["bangers","Bangers"],["audiowide","Audiowide"],["chewy","Chewy"],["caprasimo","Caprasimo"]];
const sets=[
 [['🌈','★','Rainbow'],['♥','✦','Sweetheart']],
 [['⚔','💎','Crystal blade'],['🔨','🎲','Pick & ore'],['⛰','🌲','Pixel peaks'],['🛡','⚔','Fortress']],
 [['🐬','🌊','Whale & wave'],['⚓','🐟','Reef']],
 [['🦕','🌲','Longneck & fern'],['🐾','⛰','Tracks']],
 [['🏁','🏆','Winner'],['🏎','⚡','Speed']],
 [['🎮','⚡','Power up'],['👽','🚀','Space']],
 [['♥','✿','Berry bloom'],['🎀','♥','Ribbon']],
 [['☀','🌴','Beach'],['☾','★','Dusk']]
];
const pair=t=>school&&sets[t._collection]?.[t._art];
const plain=(s,p)=>{
 if(!p)return s;
 for(const [a,b] of [p,p.slice(0,2).map(g=>g.replace(/[\uFE00-\uFE0B]/g,''))]){
  if(s.startsWith(a)&&s.endsWith(b))return s.slice(a.length,-b.length)
 }
 return s
};
const frame=(s,p)=>p&&s.trim()?p[0]+s+p[1]:s;
const name=t=>plain(String(t.l?.[0]?.x??t.t?.[0]?.x??t.x??'').trim(),pair(t));
const field=['letters','initials','beads'].includes(kind)?'x':'0';
const base26={'Ø':'O','Ł':'L','Æ':'A','Œ':'O','Đ':'D','Þ':'T'};
const initial=x=>x.toUpperCase().replace(/[ØŁÆŒĐÞ]/g,c=>base26[c]).normalize('NFD').match(/[A-Z]/)?.[0];
// Zoë or Anne-Marie in wall letters: the same name in plain A to Z
const plainLetters=x=>x.toUpperCase().replace(/[ØŁÆŒĐÞß]/g,c=>({'Æ':'AE','Œ':'OE','ß':'SS'})[c]||base26[c]).normalize('NFD').replace(/[^A-Z]/g,'');
const cycle=(a,n)=>Array.from({length:Math.max(n,1)},(_,i)=>a[i%a.length]);
const current=t=>Number.isInteger(t._collection)&&themes[t._collection]?t._collection:null;
window.y5Setup=(P,commit)=>{
 if(school){
// Your3D Block World v1. VS1 identifies pixel variants in saved design text.
(()=>{
 const patterns=[
 ['⚔','Pixel blade','000000111/000001111/000011111/000111110/101111100/111111000/011110000/111011000/110010000'],
 ['💎','Power crystal','001111100/011111110/111001111/110001111/111111111/011111110/001111100/000111000/000010000'],
 ['🔨','Mining pick','011111000/011111100/000111110/000111111/001110011/011100011/111000011/110000000/100000000'],
 ['🎲','Ore block','111111111/111111111/110011111/110011111/111111111/111110011/111110011/111111111/111111111'],
 ['⛰','Stone peaks','000000000/000001100/000011110/011011110/111111111/111111111/111111111/111111111/000000000'],
 ['🌲','Pine','000111000/001111100/011111110/001111100/011111110/111111111/111111111/000111000/000111000'],
 ['🛡','Fortress','111111111/111111111/110000011/110000011/111111111/111111111/011111110/001111100/000111000']
 ];
 const variants=new Map();
 for(const [symbol,name,rows] of patterns){
  const ch=symbol+'\uFE00';
  if(Emotes.find(ch)?.name===name)continue;
  variants.set(ch,{ch,chars:[ch],name,group:'Block World',make(){
   const p=new Path2D();
   rows.split('/').forEach((row,y)=>{
    for(const m of row.matchAll(/1+/g))p.rect(m.index*24/9,y*24/9,m[0].length*24/9,24/9);
   });
   return [{p,rule:'nonzero'}]
  }});
 }
 const find=Emotes.find;
 Emotes.find=g=>variants.get(g)||find(g);
})();
// Your3D collections. Preserve existing symbols and Block World.
(()=>{
const variants=new Map();
const artwork=[[["🌈","Cloudbow","M1 20V14A11 11 0 0 1 23 14V20H19V14A7 7 0 0 0 5 14V20Z M8 20V14A4 4 0 0 1 16 14V20Z"],["★","Pillow star","M10 3Q12 0 14 3L16 8L21 9Q24 10 21 13L18 16L18 21Q18 24 15 22L12 20L8 22Q5 23 6 19L6 16L2 12Q0 9 4 9L8 8Z"],["♥","Candy heart","M12 22C-10 8 6 -3 12 6C18 -3 34 8 12 22Z"],["✦","Sparkle","M10 2H14Q15 9 22 10V14Q15 15 14 22H10Q9 15 2 14V10Q9 9 10 2Z"]],[],[["🐬","Whale tail","M9 22Q11 15 6 14Q1 12 1 3Q8 3 12 9Q16 3 23 3Q23 12 18 14Q13 15 15 22Z"],["🌊","Breaker","M1 20C5 16 3 2 16 3Q22 4 23 11Q15 6 14 13Q14 18 23 17L22 21H1Z"],["⚓","Anchor","M10 11A5 5 0 1 1 14 11V17L18 15L16 13H23Q23 20 12 23Q1 20 1 13H8L6 15L10 17Z M10 6A2 2 0 1 0 14 6A2 2 0 1 0 10 6Z"],["🐟","Reef fish","M1 5L7 9Q16 0 23 12Q16 24 7 15L1 19Z M15 10H18V13H15Z"]],[["🦕","Longneck","M1 11L7 13Q10 8 15 11L16 4Q17 1 22 3L23 7H20L19 16V22H15V18H11V22H7V17Q2 16 1 11Z"],["🌲","Fern","M10 22V18Q2 18 2 11Q7 11 10 14V11Q3 11 3 5Q8 5 10 8L11 2H14V8Q17 5 22 5Q22 11 14 11V14Q17 11 22 11Q22 18 14 18V22Z"],["🐾","Raptor track","M9 22L8 17L1 8L4 6L9 10L10 1H14L15 10L20 6L23 8L16 17L15 22Z"],["⛰","Volcano","M1 21L8 7H16L23 21Z M7 3L5 1H19L17 4H7Z"]],[["🏁","Grid flag","M2 2H22V17H6V23H2Z M7 5H11V9H7Z M14 10H18V14H14Z"],["🏆","Podium cup","M2 3H22V9Q22 15 14 16V19H19V22H5V19H10V16Q2 15 2 9Z M5 6V10L8 12V6Z M16 6V12L19 10V6Z"],["🏎","Sprint car","M1 11L6 10L9 5H16L19 10L23 12V17H21A3 3 0 0 1 15 17H9A3 3 0 0 1 3 17H1Z M10 8L9 11H16L14 8Z"],["⚡","Turbo","M10 2H21L14 10H21L9 23H6L10 14H3Z"]],[["🎮","Game pad","M1 18L4 6Q5 3 9 5H15Q19 3 20 6L23 18Q22 23 16 16H8Q2 23 1 18Z M6 8H9V12H6Z M15 8H18V12H15Z"],["⚡","Power cell","M2 5H19V9H23V15H19V19H2Z M5 8H8V16H5Z M12 8H15V16H12Z"],["👽","Visitor","M2 9Q2 1 12 1Q22 1 22 9L19 17L14 22H10L5 17Z M5 8L10 10V14L6 12Z M19 8L14 10V14L18 12Z"],["🚀","Orbiter","M2 20L5 13H7Q6 6 12 1Q18 6 17 13H19L22 20L15 18L14 22H10L9 18Z M10 8H14V12H10Z"]],[["♥","Strawberry","M4 9L8 7L5 3L10 4L12 1L15 4L20 3L17 7Q25 11 14 22H10Q1 14 4 9Z M8 10H11V13H8Z M14 12H17V15H14Z"],["✿","Blossom","M8 7C6 0 18 0 16 7C24 4 25 15 18 15C22 22 13 25 12 18C11 25 2 22 6 15C-1 15 0 4 8 7Z M10 10H14V14H10Z"],["🎀","Ribbon bow","M2 4Q6 2 12 9Q18 2 22 4V15L16 14L20 20L16 22L12 16L8 22L4 20L8 14L2 15Z"],["♥","Stitch heart","M12 22L2 12V6L6 2H10L12 5L14 2H18L22 6V12Z M6 7H10V10H6Z"]],[["☀","Horizon","M2 13A10 10 0 0 1 22 13Z M2 16H22V19H2Z"],["🌴","Palm","M8 22L11 11L4 16L3 13L7 9H1Q3 3 10 5L12 1H15L16 5Q22 4 23 10L17 9L21 14L19 16L15 12L13 22Z"],["☾","Crescent","M16 2C6 10 14 19 22 15C18 26 2 24 2 12Q3 1 16 2Z"],["★","Evening star","M10 2H14L15 8L22 10V14L15 16L14 22H10L9 16L2 14V10L9 8Z"]]];
artwork.forEach((rows,id)=>rows.forEach(([symbol,name,path],i)=>{
 const ch=symbol+String.fromCharCode(0xfe01+id+(id===6&&i===3?4:0));
 variants.set(ch,{ch,chars:[ch],name,group:'Your3D',make:()=>[{p:new Path2D(path),rule:'evenodd'}]});
}));
const find=Emotes.find;
Emotes.find=g=>variants.get(g)||find(g);
})();
 sets.forEach((rows,id)=>{if(id!==1)rows.forEach((row,n)=>{for(const k of [0,1])row[k]+=String.fromCharCode(0xfe01+id+(id===6&&n===1&&k===1?4:0))})});
 for(const pair of sets[1])for(const i of [0,1])pair[i]+='\uFE00';
 }
 const original=P.setText,tidy=P.tidy,another=P.another;
 const fields=['letters','initials','beads'].includes(kind)?['x']:['0','1'];
 const said=(t,f)=>{try{return String(P.text(t,f)||'').trim()}catch{return ''}};
 let example=null;   // made when first needed: the designer's colours have to be loaded
 const sampleOf=f=>{try{example??=P.starter()}catch{return ''}return said(example,f)};
 const palette=()=>new Map(P.colours().map(c=>[c[0],c[1]]));
 function colours(id){
  const opts=palette(),a=themes[id],school=kind==='bag-tags'||kind==='bumpers';
  const fallback={Lilac:'Purple',Lime:'Yellow',Navy:'Black',White:'Lumi White','Pastel Rose':'Pink'};
  return (school?a[2]:a[1]).map((x,i)=>[x,fallback[x],a[2][i%2],i%2?'Black':'Blue'].find(v=>opts.has(v)))
 }
 function tag(t,id){if(id!==null)t._collection=id;return t}
 const styled=t=>{
  if(!school||!t||current(t)!==null)return t;
  const x=String(t.l?.[0]?.x??t.t?.[0]?.x??'');
  for(const [i,rows] of sets.entries())for(const [n,p] of (rows||[]).entries())if(p&&x.length>p[0].length+p[1].length&&x.startsWith(p[0])&&x.endsWith(p[1]))return {...t,_collection:i,_art:n};
  return t
 };
 P.tidy=u=>{const t=styled(u);return Object.assign(tag(tidy(t),current(t)),school?{_art:t._art}:{})};
 const decode=P.decode;P.decode=async s=>{const d=await decode(s);return {...d,items:d.items.map(styled)}};
 P.another=t=>Object.assign(tag(another(t),current(t)),school?{_art:t._art}:{});
 if(school){
  const get=P.text;
  P.text=(t,f)=>+f===0?plain(get(t,f),pair(t)):get(t,f);
  P.textMax=(f,t)=>{const p=+f===0&&t&&pair(t);return p?30-p[0].length-p[1].length:30}
  // The artwork stays round line 1: pictures from the tray and swapped lines go inside it, and the cursor skips it.
  const key=kind==='bumpers'?'t':'l',framed=t=>{const p=pair(t),x=t[key][0].x;return p&&plain(x,p)!==x?p:null};
  const inside=fn=>(t,...a)=>{
   const p=framed(t);if(!p)return fn(t,...a);
   const before=copy(t[key]);t[key][0].x=plain(before[0].x,p);
   const r=fn(t,...a),x=frame(t[key][0].x,p);
   if(r===null||x.length>30){t[key]=before;return null}
   t[key][0].x=x;return r
  };
  const land=P.land,line=P.line;
  P.add=inside(P.add);
  P.land=inside((t,what,a)=>{
   const p=pair(t);
   return land(t,what,p&&!a.swap&&+a.f===0?{...a,at:Math.min(Math.max(a.at-p[0].length,0),t[key][0].x.length)}:a)
  });
  if(P.nudgeBy)P.nudgeBy=inside(P.nudgeBy);
  const trim=P.trim;
  P.trim=t=>{
   const p=framed(t),x=t[key][0].x;
   if(p)t[key][0].x=frame(plain(x,p).trim(),p);
   const changed=t[key][0].x!==x;trim(t);return changed
  };
  const tools=P.tools;
  P.tools=(t,id)=>{const list=tools(t,id);for(const b of list)if(b.act==='run'&&b.id==='swap')b.run=inside(b.run);return list};
  P.line=(t,f)=>{
   const L=line(t,f),p=+f===0&&framed(t);
   return p?{...L,length:L.length-p[0].length-p[1].length,at:i=>L.at(i+p[0].length)}:L
  };
 }
 const follows=new WeakMap();
 P.setText=(t,f,v)=>{
  const id=current(t),prev=t.x,old=kind==='letters'?[...t.c]:null;
  if(kind==='letters')v=v.replace(/[^\x00-\x7F]/g,c=>plainLetters(c)||c);   // Zoë typed on the wall is ZOE, not ZO
  original(t,f,school&&+f===0?frame(v,pair(t)):v);
  if(id===null)return;
  if(kind==='letters'){
   const base=colours(id);
   if(old.every((x,i)=>x===base[i%base.length]))t.c=cycle(base,t.x.length);
  }
  if(kind==='initials'&&f==='x'){
   if(prev)follows.set(t,t.L===initial(prev));
   if(initial(v)&&follows.get(t)!==false)t.L=initial(v)
  }
 };
 function design(src,id,who,bottle,art,shape){
  const a=themes[id],c=colours(id),t=copy(src),contrast=['White','Lumi White','Black'].find(x=>palette().has(x)&&x!==c[0]);
  if(school){original(t,'0',name(t));delete t._art}
  if(who!==undefined){
   if(!who)throw Error('Type a name first.');
   if(kind==='letters'&&!/^[a-z]{1,16}$/i.test(who))throw Error('Wall letters need 1–16 letters from A to Z. Please check the spelling.');
   original(t,field,who);
   if(name(t)!==(kind==='letters'?who.toUpperCase():who))throw Error('Please shorten the name to fit this product.')
  }
  if(kind==='letters'){t.e=a[5];t.f=a[4];t.c=cycle(c,t.x.length)}
  else if(kind==='initials'){
   t.lc=c[0];t.k=['Pastel Rose','Yellow','Orange','Baby Blue'].includes(c[0])?'Black':contrast;
   t.bc=c[1];t.f=a[3];t.lf='alfa';if(initial(t.x)&&(who!==undefined||!src.L||src.L===initial(src.x)))t.L=initial(t.x)
  }else if(kind==='beads'){
   const b=Beads.fromPreset(a[7],t.x);b.z=t.z;b.c=c;b.k=['Sunset','Pastel Rainbow','Ocean Explorers','Berry Knit','Neon Arcade'].includes(a[0])?'Black':'White';if(id===4)b.c=['Red','Black','Grey'];b.p='';Object.assign(t,b)
  }else if(kind==='bumpers'){
   t.c=c[0];t.k=c[1];t.s='r';t.t[0].f=faces[id][0];if(bottle)t.p=bottle
  }else{
   t.c=c[0];t.k=kind==='bag-tags'?c[1]:['Orange','Pastel Rose'].includes(t.c)?'Black':contrast;
   t.l[0].f=school?faces[id][0]:a[3];
   if(kind==='bag-tags'){t.s=shape||(art>=0&&!t.l[1]?.x?.trim()?'name':a[6]);t.b=2;if(t.a==='slot'&&t.s!=='luggage')t.a='key'}
  }
  const result=tidy(t);
  if(who!==undefined&&name(result)!==(kind==='letters'?who.toUpperCase():who))throw Error('Check the spelling for this design.');
  if(school){
   result._art=art;tag(result,id);
   const x=frame(name(result),pair(result));
   if(x.length>30)throw Error('Shorten the name or choose Plain to keep all the letters.');
   original(result,'0',x)
  }
  return tag(result,id)
 }

 const dialog=el('dialog','y5'),bar=el('div','y5 y5-bar');dialog.id='y5-dialog';dialog.setAttribute('aria-labelledby','y5-title');
 const styles=button('Choose a style',()=>show(false),'y5-styles'),matches=button('Complete the set →',()=>show(true),'y5-match');
 // Opens typing inside the tap, so an iPhone shows its keyboard. A sample name is selected, ready to be replaced.
 function edit(f=field){
  const ws=window.RT3D_WS;if(!ws?.items[ws.cur])return;
  if(!document.documentElement.classList.contains('ws-full')&&matchMedia('(max-width:759px),(pointer:coarse)').matches)$('wsFull')?.click();
  ws.type(f);
  if(sampleOf(f)&&said(ws.items[ws.cur],f)===sampleOf(f))$('ghost')?.select()
 }
 if(kind!=='beads')bar.append(button('Edit name',()=>edit(),'y5-edit'));
 bar.append(styles,matches);document.body.append(dialog);
 function show(set,transfer=null){
  const ws=window.RT3D_WS;ws.stopTyping();
  const src=ws.items[ws.cur],index=ws.cur,existing=current(src);
  const incoming=!!transfer;
  let id=transfer?.id??existing??(set?null:0);
  const title=el('h2','',incoming?'Match your '+products[kind][0].toLowerCase():set?'Complete the set':'Choose a style');
  title.id='y5-title';
  const header=el('div','y5-head');header.append(title,button('Close',()=>dialog.close(),'y5-close'));
  const input=el('input','y5-name');input.value=transfer?.name??name(src);input.setAttribute('aria-label','Name');input.placeholder='Type a name';input.autocomplete='off';
  const status=el('p','y5-msg');status.setAttribute('role','alert');
  const grid=el('div','y5-grid'),actions=el('div','y5-actions'),parts=el('div','y5-links');
  const lead=el('p','',set?'Pick a style, then choose a matching product. Each one has its own design code: put them all in the same Marketplace chat. This design stays saved here.':'Your colours and style stay with the design when you edit the name.');
  const label=el('label','y5-label',set?'Name for the matching product':'Name');label.append(input);
  dialog.replaceChildren(header,lead);
  if(set||incoming)dialog.append(label);
  dialog.append(grid);
  function drawSample(tiles,i){
   const theme=themes[i],colors=colours(i),map=palette();
   const sample=[...(input.value.trim()||'Mia')].slice(0,5).join('');
   const flat=!['letters','beads','initials'].includes(kind);
   tiles.replaceChildren();
   if(flat){
    tiles.className='y5-sample y5-flat';
    const tag=el('span','y5-tag',sample);
    tag.style.backgroundColor=map.get(colors[0]);
    tag.style.color=map.get(['bag-tags','bumpers'].includes(kind)?colors[1]:['Orange','Pastel Rose'].includes(colors[0])?'Black':'White');
    if(i===1)tag.style.borderRadius='4px';
    if(school)Object.assign(tag.style,{fontFamily:'"'+faces[i][1]+'",sans-serif',fontWeight:'400',fontSize:i===1?'14px':'20px',padding:'0 5px'});
    if(kind==='bumpers')tag.classList.add('y5-boot');
    if(school){
     const icon=Emotes.find(sets[i][0][0]);
     if(icon){const im=el('img','');im.width=16;im.height=16;im.alt='';im.style.cssText='vertical-align:middle;margin-right:3px';im.src=Emotes.icon(icon,64,tag.style.color);tag.prepend(im)}
    }
    tiles.append(tag)
   }else if(kind==='initials'){
    const cap=el('span','y5-initial',initial(sample)||'A');
    cap.style.color=map.get(colors[0]);tiles.append(cap)
   }else for(const [n,x] of [...sample.toUpperCase()].entries()){
    const part=el('span','',x);
    part.style.color=map.get(colors[n%colors.length]);tiles.append(part)
   }
   tiles.style.fontSize=flat?'17px':sample.length>4?'18px':'24px';
   tiles.style.fontFamily='"'+(DesignCode.FONTS[kind==='letters'?theme[4]:theme[3]]?.web||'Nunito')+'",sans-serif';
  }
  const choices=themes.map((theme,i)=>{
   const b=button('',()=>{if(i!==id){art=0;shape.value=i===existing?shape.value||kept:shape.value===kept?'':shape.value}id=i;paint()},'y5-choice'),tiles=el('span','y5-sample');
   drawSample(tiles,i);
   b.append(tiles,el('strong','',theme[0]));b.dataset.style=i;grid.append(b);return b
  });
  let art=transfer?.art??src._art??0;
  let kept='';
  const graphics=el('h3','','Raised graphics'),motifs=el('div',''),shape=el('select','y5-name');
  if(school){
   dialog.append(graphics,motifs);
   motifs.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px';
   if(kind==='bag-tags'&&!set){
    for(const [v,n] of [['','Theme shape'],['name','Follow the name and graphics · one line'],['shield','Shield'],['rect','Rectangle'],['heart','Heart'],['round','Circle'],['luggage','Luggage']])shape.add(new Option(n,v));
    const auto=existing===null?src.s:src._art>=0&&!src.l[1]?.x?.trim()?'name':themes[existing][6];
    if(src.s!==auto){kept=src.s;if(![...shape.options].some(o=>o.value===kept))shape.add(new Option('Keep the current shape',kept));shape.value=kept}
    const l=el('label','y5-label','Tag outline');l.append(shape);dialog.append(l)
   }
  }
  function badges(){
   if(!school)return;
   graphics.hidden=id===null;if(id===null)return;
   const held=motifs.contains(document.activeElement);
   if(!sets[id][art]&&art!==-1)art=0;
   motifs.replaceChildren();
   [...sets[id],['','','Plain']].forEach(([left,right,title],n)=>{
    const v=left?n:-1,on=art===v;
    const b=button('',()=>{art=v;paint()},on?'y5-primary':'');
    b.dataset.art=v;b.setAttribute('aria-pressed',String(on));b.style.cssText='display:flex;align-items:center;gap:5px;font-size:13px;padding:6px 9px';
    for(const c of [left,right])if(c){
     const icon=Emotes.find(c);if(!icon)continue;
     const im=el('img','');im.alt=icon.name;im.width=22;im.height=22;im.src=Emotes.icon(icon,88,on?'#ffffff':'#164979');b.append(im)
    }
    b.append(title);motifs.append(b)
   });
   if(held)motifs.querySelector('[aria-pressed=true]')?.focus()
  }
  let bottle;
  if(kind==='bumpers'&&incoming){
   const fit=P.usePanel(copy(src))[0];P.usePanel(src);
   bottle=el('select','y5-name');bottle.add(new Option('Choose your bottle',''));
   fit.items.forEach(x=>bottle.add(new Option(x.text+' · '+x.small,x.v)));
   const lab=el('label','y5-label','Bottle and price');lab.append(bottle);dialog.append(lab)
  }
  let saved=incoming&&ws.items.some(t=>name(t));
  try{if(!localStorage.getItem(P.storeKey)&&ws.items.length===1&&name(src)===name(P.starter())&&current(src)===null)saved=false}catch{}
  if(saved)dialog.append(el('p','','You have a saved design. Add another or replace only the current one. Undo restores it.'));
  function apply(add){
   try{
    if(ws.busy||src!==ws.items[ws.cur]||index!==ws.cur)throw Error('Wait for the preview to finish, then try again.');
    if(bottle&&!bottle.value)throw Error('Choose your bottle first.');
    if(add&&ws.items.length>=P.maxItems)throw Error('This design is full. Remove an item or replace the current one.');
    const from=incoming?P.blank():src;
    if(incoming&&saved&&!add)for(const k of kind==='bag-tags'?['z','a']:['z'])if(src[k]!==undefined)from[k]=src[k];
    const t=design(from,id,incoming?input.value.trim():undefined,bottle?.value,art,shape.value);
    dialog.close();commit(t,add);sync();
    ws.nudge('Style applied. Check the design and price in Review.')
   }catch(e){
    status.textContent=e.message;
    const box=bottle&&!bottle.value?bottle:incoming?input:null,az=kind==='letters'&&incoming?plainLetters(input.value):'';
    if(az&&az.length<17&&az!==input.value.trim().toUpperCase()){
     status.textContent='Wall letters come in A to Z only. ';
     status.append(button('Use '+az,()=>{input.value=az;input.oninput();apply(add)},'y5-secondary'));return
    }
    if(box){box.scrollIntoView({block:'center'});box.focus({preventScroll:true})}
   }
  }
  function paint(){badges();
   choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)));
   if(!set)return;
   parts.replaceChildren();
   if(id===null||!input.value.trim()){parts.append(el('p','',id===null?'Pick a style to see matching products.':'Type a name to see matching products.'));return}
   links(parts,kind,{id,art,name:input.value.trim()});
   if(id!==existing)parts.append(el('p','y5-note','The design on this page keeps its own look. To match it, close this and pick '+themes[id][0]+' under “Choose a style”.'))
  }
  input.oninput=()=>{choices.forEach((b,i)=>drawSample(b.firstChild,i));paint()};
  if(set){dialog.append(el('h3','','Choose a product'),parts)}
  else{
   actions.append(button(saved?'Add as another design':'Apply style',()=>apply(saved),'y5-primary'));
   if(saved)actions.append(button('Replace current design',()=>apply(false),'y5-secondary'));
   actions.prepend(status);dialog.append(actions)
  }
  if(set)dialog.append(status);paint();dialog.showModal();dialog.scrollTop=0
 }
 function sync(){
  const ws=window.RT3D_WS,t=ws.items[ws.cur],id=current(t);
  styles.textContent=id===null?'Choose a style':themes[id][0]+' ▾';
  styles.setAttribute('aria-label','Choose a style'+(id===null?'':', '+themes[id][0]))
 }
 // Review with a sample name still on the design: ask once before it can be ordered
 function sampleCheck(){
  const dlg=$('doneDlg'),form=$('nameForm');if(!dlg||!form)return;
  const ask=el('div','y5 y5-ask'),key='y5:named:'+kind;ask.setAttribute('role','group');ask.hidden=true;form.before(ask);
  const agreed=()=>{try{return JSON.parse(sessionStorage.getItem(key))||[]}catch{return []}},ok=new Set(agreed());
  const find=()=>{
   const ws=window.RT3D_WS;
   for(const [i,t] of ws.items.entries())for(const f of fields){const x=said(t,f);if(x&&x===sampleOf(f)&&!ok.has(x))return {i,f,x}}
   return null
  };
  const paint=()=>{
   const hit=dlg.open&&!$('nameStep')?.hidden?find():null;
   form.hidden=!!hit;ask.hidden=!hit;ask.replaceChildren();if(!hit)return;
   const q=el('p','','Is “'+hit.x+'” right? It’s our example, and we print exactly what you order.');
   ask.append(q,button('Change it',()=>{
    dlg.close();const ws=window.RT3D_WS;if(ws.cur!==hit.i)ws.go(hit.i);edit(hit.f)
   },'y5-primary'),button('Yes, keep “'+hit.x+'”',()=>{
    ok.add(hit.x);try{sessionStorage.setItem(key,JSON.stringify([...ok]))}catch{}
    paint();if(!form.hidden)form.querySelector('[type=submit]')?.focus()
   }))
  };
  new MutationObserver(paint).observe(dlg,{attributes:true,attributeFilter:['open']});
 }
 const start=()=>{
  const ws=window.RT3D_WS;
  if(!ws||!document.body.classList.contains('ready'))return;
  ready.disconnect();($('wsHold')||$('work')).before(bar);sync();sampleCheck();
  const next=read('next:'+kind);
  if(location.hash==='#your-set'&&next?.name&&themes[next.id]){
   history.replaceState(null,'',location.pathname+location.search);
   write('next:'+kind,null);show(false,next)
  }
  document.addEventListener('click',()=>requestAnimationFrame(sync));
  // The code is made: remember the style, and offer the rest of the set beside it
  addEventListener('rt3d:code',()=>{
   const t=ws.items[ws.cur],id=current(t),box=$('codeSet');
   const d=id!==null&&name(t)?{id,art:t._art,name:name(t)}:null;
   write('last:'+kind,d);
   box.replaceChildren();box.hidden=!d;
   if(d){const list=el('div','y5-links');links(list,kind,d);box.append(el('strong','','Complete the set for '+d.name),el('p','',themes[d.id][0]+' · Copy this code first. Each product has its own code.'),list)}
  });
 };
 const ready=new MutationObserver(start);ready.observe(document.body,{attributes:true,attributeFilter:['class']});start()
};
})();
