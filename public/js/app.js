/* Bedienung: Plan, Platzieren, Leitungen, Umgebung, Speichern. Braucht scene.js (W3), osm.js (OSM), store.js (Store), koeln.js (KOELN). */
{
const $=i=>document.getElementById(i),W=window.W3,{T,cam,ctl,view,byT,LT}=W;
const nf=(v,d=1)=>v.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d}),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),clone=o=>JSON.parse(JSON.stringify(o)),n2=v=>Math.round(v*100)/100;
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return false}}};
const blank=()=>({id:null,name:'Neuer Plan',lat:50.9456183,lon:6.9330248,items:[],lines:[],date:'2026-06-21',hour:14,map:0});
const I=(t,x,z,r=140,o={})=>{const c=byT[t];return{id:uid(),t,x,z,r,w:c.w,l:c.l,h:c.h,...o}};
const demo=()=>({...blank(),name:'Beispielplan',items:[I('platte',0,0,115,{w:5,l:5}),I('sg300',0,0,115),I('tisch',-.9,-1.9,115),I('kocher',.6,-1.6,115),I('kocher',1.1,-.7,115),I('spuele',-1.9,.9,115),I('ibc',-5.2,2.6,115),I('ibcab',-6.4,-1.4,115),I('zapf',-2.2,6.2,160),I('mensch',5.2,3.4,150)],lines:[{id:uid(),t:'trink',p:[-5.2,3.3,-3.6,5.4,-2.2,6]},{id:uid(),t:'trink',p:[-4.7,2.2,-2.4,1.4]},{id:uid(),t:'abw',p:[-2.6,.6,-4.6,-.6,-5.8,-1.2]}]});
let P=demo(),map=null,sel=null,mode='3d',sheet=null,draw=null,hist=[],fut=[],saved=true,far=20;
const opt={skin:true,trees:true,labels:false,grid:false,snap:.25,mag:true},meshes=new Map(),lines=new Map();
const say=(t,ms=3600)=>{$('msg').textContent=t;$('msg').hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').hidden=true,ms)};

/* ---------- Darstellung ---------- */
const snap=v=>opt.snap?Math.round(v/opt.snap)*opt.snap:n2(v);
const drawItem=i=>{const o=meshes.get(i.id);if(o)W.kill(o);meshes.delete(i.id);const m=W.makeItem(i);if(m){meshes.set(i.id,m);m.traverse(c=>{if(c.name==='skin')c.visible=opt.skin&&!i.hs})}};
const drawLine=l=>{const o=lines.get(l.id);if(o)W.dispose(o);lines.set(l.id,W.makeLine(l,mode==='plan'))};
const light=()=>{const n=P.items.length||1,cx=P.items.reduce((s,i)=>s+i.x,0)/n,cz=P.items.reduce((s,i)=>s+i.z,0)/n;const[y,m,d]=P.date.split('-').map(Number),h=Math.floor(P.hour);W.setSun(new Date(y,m-1,d,h,Math.round((P.hour-h)*60)).getTime(),P.lat,P.lon,cx,cz);$('hv').textContent=h+':'+String(Math.round((P.hour-h)*60)).padStart(2,'0')+' Uhr'};
const redraw=()=>{for(const o of meshes.values())W.kill(o);for(const o of lines.values())W.dispose(o);meshes.clear();lines.clear();P.items.forEach(drawItem);P.lines.forEach(drawLine);settle()};
const settle=()=>{W.mow(P.items);light();mark();if(sheet==='mat')matList()};
const find=()=>sel&&(P.items.find(i=>i.id===sel)||P.lines.find(l=>l.id===sel)),isLine=o=>!!(o&&o.p);
/* ---------- Zelt mit Inhalt: Was mit seiner Mitte im Zelt steht oder ihm zugeordnet ist (zu), geht beim Verschieben und Drehen mit.
   Die Gruppe wird beim Auswählen festgehalten, damit ein Zelt unterwegs nichts Fremdes einsammelt; Lagen sind relativ zum Zelt gespeichert. ---------- */
const istZelt=i=>!!(byT[i.t]?.tent||byT[i.t]?.col),{rel,absp,trifft,passe,magnet,VORLAGEN,halb}=HELF;
const drinne=(t,x,z)=>{const[u,v]=rel(t,x,z);return Math.max(Math.abs(u)/(t.w/2),Math.abs(v)/(t.l/2))};
const autoZelt=i=>{let b=null,bd=1;for(const t of P.items)if(istZelt(t)&&i.w*i.l<=t.w*t.l*1.3){const d=drinne(t,i.x,i.z);if(d<=bd){bd=d;b=t}}return b};
const zeltVon=i=>istZelt(i)||i.zu==='-'?null:(i.zu&&P.items.find(t=>t.id===i.zu&&istZelt(t)))||autoZelt(i);
const inhalt=t=>P.items.filter(i=>i!==t&&zeltVon(i)===t);
let grp=null;const fasse=o=>{grp=null;if(!o||isLine(o)||!istZelt(o)||o.fest===false)return;const I=inhalt(o),L=[];
 for(const l of P.lines)if(l.t!=='weg'&&l.t!=='zaun')for(let k=0;k<l.p.length;k+=2){const x=l.p[k],z=l.p[k+1];if(drinne(o,x,z)<=1||I.some(i=>drinne({...i,w:i.w+.6,l:i.l+.6},x,z)<=1))L.push([l,k,...rel(o,x,z)])}
 grp={o,I:I.map(i=>[i,...rel(o,i.x,i.z),i.r-o.r]),L}};
const folge=o=>{if(!grp||grp.o!==o)return;for(const[i,u,v,d]of grp.I){[i.x,i.z]=absp(o,u,v);i.r=((o.r+d)%360+360)%360;const m=meshes.get(i.id);if(m)W.pose(m)}for(const[l,k,u,v]of grp.L)[l.p[k],l.p[k+1]]=absp(o,u,v);for(const l of new Set(grp.L.map(q=>q[0])))drawLine(l)};
const mark=()=>{far=cam.position.distanceTo(ctl.target);const o=draw||find();W.outline(o&&!isLine(o)?o:null,far,grp&&grp.o===o?grp.I.map(q=>q[0]):drag?.an||[]);W.handles(isLine(o)?o.p:null,far)};
const kOff=()=>[(KOELN.lon-P.lon)*111320*Math.cos(P.lat*Math.PI/180),(P.lat-KOELN.lat)*111195],builtin=()=>Math.hypot(...kOff())<250;
const env=()=>{const K=window.KOELN,[dx,dz]=kOff(),near=builtin();
 if(map)W.buildEnv(map);else if(near)W.buildEnv(K,[dx,dz]);else W.buildEnv(null);if(!opt.trees)W.showTrees(false);
 $('mapstat').textContent=map?'Umgebung: aus OpenStreetMap geladen, auch offline verfügbar.':near?'Umgebung: Innerer Grüngürtel in Köln, eingebaut.':'Umgebung: noch leer, du siehst eine freie Wiese.';
 $('osm').href=OSM.fileUrl(P.lat,P.lon);$('coord').value=P.lat.toFixed(6).replace('.',',')+', '+P.lon.toFixed(6).replace('.',',')};
const head=()=>{$('pname').textContent=P.name;$('pstat').textContent=saved&&P.id?'gespeichert':P.id?'ungespeicherte Änderungen':'noch nicht gespeichert';if(document.activeElement!==$('nm'))$('nm').value=P.name;$('undo').disabled=!hist.length;$('redo').disabled=!fut.length};

/* ---------- Änderungen, Rückgängig ---------- */
const state=()=>JSON.stringify({items:P.items,lines:P.lines});let last=state();
const keep=()=>{ls.set('lager.draft',JSON.stringify(P));ls.set('lager.saved',saved?'1':null);head()};
const done=()=>{const s=state();if(s!==last){hist.push(last);if(hist.length>60)hist.shift();fut=[];last=s;saved=false}keep()};
const jump=(a,b)=>{if(!a.length)return;b.push(last);last=a.pop();Object.assign(P,JSON.parse(last));saved=false;draw=null;pick(null);redraw();keep()};
$('undo').onclick=()=>jump(hist,fut);$('redo').onclick=()=>jump(fut,hist);

/* ---------- Tafeln ---------- */
const open=s=>{sheet=s;for(const q of['obj','lin','draw','mat','more','selp'])$(q).hidden=q!==s;document.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));if(s==='mat')matList();if(s==='more')listPlans();size()};
document.querySelector('nav').onclick=e=>{const s=e.target.dataset.s;if(!s)return;finish();if(sel)pick(null,true);open(sheet===s?null:s)};
let cat='Zelte';const ROLLEN='Zeltrollen',cats=[ROLLEN,...new Set(W.C.map(c=>c.cat))];
const showCat=()=>{$('cats').replaceChildren(...cats.map(c=>{const b=el('button','',c);b.setAttribute('aria-pressed',c===cat);b.onclick=()=>{cat=c;showCat()};return b}));$('tip').textContent=cat===ROLLEN?'Rolle auf ein Zelt ziehen, um es einzurichten. Antippen stellt ein neues, fertig eingerichtetes Zelt auf.':'Antippen oder gedrückt halten und in den Plan ziehen.';if(cat===ROLLEN)return rollen();$('cat').replaceChildren(...[...W.C,...W.SCHNELL.map(q=>({...byT[q.t],...q}))].filter(c=>c.cat===cat).map(c=>{const b=el('button');b.append(el('span','',c.name),el('small','',nf(c.w)+' × '+nf(c.l)));zieh(b,c.name,()=>add(c.t,c.def),(p,t)=>add(c.t,c.def,p,t),false);return b}))};
/* ---------- Ziehen aus der Liste: Rollen sofort, Objekte nach kurzem Halten, damit die Liste rollbar bleibt ---------- */
const zeltBei=(x,y)=>{aim(x,y);const f=ray.intersectObjects(P.items.filter(istZelt).map(i=>meshes.get(i.id)?.userData.hit).filter(Boolean),false)[0];return f?f.object.parent.userData.it:null};
const zieh=(b,name,tipp,ab,sofort)=>{let q=null,zuletzt=0;b.style.touchAction=sofort?'none':'pan-y';b.classList.add('zb');const geist=$('geist');
 const los=()=>{q.on=true;clearTimeout(q.t);geist.textContent=name;geist.hidden=false;navigator.vibrate?.(12);try{b.setPointerCapture(q.id)}catch(_){}zeig()},zeig=()=>{geist.style.transform=`translate(${q.x}px,${q.y}px) translate(-50%,-160%)`;const t=ueber()?null:zeltBei(q.x,q.y);W.outline(t,far)},ueber=()=>{const e=$('dock').getBoundingClientRect();return q.y>e.top&&q.x>e.left&&q.x<e.right};
 const ende=e=>{if(!q||e.pointerId!==q.id)return;clearTimeout(q.t);if(q.on){geist.hidden=true;zuletzt=performance.now();q.x=e.clientX||q.x;q.y=e.clientY||q.y;mark();if(e.type==='pointerup'&&!ueber()){const t=zeltBei(q.x,q.y),p=floor(q.x,q.y);if(t||p)ab(p,t)}}q=null};
 b.onpointerdown=e=>{if(e.button||q)return;q={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,art:e.pointerType};if(!sofort&&e.pointerType!=='mouse')q.t=setTimeout(()=>q&&!q.on&&los(),260)};
 b.onpointermove=e=>{if(!q||e.pointerId!==q.id)return;q.x=e.clientX;q.y=e.clientY;if(q.on)return zeig();if(Math.hypot(q.x-q.x0,q.y-q.y0)<9)return;if(sofort||q.art==='mouse')los();else clearTimeout(q.t)};
 b.onpointerup=b.onpointercancel=ende;b.addEventListener('touchmove',e=>{if(q?.on)e.preventDefault()},{passive:false});b.oncontextmenu=e=>e.preventDefault();b.onclick=()=>{if(performance.now()-zuletzt>400)tipp()}};
