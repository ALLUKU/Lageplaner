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
const[wc,w2]=cnv(128);w2.fillStyle='#fff';w2.fillRect(0,0,128,128);w2.fillStyle='#56626b';w2.fillRect(30,34,68,62);w2.fillStyle='#8b98a1';w2.fillRect(34,38,28,54);w2.fillRect(66,38,28,54);const winT=tex(wc);winT.repeat.set(1/3.2,1/3.2);
const wallM=[0xd9cdb8,0xc9b7a3,0xb9a08c,0xd8d6ce,0xc7c3b6].map(c=>mat(c,.95,{map:winT})),roofM=mat(0x77716a,1),steelM=mat(0x8d8a86,.6);
const fillC={urban:'#99968a',rail:'#7d756b',field:'#a39a58',park:'#6f8f42',meadow:'#7b9440',wood:'#4b5a2b',trees:'#6f8f42',sand:'#c9b184',pitch:'#5d8f55',paved:'#a39c8c',water:'#4d7690'},rank=Object.keys(fillC);
let env=null;
const buildEnv=(map,off=[0,0])=>{if(env)dispose(env);env=new T.Group();scene.add(env);seed=11;const mv=P=>P.map((v,i)=>v+off[i%2]);
 const A=(map?.a||[]).map(([t,p])=>[t,mv(p)]),r=(map?.r||[]).map(([w,t,p])=>[w,t,mv(p)]),B=(map?.b||[]).map(([h,p])=>[h,mv(p)]);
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
 const free=(x,z)=>!r.some(q=>q[1]!=='tunnel'&&dist(q[2],x,z)<q[0]/2+1.6)&&!B.some(b=>Math.abs(b[1][0]-x)<90&&Math.abs(b[1][1]-z)<90&&inside(b[1],x,z));
 for(const[t,p]of A){if(t!=='wood'&&t!=='trees')continue;const xs=p.filter((v,i)=>!(i%2)),zs=p.filter((v,i)=>i%2),c=[Math.max(-420,Math.min(...xs)),Math.min(420,Math.max(...xs)),Math.max(-420,Math.min(...zs)),Math.min(420,Math.max(...zs))];if(c[0]>=c[1]||c[2]>=c[3])continue;
  const gap=t==='wood'?5.5:11,n=Math.min(220,areaOf(p)/(gap*gap*2)|0);for(let i=0,q=0;i<n*14&&q<n&&trees.length<900;i++){const x=R(c[0],c[1]),z=R(c[2],c[3]);if(!inside(p,x,z)||Math.hypot(x,z)<9||trees.some(t=>Math.abs(t[0]-x)<gap&&Math.hypot(t[0]-x,t[1]-z)<gap)||!free(x,z))continue;trees.push([x,z,R(11,19)]);q++}}
 for(let a=0;a<6.283;a+=.035){const q=R(410,520);trees.push([Math.cos(a)*q,Math.sin(a)*q,R(13,22)])}
 trees.forEach(([x,z,h])=>{const a=(x+G/2)*k,b=(z+G/2)*k,s=h*.36*k,q=g.createRadialGradient(a,b,0,a,b,s);q.addColorStop(0,'rgba(18,28,8,.5)');q.addColorStop(1,'rgba(18,28,8,0)');g.fillStyle=q;g.fillRect(a-s,b-s,2*s,2*s)});gt.needsUpdate=true;
 for(let v=0;v<4;v++)for(const near of[true,false]){const L=trees.filter((t,i)=>i%4===v&&(Math.hypot(t[0],t[1])<70)===near);if(!L.length)continue;const a=new T.InstancedMesh(tg[v],leafM,L.length),b=new T.InstancedMesh(trunkG,barkM,L.length);
  L.forEach(([x,z,h],i)=>{const w=h*R(.9,1.15);O.position.set(x,0,z);O.rotation.set(0,R(6.28),0);O.scale.set(w,h,w);O.updateMatrix();a.setMatrixAt(i,O.matrix);b.setMatrixAt(i,O.matrix);a.setColorAt(i,col.setHSL(R(.21,.27),R(.3,.5),R(.4,.56),T.SRGBColorSpace))});a.castShadow=b.castShadow=a.receiveShadow=near;a.customDepthMaterial=depthM;a.frustumCulled=b.frustumCulled=false;a.name=b.name='tree';env.add(a,b)}
 B.forEach(([h,p],i)=>{const v=[];for(let j=0;j<p.length;j+=2)v.push(new T.Vector2(p[j],-p[j+1]));try{const o=mesh(new T.ExtrudeGeometry(new T.Shape(v),{depth:h,bevelEnabled:false}),[roofM,wallM[i%5]],env,Math.hypot(p[0],p[1])<70);o.rotation.x=-Math.PI/2}catch(e){}});
 for(const[w,t,p]of r)if(t==='rail'){const n=w>8?5:1;for(let i=0;i<n;i++)for(const s of[-.72,.72]){const o=(i-(n-1)/2)*4.6+s,P=[],I=[];for(let j=0;j<p.length;j+=2){const a=Math.max(0,j-2),b=Math.min(p.length-2,j+2),dx=p[b]-p[a],dz=p[b+1]-p[a+1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;P.push(p[j]+nx*(o-.07),.13,p[j+1]+nz*(o-.07),p[j]+nx*(o+.07),.13,p[j+1]+nz*(o+.07));if(j)I.push(j-2,j,j-1,j-1,j,j+1)}steelM.side=T.DoubleSide;mesh(bg(P,null,null,null,I),steelM,env,false)}}
 if(map?.tower)colonius(map.tower[0]+off[0],map.tower[1]+off[1]);
 for(const q of gPos)q[4]=r.some(l=>l[1]!=='tunnel'&&dist(l[2],q[0],q[1])<l[0]/2+.2)||B.some(b=>inside(b[1],q[0],q[1]))||A.some(a=>['paved','water','sand','urban'].includes(a[0])&&inside(a[1],q[0],q[1]))?0:1;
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
 sun.target.position.set(cx,0,cz);sun.position.x+=cx;sun.position.z+=cz;hemi.intensity=.1+.5*day;hemi.color.copy(mix(0x5a74a8,mix(0xc4dcf4,0xdcc3b8,gold),day));
 const on=1-ss(-3,7,deg);skinM.emissive.copy(mix(0xffe2b0,0xffa94e,on));skinM.emissiveIntensity=.36*on+.13*day;seamM.emissive.set(0x8a5a28);seamM.emissiveIntensity=.22*on;bulbM.emissiveIntensity=3*on;lampM.emissiveIntensity=2.5*on;for(const l of lamps)l.intensity=1.6*on;shadow();return deg};

/* ---------- Materialien ---------- */
const[fc,f2]=cnv(256);f2.fillStyle='#d9c9a0';f2.fillRect(0,0,256,256);for(let i=0;i<256;i+=2){f2.fillStyle=`rgba(90,70,30,${R(.02,.13)})`;f2.fillRect(i,0,1,256);f2.fillStyle=`rgba(255,245,215,${R(.02,.13)})`;f2.fillRect(0,i,256,1)}for(let i=0;i<60;i++){f2.fillStyle=`rgba(${R()<.5?'110,85,40':'255,240,205'},.05)`;f2.beginPath();f2.arc(R(256),R(256),R(8,34),0,7);f2.fill()}
const cloth=tex(fc),skinM=new T.MeshStandardMaterial({map:cloth,emissiveMap:cloth,emissive:0xffc070,emissiveIntensity:0,side:T.DoubleSide,roughness:.95}),seamM=mat(0xa89468,.95,{side:T.DoubleSide}),greyM=mat(0x74777a,.7,{side:T.DoubleSide}),alu=mat(0xc3c8cb,.4,{metalness:.15}),knot=mat(0x8f979c,.45,{metalness:.15}),rope=mat(0xe6ddc4),wd=mat(0xa9713f,.8),wd2=mat(0x8a5a2c,.8),steel=mat(0xb4babd,.35,{metalness:.3}),dark=mat(0x2f3336,.7),white=mat(0xf0eee8,.6),blue=mat(0x2c62a8,.6),red=mat(0xb93322,.6),green=mat(0x3f6e3a,.7),orange=mat(0xd9762b,.6),plate=mat(0x8b8f8f,.8),plate2=mat(0x7d8181,.8),pvc=mat(0xe9ecec,.5,{transparent:true,opacity:.88}),bulbM=new T.MeshStandardMaterial({color:0xfff2dc,emissive:0xffc880,emissiveIntensity:0}),lampM=bulbM.clone(),custom=mat(0x5f86a8,.8,{transparent:true,opacity:.75});
const[mc,m2]=cnv(64);m2.strokeStyle='#8d9598';m2.lineWidth=3;m2.strokeRect(0,0,64,64);const wireT=tex(mc);const wire=new T.MeshStandardMaterial({map:wireT,transparent:true,alphaTest:.25,side:T.DoubleSide,roughness:.6});
const lamps=[];

/* ---------- Gerüstzelt ---------- */
const surf=(f,nu,nv,uv,m,p)=>{const P=[],Uv=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){P.push(...f(i/nu,j/nv));Uv.push(...uv(i/nu,j/nv));if(i<nu&&j<nv){const a=j*(nu+1)+i;I.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}}return mesh(bg(P,null,null,Uv,I),m,p)};
const tentCache={};
const tentParts=(W,L,E,F)=>{const key=[W,L,E,F].join();if(tentCache[key])return tentCache[key];const n=Math.max(2,Math.round(L/2.8)),skin=new T.Group(),open=new T.Group(),shut=new T.Group(),fr=new T.Group(),sl=Math.hypot(W/2,F-E),nx=(F-E)/sl,ny=W/2/sl,zs=[...Array(n+1)].map((_,i)=>-L/2+L*i/n),id=(u,v)=>[u,v],wv=(u,v)=>.003*Math.sin(u*37+v*5)*Math.sin(v*Math.PI);
 for(const s of[-1,1]){surf((u,v)=>[s*(W/2-(.036*Math.abs(Math.sin(u*Math.PI*n))*Math.sin(v*Math.PI)+wv(u,v))),v*E,(u-.5)*L],n*20,8,(u,v)=>[u*L,v*E],skinM,skin);
  surf((u,v)=>{const q=.032*Math.abs(Math.sin(u*Math.PI*n)*Math.sin(v*Math.PI*2))+wv(u,v);return[s*(W/2*(1-v)-nx*q),E+(F-E)*v-ny*q,(u-.5)*L]},n*20,10,(u,v)=>[u*L,v*sl],skinM,skin);
  surf((u,v)=>[s*(W/2+.004+v*.2),.2*(1-v)*(1-v)+.012,(u-.5)*(L+.02)],8,4,id,greyM,skin);
  for(const z of zs){surf((u,v)=>[s*(W/2+.006),v*E,z+(u-.5)*.07],1,1,id,seamM,skin);surf((u,v)=>[s*(W/2*(1-v)+nx*.007),E+(F-E)*v+ny*.007,z+(u-.5)*.07],1,1,id,seamM,skin)}surf((u,v)=>[s*(W/2+.007),E-.05+v*.08,(u-.5)*L],1,1,id,seamM,skin)}
 const DW=.95,DH=Math.min(1.9,E-.03);for(const[z,hole]of[[L/2,1],[-L/2,0]]){const s=new T.Shape();s.moveTo(-W/2,0);if(hole){s.lineTo(-DW,0);s.lineTo(-DW,DH);s.lineTo(DW,DH);s.lineTo(DW,0)}s.lineTo(W/2,0);s.lineTo(W/2,E);s.lineTo(0,F);s.lineTo(-W/2,E);if(!hole){const h=new T.Path();h.moveTo(-.3,1.25);h.lineTo(.3,1.25);h.lineTo(.3,1.65);h.lineTo(-.3,1.65);s.holes.push(h)}mesh(new T.ShapeGeometry(s),skinM,skin).position.z=z;
  for(const q of[-1,1])surf((u,v)=>[q*((hole?DW:0)+u*(W/2-(hole?DW:0))),.2*(1-v)*(1-v)+.012,z+Math.sign(z)*(.004+v*.2)],4,4,id,greyM,skin)}
 for(const s of[-1,1]){surf((u,v)=>[s*DW*u,v*DH,L/2+.012],6,2,(u,v)=>[u*DW,v*DH],skinM,shut);surf((u,v)=>{const w=.16*(1-.35*Math.exp(-((v-.55)**2)*40));return[s*(DW-(1-u)*DW*w),v*DH,L/2+.012+.055*(1+Math.sin(u*28))*(.4+.6*(1-v))]},24,8,(u,v)=>[u*DW,v*DH],skinM,open)}
 for(let i=0;i<7;i++)tube([-.05,.2+i*DH/7.4,L/2+.03],[.05,.2+i*DH/7.4,L/2+.03],.011,wd2,shut,6);
 const r=.02,xi=W/2-.03,ei=E-.03,fi=F-.045;zs.forEach((z0,i)=>{const z=z0+(i===0?.05:i===n?-.05:0);for(const s of[-1,1]){tube([s*xi,0,z],[s*xi,ei,z],r,alu,fr);tube([s*xi,ei,z],[0,fi,z],r,alu,fr);cyl(fr,knot,.075,.075,.012,s*(xi-.02),0,z,12);const a=.14/sl;tube([s*xi,ei-.13,z],[s*xi,ei+.01,z],.028,knot,fr);tube([s*xi,ei,z],[s*xi*(1-a),ei+(fi-ei)*a,z],.028,knot,fr);tube([0,fi,z],[s*xi*a,fi-(fi-ei)*a,z],.028,knot,fr);
   tube([s*W/2,E,z0],[s*(W/2+1.5),.05,z0+(i===0?-.5:i===n?.5:0)],.005,rope,fr,4);tube([s*(W/2+1.45),0,z0+(i===0?-.5:i===n?.5:0)],[s*(W/2+1.56),.15,z0+(i===0?-.5:i===n?.5:0)],.011,steel,fr,5)}});
 for(const[x,y]of[[-xi,ei],[xi,ei],[0,fi],[-xi/2,(ei+fi)/2],[xi/2,(ei+fi)/2]])tube([x,y,-L/2+.05],[x,y,L/2-.05],r,alu,fr);
 for(const s of[-1,1])for(const z of[-L/2+.05,L/2-.05])tube([s*(DW+.06),0,z],[s*(DW+.06),ei+(fi-ei)*(1-(DW+.06)/xi),z],r,alu,fr);
 const b=mesh(new T.SphereGeometry(.06,12,8),bulbM,fr,false);b.position.y=fi-.3;tube([0,fi-.25,0],[0,fi,0],.006,dark,fr,4);
 for(const q of[skin,open,shut,fr])q.traverse(o=>{if(o.geometry)o.geometry.userData.keep=1});return tentCache[key]={skin,open,shut,fr,fi}};
