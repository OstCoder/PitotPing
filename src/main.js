import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import bytes from './film.glb';
import film from './film.json';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}, out=t=>1-Math.pow(1-clamp(t),4);

/* page furniture */
const cfg=window.PITOTPING||{team:[]};
const nav=$('#links'),menu=$('.menu');
const setMenu=o=>{nav.classList.toggle('open',o);menu.setAttribute('aria-expanded',o);menu.textContent=o?'Close':'Menu'};
menu.onclick=()=>setMenu(!nav.classList.contains('open'));nav.onclick=e=>e.target.closest('a')&&setMenu(false);
addEventListener('keydown',e=>e.key==='Escape'&&setMenu(false));
for(const p of cfg.team){const d=document.createElement('article');d.className='person';
  if(p.photo){const ph=document.createElement('div');ph.className='ph';const i=new Image();i.src=p.photo;i.alt=p.name;i.loading='lazy';ph.append(i);d.append(ph)}
  const box=document.createElement('div'),h=document.createElement('h3');h.textContent=p.name;box.append(h);for(const t of[p.role,p.note])if(t){const q=document.createElement('p');q.textContent=t;box.append(q)}d.append(box);$('#people').append(d)}
const mail=$('#mail');mail.textContent=cfg.email||'[team email]';if(cfg.email)mail.href='mailto:'+cfg.email;
$('#form').onsubmit=e=>{e.preventDefault();const f=e.target,note=$('#formNote');let bad=null;
  for(const el of f.elements){if(!el.name)continue;const ok=el.checkValidity();el.setAttribute('aria-invalid',!ok);if(!ok&&!bad)bad=el}
  if(bad){bad.focus();note.textContent=bad.name==='email'?'Enter an email address we can reply to':'Fill in the highlighted fields';return}
  if(!cfg.email){note.textContent='Our contact address is not set up yet';return}
  const v=k=>f.elements[k].value;
  location.href=`mailto:${cfg.email}?subject=${encodeURIComponent('PitotPing: '+v('role'))}&body=${encodeURIComponent(v('message')+'\n\n'+v('name')+'\n'+v('email'))}`;
  note.textContent='Your email app should open with the message ready to send'};

function studio(r){
  const s=new T.Scene(),add=(c,i,w,h,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new T.Mesh(new T.BoxGeometry(40,40,40),new T.MeshBasicMaterial({color:new T.Color(.2,.215,.23),side:T.BackSide})));
  add(0xffffff,5.2,17,7,[0,14,5]);add(0xffffff,2.1,20,2.4,[0,4,16]);add(0xf3f8ff,6,2.4,16,[-16,3,-6]);add(0xfff6ec,4.4,2.4,16,[16,3,-7]);add(0xffffff,.05,34,34,[0,-15,0]);
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.018).texture;g.dispose();return t;
}

/* echo test */
const CASES={clear:{r:1.1,at:1,v:'Clear',c:'No obstruction'},nest:{r:4.7,at:.42,v:'Blocked',c:'Mud, wasp nest, or solid object'},cotton:{r:3.2,at:.55,v:'Blocked',c:'Insect nest, loose dirt, or partial blockage'},dust:{r:2.2,at:.7,v:'Blocked',c:'Dust, cobweb, or moisture buildup'}};
const test={kind:'clear',t0:0,done:true,started:false};
const startTest=()=>{test.t0=performance.now()/1000;test.done=false;test.started=true;$('#verdict').textContent='Listening';$('#verdict').className='verdict';$('#cause').textContent='Comparing the echo with a clear tube';$('#ratio').textContent='–';$('#meter').style.transform='scaleX(0)'};
const endTest=()=>{test.done=true;const k=CASES[test.kind],bad=k.r>=2;$('#verdict').textContent=k.v;$('#verdict').className='verdict '+(bad?'bad':'ok');$('#cause').textContent=k.c;$('#ratio').textContent=k.r.toFixed(1)+'×';$('#meter').className=bad?'bad':'';$('#meter').style.transform=`scaleX(${clamp(k.r/6)})`};
$$('.choices button').forEach(b=>b.onclick=()=>{test.kind=b.dataset.k;$$('.choices button').forEach(o=>o.setAttribute('aria-pressed',o===b));startTest()});$('#again').onclick=startTest;

