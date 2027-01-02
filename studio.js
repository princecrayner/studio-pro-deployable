/* Kroma unified stage. Load after app.js. */
(()=>{
const K={toPx:mm=>mm*96/25.4,toMm:px=>px*25.4/96,
 frameAt:(fs,x,y)=>Object.keys(fs).find(k=>{const f=fs[k];return x>=f.x&&x<=f.x+f.w&&y>=f.y&&y<=f.y+f.h})};
if(typeof document=='undefined'){module.exports=K;return}
const BW=K.toMm(1200),BH=K.toMm(630),layer=mk('canvas'),sc=$('sc');
let cur='skin',open=false,dirty=true,queued=0;
const frames=()=>{const [w,h]=P.v.res.split('x').map(Number),s=P.sk;return{skin:{x:0,y:0,w:s.W,h:s.H},banner:{x:s.W+40,y:0,w:BW,h:BH},video:{x:0,y:s.H+50,w:320,h:320*h/w}}};
const on=(o,id)=>(o.f||'skin')==id;

const css=mk('style');css.textContent=`.mode-tabs{display:none!important}.kw{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0}
.kw>#S{flex:1 1 0!important;min-height:0!important}.kw>#V{flex:none!important}
#V #vc{position:absolute!important;width:1px!important;height:1px!important;opacity:0;pointer-events:none}@media(max-width:760px){input,select,aside label input,aside label select{font-size:16px!important}}`;
document.head.append(css);
const wrap=mk('div');wrap.className='kw';$('S').before(wrap);wrap.append($('S'),$('V'));
document.title='Kroma';const brand=document.querySelector('.brand');brand.querySelector('i').textContent='K';brand.querySelector('span').textContent='Kroma';

function paintStatic(fs){
 const g=layer.getContext('2d'),s=P.sk,b=s.bleed;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,layer.width,layer.height);g.setTransform(z,0,0,z,ox,oy);
 const line=(p,c)=>{g.strokeStyle=c;g.lineWidth=1/z;path(g,p);g.stroke()};
 for(const id of ['skin','banner']){
  const f=fs[id],items=s.items.filter(o=>on(o,id)),skin=id=='skin';g.save();g.translate(f.x,f.y);
  const base=pts({x:0,y:0,w:f.w,h:f.h,rad:skin?s.corner:0});g.fillStyle='#f8fafc';path(g,base);g.fill();
  if(!skin||s.art){g.save();path(g,skin?pts({x:-b,y:-b,w:f.w+2*b,h:f.h+2*b,rad:s.corner+b}):base);g.clip();items.forEach(o=>art(g,o));g.restore()}
  if(skin){
   if(s.grid){g.beginPath();for(let x=10;x<s.W;x+=10){g.moveTo(x,0);g.lineTo(x,s.H)}for(let y=10;y<s.H;y+=10){g.moveTo(0,y);g.lineTo(s.W,y)}g.strokeStyle='#64748b30';g.lineWidth=.4/z;g.stroke()}
   if(s.cuts)[{x:0,y:0,w:s.W,h:s.H,rad:s.corner},...items.map(outline).filter(Boolean)].forEach(o=>line(pts(o),'#ff007f'));
   if(s.guides){g.setLineDash([3,2]);line(pts({x:-b,y:-b,w:s.W+2*b,h:s.H+2*b}),'#facc15');line(pts({x:s.safe,y:s.safe,w:s.W-2*s.safe,h:s.H-2*s.safe}),'#38bdf8');g.setLineDash([])}
  }
  items.filter(o=>sel.includes(o.id)).forEach(o=>{const [x1,y1,x2,y2]=bbox(o);line(pts({x:x1,y:y1,w:x2-x1,h:y2-y1}),'#3b82f6');g.fillStyle='#3b82f6';g.fillRect(x2-5/z,y2-5/z,10/z,10/z)});
  if(pen&&cur==id){g.fillStyle='#ff007f';pen.forEach(q=>g.fillRect(q[0]-1.5,q[1]-1.5,3,3))}
  g.restore();
 }
}
function composite(){
 const w=sc.clientWidth,h=sc.clientHeight;if(!w||!h)return;
 if(sc.width!=w||sc.height!=h){sc.width=layer.width=w;sc.height=layer.height=h;dirty=true}
 const fs=frames(),g=sc.getContext('2d');if(dirty){paintStatic(fs);dirty=false}
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.drawImage(layer,0,0);g.setTransform(z,0,0,z,ox,oy);
 const v=fs.video;g.fillStyle='#000';g.fillRect(v.x,v.y,v.w,v.h);if($('vc').width)g.drawImage($('vc'),v.x,v.y,v.w,v.h);
 g.font=`${12/z}px sans-serif`;g.fillStyle='#94a3b8';
 const names={skin:'Skin (mm)',banner:'Banner 1200 × 630 px',video:'Video '+P.v.res};
 for(const id in fs){const f=fs[id];g.fillText(names[id],f.x,f.y-6/z);if(id==cur){g.strokeStyle='#ff007f';g.lineWidth=2/z;g.strokeRect(f.x-3/z,f.y-3/z,f.w+6/z,f.h+6/z)}}
 const o=P.sk.items.find(o=>o.id==sel[0]);
 $('sbadge').textContent=`${cur} • ${Math.round(z*50)}%`+(o&&cur=='banner'?` • ${Math.round(K.toPx(o.w))} × ${Math.round(K.toPx(o.h))} px`:'');
}
const baseFrame=frame;frame=()=>{baseFrame();composite()};
draw=()=>{dirty=true;if(!queued)queued=requestAnimationFrame(()=>{queued=0;playing?composite():frame()})};

const baseUi=ui;
ui=()=>{mode=cur=='video'?'V':'S';baseUi();$('S').hidden=false;$('V').hidden=!open;if(open&&mode!='V')timeline();
 if(cur=='banner'){[...$('side').children].forEach(d=>{if(d.querySelector('summary').textContent!='Selection')d.remove()});
  const o=P.sk.items.find(o=>o.id==sel[0]);if(o)[...$('side').querySelectorAll('label')].slice(0,4).forEach((l,i)=>{const k='xywh'[i],n=l.querySelector('input');l.firstChild.textContent=['X','Y','Width','Height'][i]+' px';n.value=Math.round(K.toPx(o[k]));n.onchange=()=>{o[k]=K.toMm(+n.value||0);commit()}})}
 const add=(a,t)=>{const b=mk('button');b.dataset.a=a;b.textContent=t;$('bar').append(b)};
 add('drawer',open?'Hide timeline':'Timeline');if(cur!='video'){add('send','Move to other frame');add('copy','Copy to other frame');add('bpng','Banner PNG')}draw()};

/* Banner items never reach cut or print files */
const skinOnly=fn=>(...a)=>{const all=P.sk.items;P.sk.items=all.filter(o=>on(o,'skin'));try{return fn(...a)}finally{P.sk.items=all}};
render=skinOnly(render);svg=skinOnly(svg);dxf=skinOnly(dxf);pdf=skinOnly(pdf);
const baseAdd=addItem;
addItem=o=>baseAdd(cur=='banner'?{f:'banner',x:BW/2-30,y:BH/2-10,...o}:o);

const baseAct=act;
act=a=>{
 const fs=frames(),picked=P.sk.items.filter(o=>sel.includes(o.id));
 if(a=='drawer'){open=!open;if(open){cur='video';sel=[]}ui()}
 else if(a=='send'){picked.forEach(o=>{const to=on(o,'skin')?'banner':'skin';o.f=to;o.gen=0;o.x=(fs[to].w-o.w)/2;o.y=(fs[to].h-o.h)/2;cur=to});commit()}
 else if(a=='copy'){sel=picked.map(o=>{const to=on(o,'skin')?'banner':'skin',c={...o,id:uid(),gen:0,f:to,x:(fs[to].w-o.w)/2,y:(fs[to].h-o.h)/2};P.sk.items.push(c);cur=to;return c.id});commit()}
 else if(a=='bpng'){const c=mk('canvas');c.width=1200;c.height=630;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1200,630);g.scale(K.toPx(1),K.toPx(1));P.sk.items.filter(o=>on(o,'banner')).forEach(o=>art(g,o));c.toBlob(b=>dl('banner-1200x630.png',b,'image/png'))}
 else if(a=='mid'&&cur=='banner'){picked.forEach(o=>o.x=(BW-o.w)/2);commit()}
 else if(a=='fillLid'){const o=picked.find(o=>o.type=='image')||P.sk.items.find(o=>o.type=='image'&&on(o,cur));if(!o)return say('Add an image first');const id=o.f||'skin',b=id=='skin'?P.sk.bleed:0;Object.assign(o,{x:-b,y:-b,w:fs[id].w+2*b,h:fs[id].h+2*b,r:0});commit()}
 else if(a=='fit'){const f=fs[cur];z=Math.max(.1,Math.min(sc.clientWidth/(f.w+30),sc.clientHeight/(f.h+50)));ox=(sc.clientWidth-f.w*z)/2-f.x*z;oy=(sc.clientHeight-f.h*z)/2-f.y*z;draw()}
 else baseAct(a);
};

