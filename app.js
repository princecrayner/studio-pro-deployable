
'use strict';
const $=id=>document.getElementById(id),
      uid=()=>Math.random().toString(36).slice(2,9),
      mk=t=>document.createElement(t),
      clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

const PRE={
  'ASUS ExpertBook B1400':[323.4,215.6],
  'MacBook Air 13"':[304.1,215.0],
  'MacBook Pro 14"':[312.6,221.2],
  '13 inch generic':[304,212],
  '14 inch generic':[324,220],
  '15.6 inch generic':[360,235],
  '16 inch generic':[356,251],
  'Custom':null
};

const fresh=()=>({
  sk:{
    preset:'ASUS ExpertBook B1400', view:'deck', W:323.4, H:215.6, unit:'mm', dpi:300,
    bleed:2.5, safe:3, corner:8, art:true, cuts:true, guides:true, marks:true, grid:true,
    lockCuts:false, spot:'CutContour',
    layout:'ANSI', mode:'keys', kx:19, ky:14, kw:285, rh:18, gap:2, rad:2,
    items:[]
  },
  v:{
    clips:[], mute:[0,0,0], lock:[0,0,0], ripple:false, duck:.35,
    res:'1280x720', fps:30, mbps:8, ratio:'16:9'
  }
});

let P=fresh(), A={}, U={}, IMG={}, M={}, hist=[], hi=-1, mode='S', sel=[],
    z=2, ox=20, oy=20, T=0, playing=false, rec=null, pen=null, want='', raf=0, db, AC, dest, last=0;

const url=k=>U[k]||(U[k]=URL.createObjectURL(A[k]));
function img(k){
  if(!IMG[k]){IMG[k]=new Image();IMG[k].onload=()=>draw();IMG[k].src=url(k)}
  return IMG[k];
}
const say=s=>{$('msg').textContent=s;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').textContent='',4500)};

function save(){
  if(!db)return;
  const t=db.transaction('p','readwrite');
  t.objectStore('p').put({P,A},1);
  t.oncomplete=()=>say('Saved offline');
  t.onerror=()=>say('Save failed — back up now');
}
function commit(){
  const s=JSON.stringify(P);
  if(s!==hist[hi]){
    hist=hist.slice(Math.max(0,hi-59),hi+1);
    hist.push(s); hi=hist.length-1; save();
  }
  ui();
}
function jump(d){
  if(hist[hi+d]){hi+=d;P=JSON.parse(hist[hi]);sel=[];stop();save();ui()}
}
function dl(name,data,type){
  const a=mk('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));
  a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),9e3);
}

/* ===== GEOMETRY (mm) ===== */
function pts(o){
  let p=[]; const w=o.w, h=o.h;
  if(o.p) p=o.p.map(q=>[q[0]*w,q[1]*h]);
  else {
    const r=Math.min(o.rad||0,w/2,h/2);
    [[w-r,r,-90],[w-r,h-r,0],[r,h-r,90],[r,r,180]].forEach(c=>{
      for(let i=0;i<7;i++){
        const a=(c[2]+i*15)*Math.PI/180;
        p.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]);
      }
    });
  }
  const a=(o.r||0)*Math.PI/180, C=Math.cos(a), S=Math.sin(a);
  return p.map(q=>{
    const x=(q[0]-w/2)*(o.fx?-1:1), y=(q[1]-h/2)*(o.fy?-1:1);
    return [o.x+w/2+x*C-y*S, o.y+h/2+x*S+y*C];
  });
}
const bbox=o=>{
  const p=pts(o), x=p.map(q=>q[0]), y=p.map(q=>q[1]);
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
};
const outline=o=>o.type=='cut'?o:o.border>0?{...o,x:o.x-o.border,y:o.y-o.border,w:o.w+2*o.border,h:o.h+2*o.border,rad:o.border+1,p:null}:null;
const cutList=()=>[{x:0,y:0,w:P.sk.W,h:P.sk.H,rad:P.sk.corner},...P.sk.items.map(outline).filter(Boolean)];

function genKeys(){
  const s=P.sk;
  if(s.view=='lid') return say('Lid view has no keyboard cutouts');
  s.items=s.items.filter(o=>!o.gen);
  const gap=Math.max(1.5,s.gap),
        u=(s.kw*(s.layout=='compact'?.95:1))/15,
        add=(x,y,w,h,extra)=>s.items.push({id:uid(),type:'cut',gen:1,x,y,w,h,rad:Math.min(s.rad,h/3,w/3),...extra});
  const iso=s.layout=='ISO',
        rows=[
          Array(14).fill(15/14),
          [...Array(13).fill(1),2],
          [1.5,...Array(12).fill(1),iso?-1.5:1.5],
          iso?[1.75,...Array(12).fill(1),-1.25]:[1.75,...Array(11).fill(1),2.25],
          iso?[1.25,...Array(11).fill(1),2.75]:[2.25,...Array(10).fill(1),2.75],
          [1.25,1,1.25,1.25,5.25,1,1]
        ];
  if(s.mode=='keys'){
    let y=s.ky;
    rows.forEach((row,i)=>{
      const h=i?s.rh:s.rh*.6; let x=s.kx;
      row.forEach(k=>{
        if(k>0) add(x+gap/2,y+gap/2,k*u-gap,h-gap);
        x+=Math.abs(k)*u;
      });
      if(iso&&i==2){
        const w=1.5*u-gap, H=h+s.rh-gap, n=.25*u/w, m=(h-gap/2)/H;
        add(x-1.5*u+gap/2,y+gap/2,w,H,{p:[[0,0],[1,0],[1,1],[n,1],[n,m],[0,m]]});
      }
      if(i==5){
        const q=h/2;
        [[0,q],[1,0],[1,q],[2,q]].forEach(a=>add(x+a[0]*u+gap/2,y+a[1]+gap/2,u-gap,q-gap));
      }
      y+=h;
    });
  }
  if(s.mode=='tray') add(s.kx,s.ky,u*15,s.rh*5.6,{rad:4});
  // Touchpad
  add(s.W/2-55,s.ky+s.rh*5.6+8,110,65,{rad:4});
  // Power button
  add(s.W-s.kx-12,Math.max(2,s.ky-11),12,8,{rad:2});
  // Hinge vents
  for(let i=0;i<8;i++) add(s.kx+i*6,3,3,7,{rad:1.5});
  say('Generated '+s.layout+' cutouts');
  commit();
}