/* the model */
const N=film.frames,loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const fail=e=>{console.error(e);document.documentElement.classList.add('no3d')};
loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'').then(run).catch(fail);

function run(g){
  const stage=$('#stage'),wrap=$('.stage-wrap'),nav=$('.nav');
  // the main animation draws straight to the page; the echo test copies its picture from the same renderer
  const r=new T.WebGLRenderer({canvas:$('#cad'),antialias:true,alpha:true,powerPreference:'high-performance'}),gl=r.domElement;
  r.setPixelRatio(1);r.toneMapping=T.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;r.shadowMap.type=T.PCFShadowMap;r.localClippingEnabled=true;r.setScissorTest(true);
  const scene=new T.Scene();scene.environment=studio(r);scene.fog=new T.Fog(0xd5dbdf,900,2400);
  const sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(-120,320,240);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=6;sun.shadow.normalBias=.6;
  Object.assign(sun.shadow.camera,{left:-320,right:320,top:320,bottom:-320,near:20,far:900});scene.add(sun);
  const floor=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.ShadowMaterial({opacity:.2,depthWrite:false,fog:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-142;floor.receiveShadow=true;scene.add(floor);
  const grid=new T.GridHelper(4800,192,0xffffff,0xffffff);grid.position.y=-143;grid.material.transparent=true;grid.material.depthWrite=false;scene.add(grid);
  const cam=new T.PerspectiveCamera(2*Math.atan(18/film.lens*9/16)*180/Math.PI,1,2,8000),K=2*Math.tan(cam.fov*Math.PI/360);
  const root=g.scene;scene.add(root);

  const node={};root.traverse(o=>{if(film.nodes[o.name]&&!node[o.name])node[o.name]=o});
  const ids=Object.keys(film.nodes).filter(i=>node[i]),info=i=>film.nodes[i];
  const visAt=(i,f)=>{const k=film.vis[i];if(!k)return 1;let v=k[0][1];for(const[a,b]of k){if(a>f)break;v=b}return v};
  // the closed product and its cutaway swap places behind a moving section plane
  const keepWhole=new T.Plane(new T.Vector3(1,0,0),1e5),keepCut=new T.Plane(new T.Vector3(-1,0,0),1e5);
  const lineMat=p=>new T.LineBasicMaterial({transparent:true,depthWrite:false,fog:false,clippingPlanes:p?[p]:[]}),edges={whole:lineMat(keepWhole),cut:lineMat(keepCut)};
  const meshes={},kind={},dressed=new Map();
  for(const i of ids){const o=node[i],[name,group]=info(i);
    const own=o.isMesh?[o]:o.children.filter(c=>c.isMesh&&!film.nodes[c.name]);meshes[i]=own;
    const signal=/pulse|Debris/.test(name)||/Pulse and echo/.test(group),wire=/harness/.test(group),k=kind[i]=signal?'signal':visAt(i,1)?'whole':'cut';
    for(const m of own){const id=m.material.uuid+k;if(!dressed.has(id)){const c=m.material.clone();c.side=T.DoubleSide;c.fog=false;if(k!=='signal')c.clippingPlanes=[k==='whole'?keepWhole:keepCut];if(/pulse/i.test(name)){c.emissiveIntensity=1.5;c.toneMapped=false}if(c.transparent)c.depthWrite=false;dressed.set(id,c)}
      const mat=m.material=dressed.get(id);m.geometry.computeBoundingSphere();const rad=m.geometry.boundingSphere.radius;
      m.castShadow=!signal&&!mat.transparent&&rad>6;m.receiveShadow=!signal&&!mat.transparent;
      if(!signal&&!wire&&!/Socket|Header|Pad|SMD/.test(name)&&rad>5)m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry,32),edges[k]))}}
  const show=(i,v)=>{for(const m of meshes[i])m.visible=v};

  /* parts follow the film's own keyframes */
  const va=new T.Vector3(),vb=new T.Vector3(),qa=new T.Quaternion(),qb=new T.Quaternion();
  const span=f=>{const a=clamp(Math.floor(f),1,N)-1;return[a,Math.min(N-1,a+1),clamp(f-a-1)]};
  function pose(f){const[a,b,t]=span(f);
    for(const i of ids){show(i,!!visAt(i,a+1));const k=film.move[i];if(!k)continue;const A=k[a],B=k[b],o=node[i],u=Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])>40?0:t;
      o.position.fromArray(A,0).lerp(vb.fromArray(B,0),u);o.quaternion.fromArray(A,3).slerp(qb.fromArray(B,3),u);o.scale.fromArray(A,7).lerp(va.fromArray(B,7),u)}}
  const lid=ids.find(i=>info(i)[0]==='Removable lid'),dbg=ids.find(i=>info(i)[0]==='Debris | working tube'),grains=ids.filter(i=>/^Debris grain/.test(info(i)[0])),debris=[dbg,...grains];
  const debrisAt=debris.map(i=>({i,p:node[i].position.clone(),s:node[i].scale.clone()}));
  // the electronics lift out of the tray as one layer
  const boxOf=test=>{const b=new T.Box3();root.updateMatrixWorld(true);for(const i of ids)if(kind[i]!=='signal'&&test(...info(i)))for(const m of meshes[i])b.expandByObject(m);return b};
  pose(1);
  const layer=ids.filter(i=>!info(i)[1]&&/speaker|SPH0645|Breadboard|MAX98357A|ESP32|MCP9808|PS1240|harness|Signal path|wir/i.test(info(i)[0])).map(i=>({o:node[i],y:node[i].position.y}));
  const mid=boxOf((n,p)=>!/Cutaway/.test(p)).getCenter(new T.Vector3()),caseB=boxOf((n,p)=>/tray|lid/i.test(p)),caseC=caseB.getCenter(new T.Vector3());
  const centre=re=>{const b=boxOf((n,p)=>re.test(p)),c=b.getCenter(new T.Vector3());c.y=b.max.y;return c};
  pose(900);root.updateMatrixWorld(true);
  const nestAt=node[dbg].getWorldPosition(new T.Vector3()),axisY=nestAt.y,axisZ=nestAt.z,X0=nestAt.x+62,X1=nestAt.x-44;

  /* rings for the echo test, cloned from the film's own pulses */
  const src=n=>meshes[ids.find(i=>info(i)[0]===n)][0];
  const rings=n=>Array.from({length:3},()=>{const m=src(n).clone();m.material=m.material.clone();m.material.transparent=true;m.visible=false;m.castShadow=false;scene.add(m);return m});
  const outR=rings('Acoustic pulse'),backR=rings('Reflected pulse');
  function runTest(now){
    const k=CASES[test.kind],p=!test.started?0:calm?1:clamp((now-test.t0)/2.8);if(test.started&&p>=1&&!test.done)endTest();
    const hit=mix(X0,X1,k.at),d=p*((X0-hit)*2+30),s=clamp(k.r/4.7,.25,1);
    outR.forEach((m,j)=>{const x=X0-(d-j*7);m.visible=p>0&&p<1&&x<=X0&&x>hit+2;m.position.set(x,axisY,axisZ);m.scale.set(1,2.05,2.05);m.material.opacity=1-j*.25});
    backR.forEach((m,j)=>{const x=hit+(d-(X0-hit)-j*7);m.visible=p<1&&d-j*7>X0-hit&&x<X0;m.position.set(x,axisY,axisZ);m.scale.set(1,2.05*(.7+.3*s),2.05*(.7+.3*s));m.material.opacity=(1-j*.25)*(.35+.65*s)});
    show(dbg,test.kind==='nest');node[dbg].position.x=hit-3;
    grains.forEach((i,j)=>{show(i,test.kind==='cotton'||test.kind==='nest'||(test.kind==='dust'&&j%3===0));const o=node[i];o.scale.setScalar(test.kind==='dust'?.5:1);
      o.position.x=hit+(test.kind==='nest'?1:((j*7)%16-8)*.8);o.position.y=axisY+(test.kind==='dust'?-1.7:Math.sin(j*2.4)*1.6*Math.sqrt((j+1)/16))});
  }

  /* camera: a point to look at, a direction, and how much of the world must fit */
  const shot=(c,w,h,az,el,sx=0,sy=0)=>({c,w,h,az,el,sx,sy});
  const toCam=o=>{const a=o.az*Math.PI/180,e=o.el*Math.PI/180;return{t:o.c.clone(),q:new T.Quaternion().setFromEuler(new T.Euler(-e,a,0,'YXZ')),w:o.w,h:o.h,sx:o.sx,sy:o.sy}};
  // the film's camera, with the small jolts averaged out and never across a cut
  const PARTS=[[242,800],[824,1059]],cams=film.cam.map((c,i)=>{const seg=PARTS.find(([a,b])=>i+1>=a&&i+1<=b);if(!seg)return null;const p=new T.Vector3(),q=new T.Quaternion();let W=0;
    for(let j=Math.max(seg[0]-1,i-20);j<=Math.min(seg[1]-1,i+20);j+=2){const w=Math.exp(-((j-i)**2)/200),A=film.cam[j];qa.fromArray(A,3);vb.set(0,0,-A[7]).applyQuaternion(qa).add(va.fromArray(A,0));W+=w;p.lerp(vb,w/W);q.slerp(qa,w/W);if(W===w){p.copy(vb);q.copy(qa)}}
    return{t:p,q,d:c[7]}});
  const filmCam=(f,sx=0,sy=0)=>{const[a,b,t]=span(f),A=cams[a],B=cams[b]||A,h=mix(A.d,B.d,t)*K;return{t:A.t.clone().lerp(B.t,t),q:A.q.clone().slerp(B.q,t),w:h*1.35,h,sx,sy}};
  const blend=(A,B,t)=>({t:A.t.clone().lerp(B.t,t),q:A.q.clone().slerp(B.q,t),w:A.w*Math.pow(B.w/A.w,t),h:A.h*Math.pow(B.h/A.h,t),sx:mix(A.sx,B.sx,t),sy:mix(A.sy,B.sy,t)});
  const up=(v,x,y)=>v.clone().add(new T.Vector3(x,y,0));
  const WIDE={hero:shot(mid,500,350,-33,17,.17,.04),apart:shot(up(caseC,-8,72),500,360,-24,25,.05,.03),apart2:shot(up(caseC,-8,72),480,348,-12,22,.05,.03),shut:shot(up(mid,0,0),540,360,0,0,0,.07),end:shot(mid,520,370,34,20,.14,.02)};
  const TALL={hero:shot(mid,470,300,-33,17,0,.17),apart:shot(up(caseC,-8,72),330,440,-24,25,0,.1),apart2:shot(up(caseC,-8,72),315,430,-12,22,0,.1),shut:shot(up(mid,0,0),480,300,0,0,0,.1),end:shot(mid,480,300,34,20,0,.12)};

  /* the scroll story, measured in screens */
  const LEN=9.4,FR=[[4.4,250],[5,312],[6,541],[6.9,762],[7.2,848],[8.3,1008]];
  const frameAt=s=>{let i=0;while(i<FR.length-2&&s>FR[i+1][0])i++;const[a,A]=FR[i],[b,B]=FR[i+1];return mix(A,B,clamp((s-a)/(b-a)))};
  const ownKeys=[[0,'hero'],[.2,'hero'],[1.5,'apart'],[2.2,'apart2'],[3.2,'shut'],[3.7,'shut']];
  const fx=n=>n?0:.1,fy=n=>n?.1:.06;
  function camAt(s,n){const V=n?TALL:WIDE;
    const own=x=>{let i=0;while(i<ownKeys.length-2&&x>ownKeys[i+1][0])i++;const[a,A]=ownKeys[i],[b,B]=ownKeys[i+1],t=smooth((x-a)/(b-a)),P=V[A],Q=V[B];return toCam({c:P.c.clone().lerp(Q.c,t),...Object.fromEntries(['w','h','az','el','sx','sy'].map(k=>[k,mix(P[k],Q[k],t)]))})};
    if(s<3.7)return own(s);
    if(s<4.5)return blend(toCam(V.shut),filmCam(frameAt(s),fx(n),fy(n)),smooth((s-3.7)/.8));
    if(s<6.85)return filmCam(frameAt(s),fx(n),fy(n));
    if(s<7.35)return blend(filmCam(Math.min(762,frameAt(Math.min(s,6.9))),fx(n),fy(n)),filmCam(Math.max(848,frameAt(Math.max(s,7.2))),fx(n),fy(n)),smooth((s-6.85)/.5));
    if(s<8.2)return filmCam(frameAt(s),fx(n),fy(n));
    return blend(filmCam(frameAt(Math.min(s,8.3)),fx(n),fy(n)),toCam(V.end),smooth((s-8.2)/.8))}

  let W=0,H=0;const off=new T.Vector3(),rot=new T.Quaternion(),right=new T.Vector3(),Y=new T.Vector3(0,1,0),tmp=new T.Vector3();
  function aim(c,yaw=0,pitch=0){cam.aspect=W/H;const d=Math.max(c.h/K,c.w/(K*cam.aspect));
    rot.setFromAxisAngle(Y,yaw);qa.copy(rot).multiply(c.q);right.set(1,0,0).applyQuaternion(qa);qa.premultiply(rot.setFromAxisAngle(right,-pitch));
    cam.quaternion.copy(qa);cam.position.copy(off.set(0,0,d).applyQuaternion(qa)).add(c.t);cam.setViewOffset(W,H,-c.sx*W,-c.sy*H,W,H);cam.updateMatrixWorld();scene.fog.near=Math.max(300,d*1.2);scene.fog.far=Math.max(900,d*2.6)}
  let shadowKey='';
  function draw(el,key){const pr=Math.min(1.5,devicePixelRatio),w=Math.round(W*pr),h=Math.round(H*pr),own=el===gl;
    if(own?gl.width!==w||gl.height!==h:gl.width<w||gl.height<h)r.setSize(own?w:Math.max(gl.width,w),own?h:Math.max(gl.height,h),false);
    r.setViewport(0,0,w,h);r.setScissor(0,0,w,h);r.shadowMap.needsUpdate=key!==shadowKey;shadowKey=key;r.render(scene,cam);if(own)return;
    if(el.width!==w||el.height!==h){el.width=w;el.height=h}const c=el.getContext('2d');c.clearRect(0,0,w,h);c.drawImage(gl,0,gl.height-h,w,h,0,0,w,h)}
  const mood=dim=>{r.toneMappingExposure=mix(.86,.9,dim);scene.environmentIntensity=mix(1,.8,dim);sun.intensity=mix(1.9,1.5,dim);floor.material.opacity=mix(.2,.34,dim);grid.material.color.set(0x5b6b7a).lerp(tone.set(0x3f566e),dim);grid.material.opacity=mix(.2,.32,dim);
    for(const k in edges){edges[k].color.set(0x15202b).lerp(tone.set(0xcfe0f2),dim);edges[k].opacity=mix(.34,.16,dim)}},tone=new T.Color();
  const screen=v=>{tmp.copy(v).project(cam);return[(tmp.x*.5+.5)*W,(.5-tmp.y*.5)*H]};

  /* labels and dimensions */
  const ns='http://www.w3.org/2000/svg',svg=(n,a={})=>{const e=document.createElementNS(ns,n);for(const k in a)e.setAttribute(k,a[k]);$('#leads').append(e);return e},div=(t,s,c)=>{const d=document.createElement('div');d.textContent=t;if(c)d.className=c;if(s){const m=document.createElement('small');m.textContent=s;d.append(m)}$('#labels').append(d);return d};
  pose(1);
  const lab=(t,s,p,lift,side,y)=>({d:div(t,s),ln:svg('path'),ci:svg('circle',{r:2.5}),p,lift,side,y});
  const at=(x,y,z)=>new T.Vector3(x,y,z),cb=caseB;
  const LA=[lab('Speaker','Sends the pulse',centre(/speaker$/),1,-1,.5),lab('Microphone','SPH0645',centre(/SPH0645LM4H$/),1,-1,.6),
    lab('Lid','Lifts straight off',at(cb.max.x-24,cb.max.y,caseC.z),2,1,.2),lab('Temperature sensor','MCP9808',centre(/MCP9808$/),1,1,.4),lab('Buzzer','PS1240',centre(/PS1240$/),1,1,.49),lab('Controller','ESP32-S3',centre(/ESP32-S3$/),1,1,.58),lab('Amplifier','MAX98357A',centre(/MAX98357A$/),1,1,.31),lab('Tray','Holds the board',at(cb.max.x-20,cb.min.y+14,cb.max.z),0,1,.8)];
  const mm=v=>Math.round(v)+' mm',z=cb.max.z;
  const DI=[{d:div(mm(cb.max.x-cb.min.x),'','dim'),l:svg('path'),a:at(cb.min.x,cb.max.y+20,z),b:at(cb.max.x,cb.max.y+20,z),o:'h'},{d:div(mm(cb.max.y-cb.min.y),'','dim'),l:svg('path'),a:at(cb.max.x+18,cb.max.y,z),b:at(cb.max.x+18,cb.min.y,z),o:'v'}];
  const fade=(l,o)=>{l.d.style.opacity=(l.ln||l.l).style.opacity=o;if(l.ci)l.ci.style.opacity=o};

  /* turn it by hand */
  const el=$('#cad');let yaw=0,pitch=0,drag=null;
  el.onpointerdown=e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};
  el.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.006;pitch=clamp(pitch-(e.clientY-drag[1])*.004,-.7,.7);drag=[e.clientX,e.clientY]};
  el.onpointerup=el.onpointercancel=()=>{drag=null};

  const caps=$$('.cap'),WIN=[[-1,-1,.15,.5],[1.05,1.4,2.2,2.5],[3,3.25,3.65,3.85],[4.2,4.45,4.95,5.1],[5.15,5.3,5.85,6],[6.05,6.2,6.42,6.58],[7.1,7.3,8.1,8.25],[8.6,8.85,99,100]];
  const LIGHT=new T.Color(0xd5dbdf),DARK=new T.Color(0x0d1115),bg=new T.Color(),inOut=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
  const LX=boxOf(()=>true);let s=null,css='#d5dbdf',lastStory='';

  function story(dt){
    W=el.clientWidth;H=el.clientHeight;const n=W<960,raw=clamp(-wrap.getBoundingClientRect().top/(wrap.offsetHeight-H))*LEN;
    s=s===null||calm?raw:mix(s,raw,1-Math.exp(-dt*9));if(Math.abs(s-raw)<.0004)s=raw;
    const sig=[s,W,H,yaw.toFixed(4),pitch.toFixed(4)].join();if(sig===lastStory)return;lastStory=sig;
    const f=frameAt(s),ex=s<2.2?clamp((s-.2)/1.2):1-clamp((s-2.2)/1);
    pose(s<3.7||s>8.95?1:f);
    // apart, then together: the lid leaves first and comes home last
    const lk=inOut(ex/.75),ek=inOut((ex-.3)/.7);node[lid].position.set(0,lk*128,0);node[lid].rotation.set(0,0,0);for(const p of layer)p.o.position.y=p.y+ek*62;
    // section plane: whole on one side, cutaway on the other
    const wipe=smooth((s-3.85)/.5)-smooth((s-8.35)/.5),px=mix(LX.min.x-4,LX.max.x+4,wipe);keepWhole.constant=-px;keepCut.constant=px;
    for(const i of ids)if(kind[i]==='whole')show(i,wipe<1);else if(kind[i]==='cut')show(i,wipe>0);
    // the blockage grows in place instead of popping
    const grow=smooth((s-7)/.25);for(const q of debrisAt){show(q.i,grow>0&&s<8.6);node[q.i].position.copy(q.p);node[q.i].scale.copy(q.s).multiplyScalar(Math.max(.001,grow))}
    for(const m of[...outR,...backR])m.visible=false;
    const dim=smooth((s-3.75)/.6);mood(dim);bg.copy(LIGHT).lerp(DARK,dim);scene.fog.color.copy(bg);css='#'+bg.getHexString();stage.style.background=css;stage.style.color=dim>.5?'#f1f4f6':'#11161b';
    if(!drag){const k=1-Math.exp(-dt*3);yaw=mix(yaw,0,k);pitch=mix(pitch,0,k)}
    aim(camAt(s,n),yaw,pitch);draw(el,'s'+ex.toFixed(3)+wipe.toFixed(2));

    WIN.forEach(([a,b,c,d],i)=>{const o=i===0?1-smooth((s-c)/(d-c)):smooth((s-a)/(b-a))*(1-smooth((s-c)/(d-c)));caps[i].style.opacity=o;caps[i].style.visibility=o>.01?'visible':'hidden'});
    $('#cue').style.opacity=1-smooth(s/.25);
    const la=smooth((ex-.92)/.08)*(n?0:1);
    for(const l of LA){fade(l,la);if(la<.01)continue;const[x,y]=screen(off.copy(l.p).add(va.set(0,l.lift===2?lk*128:l.lift*ek*62,0))),w=l.d.offsetWidth,ly=H*l.y,edge=Math.max(32,(W-1280)/2),lx=l.side>0?W-edge-168:edge,a=l.side>0?lx-12:lx+w+12,k=x+(a-x)*.5;
      l.d.style.transform=`translate(${lx}px,${ly-10}px)`;l.ln.setAttribute('d',`M${a} ${ly}H${k}L${x} ${y}`);l.ci.setAttribute('cx',x);l.ci.setAttribute('cy',y)}
    const da=smooth((s-3.1)/.15)*(1-smooth((s-3.65)/.12));
    for(const m of DI){fade(m,da);if(da<.01)continue;const[x1,y1]=screen(m.a),[x2,y2]=screen(m.b),w=m.d.offsetWidth;
      if(m.o==='h'){const c=(x1+x2)/2;m.l.setAttribute('d',`M${x1} ${y1-6}v12M${x2} ${y2-6}v12M${x1} ${y1}H${c-w/2}M${c+w/2} ${y1}H${x2}`);m.d.style.transform=`translate(${c-w/2}px,${y1-10}px)`}
      else{m.l.setAttribute('d',`M${x1-6} ${y1}h12M${x1-6} ${y2}h12M${x1} ${y1}V${y2}`);m.d.style.transform=n?`translate(${clamp(x1-w/2,4,W-w-4)}px,${y2+10}px)`:`translate(${x1+4}px,${(y1+y2)/2-10}px)`}}
  }

  /* the echo test, drawn with the same model */
  const scope=$('#scope'),testCam=toCam(shot(new T.Vector3((X0+X1)/2,axisY,axisZ),116,44,-8,8));
  function echo(now){W=scope.clientWidth;H=scope.clientHeight;pose(900);for(const i of ids)if(kind[i]!=='cut')show(i,false);keepCut.constant=1e5;mood(1);scene.fog.color.copy(DARK);
    const b=scope.getBoundingClientRect();if(!test.started&&b.top+b.height/2<innerHeight*.85)startTest();runTest(now);aim(testCam);draw(scope,'e'+test.kind)}

  // the menu bar takes the colour of whatever is under it
  const darks=$$('.why,.contact');let lastBar='';
  const bar=()=>{const over=wrap.getBoundingClientRect().bottom>65,dk=over?parseInt(css.slice(1,3),16)<110:darks.some(d=>{const b=d.getBoundingClientRect();return b.top<=65&&b.bottom>65}),col=over?css:dk?'#0d1115':'#f3f5f6',k=col+dk+over;if(k===lastBar)return;lastBar=k;nav.style.background=col;nav.classList.toggle('dark',!!dk);nav.classList.toggle('solid',!over)};
  const near=e=>{const b=e.getBoundingClientRect();return b.bottom>0&&b.top<innerHeight};
  for(const i of ids)show(i,true);for(const m of[...outR,...backR])m.visible=true;W=H=64;aim(toCam(WIDE.hero));r.setSize(64,64,false);r.setViewport(0,0,64,64);r.setScissor(0,0,64,64);r.shadowMap.needsUpdate=true;root.traverse(o=>o.frustumCulled=false);r.render(scene,cam);root.traverse(o=>o.frustumCulled=true);
  let last=performance.now();
  const loop=t=>{const dt=clamp((t-last)/1000,0,.1);last=t;if(near(scope)){echo(performance.now()/1000);lastStory=''}if(near(stage))story(dt);bar();requestAnimationFrame(loop)};requestAnimationFrame(loop);
}