const tent=(E,F)=>(p,it)=>{const t=tentParts(it.w,it.l,E,F),s=t.skin.clone();s.add((it.open===false?t.shut:t.open).clone());s.name='skin';p.add(s,t.fr.clone())};

/* ---------- Bauteile ---------- */
const legs=(p,m,w,h,l,r=.02)=>{for(const x of[-1,1])for(const z of[-1,1])tube([x*(w/2-.05),0,z*(l/2-.05)],[x*(w/2-.05),h,z*(l/2-.05)],r,m,p,6)};
const tiles=(p,w,l,s,h,gap,ma,mb)=>{const nx=Math.max(1,Math.round(w/s)),nz=Math.max(1,Math.round(l/s)),n=nx*nz,a=w/nx,b=l/nz,o=new T.InstancedMesh(new T.BoxGeometry(a-gap,h,b-gap),ma,n);let i=0;for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){O.position.set(-w/2+a*(x+.5),h/2,-l/2+b*(z+.5));O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();o.setMatrixAt(i,O.matrix);o.setColorAt(i++,col.setScalar((x+z)%2?.88:1))}o.receiveShadow=true;o.frustumCulled=false;p.add(o)};
const tank=(p,m)=>{box(p,wd2,1.2,.14,1);box(p,m,1.14,.96,.94,0,.15,0);for(let i=0;i<5;i++){const y=.22+i*.2;for(const z of[-.49,.49])tube([-.59,y,z],[.59,y,z],.01,steel,p,5);for(const x of[-.59,.59])tube([x,y,-.49],[x,y,.49],.01,steel,p,5)}for(let i=0;i<7;i++)for(const z of[-.49,.49])tube([-.59+i*.196,.14,z],[-.59+i*.196,1.14,z],.01,steel,p,5);cyl(p,dark,.1,.1,.05,0,1.11,0);tube([0,.22,.48],[0,.22,.62],.03,red,p)};
const wheel=(p,x,z,r=.45)=>{const o=mesh(new T.CylinderGeometry(r,r,.25,20),dark,p);o.rotation.z=Math.PI/2;o.position.set(x,r,z)};
const C=[
 ['Zelte','sg300','Lanco SG 300',5.9,6,2.85,tent(1.94,2.85),{kg:96,tent:1}],
 ['Zelte','sg500','Lanco SG 500',5.9,10,2.85,tent(1.9,2.85),{kg:134,tent:1}],
 ['Zelte','sg20','Lanco SG 20',4.7,5,2.5,tent(1.73,2.5),{kg:71,tent:1}],
 ['Zelte','sg30','Lanco SG 30',5.6,6,2.7,tent(1.73,2.7),{kg:90,tent:1}],
 ['Zelte','sg40','Lanco SG 40',5.64,8,2.7,tent(1.73,2.7),{tent:1}],
 ['Zelte','sg50','Lanco SG 50',5.6,10,2.7,tent(1.7,2.7),{kg:131,tent:1}],
 ['Zelte','pav','Faltpavillon 3 × 3 m',3,3,3.1,(p,i)=>{legs(p,alu,i.w,2.1,i.l,.025);const r=new T.Group();r.name='skin';p.add(r);const o=mesh(new T.ConeGeometry(i.w/Math.SQRT2,.85,4,1,true),white,r);white.side=T.DoubleSide;o.rotation.y=Math.PI/4;o.position.y=2.68;for(const s of[-1,1]){box(r,white,i.w,.25,.02,0,2.02,s*i.l/2);box(r,white,.02,.25,i.l,s*i.w/2,2.02,0)}}],
 ['Boden','platte','Bodenplatten 1 × 1 m',6,6,.04,(p,i)=>tiles(p,i.w,i.l,1,.04,.012,plate),{size:1,floor:1}],
 ['Boden','fahr','Fahrplatte 3 × 1 m',1,3,.04,(p,i)=>box(p,plate2,1,.04,3),{}],
 ['Boden','pal','Europalette',.8,1.2,.144,p=>{for(let i=0;i<5;i++)box(p,wd,.12,.022,1.2,-.34+i*.17,.122,0);for(const z of[-.53,0,.53]){box(p,wd2,.8,.022,.1,0,.1,z);for(const x of[-.33,0,.33])box(p,wd2,.1,.1,.12,x,0,z)}}],
 ['Boden','flaeche','Freie Fläche',4,4,.02,(p,i)=>{const o=mesh(new T.PlaneGeometry(i.w,i.l),custom,p,false);o.rotation.x=-Math.PI/2;o.position.y=.05},{size:1}],
 ['Küche','tisch','Arbeitstisch',2,.7,.9,(p,i)=>{legs(p,steel,i.w,.88,i.l);box(p,steel,i.w,.03,i.l,0,.87,0);box(p,steel,i.w-.1,.02,i.l-.1,0,.25,0)},{size:1}],
 ['Küche','kocher','Hockerkocher mit Topf',.6,.6,1,p=>{legs(p,dark,.58,.42,.58,.02);box(p,dark,.58,.05,.58,0,.4,0);cyl(p,steel,.27,.27,.48,0,.46,0,28);cyl(p,steel,.28,.27,.03,0,.94,0,28);cyl(p,dark,.03,.03,.05,0,.97,0,10);for(const s of[-1,1])tube([s*.27,.8,-.06],[s*.27,.8,.06],.02,dark,p)}],
 ['Küche','spuele','Spültisch, 2 Becken',1.4,.7,.95,p=>{legs(p,steel,1.4,.88,.7);for(const x of[-.35,.35]){box(p,steel,.62,.03,.62,x,.6,0);for(const s of[-1,1]){box(p,steel,.62,.3,.02,x,.6,s*.31);box(p,steel,.02,.3,.62,x+s*.31,.6,0)}}tube([0,.9,-.3],[0,1.2,-.3],.015,knot,p);tube([0,1.2,-.3],[0,1.2,-.05],.015,knot,p)}],
 ['Küche','ausgabe','Ausgabetheke',3,.8,1.1,(p,i)=>{box(p,wd,i.w,.95,.04,0,0,i.l/2-.02);legs(p,wd2,i.w,.98,i.l,.03);box(p,wd,i.w,.04,i.l,0,.98,0)},{size:1}],
 ['Küche','bier','Bierzeltgarnitur',2.2,1.5,.78,p=>{box(p,wd,2.2,.03,.5,0,.75,0);for(const x of[-.8,.8])for(const z of[-.18,.18])tube([x,0,z],[x,.75,z],.018,green,p,6);for(const s of[-1,1]){box(p,wd,2.2,.03,.25,0,.45,s*.62);for(const x of[-.8,.8])tube([x,0,s*.62],[x,.45,s*.62],.018,green,p,6)}}],
 ['Küche','kuehl','Kühlanhänger',2,3.6,2.4,p=>{box(p,white,1.9,1.85,3,0,.5,.1);box(p,steel,.95,1.6,.03,0,.6,1.62);wheel(p,-.9,.1,.32);wheel(p,.9,.1,.32);tube([0,.5,-1.4],[0,.45,-1.8],.04,dark,p);box(p,dark,.9,.5,.3,0,1.6,-1.5)}],
 ['Wasser','ibc','Trinkwasser-IBC 1000 l',1.2,1,1.16,p=>tank(p,pvc)],
 ['Wasser','ibcab','Abwasser-IBC 1000 l',1.2,1,1.16,p=>tank(p,mat(0x7a7466,.7))],
 ['Wasser','stand','Hydrant mit Standrohr',.5,.5,1.1,p=>{cyl(p,dark,.2,.2,.03);cyl(p,red,.04,.04,.95);tube([-.18,.85,0],[.18,.85,0],.035,red,p);for(const s of[-1,1])cyl(p,steel,.03,.03,.09,s*.18,.86,0)}],
 ['Wasser','zapf','Zapfstelle, 4 Hähne',1.2,.6,1.2,p=>{legs(p,steel,1.2,.75,.6);box(p,steel,1.2,.12,.6,0,.68,0);tube([-.6,1.1,-.1],[.6,1.1,-.1],.025,blue,p);for(let i=0;i<4;i++)tube([-.45+i*.3,1.1,-.1],[-.45+i*.3,1,.05],.015,steel,p);for(const s of[-1,1])tube([s*.55,.75,-.1],[s*.55,1.1,-.1],.02,steel,p)}],
 ['Wasser','warm','Warmwassergerät',.8,.7,1.6,p=>{legs(p,steel,.8,.7,.7);box(p,white,.6,.8,.3,0,.75,0);cyl(p,steel,.06,.06,.3,0,1.55,0);tube([-.15,.4,0],[-.15,.75,0],.02,blue,p);tube([.15,.4,0],[.15,.75,0],.02,red,p)}],
 ['Wasser','fett','Fettabscheider',.9,.6,.6,p=>{box(p,mat(0x6a6f66),.9,.55,.6);box(p,steel,.86,.04,.56,0,.55,0)}],
 ['Strom','gen','Stromerzeuger',1,1.9,1.2,p=>{box(p,dark,1,.15,1.9);box(p,orange,.95,.95,1.8,0,.15,0);box(p,dark,.7,.5,.02,0,.35,.91);cyl(p,dark,.04,.04,.2,.25,1.1,-.6)}],
 ['Strom','vert','Stromverteiler',.6,.5,1.1,p=>{legs(p,dark,.6,.35,.5);box(p,orange,.6,.7,.4,0,.35,0);for(let i=0;i<6;i++){const o=cyl(p,i<3?red:blue,.05,.05,.05,-.18+(i%3)*.18,.5+(i/3|0)*.22,.2,12);o.rotation.x=Math.PI/2}}],
 ['Strom','mast','Lichtmast 4 m',.9,.9,4.1,p=>{for(let i=0;i<3;i++){const a=i*2.094;tube([Math.sin(a)*.45,0,Math.cos(a)*.45],[0,.9,0],.02,steel,p)}tube([0,.1,0],[0,4,0],.025,steel,p);box(p,lampM,.5,.18,.12,0,3.95,.05)},{lamp:1}],
 ['Strom','gas','Gasflasche 33 kg',.32,.32,1.3,p=>{cyl(p,mat(0x7c8a8d,.5),.155,.155,1.05,0,0,0,24);cyl(p,mat(0x7c8a8d,.5),.155,.08,.12,0,1.05,0,24);cyl(p,red,.08,.08,.14,0,1.17,0,16)}],
 ['Platz','wc','Mobiltoilette',1.1,1.1,2.3,p=>{box(p,blue,1.1,2.1,1.1);box(p,white,1.12,.12,1.12,0,2.1,0);box(p,white,.75,1.9,.02,0,.1,.555);box(p,dark,.05,.12,.03,.28,1,.57)}],
 ['Platz','muell','Müllcontainer 1100 l',1.37,1.1,1.45,p=>{box(p,dark,1.37,1.05,1.05,0,.2,0);box(p,green,1.4,.18,1.1,0,1.25,0);for(const x of[-.55,.55])for(const z of[-.4,.4])wheel(p,x,z,.1)}],
 ['Platz','feuer','Feuerlöscher',.3,.3,1,p=>{tube([0,0,0],[0,1,0],.02,steel,p);cyl(p,red,.08,.08,.45,0,.3,.1,16);cyl(p,dark,.03,.03,.1,0,.75,.1,10)}],
 ['Platz','trans','Transporter',2,5.5,2.6,p=>{box(p,white,2,2.1,3.7,0,.45,-.85);box(p,white,2,1.1,1.7,0,.45,1.85);const o=box(p,dark,1.8,.8,.05,0,1.5,1.25);o.rotation.x=-.5;for(const x of[-.9,.9])for(const z of[-1.7,1.7])wheel(p,x,z,.36)}],
 ['Platz','lkw','LKW 14 t',2.5,8.5,3.5,p=>{box(p,mat(0x5f6f56),2.5,2.5,6.2,0,1,-1.1);box(p,orange,2.4,2.2,1.9,0,.6,3.2);box(p,dark,2.1,.8,.04,0,1.8,4.16);box(p,dark,1,.3,8,0,.6,-.2);for(const x of[-1.1,1.1])for(const z of[-2.6,3.1])wheel(p,x,z,.5)}],
 ['Platz','mensch','Person 1,80 m',.6,.4,1.8,p=>{const sk=mat(0xc99673,.8),ja=red,ho=mat(0x2e3a4c),cap=(r,l,m,x,y,z,rz=0)=>{const o=mesh(new T.CapsuleGeometry(r,l,5,12),m,p);o.position.set(x,y,z);o.rotation.z=rz;return o};for(const s of[-1,1]){cap(.075,.62,ho,s*.1,.5,0);cap(.05,.14,dark,s*.1,.05,.05).rotation.x=1.57;cap(.048,.5,ja,s*.255,1.17,0,s*.12);cap(.042,.06,sk,s*.3,.82,.01)}cap(.15,.34,ja,0,1.18,0).scale.set(1.2,1,.78);cap(.14,.03,ho,0,.93,0).scale.set(1.1,1,.8);cap(.05,.06,sk,0,1.52,0);cap(.092,.05,sk,0,1.67,.01);const h=mesh(new T.SphereGeometry(.102,16,10,0,6.3,0,1.6),dark,p);h.position.set(0,1.697,-.008)}],
 ['Platz','box','Eigenes Objekt',2,2,2,(p,i)=>box(p,custom,i.w,i.h,i.l),{size:1,high:1}]
].map(([cat,t,name,w,l,h,make,o={}])=>({cat,t,name,w,l,h,make,...o})),byT=Object.fromEntries(C.map(c=>[c.t,c]));

