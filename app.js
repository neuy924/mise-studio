import * as T from './three.module.min.js';
const $=id=>document.getElementById(id), clone=o=>JSON.parse(JSON.stringify(o)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rad=v=>v*Math.PI/180;
const KEY='mise.studio.v1';
const lensDefault={projection:'rect',distortion:'none',strength:0,fishFov:180,fit:true,shiftX:0,shiftY:0,anamorphic:1,dof:0,focus:6};
const cameraDefault={az:35,el:17,dist:6,roll:0,fov:50,tx:0,ty:0.9,tz:0,...lensDefault};
const editDefault={az:-35,el:40,dist:9,tx:0,ty:.6,tz:0,fov:50,roll:0};
const fresh=()=>({version:1,mode:'sketch',ratio:'16:9',rw:16,rh:9,sketch:[],compose:[],objects:[],camera:clone(cameraDefault),grid:false});
let state=fresh(), saved=true;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.version===1&&Array.isArray(s.objects)&&Array.isArray(s.sketch)&&Array.isArray(s.compose))state={...state,...s,camera:{...cameraDefault,...s.camera}}}catch{}
let pendingText=null;let past=[],future=[],selected='',edit=clone(editDefault),view='edit',tool='pen',color='#20242c',width=4,spraySize=38,sprayDensity=32,spraySpacing=35,sprayTimer=null,sprayPoint=null,sprayLastMove=0,gesture=null,live=null;
const ink=$('ink'),ctx=ink.getContext('2d'),frame=$('frame'),mount=$('render3d');
const palette=['#20242c','#2766d5','#d74843','#299462','#e5ae27','#8657c5','#858a96','#ffffff'];
let renderer=null,scene=null,grid=null,cam=null,groups=new Map(),webglError='';
function init3d(){if(renderer)return true;if(webglError)return false;try{
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:false});renderer.setPixelRatio(1);renderer.setClearColor(0xffffff);renderer.outputColorSpace=T.SRGBColorSpace;mount.appendChild(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0xffffff);scene.add(new T.HemisphereLight(0xffffff,0x8995ae,2.1));let light=new T.DirectionalLight(0xffffff,2.3);light.position.set(-4,8,5);scene.add(light);
 grid=new T.GridHelper(16,16,0xa9aeb6,0xe0e3e7);scene.add(grid);cam=new T.PerspectiveCamera(50,1,.05,150);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('hint').textContent='3D context lost. Reopen Mise if rendering does not recover.'});renderer.domElement.addEventListener('webglcontextrestored',render);
 return true;
 }catch(e){webglError='3D rendering unavailable on this device. Sketch still works.';return false}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));saved=true;$('status').textContent='Saved on device'}catch{saved=false;$('status').textContent='Not saved — storage unavailable'}}
function snapshot(){return clone(state)}
function record(before){if(JSON.stringify(before)===JSON.stringify(state))return;past.push(before);if(past.length>60)past.shift();future=[];persist();syncHistory()}
function change(fn){const b=snapshot();fn();record(b);sync()}
function syncHistory(){$('undo').disabled=!past.length;$('redo').disabled=!future.length}
function restore(s){const mode=state.mode;state=s;state.mode=mode;if(!state.objects.some(o=>o.id===selected))selected='';persist();sync()}
$('undo').onclick=()=>{if(past.length){future.push(snapshot());restore(past.pop())}};
$('redo').onclick=()=>{if(future.length){past.push(snapshot());restore(future.pop())}};
function ratio(){return clamp(state.rw/state.rh,.1,10)}
function resize(){const b=$('workspace').getBoundingClientRect(),r=ratio(),w=Math.max(1,Math.min(b.width-20,(b.height-36)*r)),h=w/r;frame.style.width=w+'px';frame.style.height=h+'px';const d=Math.min(2,window.devicePixelRatio||1);ink.width=Math.max(1,Math.round(w*d));ink.height=Math.max(1,Math.round(h*d));render()}
new ResizeObserver(resize).observe($('workspace'));
function material(c){return new T.MeshStandardMaterial({color:c,roughness:.83})}
function mesh(g,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m}
function capsule(g,a,b,r,mat){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),v=bb.clone().sub(aa);const m=mesh(g,new T.CapsuleGeometry(r,Math.max(.001,v.length()-2*r),5,10),mat,...aa.clone().add(bb).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m}
function buildObject(o){const g=new T.Group(),m=material(o.color);g.userData.id=o.id;
 if(['person','seated','lying'].includes(o.type)){
  const body=new T.Group();g.add(body);const sitting=o.type==='seated',hip=sitting?.62:.91,head=hip+.72;
  mesh(body,new T.SphereGeometry(.145,16,12),m,0,head,0);mesh(body,new T.SphereGeometry(.05,10,8),m,0,head-.02,.13);
  capsule(body,[0,hip,0],[0,hip+.54,0],.17,m);
  for(const s of [-1,1]){capsule(body,[s*.18,hip+.43,0],[s*.28,hip+.06,.03],.065,m);capsule(body,[s*.28,hip+.06,.03],[s*.29,hip-.16,sitting?.2:.04],.055,m);
   const knee=sitting?[s*.10,.53,.42]:[s*.10,.46,0],ankle=sitting?[s*.1,.08,.42]:[s*.1,.08,0];capsule(body,[s*.10,hip,0],knee,.085,m);capsule(body,knee,ankle,.067,m);mesh(body,new T.BoxGeometry(.14,.1,.24),m,s*.10,.055,ankle[2]+.065)}
  if(o.type==='lying'){body.rotation.x=-Math.PI/2;body.position.y=.24}
 }else if(o.type==='sphere')mesh(g,new T.SphereGeometry(.5,24,16),m,0,.5,0);
 else if(o.type==='cylinder')mesh(g,new T.CylinderGeometry(.42,.42,1,24),m,0,.5,0);
 else if(o.type==='wall')mesh(g,new T.BoxGeometry(2,2,.08),m,0,1,0);
 else mesh(g,new T.BoxGeometry(1,1,1),m,0,.5,0);
 return g
}
function dispose(g){g.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});scene.remove(g)}
function syncObjects(){for(const [id,g] of groups){const o=state.objects.find(o=>o.id===id);if(!o||g.userData.signature!==o.type+o.color){dispose(g);groups.delete(id)}}
 for(const o of state.objects){let g=groups.get(o.id);if(!g){g=buildObject(o);g.userData.signature=o.type+o.color;groups.set(o.id,g);scene.add(g)}g.position.set(o.x,o.y,o.z);g.rotation.y=rad(o.rot);g.scale.set(o.sx,o.sy,o.sz)}}