/* ===== SKIN DRAWING ===== */
function path(g,p){
  g.beginPath();
  p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));
  g.closePath();
}
function keyed(i,tol){
  const k='k'+i.src+tol;
  if(IMG[k]) return IMG[k];
  const c=mk('canvas'); c.width=i.width; c.height=i.height;
  const g=c.getContext('2d'); g.drawImage(i,0,0);
  const d=g.getImageData(0,0,c.width,c.height), a=d.data, b=[a[0],a[1],a[2]];
  for(let n=0;n<a.length;n+=4){
    if(Math.abs(a[n]-b[0])+Math.abs(a[n+1]-b[1])+Math.abs(a[n+2]-b[2])<tol) a[n+3]=0;
  }
  g.putImageData(d,0,0);
  return IMG[k]=c;
}
function art(g,o){
  if(o.type=='cut') return;
  g.save();
  if(o.border>0){g.fillStyle='#fff';path(g,pts(outline(o)));g.fill()}
  g.translate(o.x+o.w/2,o.y+o.h/2);
  g.rotate((o.r||0)*Math.PI/180);
  g.scale(o.fx?-1:1,o.fy?-1:1);
  g.globalAlpha=o.op;
  g.filter=`brightness(${o.br}) contrast(${o.ct}) saturate(${o.sa})`;
  if(o.type=='image'){
    const i=img(o.a);
    if(i.width) g.drawImage(o.key?keyed(i,o.key):i,-o.w/2,-o.h/2,o.w,o.h);
  } else if(o.type=='shape'){
    g.fillStyle=o.color;
    path(g,pts({...o,x:-o.w/2,y:-o.h/2,r:0,fx:0,fy:0}));
    g.fill();
  } else {
    g.fillStyle=o.color;
    g.font=`bold ${o.h}px sans-serif`;
    g.textAlign='center'; g.textBaseline='middle';
    if(!o.curve) g.fillText(o.text,0,0,o.w);
    else {
      const R=o.w*50/o.curve, tot=g.measureText(o.text).width;
      let a=-tot/2/R;
      for(const ch of o.text){
        const d=g.measureText(ch).width/R;
        g.save(); g.translate(0,R); g.rotate(a+d/2);
        g.fillText(ch,0,-R); g.restore(); a+=d;
      }
    }
  }
  g.restore();
}
function drawSkin(){
  const c=$('sc'), g=c.getContext('2d'), s=P.sk;
  c.width=c.clientWidth; c.height=c.clientHeight;
  g.save(); g.translate(ox,oy); g.scale(z,z);

  // Drop shadow behind laptop base
  g.save();
  g.shadowColor='rgba(0,0,0,.45)'; g.shadowBlur=16; g.shadowOffsetY=6;
  g.fillStyle='#f8fafc';
  path(g,pts(cutList()[0])); g.fill();
  g.restore();

  // Clip artwork to bleed
  if(s.art){
    g.save();
    path(g,pts({x:-s.bleed,y:-s.bleed,w:s.W+2*s.bleed,h:s.H+2*s.bleed,rad:s.corner+s.bleed}));
    g.clip();
    s.items.forEach(o=>art(g,o));
    g.restore();
  }

  // Optional 10mm grid
  if(s.grid){
    g.strokeStyle='rgba(100,116,139,.18)'; g.lineWidth=.4/z;
    g.beginPath();
    for(let x=0;x<=s.W;x+=10){g.moveTo(x,0);g.lineTo(x,s.H)}
    for(let y=0;y<=s.H;y+=10){g.moveTo(0,y);g.lineTo(s.W,y)}
    g.stroke();
  }

  const line=(p,col,w=1)=>{g.strokeStyle=col;g.lineWidth=w/z;path(g,p);g.stroke()};
  if(s.cuts) cutList().forEach(o=>line(pts(o),'#ff007f',1.2));
  if(s.guides){
    g.setLineDash([3,2]);
    line(pts({x:-s.bleed,y:-s.bleed,w:s.W+2*s.bleed,h:s.H+2*s.bleed,rad:s.corner}),'#facc15',1);
    line(pts({x:s.safe,y:s.safe,w:s.W-2*s.safe,h:s.H-2*s.safe,rad:Math.max(0,s.corner-s.safe)}),'#38bdf8',1);
    g.setLineDash([]);
  }
  sel.forEach(id=>{
    const o=s.items.find(q=>q.id==id);
    if(o){
      const b=bbox(o);
      g.strokeStyle='#ffffff'; g.lineWidth=2/z;
      g.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
    }
  });
  if(pen) pen.forEach(q=>{g.fillStyle='#ff007f';g.fillRect(q[0]-1.5,q[1]-1.5,3,3)});

  g.fillStyle='#e2e8f0'; g.font=`${12/z}px sans-serif`;
  const k={mm:1,cm:.1,in:1/25.4,px:s.dpi/25.4}[s.unit];
  g.fillText((s.view=='lid'?'LID: top is opening edge':'DECK: top is hinge edge')+` • ${+(s.W*k).toFixed(2)} × ${+(s.H*k).toFixed(2)} ${s.unit}`,0,-s.bleed-6/z);
  g.fillText(s.view=='lid'?'Hinge edge':'Front edge (nearest you)',0,s.H+s.bleed+15/z);
  g.restore();

  $('sbadge').textContent=`${s.preset} • ${Math.round(z*100/2)}% zoom • ${s.items.length} objects`;
}