const LT={trink:{name:'Trinkwasser',c:0x1f6fd0},warm:{name:'Warmwasser',c:0xd0362a},abw:{name:'Abwasser',c:0x6b5a3e},strom:{name:'Stromkabel',c:0xf08a1c},gas:{name:'Gasleitung',c:0xe8cf2a},zaun:{name:'Bauzaun',c:0x8d9598},weg:{name:'Weg 3,5 m breit',c:0xe9dfc4},mass:{name:'Maßlinie',c:0xc02f18}};
for(const q of Object.values(LT))q.m=mat(q.c,.6);LT.zaun.f=mat(0x3a3f40,.7);LT.weg.m.transparent=true;LT.weg.m.opacity=.6;LT.weg.m.polygonOffset=true;LT.weg.m.polygonOffsetFactor=-2;

const plan=new T.Group();scene.add(plan);
const hitM=new T.MeshBasicMaterial({visible:false});
const makeItem=it=>{const c=byT[it.t];if(!c)return null;const p=new T.Group();c.make(p,it);const h=new T.Mesh(new T.BoxGeometry(Math.max(it.w,.5),Math.max(it.h,.3),Math.max(it.l,.5)),hitM);h.position.y=Math.max(it.h,.3)/2;p.add(h);p.userData={it,hit:h};
 if((c.tent||c.lamp)&&lamps.length<5){const l=new T.PointLight(0xffb765,0,c.lamp?22:15,1.6);l.position.set(0,c.lamp?3.8:2.2,c.lamp?.3:0);p.add(l);lamps.push(l);p.userData.lamp=l}
 pose(p);plan.add(p);return p};