function cameraFor(c,w,h){cam.aspect=w/h;cam.fov=c.fov;const a=rad(c.az),e=rad(c.el),target=new T.Vector3(c.tx,c.ty,c.tz);cam.position.copy(target).add(new T.Vector3(c.dist*Math.cos(e)*Math.sin(a),c.dist*Math.sin(e),c.dist*Math.cos(e)*Math.cos(a)));cam.up.set(0,1,0);cam.lookAt(target);cam.rotateZ(rad(-c.roll));cam.updateProjectionMatrix();cam.updateMatrixWorld()}
// Advanced lenses use a world-aligned cubemap and an inverse projection shader.
// This samples actual 3D viewing rays, not a crop of a perspective image.
let lensPass=null,colorCube=null,depthCube=null,cubeCamera=null,depthCamera=null,cubeSignature='',depthSignature='';
function disposeCubeTargets(){colorCube?.dispose();depthCube?.dispose();colorCube=depthCube=null;cubeCamera=depthCamera=null;cubeSignature=depthSignature=''}
function ensureLensPass(){
 if(lensPass)return;
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
  sceneCube:{value:null},rangeCube:{value:null},basis:{value:new T.Matrix3()},aspect:{value:1},tanHalf:{value:1},projection:{value:0},fishAngle:{value:Math.PI},distortion:{value:0},strength:{value:0},fit:{value:1},shift:{value:new T.Vector2()},squeeze:{value:1},dof:{value:0},focus:{value:6},shortEdge:{value:400}
 },vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 vUv;uniform samplerCube sceneCube,rangeCube;uniform mat3 basis;
 uniform float aspect,tanHalf,fishAngle,strength,fit,squeeze,dof,focus,shortEdge;uniform int projection,distortion;uniform vec2 shift;
 vec3 direction(vec2 uv,out bool valid){
  vec2 p=uv*2.-1.+shift;vec2 scale=vec2(aspect,1.);
  vec2 q=p*scale;float diagonal=length(scale);float r=length(q)/diagonal;
  float k=0.;float k2=0.;
  if(distortion==1)k=.38*strength;
  if(distortion==2)k=-.22*strength;
  if(distortion==3){k=-.45*strength;k2=.60*strength;}
  float correction=1.+k*r*r+k2*r*r*r*r;float edge=1.+k+k2;
  q*=max(.25,correction)/mix(1.,max(.5,edge),fit);
  q.x*=squeeze;
  valid=true;vec3 ray;
  if(projection==0){ray=normalize(vec3(q*tanHalf,-1.));}
  else{
   float denom=projection==2?min(aspect,1.):diagonal;
   float rr=length(q)/denom;
   if(projection==2&&rr>1.)valid=false;
   float angle=min(rr*fishAngle*.5,3.1414);vec2 axis=length(q)>.000001?normalize(q):vec2(0.);
   ray=vec3(axis*sin(angle),-cos(angle));
  }
  return normalize(basis*ray);
 }
 vec4 sampleColor(vec2 uv){bool valid;vec3 d=direction(uv,valid);return valid?textureCube(sceneCube,d):vec4(0.,0.,0.,1.);}
 void main(){
  bool valid;vec3 d=direction(vUv,valid);if(!valid){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec4 col=textureCube(sceneCube,d);
  if(dof>.0001){
   vec4 depthSample=textureCube(rangeCube,d);float distance=max(.08,(depthSample.r+depthSample.g/255.)*64.);
   float defocus=clamp(abs(1./distance-1./max(.1,focus))*5.,0.,1.);
   float blur=dof*defocus*.035;
   if(blur*shortEdge>.65){
    vec2 delta=vec2(min(1.,1./aspect),min(1.,aspect))*blur;
    vec4 sum=col*2.;float weight=2.;
    for(int i=0;i<12;i++){float angle=float(i)*2.39996323;float rr=sqrt((float(i)+.5)/12.);vec2 pt=vUv+vec2(cos(angle),sin(angle))*rr*delta;sum+=sampleColor(pt);weight+=1.;}
    col=sum/weight;
   }
  }
  gl_FragColor=vec4(col.rgb,1.);
  #include <colorspace_fragment>
 }`});
 const passScene=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;passScene.add(quad);
 const depthMaterial=new T.ShaderMaterial({vertexShader:`varying vec3 worldPos;void main(){worldPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 worldPos;void main(){float n=clamp(length(worldPos-cameraPosition)/64.,0.,1.)*255.;gl_FragColor=vec4(floor(n)/255.,fract(n),0.,1.);}`});
 lensPass={scene:passScene,camera:new T.Camera(),material:mat,depthMaterial};
}
function ensureColorCube(size){
 if(colorCube?.width===size)return;
 disposeCubeTargets();
 colorCube=new T.WebGLCubeRenderTarget(size,{generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 cubeCamera=new T.CubeCamera(.05,150,colorCube);
}
function ensureDepthCube(size){
 if(depthCube?.width===size)return;
 depthCube?.dispose();depthCube=new T.WebGLCubeRenderTarget(size,{generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true});depthCamera=new T.CubeCamera(.05,150,depthCube);depthSignature='';
}
function advancedLens(c){return c.projection!=='rect'||(c.distortion!=='none'&&c.strength>0)||c.shiftX!==0||c.shiftY!==0||c.anamorphic!==1||c.dof>0}
function renderLens(w,h,output){
 const c=state.camera;ensureLensPass();
 // Keep GPU memory bounded: preview cube faces up to 512px, export 1024px.
 const size=Math.min(output?1024:512,renderer.capabilities.maxCubemapSize,Math.max(256,Math.pow(2,Math.ceil(Math.log2(Math.max(w,h)/2)))));
 ensureColorCube(size);
 const signature=JSON.stringify([cam.position.toArray(),state.objects,state.grid,size]);
 if(signature!==cubeSignature){cubeCamera.position.copy(cam.position);cubeCamera.updateMatrixWorld(true);cubeCamera.update(renderer,scene);cubeSignature=signature;depthSignature='';}
 if(c.dof>0){
  ensureDepthCube(Math.min(size,512));
  if(depthSignature!==signature){
   const old=scene.overrideMaterial;scene.overrideMaterial=lensPass.depthMaterial;
   try{depthCamera.position.copy(cam.position);depthCamera.updateMatrixWorld(true);depthCamera.update(renderer,scene);depthSignature=signature;}finally{scene.overrideMaterial=old;}
  }
 }
 const u=lensPass.material.uniforms;
 u.sceneCube.value=colorCube.texture;u.rangeCube.value=depthCube?.texture||colorCube.texture;u.basis.value.setFromMatrix4(cam.matrixWorld);
 u.aspect.value=w/h;u.tanHalf.value=Math.tan(rad(c.fov)/2);u.projection.value=c.projection==='fish'?1:c.projection==='circle'?2:0;u.fishAngle.value=rad(c.fishFov);
 u.distortion.value=c.distortion==='barrel'?1:c.distortion==='pincushion'?2:c.distortion==='mustache'?3:0;u.strength.value=c.strength/100;u.fit.value=c.fit?1:0;u.shift.value.set(c.shiftX/50,c.shiftY/50);u.squeeze.value=c.anamorphic;u.dof.value=c.dof/100;u.focus.value=c.focus;u.shortEdge.value=Math.min(w,h);
 renderer.setRenderTarget(null);renderer.render(lensPass.scene,lensPass.camera);
}
let boxHelper=null;
function render3d(w,h,output=false){if(!init3d())return false;syncObjects();if(boxHelper){scene.remove(boxHelper);boxHelper.geometry.dispose();boxHelper.material.dispose();boxHelper=null}
 const editing=!output&&state.mode==='stage'&&view==='edit';grid.visible=editing||state.grid;
 if(editing&&groups.has(selected)){boxHelper=new T.BoxHelper(groups.get(selected),0x526fa0);scene.add(boxHelper)}
 cameraFor(editing?edit:state.camera,w,h);renderer.setSize(w,h,false);if(!editing&&advancedLens(state.camera))renderLens(w,h,output);else{renderer.setRenderTarget(null);renderer.render(scene,cam)}return true}
function xy(p,w,h){const s=Math.min(w,h);return [w/2+p[0]*s,h/2+p[1]*s]}
// The spray is procedural vector data: each center, brush settings and seed
// define the same dot geometry at every redraw and export resolution.
function paintSpray(g,o,w,h){
 const s=Math.min(w,h),radius=clamp(o.width,6,120)*s/1000,dots=clamp(o.density|0,2,90);
 let seed=o.seed>>>0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 g.save();g.fillStyle=o.color;g.beginPath();for(const point of o.points){
  const [x,y]=xy(point,w,h);
  for(let i=0;i<dots;i++){const angle=rand()*Math.PI*2,r=Math.sqrt(rand())*radius,px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r,dot=s*(.00065+rand()*.00125);
   g.moveTo(px+dot,py);g.arc(px,py,dot,0,Math.PI*2);}
 }g.fill();g.restore();
}
function paintStroke(g,o,w,h){if(!o.points?.length)return;if(o.type==='spray'){paintSpray(g,o,w,h);return}const s=Math.min(w,h),p=o.points.map(p=>xy(p,w,h)),a=p[0],b=p[p.length-1],th=o.width*s/500;g.save();g.strokeStyle=o.color;g.fillStyle=o.color;g.lineWidth=th;g.lineJoin='round';g.lineCap='round';g.globalCompositeOperation=o.type==='erase'?'destination-out':'source-over';g.beginPath();
 if(o.type==='text'){g.font='600 '+Math.max(14,th*4)+'px sans-serif';g.textBaseline='top';g.fillText(o.text,a[0],a[1]);}
 else if(o.type==='rect'){g.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 else if(o.type==='ellipse'){g.ellipse((a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(.1,Math.abs(b[0]-a[0])/2),Math.max(.1,Math.abs(b[1]-a[1])/2),0,0,Math.PI*2);g.stroke()}
 else {g.moveTo(...a);if(p.length===1){g.lineTo(a[0]+.01,a[1]+.01)}else if(o.type==='line'||o.type==='arrow'){g.lineTo(...b)}else {for(let i=1;i<p.length;i++)g.lineTo(...p[i])}g.stroke();if(o.type==='arrow'){const t=Math.atan2(b[1]-a[1],b[0]-a[0]),l=Math.max(th*4,s*.025);g.beginPath();g.moveTo(b[0]-l*Math.cos(t-.55),b[1]-l*Math.sin(t-.55));g.lineTo(...b);g.lineTo(b[0]-l*Math.cos(t+.55),b[1]-l*Math.sin(t+.55));g.stroke()}}
 g.restore()}
function renderInk(g,w,h,arr,preview){g.clearRect(0,0,w,h);for(const s of arr)paintStroke(g,s,w,h);if(preview)paintStroke(g,preview,w,h)}
function render(){const w=ink.width,h=ink.height;if(w<1||h<1)return;const stage=state.mode!=='sketch';mount.hidden=!stage;ink.hidden=state.mode==='stage';ink.style.pointerEvents=state.mode==='stage'?'none':'auto';$('frameTag').textContent=stage?(state.mode==='stage'&&view==='edit'?'EDIT':'CAMERA'):'';
 if(stage&&!render3d(w,h))$('hint').textContent=webglError;
 if(state.mode!=='stage')renderInk(ctx,w,h,state[state.mode],live)}
 $('cancelText').onclick=()=>{$('textDialog').close();pendingText=null};$('addText').onclick=()=>{const t=$('annotationText').value.trim(),a=pendingText;if(a&&t)change(()=>state[a.mode].push({type:'text',color:a.color,width:a.width,points:[a.p],text:t.slice(0,180)}));$('textDialog').close();pendingText=null};
function stopSpray(){if(sprayTimer!==null){clearInterval(sprayTimer);sprayTimer=null}sprayPoint=null}
function startSpray(p){
 stopSpray();sprayPoint=p;sprayLastMove=Date.now();
 // Holding still builds up paint; moving uses distance-based interpolation.
 sprayTimer=setInterval(()=>{if(!live||live.type!=='spray'||gesture?.kind!=='ink'){stopSpray();return}
  if(sprayPoint&&Date.now()-sprayLastMove>120&&live.points.length<1200){live.points.push([...sprayPoint]);render()}
 },65+live.spacing*2);
}
function moveSpray(p){
 sprayPoint=p;sprayLastMove=Date.now();const gap=live.width/500*(.05+live.spacing/100*.85);
 let a=live.points[live.points.length-1],dx=p[0]-a[0],dy=p[1]-a[1],d=Math.hypot(dx,dy);
 if(d>=gap){const n=Math.min(Math.floor(d/gap),1200-live.points.length);for(let i=1;i<=n;i++)live.points.push([a[0]+dx/d*gap*i,a[1]+dy/d*gap*i]);}
}
function normalized(e){const r=ink.getBoundingClientRect(),s=Math.min(r.width,r.height);return [(e.clientX-r.left-r.width/2)/s,(e.clientY-r.top-r.height/2)/s]}
ink.addEventListener('pointerdown',e=>{if(state.mode==='stage'||gesture||e.button>0)return;e.preventDefault();const p=normalized(e);if(tool==='text'){pendingText={mode:state.mode,p,color,width};$('annotationText').value='';$('textDialog').showModal();$('annotationText').focus();return}
 ink.setPointerCapture(e.pointerId);gesture={id:e.pointerId,before:snapshot(),kind:'ink'};live={type:tool,color,width:tool==='spray'?spraySize:tool==='erase'?width*3:width,points:[p]};if(tool==='spray'){Object.assign(live,{seed:Math.floor(Math.random()*4294967296),density:sprayDensity,spacing:spraySpacing});startSpray(p)}render()});
ink.addEventListener('pointermove',e=>{if(gesture?.kind!=='ink'||gesture.id!==e.pointerId)return;const p=normalized(e);if(live.type==='spray'){moveSpray(p)}else if(live.type==='pen'||live.type==='erase'){if(live.points.length<6000)live.points.push(p)}else live.points=[live.points[0],p];render()});
function finishInk(e,cancel=false){if(gesture?.kind!=='ink'||gesture.id!==e.pointerId)return;stopSpray();if(!cancel){state[state.mode].push(live);record(gesture.before)}gesture=null;live=null;render()}
ink.addEventListener('pointerup',e=>finishInk(e));ink.addEventListener('pointercancel',e=>finishInk(e,true));
const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
function cast(e){const r=mount.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),cam)}
function planePoint(e,y=0){cast(e);const p=new T.Vector3();return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),p)}
const touches=new Map();let pinch=null;
mount.addEventListener('pointerdown',e=>{if(state.mode!=='stage'||view!=='edit'||!renderer||e.button>0)return;e.preventDefault();mount.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touches.size===2){if(gesture?.kind==='object')record(gesture.before);gesture=null;const [a,b]=[...touches.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};return}
 if(touches.size!==1)return;cast(e);const hits=ray.intersectObjects([...groups.values()],true);let hit=hits[0]?.object;while(hit&&!hit.userData.id)hit=hit.parent;let id=hit?.userData.id;
 if(id){selected=id;const o=state.objects.find(o=>o.id===id),p=planePoint(e,o.y);gesture={kind:'object',id:e.pointerId,before:snapshot(),object:id,offset:p?[o.x-p.x,o.z-p.z]:null};sync()}
 else{gesture={kind:'orbit',id:e.pointerId,x:e.clientX,y:e.clientY};selected='';sync()}});
mount.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&touches.size>=2){const [a,b]=[...touches.values()],d=Math.hypot(a.x-b.x,a.y-b.y),x=(a.x+b.x)/2,y=(a.y+b.y)/2;if(d>4&&pinch.d>4)edit.dist=clamp(edit.dist*pinch.d/d,2,25);const k=edit.dist*.002;edit.tx-= (x-pinch.x)*k*Math.cos(rad(edit.az));edit.tz+=(x-pinch.x)*k*Math.sin(rad(edit.az));edit.ty=clamp(edit.ty+(y-pinch.y)*k,-3,8);pinch={d,x,y};render();return}
 if(gesture?.id!==e.pointerId)return;if(gesture.kind==='orbit'){edit.az-= (e.clientX-gesture.x)*.5;edit.el=clamp(edit.el+(e.clientY-gesture.y)*.45,5,85);gesture.x=e.clientX;gesture.y=e.clientY;render()}else if(gesture.kind==='object'){const o=state.objects.find(o=>o.id===gesture.object),p=planePoint(e,o.y);if(p&&gesture.offset){o.x=clamp(p.x+gesture.offset[0],-8,8);o.z=clamp(p.z+gesture.offset[1],-8,8);fillSliders();render()}}});
function finishStage(e,cancel){touches.delete(e.pointerId);if(pinch){if(touches.size<2)pinch=null;return}if(gesture?.id===e.pointerId){if(gesture.kind==='object'){if(cancel){state=gesture.before;sync()}else record(gesture.before)}gesture=null}}
mount.addEventListener('pointerup',e=>finishStage(e,false));mount.addEventListener('pointercancel',e=>finishStage(e,true));mount.addEventListener('wheel',e=>{if(state.mode==='stage'&&view==='edit'){e.preventDefault();edit.dist=clamp(edit.dist*Math.exp(e.deltaY*.001),2,25);render()}},{passive:false});
const objectSpecs=[['x','Left / right',-8,8,.01],['z','Depth',-8,8,.01],['y','Elevation',-2,5,.01],['rot','Rotation',-180,180,1],['sx','Width scale',.2,4,.02],['sy','Height scale',.2,4,.02],['sz','Depth scale',.2,4,.02]];
const cameraSpecs=[['az','Azimuth',-180,180,1],['el','Elevation',-45,89,1],['dist','Distance',.5,20,.05],['roll','Roll',-180,180,1],['fov','Vertical FOV',.2,150,.1],['tx','Aim X',-8,8,.05],['ty','Aim height',-2,5,.05],['tz','Aim depth',-8,8,.05]];
let sliderBefore=null;
function createSliders(kind,specs,el){for(const [key,label,min,max,step] of specs){const l=document.createElement('label'),name=document.createElement('span'),out=document.createElement('output'),input=document.createElement('input');name.textContent=label;input.type='range';input.min=min;input.max=max;input.step=step;input.id=kind+'-'+key;input.setAttribute('aria-label',label);out.id=kind+'-'+key+'-out';l.append(name,out,input);el.append(l);
 input.addEventListener('input',()=>{const o=kind!=='object'?state.camera:state.objects.find(o=>o.id===selected);if(!o)return;if(!sliderBefore)sliderBefore=snapshot();o[key]=Number(input.value);out.textContent=input.value;if(kind!=='object'&&state.mode==='stage'){view='camera';syncView();syncLensInfo()}render()});
 input.addEventListener('change',()=>{if(sliderBefore){record(sliderBefore);sliderBefore=null}sync()});
 input.addEventListener('pointercancel',()=>{if(sliderBefore){record(sliderBefore);sliderBefore=null}})}}
createSliders('object',objectSpecs,$('objectControls'));createSliders('camera',cameraSpecs,$('cameraControls'));
const lensSpecs=[['fishFov','Fisheye coverage °',90,220,1],['strength','Distortion strength',0,100,1],['shiftX','Horizontal shift %',-40,40,1],['shiftY','Vertical shift %',-40,40,1],['dof','Depth of field blur',0,100,1],['focus','Focus distance',.1,30,.1]];
createSliders('lens',lensSpecs,$('lensControls'));
function fillSliders(){const o=state.objects.find(o=>o.id===selected);for(const [kind,specs,vals] of [['object',objectSpecs,o],['camera',cameraSpecs,state.camera],['lens',lensSpecs,state.camera]])for(const [key] of specs){const input=$(kind+'-'+key),out=$(kind+'-'+key+'-out');input.disabled=!vals;if(vals){input.value=vals[key];out.textContent=Number(vals[key].toFixed(2))}else out.textContent='—'}
 $('objectColor').disabled=!o;$('deleteObject').disabled=!o;$('duplicate').disabled=!o;if(o)$('objectColor').value=o.color}
function focalEquivalent(){return 43.2666153/(Math.sqrt(1+ratio()**2)*2*Math.tan(rad(state.camera.fov)/2))}
function setCameraLens(fn){change(()=>{fn(state.camera);view='camera'})}
function syncLensInfo(){
 const c=state.camera;const mm=focalEquivalent();$('focalInfo').textContent=c.projection==='rect'?mm.toFixed(1)+' mm equiv.':'';
}
function syncLens(){
 const c=state.camera;$('projection').value=c.projection;$('distortionType').value=c.distortion;$('lensFit').checked=c.fit;$('anamorphic').value=String(c.anamorphic);
 $('focalRow').hidden=c.projection!=='rect';$('camera-fov').closest('label').hidden=c.projection!=='rect';$('lens-fishFov').closest('label').hidden=c.projection==='rect';$('lens-strength').closest('label').hidden=c.distortion==='none';$('lens-focus').closest('label').hidden=c.dof===0;
 const mm=focalEquivalent(),match=[14,24,35,50,85,135,200].find(n=>Math.abs(n-mm)<.15);$('focalPreset').value=match?String(match):'';syncLensInfo();
}
$('projection').onchange=e=>setCameraLens(c=>c.projection=e.target.value);
$('distortionType').onchange=e=>setCameraLens(c=>{c.distortion=e.target.value;if(c.distortion!=='none'&&c.strength===0)c.strength=40});
$('lensFit').onchange=e=>setCameraLens(c=>c.fit=e.target.checked);
$('anamorphic').onchange=e=>setCameraLens(c=>c.anamorphic=Number(e.target.value));
$('focalPreset').onchange=e=>{const f=Number(e.target.value);if(f>0)setCameraLens(c=>{c.fov=2*Math.atan(43.2666153/(Math.sqrt(1+ratio()**2)*2*f))*180/Math.PI})};
$('resetLens').onclick=()=>setCameraLens(c=>Object.assign(c,lensDefault,{fov:cameraDefault.fov}));
function cameraPrompt(){
 const c=state.camera,p=c.projection==='rect'?`${focalEquivalent().toFixed(1)} mm full-frame-equivalent rectilinear lens, vertical field of view ${c.fov.toFixed(1)}°`:`${c.projection==='circle'?'Circular':'Full-frame diagonal'} equidistant fisheye, ${c.fishFov}° coverage`;
 return `Use this composition as a spatial reference. Frame ${state.rw}:${state.rh}. Camera azimuth ${c.az}°, elevation ${c.el}°, roll ${c.roll}°, distance ${c.dist} stage units, aim point (${c.tx}, ${c.ty}, ${c.tz}). ${p}. Optical distortion: ${c.distortion}${c.distortion!=='none'?', strength '+c.strength+'% (schematic)':''}; auto fit ${c.fit?'on':'off'}. Lens shift X ${c.shiftX}%, Y ${c.shiftY}%. Anamorphic horizontal field multiplier ${c.anamorphic}×. ${c.dof?'Simulate depth of field, focus at '+c.focus+' stage units, blur strength '+c.dof+'%.':'Keep the scene in focus.'} Preserve the indicated positions, relative scale, perspective and occlusion. Do not copy the grid, schematic mannequins or annotations literally.`;
}
$('copyCameraPrompt').onclick=async()=>{const text=cameraPrompt();try{await navigator.clipboard.writeText(text);$('status').textContent='Camera prompt copied'}catch{window.prompt('Copy camera and lens prompt:',text)}};
function setMode(m){stopSpray();state.mode=m;gesture=null;live=null;touches.clear();pinch=null;persist();sync()}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{tool=b.dataset.tool;syncDrawing()};
for(const c of palette){const b=document.createElement('button');b.className='swatch';b.style.background=c;b.dataset.color=c;b.setAttribute('aria-label','Use '+c);b.onclick=()=>{color=c;syncDrawing()};$('palette').append(b)}
$('color').oninput=e=>{color=e.target.value;syncDrawing()};$('width').oninput=e=>{if(tool==='spray')spraySize=Number(e.target.value);else width=Number(e.target.value);syncDrawing()};$('sprayDensity').oninput=e=>{sprayDensity=Number(e.target.value);syncDrawing()};$('spraySpacing').oninput=e=>{spraySpacing=Number(e.target.value);syncDrawing()};
function syncDrawing(){for(const b of document.querySelectorAll('[data-tool]'))b.classList.toggle('active',b.dataset.tool===tool);for(const b of document.querySelectorAll('.swatch'))b.classList.toggle('active',b.dataset.color===color);$('color').value=color;const spray=tool==='spray';$('sprayPanel').hidden=!spray;$('widthLabel').textContent=spray?'Spread':'Width';$('width').min=spray?6:1;$('width').max=spray?120:30;$('width').value=spray?spraySize:width;$('widthOut').value=spray?spraySize:width;$('densityOut').value=sprayDensity;$('spacingOut').value=spraySpacing}
function setRatio(r,a,b){if(!Number.isFinite(a)||!Number.isFinite(b)||a<=0||b<=0||a/b<.1||a/b>10){alert('Use a positive ratio between 1:10 and 10:1.');return}change(()=>{state.ratio=r;state.rw=a;state.rh=b})}
$('ratio').onchange=e=>{const r=e.target.value;if(r==='custom'){$('custom').hidden=false;return}setRatio(r,...r.split(':').map(Number))};
$('applyRatio').onclick=()=>setRatio('custom',Number($('rw').value),Number($('rh').value));
$('clearInk').onclick=()=>{if(state[state.mode].length&&confirm('Clear this drawing? You can undo.'))change(()=>state[state.mode]=[])};
const promptText='Treat the attached sketch as a compositional and spatial reference, not an artistic style reference. Preserve relative placement, scale, orientation, occlusion and spatial relationships. Treat coloured marks, mannequins and annotations as schematic instructions rather than literal artistic details.';
$('prompt').onclick=async()=>{try{await navigator.clipboard.writeText(state.mode==='compose'?cameraPrompt():promptText);$('status').textContent='Prompt copied';setTimeout(()=>{if(saved)$('status').textContent='Saved on device'},2000)}catch{window.prompt('Copy this prompt:',state.mode==='compose'?cameraPrompt():promptText)}};
$('editView').onclick=()=>{view='edit';sync()};$('cameraView').onclick=()=>{view='camera';$('objDetails').open=false;$('cameraDetails').open=true;sync()};$('lensView').onclick=()=>{view='camera';$('objDetails').open=false;$('cameraDetails').open=false;$('lensDetails').open=true;sync();$('lensDetails').scrollIntoView({block:'start'})};$('resetView').onclick=()=>{edit=clone(editDefault);render()};
$('gridExport').onchange=e=>change(()=>state.grid=e.target.checked);$('resetCamera').onclick=()=>change(()=>{state.camera=clone(cameraDefault);view='camera'});
$('clearStage').onclick=()=>{if(state.objects.length&&confirm('Remove all stage objects? You can undo.'))change(()=>{state.objects=[];selected=''})};
let seq=0;function uid(){return 'o'+Date.now().toString(36)+(seq++).toString(36)}
$('addObject').onclick=()=>change(()=>{const type=$('addType').value,i=state.objects.length;selected=uid();state.objects.push({id:selected,type,name:type[0].toUpperCase()+type.slice(1)+' '+(i+1),color:palette[1+i%6],x:(i%4-1.5)*.8,y:0,z:Math.floor(i/4)*.8,rot:0,sx:1,sy:1,sz:1});view='edit';$('objDetails').open=true});
$('objectList').onchange=e=>{selected=e.target.value;if(selected)$('objDetails').open=true;sync()};
$('objectColor').onchange=e=>{const o=state.objects.find(o=>o.id===selected);if(o)change(()=>o.color=e.target.value)};
$('deleteObject').onclick=()=>change(()=>{state.objects=state.objects.filter(o=>o.id!==selected);selected=''});
$('duplicate').onclick=()=>{const o=state.objects.find(o=>o.id===selected);if(o)change(()=>{const copy=clone(o);copy.id=uid();copy.name+=' copy';copy.x=clamp(copy.x+.5,-8,8);state.objects.push(copy);selected=copy.id})};
function syncView(){
 $('editView').classList.toggle('selected',view==='edit');$('cameraView').classList.toggle('selected',view==='camera');
 $('hint').textContent=state.mode==='sketch'?'Draw inside the white image frame':state.mode==='compose'?'Annotate the live output camera view':view==='edit'?'Drag object or orbit · camera controls switch to preview':'Live output camera · Edit view to move objects';
}
function sync(){for(const b of document.querySelectorAll('[data-mode]')){const active=b.dataset.mode===state.mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)}
 $('drawPanel').hidden=state.mode==='stage';$('stagePanel').hidden=state.mode!=='stage';$('ratio').value=state.ratio;$('custom').hidden=state.ratio!=='custom';$('rw').value=state.rw;$('rh').value=state.rh;
 syncView();$('gridExport').checked=state.grid;$('exportGrid').checked=state.grid;$('exportGridRow').hidden=state.mode==='sketch';
 $('objectList').replaceChildren(new Option('No object',''),...state.objects.map(o=>new Option(o.name,o.id)));$('objectList').value=selected;fillSliders();syncLens();syncDrawing();syncHistory();resize()}
let exportFile=null,exportURL=null;
function invalidateExport(){exportFile=null;if(exportURL)URL.revokeObjectURL(exportURL);exportURL=null;$('exportResult').hidden=true;$('exportError').textContent=''}
$('export').onclick=()=>{invalidateExport();$('exportGridRow').hidden=state.mode==='sketch';$('exportGrid').checked=state.grid;$('exportDialog').showModal()};
$('exportGrid').onchange=e=>{if(state.mode==='sketch')return;change(()=>state.grid=e.target.checked);invalidateExport()};
$('closeExport').onclick=()=>$('exportDialog').close();
$('fileFormat').onchange=invalidateExport;$('resolution').onchange=invalidateExport;
$('prepare').onclick=async()=>{invalidateExport();$('prepare').disabled=true;$('exportGrid').disabled=true;try{
 const n=Number($('resolution').value),r=ratio(),w=Math.max(1,Math.round(n*Math.min(1,r))),h=Math.max(1,Math.round(n*Math.min(1,1/r))),fmt=$('fileFormat').value;
 const out=document.createElement('canvas');out.width=w;out.height=h;const g=out.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);
 if(state.mode!=='sketch'){if(!render3d(w,h,true))throw Error(webglError);g.drawImage(renderer.domElement,0,0,w,h)}
 if(state.mode!=='stage'){const layer=document.createElement('canvas');layer.width=w;layer.height=h;renderInk(layer.getContext('2d'),w,h,state[state.mode],null);g.drawImage(layer,0,0)}
 render();const blob=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('Could not encode image')),'image/'+fmt,.94));const ext=fmt==='jpeg'?'jpg':'png';exportFile=new File([blob],'Mise-'+state.mode+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext,{type:blob.type});exportURL=URL.createObjectURL(exportFile);$('preview').src=exportURL;$('exportInfo').textContent=w+' × '+h+' px · '+(blob.size/1024).toFixed(0)+' KB';$('exportResult').hidden=false;$('share').hidden=!(navigator.canShare&&navigator.canShare({files:[exportFile]})); 
 }catch(e){$('exportError').textContent=e.message;render()}finally{$('prepare').disabled=false;$('exportGrid').disabled=false}};
$('share').onclick=async()=>{if(!exportFile)return;try{await navigator.share({files:[exportFile],title:'Mise composition'})}catch(e){if(e.name!=='AbortError')$('exportError').textContent='Sharing unavailable. Use Download instead.'}};
$('download').onclick=()=>{if(!exportFile)return;const a=document.createElement('a');a.href=exportURL;a.download=exportFile.name;document.body.appendChild(a);a.click();a.remove()};
window.addEventListener('pagehide',()=>{if(sliderBefore){record(sliderBefore);sliderBefore=null}persist()});
sync();persist();

// Service worker updates: install a complete new offline cache before asking
// the user to activate it. Keep the existing project key and data schema.
const APP_VERSION='1.2.0';
$('installedVersion').textContent=APP_VERSION;
let updateRegistration=null, updateRegistrationPromise=null, applyingUpdate=false, updateChecking=false, externalActivation=false;
const watchedWorkers=new WeakSet();
function updateMessage(message){$('updateStatus').textContent=message}
function setUpdateReady(message='A new version is downloaded and ready. Save and relaunch to install it.'){
 $('updateMenu').classList.add('update-ready');$('updateMenu').textContent=APP_VERSION+' ↑';
 $('applyUpdate').hidden=false;updateMessage(message);
}
function watchWorker(worker){
 if(!worker||watchedWorkers.has(worker))return;watchedWorkers.add(worker);
 const hadController=!!navigator.serviceWorker.controller;
 const changed=()=>{
  if(worker.state==='installed'){
   if(hadController||navigator.serviceWorker.controller)setUpdateReady();
   else updateMessage('Offline setup complete. The current version is installed.');
  }else if(worker.state==='redundant'&&!applyingUpdate){
   updateMessage('The update could not be prepared. Your current version is unchanged. Check again while online.');
  }
 };
 worker.addEventListener('statechange',changed);changed();
}
function inspectUpdate(){
 if(updateRegistration?.waiting&&navigator.serviceWorker.controller){setUpdateReady();return true}
 if(updateRegistration?.installing){watchWorker(updateRegistration.installing);updateMessage('Downloading app files. Please wait…');return true}
 if(externalActivation){setUpdateReady('A newer version has been activated in another window. Relaunch to use it.');return true}
 return false;
}
$('closeUpdate').onclick=()=>$('updateDialog').close();
$('updateMenu').onclick=()=>{
 $('updateDialog').showModal();
 if(!inspectUpdate()&&!updateChecking)updateMessage('Check for a newer version while online.');
};
$('checkUpdate').onclick=async()=>{
 if(updateChecking||applyingUpdate)return;
 if(!('serviceWorker'in navigator)||!updateRegistrationPromise){updateMessage('App updates need a supported browser and HTTPS hosting.');return}
 if(inspectUpdate())return;
 if(!navigator.onLine){updateMessage('Could not check for updates while offline. Connect to the internet and try again.');return}
 updateChecking=true;$('checkUpdate').disabled=true;updateMessage('Checking for updates…');
 try{
  const reg=await updateRegistrationPromise;
  if(!reg)throw Error('Offline setup failed');
  await reg.update();
  if(!inspectUpdate())updateMessage('No newer version found. You are using '+APP_VERSION+'.');
 }catch(e){updateMessage('Could not check for updates. Confirm that you are online and try again.')}
 finally{updateChecking=false;$('checkUpdate').disabled=false}
};
$('applyUpdate').onclick=()=>{
 if(applyingUpdate)return;
 persist();
 if(!saved){updateMessage('Your project could not be saved. Export important work before relaunching.');return}
 const worker=updateRegistration?.waiting;
 if(!worker&&externalActivation){location.reload();return}
 if(!worker){updateMessage('The update is not ready yet. Please check again.');$('applyUpdate').hidden=true;return}
 applyingUpdate=true;$('applyUpdate').disabled=true;$('checkUpdate').disabled=true;
 updateMessage('Installing update and relaunching…');
 worker.postMessage({type:'MISE_SKIP_WAITING'});
 setTimeout(()=>{if(applyingUpdate){applyingUpdate=false;$('applyUpdate').disabled=false;$('checkUpdate').disabled=false;updateMessage('Relaunch is taking longer than expected. Close and reopen Mise if necessary.')}},15000);
};
if('serviceWorker'in navigator&&location.protocol!=='file:'){
 let previousController=navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  const next=navigator.serviceWorker.controller;
  if(applyingUpdate){persist();location.reload();return}
  if(previousController&&next!==previousController){externalActivation=true;setUpdateReady('A newer version has been activated. Relaunch to use it.')}
  previousController=next;
 });
 updateRegistrationPromise=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  updateRegistration=reg;
  reg.addEventListener('updatefound',()=>watchWorker(reg.installing));
  inspectUpdate();return reg;
 }).catch(()=>{updateMessage('Offline setup unavailable. Updates require HTTPS hosting and a working service worker.');return null});
 // A periodic online background check only downloads the new version; it
 // does not activate or reload the editor while the user is drawing.
 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&navigator.onLine&&updateRegistration&&!applyingUpdate&&!updateRegistration.waiting&&!updateRegistration.installing){
   updateRegistration.update().then(()=>inspectUpdate()).catch(()=>{});
  }
 });
}