/* ---------- Zeltrollen und eigene Vorlagen ---------- */
const eigene=()=>{try{const L=JSON.parse(ls.get('lager.vorlagen'));return Array.isArray(L)?L.filter(v=>v&&typeof v.n==='string'&&byT[v.t]&&v.w>0&&v.l>0&&Array.isArray(v.I)):[]}catch(e){return[]}},alleV=()=>[...VORLAGEN,...eigene()];
const rollen=()=>{const E=new Set(eigene().map(v=>v.id));$('cat').replaceChildren(...alleV().map(v=>{const r=el('div','rolle'),b=el('button');b.append(el('span','',v.n),el('small','',v.I.length+' Teile'));zieh(b,v.n,()=>neuesZelt(v),(p,t)=>t?ruesten(t,v):neuesZelt(v,p),true);r.append(b);if(E.has(v.id)){const d=el('button','del','✕');d.setAttribute('aria-label',v.n+' löschen');d.onclick=()=>{ls.set('lager.vorlagen',JSON.stringify(eigene().filter(q=>q.id!==v.id)));rollen();say(`Vorlage „${v.n}“ gelöscht`)};r.append(d)}return r}))};
const ruesten=(t,v)=>{const alt=P.items.filter(i=>i.t!=='mensch'&&byT[i.t].cat!=='Boden'&&zeltVon(i)===t&&drinne(t,i.x,i.z)<=1);P.items=P.items.filter(i=>!alt.includes(i));for(const i of alt){W.kill(meshes.get(i.id));meshes.delete(i.id)}
 const{da,weg}=passe(v,t,byT);for(const{raus,...i}of da){const o={id:uid(),...i,...(raus?{zu:t.id}:{})};if(byT[o.t].pal)o.h=n2(W.palH(o));P.items.push(o);drawItem(o)}if(!t.n||alleV().some(q=>q.n===t.n))t.n=v.n;settle();done();pick(t.id);
 say(`Eingerichtet als ${v.n}.`+(alt.length?' Die alte Einrichtung ist ersetzt, „Rückgängig“ holt sie zurück.':'')+(weg.length?` ${weg.length} Teile passen in dieses Zelt nicht hinein.`:''),6000)};
const neuesZelt=(v,p)=>{const c=byT[v.t],b=innerWidth>=900?0:$('dock').offsetHeight,frei=!p;p=p||floor(innerWidth/2,(innerHeight-b)*.5)||ctl.target;const t=I(v.t,snap(p.x),snap(p.z),[...P.items].reverse().find(q=>byT[q.t]?.tent)?.r??180,{w:v.w,l:v.l,...(byT[v.t].tent&&!c.kind?{d2:'auf'}:{}),...(typeof v.bo==='boolean'?{bo:v.bo}:{})});
 if(frei)for(let k=0;k<80&&P.items.some(q=>istZelt(q)&&trifft({...q,w:q.w+2,l:q.l+2},t));k++)t.x=n2(t.x+1);P.items.push(t);drawItem(t);ruesten(t,v)};
