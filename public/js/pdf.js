/* Aufbauplan als PDF: maßstäbliche Draufsicht, Detailblätter je Zelt, Positions- und Materialliste.
   Schreibt das PDF direkt als Vektoren, ohne fremde Bibliothek. Alle Maße in mm ab oben links. */
{
const K=72/25.4,n3=v=>+v.toFixed(3),nf=(v,d=1)=>v.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
/* Zeichenbreiten von Helvetica ab Leerzeichen, in Tausendstel */
const WD=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const SP={'–':150,'—':151,'„':132,'“':147,'”':148,'‘':145,'’':146,'•':149,'…':133,'€':128,'−':45};
const ansi=s=>[...String(s)].map(c=>{const n=SP[c]||c.codePointAt(0);return n<32?32:n<256?n:63});
const esc=s=>ansi(s).map(n=>n===40||n===41||n===92?'\\'+String.fromCharCode(n):n<127?String.fromCharCode(n):'\\'+n.toString(8).padStart(3,'0')).join('');
const width=(s,pt,b)=>ansi(s).reduce((a,n)=>a+(WD[n-32]||(n===215?584:556)),0)/1000*pt/K*(b?1.06:1);
const fit=(s,pt,max,b)=>{s=String(s);if(width(s,pt,b)<=max)return s;while(s.length>1&&width(s+'…',pt,b)>max)s=s.slice(0,-1);return s+'…'};
const rgb=c=>{const n=typeof c==='number'?c:parseInt(c.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>n3(v/255)).join(' ')};

class Pdf{
 constructor(w,h,titel){this.w=w;this.h=h;this.titel=titel;this.pages=[]}
 page(){this.pages.push([]);return this}
 op(s){this.pages[this.pages.length-1].push(s)}
 xy(x,y){return n3(x*K)+' '+n3((this.h-y)*K)}
 stil({f,s,w=.2,d}){return(f!==undefined?rgb(f)+' rg ':'')+(s!==undefined?rgb(s)+' RG ':'')+n3(w*K)+' w ['+(d||[]).map(v=>n3(v*K)).join(' ')+'] 0 d '}
 end({f,s},zu){return f!==undefined&&s!==undefined?(zu?'b':'B'):f!==undefined?'f':zu?'s':'S'}
 poly(P,o,zu=true){if(P.length<2)return;this.op(this.stil(o)+P.map((p,i)=>this.xy(...p)+(i?' l':' m')).join(' ')+' '+this.end(o,zu))}
 rect(x,y,w,h,o){this.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],o)}
 line(P,o){this.op('1 J 1 j '+this.stil(o)+P.map((p,i)=>this.xy(...p)+(i?' l':' m')).join(' ')+' S 0 J 0 j')}
 circ(x,y,r,o){const k=.5523*r,c=(a,b,d,e,g,h)=>[this.xy(a,b),this.xy(d,e),this.xy(g,h)].join(' ')+' c ';this.op(this.stil(o)+this.xy(x+r,y)+' m '+c(x+r,y+k,x+k,y+r,x,y+r)+c(x-k,y+r,x-r,y+k,x-r,y)+c(x-r,y-k,x-k,y-r,x,y-r)+c(x+k,y-r,x+r,y-k,x+r,y)+this.end(o,true))}
 text(x,y,s,pt=9,{b,c=0x23281c,a='l'}={}){const w=width(s,pt,b);x-=a==='m'?w/2:a==='r'?w:0;this.op(`BT ${rgb(c)} rg /F${b?2:1} ${n3(pt)} Tf ${this.xy(x,y)} Td (${esc(s)}) Tj ET`);return w}
 clip(x,y,w,h,f){this.op('q '+[this.xy(x,y+h),n3(w*K),n3(h*K)].join(' ')+' re W n');f();this.op('Q')}
 bytes(){const O=[],n=this.pages.length;O[1]='<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) >>';O[2]=`<< /Type /Pages /Count ${n} /Kids [${this.pages.map((_,i)=>6+i*2+' 0 R').join(' ')}] >>`;
  O[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';O[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';O[5]=`<< /Title (${esc(this.titel)}) /Producer (Lagerplaner 3D) >>`;
  this.pages.forEach((p,i)=>{const s=p.join('\n');O[6+i*2]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n3(this.w*K)} ${n3(this.h*K)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7+i*2} 0 R >>`;O[7+i*2]=`<< /Length ${s.length} >>\nstream\n${s}\nendstream`});
  let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const off=[];for(let i=1;i<O.length;i++){off[i]=out.length;out+=`${i} 0 obj\n${O[i]}\nendobj\n`}const x=out.length;out+=`xref\n0 ${O.length}\n0000000000 65535 f \n`+off.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${O.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i);return u}
}

/* ---------- Plan ---------- */
const SKALA=[20,25,40,50,75,100,125,150,200,250,300,400,500,750,1000,1500,2000,3000,5000];
const INK=0x23281c,GRAU=0x6f7268,ROT=0xb3311d,FARBE={Boden:0xe3e4e1,Küche:0xf6d9b0,Möbel:0xf3e2b8,Lager:0xdfe8d2,Wasser:0xcfe2f5,Strom:0xfbe2c4,Gas:0xf7cfc9,Platz:0xe2ddd0,Fahrzeuge:0xd5d8dc,Zelte:0xfffdf6};
const RUND=new Set(['paella','gas','stand','mast','feuer']),HIMMEL=['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'];
const rad=i=>(180-i.r)*Math.PI/180,welt=(i,x,z)=>{const a=rad(i),c=Math.cos(a),s=Math.sin(a);return[i.x+x*c+z*s,i.z-x*s+z*c]},lokal=(t,x,z)=>{const a=rad(t),c=Math.cos(a),s=Math.sin(a),dx=x-t.x,dz=z-t.z;return[dx*c-dz*s,dx*s+dz*c]};
const flur=P=>{const o=[];for(let i=0;i<P.length;i+=2)o.push([P[i],P[i+1]]);return o};

/* D: {plan, byT, LT, name(i), liste, umgebung:{a,r,b,t}, planeAn(i), papier:'a4'|'a3', heute} */
const build=D=>{
 const {plan,byT,LT}=D,items=plan.items.filter(i=>i.t!=='mensch'&&byT[i.t]),ORD=['Zelte','Boden','Küche','Möbel','Lager','Wasser','Strom','Gas','Platz','Fahrzeuge'],cat=i=>byT[i.t].cat;
 const zeltig=i=>!!byT[i.t].tent||i.t==='pav',liste=[...items].sort((a,b)=>ORD.indexOf(cat(a))-ORD.indexOf(cat(b))||Math.round(a.z-b.z)||a.x-b.x),nr=new Map(liste.map((i,k)=>[i.id,k+1]));
 const ecken=(i,m=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>welt(i,a*(i.w/2+m),b*(i.l/2+m)));
 /* Ausschnitt */
 const xs=[],zs=[];for(const i of items){const seil=byT[i.t].kind==='haus'?1.6:i.guy?1.2:.4;for(const[x,z]of ecken(i,seil)){xs.push(x);zs.push(z)}}for(const l of plan.lines)for(const[x,z]of flur(l.p)){xs.push(x);zs.push(z)}if(!xs.length){xs.push(-8,8);zs.push(-8,8)}
 const x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,z0=Math.min(...zs)-1,z1=Math.max(...zs)+1,bx=x1-x0,bz=z1-z0;
 const [kurz,lang]=D.papier==='a3'?[297,420]:[210,297],R=12,KOPF=20,FUSS=24,platz=(w,h)=>[w-2*R,h-2*R-KOPF-FUSS],mass=(w,h)=>{const[a,b]=platz(w,h);return SKALA.find(s=>bx*1000/s<=a&&bz*1000/s<=b)||Math.ceil(Math.max(bx*1000/a,bz*1000/b)/1000)*1000};
 const quer=mass(lang,kurz)<=mass(kurz,lang),W=quer?lang:kurz,H=quer?kurz:lang,pdf=new Pdf(W,H,'Aufbauplan '+plan.name);
 const ort=nf(plan.lat,6)+', '+nf(plan.lon,6);
 const kopf=(t,u)=>{pdf.page();pdf.text(R,R+6,fit(t,17,W-2*R-24,1),17,{b:1});pdf.text(R,R+12.5,u,9,{c:GRAU})};
 const nord=(x,y,a)=>{const p=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)];pdf.poly([p(0,-6),p(2.6,4),p(0,2.4),p(-2.6,4)],{f:INK});const q=p(0,-9);pdf.text(q[0],q[1]+1.2,'N',9,{b:1,a:'m'})};
 const balken=(x,y,s)=>{const m=[1,2,5,10,20,50,100].find(v=>v*1000/s>=28)||200,l=m*1000/s;for(let k=0;k<4;k++)pdf.rect(x+k*l/4,y,l/4,1.6,k%2?{f:0xffffff,s:INK,w:.2}:{f:INK,s:INK,w:.2});pdf.text(x,y+5,'0',7.5);pdf.text(x+l,y+5,nf(m,0)+' m',7.5,{a:'m'});return l};

 /* Zeichnet Umgebung, Objekte und Leitungen in ein Feld; T rechnet Weltmeter in Blatt-mm um */
 const zeichne=(F,T,s,O)=>{const mm=v=>v*1000/s,PT=P=>P.map(p=>T(...p)),eck=(i,m)=>PT(ecken(i,m)),lp=(i,x,z)=>T(...welt(i,x,z));pdf.clip(...F,()=>{
  const U=O.umgebung;if(U){const A={wood:0xdbe6cf,trees:0xe6eedd,water:0xcfe0ee,sand:0xf1e8d2,paved:0xecebe7,urban:0xf1f0ec,rail:0xe8e6e1,pitch:0xdfeadb};for(const[t,p]of U.a)if(A[t])pdf.poly(PT(flur(p)),{f:A[t]});
   const zug=(p,w,c,d)=>pdf.line(PT(flur(p)),{s:c,w,d});for(const[w,t,p]of U.r)if(t==='road'||t==='rail')zug(p,mm(w)+.5,0xb9b8b2);for(const[w,t,p]of U.r){if(t==='road')zug(p,mm(w),0xe3e2dd);if(t==='rail')zug(p,mm(w),0xd8d6d0);if(t==='path')zug(p,mm(w),0xeee6d5);if(t==='water')zug(p,mm(w),0xcfe0ee);if(t==='tunnel')zug(p,.25,0x9a9aa8,[2,1.6])}
   for(const[,p]of U.b)pdf.poly(PT(flur(p)),{f:0xd3d1cb,s:0x8c8a83,w:.25});for(const[x,z]of U.t){const q=T(x,z);pdf.circ(q[0],q[1],mm(1.6),{f:0xd5e4c6,s:0x86a268,w:.2});pdf.circ(q[0],q[1],mm(.2),{f:0x7a5c3a})}}
  if(O.raster){const[ax,ay,aw,ah]=O.raster,g=O.schritt;for(let x=Math.ceil(ax/g)*g;x<=ax+aw;x+=g)pdf.line([T(x,ay),T(x,ay+ah)],{s:0xd4d6cd,w:.1});for(let z=Math.ceil(ay/g)*g;z<=ay+ah;z+=g)pdf.line([T(ax,z),T(ax+aw,z)],{s:0xd4d6cd,w:.1})}
  const boden=items.filter(i=>cat(i)==='Boden'),zelt=items.filter(zeltig),rest=items.filter(i=>cat(i)!=='Boden'&&!zeltig(i));
  for(const l of plan.lines)if(l.t==='weg')pdf.line(PT(flur(l.p)),{s:0xf0e8d2,w:mm(3.5)});
  for(const i of zelt){const k=byT[i.t].kind,m=k==='haus'?[.7,1.5]:i.guy?[1.15,.8]:null;if(m)pdf.poly(PT([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>welt(i,a*(i.w/2+m[0]),b*(i.l/2+m[1])))),{s:0x9b8f6a,w:.2,d:[1,1]});pdf.poly(eck(i),{f:D.planeAn(i)?0xe9ebe9:FARBE.Zelte})}
  for(const i of boden){pdf.poly(eck(i),{f:i.t==='flaeche'?0xe4ecf3:FARBE.Boden,s:0x8b8d88,w:.2});if(i.t==='platte'&&mm(1)>=2.5){const a=Math.max(1,Math.round(i.w)),b=Math.max(1,Math.round(i.l));for(let q=1;q<a;q++)pdf.line([lp(i,-i.w/2+i.w*q/a,-i.l/2),lp(i,-i.w/2+i.w*q/a,i.l/2)],{s:0xb9bbb5,w:.12});for(let q=1;q<b;q++)pdf.line([lp(i,-i.w/2,-i.l/2+i.l*q/b),lp(i,i.w/2,-i.l/2+i.l*q/b)],{s:0xb9bbb5,w:.12})}}
  for(const i of zelt){const c=byT[i.t],k=c.kind,h=i.w/2,l=i.l/2,P=k==='party',fest={s:INK,w:.7},auf={s:GRAU,w:.3,d:[1.2,1]},w=(a,b,o=fest)=>pdf.line([lp(i,...a),lp(i,...b)],o);
   if(i.t==='pav'){pdf.poly(eck(i),auf);for(const[a,b]of ecken(i))pdf.circ(...T(a,b),Math.max(.5,mm(.05)),{f:INK});continue}
   w([-h,-l],[-h,l],i.wl===false?auf:fest);w([h,-l],[h,l],i.wr===false?auf:fest);w([0,-l],[0,l],{s:0xb8b19a,w:.15,d:[2,1.2]});
   for(const[z,b,art]of[[l,P?1.4:k==='haus'?.85:.92,i.g1===false?'weg':'T1'],[-l,P?.6:k==='haus'?.85:.92,i.d2==='weg'?'weg':P||k==='haus'||i.d2?'T2':'zu']]){if(art==='weg')w([-h,z],[h,z],auf);else if(art==='zu')w([-h,z],[h,z]);else{w([-h,z],[-b,z]);w([b,z],[h,z]);const offen=art==='T1'?i.open!==false:i.d2==='auf';w([-b,z],[b,z],offen?{s:GRAU,w:.2,d:[.8,.8]}:{s:INK,w:.25});const q=lp(i,0,z+Math.sign(z)*Math.max(.32,2.6*s/1000));pdf.text(q[0],q[1]+1,art==='T1'?'Tür 1':'Tür 2',6.5,{a:'m',c:GRAU})}}}
  for(const i of rest){const o={f:FARBE[cat(i)]||0xe2ddd0,s:INK,w:.25},q=T(i.x,i.z);if(RUND.has(i.t)){pdf.circ(q[0],q[1],mm(Math.min(i.w,i.l)/2),o);continue}pdf.poly(eck(i),o);
   if(cat(i)==='Fahrzeuge'){const a=i.t==='m90a'?i.l/2-1.95:i.t==='m90'?i.l/2-2.2:i.l/2-1.7;pdf.line([lp(i,-i.w/2,a),lp(i,i.w/2,a)],{s:INK,w:.2})}
   const f={s:GRAU,w:.15,f:0xffffff},kreis=(x,r)=>{const c=lp(i,x,0);pdf.circ(c[0],c[1],mm(r),f)},kasten=(x,a,b)=>pdf.poly(PT([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>welt(i,x+u*a/2,v*b/2))),f);
   if(mm(1)>=8){if(i.zw==='brenn')for(const x of[-.55,.55])kreis(x,.17);if(i.zw==='spuel')for(const x of i.l>.4?[-.58,0,.58]:[-.45,.45])kasten(x,i.l>.4?.5:.78,i.l>.4?.78:.5);if(/^sch/.test(i.zw||''))for(const x of[-.55,.55])kasten(x,.25,.45);if(i.la)for(const a of[-.2,.2])for(const b of[-.3,.3])pdf.poly(PT([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>welt(i,a+u*.19,b+v*.29))),f);if(i.zw==='lager')for(const x of[-.65,0,.65])kasten(x,.6,.4)}}
  for(const l of plan.lines)if(l.t!=='weg'){const c=LT[l.t].c,P=PT(flur(l.p));pdf.line(P,{s:c,w:l.t==='mass'?.3:.65,d:l.t==='zaun'?[2.5,1]:l.t==='strom'?[3,.9]:undefined});if(l.t==='mass')for(const q of[P[0],P[P.length-1]])pdf.circ(q[0],q[1],.7,{f:c})}
  /* Beschriftung: Nummern, dazu Namen der Zelte und Fahrzeuge, wenn Platz ist */
  for(const i of[...boden,...zelt,...rest]){if(i===O.ohne)continue;const g=zeltig(i)||cat(i)==='Boden',ph=Math.min(i.w,i.l),pt=g?9:Math.max(5.5,Math.min(8.5,mm(ph)*1.55)),q=g?lp(i,-i.w/2+Math.min(i.w*.2,mm(1)>8?.55:1),-i.l/2+Math.min(i.l*.2,mm(1)>8?.55:1)):T(i.x,i.z),t=String(nr.get(i.id)),r=Math.max(width(t,pt,1)/2+.9,pt/K*.55+.35);if(g)pdf.circ(q[0],q[1],r,{f:zeltig(i)?INK:0x7d807a});else if(mm(ph)<r*2)pdf.circ(q[0],q[1],r,{f:0xffffff,s:INK,w:.15});pdf.text(q[0],q[1]+pt/K*.36,t,pt,{b:1,a:'m',c:g?0xffffff:INK});}
  for(const l of plan.lines){let S=0,P=flur(l.p),G=0;for(let k=1;k<P.length;k++)G+=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);for(let k=1;k<P.length;k++){const d=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);if(S+d>=G/2){const u=(G/2-S)/(d||1),q=T(P[k-1][0]+(P[k][0]-P[k-1][0])*u,P[k-1][1]+(P[k][1]-P[k-1][1])*u),t=(l.n?l.n+' ':'')+nf(G)+' m',b=width(t,6.5);if(mm(G)>b*.9){pdf.rect(q[0]-b/2-.6,q[1]-1.5,b+1.2,3,{f:0xffffff});pdf.text(q[0],q[1]+.85,t,6.5,{a:'m'})}break}S+=d}}
  if(O.namen)for(const i of zelt){const E=eck(i),t=i.n||byT[i.t].name,b=width(t,7.5,1),x=T(i.x,i.z)[0],y=Math.max(...E.map(e=>e[1]))+8;pdf.rect(x-b/2-.8,y-2.8,b+1.6,3.8,{f:0xffffff,s:0xcbbf9d,w:.12});pdf.text(x,y,t,7.5,{b:1,a:'m'})}
  if(O.bezug){const q=T(0,0);pdf.line([[q[0]-2.5,q[1]],[q[0]+2.5,q[1]]],{s:ROT,w:.35});pdf.line([[q[0],q[1]-2.5],[q[0],q[1]+2.5]],{s:ROT,w:.35});pdf.circ(q[0],q[1],1.4,{s:ROT,w:.35})}
 })};

 /* Blatt 1: Übersicht */
 {const s=mass(W,H),[fw,fh]=platz(W,H),F=[R,R+KOPF,fw,fh],cx=(x0+x1)/2,cz=(z0+z1)/2,T=(x,z)=>[F[0]+fw/2+(x-cx)*1000/s,F[1]+fh/2+(z-cz)*1000/s],hw=fw*s/2000,hh=fh*s/2000,schritt=[1,2,5,10,20,50].find(v=>v*1000/s>=8)||100;
  kopf('Aufbauplan: '+plan.name,`Draufsicht 1 : ${s}   ·   ${ort}   ·   Stand ${D.heute}`);zeichne(F,T,s,{umgebung:D.umgebung,raster:[cx-hw,cz-hh,hw*2,hh*2],schritt,namen:1,bezug:1});pdf.rect(...F,{s:INK,w:.3});nord(W-R-6,R+8,0);
  const y=F[1]+fh+6,bl=balken(R,y,s);let lx=R+Math.max(bl+16,46),ly=y+1.4;const LL=Object.entries(LT).filter(([t])=>plan.lines.some(l=>l.t===t));for(const[t,q]of LL){const w=width(q.name,8)+16;if(lx+w>W-R){lx=R+Math.max(bl+16,46);ly+=4.6}pdf.line([[lx,ly-1],[lx+8,ly-1]],{s:q.c,w:t==='weg'?2:.7,d:t==='zaun'?[2.5,1]:t==='strom'?[3,.9]:undefined});pdf.text(lx+10,ly,q.name,8);lx+=w}
  if(lx+62>W-R){lx=R+Math.max(bl+16,46);ly+=4.6}pdf.line([[lx+2,ly-1],[lx+6,ly-1]],{s:ROT,w:.35});pdf.line([[lx+4,ly-3],[lx+4,ly+1]],{s:ROT,w:.35});pdf.text(lx+10,ly,`Bezugspunkt (Koordinate), Raster ${schritt} m`,8)}

 /* Detailblätter: jedes Zelt mit Inhalt, Tür 1 unten */
 const drin=t=>items.filter(i=>{if(i===t||zeltig(i))return false;const[x,z]=lokal(t,i.x,i.z);return Math.abs(x)<=t.w/2&&Math.abs(z)<=t.l/2});
 for(const t of liste.filter(zeltig)){const I=drin(t);if(!I.length)continue;const L=liste.filter(i=>I.includes(i)),zeile=4.7,hoch=!quer,TB=hoch?Math.min(H*.42,L.length*zeile+12):0,fw=hoch?W-2*R:(W-2*R)*.52,fh=H-2*R-KOPF-10-TB,rand=1.5,s=SKALA.find(q=>(t.w+2*rand)*1000/q<=fw&&(t.l+2*rand)*1000/q<=fh)||200,F=[R,R+KOPF,fw,fh];
  const T=(x,z)=>{const[a,b]=lokal(t,x,z);return[F[0]+fw/2+a*1000/s,F[1]+fh/2+b*1000/s]},c=byT[t.t],nm=t.n?`${t.n} (${c.name})`:c.name;
  kopf(`Zelt ${nr.get(t.id)}: ${nm}`,`Einrichtung 1 : ${s}   ·   ${nf(t.w,2)} × ${nf(t.l,2)} m   ·   Tür 1 unten`);zeichne(F,T,s,{ohne:t});pdf.rect(...F,{s:INK,w:.3});nord(W-R-6,R+8,Math.PI-t.r*Math.PI/180);
  const b=t.w*500/s,h=t.l*500/s,mx=F[0]+fw/2,my=F[1]+fh/2,bem=(p,q,x,y,txt)=>{pdf.line([p,q],{s:ROT,w:.2});for(const e of[p,q])pdf.circ(e[0],e[1],.5,{f:ROT});const w=width(txt,7.5);pdf.rect(x-w/2-.8,y-2.6,w+1.6,3.6,{f:0xffffff});pdf.text(x,y,txt,7.5,{a:'m',c:ROT})};const e=1100/s+1;
  bem([mx-b,my-h-e],[mx+b,my-h-e],mx,my-h-e+1,nf(t.w,2)+' m');bem([mx-b-e,my-h],[mx-b-e,my+h],mx-b-e,my+1,nf(t.l,2)+' m');balken(F[0]+4,F[1]+fh-8,s);
  /* Tabelle mit Abständen der Mitte von linker Wand und Tür 1 */
  const tx=hoch?R:F[0]+fw+8,tw=W-R-tx;let y=hoch?F[1]+fh+8:F[1]+3;const kopfz=()=>{pdf.text(tx,y,'Nr.',8,{b:1});pdf.text(tx+9,y,'Objekt',8,{b:1});pdf.text(tx+tw-17,y,'von links',8,{b:1,a:'r'});pdf.text(tx+tw,y,'von Tür 1',8,{b:1,a:'r'});y+=1.6;pdf.line([[tx,y],[tx+tw,y]],{s:INK,w:.25});y+=4};kopfz();
  const max=hoch?H-R-8:H-R-10;for(const i of L){if(y>max){pdf.text(tx,y,'weitere siehe Positionsliste',8,{c:GRAU});break}const[a,z]=lokal(t,i.x,i.z);pdf.text(tx,y,String(nr.get(i.id)),8.5,{b:1});pdf.text(tx+9,y,fit(D.name(i),8.5,tw-46),8.5);pdf.text(tx+tw-17,y,nf(a+t.w/2,2)+' m',8.5,{a:'r'});pdf.text(tx+tw,y,nf(t.l/2-z,2)+' m',8.5,{a:'r'});y+=zeile}
  pdf.text(R,H-R-4.6,'Abstände jeweils bis zur Mitte des Objekts, gemessen am Zeltboden, Blick von oben.',7.5,{c:GRAU})}

 /* Positionsliste und Materialliste */
 const tab=(titel,unter,sp,rows)=>{let y=0;const kopfz=()=>{kopf(titel,unter);y=R+KOPF+3;for(const c of sp)pdf.text(c.x,y,c.t,8.5,{b:1,a:c.a});y+=1.8;pdf.line([[R,y],[W-R,y]],{s:INK,w:.3});y+=4.6};kopfz();rows.forEach((r,k)=>{if(y>H-R-9)kopfz();if(k%2)pdf.rect(R,y-3.7,W-2*R,5.2,{f:0xf6f3e9});r.forEach((v,j)=>pdf.text(sp[j].x,y,fit(v,9,sp[j].m||60,!j),9,{a:sp[j].a,b:!j&&sp.length>2}));y+=5.2})};
 const ew=v=>nf(Math.abs(v),2)+(Math.abs(v)<.005?'':v>0?' O':' W'),ns=v=>nf(Math.abs(v),2)+(Math.abs(v)<.005?'':v<0?' N':' S');
 if(liste.length)tab('Positionsliste',`Abstände in Metern vom Bezugspunkt ${ort} bis zur Mitte des Objekts`,[{t:'Nr.',x:R+1,m:10},{t:'Objekt',x:R+12,m:W-2*R-12-92},{t:'Breite × Länge',x:W-R-64,a:'r',m:34},{t:'Ost/West',x:W-R-44,a:'r'},{t:'Nord/Süd',x:W-R-24,a:'r'},{t:'Richtung',x:W-R-1,a:'r'}],liste.map(i=>[String(nr.get(i.id)),D.name(i),nf(i.w,2)+' × '+nf(i.l,2)+' m',ew(i.x),ns(i.z),i.r%360+'° '+['N','NO','O','SO','S','SW','W','NW'][Math.round(i.r/45)%8]]));
 if(D.liste.length)tab('Materialliste','Leitungen sind ohne Reserve gerechnet.',[{t:'Material',x:R+1,m:W-2*R-45},{t:'Menge',x:W-R-1,a:'r'}],D.liste);
 const n=pdf.pages.length;pdf.pages.forEach((p,k)=>{const o=pdf.pages;pdf.pages=[p];pdf.text(R,H-R+3,`Maßstab gilt nur beim Druck in 100 % auf ${D.papier==='a3'?'A3':'A4'}. Kein Nachweis für Statik oder Brandschutz.`+(k===0&&D.umgebung?' Karte: © OpenStreetMap-Mitwirkende':''),6.8,{c:GRAU});pdf.text(W-R,H-R+3,`Blatt ${k+1} von ${n}`,6.8,{c:GRAU,a:'r'});pdf.pages=o});
 return pdf.bytes()};
globalThis.PLAN={build,width,Pdf};
}
