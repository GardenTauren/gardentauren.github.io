import * as THREE from './vendor/three.module.min.js';

const container = document.getElementById('scene');
let renderer;
let vectorMode = false;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
} catch {
  const { SVGRenderer } = await import('./vendor/SVGRenderer.js');
  renderer = new SVGRenderer();
  renderer.setClearColor('#151c1a', 0);
  renderer.setQuality('high');
  vectorMode = true;
}
renderer.setPixelRatio?.(Math.min(devicePixelRatio, 1.6));
if (renderer.shadowMap) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.domElement.setAttribute('aria-label', 'Sala 3D. Monitores, rack, cuaderno y portátil abren herramientas. El menú ofrece los mismos accesos.');
container.append(renderer.domElement);
document.getElementById('scene-message').hidden = true;

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-6,6,4,-4,.1,80);
const target = new THREE.Vector3(0,1.25,0);
let azimuth = .62;
let elevation = .60;
let zoom = 1;
let verified = false;
let dns = 'domestic';
let interviewReady = false;
const pickable = [];
const warm = '#ffa063', cream = '#e7d9b8', green = '#91c18c';
const materials = {};
function mat(color, options = {}) {
  const key = color + JSON.stringify(options);
  return materials[key] ??= (vectorMode ? new THREE.MeshBasicMaterial({ color, ...options }) : new THREE.MeshStandardMaterial({ color, roughness: .72, ...options }));
}
function box(w,h,d,x,y,z,color,parent=scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d, Math.max(1,Math.ceil(w/1.2)), Math.max(1,Math.ceil(h/1.2)), Math.max(1,Math.ceil(d/1.2))),mat(color));
  mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function cylinder(top,bottom,height,x,y,z,color,parent=scene,segments=16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,height,segments),mat(color));
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function label(text,width,height,x,y,z,options={}) {
  const canvas=document.createElement('canvas'); canvas.width=1024;canvas.height=Math.round(1024*height/width);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=options.background??'#263c30';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=options.color??'#e7d9b8';
  ctx.font=(options.bold?'bold ':'')+(options.size??90)+'px monospace';ctx.textBaseline='middle';
  ctx.fillText(text,45,canvas.height/2,canvas.width-90);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial(vectorMode ? {color:options.background??'#263c30'} : {map:texture}));
  mesh.position.set(x,y,z);scene.add(mesh); return mesh;
}
function tag(object,app,name) { object.userData.app=app;object.userData.label=name;pickable.push(object); }

scene.add(new THREE.HemisphereLight('#f4e8c7','#293b32',vectorMode?1.25:2.3));
const sunlight=new THREE.DirectionalLight('#ffd0a2',vectorMode?1.5:3.2);sunlight.position.set(-3,8,5);
sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
sunlight.shadow.camera.left=-6;sunlight.shadow.camera.right=6;sunlight.shadow.camera.top=6;sunlight.shadow.camera.bottom=-6;
sunlight.shadow.normalBias=.04;scene.add(sunlight);
const fill=new THREE.PointLight('#8dbf9d',6,9,2);fill.position.set(1,3.4,0);scene.add(fill);

// Architectural shell and individually modeled floorboards.
if (!vectorMode) box(8.2,.25,6.3,0,-.14,0,'#2d3c30');
for(let row=0;row<13;row++) {
  for(let column=0;column<5;column++) {
    const color=['#887657','#8e7b5c','#9b8562','#a18b67'][(row+column*3)%4];
    box(1.59,.055,.465,-3.22+column*1.61,.015,-2.82+row*.47,color);
  }
}
box(8.2,3.6,.16,0,1.65,-3.12,'#55644e');
box(.16,3.6,6.3,-4.05,1.65,0,'#647359');
box(8.25,.12,.22,0,3.48,-3.1,cream);
box(.22,.12,6.3,-4.05,3.48,0,cream);
box(8,.12,.18,0,.14,-2.98,'#313e30');
box(.18,.12,6.1,-3.94,.14,0,'#313e30');
box(8,.10,.02,0,.65,-3.025,'#c17b4e');
const wallBrand=label('OCTOSEC',2.35,.45,-2.05,2.72,-3.015,{bold:true,size:150,background:'#55644e',color:'#eadfbd'});
label('INFRAESTRUCTURA / SEGURIDAD / DESARROLLO',2.7,.18,-2.05,2.34,-3.012,{size:44,background:'#55644e',color:'#d0d2b1'});