const vorlageAus=t=>{const I=inhalt(t).filter(i=>i.t!=='mensch').map(i=>{const{id,x,z,r,t:k,n,zu,...q}=i;return[k,...rel(t,x,z).map(n2),((r-t.r)%360+360)%360,q]});if(!I.length)return say('In diesem Zelt steht noch nichts.');const E=eigene();let n=t.n||'Vorlage',k=2;while(alleV().some(v=>v.n===n))n=(t.n||'Vorlage')+' '+k++;E.push({id:uid(),n,t:t.t,w:t.w,l:t.l,bo:W.planeAn(t),I});ls.set('lager.vorlagen',JSON.stringify(E.slice(-40)));if(cat===ROLLEN)showCat();rolSel(t);say(`Als Vorlage „${n}“ gespeichert, zu finden unter Objekte, Zeltrollen.`,5000)};
const rolSel=()=>{$('srol').replaceChildren(...[['','Rolle wählen …'],...alleV().map(v=>[v.id,v.n])].map(([k,n])=>{const e=el('option','',n);e.value=k;return e}))};
$('srol').onchange=e=>{const v=alleV().find(q=>q.id===e.target.value),t=find();if(v&&t)ruesten(t,v)};$('svor').onclick=()=>vorlageAus(find());showCat();
$('ltypes').replaceChildren(...Object.entries(LT).map(([t,q])=>{const b=el('button'),d=el('span','dot');d.style.background='#'+q.c.toString(16).padStart(6,'0');b.append(el('span','',q.name),d);b.onclick=()=>begin(t);return b}));
const matRows=()=>{const m=new Map(),out=[];for(const i of P.items){if(i.t==='mensch')continue;const c=byT[i.t];if(!c)continue;const own=c.size&&i.t!=='platte'&&c.cat!=='Fahrzeuge',k=i.t+(i.f||'')+(i.zw||'')+(i.la?i.la+i.lg:'')+(own?[i.w,i.l]:'')+(i.t==='box'||i.t==='flaeche'?i.n||'':'');const q=m.get(k)||{n:0,a:0,name:(i.t==='box'||i.t==='flaeche')&&i.n?i.n:c.name,c,i,own};q.n++;q.a+=Math.round(i.w)*Math.round(i.l);m.set(k,q)}
 for(const q of m.values())out.push([q.name+zusatz(q.i)+(q.i.f?`, ${q.i.f==='oliv'?'oliv':'weiß'}`:'')+(q.own?` (${nf(q.i.w)} × ${nf(q.i.l)} m)`:''),(q.i.t==='platte'?q.a:q.n)+' Stück']);
 const bt=P.items.reduce((s,i)=>s+(byT[i.t]?.bt||0),0),bb=P.items.reduce((s,i)=>s+(byT[i.t]?.bb||0),0);if(P.items.some(i=>(byT[i.t]?.bt||0)+(byT[i.t]?.bb||0)>1)){if(bt)out.push(['Biertische insgesamt, mit Garnituren und Regalen',bt+' Stück']);if(bb)out.push(['Bierbänke insgesamt, mit Garnituren und Regalen',bb+' Stück'])}
 const ki={mat:0,gem:0};for(const i of P.items)if(i.la)for(const k of W.lagen(i))ki[k]+=4;if(ki.mat)out.push(['Materialboxen 60 × 40 × 32 cm, auf Paletten',ki.mat+' Stück']);if(ki.gem)out.push(['Gemüsekisten 60 × 40 × 24 cm, auf Paletten',ki.gem+' Stück']);
 const bp=new Map();for(const i of P.items)if(W.planeAn(i)&&byT[i.t].kind!=='haus'){const k=`Bodenplane ${nf(i.w)} × ${nf(i.l)} m`;bp.set(k,(bp.get(k)||0)+1)}for(const[k,n]of bp)out.push([k,n+' Stück']);
 for(const[t,q]of Object.entries(LT)){const L=P.lines.filter(l=>l.t===t);if(!L.length||t==='mass')continue;const s=L.reduce((a,l)=>a+W.len(l.p),0);out.push([q.name,nf(s)+' m']);if(t==='zaun'){let n=0;for(const l of L)for(let i=2;i<l.p.length;i+=2)n+=Math.ceil(Math.hypot(l.p[i]-l.p[i-2],l.p[i+1]-l.p[i-1])/3.5-.02);out.push(['Bauzaunfelder à 3,5 m',n+' Stück'])}}return out};
