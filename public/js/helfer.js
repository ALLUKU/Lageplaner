/* Rechenhilfen ohne 3D: Zeltvorlagen, Einpassen in andere Zeltgrößen, Magnet beim Verschieben, Kochertypen.
   Zeltkoordinaten: u nach rechts, v zur Tür 1, Ursprung in der Zeltmitte; d = Drehung gegenüber dem Zelt. */
{
const n2=v=>Math.round(v*100)/100,bog=t=>(180-t.r)*Math.PI/180;
const rel=(t,x,z)=>{const c=Math.cos(bog(t)),s=Math.sin(bog(t)),p=x-t.x,q=z-t.z;return[p*c-q*s,p*s+q*c]},absp=(t,u,v)=>{const c=Math.cos(bog(t)),s=Math.sin(bog(t));return[n2(t.x+u*c+v*s),n2(t.z-u*s+v*c)]};
const quer=d=>Math.abs(Math.round(d/90))%2===1,halb=(i,d)=>quer(d)?[i.l/2,i.w/2]:[i.w/2,i.l/2],schief=d=>((d%90)+135)%90-45;
const ecken=i=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const c=Math.cos(bog(i)),s=Math.sin(bog(i)),x=a*i.w/2,z=b*i.l/2;return[i.x+x*c+z*s,i.z-x*s+z*c]});
/* Überlappen sich zwei gedrehte Rechtecke um mehr als eps? */
const trifft=(a,b,eps=.02)=>{const A=ecken(a),B=ecken(b);for(const q of[a,b])for(const w of[bog(q),bog(q)+Math.PI/2]){const x=Math.cos(w),z=-Math.sin(w),p=E=>E.map(e=>e[0]*x+e[1]*z),m=p(A),n=p(B);if(Math.min(Math.max(...m),Math.max(...n))-Math.max(Math.min(...m),Math.min(...n))<=eps)return false}return true};

/* Vorlagen aus dem Plan Köln 2026, geradegerückt: [Kürzel, u, v, d, Zusatz] */
const reihe=(t,u,V,d,x)=>V.map(v=>[t,u,v,d,x]);
const VORLAGEN=[
 {id:'schnippel',n:'Schnippelzelt',t:'sg300',w:5.9,l:6,bo:true,I:[...reihe('btisch',-2.6,[-1.12,1.12],270),...reihe('bbank',-1.1,[-1.12,1.12],270),...reihe('btisch',-.5,[-1.12,1.12],270,{au:true}),...reihe('btisch',0,[-1.12,1.12],270),['btisch',.5,-1.12,270,{zw:'schneid',au:true}],['btisch',.5,1.12,270,{au:true}],...reihe('bbank',1.1,[-1.12,1.12],270),['regalt',2.6,1.12,90,{zw:'lager'}],['btisch',2.6,-1.12,90,{zw:'lager'}]]},
 {id:'lager',n:'Lagerzelt',t:'sg300',w:5.9,l:6,bo:true,I:[...reihe('pal',-2.3,[-2.3,-1.38,-.46,.46,1.38,2.3],270,{la:'gem',lg:3}),...reihe('pal',0,[-1.38,-.46,.46,1.38],270,{la:'gem',lg:3}),...reihe('pal',2.3,[-2.3,-1.38,-.46,.46,1.38,2.3],270,{la:'gem',lg:3})]},
 {id:'spuel',n:'Spülzelt',t:'sg50',w:5.6,l:10,bo:true,I:[...reihe('regalt',-2.45,[3.6,1.35,-.9],270,{zw:'lager'}),['pal',-2.3,-3.2,0],['btisch',0,-3.7,0,{zw:'spuel'}],['btisch',0,-2.3,0,{zw:'spuel'}],['btisch',0,.1,90,{zw:'spuel'}],['btisch',2.45,-.8,90,{zw:'spuel'}],['spuele',2.35,-2.9,90],['pal',2.3,1.3,0],['pal',2.3,2.95,0,{la:'mat',lg:3}],['pal',2.3,4.2,0,{la:'mat',lg:3}]]},
 {id:'koch',n:'Kochzelt',t:'sg300',w:5.9,l:6,bo:false,I:[['regalt',-2.6,-1.12,270,{zw:'gew'}],['btisch',-2.6,1.12,270,{au:true}],...reihe('btisch',-.55,[-1.12,1.12],90,{zw:'brenn'}),...reihe('kocher',1.15,[-1.65,-.55,.55,1.65],0),...reihe('regalt',2.6,[-1.12,1.12],90,{zw:'gew'}),['feuer',1.4,2.7,0]]}];