/* ===== PRINT EXPORTS ===== */
function render(){
  const s=P.sk, m=s.bleed+10, k=s.dpi/25.4, c=mk('canvas');
  c.width=Math.round((s.W+2*m)*k); c.height=Math.round((s.H+2*m)*k);
  const g=c.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height);
  g.scale(k,k); g.translate(m,m);
  if(s.art){
    g.save();
    path(g,pts({x:-s.bleed,y:-s.bleed,w:s.W+2*s.bleed,h:s.H+2*s.bleed}));
    g.clip();
    s.items.forEach(o=>art(g,o));
    g.restore();
  }
  if(s.marks){
    g.fillStyle='#000';
    [[-m+3,-m+3],[s.W+m-8,-m+3],[-m+3,s.H+m-8]].forEach(q=>g.fillRect(q[0],q[1],5,5));
    g.lineWidth=.2; g.beginPath();
    [0,s.W].forEach(x=>[[-m,-s.bleed-1],[s.H+s.bleed+1,s.H+m]].forEach(y=>{g.moveTo(x,y[0]);g.lineTo(x,y[1])}));
    [0,s.H].forEach(y=>[[-m,-s.bleed-1],[s.W+s.bleed+1,s.W+m]].forEach(x=>{g.moveTo(x[0],y);g.lineTo(x[1],y)}));
    g.stroke();
  }
  return {c,m};
}
const D=q=>q.map(a=>a.map(n=>n.toFixed(3)).join(' '));
function svg(cutOnly){
  const s=P.sk, m=s.bleed+10, W=s.W+2*m, H=s.H+2*m; let a='';
  if(!cutOnly){const r=render();a=`<g id="Artwork"><image x="${-m}" y="${-m}" width="${W}" height="${H}" href="${r.c.toDataURL()}"/></g>`}
  const cuts=cutList().map(o=>`<path d="M${D(pts(o)).join('L')}Z"/>`).join('');
  dl(cutOnly?'cut-only.svg':'layered-skin.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="${-m} ${-m} ${W} ${H}">${a}<g id="${s.spot.replace(/[^\w-]/g,'')}" fill="none" stroke="#ff00ff" stroke-width="0.076">${cuts}</g></svg>`,'image/svg+xml');
}
function dxf(){
  let o='0\nSECTION\n2\nENTITIES\n';
  cutList().forEach(c=>{
    o+='0\nPOLYLINE\n8\nCutContour\n66\n1\n70\n1\n';
    pts(c).forEach(p=>o+=`0\nVERTEX\n8\nCutContour\n10\n${p[0]}\n20\n${P.sk.H-p[1]}\n`);
    o+='0\nSEQEND\n';
  });
  dl('cut-paths-mm.dxf',o+'0\nENDSEC\n0\nEOF\n','application/dxf');
}
function pdf(){
  const s=P.sk,{c,m}=render(),f=72/25.4,W=(s.W+2*m)*f,H=(s.H+2*m)*f,jpg=atob(c.toDataURL('image/jpeg',.95).split(',')[1]);
  let st=`q ${W} 0 0 ${H} 0 0 cm /I Do Q /CS CS 1 SCN 0.25 w\n`;
  cutList().forEach(o=>{st+=pts(o).map((p,i)=>`${((p[0]+m)*f).toFixed(2)} ${(H-(p[1]+m)*f).toFixed(2)} ${i?'l':'m'}`).join(' ')+' h S\n'});
  const n=s.spot.replace(/[^\w-]/g,''),
        o=[
          '<</Type/Catalog/Pages 2 0 R>>',
          '<</Type/Pages/Kids[3 0 R]/Count 1>>',
          `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>/ColorSpace<</CS[/Separation/${n}/DeviceCMYK<</FunctionType 2/Domain[0 1]/C0[0 0 0 0]/C1[0 1 0 0]/N 1>>]>>>>>>`,
          `<</Length ${st.length}>>stream\n${st}\nendstream`,
          `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n${jpg}\nendstream`
        ];
  let out='%PDF-1.4\n';
  const off=o.map((b,i)=>{const at=out.length;out+=`${i+1} 0 obj\n${b}\nendobj\n`;return at});
  const x=out.length;
  out+=`xref\n0 6\n0000000000 65535 f \n`+off.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  dl('print-ready-skin.pdf',Uint8Array.from(out,ch=>ch.charCodeAt(0)),'application/pdf');
}
function spec(){
  const s=P.sk;
  dl('spec-sheet.html',`<meta charset="utf-8"><style>body{font:14px sans-serif;max-width:680px;margin:24px auto;line-height:1.5}</style><h1>Cut Job Spec Sheet</h1><p><b>Template:</b> ${s.preset} (${s.view})</p><p><b>Size:</b> ${s.W} × ${s.H} mm | <b>Bleed:</b> ${s.bleed} mm | <b>Safe:</b> ${s.safe} mm | <b>DPI:</b> ${s.dpi}</p><p><b>Spot Colour:</b> ${s.spot} — Print at 100% scale (no fit-to-page).</p><h2>Test-Fit Checklist</h2>${['Measure actual device with ruler/calipers','Do a plain paper test print first','Verify keyboard, touchpad, power button & vent alignment','Verify lid/deck orientation','Keep vents & sensors clear'].map(t=>'<p>☐ '+t+'</p>').join('')}`,'text/html');
}

/* ===== VIDEO ENGINE ===== */
const TOT=()=>Math.max(1,...P.v.clips.map(c=>c.start+c.dur));
function media(c){
  if(M[c.id]) return M[c.id];
  if(c.kind=='text') return {};
  if(c.kind=='img') return {el:img(c.a)};
  const el=mk(c.kind=='audio'?'audio':'video');
  el.src=url(c.a); el.preload='auto'; el.playsInline=true;
  el.onseeked=el.onloadeddata=()=>draw();
  AC=AC||new AudioContext();
  dest=dest||AC.createMediaStreamDestination();
  const gain=AC.createGain();
  AC.createMediaElementSource(el).connect(gain);
  gain.connect(AC.destination); gain.connect(dest);
  return M[c.id]={el,gain};
}
function frame(){
  const cv=$('vc'), v=P.v, [rw,rh]=v.res.split('x').map(Number);
  const W=rec?rw:720, H=Math.round(W*rh/rw);
  if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
  const g=cv.getContext('2d');
  const hold=playing&&v.clips.some(c=>c.kind=='video'&&T>=c.start&&T<c.start+c.dur&&(media(c).el.seeking||media(c).el.readyState<2));
  if(!hold){g.fillStyle='#000';g.fillRect(0,0,W,H)}
  const on=c=>T>=c.start&&T<c.start+c.dur,
        talk=v.clips.some(c=>on(c)&&c.track==0&&c.kind=='video'&&c.vol>0&&!v.mute[0]);
  Object.keys(M).forEach(id=>{
    if(!v.clips.some(c=>c.id==id&&on(c))){M[id].el.pause();M[id].gain.gain.value=0}
  });
  [...v.clips].sort((a,b)=>a.track-b.track||a.start-b.start).forEach(c=>{
    if(!on(c)) return;
    const t=T-c.start, {el,gain}=media(c),
          fi=c.fin?clamp(t/c.fin,0,1):1,
          fo=c.fout?clamp((c.dur-t)/c.fout,0,1):1;
    if(gain){
      const want=c.in+t*c.speed;
      el.playbackRate=c.speed;
      if(Math.abs(el.currentTime-want)>(playing?1:.04)&&!el.seeking) el.currentTime=want;
      if(playing&&el.paused&&!el.ended) el.play().catch(()=>{});
      if(!playing) el.pause();
      gain.gain.value=v.mute[c.track]?0:c.vol*fi*fo*(c.track==2&&talk?v.duck:1);
    }
    if(c.kind=='audio'||(c.track<2&&v.mute[c.track]&&c.kind!='video')) return;
    g.save();
    g.globalAlpha=(c.trans=='wipe'?1:fi)*(c.trans=='dissolve'?1:fo);
    if(c.trans=='wipe'){g.beginPath();g.rect(0,0,W*fi,H);g.clip()}
    const look={
      none:'', mono:'grayscale(1)', vintage:'sepia(.55)',
      punch:'contrast(1.25) saturate(1.3)',
      cinema:'contrast(1.18) saturate(1.15) brightness(.95)',
      teal:'hue-rotate(-10deg) saturate(1.25) contrast(1.1)'
    }[c.look]||'';
    if(c.exp!=1||c.con!=1||c.sat!=1||c.blur||look)
    g.filter=`brightness(${c.exp}) contrast(${c.con}) saturate(${c.sat}) blur(${c.blur||0}px) ${look}`;
    if(c.kind=='text'){
      const x=W*(.5+c.x/100), y=H*(.5+c.y/100), s=H*.065*c.scale;
      g.font=`bold ${s}px sans-serif`;
      g.textAlign='center'; g.textBaseline='middle';
      const tw=g.measureText(c.text).width;
      g.fillStyle='rgba(0,0,0,.68)';
      g.fillRect(x-tw/2-s*.4,y-s*.7,tw+s*.8,s*1.4);
      g.fillStyle=c.tcol||'#ffffff';
      g.fillText(c.text,x,y);
    } else {
      const sw=el.videoWidth||el.width, sh=el.videoHeight||el.height;
      if(sw){
        const k=Math.min(W/sw,H/sh)*c.scale, w=sw*k, h=sh*k;
        let src=el;
        if(c.chroma) src=chroma(el,Math.min(sw,W),Math.min(sh,H),c.chroma);
        const dx=(W-w)/2+W*c.x/100, dy=(H-h)/2+H*c.y/100;
        g.drawImage(src,dx,dy,w,h);
        if(c.temp){
          g.filter='none'; g.globalCompositeOperation='soft-light';
          g.globalAlpha*=Math.abs(c.temp);
          g.fillStyle=c.temp>0?'#ff8a00':'#0077ff';
          g.fillRect(dx,dy,w,h);
        }
      }
    }
    g.restore();
  });
  $('seek').max=TOT(); $('seek').value=T;
  $('tc').textContent=`${T.toFixed(2)} / ${TOT().toFixed(2)} s`;
  const ph=$('ph'); if(ph) ph.style.left=T*$('zm').value+'px';
}
const off=mk('canvas');
function chroma(el,w,h,tol){
  off.width=w; off.height=h;
  const g=off.getContext('2d',{willReadFrequently:true});
  g.drawImage(el,0,0,w,h);
  const d=g.getImageData(0,0,w,h), a=d.data;
  for(let i=0;i<a.length;i+=4) if(a[i+1]-Math.max(a[i],a[i+2])>100-tol*100) a[i+3]=0;
  g.putImageData(d,0,0); return off;
}
function loop(now){
  if(!playing) return;
  const c=P.v.clips.find(c=>c.kind=='video'&&T>=c.start&&T<c.start+c.dur), el=c&&M[c.id]&&M[c.id].el;
  if(el&&!el.paused&&!el.seeking&&!el.ended&&el.readyState>2) T=Math.max(T,c.start+(el.currentTime-c.in)/c.speed);
  else T+=Math.min(.1,(now-last)/1000);
  last=now;
  if(rec) say('Exporting '+Math.round(100*T/TOT())+'%');
  if(T>=TOT()){T=TOT()-.001;frame();return stop()}
  frame(); requestAnimationFrame(loop);
}
function play(){
  if(playing) return stop();
  if(T>=TOT()-.05) T=0;
  playing=true; if(AC) AC.resume();
  last=performance.now(); requestAnimationFrame(loop);
}
function stop(){
  playing=false;
  Object.values(M).forEach(m=>m.el.pause());
  if(rec){rec.stop();rec=null}
}
function exportVideo(){
  if(!window.MediaRecorder||!P.v.clips.length) return say('Add clips first (MediaRecorder required)');
  stop(); T=0;
  const type=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  P.v.clips.forEach(media);
  rec={stop(){}}; frame();
  const s=$('vc').captureStream(+P.v.fps);
  if(dest&&dest.stream.getAudioTracks()[0]) s.addTrack(dest.stream.getAudioTracks()[0]);
  const r=new MediaRecorder(s,{mimeType:type,videoBitsPerSecond:P.v.mbps*1e6}), data=[];
  r.ondataavailable=e=>data.push(e.data);
  r.onstop=()=>{dl('movie.'+(type.includes('mp4')?'mp4':'webm'),new Blob(data),type);say('Export complete!');draw()};
  setTimeout(()=>{r.start(1000);rec=r;play()},500);
}
function snapFrame(){
  frame();
  $('vc').toBlob(b=>dl('frame-'+T.toFixed(2)+'s.png',b,'image/png'));
  say('Saved current frame PNG');
}
function newClip(o){
  const c={id:uid(),track:0,start:T,in:0,dur:5,max:1e9,speed:1,vol:1,fin:0,fout:0,trans:'fade',x:0,y:0,scale:1,exp:1,con:1,sat:1,blur:0,temp:0,look:'none',chroma:0,tcol:'#ffffff',...o};
  P.v.clips.push(c); sel=[c.id]; return c;
}
const waves={};
function wave(c,cv){
  const paint=p=>{const g=cv.getContext('2d');g.fillStyle='rgba(255,255,255,.85)';p.forEach((v,i)=>g.fillRect(i,20-v*20,1,v*20))};
  if(waves[c.a]) return paint(waves[c.a]);
  AC=AC||new AudioContext();
  A[c.a].arrayBuffer().then(b=>AC.decodeAudioData(b)).then(b=>{
    const d=b.getChannelData(0), n=Math.floor(d.length/300);
    paint(waves[c.a]=Array.from({length:300},(_,i)=>{let m=0;for(let j=i*n;j<(i+1)*n;j+=50)m=Math.max(m,Math.abs(d[j]));return m}));
  }).catch(()=>{});
}
function timeline(){
  const tl=$('tl'), v=P.v, Z=+$('zm').value, totalW=(TOT()+10)*Z;
  tl.innerHTML='';
  const ruler=mk('div'); ruler.className='ruler'; ruler.style.width=totalW+'px';
  for(let s=0;s<=Math.ceil(TOT()+10);s++){
    const tick=mk('span');
    tick.style.cssText=`position:absolute;left:${s*Z}px;top:4px;border-left:1px solid var(--ln);padding-left:3px;height:14px`;
    tick.textContent=s+'s'; ruler.append(tick);
  }
  ruler.onpointerdown=e=>{T=Math.max(0,e.offsetX/Z);stop();frame()};
  tl.append(ruler);

  ['Video','Overlay / Text','Audio'].forEach((n,i)=>{
    const r=mk('div'); r.className='tr'; r.style.width=totalW+'px';
    const lab=mk('span'); lab.className='tr-label';
    lab.textContent=n+(v.mute[i]?' • Muted':'')+(v.lock[i]?' • Locked':'');
    r.append(lab);
    r.onpointerdown=e=>{if(e.target==r){T=e.offsetX/Z;stop();frame()}};

    v.clips.filter(c=>c.track==i).forEach(c=>{
      const d=mk('div');
      d.className='cl t'+i+(sel.includes(c.id)?' on':'');
      d.style.cssText=`left:${c.start*Z}px;width:${Math.max(16,c.dur*Z)}px`;
      d.innerHTML='<i class="l"></i><i></i>';
      d.prepend(c.text||c.name);
      if(c.kind=='audio'){const w=mk('canvas');w.width=300;w.height=20;d.append(w);wave(c,w)}
      d.onpointerdown=e=>{
        sel=[c.id]; stop();
        if(v.lock[i]) return ui();
        const x=e.clientX, o={...c}, edge=e.target.tagName=='I'?(e.target.className?'l':'r'):'';
        const move=q=>{
          let dx=(q.clientX-x)/Z;
          if(edge=='r') c.dur=clamp(o.dur+dx,.2,(o.max-o.in)/o.speed);
          else if(edge=='l'){
            dx=clamp(dx,Math.max(-o.start,-o.in/o.speed),o.dur-.2);
            c.start=o.start+dx; c.in=o.in+dx*o.speed; c.dur=o.dur-dx;
          } else if(q.shiftKey) c.in=clamp(o.in+dx,0,o.max-o.dur*o.speed);
          else {
            let s=Math.max(0,o.start+dx);
            [0,T,...v.clips.filter(k=>k!=c).map(k=>k.start+k.dur)].forEach(p=>{if(Math.abs(s-p)*Z<8)s=p});
            c.start=s;
          }
          d.style.left=c.start*Z+'px'; d.style.width=Math.max(16,c.dur*Z)+'px';
        };
        const up=()=>{
          removeEventListener('pointermove',move); removeEventListener('pointerup',up);
          if(v.ripple&&edge=='r') v.clips.forEach(k=>{if(k.track==i&&k.start>o.start)k.start+=c.dur-o.dur});
          commit();
        };
        addEventListener('pointermove',move); addEventListener('pointerup',up);
      };
      r.append(d);
    });
    tl.append(r);
  });
  const ph=mk('div'); ph.id='ph'; ph.style.left=T*Z+'px'; tl.append(ph);
}

/* ===== UI & ACTIONS ===== */
function form(title,o,fields){
  const d=mk('details'); d.open=true; d.innerHTML=`<summary>${title}</summary>`;
  fields.split(',').forEach(f=>{
    const[k,label,opts]=f.split(':'), l=mk('label'); l.textContent=label;
    let i;
    if(opts){i=mk('select');opts.split('|').forEach(t=>i.add(new Option(t)));i.value=o[k]}
    else {
      i=mk('input'); const v=o[k];
      if(typeof v=='boolean'){i.type='checkbox';i.checked=v}
      else {i.type=(k=='color'||k=='tcol')?'color':typeof v=='number'?'number':'text';i.step='any';i.value=v}
    }
    i.onchange=()=>{
      o[k]=i.type=='checkbox'?i.checked:typeof o[k]=='number'?(+i.value||0):i.value;
      if(k=='preset'&&PRE[o[k]])[o.W,o.H]=PRE[o[k]];
      if(k=='speed') o.speed=clamp(o.speed,.25,4);
      if(k=='dpi') o.dpi=clamp(o.dpi,72,600);
      commit();
    };
    l.append(i); d.append(l);
  });
  $('side').append(d);
}
function ui(){
  $('S').hidden=mode!='S'; $('V').hidden=mode!='V';
  $('mS').className=mode=='S'?'on':''; $('mV').className=mode=='V'?'on':'';
  const btn=mode=='S'
    ? 'img:Add image,text:Text,shape:Shape,keys:Generate Cutouts:cut-btn,fillLid:Fill Art to Bleed,pen:Pen Path,sep:,rot:Rot 90°,fx:Flip H,fy:Flip V,mid:Center,dup:Dup,del:Del:danger,fit:Fit,sep:,pdf:Export PDF:primary,svg:Layered SVG,cut:Cut-only SVG,dxf:DXF,png:PNG,spec:Spec'
    : 'import:Import Media:primary,title:Add Title,split:Split,freeze:Snap Frame,dup:Dup,del:Del:danger,sep:,m0:Mute Vid,m1:Mute Ovl,m2:Mute Aud,l0:Lock Vid,l1:Lock Ovl,l2:Lock Aud,sep:,export:Export Video:cut-btn';
  const ico={
  import:'M12 5v14M5 12h14', title:'M5 7V4h14v3M12 4v16M9 20h6',
  split:'M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4',
  freeze:'M4 8h4l2-3h4l2 3h4v11H4zM9 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  dup:'M9 9h11v11H9zM5 15H4V4h11v1', del:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  sound:'M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 0 1 0 8',
  muted:'M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6',
  locked:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  unlocked:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8-1',
  export:'M12 16V4M7 9l5-5 5 5M4 20h16'
};
const mob=mode=='V'&&matchMedia('(max-width:760px)').matches;
$('bar').classList.toggle('icons',mob);
$('bar').innerHTML=btn.split(',').map(b=>{
  const[a,n,cls]=b.split(':');
  if(a=='sep') return '<div class="sep"></div>';
  if(!mob) return `<button data-a="${a}" class="${cls||''}">${n}</button>`;
  let key=a, label=n, on=false;
  const m=a.match(/^([ml])(\d)$/);
  if(m){
    on=!!P.v[m[1]=='m'?'mute':'lock'][m[2]];
    key=m[1]=='m'?(on?'muted':'sound'):(on?'locked':'unlocked');
    label=['Video','Overlay','Audio'][m[2]];
  }
  return `<button data-a="${a}" class="${cls||''}${on?' on':''}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24"><path d="${ico[key]}"/></svg><span>${label}</span></button>`;
}).join('');
  $('side').innerHTML='';
  const list=mode=='S'?P.sk.items:P.v.clips, o=list.find(q=>q.id==sel[0]);
  if(mode=='S'){
    if(o) form('Selection',o,'x:X mm,y:Y mm,w:Width,h:Height,r:Angle'+(o.type=='cut'?',rad:Corner':',border:Cut border mm,op:Opacity,br:Brightness,ct:Contrast,sa:Saturation')+(o.type=='image'?',key:Remove bg 0-200':'')+(o.type=='text'?',text:Text,curve:Curve,color:Colour':'')+(o.type=='shape'?',rad:Corner,color:Colour':''));
    form('Device & Size',P.sk,'preset:Template:'+Object.keys(PRE).join('|')+',view:Surface:deck|lid,W:Width mm,H:Height mm,unit:Units:mm|cm|in|px,dpi:DPI,bleed:Bleed mm,safe:Safe mm,corner:Corner mm');
    form('Keyboard Cutouts',P.sk,'layout:Layout:ANSI|ISO|compact,mode:Cut mode:keys|tray|none,kx:Left mm,ky:Top mm,kw:Width mm,rh:Row pitch,gap:Bridge mm,rad:Key corner');
    form('Layers & Guides',P.sk,'art:Show Artwork,cuts:Show CutContour,guides:Bleed/Safe Guides,grid:10mm Grid,marks:Reg Marks,lockCuts:Lock Cuts,spot:Spot Name');
  } else {
    if(o) form('Selected Clip',o,(o.kind=='text'?'text:Text,tcol:Text Colour,':'')+'start:Start s,dur:Length s,in:Source In,speed:Speed,vol:Volume,fin:Fade In s,fout:Fade Out s,trans:Transition:fade|dissolve|wipe,x:X %,y:Y %,scale:Scale,exp:Exposure,con:Contrast,sat:Saturation,blur:Blur px,temp:Warmth -1..1,look:LUT Look:none|mono|vintage|punch|cinema|teal,chroma:Green Key 0-1');
    form('Project & Export',P.v,'ripple:Ripple Edits,duck:Music Duck,res:Resolution:1280x720|1920x1080|1080x1920,fps:FPS,mbps:Bitrate Mb/s');
    timeline();
  }
  draw();
}
function draw(){if(!raf) raf=requestAnimationFrame(()=>{raf=0;mode=='S'?drawSkin():playing||frame()})}
function addItem(o){
  const s=P.sk, i={id:uid(),x:s.W/2-30,y:s.H/2-10,w:60,h:20,r:0,op:1,br:1,ct:1,sa:1,border:0,key:0,curve:0,color:'#3b82f6',text:'Your text',rad:3,...o};
  s.items.push(i); sel=[i.id]; commit();
}
function act(a){
  const s=P.sk, v=P.v, S=mode=='S', list=S?s.items:v.clips, cur=list.filter(o=>sel.includes(o.id));
  const pick=(w,acc)=>{want=w;$('file').accept=acc;$('file').value='';$('file').click()};
  if(a=='undo') jump(-1);
  else if(a=='redo') jump(1);
  else if(a=='theme') document.body.classList.toggle('light');
  else if(a=='panel'){$('side').hidden=!$('side').hidden;draw()}
  else if(a=='backup'){
    say('Packing backup...');
    Promise.all(Object.entries(A).map(([k,b])=>new Promise(r=>{const f=new FileReader();f.onload=()=>r([k,f.result]);f.readAsDataURL(b)})))
      .then(e=>dl('studio-backup.json',JSON.stringify({P,A:Object.fromEntries(e)}),'application/json'));
  }
  else if(a=='open') pick('open','.json');
  else if(a=='reset'){if(sel!='reset'){sel='reset';say('Click New again to clear');return}P=fresh();sel=[];commit()}
  else if(a=='img') pick('img','image/*');
  else if(a=='import') pick('media','video/*,audio/*,image/*');
  else if(a=='text') addItem({type:'text'});
  else if(a=='shape') addItem({type:'shape',h:40});
  else if(a=='keys') genKeys();
  else if(a=='fillLid'){
    const im=s.items.find(o=>o.type=='image'&&(sel.includes(o.id)||true));
    if(!im) return say('Add an image first');
    im.x=-s.bleed; im.y=-s.bleed; im.w=s.W+2*s.bleed; im.h=s.H+2*s.bleed;
    commit(); say('Scaled artwork to fill bleed area');
  }
  else if(a=='pen'){
    if(!pen){pen=[];say('Click canvas points, then click Pen Path again')}
    else {
      if(pen.length>2){
        const x=pen.map(q=>q[0]), y=pen.map(q=>q[1]), X=Math.min(...x), Y=Math.min(...y),
              w=Math.max(...x)-X||1, h=Math.max(...y)-Y||1, p=[];
        pen.forEach((q,i)=>{
          const n=pen.length, b=pen[(i+1)%n], c=pen[(i+2)%n],
                m=[(q[0]+b[0])/2,(q[1]+b[1])/2], e=[(b[0]+c[0])/2,(b[1]+c[1])/2];
          for(let t=0;t<1;t+=.125) p.push([((1-t)**2*m[0]+2*t*(1-t)*b[0]+t*t*e[0]-X)/w,((1-t)**2*m[1]+2*t*(1-t)*b[1]+t*t*e[1]-Y)/h]);
        });
        pen=null; addItem({type:'cut',x:X,y:Y,w,h,p});
      } else {pen=null;draw()}
    }
  }
  else if(a=='rot'||a=='fx'||a=='fy'){cur.forEach(o=>a=='rot'?o.r=((o.r||0)+90)%360:o[a]=!o[a]);commit()}
  else if(a=='mid'&&cur.length){cur.forEach(o=>o.x=(s.W-o.w)/2);commit()}
  else if(a=='dup'){sel=cur.map(o=>{const c={...o,id:uid(),gen:0};if(S){c.x+=5;c.y+=5}else c.start+=c.dur;list.push(c);return c.id});commit()}
  else if(a=='del'){
    const keep=list.filter(o=>!sel.includes(o.id)||(!S&&v.lock[o.track]));
    if(!S&&v.ripple) cur.forEach(c=>keep.forEach(k=>{if(k.track==c.track&&k.start>c.start)k.start=Math.max(0,k.start-c.dur)}));
    if(S) s.items=keep; else {stop();v.clips=keep}
    sel=[]; commit();
  }
  else if(a=='fit'){const c=$('sc');z=Math.min(c.clientWidth/(s.W+36),c.clientHeight/(s.H+46));ox=(c.clientWidth-s.W*z)/2;oy=(c.clientHeight-s.H*z)/2;draw()}
  else if(a=='svg') svg();
  else if(a=='cut') svg(true);
  else if(a=='pdf') pdf();
  else if(a=='png') render().c.toBlob(b=>dl('print-ready-skin.png',b,'image/png'));
  else if(a=='dxf') dxf();
  else if(a=='spec') spec();
  else if(a=='title'){newClip({kind:'text',text:'Title Overlay',track:1,y:0});commit()}
  else if(a=='freeze') snapFrame();
  else if(a=='split'){
    cur.forEach(c=>{
      const t=T-c.start;
      if(t>.1&&t<c.dur-.1&&!v.lock[c.track]){
        v.clips.push({...c,id:uid(),start:T,in:c.in+t*c.speed,dur:c.dur-t,fin:0});
        c.dur=t; c.fout=0;
      }
    });
    commit();
  }
  else if(/^[ml]\d$/.test(a)){const k=v[a[0]=='m'?'mute':'lock'];k[a[1]]^=1;commit()}
  else if(a=='play') play();
  else if(a=='export') exportVideo();
  else if(a=='stop') stop();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)});