const matList=()=>{const r=matRows();$('mrows').replaceChildren(...r.map(([a,b])=>{const t=el('tr');t.append(el('td','',a),el('td','',b));return t}));const T0=P.items.filter(i=>byT[i.t]?.tent),kg=T0.reduce((s,i)=>s+(byT[i.t].kg||0),0),no=T0.filter(i=>!byT[i.t].kg).length;$('mnote').textContent=r.length?(T0.length?`Zeltfläche ${nf(T0.reduce((s,i)=>s+i.w*i.l,0))} m²`+(kg?`, Zeltgewicht laut Hersteller ${kg} kg`+(no?` (${no} ohne Gewichtsangabe nicht mitgezählt)`:''):'')+'. ':'')+'Leitungen sind ohne Reserve gerechnet.':'Noch nichts platziert.';$('mcopy').hidden=!r.length};
/* ---------- Aufbauplan als PDF ---------- */
const zusatz=i=>i.zw?', '+W.ZWECK[i.zw][0]:i.la?`, ${W.LADUNG[i.la][0]}, ${W.lagen(i).length} ${W.lagen(i).length===1?'Lage':'Lagen'}`:'';
const nameOf=i=>{const c=byT[i.t],z=zusatz(i);return i.n?`${i.n} (${c.name}${z})`:c.name+z};
const envData=()=>{const K=window.KOELN,o=map?[0,0]:builtin()?kOff():null,m=map||(o&&K);if(!m)return null;const v=p=>p.map((q,i)=>q+o[i%2]);return{a:(m.a||[]).map(([t,p])=>[t,v(p)]),r:(m.r||[]).map(([w,t,p])=>[w,t,v(p)]),b:(m.b||[]).map(([h,p])=>[h,v(p)]),t:(m.t||[]).map(t=>[t[0]+o[0],t[1]+o[1]])}};
const planPdf=()=>{finish();const d=new Date(),heute=d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}),u=PLAN.build({plan:P,byT,LT,name:nameOf,liste:matRows(),umgebung:$('pmap').checked?envData():null,planeAn:W.planeAn,papier:$('ppap').value,heute});return new File([u],'Aufbauplan '+(P.name.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Plan')+'.pdf',{type:'application/pdf'})};
const mitPdf=f=>{if(!P.items.length&&!P.lines.length)return say('Der Plan ist noch leer.');try{f(planPdf())}catch(e){console.error(e);say('Das PDF ließ sich nicht erstellen.',5000)}};
$('ppdf').onclick=()=>mitPdf(f=>{const a=el('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);say('Aufbauplan erstellt, er liegt bei deinen Downloads.',5000)});
try{$('pteil').hidden=!navigator.canShare?.({files:[new File(['x'],'x.pdf',{type:'application/pdf'})]})}catch(e){}
$('pteil').onclick=()=>mitPdf(f=>navigator.share({files:[f],title:f.name}).catch(e=>{if(e.name!=='AbortError')say('Teilen hat nicht geklappt. Lade das PDF stattdessen herunter.',5000)}));
$('mcopy').onclick=async()=>{try{await navigator.clipboard.writeText(P.name+'\n'+matRows().map(r=>r[1]+'\t'+r[0]).join('\n'));say('Liste kopiert')}catch(e){say('Kopieren wurde nicht erlaubt')}};

/* ---------- Kamera ---------- */
let fly=null;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const go=(a,b,f,now)=>{if(now||calm){cam.position.copy(a);ctl.target.copy(b);cam.fov=f;cam.updateProjectionMatrix();fly=null;ctl.update();mark()}else fly={t:0,a:cam.position.clone(),b:ctl.target.clone(),f:cam.fov,A:a,B:b,F:f};W.touch()};
const extent=()=>{const xs=[],zs=[];P.items.forEach(i=>{const r=Math.max(i.w,i.l)/2+1;xs.push(i.x-r,i.x+r);zs.push(i.z-r,i.z+r)});P.lines.forEach(l=>l.p.forEach((v,i)=>(i%2?zs:xs).push(v)));if(!xs.length)return[0,0,14];const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);return[(a+b)/2,(c+d)/2,Math.max(10,b-a,d-c)]};
const setMode=(m,now)=>{mode=m;const p=m==='plan',[x,z,s]=extent(),asp=innerWidth/innerHeight;ctl.enableRotate=!p;ctl.mouseButtons.LEFT=p?T.MOUSE.PAN:T.MOUSE.ROTATE;ctl.touches.ONE=p?T.TOUCH.PAN:T.TOUCH.ROTATE;$('mode').textContent=p?'In 3D':'Von oben';W.grid.visible=p||opt.grid;P.lines.forEach(drawLine);
 if(p)go(new T.Vector3(x,s*1.35/Math.min(1,asp*1.25),z+.02),new T.Vector3(x,0,z),48,now);else{const d=s*(asp<.85?1.5:.95)+2;go(new T.Vector3(x+d*.42,d*.24+1.2,z+d*.9),new T.Vector3(x,1.2,z),asp<.85?58:50,now)}W.shadow()};
$('mode').onclick=()=>setMode(mode==='plan'?'3d':'plan');
const size=()=>{const w=innerWidth,h=innerHeight,b=w>=900?0:$('dock').offsetHeight;cam.aspect=w/h;W.ren.setSize(w,h);cam.setViewOffset(w,h,0,b*.45,w,h);cam.updateProjectionMatrix();W.touch()};addEventListener('resize',size);
const ray=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),nd=new T.Vector2(),V=new T.Vector3();
const aim=(x,y)=>{nd.set(x/innerWidth*2-1,1-y/innerHeight*2);cam.updateMatrixWorld();ray.setFromCamera(nd,cam)},floor=(x,y)=>{aim(x,y);const p=ray.ray.intersectPlane(pl,new T.Vector3());return p&&p.distanceTo(cam.position)<400?p:null};
const pxm=p=>{const d=p.distanceTo(cam.position);return 2*d*Math.tan(cam.fov*Math.PI/360)/innerHeight};

/* ---------- Auswählen und Platzieren ---------- */
const pick=(id,quiet)=>{sel=id;const o=find();fasse(o);mark();if(!o){sel=null;if(sheet==='selp'&&!quiet)open(null);return}
 const L=isLine(o),c=L?LT[o.t]:byT[o.t];$('stype').textContent=c.name+(L?', '+nf(W.len(o.p),2)+' m':'');$('sname').value=o.n||'';$('srot').hidden=L;$('ssize').hidden=L||!c.size;$('shl').hidden=!c.high;const kd=L?'':c.kind||(c.tent?'lanco':'');$('sdoor').hidden=!kd;$('sd2').hidden=$('sin').hidden=!c.tent||L;$('swin').hidden=kd!=='lanco'&&kd!=='party';$('sguy').hidden=kd!=='lanco';$('swl').hidden=$('swr').hidden=kd!=='party';$('shs').hidden=L||!(c.tent||c.col);if(!L)$('shs').textContent=o.hs?'Zeltplane zeigen':'Zeltplane ausblenden';$('spal').hidden=L||!c.pal;if(!L&&c.pal){$('sla').value=o.la||'';$('slg').value=String(o.lg||3);$('slgl').hidden=!o.la}$('szwr').hidden=L||!c.zw;if(!L&&c.zw){const E=[['','leer'],...Object.entries(W.ZWECK).filter(([k])=>W.zweckOk(c,k)).map(([k,v])=>[k,c.zw>1&&k==='gew'?'Gewürze':v[0]])];$('szw').replaceChildren(...E.map(([k,n])=>{const e=el('option','',n);e.value=k;return e}));$('szw').value=o.zw||''}$('sbo').hidden=L||!(c.tent||c.col);if(!L)$('sbo').textContent='Bodenplane: '+(W.planeAn(o)?'ja':'nein');$('scol').hidden=L||!(c.tent||c.col);if(!$('scol').hidden){const cur=o.f||(kd==='lanco'?'beige':'weiss');document.querySelectorAll('[data-f]').forEach(b=>{b.hidden=b.dataset.f==='beige'&&kd!=='lanco';b.setAttribute('aria-pressed',b.dataset.f===cur)})}$('srolr').hidden=L||!istZelt(o);if(!$('srolr').hidden)rolSel();$('snud').hidden=L;$('scont').hidden=!L;$('sdup').hidden=L;$('sfix').hidden=L||!istZelt(o);if(!$('sfix').hidden)$('sfix').textContent=o.fest===false?'Inhalt: bleibt stehen':`Inhalt: geht mit (${grp.I.length})`;
 const Z=L||istZelt(o)?[]:P.items.filter(istZelt).map(t=>[Math.hypot(...[0,1].map(k=>{const q=rel(t,o.x,o.z);return Math.max(0,Math.abs(q[k])-(k?t.l:t.w)/2)})),t]).sort((a,b)=>a[0]-b[0]);$('szur').hidden=!Z.length;if(Z.length){const nz=t=>t.n||byT[t.t].name,a=autoZelt(o);$('szu').replaceChildren(...[['','Automatisch: '+(a?nz(a):'kein Zelt')],['-','Keinem Zelt'],...Z.map(([d,t])=>[t.id,nz(t)+(d?`, ${nf(d)} m entfernt`:', steht darin')])].map(([k,n])=>{const e=el('option','',n);e.value=k;return e}));$('szu').value=o.zu==='-'||Z.some(q=>q[1].id===o.zu)?o.zu:''}if(!L){$('rot').value=o.r;rotTxt(o);$('sw').value=o.w;$('sl').value=o.l;$('sh').value=o.h;$('sdoor').textContent=kd==='schrank'?'Tür: '+(o.open?'offen':'zu'):'Tür 1: '+(o.g1===false?'ohne Wand':o.open===false?'zu':'offen');$('sd2').textContent='Tür 2: '+({auf:'offen',zu:'zu',weg:'ohne Wand'}[o.d2]||(kd==='lanco'?'keine':'zu'));$('swl').textContent='Wand links '+(o.wl===false?'dazu':'weg');$('swr').textContent='Wand rechts '+(o.wr===false?'dazu':'weg');$('swin').textContent=o.win===false?'Seitenfenster an':'Seitenfenster aus';$('sguy').textContent=o.guy?'Sturmseile weg':'Sturmseile dazu'}open('selp')};
const rotTxt=o=>$('rv').textContent=['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'][Math.round(o.r/45)%8]+' '+o.r+'°';
/* Setzt o möglichst bündig an (x, z); ohne Nachbarn und Zelt gilt das Raster */
const setze=(o,x,z,m0)=>{const N=P.items.filter(i=>i!==o&&!istZelt(i)&&byT[i.t].cat!=='Boden'),p=new T.Vector3(x,0,z),frei=byT[o.t].cat==='Boden'||istZelt(o),zelt=frei?null:autoZelt({...o,x,z}),q=opt.mag&&!frei?magnet({...o,r:m0?.r??o.r},x,z,N,{zelt,fang:Math.min(.35,Math.max(.1,14*pxm(p))),raster:opt.snap?Math.min(opt.snap,.05):0,voll:!!zelt&&zelt!==(m0?m0.zelt:undefined)}):null;
 if(q){o.x=q.x;o.z=q.z;o.r=q.r;return q.an}o.x=n2(snap(x));o.z=n2(snap(z));if(m0)o.r=m0.r;return[]};
const add=(t,def,ziel,zelt)=>{if(ziel){const i=I(t,n2(ziel.x),n2(ziel.z),zelt?.r??[...P.items].reverse().find(q=>byT[q.t]?.tent)?.r??180);if(def)Object.assign(i,def);if(byT[t].pal)i.h=W.palH(i);setze(i,ziel.x,ziel.z);P.items.push(i);drawItem(i);settle();done();pick(i.id);return}
 const b=innerWidth>=900?0:$('dock').offsetHeight;let p=floor(innerWidth/2,(innerHeight-b)*.55);if(!p||Math.hypot(p.x-ctl.target.x,p.z-ctl.target.z)>60)p=ctl.target;const i=I(t,snap(p.x),snap(p.z),[...P.items].reverse().find(q=>byT[q.t]?.tent)?.r??180);
 for(let k=0;k<30&&P.items.some(q=>q.t===t&&Math.hypot(q.x-i.x,q.z-i.z)<.3);k++)i.x=n2(i.x+i.w+.2);if(def)Object.assign(i,def);if(byT[t].pal)i.h=W.palH(i);P.items.push(i);drawItem(i);settle();done();pick(i.id);say('Zum Verschieben am Objekt ziehen')};
const turn=(o,r)=>{o.r=((r%360)+360)%360;W.pose(meshes.get(o.id));folge(o);$('rot').value=o.r;rotTxt(o);mark();W.shadow()};
$('rot').oninput=e=>turn(find(),+e.target.value);$('rot').onchange=()=>{settle();done()};$('rl').onclick=()=>{turn(find(),find().r-15);settle();done()};$('rr').onclick=()=>{turn(find(),find().r+15);settle();done()};
for(const[id,k]of[['sw','w'],['sl','l'],['sh','h']])$(id).onchange=e=>{const o=find(),v=parseFloat(String(e.target.value).replace(',','.'));if(!o||!(v>=.1&&v<=100)){e.target.value=o?.[k]??'';return}o[k]=n2(v);drawItem(o);settle();done()};
$('sname').oninput=e=>{const o=find();if(o){o.n=e.target.value;W.touch()}};$('sname').onchange=done;
$('sla').replaceChildren(...[['','leer'],...Object.entries(W.LADUNG).map(([k,v])=>[k,v[0]])].map(([k,n])=>{const e=el('option','',n);e.value=k;return e}));
const laden=()=>{const o=find();if($('sla').value){o.la=$('sla').value;o.lg=+$('slg').value||3}else{delete o.la;delete o.lg}o.h=n2(W.palH(o));drawItem(o);settle();done();pick(o.id)};$('sla').onchange=laden;$('slg').onchange=laden;
$('szw').onchange=e=>{const o=find();if(e.target.value)o.zw=e.target.value;else delete o.zw;drawItem(o);settle();done();pick(o.id)};
/* Planenfarbe: gespeichert wird nur, was von der üblichen Farbe des Zelts abweicht */
const lanco=o=>byT[o.t].tent&&!byT[o.t].kind,setCol=(o,f)=>{if(!(byT[o.t].tent||byT[o.t].col))return;if(f==='beige'&&!lanco(o))f='weiss';if(f===(lanco(o)?'beige':'weiss'))delete o.f;else o.f=f;drawItem(o)},colOf=o=>o.f||(lanco(o)?'beige':'weiss');
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const o=find();setCol(o,b.dataset.f);settle();done();pick(o.id)});
$('sall').onclick=()=>{const o=find(),f=colOf(o),n=P.items.filter(i=>byT[i.t].tent||byT[i.t].col);n.forEach(i=>setCol(i,f));settle();done();pick(o.id);say(n.length===1?'Es steht nur ein Zelt im Plan':`Farbe für ${n.length} Zelte übernommen`)};
$('sdoor').onclick=()=>{const o=find();const k=byT[o.t].kind;if(k==='party'){if(o.g1===false){delete o.g1;o.open=true}else if(o.open===false)o.g1=false;else o.open=false}else o.open=k==='schrank'?!o.open:o.open===false;drawItem(o);settle();done();pick(o.id)};
for(const[b,f]of[['shs',o=>{if(o.hs)delete o.hs;else o.hs=true}],['sbo',o=>o.bo=!W.planeAn(o)],['swl',o=>o.wl=o.wl===false],['swr',o=>o.wr=o.wr===false],['sd2',o=>{if(byT[o.t].kind){const w=byT[o.t].kind==='party'?{auf:'weg'}:{};if(!o.d2)o.d2='auf';else if(w[o.d2])o.d2=w[o.d2];else delete o.d2;return}o.d2={auf:'zu',zu:undefined}[o.d2]??(o.d2?undefined:'auf');if(!o.d2)delete o.d2}],['swin',o=>o.win=o.win===false],['sguy',o=>o.guy=!o.guy]])$(b).onclick=()=>{const o=find();f(o);drawItem(o);settle();done();pick(o.id)};
$('sfix').onclick=()=>{const o=find();if(o.fest===false)delete o.fest;else o.fest=false;done();pick(o.id)};
$('szu').onchange=e=>{const o=find(),v=e.target.value;if(v)o.zu=v;else delete o.zu;done();pick(o.id);const t=zeltVon(o);say(t?`Geht jetzt mit „${t.n||byT[t.t].name}“ mit`:'Bleibt stehen, wenn ein Zelt verschoben wird')};
$('sin').onclick=()=>{const o=find(),v=(z,y)=>new T.Vector3(0,y,z).applyAxisAngle(new T.Vector3(0,1,0),(180-o.r)*Math.PI/180).add(new T.Vector3(o.x,0,o.z));if(mode==='plan')setMode('3d',true);pick(null);go(v(-o.l/2+.6,1.62),v(-o.l/2+.8,1.6),72)};
const remove=()=>{const o=find();if(!o)return;if(isLine(o)){P.lines=P.lines.filter(l=>l!==o);W.dispose(lines.get(o.id));lines.delete(o.id)}else{P.items=P.items.filter(i=>i!==o);W.kill(meshes.get(o.id));meshes.delete(o.id)}pick(null);open(null);settle();done()};
/* Feinschritte: Pfeile folgen der Blickrichtung, laufen aber entlang der Zelt- oder Objektachsen */
const stups=(sx,sy)=>{const o=find();if(!o||isLine(o))return;const f=istZelt(o)?o:autoZelt(o)||o,s=istZelt(o)?.25:.05;cam.updateMatrixWorld();const e=cam.matrixWorld.elements,R=new T.Vector3(e[0],0,e[2]).normalize(),U=new T.Vector3(R.z,0,-R.x),w=R.multiplyScalar(sx).addScaledVector(U,sy);let b=null;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const[x,z]=absp({x:0,z:0,r:f.r},u*100,v*100),d=(x*w.x+z*w.z)/100;if(!b||d>b[0])b=[d,x/100,z/100]}
 o.x=n2(o.x+b[1]*s);o.z=n2(o.z+b[2]*s);W.pose(meshes.get(o.id));folge(o);mark();W.shadow()};