/* Ältere Angaben nachziehen: umgebaute Objekte bekommen ihre neue feste Größe, die frühere Metallauflage als Zweck wird zum Häkchen */
const UMGEBAUT=new Set(['ausgabe','warm','hwb','gass1']),auffrischen=o=>{if(UMGEBAUT.has(o.t)){const{w,l,h,...q}=o;return q}if(o.zw!=='metall'&&o.zw!=='schnmet')return o;const{zw,...q}=o;return zw==='schnmet'?{...q,zw:'schneid',au:true}:{...q,au:true}};
/* Vorlage auf ein Zelt t übertragen: Wandabstände bleiben, was nicht passt oder sich überschneidet, entfällt */
const passe=(V,t,byT)=>{const da=[],weg=[];for(const[k,u0,v0,d,x]of V.I){const c=byT[k];if(!c)continue;const i={w:c.w,l:c.l,h:c.h,...auffrischen({t:k,...x})},[a,b]=halb(i,d),raus=Math.abs(u0)>V.w/2||Math.abs(v0)>V.l/2,an=(p,h,A,B,rand)=>Math.abs(p)+h>A/2-rand?Math.sign(p)*(B/2-(A/2-Math.abs(p))):B<A?p*B/A:p,u=an(u0,a,V.w,t.w,.6),v=an(v0,b,V.l,t.l,.35);
 [i.x,i.z]=absp(t,u,v);i.r=((t.r+d)%360+360)%360;if(!raus&&(Math.abs(u)+a>t.w/2+.02||Math.abs(v)+b>t.l/2+.02||da.some(q=>trifft(q,i,.04)))){weg.push(i);continue}if(raus)i.raus=true;da.push(i)}return{da,weg}};

/* Magnet: richtet i an Zelt oder Nachbar aus und setzt es bündig an Kanten, Wände und Fluchten.
   N = mögliche Nachbarn, zelt = Zelt unter dem Punkt, fang = Fangweite in m, raster = Schritt ohne Treffer, voll = immer gerade zum Zelt drehen */
const magnet=(i,x,z,N,{zelt,fang=.2,raster=.05,voll}={})=>{const nah=N.map(n=>[Math.hypot(n.x-x,n.z-z)-Math.max(n.w,n.l)/2-Math.max(i.w,i.l)/2,n]).filter(q=>q[0]<1).sort((a,b)=>a[0]-b[0]),F=zelt||nah[0]?.[1];if(!F)return null;
 let r=i.r;const s=schief(r-F.r);if(voll||Math.abs(s)<=12)r=((r-s)%360+360)%360;else return null;
 let[u,v]=rel(F,x,z);const[a,b]=halb(i,r-F.r),L=nah.map(q=>q[1]).filter(n=>Math.abs(schief(n.r-F.r))<=1.5).map(n=>[n,...rel(F,n.x,n.z),...halb(n,n.r-F.r)]),an=new Set();
 const fange=(p,h,q,g,k,m,wand)=>{let best=null;const C=(w,extra,n)=>{const e=Math.abs(w-p)+extra;if(Math.abs(w-p)<=fang&&(!best||e<best[0]))best=[e,w,n]};for(const e of L){const nk=e[k],nm=e[m],hk=e[k+2],hm=e[m+2],sp=Math.abs(q-nm)-g-hm;if(sp<.3){C(nk+hk+h,0,e[0]);C(nk-hk-h,0,e[0])}if(sp<1.2&&sp>-.05){C(nk+hk-h,.04,e[0]);C(nk-hk+h,.04,e[0]);C(nk,.05,e[0])}}
  if(wand&&Math.abs(p)<=wand/2)for(const s of[-1,1])C(s*(wand/2-h-.06),.01,null);if(!best)return raster?Math.round(p/raster)*raster:p;if(best[2])an.add(best[2]);return best[1]};
 u=fange(u,a,v,b,1,2,zelt?.w);v=fange(v,b,u,a,2,1,zelt?.l);
 for(let k=0;k<3;k++){const t=L.find(([,p,q,c,d])=>a+c-Math.abs(u-p)>.01&&b+d-Math.abs(v-q)>.01);if(!t)break;const[n,p,q,c,d]=t,ou=a+c-Math.abs(u-p),ov=b+d-Math.abs(v-q);if(Math.min(ou,ov)>.35)break;if(ou<=ov)u+=(u<p?-1:1)*ou;else v+=(v<q?-1:1)*ov;an.add(n)}
 const[X,Z]=absp(F,u,v);return{x:X,z:Z,r,an:[...an]}};
