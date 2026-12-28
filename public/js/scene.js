/* 3D-Teil: Umgebung, Himmel, Bauteile. Stellt window.W3 bereit. */
{
const T=THREE;T.ColorManagement.legacyMode=false;
let seed=7;const R=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=seed/2147483647;return b===undefined?r*a:a+r*(b-a)};
const view=document.getElementById('view');let ren;
try{ren=new T.WebGLRenderer({antialias:true})}catch(e){document.getElementById('pstat').textContent='3D nicht verfügbar';const m=document.getElementById('msg');m.textContent='Dieser Browser kann keine 3D-Grafik (WebGL) anzeigen. Öffne die Seite in einem aktuellen Chrome, Firefox oder Safari und schalte die Hardwarebeschleunigung ein.';m.hidden=false;throw e}
ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;view.appendChild(ren.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.05,2500);scene.fog=new T.Fog(0xb8cfe0,180,900);
const ctl=new T.OrbitControls(cam,ren.domElement);Object.assign(ctl,{enableDamping:true,dampingFactor:.1,maxDistance:420,minDistance:.1,zoomSpeed:.9,screenSpacePanning:false});
let dirty=2;const touch=()=>dirty=2,shadow=()=>{ren.shadowMap.needsUpdate=true;touch()};
const mat=(c,r=.9,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o});
const cnv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,s=true)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(s)t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
const mesh=(g,m,p,cast=true)=>{const o=new T.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o};
const tube=(a,b,r,m,p,seg=8)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),o=mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),seg),m,p);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o};
const box=(p,m,w,h,l,x=0,y=0,z=0)=>{const o=mesh(new T.BoxGeometry(w,h,l),m,p);o.position.set(x,y+h/2,z);return o};
const cyl=(p,m,r0,r1,h,x=0,y=0,z=0,s=20)=>{const o=mesh(new T.CylinderGeometry(r1,r0,h,s),m,p);o.position.set(x,y+h/2,z);return o};
const inside=(P,x,z)=>{let c=false;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)if((P[i+1]>z)!==(P[j+1]>z)&&x<(P[j]-P[i])*(z-P[i+1])/(P[j+1]-P[i+1])+P[i])c=!c;return c};
const dist=(L,x,z)=>{let d=1e9;for(let i=2;i<L.length;i+=2){const u=L[i]-L[i-2],v=L[i+1]-L[i-1],t=Math.max(0,Math.min(1,((x-L[i-2])*u+(z-L[i-1])*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(x-L[i-2]-t*u,z-L[i-1]-t*v))}return d};
const areaOf=P=>{let s=0;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)s+=P[j]*P[i+1]-P[i]*P[j+1];return Math.abs(s/2)};
const dispose=g=>{g.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose();if(o.userData.own)[].concat(o.material).forEach(m=>{m.map&&m.map.dispose();m.dispose()})});g.parent&&g.parent.remove(g)};

/* ---------- Schnee: liegt auf allen nach oben zeigenden Flächen der angemeldeten Materialien. Bei Planen dreht sich die Normale zur Kamera,
   deshalb bleibt die Innenseite der Dächer schneefrei. sn.value 0 = kein Schnee, k = Deckkraft ---------- */
const sn={value:0},beschneit=(m,k=1,a=.4,b=.68)=>{const alt=m.onBeforeCompile,key=[k,a,b].join()+alt.toString();m.onBeforeCompile=(s,r)=>{alt.call(m,s,r);s.uniforms.sn=sn;s.fragmentShader='uniform float sn;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float sl=sn*${k.toFixed(2)}*smoothstep(${a.toFixed(2)},${b.toFixed(2)},dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.95),sl);totalEmissiveRadiance*=1.-.75*sl;`)};m.customProgramCacheKey=()=>'schnee'+key;return m};
const DRAUSSEN=new Set(['kuehl','wc','tonne','muell','drei','gass2','box']),schneeM=new Map(),mitSchnee=m=>{if(Array.isArray(m)||m.transparent||m===hitM)return m;let c=schneeM.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;beschneit(c);schneeM.set(m,c)}return c};

/* ---------- Boden ---------- */
const G=860,N=2048,k=N/G,[dc,d2]=cnv(512);d2.fillStyle='#808080';d2.fillRect(0,0,512,512);
for(let i=0;i<9000;i++){const v=R(70,190)|0,x=R(512),y=R(512),a=R(6.28),l=R(4,13);d2.strokeStyle=`rgba(${v},${v+6},${v-22},.55)`;d2.lineWidth=R(.7,2);for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(x+ox<-14||x+ox>526||y+oy<-14||y+oy>526)continue;d2.beginPath();d2.moveTo(x+ox,y+oy);d2.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);d2.stroke()}}
const det=tex(dc,false),[gc,g]=cnv(N),gt=tex(gc),gm=mat(0xffffff,1,{map:gt});
gm.onBeforeCompile=s=>{s.uniforms.det={value:det};s.fragmentShader='uniform sampler2D det;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 dd=texture2D(det,vUv*300.).rgb*texture2D(det,vUv*37.).rgb*4.;diffuseColor.rgb*=mix(vec3(1.),dd,.75);`)};
const ground=mesh(new T.PlaneGeometry(G,G),gm,scene,false);ground.rotation.x=-Math.PI/2;
const farM=mat(0x5a7836,1),far=mesh(new T.CircleGeometry(2200,48),farM,scene,false);far.rotation.x=-Math.PI/2;far.position.y=-.4;

/* ---------- Bäume ---------- */
const[lc,l2]=cnv(256);for(let i=0;i<230;i++){const a=R(6.283),r=Math.sqrt(R())*104,v=R(.72,1.12);l2.save();l2.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);l2.rotate(R(6.28));l2.fillStyle=`rgb(${150*v|0},${178*v|0},${92*v|0})`;l2.beginPath();l2.ellipse(0,0,R(9,15),R(4,7),0,0,7);l2.fill();l2.restore()}
const leafT=tex(lc),leafM=new T.MeshStandardMaterial({map:leafT,alphaTest:.42,side:T.DoubleSide,vertexColors:true,roughness:.95}),soft=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};const cut={value:0},peek=s=>{s.uniforms.cut=cut;s.fragmentShader='uniform float cut;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(vViewPosition.z<cut&&length(vViewPosition.xy)<vViewPosition.z*.62+3.)discard;')};leafM.onBeforeCompile=s=>{soft(s);peek(s)};
const depthM=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafT,alphaTest:.42}),barkM=mat(0x5c4c3b,1);barkM.onBeforeCompile=peek;
const bg=(P,Nn,C,U,I)=>{const e=new T.BufferGeometry(),f=(n,a,s)=>a&&e.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',P,3);f('normal',Nn,3);f('color',C,3);f('uv',U,2);if(I)e.setIndex(I);if(!Nn)e.computeVertexNormals();return e};
const treeGeo=()=>{const P=[],Nn=[],U=[],C=[],I=[],B=[];for(let i=0;i<9;i++){const a=R(6.283),r=R(.05,.2);B.push([Math.cos(a)*r,R(.42,.84),Math.sin(a)*r,R(.13,.2)])}B.push([0,.88,0,.12]);const q=new T.Quaternion(),v=new T.Vector3(),n=new T.Vector3();
 for(let i=0;i<120;i++){const b=B[i%B.length];n.set(R(-1,1),R(-.7,1),R(-1,1)).normalize();const c=[b[0]+n.x*b[3]*.85,b[1]+n.y*b[3]*.75,b[2]+n.z*b[3]*.85],s=R(.075,.12);q.setFromEuler(new T.Euler(R(6.28),R(6.28),R(6.28)));const o=P.length/3;
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y])=>{v.set(x*s,y*s,0).applyQuaternion(q);P.push(c[0]+v.x,c[1]+v.y,c[2]+v.z);v.set(c[0]*1.6,c[1]-.5,c[2]*1.6).normalize().addScaledVector(n,.8).normalize();Nn.push(v.x,v.y,v.z);U.push((x+1)/2,(y+1)/2);const l=.5+.62*Math.min(1,Math.max(0,(c[1]-.3)/.6));C.push(l,l,l*.95)});I.push(o,o+1,o+2,o,o+2,o+3)}
 const e=bg(P,Nn,C,U,I);e.userData.keep=1;return e};
const tg=[0,1,2,3].map(treeGeo),trunkG=new T.CylinderGeometry(.011,.021,.62,7);trunkG.translate(0,.31,0);trunkG.userData.keep=1;
const O=new T.Object3D(),col=new T.Color();

/* ---------- Gras um die Mitte ---------- */
const gN=26000,gPos=[];let grass;{const P=[],C=[],Nn=[];for(let i=0;i<6;i++){const a=R(6.28),x=R(-.1,.1),z=R(-.1,.1),h=R(.6,1),w=.011,dx=Math.cos(a)*w,dz=Math.sin(a)*w,l=R(-.4,.4);P.push(x-dx,0,z-dz,x+dx,0,z+dz,x+dz*9*l,h,z-dx*9*l);C.push(.55,.55,.5,.55,.55,.5,1.25,1.25,1);Nn.push(0,1,0,0,1,0,0,1,0)}
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});m.onBeforeCompile=soft;grass=new T.InstancedMesh(bg(P,Nn,C),m,gN);grass.receiveShadow=true;grass.frustumCulled=false;scene.add(grass);
 for(let i=0;i<gN;i++){const a=R(6.283),r=Math.pow(R(),.7)*30;gPos.push([Math.cos(a)*r,Math.sin(a)*r,R(.035,.1),R(6.28),1]);grass.setColorAt(i,col.setHSL(R(.18,.25),R(.38,.55),R(.4,.56),T.SRGBColorSpace))}}
const mow=items=>{const F=items.map(i=>{const a=(180-i.r)*Math.PI/180;return[i.x,i.z,Math.cos(a),Math.sin(a),i.w/2+.1,i.l/2+.1]});gPos.forEach(([x,z,h,a,ok],i)=>{let s=ok;if(s)for(const f of F){const dx=x-f[0],dz=z-f[1];if(Math.abs(dx*f[2]-dz*f[3])<f[4]&&Math.abs(dx*f[3]+dz*f[2])<f[5]){s=0;break}}O.position.set(x,0,z);O.rotation.set(0,a,0);O.scale.set(s,s*h,s);O.updateMatrix();grass.setMatrixAt(i,O.matrix)});grass.instanceMatrix.needsUpdate=true;touch()};

/* ---------- Umgebung aus Kartendaten ---------- */
/* Fassaden: Ein Muster hat 4 × 4 Felder, ein Feld ist eine Fensterachse mal ein Stockwerk. Farbe kommt je Gebäude aus den Eckpunkten
   und gilt nur für die Wand, nicht für Fenster und Rahmen (Bild maske). Das zweite Bild je Muster enthält die Fenster, die bei Dämmerung leuchten. Die Formen baut haus.js. */