document.querySelectorAll('[data-n]').forEach(b=>{const[x,y]=b.dataset.n.split(',').map(Number);let t;const aus=()=>{if(!t)return;clearInterval(t);clearTimeout(t);t=0;settle();done()};b.onpointerdown=e=>{if(e.button)return;stups(x,y);t=setTimeout(()=>{t=setInterval(()=>stups(x,y),90)},380)};b.onpointerup=b.onpointercancel=b.onpointerleave=aus;b.onclick=e=>{if(!e.detail){stups(x,y);settle();done()}};b.oncontextmenu=e=>e.preventDefault()});
$('sdel').onclick=remove;$('sok').onclick=()=>{pick(null);open(null)};
/* Kopie bündig daneben: rechts, links, vorn, hinten – die erste freie Seite, bevorzugt im selben Zelt */
$('sdup').onclick=()=>{const o=find(),c={...clone(o),id:uid()},zt=istZelt(o),g=zt?1:0,t=zt?null:autoZelt(o),N=P.items.filter(i=>zt?istZelt(i):!istZelt(i)&&byT[i.t].cat!=='Boden'),passt=([u,v])=>{[c.x,c.z]=absp(o,u,v);if(N.some(n=>trifft(n,c)))return 0;if(!t)return 2;const[p,q]=rel(t,c.x,c.z),[a,b]=halb(c,c.r-t.r);return Math.abs(p)+a<=t.w/2+.02&&Math.abs(q)+b<=t.l/2+.02?2:1},S=[[o.w+g,0],[-o.w-g,0],[0,o.l+g],[0,-o.l-g]],B=S.map(s=>[passt(s),s]);const s=(B.find(b=>b[0]===2)||B.find(b=>b[0]===1)||B[0])[1];[c.x,c.z]=absp(o,...s);P.items.push(c);drawItem(c);settle();done();pick(c.id)};

