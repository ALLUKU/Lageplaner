/* Gebäude der Umgebung: baut aus Grundriss, Höhe und OpenStreetMap-Angaben Wände, Dächer und Kleinteile als reine Zahlenlisten.
   Kennt kein three.js, die Zerlegung in Dreiecke kommt als Funktion von außen. scene.js macht daraus je Material ein Netz.
   Eingang je Gebäude: [Höhe, Punkte, Angaben]. Angaben (alle freiwillig, siehe osm.js):
   k Art, l Stockwerke, hh 1 = Höhe eingetragen, rs Dachform, rh Dachhöhe, ra Dachneigung, rd Dachrichtung (Grad), ro 'across' = First quer,
   wc/rc Wand- und Dachfarbe, wm/rm Wand- und Dachmaterial, mh Unterkante, i Innenhöfe, t 1 = Gebäudeteil, u 1 = Umriss, den Teile ersetzen
   Was fehlt, wird aus Grundfläche, Nachbarn und Straßenlage geschätzt, bei gleichem Ort immer gleich. */
{
const D=Math.PI/180,zahl=(v,a,b)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):null;
const rgb=c=>[c>>16&255,c>>8&255,c&255].map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
const PUTZ=[0xe9e3d5,0xe4d6bb,0xf0ede6,0xd9cfbf,0xe6dccb,0xd8dad6,0xe8d9c6],KLINKER=[0xb07a66,0xa56a58,0xba8468,0x94645a,0xc09a80],BUERO=[0xd5d4cd,0xc2c4c3,0xded8cc,0xb9b2a6],BLECH=[0xc9ced1,0xaeb7bd,0xdcdcd6,0x8fa0ab],HOLZ=[0x8a6a4a,0x74583f,0x9c7d58],
 ZIEGEL=[0x55585d,0x9a5d4a,0x7c5a4d,0xa5674f,0x484b50,0x8a5747],TUER=[0x5a3d2b,0xe8e6e0,0x34424c,0x4c5a4a,0x7a2f28],TOR=[0xe6e5e0,0x8d9498,0x6e5341,0x55606a];