const hausM={},fassade=(name,px,nx,ny,grund,zelle,wx=1,wy=1,o={})=>{const[c,x]=cnv(px),[c2,e]=cnv(px),[c3,y]=cnv(px),b=px/nx,h=px/ny;grund(x,px);e.fillStyle='#000';e.fillRect(0,0,px,px);y.fillStyle='#fff';y.fillRect(0,0,px,px);y.fillStyle='#000';if(zelle)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){for(const q of[x,e,y])q.save();for(const q of[x,e,y])q.translate(i*b,j*h);zelle(x,b,h,e,i+j*nx,y);for(const q of[x,e,y])q.restore()}
 const t=tex(c);t.repeat.set(wx,wy);const m=mat(0xffffff,.92,{map:t,vertexColors:true,...o});if(zelle){const t2=tex(c2);t2.repeat.set(wx,wy);m.emissiveMap=t2;m.emissive.set(0xffffff);m.emissiveIntensity=0;m.userData.licht=1;const maske={value:tex(c3,false)};m.onBeforeCompile=s=>{s.uniforms.maske=maske;s.fragmentShader='uniform sampler2D maske;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=mix(vec3(1.),vColor,texture2D(maske,vUv).r);')};m.customProgramCacheKey=()=>'fassade'}return hausM[name]=m};
{const korn=(x,n)=>{x.fillStyle='#f6f6f6';x.fillRect(0,0,n,n);for(let i=0;i<n*3;i++){x.fillStyle=R()<.5?'rgba(0,0,0,.035)':'rgba(255,255,255,.3)';x.fillRect(R(n),R(n),R(1,5),R(1,3))}};
 /* Klinker im Läuferverband; r = Pixel je Steinreihe */
 const stein=(r)=>(x,n)=>{x.fillStyle='#b9b2a8';x.fillRect(0,0,n,n);const w=r*3.2,sp=Math.round(n/w);for(let j=0;j*r<n;j++)for(let i=-1;i<sp;i++){const v=R(196,255)|0;x.fillStyle=`rgb(${v},${v-R(0,14)|0},${v-R(0,20)|0})`;x.fillRect((i+(j%2)*.5)*n/sp+.7,j*r+.7,n/sp-1.4,r-1.4)}};
 const rippe=(b,a)=>(x,n)=>{x.fillStyle='#f2f2f2';x.fillRect(0,0,n,n);for(let i=0;i<n;i+=b){x.fillStyle=`rgba(0,0,0,${a})`;x.fillRect(i,0,b*.28,n);x.fillStyle='rgba(255,255,255,.7)';x.fillRect(i+b*.28,0,b*.12,n)}};
 const licht=(e,x,y,w,h,i,q)=>{if(R()>q)return;e.fillStyle=['#ffc987','#ffdca8','#ffb766','#ffe6c4'][i%4];e.fillRect(x,y,w,h);e.fillStyle='rgba(60,30,10,.35)';e.fillRect(x,y,w*R(.08,.3),h);e.fillRect(x+w*R(.7,.9),y,w*.3,h)};
 /* Wohnfenster: Laibung, Rahmen, zwei Flügel, Himmelsspiegelung, Gardine oder Rollladen, Fensterbank */
 const scheibe=(x,X,Y,w,h,i)=>{const q=x.createLinearGradient(0,Y,w*.4,Y+h);q.addColorStop(0,'#9db3c2');q.addColorStop(.45,'#5d707e');q.addColorStop(1,'#33424d');x.fillStyle=q;x.fillRect(X,Y,w,h);if(i%3===0){x.fillStyle='rgba(240,238,230,.5)';x.fillRect(X,Y,w*.22,h);x.fillRect(X+w*.78,Y,w*.22,h)}};
 const wohnF=(kl)=>(x,b,h,e,i,y)=>{const w=b*(i%4===2?.3:.44),H=h*.46,X=(b-w)/2,Y=h*.2;x.fillStyle='rgba(0,0,0,.3)';x.fillRect(X-3,Y-3,w+6,H+4);if(kl){x.fillStyle='rgba(120,90,80,.55)';x.fillRect(X-4,Y-11,w+8,8)}x.fillStyle='#fbfaf6';x.fillRect(X,Y,w,H);y.fillRect(X,Y,w,H);y.fillRect(X-5,Y+H,w+10,5);const f=w>b*.35?2:1,g=4;for(let k=0;k<f;k++){const W=(w-g*(f+1))/f;scheibe(x,X+g+k*(W+g),Y+g,W,H-2*g,i)}
  licht(e,X+g,Y+g,w-2*g,H-2*g,i,.42);if(f===2)(e.fillStyle='#000',e.fillRect(X+w/2-g/2,Y,g,H));if(i%5===1){const r=H*(i%2?.3:.5);x.fillStyle='#d9d7cf';x.fillRect(X+2,Y+2,w-4,r);x.fillStyle='rgba(0,0,0,.14)';for(let k=4;k<r;k+=4)x.fillRect(X+2,Y+k,w-4,1);e.fillStyle='#000';e.fillRect(X,Y,w,r+2)}
  x.fillStyle='rgba(0,0,0,.28)';x.fillRect(X-4,Y+H+4,w+8,4);x.fillStyle='#e4e1d8';x.fillRect(X-5,Y+H,w+10,5)};
 fassade('putzF',1024,4,4,korn,wohnF(0),1,1);fassade('klinkerF',1024,4,4,stein(7.3143),wohnF(1),1,1);
 fassade('bueroF',1024,4,4,korn,(x,b,h,e,i,y)=>{const Y=h*.24,H=h*.52;y.fillRect(0,Y,b,H);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,Y-3,b,H+6);for(let k=0;k<2;k++){x.fillStyle='#5b6266';x.fillRect(k*b/2,Y,b/2,H);scheibe(x,k*b/2+4,Y+4,b/2-8,H-8,i*2+k+1)}licht(e,4,Y+4,b-8,H-8,3,.22);x.fillStyle='rgba(0,0,0,.12)';x.fillRect(0,h-3,b,3)});
 fassade('kircheF',512,1,1,korn,(x,b,h,e,i,y)=>{const w=b*.2,X=b/2,o=h*.3,u=h*.78,bo=(c,w)=>{c.beginPath();c.moveTo(X-w,u);c.lineTo(X-w,o);c.quadraticCurveTo(X-w,o-w*1.1,X,o-w*1.9);c.quadraticCurveTo(X+w,o-w*1.1,X+w,o);c.lineTo(X+w,u);c.closePath();c.fill()};x.fillStyle='#d8d2c4';bo(x,w*1.25);bo(y,w*1.25);x.fillStyle='#3a4856';bo(x,w);x.fillStyle='rgba(190,180,160,.7)';x.fillRect(X-2,o-w*1.7,4,u-o+w*1.7);for(let k=o;k<u;k+=26)x.fillRect(X-w,k,2*w,2);e.fillStyle='#7a5a35';bo(e,w*.9)});
 fassade('halleF',512,1,1,rippe(16,.13),(x,b,h,e,i,y)=>{y.fillRect(b*.08,h*.12,b*.84,h*.15);x.fillStyle='#6a7175';x.fillRect(b*.08,h*.12,b*.84,h*.15);for(let k=0;k<4;k++)scheibe(x,b*(.09+k*.208),h*.13,b*.198,h*.13,k+1);e.fillStyle='#8f9aa0';e.fillRect(b*.09,h*.13,b*.4,h*.13)});
 fassade('putz',256,1,1,korn,null,1/3,1/3);fassade('glatt',256,1,1,korn,null,1/3,1/3);fassade('klinker',512,1,1,stein(16),null,1/2.56,1/2.56);fassade('blech',256,1,1,rippe(32,.14),null,1/1.6,1/1.6);
 fassade('holz',256,1,1,(x,n)=>{korn(x,n);for(let i=0;i<8;i++){x.fillStyle=`rgba(40,20,0,${R(.02,.16)})`;x.fillRect(i*32,0,32,n);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(i*32,0,2,n)}},null,1/1.2,1/1.2);
 fassade('ziegel',256,1,1,(x,n)=>{x.fillStyle='#e6e6e6';x.fillRect(0,0,n,n);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=R(-14,14);x.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)/90})`;x.fillRect(i*64,j*64,64,64);const q=x.createLinearGradient(i*64,0,i*64+64,0);q.addColorStop(0,'rgba(0,0,0,.42)');q.addColorStop(.22,'rgba(255,255,255,.28)');q.addColorStop(.6,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.24)');x.fillStyle=q;x.fillRect(i*64,j*64,64,64);x.fillStyle='rgba(0,0,0,.5)';x.fillRect(i*64,j*64+57,64,7)}},null,1/1.2,1/1.4,{side:T.DoubleSide});
 fassade('blechR',256,1,1,rippe(64,.2),null,1/1.6,1/1.6,{side:T.DoubleSide,roughness:.65});fassade('kies',256,1,1,(x,n)=>{x.fillStyle='#dedede';x.fillRect(0,0,n,n);for(let i=0;i<2600;i++){const v=R(150,255)|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(R(n),R(n),R(1,4),R(1,4))}},null,1/4,1/4);
 fassade('glas',256,1,1,(x,n)=>{x.fillStyle='#dfeaec';x.fillRect(0,0,n,n);x.fillStyle='#8d989b';for(let i=0;i<2;i++){x.fillRect(i*128,0,8,n);x.fillRect(0,i*128,n,8)}},null,1/2.4,1/2.4,{roughness:.25,metalness:.1,side:T.DoubleSide});
 const vor={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8};
 fassade('tuer',256,1,1,(x,n)=>{x.fillStyle='#efefef';x.fillRect(0,0,n,n);x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=8;x.strokeRect(4,4,n-8,n-4);x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=4;x.strokeRect(48,140,n-96,88);x.fillStyle='#4a5a65';x.fillRect(60,34,n-120,84);x.fillStyle='#2c2c2c';x.fillRect(200,124,16,10)},null,1,1,vor);
 fassade('tor',256,1,1,(x,n)=>{x.fillStyle='#f0f0f0';x.fillRect(0,0,n,n);for(let i=0;i<5;i++){x.fillStyle='rgba(0,0,0,.32)';x.fillRect(0,i*51,n,4);x.fillStyle='rgba(255,255,255,.6)';x.fillRect(0,i*51+4,n,3)}x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=8;x.strokeRect(2,2,n-4,n)},null,1,1,vor);
 fassade('fenster',128,1,1,(x,n)=>{x.fillStyle='#fbfaf6';x.fillRect(0,0,n,n)},(x,b,h,e,i)=>{scheibe(x,8,8,52,112,1);scheibe(x,68,8,52,112,1);e.fillStyle='#ffc987';e.fillRect(8,8,52,112);e.fillRect(68,8,52,112)},1,1,vor);
 fassade('dachfenster',128,1,1,(x,n)=>{x.fillStyle='#4a4d50';x.fillRect(0,0,n,n)},(x,b,h,e)=>{scheibe(x,14,14,100,100,1);e.fillStyle='#8a6a42';e.fillRect(14,14,100,100)},1,1,vor);
 hausM.kante=mat(0xffffff,.6,{vertexColors:true,side:T.DoubleSide});hausM.blechG=mat(0xffffff,.55,{vertexColors:true});}
const roofM=mat(0x77716a,1),steelM=mat(0x8d8a86,.6),drin=(b,x,z)=>inside(b[1],x,z)&&!b[2]?.i?.some(p=>inside(p,x,z));
const haeuser=(B,r)=>{const v2=q=>new T.Vector2(q[0],q[1]),E=HAUS.bauen(B,r,(a,l)=>T.ShapeUtils.triangulateShape(a.map(v2),l.map(i=>i.map(v2))));for(const[L,nah]of[[E.nah,true],[E.fern,false]])for(const[m,t]of Object.entries(L))mesh(bg(t.P,t.N,t.C,t.U),hausM[m],env,nah).name='haus'};
const fillC={urban:'#99968a',rail:'#7d756b',field:'#a39a58',park:'#6f8f42',meadow:'#7b9440',wood:'#4b5a2b',trees:'#6f8f42',sand:'#c9b184',pitch:'#5d8f55',paved:'#a39c8c',water:'#4d7690'},rank=Object.keys(fillC);
let env=null;
const buildEnv=(map,off=[0,0])=>{if(env)dispose(env);env=new T.Group();scene.add(env);seed=11;const mv=P=>P.map((v,i)=>v+off[i%2]);
 const A=(map?.a||[]).map(([t,p])=>[t,mv(p)]),r=(map?.r||[]).map(([w,t,p])=>[w,t,mv(p)]),B=(map?.b||[]).map(([h,p,d])=>[h,mv(p),d?.i?{...d,i:d.i.map(mv)}:d]);
 A.sort((a,b)=>rank.indexOf(a[0])-rank.indexOf(b[0])||areaOf(b[1])-areaOf(a[1]));
 const path=(P,c)=>{g.beginPath();for(let i=0;i<P.length;i+=2)g[i?'lineTo':'moveTo']((P[i]+G/2)*k,(P[i+1]+G/2)*k);if(c)g.closePath()},line=(P,w,c)=>{path(P);g.lineWidth=Math.max(1,w*k);g.strokeStyle=c;g.lineJoin=g.lineCap='round';g.stroke()};
 const base=map?.base||(map?'#7f8a5c':'#6d8c3e');g.fillStyle=base;g.fillRect(0,0,N,N);farM.color.set(base).multiplyScalar(.9);
 for(const[t,p]of A){path(p,1);g.fillStyle=fillC[t]||base;g.fill()}
 for(let i=0;i<8000;i++){g.fillStyle=R()<.5?'rgba(170,175,80,.04)':'rgba(30,60,15,.045)';g.beginPath();g.arc(R(N),R(N),R(2,16),0,7);g.fill()}
 for(const[w,t,p]of r){if(t==='rail'){line(p,w+7,'#6d7446');line(p,w,'#7d756b')}if(t==='water')line(p,w,fillC.water)}
 for(const[w,t,p]of r)if(t==='road')line(p,w+(w>5?4:1),'#a9a69e');
 for(const[w,t,p]of r){if(t==='road')line(p,w,'#55565a');if(t==='path'){line(p,w+.8,'rgba(150,140,95,.7)');line(p,w,'#b7a27c')}}
 g.setLineDash([7,6]);for(const[w,t,p]of r)if(t==='tunnel')line(p,.55,'rgba(40,40,70,.55)');g.setLineDash([]);
 const trees=(map?.t||[]).map(t=>[t[0]+off[0],t[1]+off[1],t[2]||R(8,14)]);
 const free=(x,z)=>!r.some(q=>q[1]!=='tunnel'&&dist(q[2],x,z)<q[0]/2+1.6)&&!B.some(b=>Math.abs(b[1][0]-x)<90&&Math.abs(b[1][1]-z)<90&&drin(b,x,z));
 for(const[t,p]of A){if(t!=='wood'&&t!=='trees')continue;const xs=p.filter((v,i)=>!(i%2)),zs=p.filter((v,i)=>i%2),c=[Math.max(-420,Math.min(...xs)),Math.min(420,Math.max(...xs)),Math.max(-420,Math.min(...zs)),Math.min(420,Math.max(...zs))];if(c[0]>=c[1]||c[2]>=c[3])continue;
  const gap=t==='wood'?5.5:11,n=Math.min(220,areaOf(p)/(gap*gap*2)|0);for(let i=0,q=0;i<n*14&&q<n&&trees.length<900;i++){const x=R(c[0],c[1]),z=R(c[2],c[3]);if(!inside(p,x,z)||Math.hypot(x,z)<9||trees.some(t=>Math.abs(t[0]-x)<gap&&Math.hypot(t[0]-x,t[1]-z)<gap)||!free(x,z))continue;trees.push([x,z,R(11,19)]);q++}}
 for(let a=0;a<6.283;a+=.035){const q=R(410,520);trees.push([Math.cos(a)*q,Math.sin(a)*q,R(13,22)])}
 trees.forEach(([x,z,h])=>{const a=(x+G/2)*k,b=(z+G/2)*k,s=h*.36*k,q=g.createRadialGradient(a,b,0,a,b,s);q.addColorStop(0,'rgba(18,28,8,.5)');q.addColorStop(1,'rgba(18,28,8,0)');g.fillStyle=q;g.fillRect(a-s,b-s,2*s,2*s)});gt.needsUpdate=true;
 for(let v=0;v<4;v++)for(const near of[true,false]){const L=trees.filter((t,i)=>i%4===v&&(Math.hypot(t[0],t[1])<70)===near);if(!L.length)continue;const a=new T.InstancedMesh(tg[v],leafM,L.length),b=new T.InstancedMesh(trunkG,barkM,L.length);
  L.forEach(([x,z,h],i)=>{const w=h*R(.9,1.15);O.position.set(x,0,z);O.rotation.set(0,R(6.28),0);O.scale.set(w,h,w);O.updateMatrix();a.setMatrixAt(i,O.matrix);b.setMatrixAt(i,O.matrix);a.setColorAt(i,col.setHSL(R(.21,.27),R(.3,.5),R(.4,.56),T.SRGBColorSpace))});a.castShadow=b.castShadow=a.receiveShadow=near;a.customDepthMaterial=depthM;a.frustumCulled=b.frustumCulled=false;a.name=b.name='tree';env.add(a,b)}
 haeuser(B,r);
 for(const[w,t,p]of r)if(t==='rail'){const n=w>8?5:1;for(let i=0;i<n;i++)for(const s of[-.72,.72]){const o=(i-(n-1)/2)*4.6+s,P=[],I=[];for(let j=0;j<p.length;j+=2){const a=Math.max(0,j-2),b=Math.min(p.length-2,j+2),dx=p[b]-p[a],dz=p[b+1]-p[a+1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;P.push(p[j]+nx*(o-.07),.13,p[j+1]+nz*(o-.07),p[j]+nx*(o+.07),.13,p[j+1]+nz*(o+.07));if(j)I.push(j-2,j,j-1,j-1,j,j+1)}steelM.side=T.DoubleSide;mesh(bg(P,null,null,null,I),steelM,env,false)}}
 if(map?.tower)colonius(map.tower[0]+off[0],map.tower[1]+off[1]);
 for(const q of gPos)q[4]=r.some(l=>l[1]!=='tunnel'&&dist(l[2],q[0],q[1])<l[0]/2+.2)||B.some(b=>drin(b,q[0],q[1]))||A.some(a=>['paved','water','sand','urban'].includes(a[0])&&inside(a[1],q[0],q[1]))?0:1;
 shadow()};
const colonius=(x,z)=>{const t=new T.Group();t.position.set(x,0,z);env.add(t);const con=mat(0xb9b5ab),lite=mat(0xdedbd2,.7),glass=mat(0x34424c,.25,{metalness:.4}),c=(r1,r0,h,y,m)=>{cyl(t,m,r0,r1,h,0,y,0,40).castShadow=false},la=(a,m)=>mesh(new T.LatheGeometry(a.map(p=>new T.Vector2(...p)),40),m,t,false);
 c(21.8,21.8,6,0,mat(0xc5beb0));c(20,21.8,1.2,6,roofM);la([[7.45,0],[6.6,40],[5.7,90],[4.9,130],[4.4,165],[3.6,190],[2.5,219]],con);la([[4.5,162],[18.8,164.5],[19.5,166]],lite);
 c(20.4,19.5,2.8,166,glass);c(20.9,20.4,1.4,168.8,lite);c(21.8,20.9,2.8,170.2,glass);c(22.2,21.8,1.4,173,lite);c(22.8,22.2,2.8,174.4,glass);c(23,22.8,1.2,177.2,lite);c(9,22.6,1.2,178.4,lite);
 for(let i=0;i<16;i++){const a=i/16*6.283;tube([Math.cos(a)*21,178.6,Math.sin(a)*21],[Math.cos(a)*3.6,193,Math.sin(a)*3.6],.16,lite,t,5).castShadow=false}[196,202,208].forEach(y=>c(6.4,6.1,1,y,lite));const red=mat(0xb5402f),wh=mat(0xeae7e0);for(let i=0;i<8;i++)c(1.5-i*.13,1.6-i*.13,5.88,219+i*5.88,i%2?wh:red)};

/* ---------- Himmel und Sonne ---------- */
const sun=new T.DirectionalLight(0xffffff,1.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:260});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
const hemi=new T.HemisphereLight(0xbfd8f0,0x8f8c70,1);scene.add(hemi);
const U={sd:{value:new T.Vector3(0,1,0)},top:{value:new T.Color()},hor:{value:new T.Color()},gl:{value:new T.Color()},ng:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(1900,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform vec3 sd,top,hor,gl;uniform float ng;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+3.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.52));float s=max(dot(v,sd),0.);c+=gl*(pow(s,6.)*.22+pow(s,60.)*.35);c+=vec3(1.,.95,.85)*smoothstep(.99985,.99995,s)*3.*(1.-ng);
if(v.y>.015){vec2 q=v.xz/(v.y+.12)*1.5;float f=smoothstep(.5,.82,fb(q+vec2(4.,1.)));c=mix(c,mix(hor*1.12+gl*.12,vec3(1.),.55*(1.-ng)),f*.8*smoothstep(.015,.2,v.y)*(1.-.75*ng));vec2 st=floor(v.xz/(v.y+.3)*260.);c+=step(.9985,h(st))*ng*.7*(1.-f);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`}));scene.add(sky);
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const setSun=(date,lat,lon,cx=0,cz=0)=>{const D=Math.PI/180,d=date/864e5-10957.5,q=(357.529+.98560028*d)*D,L=(280.459+.98564736*d+1.915*Math.sin(q)+.02*Math.sin(2*q))*D,e=23.439*D,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),de=Math.asin(Math.sin(e)*Math.sin(L)),H=((280.46062+360.98564737*d+lon)%360)*D-ra,la=lat*D,se=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H),south=Math.sin(la)*Math.cos(de)*Math.cos(H)-Math.cos(la)*Math.sin(de),west=Math.cos(de)*Math.sin(H),deg=Math.asin(se)/D,v=new T.Vector3(-west,se,south).normalize();
 const day=ss(-8,9,deg),gold=ss(26,4,deg),ng=1-ss(-12,0,deg);U.sd.value.copy(v);U.top.value.copy(mix(0x040812,mix(0x2f6db4,0x3b5a8c,gold),day));U.hor.value.copy(mix(0x101a2c,mix(0xb9d4e6,0xf0b98a,gold),day));U.gl.value.copy(mix(0xfff0d0,0xff9040,gold)).multiplyScalar(.2+.8*ss(-10,2,deg));U.ng.value=ng;scene.fog.color.copy(U.hor.value).multiplyScalar(.93);
 const up=ss(-1,6,deg);if(up>0){v.y=Math.max(v.y,.06);sun.position.copy(v).multiplyScalar(130);sun.color.copy(mix(0xfff3df,0xff9c55,gold));sun.intensity=1.55*up}else{sun.position.set(60,90,55);sun.color.set(0x8fa8d8);sun.intensity=.16}
 sun.target.position.set(cx,0,cz);sun.position.x+=cx;sun.position.z+=cz;hemi.intensity=.1+.5*day+.16*sn.value*(1-day);hemi.color.copy(mix(0x5a74a8,mix(0xc4dcf4,0xdcc3b8,gold),day));
 const on=1-ss(-3,7,deg);xmasL.emissiveIntensity=.75+3.2*on;skinM.emissive.copy(mix(0xffe2b0,0xffa94e,on));skinM.emissiveIntensity=.36*on+.13*day;pvcW.emissive.copy(mix(0xffffff,0xffb765,on));pvcW.emissiveIntensity=.38*on+.1*day;cotM.emissive.copy(mix(0xffe9c4,0xffa94e,on));cotM.emissiveIntensity=.36*on+.09*day;for(const m of Object.values(FARBE))for(const[a,b]of m)if(b.userData.e){b.emissive.copy(a.emissive);b.emissiveIntensity=a.emissiveIntensity*b.userData.e}seamM.emissive.set(0x8a5a28);seamM.emissiveIntensity=.22*on;for(const m of Object.values(hausM))if(m.userData.licht)m.emissiveIntensity=.85*on;bulbM.emissiveIntensity=3*on;lampM.emissiveIntensity=2.5*on;for(const l of lamps)l.intensity=1.6*on;shadow();return deg};

/* ---------- Materialien ---------- */
const[fc,f2]=cnv(256);f2.fillStyle='#d3c4ae';f2.fillRect(0,0,256,256);for(let i=0;i<256;i+=2){f2.fillStyle=`rgba(90,70,30,${R(.01,.07)})`;f2.fillRect(i,0,1,256);f2.fillStyle=`rgba(255,245,215,${R(.01,.07)})`;f2.fillRect(0,i,256,1)}for(let i=0;i<60;i++){f2.fillStyle=`rgba(${R()<.5?'110,85,40':'255,240,205'},.02)`;f2.beginPath();f2.arc(R(256),R(256),R(8,34),0,7);f2.fill()}
const cloth=tex(fc),skinM=new T.MeshStandardMaterial({map:cloth,emissiveMap:cloth,emissive:0xffc070,emissiveIntensity:0,side:T.DoubleSide,roughness:.95}),seamM=mat(0xb5a68e,.95,{side:T.DoubleSide}),greyM=mat(0x77736b,.7,{side:T.DoubleSide}),alu=mat(0xc3c8cb,.4,{metalness:.15}),knot=mat(0x8f979c,.45,{metalness:.15}),rope=mat(0xe6ddc4),wd=mat(0xa9713f,.8),wd2=mat(0x8a5a2c,.8),steel=mat(0xb4babd,.35,{metalness:.3}),dark=mat(0x2f3336,.7),white=mat(0xf0eee8,.6),blue=mat(0x2c62a8,.6),red=mat(0xb93322,.6),green=mat(0x3f6e3a,.7),orange=mat(0xd9762b,.6),plate=mat(0x747d82,.8),plate2=mat(0x7d8181,.8),pvc=mat(0xe9ecec,.5,{transparent:true,opacity:.88}),bulbM=new T.MeshStandardMaterial({color:0xfff2dc,emissive:0xffc880,emissiveIntensity:0}),lampM=bulbM.clone(),custom=mat(0x5f86a8,.8,{transparent:true,opacity:.75});
const[mc,m2]=cnv(64);m2.strokeStyle='#8d9598';m2.lineWidth=3;m2.strokeRect(0,0,64,64);const wireT=tex(mc);const wire=new T.MeshStandardMaterial({map:wireT,transparent:true,alphaTest:.25,side:T.DoubleSide,roughness:.6});
const lamps=[];

/* ---------- Gerüstzelt ---------- */
const surf=(f,nu,nv,uv,m,p)=>{const P=[],Uv=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){P.push(...f(i/nu,j/nv));Uv.push(...uv(i/nu,j/nv));if(i<nu&&j<nv){const a=j*(nu+1)+i;I.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}}return mesh(bg(P,null,null,Uv,I),m,p)};
/* Nach Lanco-Stückliste und Herstellerfotos: Felder zu 2 m (SG 20: 2,5 m), je Bogen 2 Stützen und 2 Dachstangen (2,44 m), dazwischen First- und
   Traufstangen. Aus Dachstange und Firsthöhe folgt die schräge Seitenwand: Die Traufe liegt je Meter Höhe 0,325 m weiter innen als der Boden. */