sc.onpointerdown=e=>{
 const fs=frames(),wx=(e.offsetX-ox)/z,wy=(e.offsetY-oy)/z;
 if(pen){pen.push([wx-fs[cur].x,wy-fs[cur].y]);return draw()}
 const id=K.frameAt(fs,wx,wy);
 if(id&&id!=cur){cur=id;sel=[];open=id=='video'||(open&&innerWidth>760);ui()}
 let hit,size=false,clip;
 if(id=='skin'||id=='banner'){
  const x=wx-fs[id].x,y=wy-fs[id].y,list=P.sk.items.filter(o=>on(o,id)),one=list.find(o=>o.id==sel[0]);
  if(one){const b=bbox(one);if(Math.hypot(x-b[2],y-b[3])<16/z){hit=one;size=true}}
  if(!hit)hit=[...list].reverse().find(o=>{const b=bbox(o);return !(P.sk.lockCuts&&o.type=='cut')&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]});
  sel=!hit?[]:e.shiftKey?[...sel,hit.id]:sel.includes(hit.id)?sel:[hit.id];
 }else if(id=='video')clip=P.v.clips.find(c=>c.id==sel[0]&&c.kind!='audio'&&!P.v.lock[c.track]);
 const items=hit?(size?[hit]:P.sk.items.filter(o=>sel.includes(o.id))):clip?[clip]:[],start=items.map(o=>({...o})),o0=[ox,oy],px=e.clientX,py=e.clientY;
 let moved=false;sc.setPointerCapture(e.pointerId);
 sc.onpointermove=q=>{const sx=q.clientX-px,sy=q.clientY-py,dx=sx/z,dy=sy/z;if(Math.hypot(sx,sy)<3&&!moved)return;moved=true;
  if(!items.length){ox=o0[0]+sx;oy=o0[1]+sy}
  else items.forEach((o,i)=>{const s=start[i];
   if(clip){o.x=s.x+dx/fs.video.w*100;o.y=s.y+dy/fs.video.h*100}
   else if(size){const turn=((o.r||0)/90)%2;o.w=Math.max(3,s.w+(turn?dy:dx));o.h=Math.max(3,s.h+(turn?dx:dy))}
   else{o.x=s.x+dx;o.y=s.y+dy}});
  draw()};
 sc.onpointerup=sc.onpointercancel=()=>{sc.onpointermove=sc.onpointerup=sc.onpointercancel=null;
  if(moved&&hit&&!size)items.forEach(o=>{const from=fs[o.f||'skin'],cx=from.x+o.x+o.w/2,cy=from.y+o.y+o.h/2,to=K.frameAt(fs,cx,cy);
   if((to=='skin'||to=='banner')&&!on(o,to)){o.x+=from.x-fs[to].x;o.y+=from.y-fs[to].y;o.f=to;o.gen=0;cur=to}});
  if(moved&&items.length)commit();else ui()};
};
/* Tapping the timeline activates the video frame */
$('tl').addEventListener('pointerdown',()=>{if(cur!='video'){cur='video';sel=[];mode='V'}},true);
/* Two-finger pinch zoom */
const fingers=new Map();let gap=0;
sc.addEventListener('pointerdown',e=>fingers.set(e.pointerId,e));
sc.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,e);if(fingers.size!=2)return;sc.onpointermove=sc.onpointerup=sc.onpointercancel=null;
 const [a,b]=[...fingers.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),r=sc.getBoundingClientRect(),cx=(a.clientX+b.clientX)/2-r.left,cy=(a.clientY+b.clientY)/2-r.top;
 if(gap){const k=d/gap;ox=cx-(cx-ox)*k;oy=cy-(cy-oy)*k;z*=k;draw()}gap=d});