/* Fläche mit Vorzeichen; positiv heißt: rechts neben der Laufrichtung ist außen */
const flaeche=P=>{let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=P[j][0]*P[i][1]-P[i][0]*P[j][1];return s/2};
const paare=p=>{const P=[];for(let i=0;i+1<p.length;i+=2){const q=[p[i],p[i+1]],z=P[P.length-1];if(!z||Math.hypot(q[0]-z[0],q[1]-z[1])>.05)P.push(q)}while(P.length>1&&Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<.06)P.pop();return P};
const innen=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
const abst=(L,x,z)=>{let d=1e9;for(let i=2;i<L.length;i+=2){const u=L[i]-L[i-2],v=L[i+1]-L[i-1],t=Math.max(0,Math.min(1,((x-L[i-2])*u+(z-L[i-1])*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(x-L[i-2]-t*u,z-L[i-1]-t*v))}return d};
const wuerfel=(x,z)=>{let s=(Math.abs(Math.round(x)*73856093^Math.round(z)*19349663)%2147483646)+1;const f=()=>(s=s*16807%2147483647)/2147483647;f();f();return f};
const nimm=(L,q)=>L[Math.min(L.length-1,q*L.length|0)];

/* Art aus Grundfläche und Höhe, wenn die Karte nur "Gebäude" sagt */
const artVon=(k,A,h,l)=>k||(h>24?'buero':A<14?'schuppen':A<48&&h<=4.5?'garage':A<48&&h===7&&!l?'garage':A<300?'haus':A<1000||l>2||h>11?'block':'halle');

/* Zerlegt einen Grundriss in bis zu vier Rechtecke entlang seiner Hauptrichtung. null = zu schief oder zu verwinkelt */
const zerlege=P=>{const n=P.length,W=new Map();
 for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);let w=Math.atan2(dz,dx)%(Math.PI/2);if(w<0)w+=Math.PI/2;const k=Math.round(w/D/3)%30,e=W.get(k)||[0,0,0];e[0]+=l;e[1]+=Math.cos(4*w)*l;e[2]+=Math.sin(4*w)*l;W.set(k,e)}
 const e=[...W.values()].sort((a,b)=>b[0]-a[0])[0],w=Math.atan2(e[2],e[1])/4,c=Math.cos(w),s=Math.sin(w),Q=P.map(([x,z])=>[x*c+z*s,z*c-x*s]);
 const linien=k=>{const v=Q.map(q=>q[k]).sort((a,b)=>a-b),L=[];let g=[v[0]];for(const x of v.slice(1)){if(x-g[0]<.7)g.push(x);else{L.push(g);g=[x]}}L.push(g);return L.map((g,i)=>i===0?g[0]:i===L.length-1?g[g.length-1]:g.reduce((a,b)=>a+b)/g.length)};
 const X=linien(0),Z=linien(1);if(X.length<2||Z.length<2||X.length>22||Z.length>22)return null;
 const nx=X.length-1,nz=Z.length-1,V=[],S=[new Float64Array(nx+1)];let ges=0;
 for(let j=0;j<nz;j++){V.push([]);S.push(new Float64Array(nx+1));for(let i=0;i<nx;i++){const v=innen(Q,(X[i]+X[i+1])/2,(Z[j]+Z[j+1])/2)?1:0;V[j].push(v);ges+=v*(X[i+1]-X[i])*(Z[j+1]-Z[j]);S[j+1][i+1]=S[j][i+1]+S[j+1][i]-S[j][i]+v}}
 const A=Math.abs(flaeche(P));if(Math.abs(ges-A)>Math.max(3,A*.09))return null;
 const frei=V.map(r=>r.slice()),R=[];
 while(R.length<4){let best=null,bg=0;for(let a=0;a<nx;a++)for(let b=a+1;b<=nx;b++)for(let u=0;u<nz;u++)for(let o=u+1;o<=nz;o++){if(S[o][b]-S[u][b]-S[o][a]+S[u][a]<(b-a)*(o-u))break;let neu=0;for(let j=u;j<o;j++)for(let i=a;i<b;i++)if(frei[j][i])neu+=(X[i+1]-X[i])*(Z[j+1]-Z[j]);const g=neu+.001*(X[b]-X[a])*(Z[o]-Z[u]);if(neu>0&&g>bg){bg=g;best=[a,u,b,o,neu]}}
  if(!best||(R.length&&best[4]<7))break;for(let j=best[1];j<best[3];j++)for(let i=best[0];i<best[2];i++)frei[j][i]=0;R.push([X[best[0]],Z[best[1]],X[best[2]],Z[best[3]]])}
 return R.length?{R,ab:([u,v])=>[u*c-v*s,u*s+v*c],auf:(dx,dz)=>[dx*c+dz*s,dz*c-dx*s]}:null};

/* Sammelt Flächen je Material. n = Näherungswert, wohin die Fläche zeigen soll; danach richtet sich die Laufrichtung */
const sammler=()=>{const T={};return{T,f(m,P,U,c,n){const t=T[m]||(T[m]={P:[],N:[],C:[],U:[]});
  for(let i=1;i<P.length-1;i++){const a=P[0],b=P[i],d=P[i+1],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...N);if(l<1e-6)continue;const um=N[0]*n[0]+N[1]*n[1]+N[2]*n[2]<0,q=um?-1/l:1/l;N=N.map(x=>x*q);
   for(const k of um?[0,i+1,i]:[0,i,i+1]){t.P.push(...P[k]);t.N.push(...N);t.C.push(...c);t.U.push(...U[k])}}}}};