const netM=new T.MeshStandardMaterial({color:0x2b2822,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}),barM=mat(0xe9e4d8,.8,{side:T.DoubleSide});
const tentCache={};
const tentParts=(W,L,E,F,n,win)=>{const key=[W,L,E,F,n,win].join();if(tentCache[key])return tentCache[key];
 const skin=new T.Group(),back=new T.Group(),open=new T.Group(),shut=new T.Group(),fr=new T.Group(),guy=new T.Group(),hb=W/2,ht=hb-.325*E,bay=L/n,id=(u,v)=>[u,v],zf=z=>Math.abs(Math.sin((z+L/2)/bay*Math.PI));
 /* Punkt auf der Seitenwand bzw. dem Dach, o = Abstand nach außen */
 const side=(q,z,y,o=0)=>[q*(hb-(hb-ht)*y/E-.028*zf(z)*Math.sin(Math.PI*Math.min(1,y/E))+o),y,z],sl=Math.hypot(ht,F-E),nx=(F-E)/sl,ny=ht/sl;
 const roof=(q,z,v,o=0)=>{const d=.03*zf(z)*Math.sin(v*Math.PI)-o;return[q*(ht*(1-v)-nx*d),E+(F-E)*v-ny*d,z]};
 const wall=(q,z0,z1,y0,y1,m=skinM,o=0,nu=8,nv=6)=>surf((u,v)=>side(q,z0+(z1-z0)*u,y0+(y1-y0)*v,o),nu,nv,(u,v)=>[z0+(z1-z0)*u,y0+(y1-y0)*v],m,skin);
 const BH=.22,FL=.22,wy=E-.72;
 for(const q of[-1,1]){for(let i=0;i<n;i++){const z1=L/2-i*bay,z0=z1-bay,c=(z0+z1)/2;
   if(win&&i%2===0){const a=c-.3,b=c+.3,y1=wy+.4;wall(q,z0,a,0,E);wall(q,b,z1,0,E);wall(q,a,b,0,wy);wall(q,a,b,y1,E,skinM,0,8,3);wall(q,a,b,wy,y1,netM,0,4,2).castShadow=false;
    wall(q,a,b,wy+.185,wy+.215,barM,.006,4,1);wall(q,c-.015,c+.015,wy,y1,barM,.006,1,2);for(const[e,f2,g,h]of[[a-.03,b+.03,wy-.03,wy],[a-.03,b+.03,y1,y1+.03],[a-.03,a,wy,y1],[b,b+.03,wy,y1]])wall(q,e,f2,g,h,seamM,.006,3,1);
    const p=side(q,c,y1+.07,.035);tube([p[0],p[1],a-.06],[p[0],p[1],b+.06],.036,skinM,skin,10);for(const e of[a+.04,b-.04])tube([p[0],p[1],e-.012],[p[0],p[1],e+.012],.04,seamM,skin,10)}
   else{wall(q,z0,z1,0,E,skinM,0,12,8);if(win){const a=c-.28,b=c+.28,y0=wy-.12,y1=wy+.45;for(const[e,f2,g,h]of[[a,b,y0,y0+.015],[a,b,y1-.015,y1],[a,a+.015,y0,y1],[b-.015,b,y0,y1]])wall(q,e,f2,g,h,seamM,.005,3,1)}}
   surf((u,v)=>roof(q,z0+(z1-z0)*u,v),12,10,(u,v)=>[z0+(z1-z0)*u,v*sl],skinM,skin)}
  for(let i=0;i<=n;i++){const z=-L/2+i*bay,k=.018,za=Math.max(-L/2,z-k),zb=Math.min(L/2,z+k);wall(q,za,zb,BH,E,seamM,.004,1,2);surf((u,v)=>roof(q,za+(zb-za)*u,v,.005),1,2,id,seamM,skin)}
  wall(q,-L/2,L/2,E-.03,E,seamM,.004,n*4,1);surf((u,v)=>roof(q,(u-.5)*L,.96+.04*v,.005),n*4,1,id,seamM,skin);
  wall(q,-L/2,L/2,0,BH,greyM,.007,n*4,1);surf((u,v)=>[q*(hb+.007+v*FL),.012+.03*(1-v)*(1-v),(u-.5)*(L+v*2*FL)],n*4,3,id,greyM,skin)}
 /* Giebel vorn: Schlitz bis kurz unter den First, offen seitlich gerafft und angebunden */
 const xo=y=>y<=E?hb-(hb-ht)*y/E:ht*(F-y)/(F-E),top=F-.24,xi=(y,o)=>!o||y>=top?0:y>.95?.78*Math.pow((top-y)/(top-.95),.85):.78+.14*(.95-y)/.95;
 for(const[g,o]of[[open,1],[shut,0]])for(const q of[-1,1]){const pt=(u,y,d=0)=>{const a=xi(y,o),b=xo(y),x=a+(b-a)*u;return[q*x,y,L/2+d+(o?(.05+.045*Math.sin(u*34+y*1.5))*Math.exp(-u*5)*Math.min(1,a*1.6)*(y>.95?1:.8):.006*Math.sin(u*9+y*3)*Math.sin(u*Math.PI))]};
  for(const[y0,y1,k]of[[0,.95,8],[.95,E,8],[E,F-.0001,10]])surf((u,v)=>pt(u,y0+(y1-y0)*v),30,k,(u,v)=>[u*2,y0+(y1-y0)*v],skinM,g);
  surf((u,v)=>pt(u,v*BH,.008),24,2,id,greyM,g);surf((u,v)=>{const p=pt(u,0,.008);return[p[0]+q*(u===1?v*FL:0),.012+.03*(1-v)*(1-v),p[2]+v*FL]},24,3,id,greyM,g);
  if(o){const p=pt(0,.95,.05);tube([p[0],.93,p[2]-.05],[p[0]+q*.16,.97,p[2]-.02],.012,seamM,g,6)}}
 for(let i=0;i<9;i++)tube([-.045,.3+i*(top-.4)/8,L/2+.02],[.045,.3+i*(top-.4)/8,L/2+.02],.01,wd2,shut,6);
 /* Giebel hinten mit Fenster; mit Tür 2 tritt der gedrehte Vordergiebel an seine Stelle */
 {const p=new T.Shape([[-hb,0],[hb,0],[ht,E],[0,F],[-ht,E]].map(q=>new T.Vector2(...q))),h=new T.Path(),y=wy;h.moveTo(-.3,y);h.lineTo(.3,y);h.lineTo(.3,y+.4);h.lineTo(-.3,y+.4);p.holes.push(h);mesh(new T.ShapeGeometry(p),skinM,back).position.z=-L/2;const w=mesh(new T.PlaneGeometry(.6,.4),netM,back,false);w.position.set(0,y+.2,-L/2);
  for(const[a,b,x,yy]of[[.6,.03,0,y+.2],[.03,.4,0,y+.2]])mesh(new T.BoxGeometry(a,b,.008),barM,back).position.set(x,yy,-L/2-.006);for(const[a,b,x,yy]of[[.66,.03,0,y-.015],[.66,.03,0,y+.415],[.03,.4,-.315,y+.2],[.03,.4,.315,y+.2]])mesh(new T.BoxGeometry(a,b,.006),seamM,back).position.set(x,yy,-L/2-.004);tube([-.36,y+.47,-L/2-.035],[.36,y+.47,-L/2-.035],.036,skinM,back,10);
  surf((u,v)=>[(u*2-1)*(hb-(hb-ht)*v*BH/E),v*BH,-L/2-.007],4,1,id,greyM,back);surf((u,v)=>[(u*2-1)*(hb+v*FL),.012+.03*(1-v)*(1-v),-L/2-.007-v*FL],4,3,id,greyM,back)}
 /* Gerüst */
 const R4=.02,ex=ht-.035,ey=E-.03,fy=F-.045,bx=hb-.05,ld=Math.hypot(bx-ex,ey),rl=Math.hypot(ex,fy-ey);
 for(let i=0;i<=n;i++){const z=-L/2+i*bay+(i===0?.04:i===n?-.04:0);for(const q of[-1,1]){tube([q*bx,0,z],[q*ex,ey,z],R4,alu,fr);tube([q*ex,ey,z],[0,fy,z],R4,alu,fr);cyl(fr,knot,.08,.08,.012,q*(bx-.02),.012,z,14);const a=.15/ld,b=.15/rl;tube([q*(ex+(bx-ex)*a),ey*(1-a),z],[q*ex,ey,z],.028,knot,fr);tube([q*ex,ey,z],[q*ex*(1-b),ey+(fy-ey)*b,z],.028,knot,fr);tube([0,fy,z],[q*ex*b,fy-(fy-ey)*b,z],.028,knot,fr)}
  for(const[x,y]of[[-ex,ey],[ex,ey],[0,fy]]){if(i<n)tube([x,y,z],[x,y,z+.14],.028,knot,fr);if(i)tube([x,y,z-.14],[x,y,z],.028,knot,fr)}}
 for(const[x,y]of[[-ex,ey],[ex,ey],[0,fy]])tube([x,y,-L/2+.04],[x,y,L/2-.04],R4,alu,fr);
 const peg=(x,z)=>tube([x,-.03,z],[x,.06,z],.011,steel,fr,5);for(const q of[-1,1]){const k=Math.round(L);for(let i=0;i<=k;i++)peg(q*(hb+FL-.03),-L/2+i*L/k);peg(q*hb*.4,-L/2-FL+.03)}for(const q of[-1,1])peg(q*hb*.55,L/2+FL-.03);
 for(const q of[-1,1])for(let i=0;i<=n;i++){const z=-L/2+i*bay,e=z+(i===0?-.8:i===n?.8:0);tube([q*ht,E,z],[q*(hb+1.1),.04,e],.005,rope,guy,4);tube([q*(hb+1.05),-.02,e],[q*(hb+1.16),.14,e],.011,steel,guy,5)}
 const lb=mesh(new T.SphereGeometry(.06,12,8),bulbM,fr,false);lb.position.y=fy-.3;tube([0,fy-.25,0],[0,fy,0],.006,dark,fr,4);
 for(const q of[skin,back,open,shut,fr,guy])q.traverse(o=>{if(o.geometry)o.geometry.userData.keep=1});return tentCache[key]={skin,back,open,shut,fr,guy}};
const tent=(E,F,n)=>(p,it)=>{const t=tentParts(it.w,it.l,E,F,n,it.win!==false),g=t.skin.clone();g.add((it.open===false?t.shut:t.open).clone());if(it.d2){const b=(it.d2==='auf'?t.open:t.shut).clone();b.rotation.y=Math.PI;g.add(b)}else g.add(t.back.clone());if(it.guy)g.add(t.guy.clone());g.name='skin';p.add(g,t.fr.clone())};

/* ---------- Partyzelt (stabilezelte.de, 4 m breit, Felder zu 2 m, Rohr 38 mm) ---------- */
const pvcW=new T.MeshStandardMaterial({color:0xf1f1ee,emissive:0xffffff,emissiveIntensity:.06,side:T.DoubleSide,roughness:.6}),pvcS=mat(0xdadbd8,.7,{side:T.DoubleSide}),pipe=mat(0xa9adb0,.45,{metalness:.15}),clearM=new T.MeshStandardMaterial({color:0xcfdde4,transparent:true,opacity:.35,roughness:.15,side:T.DoubleSide,depthWrite:false});
const party=(p,it)=>{const W=it.w,L=it.l,E=2,F=3.1,hb=W/2,n=Math.max(1,Math.round(L/2)),bay=L/n,id=(u,v)=>[u,v],sk=new T.Group();sk.name='skin';p.add(sk);const sl=Math.hypot(hb,F-E),nx=(F-E)/sl,ny=hb/sl,ov=.05,zf=z=>Math.abs(Math.sin((z+L/2)/bay*Math.PI)),S=(f,a,b,m=pvcW)=>surf(f,a,b,id,m,sk);
 for(const q of[-1,1]){S((u,v)=>{const z=(u-.5)*(L+2*ov),d=.035*zf(Math.max(-L/2,Math.min(L/2,z)))*Math.sin(v*Math.PI)-.03;return[q*((hb+.02)*(1-v)-nx*d),E+(F-E)*v-ny*d,z]},n*12,10);
  S((u,v)=>[q*(hb+.055+.01*Math.sin(u*n*19)*v),E+.035-.24*v-.02*Math.abs(Math.sin(u*n*Math.PI))*v,(u-.5)*(L+2*ov)],n*12,3);
  for(const g of[-1,1])S((u,v)=>[q*(hb+.04)*(1-u),E+.03+(F-E)*u-.17*v,g*(L/2+ov+.005+.008*Math.sin(u*14)*v)],12,2);
  for(let i=0;i<=n;i++)S((u,v)=>{const z=Math.max(-L/2,Math.min(L/2,-L/2+i*bay))+(u-.5)*.04;return[q*((hb+.02)*(1-v)+nx*.034),E+(F-E)*v+ny*.034,z]},1,2,pvcS)}
 /* Seitenwände, je Feld eine Bahn mit Fenster 1,40 × 1,30 m */
 for(const[q,off]of[[-1,it.wl===false],[1,it.wr===false]]){if(off){for(const g of[-1,1])S((u,v)=>[q*(hb+.01+.02*Math.sin(u*25)),v*E,g*(L/2-.02-u*.16)],10,3);continue}
  const X=(z,y,o=0)=>[q*(hb-.012*zf(z)*Math.sin(y/E*Math.PI)+o),y,z],R0=(a,b,c,d,m=pvcW,o=0)=>S((u,v)=>X(a+(b-a)*u,c+(d-c)*v,o),6,4,m);
  for(let i=0;i<n;i++){if(HELF.wandAus(it,q<0?'l':'r',i))continue;const a=-L/2+i*bay,b=a+bay,c=(a+b)/2;if(it.win===false)R0(a,b,.01,E);else{const w0=c-.7,w1=c+.7,y0=.52,y1=1.82;R0(a,w0,.01,E);R0(w1,b,.01,E);R0(w0,w1,.01,y0);R0(w0,w1,y1,E);R0(w0,w1,y0,y1,clearM).castShadow=false;for(const y of[y0+.43,y0+.87])R0(w0,w1,y-.03,y+.03,pvcW,.003);for(const z of[c-.24,c+.24])R0(z-.03,z+.03,y0,y1,pvcW,.003)}R0(a-.012,a+.012,.01,E,pvcS,.004)}}
 /* Giebel: vorn Tür 2,80 m, hinten 1,20 m */
 const top=x=>E+(F-E)*(1-Math.abs(x)/hb);
 for(const[g,dw,o,weg]of[[1,1.4,it.open!==false,it.g1===false],[-1,.6,it.d2==='auf',it.d2==='weg']])for(const q of[-1,1]){const z=g*(L/2);if(weg){S((u,v)=>[q*(hb-.01-u*.17*(1-.3*Math.exp(-((v-.55)**2)*40))),.01+E*.99*v,z+g*.02*Math.sin(u*22)],10,8);continue}S((u,v)=>{const x=dw+(hb-dw)*u;return[q*x,.01+(E-.01)*v,z]},4,4);S((u,v)=>{const x=hb*u;return[q*x,E-.02+(top(x)-E+.02)*v,z]},8,4);
  if(o){S((u,v)=>[q*(dw-.02-u*.2*(1-.35*Math.exp(-((v-.5)**2)*40))),.01+E*.99*v,z+g*(.03+.035*Math.sin(u*28))],20,8)}else{S((u,v)=>[q*dw*u,.01+(E-.01)*v,z+g*(.004+.01*Math.sin(u*7+v*2)*Math.sin(u*Math.PI))],10,5);if(q>0)S((u,v)=>[(u-.5)*.05,.01+(E-.01)*v,z+g*.012],1,1,pvcS)}}
 for(let i=0;i<=n;i++){const z=-L/2+i*bay+(i===0?.04:i===n?-.04:0),e=hb-.035,f=F-.03;for(const q of[-1,1]){tube([q*e,0,z],[q*e,E-.02,z],.019,pipe,p);tube([q*e,E-.02,z],[0,f,z],.019,pipe,p);cyl(p,pipe,.05,.05,.01,q*e,0,z,10);tube([q*e,E-.17,z],[q*e,E,z],.024,pipe,p);tube([q*e,E-.02,z],[q*e*.92,E-.02+(f-E)*.08,z],.024,pipe,p)}}
 for(const[x,y]of[[-hb+.035,E-.02],[hb-.035,E-.02],[0,F-.03]])tube([x,y,-L/2+.04],[x,y,L/2-.04],.019,pipe,p);const b=mesh(new T.SphereGeometry(.05,10,8),bulbM,p,false);b.position.y=F-.3;tube([0,F-.25,0],[0,F-.03,0],.006,dark,p,4)};

/* ---------- Hauszelt Tortuga Thurgau (2,50 × 4,00 m, First 2,00 m, Wand 0,70 m, 3 Aufstellstäbe) ---------- */
const cotM=new T.MeshStandardMaterial({color:0xefeadb,emissive:0xffe9c4,emissiveIntensity:.05,side:T.DoubleSide,roughness:.95}),cotS=mat(0xcfc8b4,.9,{side:T.DoubleSide}),tubM=mat(0x8b8e86,.75,{side:T.DoubleSide}),bandM=mat(0x566069,.8,{side:T.DoubleSide}),woodM=mat(0xc0702c,.6);
const haus=(p,it)=>{const W=it.w,L=it.l,E=.7,F=it.h,hb=W/2,k=(F-E)/hb,sk=new T.Group();sk.name='skin';p.add(sk);const id=(u,v)=>[u,v],S=(f,a,b,m=cotM)=>surf(f,a,b,id,m,sk),ov=.15,zo=.1,sg=z=>Math.abs(Math.sin((Math.max(-L/2,Math.min(L/2,z))+L/2)/L*2*Math.PI));
 for(const q of[-1,1]){S((u,v)=>{const z=(u-.5)*(L+2*zo),x=(hb+ov)*(1-v),d=.05*sg(z)*Math.sin(Math.min(1,v*1.05)*Math.PI)*(1-v**4);return[q*(x-d*.6),F-x*k-d*.7+(v===0?-.015*Math.abs(Math.cos(u*4*Math.PI)):0),z]},32,14);
  S((u,v)=>[q*(hb-.02*Math.sin(u*Math.PI*8)**2*Math.sin(v*Math.PI)),.02+v*(E-.075),(u-.5)*L],32,4);S((u,v)=>[q*(hb+.006),v*.11,(u-.5)*L],8,1,bandM);S((u,v)=>[q*((hb+ov)*.42+u*.012+.004),F-(hb+ov)*.42*k+.012-u*.012*k,(v-.5)*L],1,10,cotS);
  for(const z of[-L*.3,L*.3])S((u,v)=>[q*(hb+.008),.3+v*.2,z+(u-.5)*.26],1,1,netM).castShadow=false;
  for(let i=0;i<5;i++){const z=(i/4-.5)*(L+.1),a=[q*(hb+ov),F-(hb+ov)*k,z],b=[q*(hb+ov+.55),.02,z*1.06];tube(a,b,.004,rope,p,4);tube([q*(hb+ov+.53),-.02,b[2]],[q*(hb+ov+.6),.1,b[2]],.008,steel,p,5);const m=box(p,wd,.014,.1,.025,(a[0]+b[0]*2)/3,(a[1]+b[1]*2)/3-.05,(a[2]+b[2]*2)/3);m.rotation.z=q*.7}}
 const xo=y=>y<=E?hb:(F-y)/k;
 for(const[g,o]of[[1,it.open!==false],[-1,it.d2==='auf']])for(const q of[-1,1]){const P=(u,y,d=0)=>{const b=xo(y),a=o?b*(.84-.12*Math.exp(-((y-.55)**2)*8)):0,x=a+(b-a)*u;return[q*x,y,g*(L/2+d+(o?.05*(1+Math.sin(u*22+y*2))*Math.min(1,b*1.4)*(1-u*.8):.008*Math.sin(u*8+y*4)*Math.sin(u*Math.PI)))]};
  for(const[a,b,c]of[[.02,E,5],[E,F-.03,10]])S((u,v)=>P(u,a+(b-a)*v),18,c);S((u,v)=>P(u,v*.11,.006),18,1,bandM);if(!o&&q>0){S((u,v)=>{const y=.05+v*(F-.25);return[(u-.5)*.09,y,g*(L/2+.012)]},1,6,cotS);for(let i=0;i<6;i++)tube([-.03,.2+i*.26,g*(L/2+.022)],[.03,.2+i*.26,g*(L/2+.022)],.008,wd2,sk,6)}}
 for(const z of[-L/2+.05,0,L/2-.05]){tube([0,0,z],[0,F-.02,z],.0125,alu,p);tube([0,F-.03,z],[0,F+.05,z],.012,woodM,p,8);const s=mesh(new T.SphereGeometry(.024,10,8),woodM,p);s.position.set(0,F+.065,z)}tube([0,F-.035,-L/2+.03],[0,F-.035,L/2-.03],.014,alu,p);
 for(const g of[-1,1]){tube([0,F-.03,g*(L/2+zo)],[0,.02,g*(L/2+1.5)],.004,rope,p,4);tube([0,-.02,g*(L/2+1.48)],[0,.1,g*(L/2+1.56)],.008,steel,p,5)}const b=mesh(new T.SphereGeometry(.04,10,8),bulbM,p,false);b.position.set(.12,F-.3,0)};

/* ---------- Planenfarben: Weiß und Oliv als Ersatz für die Stoffe der Zelte ---------- */
const stoff=(base,s)=>{const[c,x]=cnv(256);x.fillStyle=base;x.fillRect(0,0,256,256);for(let i=0;i<256;i+=2){x.fillStyle=`rgba(0,0,0,${R(0,s)})`;x.fillRect(i,0,1,256);x.fillStyle=`rgba(255,255,255,${R(0,s)})`;x.fillRect(0,i,256,1)}return tex(c)};
const plane=(src,o,e)=>{const m=src.clone();if(m.map){m.map=m.emissiveMap=stoff(o,.06);m.color.set(0xffffff)}else m.color.set(o);m.userData.e=e;return m};
const pavM=white.clone(),strM=plane(pavM,'#d6c29c',0);strM.side=T.DoubleSide;
const FARBE={weiss:new Map([[strM,plane(strM,'#efede7',0)],[skinM,plane(skinM,'#eeece6',1)],[seamM,mat(0xd3d1c9,.95,{side:T.DoubleSide})]]),
 oliv:new Map([[skinM,plane(skinM,'#6f7052',.5)],[seamM,mat(0x5a5b42,.95,{side:T.DoubleSide})],[pvcW,plane(pvcW,'#6c6f4c',.12)],[pvcS,mat(0x585a42,.7,{side:T.DoubleSide})],[cotM,plane(cotM,'#6f704c',.2)],[cotS,mat(0x5c5d42,.9,{side:T.DoubleSide})],[pavM,plane(pavM,'#6c6f50',0)],[strM,plane(strM,'#6c6f50',0)]])};pavM.side=T.DoubleSide;FARBE.oliv.get(pavM).side=T.DoubleSide;
/* Stretchzelt: dehnbare Plane über Innenstangen, am Rand an Holzstangen gehalten und mit Gurten abgespannt, Seiten offen.
   Die Stangen richten sich nach der Größe: am Rand etwa alle 5 m, innen etwa alle 7 m */