// Night window with a mountain silhouette and a moon.
box(2.4,1.8,.13,1.05,2.12,-2.97,'#26352f');
box(2.17,1.58,.05,1.05,2.12,-2.87,'#1c3d43');
const mountainGeometry=new THREE.ConeGeometry(.63,.9,3);
for(const [x,y,scale] of [[.32,1.68,1],[1.1,1.8,1.3],[1.88,1.61,.8]]) {
  const mountain=new THREE.Mesh(mountainGeometry,mat('#3c5a50'));
  mountain.position.set(x,y,-2.81);mountain.scale.set(scale,scale,.12);scene.add(mountain);
}
const moon=new THREE.Mesh(new THREE.CircleGeometry(.16,24),new THREE.MeshBasicMaterial({color:'#f6dfab'}));moon.position.set(.43,2.61,-2.79);scene.add(moon);
box(.07,1.7,.16,1.05,2.12,-2.78,'#d4c7a4');
box(2.4,.08,.19,1.05,2.12,-2.78,'#d4c7a4');
box(2.5,.10,.4,1.05,1.19,-2.76,'#c6b28a');

// Conduits and an industrial pendant.
for(const x of [2.65,2.8]) box(.035,3.1,.035,x,1.8,-2.99,'#28382d');
cylinder(.025,.025,.85,-1.7,3.1,-.1,'#253329');
const shade=new THREE.Mesh(new THREE.ConeGeometry(.34,.25,20,1,true),mat('#d4844d',{side:THREE.DoubleSide}));
shade.position.set(-1.7,2.64,-.1);scene.add(shade);
const bulb=new THREE.Mesh(new THREE.SphereGeometry(.08,12,8),new THREE.MeshBasicMaterial({color:'#ffe1a5'}));bulb.position.set(-1.7,2.53,-.1);scene.add(bulb);
const deskLight=new THREE.PointLight('#ffc284',8,5,2);deskLight.position.set(-1.7,2.45,-.1);scene.add(deskLight);

// Server cabinet.
const rack=new THREE.Group();rack.position.set(2.85,0,-1.65);scene.add(rack);
box(1.15,2.55,1.05,0,1.36,0,'#26372d',rack);
box(1.02,2.32,.06,0,1.36,.56,'#111f19',rack);
for(const x of [-.51,.51]) box(.06,2.45,.09,x,1.36,.60,'#78826a',rack);
label('OCTOSEC / RACK',.9,.16,2.85,2.43,-1.025,{size:87,background:'#26372d'});
const leds=[];
for(let row=0;row<6;row++) {
  const unit=box(.89,.23,.08,0,2.12-row*.30,.62,'#44533f',rack);
  tag(unit,'network','Rack · inspeccionar red');
  for(let vent=0;vent<10;vent++) box(.035,.10,.012,-.30+vent*.054,2.12-row*.30,.67,'#18271e',rack);
  const led=new THREE.Mesh(new THREE.SphereGeometry(.027,8,6),new THREE.MeshBasicMaterial({color:row===2?warm:green}));
  led.position.set(.34,2.12-row*.30,.68);rack.add(led);leds.push(led);
}
tag(rack,'network','Rack · inspeccionar red');
box(.95,.25,.04,0,.33,.63,'#3c4b38',rack);
for(let vent=0;vent<5;vent++) box(.7,.018,.016,0,.25+vent*.04,.66,'#18271e',rack);
for(let index=0;index<3;index++) {
  const points=[new THREE.Vector3(3.1+index*.08,.25,-1),new THREE.Vector3(3.2+index*.08,.09,-.6),new THREE.Vector3(2.6,.09,.1),new THREE.Vector3(1.2,.1,.1)];
  const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,.018,5,false),mat(['#d58c55','#7eaa86','#34473b'][index]));
  scene.add(cable);
}

// Workbench, steel legs and drawers.
box(4.4,.16,1.5,-.75,1.15,-.65,'#b5976a');
box(4.47,.07,1.55,-.75,1.05,-.65,'#67553b');
for(const x of [-2.6,1.12]) {
  box(.12,1.05,.12,x,.53,-1.2,'#2b3b2e');
  box(.12,1.05,.12,x,.53,-.1,'#2b3b2e');
  box(.16,.10,1.3,x,.12,-.65,'#52654a');
}
box(.95,.77,1.15,-2.23,.65,-.65,'#526047');
for(const y of [.40,.65,.90]) {
  box(.84,.19,.04,-2.23,y,-.055,'#6e795b');
  box(.24,.035,.06,-2.23,y,-.02,'#c5c3a0');
}