const bauen=(B,strassen=[],tri)=>{const nah=sammler(),fern=sammler(),info=[];
 const H=B.map(([h,p,d],nr)=>{d=d&&typeof d==='object'?d:{};let P=paare(p);if(P.length<3||d.u)return null;if(flaeche(P)<0)P.reverse();const A=flaeche(P);if(A<1.5)return null;
  const m=P.reduce((s,q)=>[s[0]+q[0]/P.length,s[1]+q[1]/P.length],[0,0]);h=zahl(h,1,400)||7;let l=zahl(d.l,0,120);if(!l&&!d.k&&!d.hh&&h!==7&&h!==3){const q=(h-1.5)/3.1;if(Math.abs(q-Math.round(q))<.02)l=Math.round(q)}
  return{nr,P,A,m,h,l,d,k:artVon(typeof d.k==='string'?d.k:'',A,h,l),brand:[],vor:nr}});
 /* Brandwände: Kanten, an denen ein Nachbar anliegt. Aneinandergebaute Häuser ähnlicher Höhe bekommen denselben Würfel */
 const K=new Map(),key=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
 H.forEach(b=>b&&b.P.forEach((a,i)=>{const c=b.P[(i+1)%b.P.length],n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/12)),da=new Set();for(let j=0;j<=n;j++)da.add(key(a[0]+(c[0]-a[0])*j/n,a[1]+(c[1]-a[1])*j/n));for(const q of da){if(!K.has(q))K.set(q,[]);K.get(q).push([b.nr,a,c])}}));
 const wurzel=i=>{while(H[i].vor!==i)i=H[i].vor;return i};
 for(const b of H)if(b)b.P.forEach((a,i)=>{const c=b.P[(i+1)%b.P.length],mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1.5)return;const[gx,gz]=[Math.floor(mx/12),Math.floor(mz/12)];
  for(let q=-1;q<2;q++)for(let w=-1;w<2;w++)for(const[nr,e,f]of K.get((gx+q)+','+(gz+w))||[]){if(nr===b.nr||b.brand[i])continue;const o=H[nr],L=Math.hypot(f[0]-e[0],f[1]-e[1]);if(L<1.5||Math.abs((c[0]-a[0])*(f[1]-e[1])-(c[1]-a[1])*(f[0]-e[0]))>.12*l*L||abst([...e,...f],mx,mz)>.35)continue;
   if(o.h>=b.h*.7)b.brand[i]=1;if(o.k===b.k&&Math.abs(o.h-b.h)<1.5){const x=wurzel(b.nr),y=wurzel(nr);if(x!==y)H[Math.max(x,y)].vor=Math.min(x,y)}}});
 for(const b of H)if(b){try{haus(b,H[wurzel(b.nr)])}catch(e){info[b.nr]={fehler:String(e)}}}

 function haus(b,erst){const{P,A,m,d,k,h}=b,n=P.length,W=wuerfel(...erst.m),E=wuerfel(...m),weit=Math.hypot(...m),S=weit<75?nah:fern,fein=weit<230;
  const wohn=k==='haus'||k==='block',klein=k==='garage'||k==='schuppen',y0=Math.min(zahl(d.mh,0,390)||0,h-.5);
  const w1=W(),w2=W(),w3=W(),w4=W(),e1=E(),e2=E(),e3=E();
  /* Wand: Material und Farbe */
  let M=/brick|clinker|klinker/.test(d.wm)?'klinker':/wood|timber/.test(d.wm)?'holz':/metal|steel|alumin/.test(d.wm)?'blech':/glass|mirror/.test(d.wm)?'glas':/plaster|concrete|stone|render/.test(d.wm)?'putz':k==='halle'?'blech':k==='scheune'?(w1<.6?'holz':'klinker'):k==='schuppen'?'holz':k==='glas'?'glas':k==='kirche'||k==='turm'?(w1<.6?'klinker':'putz'):wohn?(w1<.45?'klinker':'putz'):'putz';
  const farbe=zahl(d.wc,0,0xffffff),wc=rgb(farbe??nimm({klinker:KLINKER,holz:HOLZ,blech:BLECH,glas:[0xb9d2d8]}[M]||(k==='buero'?BUERO:PUTZ),M==='putz'&&wohn?e1:w2)),hell=rgb(0xe9e7e1),grau=rgb(0x85898b);
  /* Stockwerke, Dachform, Dachhöhe */
  const sockel=y0<.5&&!klein&&k!=='dach'&&k!=='glas'?.4:0;let form=typeof d.rs==='string'?d.rs:'',Z=null;
  const eck=n<=22?zerlege(P):null,schmal=eck?Math.min(eck.R[0][2]-eck.R[0][0],eck.R[0][3]-eck.R[0][1]):0;
  if(/gambrel|half-hipped|round|saltbox|gabled|cross_gabled|side_/.test(form))form=form==='half-hipped'?'krueppel':'sattel';else if(/hipped|mansard/.test(form))form='walm';else if(/pyramid|dome|onion|cone/.test(form))form='spitz';else if(/skillion|lean_to/.test(form))form='pult';else if(form)form='flach';
  if(!form)form=d.t||d.i?.length||h>22?'flach':k==='haus'?(schmal>4.5&&schmal<17?(b.brand.some(Boolean)||w3<.8?'sattel':w3<.93?'walm':'flach'):'flach'):k==='block'?(schmal>6&&schmal<15.5&&w3<.65?'sattel':'flach'):k==='scheune'||k==='glas'?'sattel':k==='kirche'?(schmal<26?'sattel':'flach'):k==='schuppen'?(w3<.6?'pult':'sattel'):k==='garage'?(w3<.15?'sattel':'flach'):'flach';
  if(form!=='flach'&&form!=='spitz'&&!eck)form='flach';if(form==='spitz'&&n>40)form='flach';
  const neig=zahl(d.ra,3,75)??({haus:36+10*w4,block:30,scheune:22,kirche:52,schuppen:16,garage:22,glas:24}[k]||28),halb=form==='spitz'?Math.sqrt(A)/2:schmal/2;
  let dh=form==='flach'?0:zahl(d.rh,.3,80)??Math.min(form==='pult'?Math.tan(Math.min(neig,d.ra?75:12)*D)*schmal:Math.tan(neig*D)*halb,k==='kirche'?16:7);
  let tr;if(d.hh||(d.t&&!b.l)||(!b.l&&h!==7&&h!==3))tr=form==='flach'?h:Math.max(y0+(h-y0)*.35,h-dh);
  else if(b.l)tr=Math.max(y0+2.4,b.l*(k==='halle'?4:2.9)+(wohn?.5:.2));
  else tr=y0+({garage:2.6,schuppen:2.2,dach:2.9,glas:2.4,scheune:4.6,kirche:8.5,haus:form==='flach'?6.2:A<75&&!b.brand.some(Boolean)?3.4:5.6,halle:7.2}[k]||h);
  if(!(tr>y0+.4))tr=y0+.5;if(d.hh&&form!=='flach')dh=Math.max(.3,h-tr);
  const stock=Math.max(1,Math.min(120,Math.round((tr-y0-sockel)/((b.l&&(tr-y0)/b.l>2.2&&(tr-y0)/b.l<6)?(tr-y0)/b.l:k==='halle'||k==='kirche'?1e3:k==='buero'?3.4:2.85)))),sh=(tr-y0-sockel)/stock;
  const fen={putz:wohn?'putzF':'bueroF',klinker:wohn?'klinkerF':'bueroF',glas:'glas'}[M];if(k==='kirche'||k==='turm')M=M==='blech'?'putz':M;
  const FM=k==='kirche'?'kircheF':k==='halle'?'halleF':klein||k==='scheune'||k==='turm'||k==='dach'||M==='holz'||M==='blech'?null:fen;
  const wand=(a,c,u0,u1,m2,y,Y,v0,v1,col,nn)=>S.f(m2,[[a[0],y,a[1]],[c[0],y,c[1]],[c[0],Y,c[1]],[a[0],Y,a[1]]],[[u1,v0],[u0,v0],[u0,v1],[u1,v1]],col,nn);
  /* Straßenseite: Kante, die dem nächsten Weg am nächsten liegt */
  let front=-1,fd=1e9;const nahS=fein&&!d.t?strassen.filter(s=>s[1]!=='rail'&&s[1]!=='water'&&s[1]!=='tunnel'&&s[2].some((v,i)=>!(i%2)&&Math.hypot(v-m[0],s[2][i+1]-m[1])<140)):[];
  if(!d.t&&y0<.5&&k!=='dach'&&k!=='glas')P.forEach((a,i)=>{const c=P[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<2.2||b.brand[i])return;let s=60;const nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,x=(a[0]+c[0])/2+nx,z=(a[1]+c[1])/2+nz;for(const q of nahS)s=Math.min(s,abst(q[2],x,z)+(q[1]==='path'?4:0));s-=Math.min(l,12)*.35;if(s<fd){fd=s;front=i}});
  /* Offenes Dach (Carport, Überdachung): Pfosten und Platte statt Wänden */
  const quader=(m2,x,z,ux,uz,L,Q,y,Y,col)=>{const v=[-uz,ux],e=(s,t)=>[x+ux*L/2*s+v[0]*Q/2*t,z+uz*L/2*s+v[1]*Q/2*t],R=[e(-1,-1),e(1,-1),e(1,1),e(-1,1)];R.forEach((a,i)=>{const c=R[(i+1)%4],nn=[a[0]+c[0]-2*x,0,a[1]+c[1]-2*z],l=Math.hypot(c[0]-a[0],c[1]-a[1]);wand(a,c,0,l,m2,y,Y,y,Y,col,nn)});S.f(m2,R.map(q=>[q[0],Y,q[1]]),[[0,0],[L,0],[L,Q],[0,Q]],col,[0,1,0])};
  const ringe=[P,...(Array.isArray(d.i)?d.i:[]).map(paare).filter(q=>q.length>2).map(q=>{if(flaeche(q)>0)q.reverse();return q})];
  if(k==='dach'){P.forEach((a,i)=>{if(i<12){const s=.94;quader('blechG',m[0]+(a[0]-m[0])*s,m[1]+(a[1]-m[1])*s,1,0,.16,.16,y0,tr,grau)}})}
  else ringe.forEach((R,ri)=>R.forEach((a,i)=>{const c=R[(i+1)%R.length],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);if(l<.05)return;const nn=[dz/l,0,-dx/l],zu=!ri&&b.brand[i],ab=t=>[a[0]+dx*t,a[1]+dz*t];
    if(sockel)wand(a,c,0,l,'glatt',y0,y0+sockel,0,sockel,wc.map(v=>v*.45),nn);
    const y=y0+sockel;if(!FM||zu||l<1.5){const gl={putzF:'putz',klinkerF:'klinker',bueroF:M,kircheF:M}[FM]||M;wand(a,c,0,l,FM&&gl==='glas'?'glas':gl,y,tr,y,tr,wc,nn)}
    else{const f=Math.max(1,Math.round(l/(k==='halle'?5:k==='kirche'?4:k==='buero'?3.2:2.9))),o=(E()*4|0)/4,uo=(E()*4|0)/4,vs=k==='halle'||k==='kirche'?1:4,us=vs===1?1:4;
     const teil=(s,t,m2,q,r)=>{const g=m2===FM;wand(ab(s/f),ab(t/f),g?uo+(f-t)/us:0,g?uo+(f-s)/us:l*(t-s)/f,m2,y+q*sh,y+r*sh,g?o+q/vs:q*sh,g?o+r/vs:r*sh,wc,nn)};
     if(!ri&&i===front&&fein&&(wohn||k==='buero')){const s=f>2?1+(e2*(f-2)|0):e2*f|0;if(s)teil(0,s,FM,0,stock);teil(s,s+1,FM==='klinkerF'?'klinker':'putz',0,1);if(stock>1)teil(s,s+1,FM,1,stock);if(s+1<f)teil(s+1,f,FM,0,stock);
      const q=ab((s+.5)/f),bw=Math.min(k==='buero'?1.8:1.05,l/f*.8),th=Math.min(2.15,sh-.1),u=[dx/l,dz/l],A1=[q[0]-u[0]*bw/2+nn[0]*.05,q[1]-u[1]*bw/2+nn[2]*.05],B1=[q[0]+u[0]*bw/2+nn[0]*.05,q[1]+u[1]*bw/2+nn[2]*.05];
      wand(A1,B1,0,1,'tuer',y,y+th,0,1,rgb(nimm(TUER,e3)),nn);quader('glatt',q[0]+nn[0]*.5,q[1]+nn[2]*.5,u[0],u[1],bw+.5,1.1,0,sockel+y0,grau);quader('blechG',q[0]+nn[0]*.45,q[1]+nn[2]*.45,u[0],u[1],bw+.7,.95,y+th+.12,y+th+.22,grau)}
     else teil(0,f,FM,0,stock)}
    /* Tore an Garagen, Scheunen und Hallen */
    if(!ri&&i===front&&fein&&(k==='garage'||k==='halle'||k==='scheune'||k==='schuppen')){const tb=k==='garage'?2.5:k==='schuppen'?.9:3.6,th=Math.min(k==='garage'?2.15:k==='schuppen'?1.95:3.8,tr-y0-.15),z=Math.min(k==='schuppen'?1:k==='halle'?4:8,Math.max(1,Math.floor(l/(tb+(k==='halle'?4:.6))))),g=Math.min(tb,l*.88);
     const col=rgb(nimm(TOR,w3));for(let j=0;j<z;j++){const s=(j+.5)/z*l,p=t=>[a[0]+dx/l*t+nn[0]*.05,a[1]+dz/l*t+nn[2]*.05];wand(p(s-g/2),p(s+g/2),0,1,k==='schuppen'?'tuer':'tor',y0+.03,y0+th,0,1,col,nn)}}
    /* Attika: Blechkante um flache Dächer */
    if(form==='flach')wand(a,c,0,l,'kante',tr,tr+(klein?.12:.35),0,.3,k==='haus'||klein?grau:grau.map(v=>v*1.25),nn)}));
  /* Deckfläche */
  const RZ=k==='glas'?'glas':/metal|zinc|copper|steel/.test(d.rm)||k==='halle'||k==='dach'||(klein&&w4<.5)?'blechR':'ziegel',rc=rgb(zahl(d.rc,0,0xffffff)??(RZ==='glas'?0xb9d2d8:RZ==='blechR'?nimm([0x8d9498,0x6f7a80,0x9aa3a5],w2):nimm(ZIEGEL,wohn&&erst===b?e3:W())));
  const deckel=(y,m2,col,hoch=1)=>{if(ringe.length===1&&n===4&&P.every((q,i)=>{const a=P[(i+3)%4],c=P[(i+1)%4];return(q[0]-a[0])*(c[1]-q[1])-(q[1]-a[1])*(c[0]-q[0])>0})){S.f(m2,P.map(q=>[q[0],y,q[1]]),P,col,[0,hoch,0]);return}const L=ringe.flat();for(const t of tri(ringe[0],ringe.slice(1)))S.f(m2,t.map(i=>[L[i][0],y,L[i][1]]),t.map(i=>L[i]),col,[0,hoch,0])};
  if(form==='flach')deckel(tr+.04,k==='dach'||k==='glas'?RZ:'kies',k==='dach'||k==='glas'?rc:rgb(zahl(d.rc,0,0xffffff)??nimm([0x8b8880,0x77756f,0x96938b,0x6f7a58],w3)));else deckel(tr-.06,'glatt',rgb(0x9a968c));
  if(k==='dach'||y0>1)deckel(k==='dach'?tr-.12:y0,'glatt',grau,-1);
  const oben=info[b.nr]={k,form,traufe:tr,first:tr+dh,daecher:0,stock,brand:b.brand.filter(Boolean).length};

  if(form==='spitz'){const s=[m[0],tr+dh,m[1]];P.forEach((a,i)=>{const c=P[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]),g=Math.hypot(dh,halb);S.f(RZ,[[a[0],tr,a[1]],[c[0],tr,c[1]],s],[[0,0],[l,0],[l/2,g]],rc,[(a[0]+c[0])/2-m[0],.5,(a[1]+c[1])/2-m[1]])});oben.daecher=1}
  else if(form!=='flach')dachstuhl();
  else if(fein&&k==='halle'&&eck&&!d.t){const[a,u,c,o]=eck.R[0],q=c-a>o-u,L=q?c-a:o-u,Q=q?o-u:c-a;if(Q>9)for(let i=0,z=Math.min(12,Math.floor(L/6));i<z;i++){const s=(i+.5)/z*L,p=eck.ab(q?[a+s,(u+o)/2]:[(a+c)/2,u+s]),r=eck.ab(q?[a+s+1,(u+o)/2]:[(a+c)/2,u+s+1]);quader('glas',p[0],p[1],r[0]-p[0],r[1]-p[1],1.3,Math.min(Q*.5,5),tr,tr+.5,rgb(0xc4d6da))}}
  else if(fein&&(k==='block'||k==='buero')&&eck&&!d.t&&A>160){const[a,u,c,o]=eck.R[0],p=eck.ab([a+(c-a)*(.3+.4*e2),u+(o-u)*.5]),r=eck.ab([a+(c-a)*(.3+.4*e2)+1,u+(o-u)*.5]);quader('blechG',p[0],p[1],r[0]-p[0],r[1]-p[1],Math.min(4,(c-a)*.35),Math.min(3,(o-u)*.35),tr,tr+2.1,grau)}

  function dachstuhl(){const{R,ab:zur,auf}=eck,wbreit=.45;let haupt=null;
   const brand=(R0,s)=>P.some((a,i)=>{if(!b.brand[i])return false;const c=P[(i+1)%n],[u,v]=auf((a[0]+c[0])/2,(a[1]+c[1])/2);const[x0,z0,x1,z1]=R0;return s==='w'?Math.abs(u-x0)<.7&&v>z0&&v<z1:s==='o'?Math.abs(u-x1)<.7&&v>z0&&v<z1:s==='n'?Math.abs(v-z0)<.7&&u>x0&&u<x1:Math.abs(v-z1)<.7&&u>x0&&u<x1});
   R.forEach((r,ri)=>{let[x0,z0,x1,z1]=r,B0=x1-x0,L0=z1-z0;let laengs=B0>=L0;/* true: First entlang x */
    if(!ri){const bx=brand(r,'w')+brand(r,'o'),bz=brand(r,'n')+brand(r,'s');if(bx!==bz&&Math.max(B0,L0)<Math.min(B0,L0)*2.6)laengs=bx>bz;
     const rd=zahl(d.rd,-360,720);if(rd!==null){const[u,v]=auf(Math.sin(rd*D),-Math.cos(rd*D));laengs=Math.abs(v)>Math.abs(u)}else if(d.ro==='across')laengs=B0<L0}
    else{const[a,u,c,o]=haupt.r,q=haupt.laengs,mx=(a+c)/2,mz=(u+o)/2,vor=q?[u-z0,z1-o]:[a-x0,x1-c],ueber=Math.max(...vor);
     if(ueber>1.4){if(q){if(vor[0]<=.1&&z0<mz)z0=mz;if(vor[1]<=.1&&z1>mz)z1=mz}else{if(vor[0]<=.1&&x0<mx)x0=mx;if(vor[1]<=.1&&x1>mx)x1=mx}laengs=!q}else{const w=q?Math.max(a-x0,x1-c):Math.max(u-z0,z1-o);if(w<1.4)return;laengs=q}}
    const Q=laengs?z1-z0:x1-x0,L=laengs?x1-x0:z1-z0;if(Q<2||L<1.2)return;
    let hh=ri?Math.min(haupt.hh*(Q>=haupt.Q-.3?.985:1)-.02,dh*Q/haupt.Q):dh;if(!ri)haupt={r,laengs,hh,Q};if(hh<.25)return;oben.daecher++;
    /* Ortskoordinaten: s entlang First 0…L, t quer -Q/2…Q/2 */
    const pt=(s,t)=>zur(laengs?[x0+s,(z0+z1)/2+t]:[(x0+x1)/2-t,z0+s]),p3=(s,t,y)=>{const q=pt(s,t);return[q[0],y,q[1]]},ri0=pt(0,0),rs=pt(1,0),rt=pt(0,1),su=[rs[0]-ri0[0],0,rs[1]-ri0[1]],tu=[rt[0]-ri0[0],0,rt[1]-ri0[1]];
    const b0=brand(r,laengs?'w':'n'),b1=brand(r,laengs?'o':'s'),ue=klein||k==='glas'?.15:wbreit,stoss=(s)=>ri&&(s?(laengs?x1<r[2]-.01:z1<r[3]-.01):(laengs?x0>r[0]+.01:z0>r[1]+.01));
    const g0=b0||stoss(0)?0:.3,g1=b1||stoss(1)?0:.3,nor=(a,q)=>[su[0]*a+tu[0]*q,0,su[2]*a+tu[2]*q],auf1=(v,y)=>[v[0],y,v[2]];
    if(form==='pult'){const y=t=>tr+hh*(t/Q+.5),a=[p3(-g0,-Q/2-ue,y(-Q/2-ue)+.06),p3(L+g1,-Q/2-ue,y(-Q/2-ue)+.06),p3(L+g1,Q/2+ue*.5,y(Q/2+ue*.5)+.06),p3(-g0,Q/2+ue*.5,y(Q/2+ue*.5)+.06)],g=Math.hypot(Q,hh);S.f(RZ,a,[[0,0],[L,0],[L,g],[0,g]],rc,[0,1,0]);
     S.f(M,[p3(0,Q/2,tr),p3(L,Q/2,tr),p3(L,Q/2,tr+hh),p3(0,Q/2,tr+hh)],[[0,0],[L,0],[L,hh],[0,hh]],wc,nor(0,1));for(const s of[0,L])S.f(M,[p3(s,-Q/2,tr),p3(s,Q/2,tr),p3(s,Q/2,tr+hh)],[[0,0],[Q,0],[Q,hh]],wc,nor(s?1:-1,0));return}
    const hip=form==='walm'?Math.min(Q/2,L/2):form==='krueppel'?Math.min(Q/2,L/2)*.35:0,h0=b0||stoss(0)?0:hip,h1=b1||stoss(1)?0:hip,st=hh/(Q/2),yT=tr-ue*st+.06,F=tr+hh+.06,U=Q/2+ue,sl=Math.hypot(U,U*st),voll=form==='walm';
    /* t-Lage des Walmfußes: beim Walm an der Traufe, beim Krüppelwalm oben am Giebel */
    const s0=h0&&voll?-ue:-g0,s1=h1&&voll?L+ue:L+g1,kq=.35*U,ky=F-kq*st;
    for(const q of[-1,1]){const V=[[s0,U,yT],[s1,U,yT]];if(h1){if(!voll)V.push([s1,kq,ky]);V.push([L-h1,0,F])}else V.push([s1,0,F]);if(h0){V.push([h0,0,F]);if(!voll)V.push([s0,kq,ky])}else V.push([s0,0,F]);
     S.f(RZ,V.map(([s,t,y])=>p3(s,t*q,y)),V.map(([s,t])=>[s,(U-t)/U*sl]),rc,auf1(nor(0,q),1));
     if(fein&&k!=='glas'){S.f('kante',[p3(s0,U*q,yT-.17),p3(s1,U*q,yT-.17),p3(s1,U*q,yT+.02),p3(s0,U*q,yT+.02)],[[0,0],[1,0],[1,1],[0,1]],grau,nor(0,q));S.f('glatt',[p3(s0,Q/2*q,tr-.1),p3(s1,Q/2*q,tr-.1),p3(s1,U*q,yT-.17),p3(s0,U*q,yT-.17)],[[0,0],[1,0],[1,1],[0,1]],hell,[0,-1,0])}}
    [[0,h0,b0,s0,-1],[L,h1,b1,s1,1]].forEach(([s,hp,bw,se,q])=>{if(stoss(s?1:0))return;
     if(hp){const V=voll?[[se,-U,yT],[se,U,yT],[s-q*hp,0,F]]:[[se,-kq,ky],[se,kq,ky],[s-q*hp,0,F]];S.f(RZ,V.map(v=>p3(...v)),[[0,0],[2*(voll?U:kq),0],[voll?U:kq,sl*(voll?1:.35)]],rc,auf1(nor(q,0),1));if(voll){if(fein)S.f('kante',[p3(se,-U,yT-.17),p3(se,U,yT-.17),p3(se,U,yT+.02),p3(se,-U,yT+.02)],[[0,0],[1,0],[1,1],[0,1]],grau,nor(q,0));return}}
     /* Giebelwand mit Fenster und Ortgang */
     const G=hp?[[-Q/2,tr-.12],[Q/2,tr-.12],[.35*Q/2,tr+hh*.65],[-.35*Q/2,tr+hh*.65]]:[[-Q/2,tr-.12],[Q/2,tr-.12],[0,tr+hh]];S.f(M,G.map(([t,y])=>p3(s,t,y)),G,wc,nor(q,0));
     if(!fein)return;if(!hp&&!bw)for(const e of[-1,1])S.f('kante',[p3(se,U*e,yT-.17),p3(se,U*e,yT+.02),p3(se,0,F+.02),p3(se,0,F-.17)],[[0,0],[0,1],[1,1],[1,0]],hell,nor(q,0));
     if(!bw&&wohn&&hh>2.4&&Q>5){const w=.6,o=s+q*.05,y=tr+.75;S.f('fenster',[p3(o,-w,y),p3(o,w,y),p3(o,w,y+1.25),p3(o,-w,y+1.25)],[[0,0],[1,0],[1,1],[0,1]],[1,1,1],nor(q,0))}});
    if(!wohn||!fein)return;
    /* Schornstein und Dachfenster */
    if(!ri){const rf=Math.max(h0,h1),s=rf*1.05+(L-2.1*rf)*(.25+.5*e2),t=Q*.1*(e1<.5?1:-1),c=pt(s,t);quader('klinker',c[0],c[1],su[0],su[2],.6,.5,F-Math.abs(t)*st-.4,F+.75,rgb(M==='klinker'?0x8a4a3a:0x7d6a60));quader('glatt',c[0],c[1],su[0],su[2],.72,.62,F+.75,F+.83,grau)}
    if(hh>2.2)for(const q of[-1,1]){const z=Math.min(5,Math.floor((L-1.5)/3.4));for(let i=0;i<z;i++){if(E()<.45)continue;const s=(i+.5)/z*(L-2*Math.max(h0,h1,.6))+Math.max(h0,h1,.6),t0=Q/2*.62,t1=Q/2*.38,y=t=>F-t*st+.07,w=.45;if((h0||h1)&&(s<h0*.7||s>L-h1*.7))continue;S.f('dachfenster',[p3(s-w,t0*q,y(t0)),p3(s+w,t0*q,y(t0)),p3(s+w,t1*q,y(t1)),p3(s-w,t1*q,y(t1))],[[0,0],[1,0],[1,1],[0,1]],[1,1,1],auf1(nor(0,q),1))}}
   })}}
 return{nah:nah.T,fern:fern.T,info}};
globalThis.HAUS={bauen,zerlege,artVon,paare,flaeche};
}
