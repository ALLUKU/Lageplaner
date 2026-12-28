/* Speicher auf dem Gerät (IndexedDB): "plans" = gespeicherte Pläne samt Umgebung, "misc" = Umgebung des Entwurfs */
{
let con;const open=()=>con||(con=new Promise((ok,no)=>{const r=indexedDB.open('lagerplaner',1);r.onupgradeneeded=()=>{r.result.createObjectStore('plans',{keyPath:'id'});r.result.createObjectStore('misc')};r.onsuccess=()=>ok(r.result);r.onerror=()=>{con=null;no(r.error)}}));
const run=async(s,mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
/* Prüft eine Umgebung aus fremder Quelle auf Form und Zahlen */
const nums=(p,n)=>Array.isArray(p)&&p.length>=n&&p.length%2===0&&p.every(v=>typeof v==='number'&&isFinite(v));
/* Angaben zu einem Gebäude: nur bekannte Felder mit passendem Typ */
const ZF=['l','hh','rh','ra','rd','wc','rc','mh','t','u'],TF=['k','rs','ro','wm','rm'],okHaus=d=>{const o={};if(!d||typeof d!=='object')return o;for(const k of ZF)if(typeof d[k]==='number'&&isFinite(d[k]))o[k]=d[k];for(const k of TF)if(typeof d[k]==='string')o[k]=d[k].slice(0,40);if(Array.isArray(d.i)){const i=d.i.filter(p=>nums(p,6));if(i.length)o.i=i}return o};
const okMap=m=>{if(!m||typeof m!=='object')return null;const A=v=>Array.isArray(v)?v.filter(Array.isArray):[];return{a:A(m.a).filter(q=>typeof q[0]==='string'&&nums(q[1],6)),r:A(m.r).filter(q=>isFinite(q[0])&&typeof q[1]==='string'&&nums(q[2],4)),b:A(m.b).filter(q=>isFinite(q[0])&&nums(q[1],6)).map(q=>q[2]?[q[0],q[1],okHaus(q[2])]:q),t:A(m.t).filter(q=>q.length>=2&&q.every(v=>typeof v==='number'&&isFinite(v))).slice(0,500)}};
globalThis.Store={okMap,
 list:async()=>(await run('plans','readonly',s=>s.getAll())).map(({id,name,updated})=>({id,name,updated})),
 get:id=>run('plans','readonly',s=>s.get(id)),put:o=>run('plans','readwrite',s=>s.put(o)),del:id=>run('plans','readwrite',s=>s.delete(id)),
 getMap:()=>run('misc','readonly',s=>s.get('map')).then(m=>m||null).catch(()=>null),
 setMap:m=>run('misc','readwrite',s=>m?s.put(m,'map'):s.delete('map')).catch(()=>{})};
}