$('mS').onclick=()=>{stop();mode='S';sel=[];ui()};
$('mV').onclick=()=>{mode='V';sel=[];ui()};
$('seek').oninput=e=>{stop();T=+e.target.value;draw()};
$('zm').oninput=timeline;

$('file').onchange=async e=>{
  for(const f of e.target.files){
    if(want=='open'){
      try{
        const d=JSON.parse(await f.text()), n={};
        for(const k in d.A) n[k]=await(await fetch(d.A[k])).blob();
        P=d.P; A=n; U={}; IMG={}; sel=[]; commit(); say('Backup restored');
      }catch(x){say('Not a valid studio backup')}
      continue;
    }
    const k=uid(); A[k]=f;
    if(want=='img'){
      const i=img(k); await i.decode();
      addItem({type:'image',a:k,w:140,h:140*i.height/i.width});
    } else {
      const kind=f.type.startsWith('audio')?'audio':f.type.startsWith('image')?'img':'video',
            end=t=>Math.max(0,...P.v.clips.filter(c=>c.track==t).map(c=>c.start+c.dur)),
            track=kind=='audio'?2:kind=='img'?1:0;
      let max=1e9;
      if(kind!='img'){
        const m=mk(kind); m.src=url(k);
        await new Promise(r=>{m.onloadedmetadata=m.onerror=r});
        max=m.duration;
        if(!isFinite(max)){say('Cannot read '+f.name);continue}
      }
      newClip({a:k,kind,name:f.name,track,start:end(track),max,dur:kind=='img'?5:max});
      commit();
    }
  }
};