['pointerup','pointercancel'].forEach(t=>addEventListener(t,e=>{fingers.delete(e.pointerId);gap=0}));
onresize=draw;matchMedia('(max-width:760px)').onchange=ui;
/* ---- CapCut-style layer: one workspace, tools follow the active artboard ---- */
const I={left:'M4 4v16M8 7h12v4H8zM8 14h8v4H8z',top:'M4 4h16M7 8h4v12H7zM14 8h4v8h-4z',dist:'M4 4v16M20 4v16M10 7h4v10h-4z',stop:'M6 6h12v12H6z',add:'M12 5v14M5 12h14',text:'M5 7V4h14v3M12 4v16M9 20h6',shape:'M4 4h16v16H4z',keys:'M3 6h18v12H3zM7 10h1M11 10h1M15 10h1M8 14h8',fillLid:'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',pen:'M4 20l4-1L20 7l-3-3L5 16z',rot:'M20 12a8 8 0 1 1-3-6M17 2v4h-4',fx:'M12 3v18M8 7l-5 5 5 5zM16 7l5 5-5 5z',fy:'M3 12h18M7 8l5-5 5 5zM7 16l5 5 5-5z',mid:'M12 3v18M6 8h12v8H6z',dup:'M9 9h11v11H9zM5 15H4V4h11v1',del:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',fit:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',down:'M12 4v12M7 11l5 5 5-5M4 20h16',send:'M4 12h14M13 6l6 6-6 6',front:'M12 20V5M6 11l6-6 6 6',back:'M12 4v15M6 13l6 6 6-6',bw:'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18',sun:'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3',split:'M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4',cam:'M4 8h4l2-3h4l2 3h4v11H4zM9 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0',speed:'M4 18a9 9 0 1 1 16 0M12 14l4-5',vol:'M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 0 1 0 8',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',adjust:'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4'};
const alias={drawer:'adjust',copy:'dup',bpng:'down',svg:'down',cut:'down',pdf:'down',dxf:'down',png:'down',spec:'text',title:'text',freeze:'cam',export:'down',panel:'adjust',filter:'bw',fade:'sun',mutec:'vol',bright:'sun',opac:'sun',m0:'vol',m1:'vol',m2:'vol',l0:'lock',l1:'lock',l2:'lock'};
const names={fillLid:'Fill',keys:'Cutouts',rot:'Rotate',fx:'Mirror',fy:'Flip',dup:'Duplicate',del:'Delete',send:'Move',copy:'Copy over',drawer:'Timeline',freeze:'Snapshot',pdf:'PDF',svg:'SVG',cut:'Cut SVG',m0:'Mute V',m1:'Hide T',m2:'Mute A',l0:'Lock V',l1:'Lock T',l2:'Lock A'};
const chips=mk('div');chips.className='chips';chips.innerHTML='<button data-go="skin">Skin</button><button data-go="video">Video</button><button data-go="banner">Picture / Banner</button>';$('S').append(chips);
const focus=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>act('fit')));
chips.onclick=e=>{const id=e.target.dataset.go;if(!id)return;stop();cur=id;sel=[];pen=null;open=id=='video';ui();focus()};
function dress(){
 const bar=$('bar'),extra=cur=='video'?[['speed','Speed'],['filter','Filters'],['fade','Fade'],['mutec','Volume']]:[['front','Forward'],['back','Backward'],['bw','B&W'],['bright','Bright'],['opac','Opacity']];
 bar.querySelectorAll('[data-a="img"],[data-a="import"],[data-a="drawer"],.sep').forEach(b=>b.remove());
 const mkb=(a,t)=>{const b=mk('button');b.dataset.a=a;b.textContent=t;return b};
 bar.prepend(mkb('add','Add media'));bar.firstChild.className='primary';
 extra.forEach(([a,t])=>bar.insertBefore(mkb(a,t),bar.children[3]||null));bar.append(mkb('panel','Adjust'));
 bar.classList.remove('icons');
 bar.querySelectorAll('button').forEach(b=>{const a=b.dataset.a,t=names[a]||b.title||b.textContent;b.title=t;b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${I[a]||I[alias[a]]||I.shape}"/></svg><span>${t}</span>`});
 chips.querySelectorAll('button').forEach(b=>b.className=b.dataset.go==cur?'on':'');
}
const u2=ui;ui=()=>{u2();dress()};matchMedia('(max-width:760px)').onchange=ui;
const a2=act;act=a=>{
 if(a=='add'){want='any';$('file').accept='image/*,video/*,audio/*';$('file').value='';$('file').click();return}
 if(a=='exp')return a2(cur=='video'?'export':cur=='banner'?'bpng':'pdf');
 const vid=cur=='video',list=(vid?P.v.clips:P.sk.items).filter(o=>sel.includes(o.id));
 const tools={bw:o=>o.sa=o.sa?0:1,bright:o=>o.br=o.br>=1.4?.8:+(o.br+.2).toFixed(1),opac:o=>o.op=o.op<=.25?1:o.op-.25,
  speed:o=>{if(o.kind!='video'&&o.kind!='audio')return;const n={.5:1,1:1.5,1.5:2,2:.5}[o.speed]||1;o.dur=o.dur*o.speed/n;o.speed=n;say('Speed '+n+'x')},
  filter:o=>{const l=['none','mono','vintage','punch','cinema','teal'];o.look=l[(l.indexOf(o.look)+1)%l.length];say('Filter: '+o.look)},
  fade:o=>o.fin=o.fout=o.fin?0:.5,mutec:o=>{o.vol=o.vol?0:1;say(o.vol?'Sound on':'Sound off')}};
 if(tools[a]||a=='front'||a=='back'){if(!list.length)return say('Tap an item first');
  if(tools[a])list.forEach(tools[a]);else{const rest=P.sk.items.filter(o=>!sel.includes(o.id));P.sk.items=a=='front'?[...rest,...list]:[...list,...rest]}return commit()}
 a2(a)};
const pickFiles=$('file').onchange;
$('file').onchange=async e=>{const routed=want=='any';
 if(routed){const pics=[...e.target.files].every(f=>f.type.startsWith('image'));want=pics&&cur!='video'?'img':'media';if(want=='media'){cur='video';open=true;mode='V'}}
 await pickFiles(e);if(routed){ui();focus()}};
/* fixes kept out of app.js */
const t0=timeline;timeline=()=>{t0();const r=$('tl').querySelector('.ruler');r.onpointerdown=e=>{stop();T=Math.max(0,(e.clientX-r.getBoundingClientRect().left)/$('zm').value);frame()}};$('zm').oninput=timeline;
snapFrame=()=>{stop();rec={stop(){}};frame();const t=T.toFixed(2);$('vc').toBlob(b=>dl('frame-'+t+'s.png',b,'image/png'));rec=null;frame()};
if(innerWidth<=760)$('side').hidden=true;
ui();focus();
})();

