import test from'node:test';import assert from'node:assert/strict';
await import('../public/js/pdf.js');const{build,width}=globalThis.PLAN;
const byT={zelt:{name:'Zelt',cat:'Zelte',tent:1},tisch:{name:'Tisch',cat:'Möbel'}},LT={trink:{name:'Trinkwasser',c:0x1f6fd0}};
const mache=(items,o={})=>Buffer.from(build({plan:{name:'Prüfung (Süd) ',lat:48.3,lon:10.9,items,lines:[{t:'trink',p:[0,0,5,5]}]},byT,LT,name:i=>byT[i.t].name,liste:[['Tisch','1 Stück']],umgebung:null,planeAn:()=>false,papier:'a4',heute:'01.01.2027',...o})).toString('latin1');
const zelt={id:'z',t:'zelt',x:0,z:0,r:180,w:5.9,l:6,h:3},tisch=(k,x=0)=>({id:'t'+k,t:'tisch',x,z:1,r:90,w:2.2,l:.5,h:.8});
test('PDF ist gültig aufgebaut: Querverweise zeigen auf die Objekte',()=>{const s=mache([zelt,tisch(1)]);assert.ok(s.startsWith('%PDF-1.4'));const x=+s.match(/startxref\n(\d+)/)[1];assert.ok(s.startsWith('xref',x));const off=[...s.slice(x).matchAll(/(\d{10}) 00000 n/g)].map(m=>+m[1]);off.forEach((o,i)=>assert.ok(s.startsWith(`${i+1} 0 obj`,o)));for(const m of s.matchAll(/\/Length (\d+) >>\nstream\n/g)){const a=m.index+m[0].length;assert.ok(s.startsWith('\nendstream',a+ +m[1]))}assert.ok(!/NaN|undefined|Infinity/.test(s))});
test('Blätter: Übersicht, Detail nur bei Inhalt, Listen',()=>{const n=s=>+s.match(/\/Count (\d+)/)[1];assert.equal(n(mache([zelt,tisch(1)])),4);assert.equal(n(mache([zelt,tisch(1,20)])),3);assert.ok(n(mache([zelt,...Array.from({length:120},(_,k)=>tisch(k))]))>5)});
test('Maßstab wächst mit dem Plan',()=>{const m=s=>+s.match(/Draufsicht 1 : (\d+)/)[1];assert.ok(m(mache([zelt,tisch(1,200)]))>m(mache([zelt])))});
test('Umlaute und Klammern bleiben erhalten',()=>{assert.ok(mache([zelt]).includes('Pr\\374fung \\(S\\374d\\)'));assert.ok(width('MM',10)>width('ii',10))});