const stretch=(p,it)=>{const W=it.w,L=it.l,F=it.h,E=Math.min(2.4,F*.75),bx=Math.max(1,Math.round(W/5)),bz=Math.max(1,Math.round(L/5)),fein=n=>n*Math.max(2,Math.min(16,Math.round(120/n))),nu=fein(bx),nv=fein(bz),sk=new T.Group();sk.name='skin';p.add(sk);
 const sag=Math.min(.32,E*.14),zug=Math.min(.3,W*.04,L*.04),bo=(n,t)=>Math.abs(Math.sin(t*n*Math.PI)),px=Math.max(1,Math.round(W/9)),pz=Math.max(1,Math.round(L/7)),S=[];for(let i=0;i<px;i++)for(let k=0;k<pz;k++)S.push([Math.round((i+.5)/px*nu)/nu,Math.round((k+.5)/pz*nv)/nv]);
 /* 1 an der Innenstange, 0 am Rand */
 const nah=(u,v,[a,b])=>{const x=u<a?(a-u)/a:(u-a)/(1-a),z=v<b?(b-v)/b:(v-b)/(1-b);return Math.max(0,1-Math.pow(x**3+z**3,1/3))**1.25};
 const f=(u,v)=>{const a=bo(bx,u),b=bo(bz,v),ru=Math.abs(2*u-1),rv=Math.abs(2*v-1),t=Math.min(1,Math.pow(S.reduce((s,q)=>s+nah(u,v,q)**5,0),.2));return[(u-.5)*(W-2*zug*b*ru),E-sag*(a*rv**5+b*ru**5)+(F-E)*t,(.5-v)*(L-2*zug*a*rv)]};
 surf(f,nu,nv,(u,v)=>[u*W/2,v*L/2],strM,sk);
 for(const[u,v]of S){const[x,y,z]=f(u,v);cyl(p,wd,.045,.04,y-.03,x,0,z,10)}
 const rand=(x,z,a,b)=>{const n=Math.hypot(a,b),q=a/n,r=b/n,sx=x+q*.14,sz=z+r*.14;cyl(p,wd,.05,.045,E+.45,sx,0,sz,10);tube([x,E-.01,z],[sx,E+.12,sz],.012,rope,p,5);tube([sx,E+.1,sz],[x+q*1.9,.04,z+r*1.9],.022,gurtM,p,4);tube([x+q*1.86,-.05,z+r*1.86],[x+q*1.95,.16,z+r*1.95],.014,steel,p,6)};
 for(let i=0;i<=bx;i++)for(const s of[-1,1])rand((i/bx-.5)*W,s*L/2,i===0?-1:i===bx?1:0,s);
 for(let k=1;k<bz;k++)for(const s of[-1,1])rand(s*W/2,(k/bz-.5)*L,s,0)};
const gurtM=mat(0xf1f1ee,.8);
const faerben=(p,f)=>{const m=FARBE[f];if(m)p.traverse(o=>{if(o.isMesh&&m.has(o.material))o.material=m.get(o.material)})};

/* ---------- Bierzeltmöbel: Klappgestell je Seite aus zwei Beinen, Querrohr und Strebe ---------- */
const bierM=mat(0xc98a3a,.45),bierK=mat(0x9c6526,.6);
const klapp=(p,z0,w,h,x)=>{const q=Math.sign(x);for(const s of[-1,1])tube([x,0,z0+s*w],[x,h,z0+s*w],.013,green,p,6);for(const y of[.09,h*.62])tube([x,y,z0-w],[x,y,z0+w],.011,green,p,6);tube([x,h*.62,z0],[x-q*h*.42,h-.01,z0],.01,green,p,6);box(p,wd2,.05,.03,w*2+.06,x,h-.03,z0)};
const platte=(p,z0,w,h)=>{box(p,bierM,2.2,.026,w,0,h-.026,z0);for(const s of[-1,1]){box(p,bierK,2.2,.02,.006,0,h-.023,z0+s*(w/2+.001));box(p,green,.05,.03,w*.5,s*1.09,h-.031,z0)}};
const biertisch=(p,w,z=0)=>{platte(p,z,w,.77);for(const x of[-.78,.78])klapp(p,z,w/2-.06,.745,x)},bierbank=(p,z=0)=>{platte(p,z,.25,.47);for(const x of[-.78,.78])klapp(p,z,.095,.445,x)};

/* ---------- Nutzung von Biertischen, Bänken und Regalen: d = Tiefe der Fläche, Ursprung auf der Platte ---------- */
const auf=(p,y,z,f)=>{const g=new T.Group();g.position.set(0,y,z);p.add(g);f(g);return g};
const doseM=mat(0xc9281f,.45),deckM=mat(0x1c1c1e,.5),bandW=mat(0xe9ddc0,.9),wanneD=mat(0x33383e,.6,{side:T.DoubleSide}),wasserM=mat(0x7f9aa3,.12,{transparent:true,opacity:.75}),silberM=mat(0xc2c6c9,.32,{metalness:.35}),blechM=mat(0xb9bec1,.28,{metalness:.4}),gruenM=mat(0x2f8f45,.6),emailM=mat(0x1d1e20,.38,{side:T.DoubleSide}),rotM=mat(0xb5232b,.45);
const dosen=(p,d)=>{const r=d>.4?2:1;for(let j=0;j<r;j++)for(let i=0;i<13;i++){const x=(i-6)*.158,z=r>1?(j?.12:-.12):0;box(p,doseM,.13,.2,.13,x,0,z);cyl(p,doseM,.058,.05,.02,x,.2,z,12);cyl(p,deckM,.058,.058,.035,x,.215,z,14);box(p,bandW,.085,.03,.002,x,.115,z+.066)}};
const wanne=(p,x,z,a,b,h,wanneM=wanneD,leer)=>{const s=[[1,0],[0,1],[-1,0],[0,-1]],k=.84;for(const[u,w]of s){surf((i,j)=>{const q=k+(1-k)*j,t=(i*2-1);return[x+(u?u*a/2:t*a/2)*q,.012+j*h,z+(w?w*b/2:t*b/2)*q]},1,1,(i,j)=>[i,j],wanneM,p);box(p,wanneM,u?.035:a+.04,.025,w?.035:b+.04,x+u*a/2,h-.008,z+w*b/2)}box(p,wanneM,a*k,.014,b*k,x,0,z);if(!leer)box(p,wasserM,a*.93,.004,b*.93,x,h*.62,z).castShadow=false};
/* Gusskocher: Brennerring mit Flammrippen, drei Stützen mit X-Strebe, Mischrohr mit Luftregler und Ventil nach vorn */
const gussM=mat(0x25292d,.6),messM=mat(0xb99a4a,.35,{metalness:.4});
const brenner=(p,x)=>auf(p,0,-.05,g=>{g.position.x=x;const y=.035;const ring=(r0,r1,a,b)=>mesh(new T.LatheGeometry([[r0,a],[r1,a],[r1,b],[r0,b],[r0,a]].map(q=>new T.Vector2(...q)),36),gussM,g);ring(.052,.112,y,y+.045);ring(.05,.104,y+.045,y+.055);
 for(let i=0;i<20;i++){const a=i/20*6.283,P=(r,t)=>[Math.sin(a+t)*r,y+.061,Math.cos(a+t)*r];tube(P(.06,0),P(.082,.16),.0045,gussM,g,5);tube(P(.082,.16),P(.106,.42),.0045,gussM,g,5)}
 for(let i=0;i<3;i++){const a=i*2.0944+1.047,s=(u,h)=>[Math.sin(a)*u,h,Math.cos(a)*u],B=(q,w,r=.0075)=>tube(q,w,r,gussM,g,6);B(s(.108,.02),s(.108,.1),.01);B(s(.095,.128),s(.205,.15),.01);B(s(.108,.1),s(.095,.128),.01);B(s(.205,.15),s(.115,.05));B(s(.112,.105),s(.215,.012));B(s(.12,.014),s(.225,.01),.009);cyl(g,gussM,.013,.013,.014,Math.sin(a)*.215,0,Math.cos(a)*.215,10)}
 tube([0,y+.022,.1],[0,y+.022,.27],.02,gussM,g,14);tube([0,y+.022,.225],[0,y+.022,.262],.025,silberM,g,18);for(const z of[.14,.175])cyl(g,gussM,.008,.008,.016,0,y+.038,z,8);tube([0,y+.022,.27],[0,y+.022,.3],.007,messM,g,8);tube([0,y+.022,.285],[-.035,y+.012,.297],.005,messM,g,8);tube([0,y+.022,.3],[0,y+.022,.32],.016,messM,g,14)});
/* Euroboxen 60 × 40 cm: geschlossen grau oder als Gitterkiste */
const boxG=mat(0x9ba1a4,.6),boxD=mat(0x7f8588,.7),gitG=mat(0x3f7d3c,.6),gitGd=mat(0x2a5628,.8),gitR=mat(0xc23a28,.55),gitRd=mat(0x8c2618,.8);
const eurobox=(p,x,y,z,h,m,d,gitter)=>{box(p,m,.57,h-.03,.37,x,y,z);box(p,m,.6,.03,.4,x,y+h-.05,z);box(p,gitter?d:m,.585,.02,.385,x,y+h-.02,z);for(const q of[-1,1]){for(const u of gitter?[-.18,0,.18]:[0])box(p,d,gitter?.15:.42,h*.5,.004,x+u,y+h*.18,z+q*.186);if(!gitter)for(const u of[-.25,.25])box(p,m,.012,h-.06,.012,x+u,y+.01,z+q*.19);box(p,d,.004,.035,.13,x+q*.301,y+h*.62,z)}};
const boxen=(p,e,frei=.42)=>{const A=[[boxG,boxD,0,.32],[gitG,gitGd,1,.24],[boxG,boxD,0,.22],[gitR,gitRd,1,.2],[gitG,gitGd,1,.32]];for(const[i,x]of(e?[-.65,0,.65]:[-.32,.32]).entries()){const[m,d,g,h]=A[(e*2+i)%A.length],H=Math.min(h,frei);eurobox(p,x,0,0,H,m,d,g);if(!e&&frei-H>=.2)eurobox(p,x,H,0,.22,A[(i+2)%5][0],A[(i+2)%5][1],A[(i+2)%5][2])}};
/* Beladene Europalette: je Lage 4 Kisten zu 60 × 40 cm; grün = Gemüsekisten, oberste Lage gefüllt */
const LADUNG={mat:['Materialboxen',.32],gem:['grüne Gemüsekisten',.24],mix:['Materialboxen und Gemüsekisten'],s25:['Trockenwaren in 25-kg-Säcken',.14]},gemM=[mat(0xe07b25,.7),mat(0x8fae4a,.8),mat(0x7a3f66,.6),mat(0xd8c9a0,.8)];
const lagen=it=>{const n=Math.min(6,Math.max(1,it.lg||3)),m=Math.ceil(n/2);return LADUNG[it.la]?Array.from({length:n},(_,k)=>it.la==='mix'?(k<m?'mat':'gem'):it.la):[]};
const palH=it=>.144+lagen(it).reduce((s,k)=>s+LADUNG[k][1],0);
/* Gefüllter Sack: Quader, zu den Rändern hin flacher */
const sackP=mat(0xd8c7a0,.9),sackW=mat(0xe9e3d3,.85),sackT=mat(0x8a5a34,.9);
const sack=(p,m,w,h,l,x,y,z)=>{const g=new T.BoxGeometry(w,h,l,8,2,6),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=Math.abs(a.getX(i)*2/w),v=Math.abs(a.getZ(i)*2/l),f=(1-.75*u**5)*(1-.6*v**5);a.setY(i,a.getY(i)*f);a.setX(i,a.getX(i)*(1-.05*v**4));a.setZ(i,a.getZ(i)*(1-.06*u**4))}g.computeVertexNormals();const o=mesh(g,m,p);o.position.set(x,y+h/2,z);box(p,sackT,w*.4,.003,l*.45,x,y+h-.002,z).castShadow=false};
const beladen=(p,it)=>{let y=.144;const L=lagen(it);L.forEach((k,e)=>{const h=LADUNG[k][1],o=e===L.length-1;auf(p,y,0,g=>{g.rotation.y=Math.PI/2;for(const[n,x,z]of[[0,-.3,-.2],[1,.3,-.2],[2,-.3,.2],[3,.3,.2]]){if(k==='s25'){sack(g,e%2?sackW:sackP,.59,h+.01,.39,x,0,z);continue}eurobox(g,x,0,z,h,k==='gem'?gitG:boxG,k==='gem'?gitGd:boxD,k==='gem');
  if(o&&k==='gem')for(let a=0;a<4;a++)for(let b=0;b<3;b++){const s=mesh(new T.SphereGeometry(.058+.008*((a*3+b*5+n)%3),10,7),gemM[n],g);s.position.set(x-.2+a*.133,h-.012,z-.115+b*.115);s.scale.y=.75}}});y+=h})};
/* Gemüseschneider: Gehäuse mit schräger Front, Schwenkkopf mit Einfüllschacht und Rohr, Hebel */
const schneider=(p,x)=>auf(p,0,0,g=>{g.position.x=x;for(const a of[-.09,.09])for(const b of[-.16,.13])cyl(g,deckM,.022,.026,.045,a,0,b,12);prof(g,silberM,[[-.21,.05],[.17,.05],[.22,.26],[.06,.41],[-.21,.39]],.25,.018);const k=box(g,silberM,.23,.045,.27,0,.335,.12);k.rotation.x=.75;
 const h=auf(g,.36,.1,q=>{cyl(q,silberM,.034,.034,.2,-.06,0,0,18);cyl(q,deckM,.028,.028,.01,-.06,.196,0,16);box(q,silberM,.1,.17,.09,.05,0,0);box(q,deckM,.085,.006,.075,.05,.168,0);tube([-.1,.19,-.07],[.1,.23,-.07],.014,silberM,q,8);tube([.1,.23,-.07],[.19,.24,-.07],.017,deckM,q,10)});h.rotation.x=.35;
 box(g,red,.022,.028,.012,.127,.25,.0);box(g,gruenM,.022,.028,.012,.127,.215,.0);for(let i=0;i<4;i++)box(g,lineT,.004,.006,.3,.127,.09+i*.018,-.02);tube([0,.12,-.2],[.05,.01,-.24],.006,deckM,g,6)});
const auflage=(p,d)=>{box(p,blechM,2.21,.006,d+.012,0,0,0);for(const s of[-1,1]){box(p,blechM,2.21,.036,.004,0,-.03,s*(d/2+.005));box(p,blechM,.004,.036,d+.012,s*1.104,-.03,0)}};
/* Weiße Gemüsewannen 60 × 40 cm, zwei gefüllt, eine leer; Schneidebretter 50 × 30 cm mit Messer und Schnittgut */
const wanneW=mat(0xf3f3ee,.5,{side:T.DoubleSide}),brettM=mat(0xf6f5f0,.55);
const gemWannen=p=>[-.7,0,.7].forEach((x,n)=>{const a=.6,b=.4,h=.2;wanne(p,x,0,a-.04,b-.04,h,wanneW,true);if(n<2)for(let i=0;i<6;i++)for(let j=0;j<4;j++){const s=mesh(new T.SphereGeometry(.05+.007*((i*3+j*5+n)%3),10,7),gemM[n],p);s.position.set(x-.195+i*.078,h-.045,-.099+j*.066);s.scale.y=.75}});
const bretter=p=>[-.7,0,.7].forEach((x,n)=>{box(p,brettM,.5,.02,.3,x,0,0);box(p,blechM,.2,.003,.035,x+.03,.02,.09);box(p,deckM,.11,.018,.025,x+.185,.02,.09);for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(p,gemM[(n*2)%4],.026,.022,.026,x-.19+i*.036+.008*(j%2),.02,-.1+j*.042).rotation.y=i+j});
const ZWECK={gew:['Gewürzregal',(p,d)=>dosen(p,d)],lager:['Lager mit Euroboxen',(p,d,e)=>boxen(p,e)],tel:['Teller'],brenn:['Tischbrenner',p=>{brenner(p,-.55);brenner(p,.55)}],spuel:['Spülwannen',(p,d)=>{if(d>.4)for(const x of[-.58,0,.58])wanne(p,x,0,.5,.78,.34);else for(const x of[-.45,.45])wanne(p,x,0,.78,.5,.34)}],schneid:['Schneidemaschinen',p=>{schneider(p,-.55);schneider(p,.55)}],wannen:['Weiße Gemüsewannen',p=>gemWannen(p)],brett:['Schneidebretter',p=>bretter(p)]};
/* Tellerregal: oben offene halbe Euroboxen (40 × 30 cm), darunter Stapel aus Edelstahltellern (Ø 22 cm) */
const tellerM=mat(0xc9ced2,.24,{metalness:.55,side:T.DoubleSide}),boxI=mat(0x5f6568,.9);
const halbbox=(p,x,z,h=.22)=>{box(p,boxI,.36,.01,.26,x,.004,z);for(const q of[-1,1]){box(p,boxG,.39,h-.02,.014,x,0,z+q*.138);box(p,boxG,.014,h-.02,.276,x+q*.188,0,z);box(p,boxG,.4,.026,.02,x,h-.026,z+q*.14);box(p,boxG,.02,.026,.3,x+q*.19,h-.026,z);box(p,boxD,.26,h*.42,.004,x,h*.2,z+q*.146);box(p,boxD,.004,.03,.11,x+q*.2,h*.62,z)}};
const teller=(p,x,z,n)=>{const g=.011,H=.018+n*g,A=[[.07,0]];for(let i=0;i<n;i++)A.push([.092,.016+i*g],[.109,.019+i*g],[.111,.0225+i*g],[.108,.0245+i*g]);A.push([.106,H+.004],[.083,H],[.081,H-.002],[.07,H-.02],[.066,H-.022],[0,H-.022]);const o=mesh(new T.LatheGeometry(A.map(q=>new T.Vector2(...q)),28),tellerM,p);o.position.set(x,0,z)};
const tellerregal=(p,L)=>[...L].sort((a,b)=>b[0]-a[0]).forEach(([y,d,o],e)=>auf(p,y,o||0,q=>{if(!e){for(let i=-2;i<=2;i++)halbbox(q,i*.425,0);return}for(let i=0;i<8;i++)teller(q,(i-3.5)*.255,d>.4?.125:0,[19,22,17,21,23,18,20,16][(i+e)%8]);if(d>.4)for(let i=0;i<5;i++)teller(q,(i-2)*.255,-.115,[20,17,22,19,21][i])}));
/* Welcher Zweck passt: Tische und Bänke alles, Regale nur Lagerung und Auflage. Beim Lager stehen auch unter der untersten Fläche Kisten */
const zweckOk=(c,k)=>!!c.zw&&Object.hasOwn(ZWECK,k)&&(c.zw<2?k!=='tel'&&(!!c.bt||!['wannen','brett'].includes(k)):['gew','lager','tel'].includes(k));
const zweck=(p,it,L)=>{if(it.au){for(const[y,d,o]of L)auf(p,y,o||0,q=>auflage(q,d));L=L.map(([y,d,o])=>[y+.006,d,o])}const z=ZWECK[it.zw];if(it.zw==='tel')return tellerregal(p,L);if(it.zw==='lager'){const u=Math.min(...L.map(q=>q[0]));boxen(p,0,u-.05);[...L].sort((a,b)=>a[0]-b[0]).forEach(([y,d,o],e)=>auf(p,y,o||0,q=>boxen(q,e+1)));return}if(z)for(const[y,d,o]of L)auf(p,y,o||0,q=>z[1](q,d))};
/* Gewürzregal mit Tisch: oben Dosen, auf dem Tisch GN-Behälter und Schüsseln, unter dem Tisch graue Euroboxen */
const gnM=mat(0xbfc5c9,.28,{metalness:.5,side:T.DoubleSide}),gnI=mat(0x8d9599,.4,{metalness:.4});
const gn=(p,x,z,a,b,h,n)=>{const y=(n-1)*.03,R=(yy)=>{for(const q of[-1,1]){box(p,gnM,a,.007,.022,x,yy,z+q*(b/2-.011));box(p,gnM,.022,.007,b,x+q*(a/2-.011),yy,z)}};box(p,gnI,a-.07,.006,b-.07,x,y+.002,z);for(const q of[-1,1]){box(p,gnM,a-.045,h,.005,x,y,z+q*(b/2-.024));box(p,gnM,.005,h,b-.045,x+q*(a/2-.024),y,z)}if(n>1)box(p,gnM,a-.055,y,b-.055,x,0,z);for(let i=0;i<n;i++)R(h-.007+i*.03)};
const schuessel=(p,x,z,r,h,n)=>{const g=h*.2,A=[];for(let i=0;i<n;i++){const y=i*g;if(!i)for(const[a,b]of[[0,0],[.5,0],[.72,.12],[.86,.35],[.94,.65]])A.push([r*a,h*b]);A.push([r*.965,y+h*.95],[r,y+h],[r*.99,y+h*1.02],[r*.955,y+h*1.01])}const y=(n-1)*g;for(const[a,b]of[[.92,.65],[.84,.36],[.7,.14],[.48,.03],[0,.03]])A.push([r*a,y+h*b]);const o=mesh(new T.LatheGeometry(A.map(q=>new T.Vector2(...q)),36),gnM,p);o.position.set(x,0,z)};
const gewTisch=p=>{auf(p,.77,0,q=>{gn(q,-.37,0,.53,.325,.15,4);gn(q,.07,0,.265,.325,.15,3);schuessel(q,.44,0,.19,.15,4);schuessel(q,-.92,.12,.11,.09,5);schuessel(q,.86,.12,.11,.09,3)});for(const x of[-.32,.32])for(const k of[0,1])eurobox(p,x,k*.32,0,.32,boxG,boxD,0)};
/* Regale aus gestapelten Bierbänken, auch mit Biertisch als Unterbau (Bank steht hinten auf dem Tisch) */
const regalB=n=>(p,it)=>{for(let i=0;i<n;i++)auf(p,i*.47,0,q=>bierbank(q));zweck(p,it,[...Array(n)].map((_,i)=>[(i+1)*.47,.25]))};
const regalT=(p,it)=>{biertisch(p,.5);auf(p,.77,-.11,q=>bierbank(q));if(it.zw==='gew')auf(p,it.au?.006:0,0,q=>{if(it.au)auf(q,.764,0,r=>auflage(r,.5));gewTisch(q)});zweck(p,it,it.zw==='gew'?[[1.24,.25,-.11]]:[[1.24,.25,-.11],[.77,.5,0]])};
/* Paellabrenner: Dreibein, Ringbrenner mit Reglern, Pfanne 90 cm */
const paella=p=>{const Y=.76;for(let i=0;i<3;i++){const a=i*2.0944+.35,b=a+2.0944,c=(q,r,y)=>[Math.sin(q)*r,y,Math.cos(q)*r];tube(c(a,.29,Y-.05),c(a,.4,0),.015,rotM,p,10);cyl(p,deckM,.018,.018,.025,Math.sin(a)*.4,0,Math.cos(a)*.4,10);tube(c(a,.365,.24),c(b,.365,.24),.009,rotM,p,8);tube(c(a,.365,.24),c((a+b)/2,.17,.33),.007,rotM,p,6);tube(c(a,.29,Y-.055),c(b,.29,Y-.055),.01,rotM,p,8);tube(c(a,.07,Y-.075),c(a,.33,Y-.045),.009,rotM,p,6);tube(c(a,.33,Y-.045),c(a,.33,Y),.009,rotM,p,6)}
 for(const r of[.09,.19,.29]){const o=mesh(new T.TorusGeometry(r,.009,8,40),steel,p);o.rotation.x=Math.PI/2;o.position.y=Y-.055}for(const x of[-.05,0,.05])tube([x,Y-.06,.08],[x,Y-.075,.44],.008,steel,p,6);box(p,orange,.24,.07,.07,0,Y-.115,.45);for(const x of[-.07,0,.07]){const k=cyl(p,deckM,.018,.018,.025,x,Y-.095,.49,14);k.rotation.x=Math.PI/2}
 const g=[[0,Y],[.375,Y],[.39,Y+.006],[.442,Y+.062],[.452,Y+.066],[.452,Y+.07],[.436,Y+.068],[.385,Y+.012],[0,Y+.008]];mesh(new T.LatheGeometry(g.map(q=>new T.Vector2(...q)),56),emailM,p);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,P=(r,s,y)=>[Math.sin(a)*r+Math.cos(a)*s,Y+y,Math.cos(a)*r-Math.sin(a)*s];const q=[P(.44,-.075,.05),P(.49,-.07,.075),P(.51,-.045,.085),P(.51,.045,.085),P(.49,.07,.075),P(.44,.075,.05)];for(let j=1;j<q.length;j++)tube(q[j-1],q[j],.008,rotM,p,8)}
 let v=[.1,Y-.09,.46];for(const w of[[.24,Y-.16,.47],[.3,.3,.42],[.26,.04,.36],[.12,.02,.42]]){tube(v,w,.008,orange,p,6);v=w}};