const sc=$('sc');
sc.onpointerdown=e=>{
  const s=P.sk, x=(e.offsetX-ox)/z, y=(e.offsetY-oy)/z;
  if(pen){pen.push([x,y]);return draw()}
  const hit=[...s.items].reverse().find(o=>{const b=bbox(o);return!(s.lockCuts&&o.type=='cut')&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]});
  if(!hit) sel=[];
  else if(e.shiftKey) sel=[...sel,hit.id];
  else if(!sel.includes(hit.id)) sel=[hit.id];
  const moving=s.items.filter(o=>hit&&sel.includes(o.id)).map(o=>[o,o.x,o.y]), o0=[ox,oy], px=e.clientX, py=e.clientY;
  sc.setPointerCapture(e.pointerId);
  sc.onpointermove=q=>{
    const dx=q.clientX-px, dy=q.clientY-py;
    if(!hit){ox=o0[0]+dx;oy=o0[1]+dy}
    else moving.forEach(([o,a,b])=>{
      o.x=Math.round(a+dx/z); o.y=Math.round(b+dy/z);
      if(Math.abs(o.x+o.w/2-s.W/2)<3) o.x=s.W/2-o.w/2;
      if(Math.abs(o.y+o.h/2-s.H/2)<3) o.y=s.H/2-o.h/2;
    });
    draw();
  };
  sc.onpointerup=()=>{sc.onpointermove=sc.onpointerup=null;commit()};
};
sc.onwheel=e=>{
  e.preventDefault();
  const k=e.deltaY<0?1.12:1/1.12;
  ox=e.offsetX-(e.offsetX-ox)*k; oy=e.offsetY-(e.offsetY-oy)*k; z*=k; draw();
};
onkeydown=e=>{
  if(/INPUT|SELECT/.test(e.target.tagName)) return;
  const k=e.key.toLowerCase(), arrows={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
  if(e.ctrlKey||e.metaKey){
    if(k=='z'){e.preventDefault();jump(e.shiftKey?1:-1)}
    if(k=='y'){e.preventDefault();jump(1)}
    return;
  }
  if(k=='delete'||k=='backspace') act('del');
  else if(k=='d') act('dup');
  else if(k=='r'&&mode=='S') act('rot');
  else if(k=='s'&&mode=='V') act('split');
  else if(k==' '&&mode=='V'){e.preventDefault();act('play')}
  else if(arrows[k]&&mode=='S'){
    e.preventDefault();
    P.sk.items.filter(o=>sel.includes(o.id)).forEach(o=>{o.x+=arrows[k][0];o.y+=arrows[k][1]});
    commit();
  }
};
onresize=draw;
matchMedia('(max-width:760px)').onchange=ui;

function start(){
  hist=[JSON.stringify(P)]; hi=0; ui(); act('fit');
  if(!P.sk.items.length) genKeys();
}
try{
  const q=indexedDB.open('studio',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('p');
  q.onerror=start;
  q.onsuccess=()=>{
    db=q.result;
    const g=db.transaction('p').objectStore('p').get(1);
    g.onsuccess=()=>{if(g.result){P=g.result.P;A=g.result.A}start()};
  };
}catch(e){start()}

if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