/* Andocken von Leitungen: Stelle am Rand eines Objekts als Anteil der halben Breite und Länge, damit sie beim Verschieben, Drehen und Ändern der Größe am Rand bleibt.
   rand = nächste Stelle zu (x, z), ecke < 1 hält Abstand zu den Ecken; randpunkt = Lage dieser Stelle im Plan */
const rand=(o,x,z,ecke=1)=>{const[u,v]=rel(o,x,z),a=o.w/2,b=o.l/2,k=q=>Math.round(Math.max(-ecke,Math.min(ecke,q))*1000)/1000;return Math.abs(u)-a>Math.abs(v)-b?[u<0?-1:1,k(v/b)]:[k(u/a),v<0?-1:1]},randpunkt=(o,a,b)=>absp(o,a*o.w/2,b*o.l/2);
/* Stelle auf einer Leitung p=[x,z,x,z,…]: Abschnitt k und Anteil f darin, gibt [x, z, Richtung]. Hält 15 cm Abstand zu den Enden der Leitung.
   naechste = Stelle, die (x, z) am nächsten liegt, mit Abstand d */
const aufLinie=(p,k,f)=>{const n=p.length/2-1;if(n<1)return null;if(k>=n){k=n-1;f=1}const a=p[k*2],b=p[k*2+1],u=p[k*2+2]-a,v=p[k*2+3]-b,q=Math.min(.5,.15/(Math.hypot(u,v)||1));if(k===0)f=Math.max(f,q);if(k===n-1)f=Math.min(f,1-q);return[n2(a+u*f),n2(b+v*f),Math.atan2(u,v)]};
const naechste=(p,x,z)=>{let b=null;for(let i=2;i<p.length;i+=2){const u=p[i]-p[i-2],v=p[i+1]-p[i-1],f=Math.max(0,Math.min(1,((x-p[i-2])*u+(z-p[i-1])*v)/(u*u+v*v||1))),d=Math.hypot(x-p[i-2]-f*u,z-p[i-1]-f*v);if(!b||d<b.d)b={k:i/2-1,f:Math.round(f*1000)/1000,d}}return b};
/* Partyzelt: Seitenwand je 2-m-Feld. wl/wr=false = ganze Seite weg, ws = einzelne fehlende Felder ('l0' … 'r4'), Feld 0 liegt an Tür 2 */
const felder=i=>Math.max(1,Math.round(i.l/2)),wandAus=(i,s,k)=>i['w'+s]===false||!!i.ws?.includes(s+k);
const wandSetzen=(i,s,k)=>{const n=felder(i),alle=[...Array(n).keys()],aus=new Set(alle.filter(q=>wandAus(i,s,q)));aus.has(k)?aus.delete(k):aus.add(k);const rest=(i.ws||[]).filter(q=>q[0]!==s);delete i['w'+s];if(aus.size===n)i['w'+s]=false;else rest.push(...[...aus].sort().map(q=>s+q));if(rest.length)i.ws=rest;else delete i.ws};
/* Hockerkocher: Typen (kW, Rahmenbreite b, Rahmenhöhe y, passende Töpfe in Litern) und Topfmaße (Durchmesser d, Höhe h) */
const KO={
 s3:{name:'Selbstbau-Brenner, 3 Köpfe',kw:32,b:.6,y:.4,pots:[200]},
 s1:{name:'Selbstbau-Brenner, 1 Kopf',kw:18,b:.5,y:.4,pots:[100]},
 silber:{name:'Hockerkocher silbern',kw:11,b:.46,y:.4,pots:[70,100]},
 ring:{name:'Ringbrenner einfach',kw:10,b:.4,y:.18,pots:[30,50]}};
const POT={30:{d:.35,h:.32},50:{d:.4,h:.4},70:{d:.45,h:.45},100:{d:.5,h:.5},200:{d:.63,h:.64}};
const koch=(v,pot=KO[v].pots.at(-1))=>{const k=KO[v],q=POT[pot],b=Math.max(k.b,q?q.d:0);return{v,pot:q?pot:0,w:b,l:b,h:Math.round((k.y+(q?q.h+.08:.03))*100)/100}};
/* Gespeicherte Angaben prüfen: unbekannter Typ = bisheriger Kocher ohne Typ, unpassender Topf = keiner */
const kochOk=(v,pot)=>typeof v==='string'&&Object.hasOwn(KO,v)?{v,pot:KO[v].pots.includes(pot)?pot:0}:{};
globalThis.HELF={aufLinie,naechste,rand,randpunkt,auffrischen,KO,POT,koch,kochOk,felder,wandAus,wandSetzen,rel,absp,trifft,passe,magnet,VORLAGEN,halb};
}