const pose=p=>{const i=p.userData.it;p.position.set(i.x,0,i.z);p.rotation.y=(180-i.r)*Math.PI/180};
const kill=p=>{const l=p.userData.lamp;if(l)lamps.splice(lamps.indexOf(l),1);dispose(p)};
const len=P=>{let s=0;for(let i=2;i<P.length;i+=2)s+=Math.hypot(P[i]-P[i-2],P[i+1]-P[i-1]);return s};
const makeLine=(ln,fat)=>{const q=LT[ln.t],g=new T.Group(),P=ln.p;g.userData={ln};if(!q)return g;
 for(let i=2;i<P.length;i+=2){const a=[P[i-2],P[i-1]],b=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;const an=Math.atan2(b[0]-a[0],b[1]-a[1]),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  if(ln.t==='weg'){const o=mesh(new T.PlaneGeometry(3.5,l+(i<P.length-2?1:0)),q.m,g,false);o.rotation.set(-Math.PI/2,0,an);o.position.set(cx,.03+i*.0004,cz)}
  else if(ln.t==='zaun'){const n=Math.max(1,Math.ceil(l/3.5-.02)),s=l/n;for(let j=0;j<n;j++){const o=new T.PlaneGeometry(s-.08,1.85),uv=o.attributes.uv;for(let v=0;v<uv.count;v++)uv.setXY(v,uv.getX(v)*14,uv.getY(v)*8);const f=mesh(o,wire,g),k=(j+.5)/n;f.position.set(a[0]+(b[0]-a[0])*k,1.05,a[1]+(b[1]-a[1])*k);f.rotation.y=an-Math.PI/2}for(let j=0;j<=n;j++){const k=j/n,x=a[0]+(b[0]-a[0])*k,z=a[1]+(b[1]-a[1])*k;tube([x,0,z],[x,2,z],.022,steel,g,6);const f=box(g,plate,.22,.13,.65,x,0,z);f.rotation.y=an+Math.PI/2}
   if(fat)tube([a[0],.16,a[1]],[b[0],.16,b[1]],.13,LT.zaun.f,g,6)}
  else{const r=fat?.13:ln.t==='mass'?.025:.045,y=ln.t==='mass'?.12:r;tube([a[0],y,a[1]],[b[0],y,b[1]],r,q.m,g,8);if(i<P.length-2||ln.t==='mass'){const s=mesh(new T.SphereGeometry(r*(ln.t==='mass'?2.2:1.02),10,8),q.m,g);s.position.set(b[0],y,b[1])}if(i===2&&ln.t==='mass'){const s=mesh(new T.SphereGeometry(r*2.2,10,8),q.m,g);s.position.set(a[0],y,a[1])}}}
 plan.add(g);return g};