// CRT-style monitors have dynamic canvas screens.
const monitorTextures=[];
function monitor(x,z,app) {
  const group=new THREE.Group();group.position.set(x,1.24,z);scene.add(group);
  box(1.42,.96,.26,0,.69,0,'#ced0ac',group);
  box(1.26,.77,.05,0,.72,.155,'#23352b',group);
  box(.16,.35,.17,0,.10,0,'#777e60',group);
  box(.65,.06,.40,0,-.03,.10,'#b4b891',group);
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=390;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.66),new THREE.MeshBasicMaterial(vectorMode ? {color:'#214e36'} : {map:texture}));
  screen.position.set(0,.72,.187);group.add(screen);
  tag(group,app,app==='terminal'?'Monitor · abrir terminal':'Monitor · abrir ticket');
  monitorTextures.push({canvas,texture,app});
  return group;
}
monitor(-1.62,-1.08,'ticket');
const rightMonitor=monitor(-.05,-1.10,'terminal');rightMonitor.rotation.y=-.10;
function paintMonitors() {
  monitorTextures.forEach(({canvas,texture,app})=>{
    const ctx=canvas.getContext('2d');ctx.fillStyle='#10261c';ctx.fillRect(0,0,640,390);
    ctx.fillStyle='#ffa063';ctx.font='24px monospace';ctx.fillText(app==='terminal'?'OCTOSEC / TERMINAL':'MESA DE AYUDA',30,48);
    ctx.fillStyle='#a7d7b0';ctx.font='22px monospace';
    const lines = app === 'terminal'
      ? ['PUESTO DE SOPORTE', interviewReady ? 'DIAGNOSTICO ABIERTO' : 'EN ESPERA', '', '', '_']
      : ['CONSULTA RECIBIDA', 'Sofia solicita ayuda.', '', '', verified ? 'CASO CERRADO' : 'HABLAR CON SOFIA'];
    lines.forEach((line,index)=>ctx.fillText(line,30,108+index*49));
    if(app==='ticket'&&verified){ctx.fillStyle='#b9efbd';ctx.fillRect(30,340,580,6);}
    texture.needsUpdate=true;
  });
}
paintMonitors();

// Keyboard, mouse, desk mat and mug.
box(1.8,.025,.57,-.83,1.25,-.05,'#314a39');
const keyboard=box(1.25,.07,.34,-1.05,1.30,-.05,'#8d9c77');tag(keyboard,'terminal','Teclado · abrir terminal');
for(let row=0;row<4;row++) for(let col=0;col<14;col++) box(.065,.025,.055,-1.59+col*.082,1.346,-.17+row*.076,row===3&&col<5?'#d18d56':'#c8ccaa');
const mouse=new THREE.Mesh(new THREE.SphereGeometry(.1,12,8),mat('#bcc5a1'));mouse.scale.set(.7,.3,1.05);mouse.position.set(.05,1.30,-.02);scene.add(mouse);
cylinder(.13,.11,.26,.58,1.40,-.42,'#d78c52');
cylinder(.11,.11,.012,.58,1.535,-.42,'#302b1e');
const handle=new THREE.Mesh(new THREE.TorusGeometry(.08,.025,8,14),mat('#d78c52'));handle.position.set(.73,1.42,-.42);scene.add(handle);

// Notebook and sticky notes.
const notebook=box(.68,.055,.47,-2.35,1.28,-.12,'#ddcba1');notebook.rotation.y=-.17;tag(notebook,'design','Cuaderno · mesa de game design');
for(let index=0;index<6;index++) box(.3,.004,.01,-2.35,1.312,-.26+index*.05,'#9b9d78');
const sticky=label('DNS?',.26,.2,-1.23,1.50,-.89,{background:'#d9bc69',color:'#363d29',size:150});
sticky.rotation.z=-.08;

// Side bench and laptop for automation.
box(1.55,.12,.90,-3.03,.85,1.35,'#b5976a');
for(const x of [-3.6,-2.5]) for(const z of [1.05,1.65]) box(.075,.8,.075,x,.4,z,'#3e5140');
const laptop=new THREE.Group();laptop.position.set(-3.02,.94,1.30);laptop.rotation.y=.18;scene.add(laptop);
box(.85,.045,.52,0,0,0,'#aeb998',laptop);
box(.86,.58,.04,0,.3,-.22,'#6f8264',laptop);
box(.74,.45,.02,0,.31,-.193,'#173429',laptop);
tag(laptop,'automation','Portátil · analizar inventario');