/* ---------- Linien zeichnen ---------- */
const begin=(t,ln)=>{sel=null;draw=ln||{id:uid(),t,p:[]};$('dname').textContent=LT[draw.t].name;dl();mark();open('draw')};
const dl=()=>{$('dlen').textContent=draw.p.length>2?nf(W.len(draw.p),2)+' m':'';$('dback').disabled=!draw.p.length};
const point=p=>{draw.p.push(n2(snap(p.x)),n2(snap(p.z)));drawLine(draw);dl();mark();W.shadow()};
const finish=()=>{if(!draw)return;const d=draw;draw=null;P.lines=P.lines.filter(l=>l.id!==d.id);if(d.p.length>=4)P.lines.push(d);else{const o=lines.get(d.id);if(o)W.dispose(o);lines.delete(d.id)}mark();settle();done()};
$('dback').onclick=()=>{draw.p.splice(-2);drawLine(draw);dl();mark()};$('dend').onclick=()=>{finish();open(null)};$('scont').onclick=()=>begin(null,find());

/* ---------- Finger und Maus ---------- */
const hit=(x,y)=>{aim(x,y);const f=ray.intersectObjects([...meshes.values()].map(m=>m.userData.hit),false).map(h=>h.object.parent.userData.it);const g=floor(x,y);if(g){const m=pxm(g);let b=null,bd=14*m;for(const l of P.lines)for(let i=2;i<l.p.length;i+=2){const u=l.p[i]-l.p[i-2],v=l.p[i+1]-l.p[i-1],t=Math.max(0,Math.min(1,((g.x-l.p[i-2])*u+(g.z-l.p[i-1])*v)/(u*u+v*v||1))),d=Math.hypot(g.x-l.p[i-2]-t*u,g.z-l.p[i-1]-t*v)-(l.t==='weg'?1.75:0);if(d<bd){bd=d;b=l}}if(b&&!f.some(i=>i.w*i.l<2)&&!(b.t==='weg'&&f.length))return b}return f.sort((a,b)=>a.w*a.l-b.w*b.l)[0]||null};
let dn=null,drag=null,np=0;
view.addEventListener('pointerdown',e=>{np=e.isPrimary?1:np+1;if(np>1){dn=null;if(drag)return;return}dn={x:e.clientX,y:e.clientY,t:performance.now()};fly=null;const o=draw||find();if(!o||e.button)return;
 const g=floor(e.clientX,e.clientY);if(isLine(o)){if(!g)return;const m=pxm(g);let b=-1,bd=24*m;for(let i=0;i<o.p.length;i+=2){const d=Math.hypot(g.x-o.p[i],g.z-o.p[i+1]);if(d<bd){bd=d;b=i}}if(b>=0)drag={o,i:b}}
 else{aim(e.clientX,e.clientY);const s=o.w*o.l<1&&g&&Math.hypot(g.x-o.x,g.z-o.z)<26*pxm(g);if(g&&(s||ray.intersectObject(meshes.get(o.id).userData.hit,false).length))drag={o,dx:o.x-g.x,dz:o.z-g.z,m0:{r:o.r,zelt:istZelt(o)?null:autoZelt(o)}}}
 if(drag){ctl.enabled=false;drag.id=e.pointerId;try{view.setPointerCapture(e.pointerId)}catch(_){}}},true);
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id||!dn)return;if(!drag.on&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<6)return;drag.on=1;const g=floor(e.clientX,e.clientY);if(!g)return;const o=drag.o;if(drag.i!==undefined){o.p[drag.i]=n2(snap(g.x));o.p[drag.i+1]=n2(snap(g.z));drawLine(o);if(draw)dl();else $('stype').textContent=LT[o.t].name+', '+nf(W.len(o.p),2)+' m'}else{const r=o.r;drag.an=setze(o,g.x+drag.dx,g.z+drag.dz,drag.m0);if(o.r!==r){$('rot').value=o.r;rotTxt(o)}W.pose(meshes.get(o.id));folge(o)}mark();W.shadow()});
const up=e=>{np=Math.max(0,np-1);const d=drag,q=dn;drag=null;dn=null;ctl.enabled=true;if(d&&d.on){if(!draw){settle();done();if(d.i===undefined&&!istZelt(d.o))pick(d.o.id)}return}if(e.type==='pointercancel'||!q||Math.hypot(e.clientX-q.x,e.clientY-q.y)>8||performance.now()-q.t>600||!view.contains(e.target))return;
 if(draw){if(d)return;const g=floor(e.clientX,e.clientY);if(g)point(g);return}const h=hit(e.clientX,e.clientY);if(h)pick(h.id);else{pick(null);if(sheet)open(null)}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;const c=e.ctrlKey||e.metaKey;if(c&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?jump(fut,hist):jump(hist,fut)}else if(e.key==='Delete'||e.key==='Backspace')remove();else if(e.key==='Escape'){finish();pick(null);open(null)}else if(e.key==='Enter'&&draw&&e.target===view){finish();open(null)}else if(e.key==='r'&&!c&&find()&&!isLine(find())){turn(find(),find().r+15);settle();done()}
 else{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],o=find();if(m&&o&&!isLine(o)){e.preventDefault();const s=opt.snap||.1;o.x=n2(o.x+m[0]*s);o.z=n2(o.z+m[1]*s);W.pose(meshes.get(o.id));folge(o);settle();done()}}});