/* ---------- Gasflaschen und Schränke ---------- */
const gasM=mat(0x8d8a78,.55),zinkM=mat(0xaab2b8,.38,{metalness:.35}),zinkI=mat(0x6f777c,.6);
const[sc,sx]=cnv(64);sx.fillStyle='#f2d21b';sx.fillRect(0,0,64,64);sx.lineWidth=4;sx.strokeStyle='#1b1b1b';sx.strokeRect(3,3,58,58);sx.fillStyle='#1b1b1b';sx.font='700 48px Arial, sans-serif';sx.textAlign='center';sx.textBaseline='middle';sx.fillText('G',32,35);const gSign=new T.MeshStandardMaterial({map:tex(sc),roughness:.6});
const flasche=(p,x=0,z=0,y=0)=>{cyl(p,gasM,.155,.155,.98,x,y+.05,z,24);cyl(p,gasM,.13,.13,.05,x,y,z,20);cyl(p,gasM,.155,.07,.13,x,y+1.03,z,24);cyl(p,steel,.03,.03,.1,x,y+1.15,z,10);cyl(p,red,.075,.075,.15,x,y+1.15,z,14)};
const gasschrank=(p,i)=>{const w=i.w,H=i.h,l=i.l,t=.012,n=w>.6?2:1;for(const q of[-1,1])box(p,zinkM,t,H-.04,l,q*(w/2-t/2),0,0);box(p,zinkM,w,H-.04,t,0,0,-l/2+t/2);box(p,zinkI,w-.02,.012,l-.02,0,.02,0);box(p,zinkM,w+.03,.035,l+.04,0,H-.035,.005);box(p,zinkM,w,.05,.02,0,H-.085,l/2-.01);for(let k=0;k<n;k++)flasche(p,n>1?(k-.5)*w*.47:0,0,.035);
 const d=new T.Group(),dw=w-.02,dh=H-.13;d.position.set(w/2-.01,.04,l/2);p.add(d);box(d,zinkM,dw,dh,.016,-dw/2,0,.008);const s=mesh(new T.PlaneGeometry(.14,.14),gSign,d,false);s.position.set(-dw/2,dh-.3,.018);box(d,orange,.14,.06,.002,-dw/2,dh-.2,.0165);cyl(d,steel,.014,.014,.012,-dw+.05,dh*.55,.02,12).rotation.x=Math.PI/2;for(const y of[.15,dh-.2])box(d,steel,.03,.07,.02,-.01,y,.01);if(i.open)d.rotation.y=1.75;
 for(let k=0;k<4;k++)for(const q of[-1,1]){const b=cyl(p,steel,.007,.007,.006,q*(w/2+.002),.2+k*(H-.4)/3,l/2-.05,8);b.rotation.z=Math.PI/2}};

/* ---------- Bauteile ---------- */
const legs=(p,m,w,h,l,r=.02)=>{for(const x of[-1,1])for(const z of[-1,1])tube([x*(w/2-.05),0,z*(l/2-.05)],[x*(w/2-.05),h,z*(l/2-.05)],r,m,p,6)};
const tiles=(p,w,l,s,h,gap,ma,mb)=>{const nx=Math.max(1,Math.round(w/s)),nz=Math.max(1,Math.round(l/s)),n=nx*nz,a=w/nx,b=l/nz,o=new T.InstancedMesh(new T.BoxGeometry(a-gap,h,b-gap),ma,n);let i=0;for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){O.position.set(-w/2+a*(x+.5),h/2,-l/2+b*(z+.5));O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();o.setMatrixAt(i,O.matrix);o.setColorAt(i++,col.setScalar((x+z)%2?.8:1))}o.receiveShadow=true;o.frustumCulled=false;p.add(o)};
const tank=(p,m)=>{box(p,wd2,1.2,.14,1);box(p,m,1.14,.96,.94,0,.15,0);for(let i=0;i<5;i++){const y=.22+i*.2;for(const z of[-.49,.49])tube([-.59,y,z],[.59,y,z],.01,steel,p,5);for(const x of[-.59,.59])tube([x,y,-.49],[x,y,.49],.01,steel,p,5)}for(let i=0;i<7;i++)for(const z of[-.49,.49])tube([-.59+i*.196,.14,z],[-.59+i*.196,1.14,z],.01,steel,p,5);cyl(p,dark,.1,.1,.05,0,1.11,0);tube([0,.22,.48],[0,.22,.62],.03,red,p)};
const wheel=(p,x,z,r=.45)=>{const o=mesh(new T.CylinderGeometry(r,r,.25,20),dark,p);o.rotation.z=Math.PI/2;o.position.set(x,r,z)};
/* Reifen mit Felge; Zwillingsräder außen + innen */
const tyreM=mat(0x1b1c1d,.95),rimM=mat(0x2a2c2e,.6),frameM=mat(0x1f2224,.75),cabM=mat(0x9b968c,.45,{metalness:.25}),boxM=mat(0x8f8c86,.6,{metalness:.15}),boxT=mat(0xc3c9ce,.6,{metalness:.1}),railM=mat(0xaeadaa,.5,{metalness:.2}),glassM=mat(0x1c2226,.15,{metalness:.3}),lineM=mat(0x5f5d59,.8),lineT=mat(0x969ba0,.8),plasM=mat(0x222425,.7);
const tyre=(p,x,z,r=.5,twin)=>{const q=Math.sign(x);for(const o of twin?[0,-.33]:[0]){const a=mesh(new T.CylinderGeometry(r,r,.27,32),tyreM,p);a.rotation.z=Math.PI/2;a.position.set(x-q*.14+q*o,r,z)}const d=twin?.09:.02,f=mesh(new T.CylinderGeometry(r*.57,r*.57,.02,28),rimM,p);f.rotation.z=Math.PI/2;f.position.set(x+q*.001,r,z);const h=mesh(new T.CylinderGeometry(r*.2,r*.24,.09,20),rimM,p);h.rotation.z=Math.PI/2;h.position.set(x+q*(twin?-.01:.03),r,z);for(let i=0;i<10;i++){const e=i/10*6.283,b=mesh(new T.CylinderGeometry(.018,.018,.03,6),steel,p,false);b.rotation.z=Math.PI/2;b.position.set(x+q*.018,r+Math.cos(e)*r*.38,z+Math.sin(e)*r*.38)}};
const prof=(p,m,pts,w,bev=.04)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(q=>new T.Vector2(q[0],q[1]))),{depth:w-2*bev,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:3});g.rotateY(-Math.PI/2);g.translate(w/2-bev,0,0);return mesh(g,m,p)};
/* Kofferaufbau: z0 hinten, z1 vorn; Blechstöße alle rund 0,95 m, Dachkante als Profil */
const koffer=(p,m,lm,w,y0,y1,z0,z1)=>{const l=z1-z0,c=(z0+z1)/2;box(p,m,w,y1-y0,l,0,y0,c);const n=Math.max(2,Math.round(l/.95));for(const q of[-1,1]){for(let i=1;i<n;i++)box(p,lm,.004,y1-y0-.36,.012,q*(w/2+.001),y0+.24,z0+l*i/n).castShadow=false;box(p,lm,.004,.012,l,q*(w/2+.001),y0+.24,c).castShadow=false;box(p,lm,.004,.012,l,q*(w/2+.001),y1-.13,c).castShadow=false;tube([q*(w/2-.03),y1-.03,z0],[q*(w/2-.03),y1-.03,z1],.045,railM,p,10);box(p,railM,.03,.09,l,q*(w/2),y0-.02,c);tube([q*(w/2-.02),y0,z1-.015],[q*(w/2-.02),y1-.03,z1-.015],.03,railM,p,8);tube([q*(w/2-.02),y0,z0+.015],[q*(w/2-.02),y1-.03,z0+.015],.03,railM,p,8)}
 for(const z of[z0+.02,z1-.02])tube([-w/2+.03,y1-.03,z],[w/2-.03,y1-.03,z],.045,railM,p,10);box(p,lm,.02,y1-y0-.2,.01,0,y0+.08,z0-.004);for(const x of[-w*.3,-.12,.12,w*.3])tube([x,y0+.05,z0-.03],[x,y1-.12,z0-.03],.014,steel,p,6)};
const stuetze=(p,w,z,y)=>{for(const q of[-1,1]){box(p,railM,.09,y-.3,.09,q*(w/2-.08),.3,z);tube([q*(w/2-.08),.75,z],[q*(w/2-.08),y,z+.42],.025,railM,p,6)}};
const rahmen=(p,z0,z1)=>{for(const q of[-1,1])box(p,frameM,.08,.24,z1-z0,q*.42,.78,(z0+z1)/2);for(let z=z0+.3;z<z1;z+=1.1)box(p,frameM,.84,.16,.08,0,.82,z)};
const achse=(p,z)=>{tube([-.95,.5,z],[.95,.5,z],.07,frameM,p,10);for(const q of[-1,1])box(p,frameM,.09,.07,1.3,q*.45,.64,z)};
const seite=(p,w,z0,z1)=>{for(const q of[-1,1])for(const y of[.42,.62])box(p,frameM,.03,.09,z1-z0,q*(w/2-.06),y,(z0+z1)/2)};
const m90=(p,i)=>{const w=i.w,H=i.h,l=Math.max(5,i.l),zv=l/2,at=z=>zv-z,fa=1.37,ra=fa+Math.min(5.55,(l-2.3)*.72),ch=2.2,arc=[];for(let k=0;k<=10;k++){const a=Math.PI*(1-k/10);arc.push([at(fa)-Math.cos(a)*-.66*-1,.52+Math.sin(a)*.66])}
 const A=arc.map(q=>[2*at(fa)-q[0],q[1]]).sort((a,b)=>a[0]-b[0]);
 prof(p,cabM,[[at(ch),1],...A.filter(q=>q[1]>.98),[at(.06),.98],[at(.05),1.6],[at(.2),2.5],[at(.36),2.76],[at(ch),2.8]],w-.06);
 prof(p,cabM,[[at(ch),2.82],[at(.26),2.8],[at(.3),3.05],[at(.42),H-.08],[at(.5),H-.04],[at(ch),H-.04]],w-.14,.05);
 const gl=(a,b,x,y,z,rx=0)=>{const o=mesh(new T.BoxGeometry(a,b,.02),glassM,p);o.position.set(x,y,z);o.rotation.x=rx;return o};gl(w-.34,.84,0,2.1,at(.085),-.165);
 for(const q of[-1,1]){const pane=(z0,z1,y0,y1,m=glassM,o=.008)=>box(p,m,.012,y1-y0,z1-z0,q*(w/2-.03+o-.004),y0,(z0+z1)/2);
  pane(at(1.32),at(.42),1.72,2.42);pane(at(1.98),at(1.45),1.75,2.4,cabM,.004);for(const[a,b,c,d]of[[1.38,1.365,1.05,2.5],[.36,.345,1.05,2.5],[1.38,.345,2.49,2.505],[1.99,1.98,1.75,2.4],[1.45,1.44,1.75,2.4],[1.99,1.44,2.4,2.41],[1.99,1.44,1.74,1.75],[2.18,.08,1.24,1.25]])pane(at(a),at(b),c,d,lineM,.006);
  pane(at(1.3),at(1.12),1.36,1.41,plasM,.02);for(const[a,b]of[[1.15,.62],[2.05,1.5]]){pane(at(a),at(b),3.16,3.56,plasM,-.03);pane(at(a)+.04,at(b)-.04,3.2,3.52,glassM,-.024)}
  tube([q*(w/2-.02),2.45,at(.3)],[q*(w/2+.16),2.4,at(.22)],.015,plasM,p,6);const s=box(p,plasM,.05,.5,.2,q*(w/2+.17),1.88,at(.24));s.rotation.y=q*.2;box(p,plasM,.05,.2,.18,q*(w/2+.17),1.6,at(.24));
  box(p,plasM,.06,.5,.55,q*(w/2-.05),.42,at(.36));box(p,plasM,.32,.05,.4,q*(w/2-.2),.5,at(.5));box(p,orange,.02,.13,.2,q*(w/2-.01),.62,at(.28));box(p,white,.4,.17,.03,q*(w/2-.4),.6,at(.0));box(p,orange,.13,.17,.03,q*(w/2-.13),.6,at(.0));
  for(const[z0,z1]of[[fa,'v'],[ra,'h']]){const g=new T.CylinderGeometry(.6,.6,z1==='h'?.62:.34,18,1,true,-Math.PI/2+.12,Math.PI-.24),o=mesh(g,new T.MeshStandardMaterial({color:0x1b1c1d,side:T.DoubleSide,roughness:.9}),p);o.rotation.set(0,0,Math.PI/2);o.rotation.order='XYZ';g.rotateY(Math.PI/2);o.position.set(q*(w/2-(z1==='h'?.32:.18)),.52,at(z0))}
  tyre(p,q*(w/2-.03),at(fa),.5);tyre(p,q*(w/2-.03),at(ra),.5,1)}
 box(p,plasM,w-.06,.44,.24,0,.42,at(.12));box(p,plasM,w-.5,.5,.03,0,1.0,at(.03));for(let k=0;k<4;k++)box(p,lineM,w-.55,.02,.035,0,1.08+k*.11,at(.025));for(const x of[-.5,.15])tube([x,1.62,at(.06)],[x+.55,1.68,at(.06)],.01,plasM,p,5);
 rahmen(p,at(l-.12),at(.4));achse(p,at(fa));achse(p,at(ra));seite(p,w,at(ra-.72),at(fa+1));for(const q of[-1,1]){const o=mesh(new T.CylinderGeometry(.27,.27,1,20),frameM,p);o.rotation.x=Math.PI/2;o.position.set(q*.8,.68,at(fa+1.7))}{const o=mesh(new T.CylinderGeometry(.48,.48,.24,24),tyreM,p);o.position.set(0,.55,at(ra-1.4))}
 koffer(p,boxM,lineM,w,1.07,H,at(l-.05),at(ch+.08));stuetze(p,w,at(l-.75),1.05);box(p,frameM,w-.3,.12,.1,0,.5,at(l-.1));box(p,frameM,.3,.2,.2,0,.72,at(l-.08));for(const q of[-1,1])box(p,red,.32,.12,.04,q*(w/2-.35),.7,at(l-.06))};
const m90a=(p,i)=>{const w=i.w,H=i.h,db=1.95,l=Math.max(4,i.l),zv=l/2,at=z=>zv-z,b=l-db,fa=db+.72,ra=l-1.55;
 koffer(p,boxT,lineT,w,1.17,H,at(l-.03),at(db));rahmen(p,at(l-.1),at(db+.15));for(const z of[fa,ra])achse(p,at(z));{const o=mesh(new T.CylinderGeometry(.52,.52,.07,30),frameM,p);o.position.set(0,.98,at(fa));box(p,frameM,1,.12,1.3,0,.72,at(fa))}
 for(const q of[-1,1]){tube([q*.38,.7,at(fa-.55)],[0,.72,at(.12)],.045,frameM,p,8);tyre(p,q*(w/2-.03),at(fa),.5,1);tyre(p,q*(w/2-.03),at(ra),.5,1);box(p,red,.32,.12,.04,q*(w/2-.35),.7,at(l-.05));box(p,orange,.02,.05,.1,q*(w/2+.01),1.1,at(db+b/2))}
 {const o=mesh(new T.TorusGeometry(.06,.022,8,20),steel,p);o.rotation.x=Math.PI/2;o.position.set(0,.72,at(.07))}tube([.1,.95,at(fa-.5)],[.06,.85,at(.3)],.014,dark,p,6);tube([-.1,.95,at(fa-.5)],[-.06,.85,at(.3)],.014,red,p,6);
 seite(p,w,at(ra-.75),at(fa+.75));stuetze(p,w,at(l-.35),1.15);box(p,frameM,w-.3,.12,.1,0,.5,at(l-.08));{const o=mesh(new T.CylinderGeometry(.48,.48,.24,24),tyreM,p);o.position.set(0,.55,at((fa+ra)/2))}};
