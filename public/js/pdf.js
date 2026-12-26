/* Aufbauplan als PDF: maßstäbliche Draufsicht, Detailblätter je Zelt, Positions- und Materialliste.
   Schreibt das PDF direkt als Vektoren, ohne fremde Bibliothek. Alle Maße in mm ab oben links. */
{
const K=72/25.4,n3=v=>+v.toFixed(3),nf=(v,d=1)=>v.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
/* Zeichenbreiten von Helvetica ab Leerzeichen, in Tausendstel */
const WD=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const SP={'–':150,'—':151,'„':132,'“':147,'”':148,'‘':145,'’':146,'•':149,'…':133,'€':128,'−':45};
const ansi=s=>[...String(s)].map(c=>{const n=SP[c]||c.codePointAt(0);return n<32?32:n<256?n:63});
const esc=s=>ansi(s).map(n=>n===40||n===41||n===92?'\\'+String.fromCharCode(n):n<127?String.fromCharCode(n):'\\'+n.toString(8).padStart(3,'0')).join('');
const width=(s,pt,b)=>ansi(s).reduce((a,n)=>a+(WD[n-32]||(n===215?584:n===160?278:556)),0)/1000*pt/K*(b?1.06:1);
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
const RUND=new Set(['paella','gass1','fass30','fass60','gas','stand','mast','feuer']),HIMMEL=['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'];
const rad=i=>(180-i.r)*Math.PI/180,welt=(i,x,z)=>{const a=rad(i),c=Math.cos(a),s=Math.sin(a);return[i.x+x*c+z*s,i.z-x*s+z*c]},lokal=(t,x,z)=>{const a=rad(t),c=Math.cos(a),s=Math.sin(a),dx=x-t.x,dz=z-t.z;return[dx*c-dz*s,dx*s+dz*c]};
const STRICH={zaun:[2.5,1],strom:[3,.9],ein:[3,.9],dreh:[6,1]};
const flur=P=>{const o=[];for(let i=0;i<P.length;i+=2)o.push([P[i],P[i+1]]);return o};

/* Symbole für die Zeltblätter, gezeichnet in einem Feld von −5 bis 5; g = Kantenlänge in mm */
const SYM={feuer:'loesch',vert:'blitz',sich:'blitz',gen:'gen',mast:'lampe',hwb:'hwb',klapp:'hwb',zapf:'tropfen',ibc:'tropfen',stand:'tropfen',warm:'warm',pump:'pumpe',ibcab:'abw',fett:'fett',kocher:'flamme',paella:'flamme',gas:'gas',gass1:'gas',gass2:'gas',kuehl:'kalt',wc:'wc',muell:'muell',tonne:'muell',drei:'muell'},symVon=i=>i.zw==='brenn'?'flamme':SYM[i.t];
const symbol=(pdf,k,x,y,g)=>{const u=g/10,P=L=>L.map(([a,b])=>[x+a*u,y+b*u]),WS=0xffffff,GELB=0xf5c518,BLAU=0x1f6fd0,BR=0x6b5a3e,feld=f=>pdf.rect(x-g/2,y-g/2,g,g,{f,s:WS,w:.3}),po=(L,f=WS)=>pdf.poly(P(L),{f}),li=(L,w=.9,s=WS)=>pdf.line(P(L),{s,w:w*u}),kr=(a,b,r,o)=>pdf.circ(x+a*u,y+b*u,r*u,o),
 blitz=c=>po([[1.4,-4.2],[-2.8,.8],[-.3,.8],[-1.4,4.2],[2.8,-1],[.3,-1]],c),flamme=(c,m=1,d=0)=>po([[.3,-4],[1.1,-2.1],[2.6,-.2],[2.7,1.8],[1.7,3.4],[0,3.9],[-1.7,3.4],[-2.7,1.8],[-2.5,-.1],[-1.6,-1.5],[-1,-.1],[-.2,-1.9]].map(([a,b])=>[a*m,b*m+d]),c),tropfen=()=>{po([[0,-4],[2.25,.6],[-2.25,.6]]);kr(0,1.3,2.35,{f:WS})},buch=(t,pt)=>pdf.text(x,y+pt/K*.36,t,pt,{b:1,a:'m',c:WS});
 ({loesch(){feld(0xc4161c);po([[-1.9,-.9],[-1.2,-1.8],[.9,-1.8],[1.6,-.9],[1.6,4],[-1.9,4]]);po([[-.7,-2.9],[.4,-2.9],[.4,-1.7],[-.7,-1.7]]);li([[-1.3,-3],[2.4,-4]],.8);li([[-.5,-2.5],[-2.9,-2],[-3.4,.2],[-3.4,2]],.7)},
 blitz(){feld(GELB);blitz(INK)},gen(){feld(0xe07a12);buch('G',g*2)},lampe(){feld(GELB);kr(0,0,3.3,{s:INK,w:.7*u});for(const q of[-1,1])li([[-2.3,-2.3*q],[2.3,2.3*q]],.7,INK)},
 hwb(){feld(BLAU);po([[-4,.6],[4,.6],[2.7,3.8],[-2.7,3.8]]);li([[-2,.3],[-2,-3.3],[.8,-3.3],[.8,-2.3]],.9);kr(.8,-.9,.65,{f:WS})},tropfen(){feld(BLAU);tropfen()},warm(){feld(0xd0362a);tropfen()},abw(){feld(BR);tropfen()},fett(){feld(BR);buch('F',g*2)},pumpe(){feld(BR);kr(0,0,3.6,{f:WS});po([[-1.7,-2.6],[3.1,0],[-1.7,2.6]],BR)},
 flamme(){feld(0xdf5f16);flamme(WS)},gas(){pdf.poly(P([[0,-5],[5.4,4.6],[-5.4,4.6]]),{f:GELB,s:INK,w:.7*u});flamme(INK,.68,1.4)},kalt(){feld(0x2f8fc4);for(let i=0;i<3;i++){const a=i*Math.PI/3+Math.PI/6,c=Math.cos(a)*3.8,d=Math.sin(a)*3.8;li([[-c,-d],[c,d]],.9)}},
 wc(){feld(0x2b5fa8);buch('WC',g*1.35)},muell(){feld(0x4d5b4a);po([[-2.4,-1.7],[2.4,-1.7],[1.9,4],[-1.9,4]]);li([[-3.1,-2.7],[3.1,-2.7]],.9);li([[-.9,-3.6],[.9,-3.6]],.9)}})[k]()};

/* D: {plan, byT, LT, name(i), liste, umgebung:{a,r,b,t}, planeAn(i), papier:'a4'|'a3', heute} */
const build=D=>{
 const {plan,byT,LT}=D,items=plan.items.filter(i=>i.t!=='mensch'&&byT[i.t]),ORD=['Zelte','Boden','Küche','Möbel','Lager','Wasser','Strom','Gas','Platz','Fahrzeuge'],cat=i=>byT[i.t].cat;
 const zeltig=i=>!!byT[i.t].tent||i.t==='pav',liste=[...items].sort((a,b)=>ORD.indexOf(cat(a))-ORD.indexOf(cat(b))||Math.round(a.z-b.z)||a.x-b.x),nr=new Map(liste.map((i,k)=>[i.id,k+1]));
 const ecken=(i,m=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>welt(i,a*(i.w/2+m),b*(i.l/2+m)));
 /* Zwei Ausschnitte: LA = Lager selbst (Blatt 1), GA = alles samt Zuleitungen (Blatt 2, nur wenn etwas über Blatt 1 hinausragt) */
 const rahmen=(I,L=[])=>{const xs=[],zs=[];for(const i of I)for(const[x,z]of ecken(i,byT[i.t].kind==='haus'?1.6:i.guy?1.2:.4)){xs.push(x);zs.push(z)}for(const l of L)for(const[x,z]of flur(l.p)){xs.push(x);zs.push(z)}if(!xs.length){xs.push(-8,8);zs.push(-8,8)}return[Math.min(...xs)-1,Math.min(...zs)-1,Math.max(...xs)+1,Math.max(...zs)+1]};
 const zelte=liste.filter(zeltig),[kurz,lang]=D.papier==='a3'?[297,420]:[210,297],R=12,KOPF=20,FUSS=24,zTab=(w)=>zelte.length?Math.ceil(zelte.length/(w>250?3:2))*4.8+8:0,platz=(w,h,e=0)=>[w-2*R,h-2*R-KOPF-FUSS-e],mass=(A,w,h,e)=>{const[a,b]=platz(w,h,e),bx=A[2]-A[0],bz=A[3]-A[1];return SKALA.find(s=>bx*1000/s<=a&&bz*1000/s<=b)||Math.ceil(Math.max(bx*1000/a,bz*1000/b)/1000)*1000},best=A=>Math.min(mass(A,lang,kurz,zTab(lang)),mass(A,kurz,lang,zTab(kurz)));
 let LA=rahmen(items),IA=items;if(zelte.length){const K0=rahmen(zelte),I=items.filter(i=>i.x>K0[0]-12&&i.x<K0[2]+12&&i.z>K0[1]-12&&i.z<K0[3]+12),nah=rahmen(I);if(best(nah)*1.6<best(LA)){LA=nah;IA=I}}
 {const mit=rahmen(IA,plan.lines);if(!items.length||best(mit)<=best(LA)*1.7)LA=mit}
 const GA=rahmen(items,plan.lines),quer=mass(LA,lang,kurz,zTab(lang))<=mass(LA,kurz,lang,zTab(kurz)),W=quer?lang:kurz,H=quer?kurz:lang,pdf=new Pdf(W,H,'Aufbauplan '+plan.name);
 const ort=nf(plan.lat,6)+', '+nf(plan.lon,6);
 const kopf=(t,u)=>{pdf.page();pdf.text(R,R+6,fit(t,17,W-2*R-24,1),17,{b:1});pdf.text(R,R+12.5,u,9,{c:GRAU})};
 const nord=(x,y,a)=>{const p=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)];pdf.poly([p(0,-6),p(2.6,4),p(0,2.4),p(-2.6,4)],{f:INK});const q=p(0,-9);pdf.text(q[0],q[1]+1.2,'N',9,{b:1,a:'m'})};
 const balken=(x,y,s)=>{const m=[1,2,5,10,20,50,100].find(v=>v*1000/s>=28)||200,l=m*1000/s;for(let k=0;k<4;k++)pdf.rect(x+k*l/4,y,l/4,1.6,k%2?{f:0xffffff,s:INK,w:.2}:{f:INK,s:INK,w:.2});pdf.text(x,y+5,'0',7.5);pdf.text(x+l,y+5,nf(m,0)+' m',7.5,{a:'m'});return l};

 /* Y-Stück als Punkt mit weißem Kern, Absperrhahn als Doppeldreieck längs der Leitung (z = Punkt in ihrer Richtung) */
 const STROM=new Set(['ein','dreh','strom']),steckZeichen=(x,y,z,c)=>{const w=Math.atan2(z[1]-y,z[0]-x),a=Math.cos(w),b=Math.sin(w),e=(u,v)=>[x+u*a-v*b,y+u*b+v*a];pdf.poly([e(-2,-.9),e(2,-.9),e(2,.9),e(-2,.9)],{f:0xffffff,s:c,w:.3});for(const u of[-1.2,0,1.2])pdf.circ(...e(u,0),.32,{f:c})};
 const yZeichen=(x,y,c)=>{pdf.circ(x,y,1.05,{f:c});pdf.circ(x,y,.45,{f:0xffffff})},hahnZeichen=(x,y,z,c)=>{const w=Math.atan2(z[1]-y,z[0]-x),a=Math.cos(w),b=Math.sin(w),e=(u,v)=>[x+u*a-v*b,y+u*b+v*a];for(const s of[-1,1])pdf.poly([[x,y],e(s*1.7,-1),e(s*1.7,1)],{f:0xffffff,s:c,w:.3})};
 /* Zeichnet Umgebung, Objekte und Leitungen in ein Feld; T rechnet Weltmeter in Blatt-mm um */
 const zeichne=(F,T,s,O)=>{const fremd=O.fremd||(()=>false),grob=!!O.grob,fern=!!O.fern,det=O.zelt,FREMD=0xc4c5c0,mm=v=>v*1000/s,PT=P=>P.map(p=>T(...p)),eck=(i,m)=>PT(ecken(i,m)),lp=(i,x,z)=>T(...welt(i,x,z));pdf.clip(...F,()=>{
  const U=O.umgebung;if(U){const A={wood:0xdbe6cf,trees:0xe6eedd,water:0xcfe0ee,sand:0xf1e8d2,paved:0xecebe7,urban:0xf1f0ec,rail:0xe8e6e1,pitch:0xdfeadb};for(const[t,p]of U.a)if(A[t])pdf.poly(PT(flur(p)),{f:A[t]});
   const zug=(p,w,c,d)=>pdf.line(PT(flur(p)),{s:c,w,d});for(const[w,t,p]of U.r)if(t==='road'||t==='rail')zug(p,mm(w)+.5,0xb9b8b2);for(const[w,t,p]of U.r){if(t==='road')zug(p,mm(w),0xe3e2dd);if(t==='rail')zug(p,mm(w),0xd8d6d0);if(t==='path')zug(p,mm(w),0xeee6d5);if(t==='water')zug(p,mm(w),0xcfe0ee);if(t==='tunnel')zug(p,.25,0x9a9aa8,[2,1.6])}
   for(const[,p]of U.b)pdf.poly(PT(flur(p)),{f:0xd3d1cb,s:0x8c8a83,w:.25});for(const[x,z]of U.t){const q=T(x,z);pdf.circ(q[0],q[1],mm(1.6),{f:0xd5e4c6,s:0x86a268,w:.2});pdf.circ(q[0],q[1],mm(.2),{f:0x7a5c3a})}}
  if(O.raster){const[ax,ay,aw,ah]=O.raster,g=O.schritt;for(let x=Math.ceil(ax/g)*g;x<=ax+aw;x+=g)pdf.line([T(x,ay),T(x,ay+ah)],{s:0xd4d6cd,w:.1});for(let z=Math.ceil(ay/g)*g;z<=ay+ah;z+=g)pdf.line([T(ax,z),T(ax+aw,z)],{s:0xd4d6cd,w:.1})}
  const boden=items.filter(i=>cat(i)==='Boden'),zelt=items.filter(zeltig),rest=items.filter(i=>cat(i)!=='Boden'&&!zeltig(i));
  for(const l of plan.lines)if(l.t==='weg')pdf.line(PT(flur(l.p)),{s:0xf0e8d2,w:mm(3.5)});
  if(fern){for(const i of zelt)pdf.poly(eck(i),{f:INK,s:0xffffff,w:.2})}else for(const i of zelt){if(det&&i!==det){pdf.poly(eck(i),{f:0xf6f6f3,s:FREMD,w:.3});continue}const k=byT[i.t].kind,m=k==='haus'?[.7,1.5]:i.guy?[1.15,.8]:null;if(m)pdf.poly(PT([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>welt(i,a*(i.w/2+m[0]),b*(i.l/2+m[1])))),{s:0x9b8f6a,w:.2,d:[1,1]});pdf.poly(eck(i),{f:!grob&&D.planeAn(i)?0xe9ebe9:FARBE.Zelte})}
  if(!fern)for(const i of boden){if(grob&&imZelt(i)||det&&fremd(i))continue;pdf.poly(eck(i),{f:i.t==='flaeche'?0xe4ecf3:FARBE.Boden,s:0x8b8d88,w:.2});if(i.t==='platte'&&mm(1)>=2.5){const a=Math.max(1,Math.round(i.w)),b=Math.max(1,Math.round(i.l));for(let q=1;q<a;q++)pdf.line([lp(i,-i.w/2+i.w*q/a,-i.l/2),lp(i,-i.w/2+i.w*q/a,i.l/2)],{s:0xb9bbb5,w:.12});for(let q=1;q<b;q++)pdf.line([lp(i,-i.w/2,-i.l/2+i.l*q/b),lp(i,i.w/2,-i.l/2+i.l*q/b)],{s:0xb9bbb5,w:.12})}}
  if(!fern)for(const i of zelt){if(det&&i!==det)continue;const c=byT[i.t],k=c.kind,h=i.w/2,l=i.l/2,P=k==='party',fest={s:INK,w:.7},auf={s:GRAU,w:.3,d:[1.2,1]},w=(a,b,o=fest)=>pdf.line([lp(i,...a),lp(i,...b)],o);
   if(i.t==='pav'){pdf.poly(eck(i),auf);for(const[a,b]of ecken(i))pdf.circ(...T(a,b),Math.max(.5,mm(.05)),{f:INK});continue}
   if(P){const n=HELF.felder(i),f=2*l/n;for(const[q,x]of[['l',-h],['r',h]])for(let e=0;e<n;e++)w([x,-l+e*f],[x,-l+(e+1)*f],HELF.wandAus(i,q,e)?auf:fest)}else{w([-h,-l],[-h,l],fest);w([h,-l],[h,l],fest)}if(!grob)w([0,-l],[0,l],{s:0xb8b19a,w:.15,d:[2,1.2]});
   for(const[z,b,art]of[[l,P?1.4:k==='haus'?.85:.92,i.g1===false?'weg':'T1'],[-l,P?.6:k==='haus'?.85:.92,i.d2==='weg'?'weg':P||k==='haus'||i.d2?'T2':'zu']]){if(art==='weg')w([-h,z],[h,z],auf);else if(art==='zu')w([-h,z],[h,z]);else{w([-h,z],[-b,z]);w([b,z],[h,z]);const offen=art==='T1'?i.open!==false:i.d2==='auf';w([-b,z],[b,z],offen?{s:GRAU,w:.2,d:[.8,.8]}:{s:INK,w:.25});if(grob){if(art==='T1'){const e=1.1*s/1000,g=1.9*s/1000;pdf.poly([lp(i,-e,z+g+.4*s/1000),lp(i,e,z+g+.4*s/1000),lp(i,0,z+.4*s/1000)],{f:ROT})}continue}const q=lp(i,0,z+Math.sign(z)*Math.max(.32,2.6*s/1000));pdf.text(q[0],q[1]+1,art==='T1'?'Tür 1':'Tür 2',6.5,{a:'m',c:GRAU})}}}
  for(const i of rest){if((grob||fern)&&(imZelt(i)||fern&&cat(i)!=='Fahrzeuge')||det&&fremd(i))continue;const o=grob&&cat(i)!=='Fahrzeuge'&&i.t!=='kuehl'&&i.t!=='box'?{f:0xefefec,s:0xa9aaa4,w:.15}:{f:FARBE[cat(i)]||0xe2ddd0,s:INK,w:.25},q=T(i.x,i.z);if(RUND.has(i.t)){pdf.circ(q[0],q[1],mm(Math.min(i.w,i.l)/2),o);continue}pdf.poly(eck(i),o);
   if(cat(i)==='Fahrzeuge'){const a=i.t==='m90a'?i.l/2-1.95:i.t==='m90'?i.l/2-2.2:i.l/2-1.7;pdf.line([lp(i,-i.w/2,a),lp(i,i.w/2,a)],{s:INK,w:.2})}
   const f={s:GRAU,w:.15,f:0xffffff},kreis=(x,r)=>{const c=lp(i,x,0);pdf.circ(c[0],c[1],mm(r),f)},kasten=(x,a,b)=>pdf.poly(PT([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>welt(i,x+u*a/2,v*b/2))),f);
   if(mm(1)>=8){if(i.zw==='brenn')for(const x of[-.55,.55])kreis(x,.17);if(i.t==='spuele')kasten(-.35,.56,.5);if(i.t==='ausgabe'){for(const x of[-.82,-.32])kreis(x,.225);for(const x of[.17,.52,.87])kasten(x,.31,.46)}if(i.t==='schlaf'){const L=[[-.27,-.6],[.27,-.6],[.17,.8],[.1,.94],[-.1,.94],[-.17,.8]].map(q=>lp(i,...q));pdf.poly(L,{f:0xc9d6e4,s:GRAU,w:.15});pdf.poly([[-.2,-.9],[.2,-.9],[.2,-.65],[-.2,-.65]].map(q=>lp(i,...q)),f)}if(i.t==='klapp'){kasten(0,1.32,.66);for(const x of[-.48,0,.46])kreis(x,.05)}if(i.t==='pump')kasten(0,.66,.38);if(i.zw==='spuel')for(const x of i.l>.4?[-.58,0,.58]:[-.45,.45])kasten(x,i.l>.4?.5:.78,i.l>.4?.78:.5);if(i.zw==='wannen')for(const x of[-.7,0,.7])kasten(x,.58,.38);if(i.zw==='brett')for(const x of[-.7,0,.7])kasten(x,.5,.3);if(/^sch/.test(i.zw||''))for(const x of[-.55,.55])kasten(x,.25,.45);if(i.la)for(const a of[-.2,.2])for(const b of[-.3,.3])pdf.poly(PT([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>welt(i,a+u*.19,b+v*.29))),f);if(i.zw==='lager')for(const x of[-.65,0,.65])kasten(x,.6,.4)}}
  for(const l of plan.lines)if(l.t!=='weg'){const c=LT[l.t].c,P=PT(flur(l.p));pdf.line(P,{s:c,w:l.t==='mass'?.3:det?.45:.7,d:STRICH[l.t]});if(l.t==='mass')for(const q of[P[0],P[P.length-1]])pdf.circ(q[0],q[1],.7,{f:c})}
  const marke=(x,y,t,pt,f,c,rand)=>{const r=Math.max(width(t,pt,1)/2+.9,pt/K*.55+.35);pdf.circ(x,y,r,{f,...(rand?{s:INK,w:.15}:{})});pdf.text(x,y+pt/K*.36,t,pt,{b:1,a:'m',c});return r},belegt=[];let seite=1;
  /* Y-Stücke und Hähne über alle Leitungen, Längenangaben halten Abstand */
  for(const l of plan.lines){const c=LT[l.t].c,P=PT(flur(l.p));l.d?.forEach((d,k)=>{if(d?.[3]&&!STROM.has(l.t)){yZeichen(...P[k],c);belegt.push([...P[k],1.2])}});for(const h of l.h||[]){const q=HELF.aufLinie(l.p,...h);if(!q)continue;const m=T(q[0],q[1]);(STROM.has(l.t)?steckZeichen:hahnZeichen)(...m,T(q[0]+Math.sin(q[2]),q[1]+Math.cos(q[2])),c);belegt.push([...m,1.8])}}
  /* Name mittig ins Objekt: umbrechen und verkleinern, bis er passt; sonst bleibt nur die Nummer */
  const inMitte=(i,name,mitNr)=>{const a=rad(i),c=Math.abs(Math.cos(a)),n=Math.abs(Math.sin(a)),q=T(i.x,i.z),t=String(nr.get(i.id)),passt=(b,h)=>b*c+h*n<=mm(i.w)-.9&&b*n+h*c<=mm(i.l)-.9;let Z=[],pt=0;
   for(const p of[9,8,7,6]){for(let teile=1;teile<=3&&!pt;teile++){const w=name.replace(/ × /g,'\u00a0×\u00a0').replace(/(\d) (m|kg|t)\b/g,'$1\u00a0$2').split(' '),ziel=width(w.join(' '),p,1)/teile*1.12,L=[''];for(const v of w){const k=L.length-1,n2=L[k]?L[k]+' '+v:v;if(L[k]&&L.length<teile&&width(n2,p,1)>ziel)L.push(v);else L[k]=n2}const b=Math.max(...L.map(v=>width(v,p,1))),h=L.length*p/K*1.15+(mitNr?6.4:0);if(passt(b,h)){Z=L;pt=p}}if(pt)break}
   if(!pt){if(mitNr)belegt.push([q[0],q[1],marke(q[0],q[1],t,8.5,INK,0xffffff)]);return false}
   const zh=pt/K*1.15,H0=Z.length*zh+(mitNr?6.4:0),b=Math.max(...Z.map(v=>width(v,pt,1)));let y=q[1]-H0/2;pdf.rect(q[0]-b/2-.6,y-.2,b+1.2,H0+.6,{f:mitNr?FARBE.Zelte:FARBE[cat(i)]||0xe2ddd0});if(mitNr){marke(q[0],y+2.8,t,10,INK,0xffffff);y+=6.4}for(const v of Z){pdf.text(q[0],y+zh*.78,v,pt,{b:1,a:'m'});y+=zh}return true};
  const schild=(x,y,t,pt=7.5)=>{const b=width(t,pt,1);pdf.rect(x-b/2-.8,y-2.8,b+1.6,3.8,{f:0xffffff,s:0xcbbf9d,w:.12});pdf.text(x,y,t,pt,{b:1,a:'m'})};
  if(grob){for(const i of zelt)inMitte(i,i.n||byT[i.t].name,true);for(const i of rest)if(cat(i)==='Fahrzeuge'||i.t==='kuehl'||(i.t==='box'&&!imZelt(i))){const n=i.n||byT[i.t].name;if(!inMitte(i,n,false)){const E=eck(i);schild(T(i.x,i.z)[0],Math.max(...E.map(e=>e[1]))+4.6,n)}}}
  else if(fern){for(const i of zelt)if(mm(Math.min(i.w,i.l))>=4){const q=T(i.x,i.z);pdf.text(q[0],q[1]+1,String(nr.get(i.id)),7.5,{b:1,a:'m',c:0xffffff})}for(const i of rest)if(cat(i)==='Fahrzeuge')schild(T(i.x,i.z)[0],Math.max(...eck(i).map(e=>e[1]))+4.4,i.n||byT[i.t].name,7)}
  else{for(const i of zelt)if(i!==det){const q=T(i.x,i.z);if(q[0]>F[0]+4&&q[0]<F[0]+F[2]-4&&q[1]>F[1]+3&&q[1]<F[1]+F[3]-3)pdf.text(q[0],q[1]+1,'Zelt '+nr.get(i.id),8,{b:1,a:'m',c:0x9b9d96})}
   for(const i of[...boden,...rest]){if(fremd(i))continue;const g=cat(i)==='Boden',ph=Math.min(i.w,i.l),t=String(nr.get(i.id)),k=symVon(i);
    if(k){const q=T(i.x,i.z),b=Math.min(7,Math.max(4.6,mm(ph)*.62));symbol(pdf,k,q[0],q[1],b);marke(q[0]+b*.5+1.1,q[1]-b*.5-.5,t,6.5,0xffffff,INK,1);continue}
    const pt=g?8:Math.max(5.5,Math.min(8.5,mm(ph)*1.55)),q=g?lp(i,-i.w/2+Math.min(i.w*.2,.55),-i.l/2+Math.min(i.l*.2,.55)):T(i.x,i.z),r=Math.max(width(t,pt,1)/2+.9,pt/K*.55+.35);if(g)marke(...q,t,pt,0x7d807a,0xffffff);else if(mm(ph)<r*2||i.la||i.t==='spuele')marke(...(i.w>4*i.l?lp(i,(seite=-seite)*.45,0):q),t,pt,0xffffff,INK,1);else pdf.text(q[0],q[1]+pt/K*.36,t,pt,{b:1,a:'m'})}}
  /* Leitungslängen: Platz auf dem sichtbaren Stück suchen, möglichst neben den Zelten */
  for(const l of plan.lines){const P=PT(flur(l.p)),W0=flur(l.p);let G=0;for(let k=1;k<W0.length;k++)G+=Math.hypot(W0[k][0]-W0[k-1][0],W0[k][1]-W0[k-1][1]);const t=(l.n?l.n+' ':'')+nf(G)+' m',b=width(t,6.5),S=[];for(let k=1;k<P.length;k++){const d=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]),n=Math.min(400,Math.ceil(d));for(let j=0;j<=n;j++)S.push([P[k-1][0]+(P[k][0]-P[k-1][0])*j/n,P[k-1][1]+(P[k][1]-P[k-1][1])*j/n])}
   const V=S.filter(q=>q[0]>F[0]+b/2+2&&q[0]<F[0]+F[2]-b/2-2&&q[1]>F[1]+3&&q[1]<F[1]+F[3]-3);if(V.length<b*.9)continue;const m=V.length>>1,frei=q=>!belegt.some(e=>Math.abs(e[0]-q[0])<e[2]+b/2+1&&Math.abs(e[1]-q[1])<e[2]+2)&&![...zelt,...rest.filter(i=>!imZelt(i))].some(i=>{const K1=PT(ecken(i,.2)),X=K1.map(e=>e[0]),Y=K1.map(e=>e[1]);return q[0]+b/2>Math.min(...X)&&q[0]-b/2<Math.max(...X)&&q[1]+1.6>Math.min(...Y)&&q[1]-1.6<Math.max(...Y)});
   const q=V.map((e,k)=>[Math.abs(k-m),e]).sort((x,y)=>x[0]-y[0]).map(e=>e[1]).find(frei);if(!q)continue;belegt.push([q[0],q[1],b/2]);pdf.rect(q[0]-b/2-.6,q[1]-1.5,b+1.2,3,{f:0xffffff});pdf.text(q[0],q[1]+.85,t,6.5,{a:'m'})}
  if(O.kasten){const[a,b,c,d]=O.kasten;pdf.poly(PT([[a,b],[c,b],[c,d],[a,d]]),{s:ROT,w:.3,d:[2,1.2]});const q=T(a,b);pdf.text(q[0]+.5,q[1]-1.2,'Ausschnitt Blatt 1',7,{c:ROT})}
  if(O.bezug){const q=T(0,0);pdf.line([[q[0]-2.5,q[1]],[q[0]+2.5,q[1]]],{s:ROT,w:.35});pdf.line([[q[0],q[1]-2.5],[q[0],q[1]+2.5]],{s:ROT,w:.35});pdf.circ(q[0],q[1],1.4,{s:ROT,w:.35})}
 })};

 const inZelt=(t,i)=>{const[x,z]=lokal(t,i.x,i.z);return Math.abs(x)<=t.w/2&&Math.abs(z)<=t.l/2},imZelt=i=>zelte.some(t=>inZelt(t,i));
 const drin=t=>items.filter(i=>i!==t&&!zeltig(i)&&inZelt(t,i)),mitBlatt=zelte.filter(t=>drin(t).length);
 /* Blatt 1: Lager mit Zelten und Fahrzeugen, ohne Einrichtung. Blatt 2: Umgebung mit ganzen Leitungen */
 const uebersicht=(A,titel,unter,O,e)=>{const s=mass(A,W,H,e),[fw,fh]=platz(W,H,e),F=[R,R+KOPF,fw,fh],cx=(A[0]+A[2])/2,cz=(A[1]+A[3])/2,T=(x,z)=>[F[0]+fw/2+(x-cx)*1000/s,F[1]+fh/2+(z-cz)*1000/s],hw=fw*s/2000,hh=fh*s/2000,schritt=[1,2,5,10,20,50].find(v=>v*1000/s>=12)||100;
  kopf(titel,`Draufsicht 1 : ${s}   ·   ${unter}`);zeichne(F,T,s,{umgebung:D.umgebung,raster:[cx-hw,cz-hh,hw*2,hh*2],schritt,bezug:1,...O});pdf.rect(...F,{s:INK,w:.3});nord(W-R-6,R+8,0);
  const y=F[1]+fh+6,bl=balken(R,y,s);let lx=R+Math.max(bl+16,46),ly=y+1.4;const neu=w=>{if(lx+w>W-R){lx=R+Math.max(bl+16,46);ly+=4.6}},LL=Object.entries(LT).filter(([t])=>plan.lines.some(l=>l.t===t));for(const[t,q]of LL){const w=width(q.name,8)+16;neu(w);pdf.line([[lx,ly-1],[lx+8,ly-1]],{s:q.c,w:t==='weg'?2:.7,d:STRICH[t]});pdf.text(lx+10,ly,q.name,8);lx+=w}
  for(const[an,name,f]of[[plan.lines.some(l=>!STROM.has(l.t)&&l.d?.some(d=>d?.[3])),'Y-Stück',(x,y)=>yZeichen(x,y,INK)],[plan.lines.some(l=>l.h&&!STROM.has(l.t)),'Absperrhahn',(x,y)=>hahnZeichen(x,y,[x+1,y],INK)],[plan.lines.some(l=>l.h&&STROM.has(l.t)),'Mehrfachstecker',(x,y)=>steckZeichen(x,y,[x+1,y],INK)]])if(an){const w=width(name,8)+10;neu(w);f(lx+2,ly-1);pdf.text(lx+5,ly,name,8);lx+=w}
  if(O.grob&&zelte.length){neu(18);pdf.poly([[lx+2,ly-2.4],[lx+5,ly-2.4],[lx+3.5,ly]],{f:ROT});pdf.text(lx+7,ly,'Tür 1',8);lx+=20}
  neu(62);pdf.line([[lx+2,ly-1],[lx+6,ly-1]],{s:ROT,w:.35});pdf.line([[lx+4,ly-3],[lx+4,ly+1]],{s:ROT,w:.35});pdf.text(lx+10,ly,`Bezugspunkt (Koordinate), Raster ${schritt} m`,8);return[cx-hw,cz-hh,cx+hw,cz+hh]};
 {const e=zTab(W),B=uebersicht(LA,'Aufbauplan: '+plan.name,`${ort}   ·   Stand ${D.heute}`,{grob:1},e),weit=GA[0]+1<B[0]||GA[1]+1<B[1]||GA[2]-1>B[2]||GA[3]-1>B[3];
  if(zelte.length){const sp=W>250?3:2,b=(W-2*R)/sp,n=Math.ceil(zelte.length/sp),y0=H-R-e+1;pdf.text(R,y0,'Zelte'+(weit?' (ganze Umgebung und Zuleitungen auf Blatt 2)':''),8.5,{b:1});zelte.forEach((t,k)=>{const x=R+Math.floor(k/n)*b,y=y0+5.4+(k%n)*4.8,c=byT[t.t],bl=mitBlatt.indexOf(t);pdf.circ(x+2.2,y-1,2.1,{f:INK});pdf.text(x+2.2,y+.1,String(nr.get(t.id)),7.5,{b:1,a:'m',c:0xffffff});const r=bl<0?'leer':'Blatt '+(bl+(weit?3:2));pdf.text(x+6,y,fit(`${t.n?t.n+' ('+c.name+')':c.name}, ${nf(t.w)} × ${nf(t.l)} m`,8,b-10-width(r,8)-3),8);pdf.text(x+b-5,y,r,8,{a:'r',c:GRAU})})}
  if(weit)uebersicht(GA,'Umgebung und Zuleitungen',`${ort}   ·   Zelte mit Nummer, Einzelheiten auf Blatt 1`,{fern:1,kasten:B},0)}

 /* Detailblätter: jedes Zelt mit Inhalt, Tür 1 unten */
 for(const t of liste.filter(zeltig)){const I=drin(t);if(!I.length)continue;const L=liste.filter(i=>I.includes(i)),nah=i=>{const[x,z]=lokal(t,i.x,i.z);return Math.abs(x)<=t.w/2+1.6&&Math.abs(z)<=t.l/2+1.6},DA=liste.filter(i=>!zeltig(i)&&!imZelt(i)&&nah(i)),fremd=i=>!I.includes(i)&&!DA.includes(i),zeile=5,hoch=!quer,TB=hoch?Math.min(H*.42,(L.length+DA.length)*zeile+22):0,fw=hoch?W-2*R:(W-2*R)*.52,fh=H-2*R-KOPF-10-TB,rand=1.5,s=SKALA.find(q=>(t.w+2*rand)*1000/q<=fw&&(t.l+2*rand)*1000/q<=fh)||200,F=[R,R+KOPF,fw,fh];
  const T=(x,z)=>{const[a,b]=lokal(t,x,z);return[F[0]+fw/2+a*1000/s,F[1]+fh/2+b*1000/s]},c=byT[t.t],nm=t.n?`${t.n} (${c.name})`:c.name;
  kopf(`Zelt ${nr.get(t.id)}: ${nm}`,`Einrichtung 1 : ${s}   ·   ${nf(t.w,2)} × ${nf(t.l,2)} m   ·   Tür 1 unten`);zeichne(F,T,s,{zelt:t,fremd});pdf.rect(...F,{s:INK,w:.3});nord(W-R-6,R+8,Math.PI-t.r*Math.PI/180);
  const b=t.w*500/s,h=t.l*500/s,mx=F[0]+fw/2,my=F[1]+fh/2,bem=(p,q,x,y,txt)=>{pdf.line([p,q],{s:ROT,w:.2});for(const e of[p,q])pdf.circ(e[0],e[1],.5,{f:ROT});const w=width(txt,7.5);pdf.rect(x-w/2-.8,y-2.6,w+1.6,3.6,{f:0xffffff});pdf.text(x,y,txt,7.5,{a:'m',c:ROT})};const e=1100/s+1;
  bem([mx-b,my-h-e],[mx+b,my-h-e],mx,my-h-e+1,nf(t.w,2)+' m');bem([mx-b-e,my-h],[mx-b-e,my+h],mx-b-e,my+1,nf(t.l,2)+' m');balken(F[0]+4,F[1]+fh-8,s);
  /* Tabelle mit Abständen der Mitte von linker Wand und Tür 1 */
  const tx=hoch?R:F[0]+fw+8,tw=W-R-tx;let y=hoch?F[1]+fh+8:F[1]+3;const SB=[...L,...DA].some(symVon);const kopfz=()=>{pdf.text(tx,y,'Nr.',8,{b:1});pdf.text(tx+(SB?14.5:9),y,'Objekt',8,{b:1});pdf.text(tx+tw-17,y,'von links',8,{b:1,a:'r'});pdf.text(tx+tw,y,'von Tür 1',8,{b:1,a:'r'});y+=1.6;pdf.line([[tx,y],[tx+tw,y]],{s:INK,w:.25});y+=4};kopfz();
  const max=H-R-10;for(const i of[...L,...(DA.length?[null]:[]),...DA]){if(!i){if(y+zeile>max)break;y+=1.5;pdf.text(tx,y,'Draußen daneben',8,{b:1,c:GRAU});y+=zeile;continue}if(y>max){pdf.text(tx,y,'weitere siehe Positionsliste',8,{c:GRAU});break}const[a,z]=lokal(t,i.x,i.z);pdf.text(tx,y,String(nr.get(i.id)),8.5,{b:1});const k=symVon(i);if(k)symbol(pdf,k,tx+10.6,y-1.1,4);pdf.text(tx+(SB?14.5:9),y,fit(D.name(i),8.5,tw-(SB?51:46)),8.5);if(DA.includes(i)){y+=zeile;continue}pdf.text(tx+tw-17,y,nf(a+t.w/2,2)+' m',8.5,{a:'r'});pdf.text(tx+tw,y,nf(t.l/2-z,2)+' m',8.5,{a:'r'});y+=zeile}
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
