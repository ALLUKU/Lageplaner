import test from'node:test';import assert from'node:assert/strict';import{readFileSync,readdirSync,statSync}from'node:fs';
const P=new URL('../public/',import.meta.url),all=(d='')=>readdirSync(new URL(d,P)).flatMap(f=>statSync(new URL(d+f,P)).isDirectory()?all(d+f+'/'):[d+f]);
const sw=readFileSync(new URL('sw.js',P),'utf8'),list=JSON.parse(sw.match(/FILES=(\[.*?\])/s)[1].replaceAll("'",'"'));
test('Alle App-Dateien sind offline verfügbar',()=>assert.deepEqual(all().filter(f=>f!=='sw.js'&&!f.endsWith('.txt')).sort(),list.filter(f=>f!=='./').sort()));
test('Das Manifest zeigt auf vorhandene Symbole',()=>{for(const i of JSON.parse(readFileSync(new URL('manifest.webmanifest',P),'utf8')).icons)assert.ok(statSync(new URL(i.src,P)).size)});
test('Versionsnummer lässt sich beim Veröffentlichen eintragen',()=>assert.equal(sw.split('\n').filter(z=>z.includes("VERSION='__VERSION__'")).length,1));