/* Hockerkocher nach Typ, Maße und Töpfe stehen in helfer.js */
const{KO,POT}=HELF;
const iron=mat(0x3b3e42,.55,{metalness:.3}),inox=mat(0xc9cdcf,.3,{metalness:.35}),brass=mat(0xc79a45,.4,{metalness:.4});
const bar=(p,m,a,b,w,h,y)=>{const o=box(p,m,w,h,Math.hypot(b[0]-a[0],b[1]-a[1]),(a[0]+b[0])/2,y,(a[1]+b[1])/2);o.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);return o};
const ringAt=(p,m,r,t,y)=>{const o=mesh(new T.TorusGeometry(r,t,8,28),m,p);o.rotation.x=Math.PI/2;o.position.y=y;return o};
const pott=(p,q,y)=>{const r=q.d/2;cyl(p,steel,r,r,q.h,0,y,0,32);cyl(p,inox,r+.012,r+.012,.015,0,y+q.h,0,32);tube([-.05,y+q.h+.05,0],[.05,y+q.h+.05,0],.008,inox,p,6);for(const s of[-1,1]){tube([s*.05,y+q.h,0],[s*.05,y+q.h+.05,0],.008,inox,p,6);tube([s*(r+.035),y+q.h*.82,-.06],[s*(r+.035),y+q.h*.82,.06],.01,inox,p,6);for(const z of[-.06,.06])tube([s*(r-.01),y+q.h*.82,z],[s*(r+.035),y+q.h*.82,z],.01,inox,p,6)}};
const kocher=(p,it)=>{const k=KO[it.v],b=k.b/2,y=k.y,M=it.v==='silber'?inox:it.v==='ring'?dark:iron,t=it.v==='ring'?.03:.045,e=b-t/2,own=it.v==='s3'||it.v==='s1',top=y-.025;
 for(const s of[-1,1]){box(p,M,k.b,.04,t,0,top-.04,s*e);box(p,M,t,.04,k.b-2*t,s*e,top-.04,0);for(const z of[-1,1]){box(p,M,t,top-.04,t,s*e,0,z*e);if(it.v==='silber')box(p,dark,t+.008,.025,t+.008,s*e,0,z*e)}
  if(it.v!=='ring')box(p,M,t*.5,.03,k.b-2*t,s*e,y*(own?.55:.22),0);if(it.v!=='ring')box(p,M,k.b-2*t,.03,t*.5,0,y*(own?.55:.22),s*e)}
 const R0=it.v==='s3'?.13:it.v==='ring'?.12:.09;for(let i=0;i<(it.v==='s3'?8:4);i++){const a=Math.PI/4*(it.v==='s3'?i:2*i+1),c=Math.cos(a),s=Math.sin(a),q=e/Math.max(Math.abs(c),Math.abs(s));bar(p,M,[c*q,s*q],[c*R0,s*R0],it.v==='ring'?.03:.012,own?.045:.025,top-(own?.02:0))}
 const by=y-.1,head=(x,z)=>{cyl(p,dark,.032,.032,.055,x,by,z,16);cyl(p,inox,.024,.024,.006,x,by+.055,z,16)};
 if(it.v==='s3'){ringAt(p,dark,.1,.02,by-.01);for(let i=0;i<3;i++){const a=i*2.094-Math.PI/2;head(Math.cos(a)*.1,Math.sin(a)*.1)}}
 if(it.v==='s1')head(0,0);
 if(it.v==='silber'){cyl(p,dark,.05,.06,.05,0,by-.01,0,24);cyl(p,brass,.065,.06,.02,0,by+.04,0,28);box(p,inox,.1,.17,.015,0,y-.22,b);const o=cyl(p,dark,.028,.024,.035,0,0,0,18);o.rotation.x=Math.PI/2;o.position.set(0,y-.16,b+.025);return void(POT[it.pot]&&pott(p,POT[it.pot],y))}
 if(it.v==='ring')for(const r of[.05,.068,.086])ringAt(p,dark,r,.012,by+.03);
 const g=by+(it.v==='ring'?.03:-.01),z0=it.v==='s3'?.1:it.v==='ring'?.08:0;tube([0,g,z0],[0,g,b+.13],.014,dark,p);tube([0,g,b+.13],[0,g,b+.18],.013,brass,p);tube([-.045,g,b+.15],[.045,g,b+.15],.011,brass,p);tube([0,g,b+.18],[0,g,b+.2],.022,own?inox:dark,p,14);tube([.045,g,b+.15],[.065,g,b+.15],.015,red,p,12);
 if(POT[it.pot])pott(p,POT[it.pot],y)};
/* Lager: Deckelfass mit Spannring, Rollwagen mit Zwischenböden */
const fassM=mat(0x1f5fb8,.45);
const fass=(p,it)=>{if(it.st===2){const e={w:it.w,h:it.h/2};fass(p,e);return void auf(p,e.h,0,q=>fass(q,e))}const r=it.w/2,h=it.h;mesh(new T.LatheGeometry([[0,0],[r*.8,0],[r*.86,.015],[r*.97,h*.25],[r,h*.45],[r*.98,h*.65],[r*.88,h*.86],[r*.88,h*.92]].map(q=>new T.Vector2(...q)),28),fassM,p);cyl(p,knot,r*.93,r*.93,.022,0,h*.9,0,28);cyl(p,dark,r*.92,r*.92,h*.08,0,h*.92,0,28);
 for(const s of[-1,1]){const x=s*(r+.012),y=h*.76;tube([x,y,-.05],[x,y,.05],.01,dark,p,6);for(const z of[-.05,.05])tube([s*r*.9,y+.03,z],[x,y,z],.009,dark,p,5)}};
const gitter=(p,w,h,x,y,z,ry)=>{const o=new T.PlaneGeometry(w,h),uv=o.attributes.uv;for(let v=0;v<uv.count;v++)uv.setXY(v,uv.getX(v)*Math.round(w/.12),uv.getY(v)*Math.round(h/.2));const f=mesh(o,wire,p);f.position.set(x,y,z);f.rotation.y=ry};
/* Füllung der Rollwägen, je Ebene in einem Feld von 68 × 78 cm; n = Säcke je Wagen */
const FUELLUNG={dosen:['Dosen und Trockenwaren'],s5:['Trockenwaren in 5-kg-Säcken',48],s25:['Trockenwaren in 25-kg-Säcken',12]},tuetM=[mat(0xd9b36a,.85),mat(0xe8dfc8,.85),mat(0x9c4a2f,.8),mat(0x5f7f4a,.85)],etikM=[mat(0xb3311d,.6),mat(0x3f7d3c,.6),mat(0xe0a526,.6)];
const fuellen=(p,fu,e)=>{if(fu==='s25'){for(let k=0;k<(e<2?2:1);k++)for(const z of[-.19,.19])sack(p,k?sackW:sackP,.59,.145,.37,0,k*.14,z);return}
 if(fu==='s5'){for(let k=0;k<2;k++)for(const x of[-.16,.16])for(let j=-1;j<2;j++)sack(p,(j+k+e)%2?sackW:sackP,.31,.1,.24,x,k*.095,j*.25);return}
 if(e<2){for(let k=0;k<2;k++)for(let a=0;a<4;a++)for(let b=0;b<4;b++){const x=(a-1.5)*.16,z=(b-1.5)*.18,y=k*.15;cyl(p,silberM,.075,.075,.147,x,y,z,16);cyl(p,etikM[(b+e)%3],.0765,.0765,.1,x,y+.022,z,16)}return}
 for(let a=0;a<5;a++)for(let b=0;b<6;b++)box(p,tuetM[(b+e)%4],.115,.2+.03*((b+e)%3),.1,(a-2)*.128,0,(b-2.5)*.122)};
const roll=(p,it)=>{if(FUELLUNG[it.fu])for(let e=0;e<4;e++)auf(p,.17+(it.h-.185)*e/4+(e?.018:0),0,q=>fuellen(q,it.fu,e));const x=it.w/2-.02,z=it.l/2-.02,b=.17,t=it.h-.015,c=.1;box(p,green,it.w,.035,it.l,0,b-.035,0);
 for(const s of[-1,1]){for(const q of[-1,1]){tube([s*x,b,q*z],[s*x,t-c,q*z],.014,steel,p);tube([s*x,t-c,q*z],[s*x,t,q*(z-c)],.014,steel,p);const w=mesh(new T.CylinderGeometry(.055,.055,.03,16),white,p);w.rotation.z=Math.PI/2;w.position.set(s*(x-.06),.055,q*(z-.09));box(p,steel,.05,.08,.05,s*(x-.06),.06,q*(z-.09))}tube([s*x,t,c-z],[s*x,t,z-c],.014,steel,p);gitter(p,2*z,t-c-b,s*x,(t-c+b)/2,0,Math.PI/2)}
 gitter(p,2*x,t-c-b,0,(t-c+b)/2,-z,0);tube([-x,t-c,-z],[x,t-c,-z],.012,steel,p);
 for(let i=1;i<4;i++){const y=b+(t-b)*i/4;box(p,steel,2*x-.02,.018,2*z-.02,0,y,0);tube([-x,y+.03,z],[x,y+.03,z],.009,steel,p,6)}};
/* Essensausgabe: zwei Bierbänke nebeneinander, darauf ein Topf mit Deckel, ein offener Topf mit Kelle und drei GN-Behälter 1/1 */
const speiseM=[mat(0xb5502a,.7),mat(0xe8dcb0,.8),mat(0x8fae4a,.8),mat(0xc98a3a,.8)];
const ausgabe=p=>{for(const q of[-1,1])bierbank(p,q*.126);auf(p,.47,0,g=>{auf(g,0,0,q=>{q.position.x=-.82;pott(q,POT[70],0)});
 const {d,h}=POT[70],x=-.32,r=d/2;cyl(g,steel,r,r,h,x,0,0,32);cyl(g,speiseM[0],r-.012,r-.012,.003,x,h,0,32);const o=ringAt(g,inox,r,.006,h+.003);o.position.x=x;for(const s of[-1,1])tube([x+s*(r+.03),h*.82,-.06],[x+s*(r+.03),h*.82,.06],.01,inox,g,6);tube([x+.05,h,.02],[x+.16,h+.17,.08],.007,inox,g,6);
 for(const[i,u]of[.17,.52,.87].entries()){gn(g,u,0,.325,.53,.15,1);box(g,speiseM[i+1],.275,.1,.48,u,.01,0)}})};
/* Spültisch: Becken links, Ablage mit Tropfrillen rechts, Hahn hinten */
const spueltisch=p=>{legs(p,steel,1.4,.88,.7);const x=-.35;box(p,steel,.62,.03,.62,x,.6,0);for(const s of[-1,1]){box(p,steel,.66,.29,.02,x,.6,s*.32);box(p,steel,.02,.29,.66,x+s*.32,.6,0);box(p,steel,.7,.02,.04,x,.88,s*.33);box(p,steel,.03,.02,.7,x+s*.335,.88,0)}
 box(p,steel,.7,.02,.7,.35,.88,0);for(let i=0;i<9;i++)box(p,inox,.56,.006,.012,.36,.9,-.24+i*.06);for(const s of[-1,1])box(p,steel,1.3,.03,.03,0,.25,s*.3);box(p,steel,1.3,.015,.6,0,.27,0);tube([x,.9,-.32],[x,1.2,-.32],.015,knot,p);tube([x,1.2,-.32],[x,1.17,-.08],.015,knot,p);tube([x,.6,0],[x,.32,0],.025,dark,p)};
/* Gas-Durchlauferhitzer, vorn am Gitter eines Rollwagens befestigt */
const schlauchB=mat(0x2f6fb5,.6),erhitzer=p=>{const z=.205;auf(p,0,-.115,q=>{q.rotation.y=Math.PI;roll(q,{w:.72,l:.82,h:1.65})});for(const y of[.84,1.32])box(p,steel,.62,.035,.02,0,y,z+.1);
 box(p,white,.38,.62,.17,0,.78,z+.195);box(p,dark,.2,.07,.004,0,1.12,z+.281);box(p,inox,.3,.03,.12,0,1.4,z+.195);for(let i=0;i<5;i++)box(p,dark,.24,.006,.003,0,1.3+i*.016,z+.281);for(const x of[-.09,.09])cyl(p,dark,.022,.022,.022,x,.92,z+.29,16).rotation.x=Math.PI/2;
 let k=0;for(const[x,m]of[[-.12,schlauchB],[0,orange],[.12,red]]){tube([x,.72,z+.195],[x,.79,z+.195],.012,messM,p,8);tube([x,.72,z+.195],[x*1.5,.3,z+.2],.012,m,p,8);tube([x*1.5,.3,z+.2],[x*2.2,.012,z+.12-.02*k++],.012,m,p,8)}};
/* Metallwaschbecken auf zwei Klappböcken, darunter eine Baustoffwanne für das Abwasser */
const handbecken=p=>{for(const q of[-1,1]){const x=q*.36;box(p,wd,.06,.05,.66,x,.7,0);for(const s of[-1,1])for(const z of[-.27,.27])latte(p,wd,[x+s*.13,0,z],[x+s*.015,.72,z],.03,.045);for(const s of[-1,1])box(p,wd2,.02,.05,.5,x+s*.095,.2,0);tube([x-.09,.24,.27],[x+.09,.24,.27],.005,steel,p,5)}
 for(const z of[-.25,.25])box(p,wd2,.96,.03,.08,0,.75,z);
 /* Edelstahl: Becken links, Ablage mit Rillen rechts, Hahn hinten */
 const Y=.78,H=.17,x=-.225,t=.012;for(const z of[-1,1]){box(p,steel,.94,H,t,0,Y,z*.244);box(p,inox,.96,.014,.035,0,Y+H,z*.24)}for(const u of[-.464,-.0,.464]){box(p,steel,t,H,.476,u,Y,0);box(p,inox,.03,.014,.5,u,Y+H,0)}
 box(p,inox,.45,t,.476,x,Y,0);box(p,inox,.46,.012,.476,.235,Y+H,0);for(let i=0;i<7;i++)box(p,steel,.36,.005,.01,.235,Y+H+.012,-.18+i*.06);box(p,inox,.96,.05,.012,0,Y+H,-.25);
 tube([x,Y+H,-.215],[x,Y+H+.2,-.215],.013,silberM,p,10);tube([x,Y+H+.2,-.215],[x,Y+H+.18,-.05],.011,silberM,p,10);tube([x+.05,Y+H+.03,-.215],[x+.1,Y+H+.05,-.2],.008,silberM,p,8);cyl(p,dark,.024,.024,.004,x,Y+t,0,14);tube([x,Y,0],[x+.12,.5,0],.02,white,p,10);tube([x+.12,.5,0],[x+.12,.2,0],.02,white,p,10);tube([x+.03,Y+.1,-.25],[.2,.02,-.33],.01,schlauchB,p,8);
 auf(p,0,0,g=>{g.rotation.y=Math.PI/2;wanne(g,0,0,.56,.38,.28,tubD)})},tubD=mat(0x1d1f21,.75,{side:T.DoubleSide});
/* Mülltonne 240 l auf zwei Rädern, Farbe nach Sorte */
const MUELL={misch:['Gemischt (schwarz)',mat(0x222426,.6)],bio:['Bio (braun)',mat(0x6b4325,.65)],plastik:['Plastik (gelb)',mat(0xf0c419,.55)],papier:['Papier (blau)',mat(0x1f5fb0,.55)]};
const tonne=(p,it)=>{const m=(MUELL[it.mu]||MUELL.misch)[1],E=[[.4,.46,.06],[.5,.6,.94]],P=[],I=[];for(const[w,l,y]of E)for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])P.push([a*w/2,y,b*l/2+(y>.5?0:.03)]);
 for(let k=0;k<4;k++)surf((u,v)=>{const A=P[k],B=P[(k+1)%4],C=P[k+4],D=P[(k+1)%4+4];return[0,1,2].map(q=>(A[q]*(1-u)+B[q]*u)*(1-v)+(C[q]*(1-u)+D[q]*u)*v)},1,1,(u,v)=>[u,v],m2s(m),p);
 box(p,m,.4,.02,.46,0,.06,.03);box(p,m,.55,.045,.65,0,.925,0);const d=box(p,m,.57,.035,.66,0,.985,.0);d.rotation.x=.05;box(p,m,.3,.03,.5,0,1.015,.01).rotation.x=.05;tube([-.2,1,-.35],[.2,1,-.35],.014,m,p,8);for(const q of[-1,1]){tube([q*.2,.95,-.31],[q*.2,1,-.35],.014,m,p,8);const r=cyl(p,dark,.1,.1,.05,0,0,0,20);r.rotation.z=Math.PI/2;r.position.set(q*.24,.1,-.24);box(p,m,.012,.7,.03,q*.232,.16,.02)}tube([-.24,.1,-.24],[.24,.1,-.24],.012,steel,p,8)},doppelt=new Map(),m2s=m=>{let c=doppelt.get(m);if(!c){c=m.clone();c.side=T.DoubleSide;doppelt.set(m,c)}return c};
/* Müllcontainer 1100 l auf vier Rollen, Farbe nach Sorte wie bei der Tonne */
const container=(p,it)=>{const m=(MUELL[it.mu]||MUELL.misch)[1];box(p,m,1.16,.5,.86,0,.2,0);box(p,m,1.24,.45,.94,0,.68,0);box(p,m,1.35,.07,1.06,0,1.12,0);for(const[y,h,l]of[[1.19,.07,1.06],[1.26,.07,.98],[1.33,.06,.8],[1.39,.05,.52]])box(p,m,1.33,h,l,0,y,0);
 for(let i=-2;i<=2;i++)for(const s of[-1,1])box(p,m,.045,.85,.03,i*.25,.24,s*.465);for(const s of[-1,1]){for(const z of[-.3,.3])box(p,m,.03,.85,.045,s*.615,.24,z);tube([s*.67,1.02,-.3],[s*.67,1.02,.3],.018,steel,p,8);for(const z of[-.3,.3])tube([s*.6,1.02,z],[s*.67,1.02,z],.014,steel,p,8);for(const z of[-.32,.32]){const r=cyl(p,dark,.1,.1,.05,0,0,0,18);r.rotation.z=Math.PI/2;r.position.set(s*.46,.1,z);box(p,steel,.09,.06,.09,s*.46,.17,z)}}tube([-.4,1.3,.52],[.4,1.3,.52],.014,dark,p,8)};
/* Müllsackständer mit drei Klappdeckeln: gekreuzte Rohrbeine, Maße 96,5 × 36,4 × 80 cm */
const deckF=[mat(0x1f6fc4,.5),mat(0xf0c419,.5),mat(0x1f5a3a,.5)],sackF=[0x5b8fc9,0xe6cf62,0x6f8f7c].map(c=>mat(c,.45,{transparent:true,opacity:.72}));
const dreifach=p=>{for(const s of[-1,1]){const x=s*.472;tube([x,.008,-.174],[x,.74,.174],.008,inox,p,8);tube([x,.008,.174],[x,.74,-.174],.008,inox,p,8)}for(const z of[-.174,.174])tube([-.472,.74,z],[.472,.74,z],.008,inox,p,8);
 for(const[i,x]of[-.312,0,.312].entries()){box(p,deckM,.3,.022,.36,x,.738,0);box(p,deckF[i],.298,.022,.358,x,.76,0);box(p,deckF[i],.235,.018,.295,x,.782,0);box(p,deckF[i],.09,.014,.02,x,.762,.184);const g=new T.CylinderGeometry(.135,.1,.56,16,4,false),a=g.attributes.position;for(let k=0;k<a.count;k++){const w=Math.atan2(a.getZ(k),a.getX(k)),f=1+.07*Math.sin(w*5+a.getY(k)*9);a.setX(k,a.getX(k)*f);a.setZ(k,a.getZ(k)*f)}g.computeVertexNormals();mesh(g,sackF[i],p).position.set(x,.455,0)}};
/* Pinnwand 120 × 150 cm nach Foto: beige Tafel, klappbar in der Mitte, schwarzer Rahmen, vorn mit Zetteln */
const[pc,px]=cnv(480,600),pinnB=mat(0xcfc4b0,.95),pinnR=mat(0x17181a,.5);{let n=7;const z=()=>(n=(n*16807)%2147483647)/2147483647;px.fillStyle='#cfc4b0';px.fillRect(0,0,480,600);px.fillStyle='#b3a893';px.fillRect(0,297,480,5);
 const blatt=(x,y,w,h,dreh,titel,zeilen,farbe='#4a5160')=>{px.save();px.translate(x+w/2,y+h/2);px.rotate(dreh);px.fillStyle='rgba(60,50,40,.25)';px.fillRect(-w/2+3,-h/2+4,w,h);px.fillStyle='#f5f4ef';px.fillRect(-w/2,-h/2,w,h);let q=-h/2+12;if(titel){px.fillStyle='#24407e';px.font='700 '+Math.round(w*.15)+'px Arial, sans-serif';px.textAlign='center';px.fillText(titel,0,q+w*.1);q+=w*.2}px.fillStyle=farbe;const s=(h/2-6-q)/zeilen;for(let i=0;i<zeilen;i++)px.fillRect(-w/2+w*.08,q+i*s,w*(.45+.38*z()),Math.max(2,s*.3));px.fillStyle='#c23a28';px.beginPath();px.arc(0,-h/2+6,4,0,7);px.fill();px.restore()};
 blatt(250,130,190,300,.02,'REGELN',11);blatt(255,18,75,95,-.04,'',8);blatt(345,16,75,95,.03,'',8);blatt(35,40,85,150,-.12,'',12,'#7b9a6b');blatt(140,60,90,110,.08,'',9,'#8a6f8f');blatt(80,330,85,115,.02,'INFO',7,'#b0483a');blatt(25,350,45,60,-.05,'',5);blatt(55,480,105,80,-.06,'',6);blatt(190,460,80,110,.05,'PLAN',7);blatt(320,460,120,85,-.02,'',6)}