/* ---------- Ort und Karte ---------- */
const setMap=m=>{map=m;P.map=1;saved=false;Store.setMap(map);env();settle();keep();say(`Umgebung geladen: ${map.b.length} Gebäude, ${map.r.length} Wege und Straßen, ${map.t.length} Einzelbäume`,6000)};
const useMap=txt=>{try{setMap(OSM.parse(txt,P.lat,P.lon));return true}catch(e){say(e.message==='ort'?'Die Datei gehört nicht zu diesem Ort. Setze zuerst die Koordinate.':'Die Datei ließ sich nicht als Kartendatei lesen.',6000);return false}};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;say('Karte wird gelesen …',20000);await new Promise(r=>setTimeout(r,40));useMap(await f.text());e.target.value=''};
let job=0;const getMap=async()=>{const n=++job,la=P.lat,lo=P.lon;$('getmap').disabled=true;say('Umgebung wird von OpenStreetMap geladen …',70000);try{const m=await OSM.fetchMap(la,lo);if(n===job&&P.lat===la&&P.lon===lo)setMap(m)}catch(e){if(n===job)say(e.message==='leer'||e.message==='ort'?'Für diesen Ort gibt es keine Kartendaten.':navigator.onLine?'Der Kartendienst antwortet nicht. Versuche es gleich noch einmal.':'Kein Internet. Der Plan funktioniert trotzdem, die Umgebung kannst du später laden.',6000)}if(n===job)$('getmap').disabled=false};
$('getmap').onclick=getMap;
const setLoc=(la,lo)=>{P.lat=la;P.lon=lo;map=null;P.map=0;Store.setMap(null);saved=false;env();settle();keep();if(builtin())say('Ort gesetzt');else getMap()};
$('setloc').onclick=()=>{const c=OSM.readCoord($('coord').value);if(!c)return say('Bitte zwei Zahlen eingeben, zum Beispiel 50,9456183, 6,9330248',5000);setLoc(...c)};
$('gps').onclick=()=>{if(!navigator.geolocation)return say('Dieses Gerät gibt keinen Standort weiter.');say('Standort wird bestimmt …',20000);navigator.geolocation.getCurrentPosition(p=>{setLoc(p.coords.latitude,p.coords.longitude)},()=>say('Der Standort war nicht verfügbar oder nicht erlaubt.',5000),{enableHighAccuracy:true,timeout:15000})};

/* ---------- Pläne speichern ---------- */
const save=async copy=>{finish();P.name=$('nm').value.trim()||'Ohne Namen';if(copy&&P.id)P.name+=' (Kopie)';const id=copy||!P.id?uid():P.id;for(const b of['save','copyp'])$(b).disabled=true;$('pstat').textContent='speichert …';const before=JSON.stringify(P);
 try{await Store.put({id,name:P.name,updated:Date.now(),plan:{...clone(P),id},map});saved=JSON.stringify(P)===before;P.id=id;navigator.storage?.persist?.();say('Plan auf diesem Gerät gespeichert')}catch(e){say(e?.name==='QuotaExceededError'?'Kein Speicherplatz mehr, lösche alte Pläne.':'Speichern hat nicht geklappt. Dein Stand bleibt hier als Entwurf erhalten.',6000)}
 for(const b of['save','copyp'])$(b).disabled=false;$('nm').value=P.name;keep();listPlans()};
$('save').onclick=()=>save(false);$('copyp').onclick=()=>save(true);$('nm').onchange=()=>{P.name=$('nm').value.trim()||'Ohne Namen';saved=false;keep()};
/* Geladene Pläne können aus fremden Dateien stammen: nur bekannte Felder mit gültigen Zahlen übernehmen. */
const num=(v,d,a=-1e4,b=1e4)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d;
const clean=p=>{const b=blank(),A=v=>Array.isArray(v)?v:[],nm=v=>typeof v==='string'&&v?{n:v.slice(0,40)}:{};const ids=new Map(),R={id:typeof p.id==='string'?p.id:null,name:typeof p.name==='string'&&p.name?p.name.slice(0,60):b.name,lat:num(p.lat,b.lat,-85,85),lon:num(p.lon,b.lon,-180,180),hour:num(p.hour,b.hour,0,23.75),date:/^\d{4}-\d\d-\d\d$/.test(p.date)?p.date:b.date,map:p.map?1:0,
 items:A(p.items).filter(i=>i&&Object.hasOwn(byT,i.t)).slice(0,2000).map(i=>{const c=byT[i.t],id=uid();if(typeof i.id==='string')ids.set(i.id,id);return{id,t:i.t,...(typeof i.zu==='string'?{zu:i.zu}:{}),...(i.fest===false?{fest:false}:{}),x:num(i.x,0),z:num(i.z,0),r:num(i.r,180,0,360),w:num(i.w,c.w,.1,100),l:num(i.l,c.l,.1,100),h:num(i.h,c.h,.02,100),...(typeof i.open==='boolean'?{open:i.open}:{}),...(i.wl===false?{wl:false}:{}),...(i.wr===false?{wr:false}:{}),...(i.win===false?{win:false}:{}),...(i.guy===true?{guy:true}:{}),...(['weiss','oliv'].includes(i.f)?{f:i.f}:{}),...(typeof i.bo==='boolean'?{bo:i.bo}:{}),...(W.zweckOk(c,i.zw)?{zw:i.zw}:{}),...(c.pal&&Object.hasOwn(W.LADUNG,i.la)?{la:i.la,lg:Math.round(num(i.lg,3,1,6))}:{}),...(i.hs===true&&(c.tent||c.col)?{hs:true}:{}),...(i.g1===false?{g1:false}:{}),...(['auf','zu','weg'].includes(i.d2)?{d2:i.d2}:{}),...nm(i.n)}}),
 lines:A(p.lines).filter(l=>l&&Object.hasOwn(LT,l.t)&&A(l.p).length>=4&&l.p.length%2===0&&l.p.every(v=>typeof v==='number'&&isFinite(v))).slice(0,1000).map(l=>({id:uid(),t:l.t,p:l.p.slice(0,2000),...nm(l.n)}))};for(const i of R.items)if(i.zu&&i.zu!=='-'){if(ids.has(i.zu))i.zu=ids.get(i.zu);else delete i.zu}return R};
const load=(p,m)=>{P=clean(p);map=m||null;draw=null;sel=null;hist=[];fut=[];last=state();$('date').value=P.date;$('hour').value=P.hour;env();redraw();setMode(mode,true);keep()};
let armed='';const ask=(b,key,txt,fn)=>{if(armed===key){armed='';fn();return}armed=key;const o=b.textContent;b.textContent=txt;setTimeout(()=>{if(armed===key)armed='';b.textContent=o},3500)};
const listPlans=async()=>{const box=$('plist');let L;try{L=await Store.list()}catch(e){box.replaceChildren(el('p','','Gespeicherte Pläne sind gerade nicht erreichbar.'));return}L.sort((a,b)=>b.updated-a.updated);box.replaceChildren(...(L.length?L.map(q=>{const r=el('div','r'),a=el('button','',q.name+(q.id===P.id?' (offen)':'')),d=el('button','del','Löschen');a.style.flex='1 1 60%';d.style.flex='0 0 auto';
  const opn=async()=>{try{const o=await Store.get(q.id);if(!o)throw 0;load(o.plan,o.map);Store.setMap(o.map||null);saved=true;keep();open(null)}catch(e){say('Der Plan ließ sich nicht öffnen.')}};
  a.onclick=()=>saved||!hist.length?opn():ask(a,'o'+q.id,'Änderungen verwerfen?',opn);d.onclick=()=>ask(d,'d'+q.id,'Wirklich?',async()=>{try{await Store.del(q.id);if(P.id===q.id){P.id=null;saved=false;keep()}}catch(e){say('Löschen hat nicht geklappt.')}listPlans()});r.append(a,d);return r}):[el('p','','Noch keine gespeicherten Pläne.')]))};