// Chair.
const chair=new THREE.Group();chair.position.set(-.7,0,1.0);chair.rotation.y=-.3;scene.add(chair);
box(.85,.18,.8,0,.61,0,'#405b45',chair);box(.82,.8,.14,0,1.06,.34,'#526e50',chair);
cylinder(.07,.07,.48,0,.28,0,'#718364',chair);
for(let index=0;index<5;index++){const angle=index*Math.PI*2/5;const foot=box(.07,.06,.62,Math.sin(angle)*.21,.08,Math.cos(angle)*.21,'#394e39',chair);foot.rotation.y=angle;}

// Low-poly plant and wall shelving.
cylinder(.25,.19,.48,2.9,.25,1.65,'#b97c51');
for(let index=0;index<9;index++) {
  const angle=index*2.4;
  const leaf=new THREE.Mesh(new THREE.ConeGeometry(.11,.85,5),mat(index%2?'#5c7d4f':'#819461'));
  leaf.position.set(2.9+Math.sin(angle)*.14,.70+index%3*.10,1.65+Math.cos(angle)*.14);
  leaf.rotation.set(Math.cos(angle)*.45,angle,Math.sin(angle)*.45);scene.add(leaf);
}
box(.45,.09,1.7,-3.77,2.45,.35,'#b59b71');
for(let index=0;index<7;index++) {
  const book=box(.21,.45+(index%3)*.08,.12,-3.76,2.72,.85-index*.19,['#c88d58','#657d57','#c6bd8c'][index%3]);
  book.rotation.z=.05;
}

// Contact pin board.
const board=box(.05,.9,1.3,-3.92,1.7,1.5,'#a69168');tag(board,'profile','Pizarrón · sobre Alejandro');
const card=box(.025,.36,.7,-3.88,1.77,1.45,'#ded9b9');tag(card,'profile','Pizarrón · sobre Alejandro');

function positionCamera() {
  const radius=15;
  camera.position.set(Math.sin(azimuth)*Math.cos(elevation)*radius,Math.sin(elevation)*radius,Math.cos(azimuth)*Math.cos(elevation)*radius).add(target);
  camera.lookAt(target);camera.zoom=zoom;camera.updateProjectionMatrix();render();
}
function resize() {
  const width=container.clientWidth,height=container.clientHeight;
  renderer.setSize(width,height);
  const aspect=width/Math.max(height,1);
  const span=aspect<1.2?10.5/aspect:8.4;
  camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;
  positionCamera();
}
function render(){renderer.render(scene,camera);}
new ResizeObserver(resize).observe(container);

const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let down;
function hit(event) {
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(pickable,true);
  for(const result of hits) {
    let object=result.object;
    while(object&&!object.userData.app)object=object.parent;
    if(object)return object;
  }
}
renderer.domElement.addEventListener('pointerdown',event=>{
  down={x:event.clientX,y:event.clientY,azimuth,elevation,moved:false};
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointermove',event=>{
  if(down){
    const dx=event.clientX-down.x,dy=event.clientY-down.y;
    if(Math.hypot(dx,dy)>8)down.moved=true;
    if(down.moved){
      azimuth=THREE.MathUtils.clamp(down.azimuth+dx*.004,.15,1.2);
      elevation=THREE.MathUtils.clamp(down.elevation+dy*.003,.36,.9);
      positionCamera();
    }
  }else{
    const object=hit(event);
    renderer.domElement.style.cursor=object?'pointer':'grab';
    document.getElementById('hover-label').textContent=object?.userData.label??'Arrastrá para girar · Tocá un objeto';
  }
});
renderer.domElement.addEventListener('pointerup',event=>{
  if(down&&!down.moved){const object=hit(event);if(object)document.dispatchEvent(new CustomEvent('lab-open',{detail:object.userData.app}));}
  down=undefined;
});
renderer.domElement.addEventListener('pointercancel',()=>{down=undefined;});
document.getElementById('camera-reset').addEventListener('click',()=>{azimuth=.62;elevation=.6;zoom=1;positionCamera();});
document.addEventListener('lab-state',event=>{
  verified=event.detail.verified;dns=event.detail.dns;interviewReady=event.detail.interviewReady;
  leds[2].material.color.set(verified?green:warm);
  paintMonitors();render();
});
renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();document.getElementById('scene-message').hidden=false;
  document.getElementById('scene-message').textContent='La vista 3D se pausó. Las herramientas siguen disponibles en el menú.';
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{document.getElementById('scene-message').hidden=true;render();});
resize();