const pinnZ=new T.MeshStandardMaterial({map:tex(pc),roughness:.95}),pinnwand=p=>{box(p,pinnB,1.2,1.5,.022,0,.42,0);const f=mesh(new T.PlaneGeometry(1.18,1.48),pinnZ,p,false);f.position.set(0,1.17,.0125);for(const s of[-1,1]){box(p,pinnR,.03,1.95,.035,s*.61,0,0);box(p,pinnR,.05,.03,.06,s*.61,1.93,0);box(p,pinnR,1.22,.028,.035,0,s>0?1.91:.405,0);box(p,pinnR,.05,.07,.05,s*.61,1.13,0)}};
/* Gasflasche 11 kg mit Kragen */
const gas11=p=>{cyl(p,red,.125,.125,.03,0,0,0,24);cyl(p,red,.15,.15,.38,0,.03,0,28);cyl(p,red,.15,.06,.07,0,.41,0,28);cyl(p,messM,.02,.02,.06,0,.48,0,12);tube([0,.525,0],[.05,.525,0],.012,messM,p,8);cyl(p,dark,.025,.025,.015,0,.54,0,14);const g=new T.CylinderGeometry(.085,.085,.12,24,1,true,.5,5.3);mesh(g,kragM,p).position.y=.53},kragM=mat(0xb93322,.6,{side:T.DoubleSide});
/* Klappbares Handwaschbecken nach Foto: zwei Holzböcke mit Drehbolzen, Hahnbalken mit Ablage, Plane als Rinne zwischen zwei Stangen */
const holzA=mat(0x8f8068,.9),holzN=mat(0xd9ad6b,.75),lackG=mat(0xf2d318,.7),lackN=mat(0x2f9a3c,.7),planG=mat(0xf0a527,.6,{side:T.DoubleSide}),planS=mat(0x23262a,.6,{side:T.DoubleSide}),seilR=mat(0xe2502f,.8),rohrS=mat(0x17191b,.45);
const latte=(p,m,a,b,w,d)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),o=mesh(new T.BoxGeometry(w,v.length(),d),m,p);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o};
const klappbecken=p=>{const V=y=>.42*(1-y/1.22),Hi=y=>-.42*(1-y/1.22);
 for(const q of[-1,1]){const x=q*.76,y=q*.7;latte(p,holzA,[x,0,V(0)],[x,1.42,V(1.42)],.05,.075);latte(p,lackG,[x,1.12,V(1.12)],[x,1.29,V(1.29)],.053,.078);latte(p,lackN,[x,.66,V(.66)],[x,.79,V(.79)],.053,.078);
  latte(p,holzA,[y,0,Hi(0)],[y,1.3,Hi(1.3)],.05,.075);latte(p,lackG,[y,1.12,Hi(1.12)],[y,1.305,Hi(1.305)],.053,.078);const b=cyl(p,steel,.022,.022,.012,q*.788,1.22,0,14);b.rotation.z=Math.PI/2;
  latte(p,holzA,[q*.73,.74,-.42],[q*.73,.7,.47],.035,.05);tube([q*.7,.72,-.3],[q*.7,.86,Hi(.86)],.008,seilR,p,6);tube([q*.755,.72,-.3],[q*.73,.86,Hi(.86)],.008,seilR,p,6);tube([q*.7,.68,-.16],[q*.76,.79,-.16],.008,seilR,p,6)}
 box(p,holzA,1.48,.1,.045,0,1.02,0);box(p,holzN,1.2,.035,.17,0,1.12,.015);box(p,holzA,.38,.055,.018,.4,1.1,.108);
 for(const[z,y]of[[.33,.745],[-.33,.775]]){box(p,holzA,1.66,.03,.045,0,y,z);box(p,holzA,1.66,.022,.03,0,y-.024,z)}
 const F=[[-.66,-.55,planG],[-.55,-.1,planS],[-.1,.4,planG],[.4,.66,planS]];for(const[a,b,m]of F){surf((u,v)=>{const x=a+(b-a)*u,t=v*2-1;return[x,.775-.03*v-(.24+.03*(x+.66))*(1-t*t),-.33+.66*v]},4,24,(u,v)=>[u,v],m,p);surf((u,v)=>{const x=a+(b-a)*u;return[x,.77-v*(.15-.05*(x+.66)),.355+.02*Math.sin(v*2+x*3)]},4,4,(u,v)=>[u,v],m,p)}
 for(const[x,e]of[[-.48,[-.6,.8,.12]],[0,[-.11,1.02,.13]],[.46,[.66,.9,.14]]]){tube([x,1.05,.02],[x,1.05,.1],.014,messM,p,10);tube([x,1.06,.1],[x,.96,.105],.013,silberM,p,10);cyl(p,silberM,.02,.02,.025,x,.955,.105,12);cyl(p,seilR,.016,.016,.02,x,1.065,.1,10);tube([x,1.075,.1],[x-(x>.1?-.03:.09),1.07,.12],.008,rohrS,p,6);if(x)tube([x-(x>.1?-.03:.09),1.07,.12],e,.019,rohrS,p,12)}
 tube([-.7,1.0,-.04],[.5,1.05,-.04],.013,rohrS,p,8)};
/* Schlafplatz: Isomatte mit Mumienschlafsack, Kopf hinten; die Farbe wechselt je Objekt */
const matteM=mat(0x4f6f7d,.9),sackI=mat(0xc9b48a,.95),sackM=[0x2f5d8a,0x9a3b2e,0x3f6b45,0x5b4a78].map(c=>mat(c,.8)),kissM=mat(0xe6e0d2,.95);
const schlaf=(p,it)=>{const n=[...String(it.id||'')].reduce((s,c)=>s+c.charCodeAt(0),0)%4,m=sackM[n];box(p,matteM,.6,.075,2,0,0,0);for(let i=0;i<9;i++)box(p,matteM,.58,.006,.13,0,.075,-.88+i*.22);p=auf(p,.05,0,()=>{});
 /* Halbbreite und Höhe entlang der Länge: v=0 Schulter, v=1 Fuß */
 const B=v=>v>.93?.17*Math.sqrt(Math.max(0,1-((v-.93)/.07)**2))+.02:.29-.12*Math.max(0,v-.12)/.81,H=v=>(.17-.05*v)*(v>.9?Math.sqrt(Math.max(.05,1-((v-.9)/.105)**2)):1)*(.93+.07*Math.abs(Math.cos(v*30)));
 surf((u,v)=>{const a=Math.PI*u;return[Math.cos(a)*B(v),.03+Math.sin(a)*H(v),-.6+v*1.56]},18,60,(u,v)=>[u,v],m,p);
 const k=mesh(new T.CylinderGeometry(.3,.3,.03,28,1,false,Math.PI/2,Math.PI),m,p);k.position.set(0,.03,-.6);k.rotation.x=0;k.scale.z=.9;const o=mesh(new T.SphereGeometry(1,20,12),sackI,p);o.scale.set(.26,.13,.05);o.position.set(0,.045,-.6);
 const q=mesh(new T.SphereGeometry(1,20,12),kissM,p);q.scale.set(.2,.055,.13);q.position.set(0,.095,-.74);tube([.1,.2,-.58],[.13,.165,.1],.006,deckM,p,6)};
const C=[
 ['Zelte','sg300','Lanco SG 300',5.9,6,2.85,tent(1.94,2.85,3),{kg:96,tent:1}],
 ['Zelte','sg500','Lanco SG 500',5.9,10,2.85,tent(1.9,2.85,5),{kg:134,tent:1}],
 ['Zelte','sg20','Lanco SG 20',4.7,5,2.5,tent(1.73,2.5,2),{kg:71,tent:1}],
 ['Zelte','sg30','Lanco SG 30',5.6,6,2.7,tent(1.73,2.7,3),{kg:90,tent:1}],
 ['Zelte','sg40','Lanco SG 40',5.64,8,2.7,tent(1.73,2.7,4),{tent:1}],
 ['Zelte','sg50','Lanco SG 50',5.6,10,2.7,tent(1.7,2.7,5),{kg:131,tent:1}],
 ['Zelte','party2','Partyzelt 4 × 2 m',4,2,3.1,party,{tent:1,kind:'party'}],
 ['Zelte','party6','Partyzelt 4 × 6 m',4,6,3.1,party,{tent:1,kind:'party'}],
 ['Zelte','party10','Partyzelt 4 × 10 m',4,10,3.1,party,{tent:1,kind:'party'}],
 ['Zelte','thurgau','Tortuga Thurgau',2.5,4,2,haus,{tent:1,kind:'haus'}],
 ['Zelte','pav','Faltpavillon 3 × 3 m',3,3,3.1,(p,i)=>{legs(p,alu,i.w,2.1,i.l,.025);const r=new T.Group();r.name='skin';p.add(r);const o=mesh(new T.ConeGeometry(i.w/Math.SQRT2,.85,4,1,true),pavM,r);o.rotation.y=Math.PI/4;o.position.y=2.68;for(const s of[-1,1]){box(r,pavM,i.w,.25,.02,0,2.02,s*i.l/2);box(r,pavM,.02,.25,i.l,s*i.w/2,2.02,0)}},{col:1}],
 ['Zelte','stretch','Stretchzelt',10,15,4,stretch,{col:1,sand:1,size:1,high:1}],
 ['Boden','platte','Bodenplatten 1 × 1 m',6,6,.04,(p,i)=>tiles(p,i.w,i.l,1,.06,.012,plate),{size:1,floor:1}],
 ['Boden','fahr','Fahrplatte 3 × 1 m',1,3,.04,(p,i)=>box(p,plate2,1,.06,3),{}],
 ['Lager','pal','Europalette',.8,1.2,.144,(p,it)=>{for(let i=0;i<5;i++)box(p,wd,.12,.022,1.2,-.34+i*.17,.122,0);for(const z of[-.53,0,.53]){box(p,wd2,.8,.022,.1,0,.1,z);for(const x of[-.33,0,.33])box(p,wd2,.1,.1,.12,x,0,z)};beladen(p,it)},{pal:1}],
 ['Lager','fass30','Blaues Fass 30 l',.32,.32,.51,fass,{fass:1}],
 ['Lager','fass60','Blaues Fass 60 l',.4,.4,.62,fass,{fass:1}],
 ['Lager','roll','Rollwagen, 4 Ebenen',.72,.82,1.65,roll,{roll:1}],
 ['Boden','flaeche','Freie Fläche',4,4,.02,(p,i)=>{const o=mesh(new T.PlaneGeometry(i.w,i.l),custom,p,false);o.rotation.x=-Math.PI/2;o.position.y=.066},{size:1}],
 ['Küche','tisch','Arbeitstisch',2,.7,.9,(p,i)=>{legs(p,steel,i.w,.88,i.l);box(p,steel,i.w,.03,i.l,0,.87,0);box(p,steel,i.w-.1,.02,i.l-.1,0,.25,0)},{size:1}],
 ['Küche','kocher','Hockerkocher mit Topf',.6,.6,1,(p,it)=>{if(it.v)return kocher(p,it);legs(p,dark,.58,.42,.58,.02);box(p,dark,.58,.05,.58,0,.4,0);cyl(p,steel,.27,.27,.48,0,.46,0,28);cyl(p,steel,.28,.27,.03,0,.94,0,28);cyl(p,dark,.03,.03,.05,0,.97,0,10);for(const s of[-1,1])tube([s*.27,.8,-.06],[s*.27,.8,.06],.02,dark,p)}],
 ['Küche','paella','Paellabrenner mit Pfanne 90 cm',1.04,1.04,.84,paella],
 ['Küche','spuele','Spültisch, Becken links, Ablage rechts',1.4,.7,.95,spueltisch],
 ['Küche','ausgabe','Ausgabe: Doppelbank mit Töpfen und GN',2.2,.5,1.05,ausgabe,{bb:2}],
 ['Möbel','btisch','Biertisch 220 × 50 cm',2.2,.5,.77,(p,i)=>{biertisch(p,.5);zweck(p,i,[[.77,.5]])},{zw:1,bt:1}],
 ['Möbel','btisch70','Biertisch 220 × 70 cm',2.2,.7,.77,(p,i)=>{biertisch(p,.7);zweck(p,i,[[.77,.7]])},{zw:1,bt:1}],
 ['Möbel','bbank','Bierbank 220 × 25 cm',2.2,.25,.47,(p,i)=>{bierbank(p);zweck(p,i,[[.47,.25]])},{zw:1,bb:1}],
 ['Möbel','regalt','Regal: Biertisch + Bank',2.2,.5,1.24,regalT,{zw:2,bt:1,bb:1}],
 ['Möbel','regal2','Regal aus 2 Bierbänken',2.2,.25,.94,regalB(2),{zw:2,bb:2}],
 ['Möbel','regal3','Regal aus 3 Bierbänken',2.2,.25,1.41,regalB(3),{zw:2,bb:3}],
 ['Möbel','bier','Bierzeltgarnitur',2.2,1.5,.77,p=>{biertisch(p,.5);for(const q of[-1,1])bierbank(p,q*.62)},{bt:1,bb:2}],
 ['Möbel','pinn','Pinnwand 120 × 150 cm',1.27,.06,1.96,pinnwand],
 ['Möbel','schlaf','Schlafplatz: Isomatte + Schlafsack',.6,2,.27,schlaf],
 ['Küche','kuehl','Kühlanhänger',2,3.6,2.4,p=>{box(p,white,1.9,1.85,3,0,.5,.1);box(p,steel,.95,1.6,.03,0,.6,1.62);wheel(p,-.9,.1,.32);wheel(p,.9,.1,.32);tube([0,.5,-1.4],[0,.45,-1.8],.04,dark,p);box(p,dark,.9,.5,.3,0,1.6,-1.5)}],
 ['Wasser','ibc','Trinkwasser-IBC 1000 l',1.2,1,1.16,p=>tank(p,pvc)],
 ['Wasser','ibcab','Abwasser-IBC 1000 l',1.2,1,1.16,p=>tank(p,mat(0x7a7466,.7))],
 ['Wasser','stand','Hydrant mit Standrohr',.5,.5,1.1,p=>{cyl(p,dark,.2,.2,.03);cyl(p,red,.04,.04,.95);tube([-.18,.85,0],[.18,.85,0],.035,red,p);for(const s of[-1,1])cyl(p,steel,.03,.03,.09,s*.18,.86,0)}],
 ['Wasser','zapf','Zapfstelle, 4 Hähne',1.2,.6,1.2,p=>{legs(p,steel,1.2,.75,.6);box(p,steel,1.2,.12,.6,0,.68,0);tube([-.6,1.1,-.1],[.6,1.1,-.1],.025,blue,p);for(let i=0;i<4;i++)tube([-.45+i*.3,1.1,-.1],[-.45+i*.3,1,.05],.015,steel,p);for(const s of[-1,1])tube([s*.55,.75,-.1],[s*.55,1.1,-.1],.02,steel,p)},{alt:1}],
 ['Wasser','warm','Durchlauferhitzer am Rollwagen',.72,1.05,1.65,erhitzer],
 ['Wasser','hwb','Handwaschbecken Metall, Ablage rechts, auf Klappböcken',.98,.7,1.15,handbecken],
 ['Wasser','klapp','Klapp-Handwaschbecken, 3 Hähne',1.7,.95,1.42,klappbecken],
 ['Wasser','pump','Abwasserpumpe in Baustoffwanne',.79,.5,.5,p=>{wanne(p,0,0,.75,.46,.32);cyl(p,blue,.085,.095,.2,-.12,.03,0,20);cyl(p,dark,.09,.09,.03,-.12,.02,0,20);cyl(p,dark,.06,.085,.05,-.12,.23,0,20);tube([-.17,.28,0],[-.07,.28,0],.012,dark,p);const h=(L,r,m)=>{for(let i=1;i<L.length;i++)tube(L[i-1],L[i],r,m,p,10)};h([[-.03,.08,0],[.03,.12,0],[.05,.4,0],[.12,.47,0],[.24,.47,0],[.36,.38,0],[.42,.2,0],[.43,.03,0]],.022,mat(0x8a6a3c,.7));h([[-.12,.28,.03],[-.16,.42,.12],[-.2,.37,.24],[-.22,.02,.28]],.007,dark);const o=mesh(new T.SphereGeometry(.045,14,10),orange,p);o.position.set(.12,.21,.1)}],
 ['Wasser','fett','Fettabscheider',.9,.6,.6,p=>{box(p,mat(0x6a6f66),.9,.55,.6);box(p,steel,.86,.04,.56,0,.55,0)}],
 ['Strom','gen','Stromerzeuger',1,1.9,1.2,p=>{box(p,dark,1,.15,1.9);box(p,orange,.95,.95,1.8,0,.15,0);box(p,dark,.7,.5,.02,0,.35,.91);cyl(p,dark,.04,.04,.2,.25,1.1,-.6)}],
 ['Strom','vert','Stromverteiler',.6,.5,1.1,p=>{legs(p,dark,.6,.35,.5);box(p,orange,.6,.7,.4,0,.35,0);for(let i=0;i<6;i++){const o=cyl(p,i<3?red:blue,.05,.05,.05,-.18+(i%3)*.18,.5+(i/3|0)*.22,.2,12);o.rotation.x=Math.PI/2}}],
 ['Strom','sich','Sicherungskasten',.45,.3,1.4,p=>{for(const x of[-.16,.16]){tube([x,0,-.04],[x,1.35,-.04],.016,steel,p);tube([x,.02,-.14],[x,.02,.14],.016,steel,p)}box(p,mat(0xb9bec1,.5),.42,.56,.17,0,.8,.04);box(p,deckM,.34,.13,.006,0,1.14,.126);for(let i=0;i<7;i++)box(p,white,.036,.08,.012,-.135+i*.045,1.165,.128);for(let i=0;i<7;i++)box(p,i<1?red:blue,.012,.03,.012,-.135+i*.045,1.19,.137);for(let i=0;i<3;i++){const o=cyl(p,i<1?red:blue,.045,.045,.05,-.13+i*.13,.93,.125,18);o.rotation.x=Math.PI/2}const b=mesh(new T.ShapeGeometry(new T.Shape([[.012,.05],[-.032,-.008],[-.004,-.008],[-.014,-.05],[.032,.012],[.004,.012]].map(q=>new T.Vector2(...q)))),deckM,p,false),v=box(p,mat(0xf5c518,.5),.13,.13,.004,.12,1.0-.0,.127);v.visible=true;b.position.set(.12,1.065,.1315)}],
 ['Strom','mast','Lichtmast 4 m',.9,.9,4.1,p=>{for(let i=0;i<3;i++){const a=i*2.094;tube([Math.sin(a)*.45,0,Math.cos(a)*.45],[0,.9,0],.02,steel,p)}tube([0,.1,0],[0,4,0],.025,steel,p);box(p,lampM,.5,.18,.12,0,3.95,.05)},{lamp:1}],
 ['Gas','gass1','Gasflasche 11 kg',.3,.3,.59,gas11],
 ['Gas','gass2','Gasschrank, 2 Flaschen',.835,.4,1.485,gasschrank,{kind:'schrank'}],
 ['Gas','gas','Gasflasche 33 kg',.32,.32,1.3,p=>flasche(p)],
 ['Platz','wc','Mobiltoilette',1.1,1.1,2.3,p=>{box(p,blue,1.1,2.1,1.1);box(p,white,1.12,.12,1.12,0,2.1,0);box(p,white,.75,1.9,.02,0,.1,.555);box(p,dark,.05,.12,.03,.28,1,.57)}],
 ['Platz','tonne','Mülltonne 240 l',.58,.74,1.07,tonne,{mu:1}],
 ['Platz','muell','Müllcontainer 1100 l',1.37,1.1,1.45,container,{mu:1}],
 ['Platz','drei','Dreifach-Mülleimer',.965,.364,.8,dreifach],
 ['Platz','feuer','Feuerlöscher',.3,.3,1,p=>{tube([0,0,0],[0,1,0],.02,steel,p);cyl(p,red,.08,.08,.45,0,.3,.1,16);cyl(p,dark,.03,.03,.1,0,.75,.1,10)}],
 ['Fahrzeuge','m90','MAN M90 14.232',2.5,9.75,3.95,m90,{size:1,high:1}],
 ['Fahrzeuge','m90a','Anhänger zum M90',2.5,9.1,3.95,m90a,{size:1,high:1}],
 ['Fahrzeuge','trans','Transporter',2,5.5,2.6,p=>{box(p,white,2,2.1,3.7,0,.45,-.85);box(p,white,2,1.1,1.7,0,.45,1.85);const o=box(p,dark,1.8,.8,.05,0,1.5,1.25);o.rotation.x=-.5;for(const x of[-.9,.9])for(const z of[-1.7,1.7])wheel(p,x,z,.36)}],
 ['Fahrzeuge','lkw','LKW 14 t',2.5,8.5,3.5,p=>{box(p,mat(0x5f6f56),2.5,2.5,6.2,0,1,-1.1);box(p,orange,2.4,2.2,1.9,0,.6,3.2);box(p,dark,2.1,.8,.04,0,1.8,4.16);box(p,dark,1,.3,8,0,.6,-.2);for(const x of[-1.1,1.1])for(const z of[-2.6,3.1])wheel(p,x,z,.5)}],
 ['Platz','mensch','Person 1,80 m',.6,.4,1.8,p=>{const sk=mat(0xc99673,.8),ja=red,ho=mat(0x2e3a4c),cap=(r,l,m,x,y,z,rz=0)=>{const o=mesh(new T.CapsuleGeometry(r,l,5,12),m,p);o.position.set(x,y,z);o.rotation.z=rz;return o};for(const s of[-1,1]){cap(.075,.62,ho,s*.1,.5,0);cap(.05,.14,dark,s*.1,.05,.05).rotation.x=1.57;cap(.048,.5,ja,s*.255,1.17,0,s*.12);cap(.042,.06,sk,s*.3,.82,.01)}cap(.15,.34,ja,0,1.18,0).scale.set(1.2,1,.78);cap(.14,.03,ho,0,.93,0).scale.set(1.1,1,.8);cap(.05,.06,sk,0,1.52,0);cap(.092,.05,sk,0,1.67,.01);const h=mesh(new T.SphereGeometry(.102,16,10,0,6.3,0,1.6),dark,p);h.position.set(0,1.697,-.008)}],
 ['Platz','box','Eigenes Objekt',2,2,2,(p,i)=>box(p,custom,i.w,i.h,i.l),{size:1,high:1}]
].map(([cat,t,name,w,l,h,make,o={}])=>({cat,t,name,w,l,h,make,...o})),byT=Object.fromEntries(C.map(c=>[c.t,c]));