$('newp').onclick=e=>{const f=()=>{load({...blank(),lat:P.lat,lon:P.lon,map:P.map},map);saved=false;keep();say('Leerer Plan am gleichen Ort')};saved||!hist.length?f():ask(e.target,'neu','Änderungen verwerfen?',f)};

$('exp').onclick=()=>{finish();const a=el('a'),u=URL.createObjectURL(new Blob([JSON.stringify({format:'lagerplaner',version:1,plan:P,map})],{type:'application/json'}));a.href=u;a.download=(P.name.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Plan')+'.lagerplan.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)};
$('imp').onclick=e=>saved||!hist.length?$('impf').click():ask(e.target,'imp','Änderungen verwerfen?',()=>$('impf').click());
$('impf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const o=JSON.parse(await f.text());if(o.format!=='lagerplaner'||!o.plan)throw 0;const m=Store.okMap(o.map);load({...o.plan,id:null},m);Store.setMap(m);saved=false;keep();say('Plan geöffnet. Speichere ihn, um ihn hier zu behalten.',5000)}catch(_){say('Das ist keine Lagerplaner-Datei.',5000)}};

/* ---------- Anzeige-Schalter ---------- */
const opts=()=>{document.querySelectorAll('[data-o]').forEach(b=>b.setAttribute('aria-pressed',opt[b.dataset.o]));$('haut').setAttribute('aria-label',opt.skin?'Alle Zeltplanen ausblenden':'Alle Zeltplanen zeigen')};
document.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const o=b.dataset.o;opt[o]=!opt[o];if(o==='skin')W.showSkin(opt.skin);if(o==='trees')W.showTrees(opt.trees);W.grid.visible=mode==='plan'||opt.grid;if(o==='skin')say(opt.skin?'Zeltplanen sichtbar':'Alle Zeltplanen ausgeblendet',1800);opts();W.touch()});opts();
$('snap').value='0.25';$('snap').onchange=e=>opt.snap=+e.target.value;
$('hour').oninput=e=>{P.hour=+e.target.value;light()};$('hour').onchange=()=>{saved=false;keep()};$('date').onchange=e=>{if(!e.target.value)return;P.date=e.target.value;saved=false;light();keep()};

/* ---------- Zeichenschleife ---------- */
const pool=[];
const labels=()=>{const L=[],cur=draw||find();for(const i of P.items)if(i.id===sel||opt.labels||i.n)L.push([i.n||byT[i.t].name+zusatz(i),i.x,i.h+.25,i.z]);const lb=l=>{if(l.p.length<4)return;const t=W.len(l.p);let s=0;for(let i=2;i<l.p.length;i+=2){const d=Math.hypot(l.p[i]-l.p[i-2],l.p[i+1]-l.p[i-1]);if(s+d>=t/2){const k=(t/2-s)/(d||1);L.push([(l.n?l.n+' ':'')+nf(t)+' m',l.p[i-2]+(l.p[i]-l.p[i-2])*k,.3,l.p[i-1]+(l.p[i+1]-l.p[i-1])*k]);break}s+=d}};for(const l of P.lines)if(mode==='plan'||opt.labels||l.t==='mass'||l===cur||l.n)if(l!==draw)lb(l);if(draw)lb(draw);
 L.forEach(([t,x,y,z],i)=>{const e=pool[i]||(pool[i]=$('labs').appendChild(el('div','lab')));V.set(x,y,z).project(cam);const ok=V.z<1&&Math.abs(V.x)<1.1&&Math.abs(V.y)<1.1;e.hidden=!ok;if(ok){if(e.textContent!==t)e.textContent=t;e.style.transform=`translate(${(V.x+1)/2*innerWidth}px,${(1-V.y)/2*innerHeight}px) translate(-50%,-50%)`}});for(let i=L.length;i<pool.length;i++)pool[i].hidden=true};
const render=()=>{const cd=cam.position.distanceTo(ctl.target);W.cut.value=cd>4?cd*.9:0;W.ren.render(W.scene,cam);const u=V.set(0,1,0).applyQuaternion(cam.quaternion),ux=u.x,uz=u.z;cam.getWorldDirection(V);const p=Math.abs(V.y)>.8,a=p?Math.atan2(ux,-uz):Math.atan2(V.x,-V.z);$('needle').setAttribute('transform',`rotate(${-a*57.3} 24 24)`);labels()};
ctl.addEventListener('change',W.touch);ctl.addEventListener('end',mark);
let t0=0;const loop=t=>{const dt=Math.min(.05,(t-t0)/1000);t0=t;if(fly){fly.t=Math.min(1,fly.t+dt/.9);const s=fly.t*fly.t*(3-2*fly.t);cam.position.lerpVectors(fly.a,fly.A,s);ctl.target.lerpVectors(fly.b,fly.B,s);cam.fov=fly.f+(fly.F-fly.f)*s;cam.updateProjectionMatrix();if(fly.t===1){fly=null;mark()}W.touch()}ctl.update();if(cam.position.y<.3)cam.position.y=.3;if(W.isDirty())render();requestAnimationFrame(loop)};

/* ---------- Start ---------- */
const start=async()=>{let p=null,m=null;try{p=JSON.parse(ls.get('lager.draft'))}catch(e){}const was=ls.get('lager.saved')==='1';if(p?.map)m=await Store.getMap();size();load(p||demo(),m);saved=was&&!!P.id;keep();setMode('3d',true);render();requestAnimationFrame(loop)};
start();

/* ---------- App installieren, Offline-Betrieb ---------- */
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('inst').hidden=false});addEventListener('appinstalled',()=>$('inst').hidden=true);
$('install').onclick=async()=>{if(!inst)return;inst.prompt();await inst.userChoice;inst=null;$('inst').hidden=true};
/* Neue Fassung: direkt nach dem Start still neu laden, während der Arbeit nur einen Knopf zeigen. Der Entwurf ist immer gesichert. */
if('serviceWorker'in navigator&&location.protocol!=='file:'){const sw=navigator.serviceWorker,had=!!sw.controller,ask=()=>sw.controller?.postMessage('version');let used=false;addEventListener('pointerdown',()=>used=true,{once:true,capture:true});addEventListener('keydown',()=>used=true,{once:true,capture:true});
 sw.addEventListener('message',e=>{if(e.data?.version)$('ver').textContent='Version '+e.data.version});ask();
 sw.addEventListener('controllerchange',()=>{ask();if(!had)return;if(used)$('upd').hidden=false;else location.reload()});
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{const chk=()=>r.update().catch(()=>{});addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});setInterval(chk,9e5)}).catch(()=>{});
 $('upd').onclick=()=>{finish();keep();location.reload()}}
}