const showTrees=v=>{env&&env.traverse(o=>{if(o.name==='tree')o.visible=v});shadow()};
const showSkin=v=>{plan.traverse(o=>{if(o.name==='skin')o.visible=v});shadow()};

/* ---------- Auswahlrahmen und Raster ---------- */
const selM=new T.MeshBasicMaterial({color:0xe2371d,depthTest:false,transparent:true}),sel=new T.Group();sel.renderOrder=9;scene.add(sel);
const outline=(it,far)=>{while(sel.children.length){sel.children[0].geometry.dispose();sel.remove(sel.children[0])}if(!it)return touch();const t=Math.max(.035,far*.0035),w=it.w/2+.1,l=it.l/2+.1,add=(a,b,x,z)=>{const o=new T.Mesh(new T.BoxGeometry(a,.02,b),selM);o.position.set(x,.08,z);o.renderOrder=9;sel.add(o)};add(w*2,t,0,-l);add(w*2,t,0,l);add(t,l*2,-w,0);add(t,l*2,w,0);const c=new T.Mesh(new T.ConeGeometry(t*4,t*8,3),selM);c.rotation.x=Math.PI/2;c.position.set(0,.08,l+t*6);c.renderOrder=9;sel.add(c);sel.position.set(it.x,0,it.z);sel.rotation.y=(180-it.r)*Math.PI/180;touch()};
const hand=new T.Group();scene.add(hand);const handles=(P,far)=>{while(hand.children.length){hand.children[0].geometry.dispose();hand.remove(hand.children[0])}if(P)for(let i=0;i<P.length;i+=2){const o=new T.Mesh(new T.SphereGeometry(Math.max(.12,far*.009),16,12),selM);o.position.set(P[i],.15,P[i+1]);o.renderOrder=9;hand.add(o)}touch()};
const grid=new T.Group(),gl=(n,s,c,o)=>{const q=new T.GridHelper(n*s,n,c,c);q.material.transparent=true;q.material.opacity=o;q.material.depthWrite=false;q.position.y=.02;grid.add(q)};gl(80,1,0xffffff,.22);gl(16,5,0xffffff,.5);grid.visible=false;scene.add(grid);
window.W3={T,ren,scene,cam,ctl,touch,shadow,isDirty:()=>dirty>0&&dirty--,buildEnv,mow,setSun,makeItem,pose,kill,makeLine,dispose,len,showSkin,showTrees,cut,outline,sel,handles,grid,C,byT,LT,plan,view,areaOf};
}