const LT={trink:{name:'Trinkwasser',c:0x1f6fd0},warm:{name:'Warmwasser',c:0xd0362a},abw:{name:'Abwasser',c:0x6b5a3e},ein:{name:'Strom einphasig 230 V',c:0x2b2f36},dreh:{name:'Drehstrom 400 V',c:0x7a35c0},strom:{name:'Stromkabel ohne Angabe',c:0xf08a1c,alt:1},gas:{name:'Gasleitung',c:0xe8cf2a},zaun:{name:'Bauzaun',c:0x8d9598},weg:{name:'Weg 3,5 m breit',c:0xe9dfc4},mass:{name:'Maßlinie',c:0xc02f18}};
for(const q of Object.values(LT))q.m=mat(q.c,.6);LT.zaun.f=mat(0x3a3f40,.7);LT.weg.m.transparent=true;LT.weg.m.opacity=.6;LT.weg.m.polygonOffset=true;LT.weg.m.polygonOffsetFactor=-2;

const plan=new T.Group();scene.add(plan);
const hitM=new T.MeshBasicMaterial({visible:false});
/* Fasst alle Teile eines Objekts je Material zusammen: aus rund 150 Zeichenaufrufen je Zelt werden etwa 10 */
const fuse=p=>{p.updateMatrixWorld(true);const G=new Map(),old=[];p.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material))return;let a=o,s=false;while(a&&a!==p){if(a.name==='skin')s=true;a=a.parent}const k=o.material.uuid+(s?'s':'')+(o.castShadow?'c':'');(G.get(k)||G.set(k,{m:o.material,s,c:o.castShadow,L:[]}).get(k)).L.push(o);old.push(o)});
 const sk=new T.Group();sk.name='skin';for(const{m,s,c,L}of G.values()){const A=L.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return g.applyMatrix4(o.matrixWorld)}),n=A.reduce((t,g)=>t+g.attributes.position.count,0),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let i=0;for(const g of A){P.set(g.attributes.position.array,i*3);N.set(g.attributes.normal.array,i*3);if(g.attributes.uv)U.set(g.attributes.uv.array,i*2);i+=g.attributes.position.count}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));mesh(g,m,s?sk:p,c)}
 for(const o of old){o.parent.remove(o);if(!o.geometry.userData.keep)o.geometry.dispose()}for(const g of[...p.children])if(g.isGroup)p.remove(g);p.add(sk)};
/* Bodenplane: liegt flach am Boden, Bodenplatten (Oberkante 6 cm gezeichnet) liegen sichtbar darauf. Beim Thurgau gehört sie zum Zelt, sonst ist sie Zubehör */
const planeAn=it=>{const c=byT[it.t];return!!c&&!!(c.tent||c.col)&&(it.bo??c.kind==='haus')};
const bodenplane=(p,it)=>{const w=it.w-.06,l=it.l-.06,nx=Math.max(2,Math.round(w*4)),nz=Math.max(2,Math.round(l*4)),id=(u,v)=>[u,v];surf((u,v)=>[(u-.5)*w,.028+.004*Math.sin(u*w*5+v*3)*Math.sin(v*l*4+u*2),(.5-v)*l],nx,nz,id,tubM,p).castShadow=false;
 for(const x of[-1,1])surf((u,v)=>[x*(w/2-.03+u*.06),.036,(.5-v)*l],1,1,id,bandM,p).castShadow=false;for(const z of[-1,1])surf((u,v)=>[(u-.5)*w,.036,z*(l/2-.03)+(.5-v)*.06],1,1,id,bandM,p).castShadow=false};
const makeItem=it=>{const c=byT[it.t];if(!c)return null;const p=new T.Group();c.make(p,it);if(planeAn(it))bodenplane(p,it);if(it.f)faerben(p,it.f);fuse(p);if(DRAUSSEN.has(c.t)||c.cat==='Fahrzeuge')p.traverse(o=>{if(o.isMesh)o.material=mitSchnee(o.material)});const h=new T.Mesh(new T.BoxGeometry(Math.max(it.w,.5),Math.max(it.h,.3),Math.max(it.l,.5)),hitM);h.position.y=Math.max(it.h,.3)/2;p.add(h);p.userData={it,hit:h};
 if((c.tent||c.lamp)&&lamps.length<5){const l=new T.PointLight(0xffb765,0,c.lamp?22:15,1.6);l.position.set(0,c.lamp?3.8:2.2,c.lamp?.3:0);p.add(l);lamps.push(l);p.userData.lamp=l}
 pose(p);plan.add(p);return p};
const pose=p=>{const i=p.userData.it;p.position.set(i.x,0,i.z);p.rotation.y=(180-i.r)*Math.PI/180};
const kill=p=>{const l=p.userData.lamp;if(l)lamps.splice(lamps.indexOf(l),1);dispose(p)};
const len=P=>{let s=0;for(let i=2;i<P.length;i+=2)s+=Math.hypot(P[i]-P[i-2],P[i+1]-P[i-1]);return s};
/* Y-Stück: Rohrstück in Richtung der durchgehenden Leitung (w0) mit Abzweig in Richtung w1. Absperrhahn: Kugelhahn mit rotem Hebel */
const mitteH=f=>f>1?.13:.045,muffe=(p,m,x,z,w,f)=>{const g=new T.Group();g.position.set(x,mitteH(f),z);g.rotation.y=w;p.add(g);return(a,b,r,q=m)=>tube([0,0,a*f],[0,0,b*f],r*f,q,g,14)};
const yStueck=(p,m,x,z,w0,w1,f)=>{const a=muffe(p,m,x,z,w0,f),b=muffe(p,m,x,z,w1,f);a(-.17,.17,.062);for(const s of[-1,1])a(s*.13,s*.18,.076,steel);b(0,.19,.062);b(.15,.2,.076,steel)};
const hahn=(p,x,z,w,f)=>{const a=muffe(p,messM,x,z,w,f);a(-.12,.12,.06);for(const s of[-1,1])a(s*.09,s*.14,.078);const g=new T.Group();g.position.set(x,0,z);g.rotation.y=w;p.add(g);const k=mesh(new T.SphereGeometry(.082*f,14,10),messM,g);k.position.y=mitteH(f);cyl(g,steel,.018*f,.018*f,.07*f,0,.115*f,0,10);box(g,red,.05*f,.022*f,.26*f,0,.18*f,.09*f)};
/* Mehrfachstecker längs des Kabels: 230 V weiße Leiste mit Schaltern und vier Dosen, 400 V schwarzer Block mit drei roten CEE-Dosen */
const stecker=(p,t,x,z,w,f)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=w;p.add(g);const y=f>1?.27:.1;if(t==='dreh'){box(g,deckM,.17*f,y+.02*f,.4*f);for(const q of[-.13,0,.13]){cyl(g,red,.05*f,.05*f,.03*f,0,y+.02*f,q*f,16);cyl(g,dark,.034*f,.034*f,.006*f,0,y+.05*f,q*f,14)}}
 else{box(g,white,.12*f,y,.44*f);box(g,red,.05*f,.012*f,.035*f,0,y,-.185*f);for(const q of[-.11,-.01,.09,.19]){cyl(g,greyM,.043*f,.043*f,.004*f,0,y,(q-.02)*f,16);cyl(g,dark,.032*f,.032*f,.004*f,0,y+.003*f,(q-.02)*f,14)}}};
const STROM=new Set(['ein','dreh','strom']);
const makeLine=(ln,fat,W0=[])=>{const q=LT[ln.t],g=new T.Group(),P=ln.p;g.userData={ln};if(!q)return g;
 for(let i=2;i<P.length;i+=2){const a=[P[i-2],P[i-1]],b=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;const an=Math.atan2(b[0]-a[0],b[1]-a[1]),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  if(ln.t==='weg'){const o=mesh(new T.PlaneGeometry(3.5,l+(i<P.length-2?1:0)),q.m,g,false);o.rotation.set(-Math.PI/2,0,an);o.position.set(cx,.03+i*.0004,cz)}
  else if(ln.t==='zaun'){const n=Math.max(1,Math.ceil(l/3.5-.02)),s=l/n;for(let j=0;j<n;j++){const o=new T.PlaneGeometry(s-.08,1.85),uv=o.attributes.uv;for(let v=0;v<uv.count;v++)uv.setXY(v,uv.getX(v)*14,uv.getY(v)*8);const f=mesh(o,wire,g),k=(j+.5)/n;f.position.set(a[0]+(b[0]-a[0])*k,1.05,a[1]+(b[1]-a[1])*k);f.rotation.y=an-Math.PI/2}for(let j=0;j<=n;j++){const k=j/n,x=a[0]+(b[0]-a[0])*k,z=a[1]+(b[1]-a[1])*k;tube([x,0,z],[x,2,z],.022,steel,g,6);const f=box(g,plate,.22,.13,.65,x,0,z);f.rotation.y=an+Math.PI/2}
   if(fat)tube([a[0],.16,a[1]],[b[0],.16,b[1]],.13,LT.zaun.f,g,6)}
  else{const r=fat?.13:ln.t==='mass'?.025:.045,y=ln.t==='mass'?.12:r;tube([a[0],y,a[1]],[b[0],y,b[1]],r,q.m,g,8);if(i<P.length-2||ln.t==='mass'){const s=mesh(new T.SphereGeometry(r*(ln.t==='mass'?2.2:1.02),10,8),q.m,g);s.position.set(b[0],y,b[1])}if(i===2&&ln.t==='mass'){const s=mesh(new T.SphereGeometry(r*2.2,10,8),q.m,g);s.position.set(a[0],y,a[1])}}}
 /* Kupplung an jedem Punkt, der an einem Objekt hängt */
 (ln.d||[]).forEach((d,k)=>{if(!d)return;if(d[3]==='y'&&STROM.has(ln.t))return W0[k]===null?undefined:stecker(g,ln.t,P[k*2],P[k*2+1],W0[k]||0,fat?2.4:1);if(d[3]==='y'){const n=k?k-1:1;return yStueck(g,q.m,P[k*2],P[k*2+1],W0[k]||0,P.length>2?Math.atan2(P[n*2]-P[k*2],P[n*2+1]-P[k*2+1]):(W0[k]||0)+.8,fat?2.4:1)}const r=fat?.2:.085;cyl(g,q.m,r,r,.05,P[k*2],0,P[k*2+1],18);cyl(g,steel,r*.6,r*.6,.12,P[k*2],0,P[k*2+1],14)});
 for(const[k,f]of ln.h||[]){const s=HELF.aufLinie(P,k,f);if(s)STROM.has(ln.t)?stecker(g,ln.t,...s,fat?2.4:1):hahn(g,...s,fat?2.4:1)}
 plan.add(g);return g};
const showTrees=v=>{env&&env.traverse(o=>{if(o.name==='tree')o.visible=v});shadow()};
const showSkin=v=>{for(const g of plan.children)for(const o of g.children)if(o.name==='skin')o.visible=v&&!g.userData.it?.hs;shadow()};

/* ---------- Auswahlrahmen und Raster ---------- */
const selM=new T.MeshBasicMaterial({color:0xe2371d,depthTest:false,transparent:true}),sel=new T.Group();sel.renderOrder=9;scene.add(sel);
const mitM=new T.LineBasicMaterial({color:0xe2371d,depthTest:false,transparent:true,opacity:.75}),mitL=new T.LineSegments(new T.BufferGeometry(),mitM);mitL.renderOrder=9;mitL.frustumCulled=false;mitL.visible=false;scene.add(mitL);
const outline=(it,far,mit=[])=>{mitL.visible=!!(it&&mit.length);if(mitL.visible){const A=[];for(const i of mit){const a=(180-i.r)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),E=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const x=u*(i.w/2+.03),z=v*(i.l/2+.03);return[i.x+x*c+z*s,.09,i.z-x*s+z*c]});E.forEach((e,k)=>A.push(...e,...E[(k+1)%4]))}mitL.geometry.dispose();mitL.geometry=new T.BufferGeometry();mitL.geometry.setAttribute('position',new T.Float32BufferAttribute(A,3))}
 while(sel.children.length){sel.children[0].geometry.dispose();sel.remove(sel.children[0])}if(!it)return touch();const t=Math.max(.035,far*.0035),w=it.w/2+.1,l=it.l/2+.1,add=(a,b,x,z)=>{const o=new T.Mesh(new T.BoxGeometry(a,.02,b),selM);o.position.set(x,.08,z);o.renderOrder=9;sel.add(o)};add(w*2,t,0,-l);add(w*2,t,0,l);add(t,l*2,-w,0);add(t,l*2,w,0);const c=new T.Mesh(new T.ConeGeometry(t*4,t*8,3),selM);c.rotation.x=Math.PI/2;c.position.set(0,.08,l+t*6);c.renderOrder=9;sel.add(c);sel.position.set(it.x,0,it.z);sel.rotation.y=(180-it.r)*Math.PI/180;touch()};
const dockM=selM.clone();dockM.color.set(0x2f8f3a);const hand=new T.Group();scene.add(hand);const handles=(P,far,D)=>{while(hand.children.length){hand.children[0].geometry.dispose();hand.remove(hand.children[0])}if(P)for(let i=0;i<P.length;i+=2){const o=new T.Mesh(new T.SphereGeometry(Math.max(.12,far*.009),16,12),D?.[i/2]?dockM:selM);o.position.set(P[i],.15,P[i+1]);o.renderOrder=9;hand.add(o)}touch()};
const grid=new T.Group(),gl=(n,s,c,o)=>{const q=new T.GridHelper(n*s,n,c,c);q.material.transparent=true;q.material.opacity=o;q.material.depthWrite=false;q.position.y=.02;grid.add(q)};gl(80,1,0xffffff,.22);gl(16,5,0xffffff,.5);grid.visible=false;scene.add(grid);
/* Weihnachtsbaum: feste Kulisse, kein Objekt im Plan. Nordmanntanne 5 m mit Kugeln, Lichtern und Stern; die Lichter leuchten bei Dämmerung stärker */
const xmasL=new T.MeshStandardMaterial({color:0xffe6a8,emissive:0xffc65a,emissiveIntensity:.9,roughness:.4}),xmas=new T.Group();xmas.visible=false;scene.add(xmas);
{const g1=beschneit(mat(0x1f4a2b,.95,{side:T.DoubleSide}),.42,.45,.9),g2=beschneit(mat(0x2b5c34,.95,{side:T.DoubleSide}),.42,.45,.9),H=4.6,N=11,rad=y=>1.7*Math.pow(1-(y-.45)/(H-.45),.88)+.03,zuf=k=>{const s=Math.sin(k*127.1)*43758.5453;return s-Math.floor(s)};
 cyl(xmas,barkM,.11,.05,H-.4,0,0,0,10);cyl(xmas,mat(0x7a2520,.7),.3,.36,.34,0,0,0,24);
 for(let e=0;e<N;e++)for(const h of[0,1]){const y=.5+(e+h*.5)*(H-.75)/N,r=rad(y)*(h?.93:1),zack=Math.max(9,Math.round(26*r/1.7)),hoch=.5+.34*r;surf((u,v)=>{const k=Math.round(u*zack*2)%(zack*2),sp=k%2,q=zuf(e*37+k+h*911),R0=r*(sp?.68+.08*q:.92+.14*q),a=u*2*Math.PI+e*1.7+h*.4;return[Math.cos(a)*R0*(1-v),y+hoch*Math.pow(v,.8)-(1-v)*(sp?-.05:.1+.07*q),Math.sin(a)*R0*(1-v)]},zack*2,4,(u,v)=>[u,v],h?g1:g2,xmas)}
 const pkt=(i,n,o)=>{const t=(i+.5)/n,y=.55+(1-Math.sqrt(1-t*.985))*(H-.6),a=i*2.39996+o,r=rad(y)*.95+.02;return[Math.cos(a)*r,y,Math.sin(a)*r]},inst=(geo,m,n,o,s,farbe)=>{const q=new T.InstancedMesh(geo,m,n);for(let i=0;i<n;i++){O.position.set(...pkt(i,n,o));O.rotation.set(0,0,0);O.scale.setScalar(s*(.85+.3*zuf(i+o)));O.updateMatrix();q.setMatrixAt(i,O.matrix);if(farbe)q.setColorAt(i,col.set(farbe[i%farbe.length]))}q.frustumCulled=false;xmas.add(q)};
 inst(new T.SphereGeometry(1,14,10),mat(0xffffff,.22,{metalness:.35}),70,.6,.062,[0xc4161c,0xd9a520,0xc4161c,0xe8e4da]);inst(new T.SphereGeometry(1,8,6),xmasL,190,2.1,.034);
 const st=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?.085:.21;st[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}for(const w of[0,Math.PI/2]){const o=mesh(new T.ExtrudeGeometry(st,{depth:.03,bevelEnabled:false}),xmasL,xmas,false);o.rotation.y=w;o.position.set(w?-.015:0,H+.16,w?0:-.015)}}
const baum=(x,z,an)=>{if(xmas.visible===an&&xmas.position.x===x&&xmas.position.z===z)return;xmas.position.set(x,0,z);xmas.visible=an;shadow()};
for(const m of new Set([skinM,pvcW,cotM,pavM,strM,...Object.values(FARBE).flatMap(q=>[...q.values()])]))beschneit(m);beschneit(gm,.93,.1,.5);beschneit(farM,.95,.1,.5);beschneit(roofM);for(const n of['ziegel','blechR','kies','kante','blechG','glatt'])beschneit(hausM[n],.95);beschneit(leafM,.8,.05,.7);
const schnee=an=>{sn.value=an?1:0;grass.visible=!an;touch()};
window.W3={schnee,baum,MUELL,FUELLUNG,LADUNG,lagen,palH,SCHNELL:[{cat:'Zelte',t:'stretch',name:'Stretchzelt',w:10,l:20,def:{l:20}},{cat:'Zelte',t:'stretch',name:'Stretchzelt',w:15,l:20,def:{w:15,l:20,h:4.5}},{cat:'Lager',t:'pal',name:'Palette mit Materialboxen',def:{la:'mat',lg:3}},{cat:'Lager',t:'pal',name:'Palette mit grünen Gemüsekisten',def:{la:'gem',lg:4}},{cat:'Lager',t:'pal',name:'Palette gemischt',def:{la:'mix',lg:4}},{cat:'Lager',t:'pal',name:'Palette mit 25-kg-Säcken',def:{la:'s25',lg:5}}],ZWECK,zweckOk,planeAn,T,ren,scene,cam,ctl,touch,shadow,isDirty:()=>dirty>0&&dirty--,buildEnv,mow,setSun,makeItem,pose,kill,makeLine,dispose,len,showSkin,showTrees,cut,outline,sel,handles,grid,C,byT,LT,plan,view,areaOf};
}
