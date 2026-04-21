import * as THREE from 'three';
import { Sky }            from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass }     from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass }from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass }     from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader }     from 'three/examples/jsm/shaders/FXAAShader.js';

// ══════════════════════════════════════
//  CONFIG
// ══════════════════════════════════════
const CFG = {
  CELL:80, BLOCK:60, ROAD:20, GRID:10,
  get HALF(){ return this.GRID/2*this.CELL; },
  PLAYER_SPEED:7, SPRINT_SPEED:14,
  CAR_ACCEL:42, CAR_BRAKE:70, CAR_FRICTION:22,
  CAR_MAX:62, CAR_TURN:2.2, POLICE_MAX:72, WIN_MONEY:10000,
};
const Z={DOWN:0,COMM:1,RESI:2,PARK:3,INDU:4,TOWN:5,VILL:6,FOREST:7,BEACH:8,CLUB:9,HOTEL:10,MARKET:11,FARM:12,SUBURB:13,HARBOR:14,CAMPUS:15,STADIUM:16,HOSPITAL:17,CHINATOWN:18,WATERFRONT:19,CONSTRUCTION:20,SLUM:21,MALL:22,CEMETERY:23,MOUNTAIN:24,DESERT:25,ZOO:26,MARINA:27,GOLF:28,
  // New zones
  AIRPORT:29,CASINO:30,PRISON:31,MUSEUM:32,TEMPLE:33,CHURCH:34,RACETRACK:35,SKATEPARK:36,
  JUNKYARD:37,POWERPLANT:38,MILITARY:39,AMUSEMENT:40,QUARRY:41,VINEYARD:42,OBSERVATORY:43,
  AQUARIUM:44,THEATER:45,REFINERY:46,SHIPYARD:47,TRAILER:48,DINER:49,ARCADE:50,LIBRARY:51,
  FIRESTATION:52,POLICESTATION:53,METRO:54,BOTANICAL:55,NIGHTMARKET:56
};
const CITY=[
  // row 0 — north edge: forest, countryside, luxury, downtown
  [Z.FOREST,Z.OBSERVATORY,Z.VILL,Z.VINEYARD,Z.FARM,Z.CAMPUS,Z.HOTEL,Z.DOWN,Z.CASINO,Z.DOWN],
  // row 1 — forest fringe into city
  [Z.FOREST,Z.BOTANICAL,Z.PARK,Z.TOWN,Z.NIGHTMARKET,Z.CAMPUS,Z.HOTEL,Z.DOWN,Z.LIBRARY,Z.COMM],
  // row 2 — cultural belt
  [Z.VILL,Z.TOWN,Z.CHINATOWN,Z.TEMPLE,Z.MARKET,Z.MUSEUM,Z.HOTEL,Z.THEATER,Z.CHURCH,Z.RESI],
  // row 3 — civic services
  [Z.FARM,Z.TOWN,Z.COMM,Z.HOSPITAL,Z.FIRESTATION,Z.POLICESTATION,Z.COMM,Z.ARCADE,Z.RESI,Z.RESI],
  // row 4 — waterfront and industry
  [Z.BEACH,Z.HARBOR,Z.WATERFRONT,Z.AQUARIUM,Z.INDU,Z.CLUB,Z.CLUB,Z.DINER,Z.PARK,Z.RESI],
  // row 5 — heavy industry and nightlife
  [Z.BEACH,Z.MARINA,Z.REFINERY,Z.POWERPLANT,Z.CONSTRUCTION,Z.INDU,Z.CLUB,Z.SLUM,Z.TRAILER,Z.RESI],
  // row 6 — entertainment and transport
  [Z.WATERFRONT,Z.SHIPYARD,Z.AMUSEMENT,Z.STADIUM,Z.RACETRACK,Z.METRO,Z.MALL,Z.SKATEPARK,Z.SUBURB,Z.RESI],
  // row 7 — outer suburbs and services
  [Z.CEMETERY,Z.SUBURB,Z.JUNKYARD,Z.AIRPORT,Z.AIRPORT,Z.PARK,Z.SUBURB,Z.SUBURB,Z.DINER,Z.GOLF],
  // row 8 — rural outskirts
  [Z.ZOO,Z.PRISON,Z.DESERT,Z.MILITARY,Z.FARM,Z.VILL,Z.VILL,Z.TEMPLE,Z.CEMETERY,Z.GOLF],
  // row 9 — wilderness
  [Z.ZOO,Z.QUARRY,Z.DESERT,Z.MOUNTAIN,Z.MOUNTAIN,Z.VILL,Z.FOREST,Z.MOUNTAIN,Z.MOUNTAIN,Z.GOLF],
];

// ══════════════════════════════════════
//  PHYSICS
// ══════════════════════════════════════
class PhysicsEngine {
  constructor(){ this.boxes=[]; }
  addBox(cx,cz,hw,hd){ this.boxes.push({x0:cx-hw,x1:cx+hw,z0:cz-hd,z1:cz+hd}); }
  resolve(pos,hw,hd){
    for(let it=0;it<3;it++) for(const b of this.boxes){
      const ex0=pos.x-hw,ex1=pos.x+hw,ez0=pos.z-hd,ez1=pos.z+hd;
      if(ex1>b.x0&&ex0<b.x1&&ez1>b.z0&&ez0<b.z1){
        const ox=Math.min(ex1-b.x0,b.x1-ex0),oz=Math.min(ez1-b.z0,b.z1-ez0);
        if(ox<oz) pos.x+=(ex0+hw<(b.x0+b.x1)/2)?-ox:ox;
        else      pos.z+=(ez0+hd<(b.z0+b.z1)/2)?-oz:oz;
      }
    }
  }
  clamp(pos,r=315){ pos.x=Math.max(-r,Math.min(r,pos.x)); pos.z=Math.max(-r,Math.min(r,pos.z)); }
}

// ══════════════════════════════════════
//  AUDIO
// ══════════════════════════════════════
class AudioSystem {
  constructor(){ this.ctx=null; this.sirenNode=null; this.sirenT=0; }
  init(){ try{ this.ctx=new(window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  createEngine(){
    if(!this.ctx) return null;
    const osc=this.ctx.createOscillator(),gain=this.ctx.createGain(),filt=this.ctx.createBiquadFilter();
    filt.type='lowpass'; filt.frequency.value=700; osc.type='sawtooth';
    osc.connect(filt); filt.connect(gain); gain.connect(this.ctx.destination);
    gain.gain.value=0; osc.start(); return{osc,gain};
  }
  driveEngine(node,speed,active){
    if(!node||!this.ctx) return;
    node.osc.frequency.setTargetAtTime(90+Math.abs(speed)*2.2,this.ctx.currentTime,0.08);
    node.gain.gain.setTargetAtTime(active?0.055:0,this.ctx.currentTime,0.08);
  }
  beep(freq=440,dur=0.15,vol=0.18){
    if(!this.ctx) return;
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.connect(g); g.connect(this.ctx.destination);
    o.frequency.value=freq; g.gain.value=vol; o.start();
    g.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+dur);
    o.stop(this.ctx.currentTime+dur);
  }
  updateSiren(active,dt){
    if(!this.ctx) return;
    if(active&&!this.sirenNode){
      const o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type='square'; o.connect(g); g.connect(this.ctx.destination);
      g.gain.value=0.07; o.start(); this.sirenNode={osc:o,gain:g};
    }
    if(!active&&this.sirenNode){ this.sirenNode.osc.stop(); this.sirenNode=null; this.sirenT=0; }
    if(this.sirenNode){ this.sirenT+=dt; const f=480+Math.sin(this.sirenT*Math.PI*1.8)*280; this.sirenNode.osc.frequency.setTargetAtTime(f,this.ctx.currentTime,0.05); }
  }
}

// ══════════════════════════════════════
//  INPUT
// ══════════════════════════════════════
class InputManager {
  constructor(el){
    this._k={}; this._just={}; this.locked=false; this._el=el; this.onMouseMove=null;
    this._kd=(e)=>{ if(!this._k[e.code])this._just[e.code]=true; this._k[e.code]=true; if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault(); };
    this._ku=(e)=>{ this._k[e.code]=false; };
    this._mm=(e)=>{ if(this.locked&&this.onMouseMove)this.onMouseMove(e.movementX,e.movementY); };
    this._pl=()=>{ this.locked=document.pointerLockElement===el||document.pointerLockElement===el.querySelector('canvas'); };
    window.addEventListener('keydown',this._kd); window.addEventListener('keyup',this._ku);
    document.addEventListener('mousemove',this._mm); document.addEventListener('pointerlockchange',this._pl);
  }
  get up()   { return !!(this._k['KeyW']||this._k['ArrowUp']); }
  get down() { return !!(this._k['KeyS']||this._k['ArrowDown']); }
  get left() { return !!(this._k['KeyA']||this._k['ArrowLeft']); }
  get right(){ return !!(this._k['KeyD']||this._k['ArrowRight']); }
  get shift(){ return !!(this._k['ShiftLeft']||this._k['ShiftRight']); }
  justPressed(key){ const c=key.length===1?`Key${key.toUpperCase()}`:key; return!!this._just[c]; }
  flush(){ this._just={}; }
  dispose(){
    window.removeEventListener('keydown',this._kd); window.removeEventListener('keyup',this._ku);
    document.removeEventListener('mousemove',this._mm); document.removeEventListener('pointerlockchange',this._pl);
  }
}

// ══════════════════════════════════════
//  CAMERA
// ══════════════════════════════════════
class GameCamera {
  constructor(cam){ this.camera=cam; this.yaw=0; this.pitch=-0.28; this._t=new THREE.Vector3(); this._p=new THREE.Vector3(); }
  applyMouseDelta(dx,dy){ this.yaw-=dx*0.0025; this.pitch-=dy*0.0025; this.pitch=Math.max(-0.55,Math.min(0.12,this.pitch)); }
  update(player,dt){
    const inCar=player.inVehicle, anchor=player.worldPos;
    const yaw=inCar?player.vehicle.angle+this.yaw:this.yaw;
    const dist=inCar?18:10, height=inCar?9:6;
    this._p.set(anchor.x-Math.sin(yaw)*dist, anchor.y+height+Math.sin(-this.pitch)*dist*0.5, anchor.z-Math.cos(yaw)*dist);
    const a=1-Math.exp(-5*dt); this.camera.position.lerp(this._p,a);
    this._t.set(anchor.x,anchor.y+(inCar?2.5:1.2),anchor.z); this.camera.lookAt(this._t);
  }
  snap(player){
    const anchor=player.worldPos,inCar=player.inVehicle;
    const yaw=inCar?player.vehicle.angle+this.yaw:this.yaw,dist=inCar?18:10,height=inCar?9:6;
    this.camera.position.set(anchor.x-Math.sin(yaw)*dist,anchor.y+height,anchor.z-Math.cos(yaw)*dist);
    this._t.set(anchor.x,anchor.y+1.5,anchor.z); this.camera.lookAt(this._t);
  }
}

// ══════════════════════════════════════
//  CHARACTER MODEL
// ══════════════════════════════════════
function createCharacter(bodyColor=0x2255cc,pantColor=0x112244,skinColor=0xffcc88){
  const g=new THREE.Group();
  const s=c=>new THREE.MeshStandardMaterial({color:c,roughness:0.85});
  g.head=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,8),s(skinColor));
  g.head.position.y=1.65; g.head.castShadow=true; g.add(g.head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(0.23,8,6),s(0x222211));
  hair.position.y=1.75; hair.scale.y=0.55; g.add(hair);
  const torso=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.52,0.26),s(bodyColor));
  torso.position.y=1.18; torso.castShadow=true; g.add(torso);
  const waist=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.18,0.24),s(0x111111)); waist.position.set(0,0.88,0); g.add(waist);
  g.legL=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.52,0.2),s(pantColor)); g.legL.position.set(-0.12,0.52,0); g.add(g.legL);
  g.legR=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.52,0.2),s(pantColor)); g.legR.position.set(0.12,0.52,0); g.add(g.legR);
  [-0.12,0.12].forEach(x=>{ const sh=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.1,0.24),s(0x111111)); sh.position.set(x,0.24,0.02); g.add(sh); });
  g.armL=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.46,0.16),s(bodyColor)); g.armL.position.set(-0.32,1.1,0); g.add(g.armL);
  g.armR=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.46,0.16),s(bodyColor)); g.armR.position.set(0.32,1.1,0); g.add(g.armR);
  g.walkT=0; return g;
}
function animateCharacter(mesh,moving,speed,dt){
  mesh.walkT=(mesh.walkT||0)+(moving?dt*speed*2.5:0);
  const sw=moving?Math.sin(mesh.walkT)*0.55:0;
  if(mesh.legL)mesh.legL.rotation.x=sw; if(mesh.legR)mesh.legR.rotation.x=-sw;
  if(mesh.armL)mesh.armL.rotation.x=-sw*0.7; if(mesh.armR)mesh.armR.rotation.x=sw*0.7;
  if(mesh.head)mesh.head.position.y=1.65+(moving?Math.abs(Math.sin(mesh.walkT))*0.04:0);
}

// ══════════════════════════════════════
//  VEHICLE MODEL
// ══════════════════════════════════════
function createVehicle(type='sedan',color=0x2244cc,isPolice=false){
  const g=new THREE.Group(); g.wheels=[];
  const bm=new THREE.MeshStandardMaterial({color:isPolice?0xdddddd:color,roughness:0.28,metalness:0.65});
  const lm=c=>new THREE.MeshStandardMaterial({color:c,roughness:0.88});
  const bsm=c=>new THREE.MeshBasicMaterial({color:c});
  const gls=()=>new THREE.MeshStandardMaterial({color:0x77aacc,transparent:true,opacity:0.38,roughness:0.03,metalness:0.15});
  const box=(w,h,d,mat,x,y,z)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); m.castShadow=true; g.add(m); return m; };
  const whl=(x,y,z,r=0.38)=>{ const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,0.38,14),lm(0x111111)); t.rotation.z=Math.PI/2; t.position.set(x,y,z); t.castShadow=true; g.add(t); const rm=new THREE.Mesh(new THREE.CylinderGeometry(r*0.52,r*0.52,0.39,10),new THREE.MeshStandardMaterial({color:0xcccccc,roughness:0.3,metalness:0.8})); rm.rotation.z=Math.PI/2; rm.position.set(x,y,z); g.add(rm); return t; };
  if(type==='sedan'){
    box(2.2,0.68,4.6,bm,0,0.52,0); box(2.0,0.72,2.5,bm,-0.05,0.96,-0.2);
    box(1.88,0.58,0.12,gls(),0,0.92,0.96); box(1.88,0.52,0.12,gls(),0,0.9,-1.36);
    box(2.1,0.28,0.5,lm(0x222222),0,0.3,2.6); box(2.1,0.28,0.5,lm(0x222222),0,0.3,-2.6);
    box(0.4,0.22,0.1,bsm(0xffffee),-0.65,0.66,2.35); box(0.4,0.22,0.1,bsm(0xffffee),0.65,0.66,2.35);
    box(0.4,0.18,0.1,bsm(0xff2222),-0.65,0.62,-2.35); box(0.4,0.18,0.1,bsm(0xff2222),0.65,0.62,-2.35);
    [[-1.12,0.37,1.4],[1.12,0.37,1.4],[-1.12,0.37,-1.4],[1.12,0.37,-1.4]].forEach(([x,y,z])=>g.wheels.push(whl(x,y,z)));
  } else if(type==='suv'){
    box(2.4,0.85,5.0,bm,0,0.62,0); box(2.2,0.88,3.2,bm,0,1.12,-0.1);
    box(2.1,0.7,0.12,gls(),0,1.1,1.14); box(2.1,0.6,0.12,gls(),0,1.08,-1.52);
    box(2.3,0.3,0.55,lm(0x222222),0,0.35,2.7); box(2.3,0.3,0.55,lm(0x222222),0,0.35,-2.7);
    box(0.48,0.24,0.12,bsm(0xffffee),-0.72,0.82,2.58); box(0.48,0.24,0.12,bsm(0xffffee),0.72,0.82,2.58);
    box(0.48,0.2,0.12,bsm(0xff2222),-0.72,0.8,-2.58); box(0.48,0.2,0.12,bsm(0xff2222),0.72,0.8,-2.58);
    box(1.8,0.1,2.5,lm(0x333333),0,1.58,-0.1);
    [[-1.22,0.44,1.5],[1.22,0.44,1.5],[-1.22,0.44,-1.5],[1.22,0.44,-1.5]].forEach(([x,y,z])=>g.wheels.push(whl(x,y,z,0.43)));
    if(isPolice){
      const base=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.18,1.1),lm(0x222222)); base.position.set(0,1.6,-0.1); g.add(base);
      g.lightL=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.28,0.48),bsm(0xff0000)); g.lightL.position.set(-0.52,1.84,-0.1); g.add(g.lightL);
      g.lightR=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.28,0.48),bsm(0x0044ff)); g.lightR.position.set(0.52,1.84,-0.1); g.add(g.lightR);
    }
  } else if(type==='sports'){
    box(2.1,0.52,4.5,bm,0,0.4,0); box(1.72,0.5,1.9,bm,0,0.74,-0.35);
    box(1.6,0.5,0.12,gls(),0,0.72,0.72); box(1.6,0.42,0.12,gls(),0,0.7,-1.1);
    box(2.0,0.22,0.48,lm(0x222222),0,0.26,2.5); box(2.0,0.22,0.48,lm(0x222222),0,0.26,-2.5);
    box(0.38,0.2,0.1,bsm(0xffffee),-0.6,0.5,2.32); box(0.38,0.2,0.1,bsm(0xffffee),0.6,0.5,2.32);
    box(0.38,0.16,0.1,bsm(0xff2222),-0.6,0.48,-2.32); box(0.38,0.16,0.1,bsm(0xff2222),0.6,0.48,-2.32);
    [[-1.1,0.34,1.4],[1.1,0.34,1.4],[-1.1,0.34,-1.4],[1.1,0.34,-1.4]].forEach(([x,y,z])=>g.wheels.push(whl(x,y,z,0.34)));
  } else {
    box(2.5,0.9,2.5,bm,0,0.9,-1.2); box(2.3,0.8,1.8,bm,0,1.4,-1.2);
    box(2.1,0.7,0.12,gls(),0,1.38,0.68); box(2.4,0.35,3.2,bm,0,0.65,1.4);
    box(0.15,0.9,3.2,lm(0x555555),-1.15,0.75,1.4); box(0.15,0.9,3.2,lm(0x555555),1.15,0.75,1.4);
    box(2.4,0.9,0.18,lm(0x555555),0,0.75,2.88);
    box(0.5,0.26,0.12,bsm(0xffffee),-0.7,0.86,-2.32); box(0.5,0.26,0.12,bsm(0xffffee),0.7,0.86,-2.32);
    box(0.5,0.2,0.12,bsm(0xff2222),-0.7,0.84,2.96); box(0.5,0.2,0.12,bsm(0xff2222),0.7,0.84,2.96);
    [[-1.25,0.45,1.6],[1.25,0.45,1.6],[-1.25,0.45,-1.6],[1.25,0.45,-1.6]].forEach(([x,y,z])=>g.wheels.push(whl(x,y,z,0.44)));
  }
  return g;
}

// ══════════════════════════════════════
//  VEHICLE CLASS
// ══════════════════════════════════════
const VTYPES=['sedan','suv','sports','truck'];
const VCOLORS=[0xcc2222,0x22aacc,0xccaa22,0x55cc44,0xaa44cc,0xff6600,0x0066ff,0xffcc00];
class Vehicle {
  constructor(scene,physics,type,color,isPolice,x,z){
    this.scene=scene; this.physics=physics;
    this.type=type||VTYPES[Math.floor(Math.random()*VTYPES.length)];
    this.color=color??VCOLORS[Math.floor(Math.random()*VCOLORS.length)];
    this.isPolice=isPolice||false;
    this.pos=new THREE.Vector3(x||0,0,z||0);
    this.speed=0; this.angle=0; this.hw=1.3; this.hd=2.5;
    this.occupied=false; this.driver=null;
    this.mesh=createVehicle(this.type,this.color,this.isPolice);
    this.mesh.position.set(x||0,0,z||0); scene.add(this.mesh);
  }
  driveUpdate(input,dt){
    const maxSpd=this.isPolice?CFG.POLICE_MAX:CFG.CAR_MAX;
    if(input.up){ this.speed+=CFG.CAR_ACCEL*dt; }
    else if(input.down){ if(this.speed>1)this.speed-=CFG.CAR_BRAKE*dt; else this.speed-=(CFG.CAR_ACCEL*0.55)*dt; }
    else{ const f=Math.abs(this.speed)>8?CFG.CAR_FRICTION:CFG.CAR_FRICTION*3; this.speed-=Math.sign(this.speed)*f*dt; if(Math.abs(this.speed)<0.5)this.speed=0; }
    this.speed=Math.max(-maxSpd*0.35,Math.min(maxSpd,this.speed));
    const sf=Math.min(1,Math.abs(this.speed)/10), sd=(input.left?1:0)-(input.right?1:0);
    if(sd!==0&&sf>0.05) this.angle+=CFG.CAR_TURN*sd*sf*dt*Math.sign(this.speed||1);
    this._apply(dt);
  }
  npcUpdate(targetPos,dt){
    if(!targetPos) return;
    const dx=targetPos.x-this.pos.x,dz=targetPos.z-this.pos.z,dist=Math.sqrt(dx*dx+dz*dz);
    if(dist<3) return;
    const desired=Math.atan2(dx,dz); let diff=desired-this.angle;
    while(diff>Math.PI)diff-=Math.PI*2; while(diff<-Math.PI)diff+=Math.PI*2;
    this.angle+=Math.sign(diff)*Math.min(Math.abs(diff),CFG.CAR_TURN*1.2*dt);
    this.speed+=(CFG.POLICE_MAX*0.55-this.speed)*2*dt; this._apply(dt);
  }
  _apply(dt){
    this.pos.x+=Math.sin(this.angle)*this.speed*dt; this.pos.z+=Math.cos(this.angle)*this.speed*dt;
    this.physics.resolve(this.pos,this.hw,this.hd); this.physics.clamp(this.pos,CFG.HALF-2);
    this.mesh.position.set(this.pos.x,0,this.pos.z); this.mesh.rotation.y=this.angle;
    if(this.mesh.wheels){ const wr=this.speed*dt*0.55; this.mesh.wheels.forEach(w=>w.rotation.x+=wr); }
  }
  dispose(){ this.scene.remove(this.mesh); }
}

// ══════════════════════════════════════
//  PLAYER
// ══════════════════════════════════════
class Player {
  constructor(scene,physics){
    this.scene=scene; this.physics=physics;
    this.pos=new THREE.Vector3(0,0,0); this.angle=0; this.moving=false;
    this.inVehicle=false; this.vehicle=null;
    this.health=100; this.money=0; this.wanted=0; this.wantedTimer=0;
    this.mesh=createCharacter(0x2255cc,0x112244,0xffcc88);
    this.mesh.position.copy(this.pos); scene.add(this.mesh);
  }
  update(input,dt,camYaw=0){
    if(this.inVehicle) return;
    const fwd=input.up?1:(input.down?-1:0), side=input.right?1:(input.left?-1:0);
    this.moving=fwd!==0||side!==0;
    if(this.moving){
      const speed=input.shift?CFG.SPRINT_SPEED:CFG.PLAYER_SPEED;
      const sinY=Math.sin(camYaw),cosY=Math.cos(camYaw);
      const dx=fwd*sinY+side*cosY, dz=fwd*cosY-side*sinY;
      this.pos.x+=dx*speed*dt; this.pos.z+=dz*speed*dt;
      if(dx!==0||dz!==0) this.angle=Math.atan2(dx,dz);
      this.physics.resolve(this.pos,0.3,0.3); this.physics.clamp(this.pos,CFG.HALF-1);
    }
    if(this.wanted>0){ this.wantedTimer-=dt; if(this.wantedTimer<=0){ this.wanted=Math.max(0,this.wanted-1); this.wantedTimer=this.wanted>0?15:0; } }
    animateCharacter(this.mesh,this.moving,CFG.PLAYER_SPEED,dt);
    this.mesh.position.set(this.pos.x,0,this.pos.z); this.mesh.rotation.y=-this.angle; this.mesh.visible=true;
  }
  gainWanted(s=1){ this.wanted=Math.min(3,this.wanted+s); this.wantedTimer=20; }
  addMoney(n){ this.money+=n; }
  takeDamage(n){ this.health=Math.max(0,this.health-n); }
  enterVehicle(v){ this.inVehicle=true; this.vehicle=v; this.mesh.visible=false; }
  exitVehicle(){
    if(!this.vehicle) return;
    const vp=this.vehicle.mesh.position;
    this.pos.set(vp.x+2.5,0,vp.z);
    this.inVehicle=false; this.vehicle=null; this.mesh.visible=true;
    this.mesh.position.set(this.pos.x,0,this.pos.z);
  }
  get worldPos(){ return this.inVehicle?this.vehicle.mesh.position:this.mesh.position; }
  dispose(){ this.scene.remove(this.mesh); }
}

// ══════════════════════════════════════
//  NPC
// ══════════════════════════════════════
const SKINS=[0xffcc88,0xf4a460,0xc68642,0x8d5524,0xffe4b5];
const SHIRTS=[0xcc3322,0x2255cc,0x33aa55,0xaa33cc,0xff9900,0x22cccc,0x999999];
const PANTS=[0x223366,0x333333,0x665522,0x224433,0x111111];
class NPC {
  constructor(scene,physics){
    this.scene=scene; this.physics=physics;
    const R=CFG.HALF-10;
    this.pos=new THREE.Vector3((Math.random()*2-1)*R,0,(Math.random()*2-1)*R);
    this.angle=Math.random()*Math.PI*2; this.speed=2.5+Math.random()*2; this.moving=true;
    this.wanderTimer=0; this.wanderDir=new THREE.Vector2(Math.random()-0.5,Math.random()-0.5).normalize(); this.fleeing=false;
    const skin=SKINS[Math.floor(Math.random()*SKINS.length)], shirt=SHIRTS[Math.floor(Math.random()*SHIRTS.length)], pant=PANTS[Math.floor(Math.random()*PANTS.length)];
    this.mesh=createCharacter(shirt,pant,skin); this.mesh.position.copy(this.pos); scene.add(this.mesh);
  }
  update(playerPos,dt){
    this.wanderTimer-=dt;
    const pdx=playerPos.x-this.pos.x,pdz=playerPos.z-this.pos.z,dsq=pdx*pdx+pdz*pdz;
    if(dsq<64){ this.fleeing=true; this.wanderDir.set(-pdx,-pdz).normalize(); this.wanderTimer=2; } else this.fleeing=false;
    if(this.wanderTimer<=0){ this.wanderTimer=2+Math.random()*3; if(!this.fleeing){ const a=Math.random()*Math.PI*2; this.wanderDir.set(Math.sin(a),Math.cos(a)); this.moving=Math.random()>0.15; } }
    if(this.moving){
      const spd=this.fleeing?this.speed*2.2:this.speed;
      this.pos.x+=this.wanderDir.x*spd*dt; this.pos.z+=this.wanderDir.y*spd*dt;
      this.physics.resolve(this.pos,0.28,0.28); this.physics.clamp(this.pos,CFG.HALF-2);
      this.angle=Math.atan2(this.wanderDir.x,this.wanderDir.y);
    }
    animateCharacter(this.mesh,this.moving,this.speed,dt);
    this.mesh.position.set(this.pos.x,0,this.pos.z); this.mesh.rotation.y=-this.angle;
  }
  dispose(){ this.scene.remove(this.mesh); }
}

// ══════════════════════════════════════
//  POLICE SYSTEM
// ══════════════════════════════════════
class PoliceSystem {
  constructor(scene,physics,audio){ this.scene=scene; this.physics=physics; this.audio=audio; this.cops=[]; this.sirenOn=false; this.spawnTimer=0; }
  update(player,dt){
    const wanted=player.wanted, pp=player.worldPos;
    if(wanted>0&&this.cops.length>0){ if(!this.sirenOn){this.audio.updateSiren(true,0);this.sirenOn=true;} this.audio.updateSiren(true,dt); }
    else{ if(this.sirenOn){this.audio.updateSiren(false,0);this.sirenOn=false;} }
    if(wanted>0){ this.spawnTimer-=dt; if(this.spawnTimer<=0&&this.cops.length<Math.min(wanted,4)){ this._spawn(pp); this.spawnTimer=8-wanted*1.5; } }
    if(wanted===0&&this.cops.length>0) this._despawnAll();
    for(const cop of this.cops){
      cop.npcUpdate(pp,dt); this._flash(cop,dt);
      if(player.inVehicle&&player.vehicle){ const pv=player.vehicle,dx=cop.pos.x-pv.pos.x,dz=cop.pos.z-pv.pos.z; if(Math.sqrt(dx*dx+dz*dz)<4) player.takeDamage(8*dt); }
      if(!player.inVehicle){ const dx=cop.pos.x-pp.x,dz=cop.pos.z-pp.z; if(Math.sqrt(dx*dx+dz*dz)<3) player.takeDamage(15*dt); }
    }
  }
  _spawn(pos){ const a=Math.random()*Math.PI*2,d=60+Math.random()*40; const cop=new Vehicle(this.scene,this.physics,'suv',0xdddddd,true,pos.x+Math.sin(a)*d,pos.z+Math.cos(a)*d); cop.speed=20; this.cops.push(cop); }
  _despawnAll(){ this.cops.forEach(c=>c.dispose()); this.cops=[]; }
  _flash(cop){ if(!cop.mesh.lightL||!cop.mesh.lightR) return; const on=Math.floor(Date.now()/250)%2===0; cop.mesh.lightL.material.color.setHex(on?0xff2222:0x330000); cop.mesh.lightR.material.color.setHex(!on?0x2244ff:0x001133); }
  dispose(){ this._despawnAll(); if(this.sirenOn)this.audio.updateSiren(false,0); }
}

// ══════════════════════════════════════
//  COLLECTIBLE
// ══════════════════════════════════════
const CTYPES=[
  {id:'money',color:0xffd700,emissive:0xaa8800,value:250,size:0.7},
  {id:'health',color:0xff3333,emissive:0x880000,value:30,size:0.7},
  {id:'star',color:0x00ccff,emissive:0x006688,value:500,size:0.65},
];
class Collectible {
  constructor(scene,type,x,z){
    this.scene=scene; this.def=type; this.pos=new THREE.Vector3(x,0,z); this.alive=true;
    const mat=new THREE.MeshStandardMaterial({color:type.color,emissive:new THREE.Color(type.emissive),emissiveIntensity:1.2,roughness:0.1,metalness:0.6});
    this.mesh=new THREE.Mesh(new THREE.OctahedronGeometry(type.size,0),mat);
    this.mesh.position.set(x,type.size*1.4,z); this.mesh.castShadow=true; scene.add(this.mesh);
    this.light=new THREE.PointLight(type.color,0.9,6); this.light.position.copy(this.mesh.position); scene.add(this.light);
    this._t=Math.random()*Math.PI*2;
  }
  update(dt){
    if(!this.alive) return;
    this._t+=dt*1.8; const base=this.def.size*1.4;
    this.mesh.position.y=base+Math.sin(this._t)*0.18; this.mesh.rotation.y=this._t*0.9;
    if(this.light) this.light.position.y=this.mesh.position.y;
    this.mesh.material.emissiveIntensity=0.9+Math.sin(this._t*2)*0.3;
  }
  checkCollect(pp,r=2.2){
    if(!this.alive) return null;
    const dx=this.pos.x-pp.x,dz=this.pos.z-pp.z;
    if(dx*dx+dz*dz<r*r){ this.collect(); return{id:this.def.id,value:this.def.value}; }
    return null;
  }
  collect(){ this.alive=false; this.scene.remove(this.mesh); if(this.light)this.scene.remove(this.light); }
  dispose(){ if(this.alive)this.collect(); }
}

// ══════════════════════════════════════
//  TEXTURE HELPERS
// ══════════════════════════════════════
function mkRng(seed){ let s=seed>>>0; return ()=>{ s^=s<<13; s^=s>>17; s^=s<<5; return(s>>>0)/4294967296; }; }
function pick(arr,rng=Math.random){ return arr[Math.floor(rng()*arr.length)]; }

function makeRoadTex(){
  const c=document.createElement('canvas'); c.width=512; c.height=128;
  const g=c.getContext('2d'); g.fillStyle='#0d1118'; g.fillRect(0,0,512,128);
  const img=g.getImageData(0,0,512,128);
  for(let i=0;i<img.data.length;i+=4){ const n=(Math.random()*16)|0; img.data[i]=13+n; img.data[i+1]=17+n; img.data[i+2]=24+n; img.data[i+3]=255; }
  g.putImageData(img,0,0);
  g.fillStyle='#c9b84a'; for(let x=0;x<512;x+=56) g.fillRect(x,62,36,3);
  g.fillStyle='rgba(210,210,210,.45)'; g.fillRect(0,5,512,2); g.fillRect(0,121,512,2);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
function makeWinTex(col=0x9dd3ff,dens=0.5){
  const W=512,H=1024,cw=8,ch=12,c=document.createElement('canvas'); c.width=W; c.height=H;
  const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,H);
  gr.addColorStop(0,'#1a1e2c'); gr.addColorStop(1,'#0c0f18'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  const rc=(col>>16)&255,gc_=(col>>8)&255,bc=col&255,cols=(W/cw)|0,rows=(H/ch)|0;
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
    if(Math.random()<dens){ const v=0.55+Math.random()*0.45; g.fillStyle=`rgb(${(rc*v+Math.random()*30)|0},${(gc_*v+Math.random()*30)|0},${(bc*v+Math.random()*30)|0})`; }
    else g.fillStyle='#080b14';
    g.fillRect(x*cw+1,y*ch+1,cw-2,ch-2);
  }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
function makeWinEmi(col=0x9dd3ff,dens=0.5){
  const W=512,H=1024,cw=8,ch=12,c=document.createElement('canvas'); c.width=W; c.height=H;
  const g=c.getContext('2d'); g.fillStyle='#000'; g.fillRect(0,0,W,H);
  const rc=(col>>16)&255,gc_=(col>>8)&255,bc=col&255,cols=(W/cw)|0,rows=(H/ch)|0;
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
    if(Math.random()<dens){ const v=0.7+Math.random()*0.3; g.fillStyle=`rgb(${(rc*v)|0},${(gc_*v)|0},${(bc*v)|0})`; g.fillRect(x*cw+1,y*ch+1,cw-2,ch-2); }
  }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
function makeGrassTex(r=80,g_=130,b=50){
  const c=document.createElement('canvas'); c.width=256; c.height=256; const g=c.getContext('2d');
  g.fillStyle=`rgb(${r},${g_},${b})`; g.fillRect(0,0,256,256);
  const img=g.getImageData(0,0,256,256);
  for(let i=0;i<img.data.length;i+=4){ const n=(Math.random()*30-15)|0; img.data[i]=Math.max(0,Math.min(255,img.data[i]+n)); img.data[i+1]=Math.max(0,Math.min(255,img.data[i+1]+n)); img.data[i+2]=Math.max(0,Math.min(255,img.data[i+2]+n)); }
  g.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(6,6); t.anisotropy=4; return t;
}
function makeSandTex(){
  const c=document.createElement('canvas'); c.width=256; c.height=256; const g=c.getContext('2d');
  g.fillStyle='#d4b880'; g.fillRect(0,0,256,256);
  const img=g.getImageData(0,0,256,256);
  for(let i=0;i<img.data.length;i+=4){ const n=(Math.random()*40-20)|0; img.data[i]=Math.max(0,Math.min(255,img.data[i]+n)); img.data[i+1]=Math.max(0,Math.min(255,img.data[i+1]+n)); img.data[i+2]=Math.max(0,Math.min(255,img.data[i+2]+n)); }
  g.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(5,5); t.anisotropy=4; return t;
}
function makeSidewalkTex(){
  const c=document.createElement('canvas'); c.width=256; c.height=256; const g=c.getContext('2d');
  g.fillStyle='#2a2d36'; g.fillRect(0,0,256,256); g.strokeStyle='#1e2028'; g.lineWidth=1.5;
  for(let i=0;i<=256;i+=32){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,256); g.stroke(); g.beginPath(); g.moveTo(0,i); g.lineTo(256,i); g.stroke(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(4,4); t.anisotropy=4; return t;
}

const WIN_PALETTE=[0x9dd3ff,0xffd99d,0xffb3ea,0xc7ffbd,0xfff2a8,0xa9b7ff,0xffd2a8,0xb6f0ff];
const WIN_DAY=[0xffe8c0,0xfffbe0,0xd0f0ff,0xffc8a0,0xf0ffe0,0xffffff,0xffeedd,0xeeffee];

// ══════════════════════════════════════
//  WORLD BUILDER
// ══════════════════════════════════════
class WorldBuilder {
  constructor(scene,physics){
    this.scene=scene; this.phys=physics; this._rng=mkRng(31337);
    this._neonWin=Array.from({length:8},()=>{ const col=pick(WIN_PALETTE),d=0.4+Math.random()*0.45; const m=makeWinTex(col,d),e=makeWinEmi(col,d); const ru=2+Math.floor(Math.random()*2),rv=3+Math.floor(Math.random()*3); m.repeat.set(ru,rv); e.repeat.set(ru,rv); return{m,e,col}; });
    this._dayWin=Array.from({length:4},()=>{ const col=pick(WIN_DAY),d=0.6+Math.random()*0.3; const m=makeWinTex(col,d),e=makeWinEmi(col,d); m.repeat.set(3,5); e.repeat.set(3,5); return{m,e,col}; });
    this._swTex=makeSidewalkTex(); this._sandTex=makeSandTex();
    this._grassTex=makeGrassTex(70,120,42); this._golfTex=makeGrassTex(60,140,50); this._farmTex=makeGrassTex(90,110,40);
  }
  build(){
    this._ground(); this._sky(); this._lighting();
    for(let row=0;row<CFG.GRID;row++) for(let col=0;col<CFG.GRID;col++) try{ this._buildCell(col,row,CITY[row][col]); }catch(e){ console.warn('cell err',col,row,e); }
    this._roadSurfaces(); this._roadMarkings(); this._globalProps(); this._boundary();
  }
  _cellOrigin(col,row){ return{x:-CFG.HALF+col*CFG.CELL,z:-CFG.HALF+row*CFG.CELL}; }
  _blockCenter(col,row){ const o=this._cellOrigin(col,row); return{x:o.x+CFG.ROAD+CFG.BLOCK/2,z:o.z+CFG.ROAD+CFG.BLOCK/2}; }
  _mesh(geo,col,rough=0.8,metal=0,emit=0){
    const mat=new THREE.MeshStandardMaterial({color:col,roughness:rough,metalness:metal,...(emit>0?{emissive:new THREE.Color(col),emissiveIntensity:emit}:{})});
    return new THREE.Mesh(geo,mat);
  }
  _box(cx,cy,cz,w,h,d,col,rough=0.8,metal=0,emit=0){
    const m=this._mesh(new THREE.BoxGeometry(w,h,d),col,rough,metal,emit);
    m.position.set(cx,cy+h/2,cz); m.castShadow=m.receiveShadow=true; this.scene.add(m); return m;
  }
  _cyl(cx,cy,cz,r,h,col,rough=0.8,segs=8){
    const m=this._mesh(new THREE.CylinderGeometry(r,r,h,segs),col,rough);
    m.position.set(cx,cy+h/2,cz); m.castShadow=true; this.scene.add(m); return m;
  }
  _cone(cx,cy,cz,r,h,col,rough=0.85,segs=8){
    const m=this._mesh(new THREE.ConeGeometry(r,h,segs),col,rough);
    m.position.set(cx,cy+h/2,cz); m.castShadow=true; this.scene.add(m); return m;
  }
  _sphere(cx,cy,cz,r,col,rough=0.85){
    const m=this._mesh(new THREE.SphereGeometry(r,8,6),col,rough);
    m.position.set(cx,cy+r,cz); m.castShadow=true; this.scene.add(m); return m;
  }
  _plane(cx,cz,w,d,col,y=0.01,rough=0.95){
    const m=this._mesh(new THREE.PlaneGeometry(w,d),col,rough);
    m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); m.receiveShadow=true; this.scene.add(m);
  }
  _planeTex(cx,cz,w,d,tex,y=0.01){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:tex,roughness:0.95}));
    m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); m.receiveShadow=true; this.scene.add(m);
  }
  _ground(){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800),new THREE.MeshStandardMaterial({color:0x0c1810,roughness:0.97}));
    m.rotation.x=-Math.PI/2; m.receiveShadow=true; this.scene.add(m);
  }
  _sky(){
    const sky=new Sky(); sky.scale.setScalar(6000); this.scene.add(sky);
    const u=sky.material.uniforms;
    u.turbidity.value=6; u.rayleigh.value=1.4; u.mieCoefficient.value=0.005; u.mieDirectionalG.value=0.82;
    const dir=new THREE.Vector3();
    dir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(72),THREE.MathUtils.degToRad(185));
    u.sunPosition.value.copy(dir); this._skyMesh=sky;
  }
  _lighting(){
    this._ambLight=new THREE.AmbientLight(0x2a3a60,0.45); this.scene.add(this._ambLight);
    this._hemiLight=new THREE.HemisphereLight(0x5588cc,0x112222,0.38); this.scene.add(this._hemiLight);
    const sun=new THREE.DirectionalLight(0xffe8c0,1.4); sun.position.set(160,290,120); sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.near=1; sc.far=1100; sc.left=sc.bottom=-460; sc.right=sc.top=460; sun.shadow.bias=-0.0007;
    this.scene.add(sun); this._sunLight=sun;
    const fill=new THREE.DirectionalLight(0x3344aa,0.25); fill.position.set(-160,120,-120); this.scene.add(fill);
  }
  _roadSurfaces(){
    const HALF=CFG.HALF,rt=makeRoadTex(); rt.repeat.set(12,1);
    const matH=new THREE.MeshStandardMaterial({map:rt.clone(),roughness:0.9});
    const rtV=makeRoadTex(); rtV.repeat.set(12,1); const matV=new THREE.MeshStandardMaterial({map:rtV,roughness:0.9});
    for(let col=0;col<=CFG.GRID;col++){ const rx=-HALF+col*CFG.CELL; const r=new THREE.Mesh(new THREE.PlaneGeometry(CFG.ROAD,HALF*2),matV); r.rotation.x=-Math.PI/2; r.position.set(rx,0.008,0); r.receiveShadow=true; this.scene.add(r); }
    for(let row=0;row<=CFG.GRID;row++){ const rz=-HALF+row*CFG.CELL; const r=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,CFG.ROAD),matH); r.rotation.x=-Math.PI/2; r.position.set(0,0.008,rz); r.receiveShadow=true; this.scene.add(r); }
    const swMat=new THREE.MeshStandardMaterial({map:this._swTex,roughness:0.95});
    for(let row=0;row<CFG.GRID;row++) for(let col=0;col<CFG.GRID;col++){ const bc=this._blockCenter(col,row); const sw=new THREE.Mesh(new THREE.PlaneGeometry(CFG.BLOCK-0.5,CFG.BLOCK-0.5),swMat); sw.rotation.x=-Math.PI/2; sw.position.set(bc.x,0.012,bc.z); sw.receiveShadow=true; this.scene.add(sw); }
  }
  _roadMarkings(){
    const HALF=CFG.HALF,cen=new THREE.MeshBasicMaterial({color:0xffe066}),wht=new THREE.MeshBasicMaterial({color:0x889aaa});
    for(let col=0;col<=CFG.GRID;col++){ const rx=-HALF+col*CFG.CELL; const c=new THREE.Mesh(new THREE.PlaneGeometry(0.4,HALF*2),cen); c.rotation.x=-Math.PI/2; c.position.set(rx,0.02,0); this.scene.add(c); [-7,7].forEach(o=>{ const l=new THREE.Mesh(new THREE.PlaneGeometry(0.2,HALF*2),wht); l.rotation.x=-Math.PI/2; l.position.set(rx+o,0.02,0); this.scene.add(l); }); }
    for(let row=0;row<=CFG.GRID;row++){ const rz=-HALF+row*CFG.CELL; const c=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,0.4),cen); c.rotation.x=-Math.PI/2; c.position.set(0,0.02,rz); this.scene.add(c); [-7,7].forEach(o=>{ const l=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,0.2),wht); l.rotation.x=-Math.PI/2; l.position.set(0,0.02,rz+o); this.scene.add(l); }); }
  }
  _buildCell(col,row,zone){
    const bc=this._blockCenter(col,row),rng=mkRng(col*997+row*31+zone*17+11);
    const GC={[Z.DOWN]:0x0b0f1a,[Z.COMM]:0x141820,[Z.RESI]:0x22401a,[Z.PARK]:0x1d3e22,[Z.INDU]:0x131518,[Z.TOWN]:0x2e2418,[Z.VILL]:0x243020,[Z.FOREST]:0x142410,[Z.BEACH]:null,[Z.CLUB]:0x080812,[Z.HOTEL]:0x1c2034,[Z.MARKET]:0x3a2e1a,[Z.FARM]:null,[Z.SUBURB]:0x2c4820,[Z.HARBOR]:0x141c22,[Z.CAMPUS]:0x284c1c,[Z.STADIUM]:0x181a18,[Z.HOSPITAL]:0x2a2e2a,[Z.CHINATOWN]:0x280808,[Z.WATERFRONT]:0x1a2838,[Z.CONSTRUCTION]:0x2a2218,[Z.SLUM]:0x141414,[Z.MALL]:0x1a1a1e,[Z.CEMETERY]:0x0e120a,[Z.MOUNTAIN]:0x383636,[Z.DESERT]:null,[Z.ZOO]:0x1e3c18,[Z.MARINA]:0x0c1c28,[Z.GOLF]:null,
      [Z.AIRPORT]:0x1a1c1e,[Z.CASINO]:0x0a0812,[Z.PRISON]:0x141414,[Z.MUSEUM]:0x1e1c18,[Z.TEMPLE]:0x18200e,[Z.CHURCH]:0x14161e,[Z.RACETRACK]:0x181818,[Z.SKATEPARK]:0x1a1c20,[Z.JUNKYARD]:0x141210,[Z.POWERPLANT]:0x121416,[Z.MILITARY]:0x141810,[Z.AMUSEMENT]:0x0c100e,[Z.QUARRY]:0x2a2420,[Z.VINEYARD]:null,[Z.OBSERVATORY]:0x1a1c20,[Z.AQUARIUM]:0x0a1828,[Z.THEATER]:0x100c10,[Z.REFINERY]:0x101214,[Z.SHIPYARD]:0x0e1218,[Z.TRAILER]:0x1c1a14,[Z.DINER]:0x1a1412,[Z.ARCADE]:0x0a0812,[Z.LIBRARY]:0x1a1814,[Z.FIRESTATION]:0x1a0c0a,[Z.POLICESTATION]:0x101014,[Z.METRO]:0x0e1018,[Z.BOTANICAL]:0x102010,[Z.NIGHTMARKET]:0x1a1208
    };
    const gc=GC[zone]; if(gc!=null) this._plane(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,gc,0.015);
    if(zone===Z.BEACH||zone===Z.DESERT) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._sandTex,0.015);
    else if(zone===Z.FARM||zone===Z.VINEYARD) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._farmTex,0.015);
    else if(zone===Z.GOLF||zone===Z.BOTANICAL) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._golfTex,0.015);
    const M={[Z.DOWN]:()=>this._downtown(bc.x,bc.z,rng),[Z.COMM]:()=>this._commercial(bc.x,bc.z,rng),[Z.RESI]:()=>this._residential(bc.x,bc.z,rng),[Z.PARK]:()=>this._park(bc.x,bc.z,rng),[Z.INDU]:()=>this._industrial(bc.x,bc.z,rng),[Z.TOWN]:()=>this._town(bc.x,bc.z,rng),[Z.VILL]:()=>this._village(bc.x,bc.z,rng),[Z.FOREST]:()=>this._forest(bc.x,bc.z,rng),[Z.BEACH]:()=>this._beach(bc.x,bc.z,rng),[Z.CLUB]:()=>this._club(bc.x,bc.z,rng),[Z.HOTEL]:()=>this._hotel(bc.x,bc.z,rng),[Z.MARKET]:()=>this._market(bc.x,bc.z,rng),[Z.FARM]:()=>this._farm(bc.x,bc.z,rng),[Z.SUBURB]:()=>this._suburb(bc.x,bc.z,rng),[Z.HARBOR]:()=>this._harbor(bc.x,bc.z,rng),[Z.CAMPUS]:()=>this._campus(bc.x,bc.z,rng),[Z.STADIUM]:()=>this._stadium(bc.x,bc.z,rng),[Z.HOSPITAL]:()=>this._hospital(bc.x,bc.z,rng),[Z.CHINATOWN]:()=>this._chinatown(bc.x,bc.z,rng),[Z.WATERFRONT]:()=>this._waterfront(bc.x,bc.z,rng),[Z.CONSTRUCTION]:()=>this._construction(bc.x,bc.z,rng),[Z.SLUM]:()=>this._slum(bc.x,bc.z,rng),[Z.MALL]:()=>this._mall(bc.x,bc.z,rng),[Z.CEMETERY]:()=>this._cemetery(bc.x,bc.z,rng),[Z.MOUNTAIN]:()=>this._mountain(bc.x,bc.z,rng),[Z.DESERT]:()=>this._desert(bc.x,bc.z,rng),[Z.ZOO]:()=>this._zoo(bc.x,bc.z,rng),[Z.MARINA]:()=>this._marina(bc.x,bc.z,rng),[Z.GOLF]:()=>this._golf(bc.x,bc.z,rng)};
    if(M[zone]) M[zone]();
  }
  _neonBuilding(cx,cz,bw,bh,bd,style,rng){
    const ws=this._neonWin[Math.floor(rng()*this._neonWin.length)];
    const mat=new THREE.MeshStandardMaterial({map:ws.m,emissiveMap:ws.e,emissive:new THREE.Color(ws.col),emissiveIntensity:style==='tower'?1.1:0.6,roughness:0.85,metalness:0.08});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    if(style==='tower'){
      this._box(cx,bh,cz,bw+0.9,1.6,bd+0.9,0x0c1018,0.9,0.1); this._cyl(cx,bh+1.6,cz,0.18,6,0x1a2030,0.6,6);
      const warn=new THREE.Mesh(new THREE.SphereGeometry(0.32,8,6),new THREE.MeshBasicMaterial({color:0xff2255})); warn.position.set(cx,bh+8,cz); this.scene.add(warn);
      if(rng()>0.35){ const nCol=pick([0xff5edc,0x5ef9ff,0xffe35e,0x8affa8,0xb585ff],rng),nw=Math.min(bw,bd)*0.55,nh=3+rng()*4; const nm=new THREE.Mesh(new THREE.PlaneGeometry(nw,nh),new THREE.MeshBasicMaterial({color:nCol})); const yp=bh*0.45+rng()*bh*0.38,side=Math.floor(rng()*4); if(side===0)nm.position.set(cx,yp,cz+bd/2+0.03); else if(side===1){nm.position.set(cx,yp,cz-bd/2-0.03);nm.rotation.y=Math.PI;} else if(side===2){nm.position.set(cx+bw/2+0.03,yp,cz);nm.rotation.y=-Math.PI/2;} else{nm.position.set(cx-bw/2-0.03,yp,cz);nm.rotation.y=Math.PI/2;} this.scene.add(nm); }
    } else this._box(cx,bh,cz,bw+1,0.8,bd+1,0x0c1018,0.9,0.1);
    this.phys.addBox(cx,cz,bw/2+0.45,bd/2+0.45);
  }
  _dayBuilding(cx,cz,bw,bh,bd,style,rng,col=0xe8d8b0){
    const ws=this._dayWin[Math.floor(rng()*this._dayWin.length)];
    const mat=new THREE.MeshStandardMaterial({map:ws.m,emissiveMap:ws.e,emissive:new THREE.Color(0xffe8c0),emissiveIntensity:0.1,roughness:0.75,metalness:0.05,color:col});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    const roofMat=new THREE.MeshStandardMaterial({color:0x7a5030,roughness:0.9});
    if(style==='house'||style==='town'||style==='campus') this._pitchedRoof(cx,cz,bw,bd,bh*(style==='campus'?0.28:0.42),bh,roofMat);
    else this._box(cx,bh,cz,bw+0.8,0.7,bd+0.8,0x885030,0.9);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
  }
  _pitchedRoof(cx,cz,bw,bd,rh,baseY,mat){
    const slabW=Math.sqrt(rh*rh+(bw/2)*(bw/2))+0.5;
    [bw/4,-bw/4].forEach((dx,i)=>{ const s=new THREE.Mesh(new THREE.BoxGeometry(slabW,0.22,bd+0.7),mat); s.position.set(cx+dx,baseY+rh/2,cz); s.rotation.z=i===0?Math.atan2(rh,bw/2):-Math.atan2(rh,bw/2); s.castShadow=true; this.scene.add(s); });
    const ridge=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.26,bd+0.9),mat); ridge.position.set(cx,baseY+rh,cz); this.scene.add(ridge);
  }
  _tree(x,z,h=5,rng=Math.random){
    const tH=h*0.42,tR=0.16+rng()*0.08;
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(tR*0.6,tR+0.05,tH,7),new THREE.MeshStandardMaterial({color:0x2e1a0a,roughness:0.92}));
    trunk.position.set(x,tH/2,z); trunk.castShadow=true; this.scene.add(trunk);
    const leafCols=[0x1a4820,0x1e5522,0x224e26,0x1a4018,0x267030];
    for(let i=0;i<4;i++){ const lh=h*0.36+i*0.36,lr=1.2+i*0.24-i*0.04,ly=tH+lh/2*(1-0.08*i)+i*0.25; const leaf=new THREE.Mesh(new THREE.ConeGeometry(lr*(1-0.1*i),lh,9),new THREE.MeshStandardMaterial({color:leafCols[i%5],roughness:0.92})); leaf.position.set(x,ly-i*0.16,z); leaf.castShadow=true; this.scene.add(leaf); }
    this.phys.addBox(x,z,tR+0.1,tR+0.1);
  }
  _palmTree(x,z,h=7,rng=Math.random){
    const tilt=rng()*0.25-0.12;
    for(let i=0;i<3;i++){ const seg=new THREE.Mesh(new THREE.CylinderGeometry(0.28-i*0.05,0.32-i*0.04,h/3,8),new THREE.MeshStandardMaterial({color:0xaa8844,roughness:0.9})); seg.position.set(x+tilt*i*h/3,i*h/3+h/6,z); seg.rotation.z=tilt*0.4; seg.castShadow=true; this.scene.add(seg); }
    for(let f=0;f<8;f++){ const a=f*Math.PI/4; const frond=new THREE.Mesh(new THREE.ConeGeometry(0.15,3.5+rng()*2,5),new THREE.MeshStandardMaterial({color:pick([0x2a6820,0x336a1a,0x287020],rng),roughness:0.85})); frond.position.set(x+Math.cos(a)*1.2+tilt*2,h-0.5,z+Math.sin(a)*1.2); frond.rotation.set(-0.8+rng()*0.3,a,-0.4+rng()*0.2); frond.castShadow=true; this.scene.add(frond); }
  }
  _fountain(cx,cz){
    const sm=new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:0.7,metalness:0.2});
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(2.8,3.1,0.65,18,1,true),sm); basin.position.set(cx,0.32,cz); this.scene.add(basin);
    const floor=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,0.1,18),sm); floor.position.set(cx,0.04,cz); this.scene.add(floor);
    const wm=new THREE.MeshStandardMaterial({color:0x5ef9ff,roughness:0.04,metalness:0.1,transparent:true,opacity:0.72,emissive:new THREE.Color(0x5ef9ff),emissiveIntensity:0.25});
    const water=new THREE.Mesh(new THREE.CircleGeometry(2.7,18),wm); water.rotation.x=-Math.PI/2; water.position.set(cx,0.62,cz); this.scene.add(water);
    const pil=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.22,1.8,8),sm); pil.position.set(cx,0.65,cz); this.scene.add(pil);
    const top=new THREE.Mesh(new THREE.SphereGeometry(0.4,8,6),sm); top.position.set(cx,1.7,cz); this.scene.add(top);
  }
  _bench(x,z,angle){
    const wm=new THREE.MeshStandardMaterial({color:0x4a3820,roughness:0.85}),mm=new THREE.MeshStandardMaterial({color:0x333844,roughness:0.5,metalness:0.4});
    const g=new THREE.Group();
    const seat=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.14,0.82),wm); seat.position.y=0.55; g.add(seat);
    const back=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.62,0.12),wm); back.position.set(0,0.88,0.35); g.add(back);
    [-0.9,0.9].forEach(lx=>{ const leg=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.55,0.82),mm); leg.position.set(lx,0.27,0); g.add(leg); });
    g.position.set(x,0,z); g.rotation.y=angle; this.scene.add(g);
  }
  _streetLamp(x,z,col=0xffe8a0){
    const pm=new THREE.MeshStandardMaterial({color:0x2e3240,metalness:0.6,roughness:0.4});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,6,6),pm); pole.position.set(x,3,z); this.scene.add(pole);
    // Use emissive MeshStandardMaterial so bloom makes it glow — no PointLight needed
    const headMat=new THREE.MeshStandardMaterial({color:col,emissive:new THREE.Color(col),emissiveIntensity:1.2,roughness:0.5});
    const head=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.35,0.85),headMat); head.position.set(x,6.18,z); this.scene.add(head);
  }
  _cottage(cx,cz,rng){
    const bw=7+rng()*5,bd=8+rng()*4,bh=3.5+rng()*2;
    const wCol=pick([0xddccaa,0xc8b888,0xd4c090,0xe0d0a0,0xc0b070],rng);
    this._box(cx,0,cz,bw,bh,bd,wCol,0.88);
    this._pitchedRoof(cx,cz,bw,bd,bh*0.55,bh,new THREE.MeshStandardMaterial({color:pick([0x663322,0x552211,0x884422],rng),roughness:0.92}));
    this._box(cx+bw*0.2,bh,cz,0.7,bh*0.5+rng()*0.8,0.9,0x3a2c20,0.92);
    const winCol=pick([0xffd080,0xffe0a0,0xffc060],rng);
    [-0.28,0.28].forEach(ox=>{ const win=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.75,0.12),new THREE.MeshStandardMaterial({color:winCol,emissive:new THREE.Color(winCol),emissiveIntensity:0.8,transparent:true,opacity:0.85})); win.position.set(cx+ox*bw,bh*0.52,cz+bd/2+0.06); this.scene.add(win); });
    this.phys.addBox(cx,cz,bw/2+0.35,bd/2+0.35);
    // cottage glow via emissive windows only
  }
  // ── Zone methods ───────────────────────────────────────────────
  _downtown(cx,cz,rng){
    [{dx:-0.14,dz:-0.14,ws:0.54,ds:0.50},{dx:0.18,dz:0.15,ws:0.38,ds:0.36}].forEach(c=>{ const bw=c.ws*CFG.BLOCK,bd=c.ds*CFG.BLOCK,bh=34+rng()*42; this._neonBuilding(cx+c.dx*CFG.BLOCK,cz+c.dz*CFG.BLOCK,bw,bh,bd,'tower',rng); });
    const pl=new THREE.PointLight(pick([0x5ef9ff,0xff5edc,0xffd966],rng),1.2,40,2); pl.position.set(cx,5,cz); this.scene.add(pl);
  }
  _commercial(cx,cz,rng){
    const cnt=2+Math.floor(rng()*2);
    [[-0.22,-0.22],[0.22,-0.22],[-0.22,0.22],[0.22,0.22]].slice(0,cnt).forEach(([dx,dz])=>{ const bw=(CFG.BLOCK/cnt)*(0.65+rng()*0.22),bd=bw*(0.7+rng()*0.5),bh=10+rng()*18; this._neonBuilding(cx+dx*CFG.BLOCK,cz+dz*CFG.BLOCK,bw,bh,bd,'office',rng); });
  }
  _residential(cx,cz,rng){
    const cnt=3+Math.floor(rng()*2);
    for(let i=0;i<cnt;i++){ const bw=9+rng()*7,bd=9+rng()*7,bh=5+rng()*9; const x=cx-CFG.BLOCK/2+bw/2+rng()*(CFG.BLOCK-bw),z=cz-CFG.BLOCK/2+bd/2+rng()*(CFG.BLOCK-bd); this._dayBuilding(x,z,bw,bh,bd,'house',rng); }
  }
  _park(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-1,CFG.BLOCK-1,0x2d5a1e,0.016);
    for(let i=0;i<8+Math.floor(rng()*6);i++) this._tree(cx+(rng()-0.5)*(CFG.BLOCK-12),cz+(rng()-0.5)*(CFG.BLOCK-12),4+rng()*6,rng);
    this._fountain(cx,cz);
    for(let i=0;i<4;i++){ const a=rng()*Math.PI*2,r=8+rng()*10; this._bench(cx+Math.cos(a)*r,cz+Math.sin(a)*r,a); }
  }
  _industrial(cx,cz,rng){
    [[0,0],[-0.2,0.2],[0.2,-0.2]].slice(0,1+Math.floor(rng()*2)).forEach(([dx,dz])=>{
      const bw=22+rng()*14,bd=26+rng()*16,bh=7+rng()*10;
      this._box(cx+dx*CFG.BLOCK,0,cz+dz*CFG.BLOCK,bw,bh,bd,0x1e2228,0.9,0.4);
      this._box(cx+dx*CFG.BLOCK,bh,cz+dz*CFG.BLOCK,bw+1,0.7,bd+1,0x181c20,0.85,0.5);
      this._cyl(cx+dx*CFG.BLOCK+bw*0.3,bh,cz+dz*CFG.BLOCK,0.7,5+rng()*4,0x222228,0.9);
      this.phys.addBox(cx+dx*CFG.BLOCK,cz+dz*CFG.BLOCK,bw/2+0.4,bd/2+0.4);
    });
  }
  _town(cx,cz,rng){
    [{dx:0,dz:0,ws:0.6,ds:0.48},{dx:0.25,dz:0.2,ws:0.3,ds:0.36},{dx:-0.28,dz:-0.18,ws:0.28,ds:0.34}].slice(0,1+Math.floor(rng()*3)).forEach(c=>{
      const bw=c.ws*CFG.BLOCK,bd=c.ds*CFG.BLOCK,bh=8+rng()*14,col=pick([0x8a6a40,0x7a5c34,0x9a7448,0x6a5030,0xaa8850],rng);
      this._dayBuilding(cx+c.dx*CFG.BLOCK,cz+c.dz*CFG.BLOCK,bw,bh,bd,'town',rng,col);
      const awCol=pick([0xff5edc,0x5ef9ff,0xffe35e,0x8affa8,0xff9944],rng);
      this._box(cx+c.dx*CFG.BLOCK,2.8,cz+c.dz*CFG.BLOCK+bd/2-0.5,bw+0.6,0.2,2.4,awCol,0.5,0,0.2);
    });
  }
  _village(cx,cz,rng){
    const cnt=1+Math.floor(rng()*2);
    for(let i=0;i<cnt;i++){ const x=cx+(rng()-0.5)*CFG.BLOCK*0.5,z=cz+(rng()-0.5)*CFG.BLOCK*0.5; this._cottage(x,z,rng); }
    for(let i=0;i<5+Math.floor(rng()*7);i++) this._tree(cx+(rng()-0.5)*CFG.BLOCK*0.88,cz+(rng()-0.5)*CFG.BLOCK*0.88,4+rng()*7,rng);
  }
  _forest(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x142414,0.016);
    for(let i=0;i<12+Math.floor(rng()*10);i++) this._tree(cx+(rng()-0.5)*(CFG.BLOCK-8),cz+(rng()-0.5)*(CFG.BLOCK-8),6+rng()*9,rng);
    for(let i=0;i<5;i++){ const x=cx+(rng()-0.5)*40,z=cz+(rng()-0.5)*40; this._cyl(x,0,z,0.3,0.6,0xe8d880,0.85); this._cone(x,0.6,z,0.8,0.7,pick([0xff4422,0xcc3311,0xee5533],rng),0.8); }
  }
  _beach(cx,cz,rng){
    this._box(cx,-0.3,cz+CFG.BLOCK*0.35,CFG.BLOCK,0.25,CFG.BLOCK*0.3,0x2288cc,0.05,0.2,0.05);
    for(let i=0;i<4+Math.floor(rng()*4);i++) this._palmTree(cx+(rng()-0.5)*40,cz+(rng()-0.5)*40,6+rng()*5,rng);
    for(let i=0;i<5+Math.floor(rng()*4);i++){ const x=cx+(rng()-0.5)*44,z=cz+(rng()-0.5)*30,col=pick([0xff4444,0xffcc44,0x44aaff,0xff88cc,0x44ff88],rng); this._cyl(x,0,z,0.08,2.2,0xccaa88,0.9); this._cone(x,2.2,z,2.2,0.8,col,0.4,12); }
    this._box(cx+12,0,cz-10,2.5,2.5,2.5,0xeecc88,0.8); this._box(cx+12,2.5,cz-10,3,1.8,3,0xff4422,0.6); this._box(cx+12,4.3,cz-10,3.2,0.2,3.2,0xeecc88,0.8);
  }
  _club(cx,cz,rng){
    const bw=20+rng()*16,bd=20+rng()*14,bh=6+rng()*8;
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),new THREE.MeshStandardMaterial({color:0x0a0a10,roughness:0.9,metalness:0.2})); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    const nCol=pick([0xff00cc,0x00ccff,0xffcc00,0xff4488,0x88ffff],rng);
    this._box(cx,bh-0.5,cz+bd/2+0.05,bw,1.2,0.15,nCol,0.1,0.5,2.5); this._box(cx,bh,cz,bw+0.5,0.25,bd+0.5,nCol,0.1,0,1.8);
    for(let i=-2;i<=2;i++){ this._cyl(cx+i*3,0,cz+bd/2+3,0.08,1,0xccaa40,0.5,6); if(i<2)this._box(cx+i*3+1.5,0.9,cz+bd/2+3,3,0.08,0.08,0xcc9922,0.4,0.6); }
    const pl=new THREE.PointLight(nCol,2.0,30,2); pl.position.set(cx,10,cz); this.scene.add(pl);
  }
  _hotel(cx,cz,rng){
    const bw=22+rng()*10,bd=18+rng()*10,bh=18+rng()*22;
    const ws=this._dayWin[Math.floor(rng()*this._dayWin.length)];
    const mat=new THREE.MeshStandardMaterial({map:ws.m,emissiveMap:ws.e,emissive:new THREE.Color(0xffd8a0),emissiveIntensity:0.35,roughness:0.5,metalness:0.15});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    [-bw/2+1.5,bw/2-1.5].forEach(dx=>this._cyl(cx+dx,0,cz+bd/2+0.5,0.6,4,0xe8dcc0,0.5));
    this._box(cx,4.2,cz+bd/2+1,bw*0.7,0.3,3,0xcc9944,0.5,0.2,0.15); this._fountain(cx,cz+bd/2+7);
    this._box(cx,bh+0.8,cz+bd/2+0.1,bw*0.55,1.2,0.15,0xffe8a0,0.2,0.6,0.8);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // no zone light (hotel — save uniforms)
  }
  _market(cx,cz,rng){
    const cols=[0xff9944,0xffcc44,0xff6644,0x44cc88,0xff88bb,0xaaee44,0x44bbff];
    for(let r=0;r<2;r++) for(let s=0;s<3;s++){
      const x=cx+(s-1)*16+(rng()-0.5)*3,z=cz+(r-0.5)*14+(rng()-0.5)*3,col=pick(cols,rng);
      this._box(x,0,z,6,0.12,4,0xcc9966,0.85); this._box(x,1.8,z,6.5,0.18,4.5,col,0.4);
      [-2.5,2.5].forEach(dx=>[-1.5,1.5].forEach(dz=>this._cyl(x+dx,0,z+dz,0.1,1.9,0x886644,0.8)));
      for(let c=0;c<2+Math.floor(rng()*3);c++) this._box(x+(rng()-0.5)*4,0.3,z+(rng()-0.5)*2,0.9,0.6,0.9,pick([0x885522,0x6a4418,0x774422],rng),0.9);
    }
    // no zone light (market — save uniforms)
  }
  _farm(cx,cz,rng){
    const bx=cx+(rng()-0.5)*20,bz=cz+(rng()-0.5)*20;
    this._box(bx,0,bz,14,6,20,0xaa3322,0.9); this._pitchedRoof(bx,bz,14,20,4,6,new THREE.MeshStandardMaterial({color:0x882211,roughness:0.9}));
    this.phys.addBox(bx,bz,7.3,10.3); this._cyl(bx+10,0,bz,2.5,10,0xd4c8a8,0.8,12); this._cone(bx+10,10,bz,2.7,2.5,0xaa9966,0.8,12);
    const wx=cx-(rng()-0.5)*24,wz=cz+(rng()-0.5)*24; this._cyl(wx,0,wz,0.4,8,0xcc9966,0.85);
    for(let b=0;b<4;b++){ const blade=this._mesh(new THREE.BoxGeometry(0.3,4,0.1),0xddcc88,0.8); blade.position.set(wx,9,wz); blade.rotation.z=b*Math.PI/2; this.scene.add(blade); }
    for(let i=0;i<12;i++){ this._box(cx-22+i*4,0,cz-22,0.3,1.2,0.3,0xaa8844,0.9); if(i<11)this._box(cx-20+i*4,0.8,cz-22,4,0.15,0.15,0xaa8844,0.9); }
    for(let i=0;i<3+Math.floor(rng()*3);i++) this._cyl(cx+(rng()-0.5)*36,0,cz+(rng()-0.5)*36,1.5,2.2,0xd4b840,0.95,12);
    for(let i=0;i<5;i++) this._box(cx-18+i*6,0.2,cz+18,5.5,0.4,2,0x3a6a28,0.9);
  }
  _suburb(cx,cz,rng){
    const houseColors=[0xeecc88,0xddaa66,0xcc9944,0xe8d4a0,0xd4b87a,0xf0dda0,0xc8a87c],roofColors=[0x663322,0x552211,0x774433,0x442208,0x884422];
    [[-0.22,-0.22],[0.22,-0.22],[-0.22,0.22],[0.22,0.22]].slice(0,2+Math.floor(rng()*2)).forEach(([dx,dz])=>{
      const bw=10+rng()*6,bd=10+rng()*5,bh=4.5+rng()*3,x=cx+dx*CFG.BLOCK,z=cz+dz*CFG.BLOCK;
      const wCol=pick(houseColors,rng),rCol=pick(roofColors,rng);
      this._box(x,0,z,bw,bh,bd,wCol,0.88); this._pitchedRoof(x,z,bw,bd,bh*0.45,bh,new THREE.MeshStandardMaterial({color:rCol,roughness:0.9}));
      this._box(x+bw/2+2.5,0,z+bd/4,4.5,3.5,5,wCol,0.88); this._plane(x,z+bd/2+4,bw+3,7,0x3a7a28,0.018);
      this._box(x+bw/2-1,0.8,z+bd/2+7,0.4,0.4,0.6,0x334466,0.7,0.4); this.phys.addBox(x,z,bw/2+0.4,bd/2+0.4);
    });
    for(let i=0;i<2;i++) this._tree(cx+(rng()-0.5)*CFG.BLOCK*0.7,cz+(rng()-0.5)*CFG.BLOCK*0.7,4+rng()*4,rng);
  }
  _harbor(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1c1408,0.018);
    for(let i=0;i<8;i++) this._box(cx-20+i*6,0.2,cz,5.5,0.3,CFG.BLOCK*0.85,0x3a2810,0.95);
    this._box(cx-10,0,cz-10,22,7,16,0x1e2830,0.9,0.3); this._box(cx-10,7,cz-10,23,0.6,17,0x181e26,0.8,0.4); this.phys.addBox(cx-10,cz-10,11.3,8.3);
    const kx=cx+12,kz=cz; this._box(kx,0,kz,1.2,18,1.2,0xeedd22,0.6,0.4); this._box(kx+7,18,kz,14,0.8,0.8,0xeedd22,0.6,0.4); this._cyl(kx+8,10,kz,0.08,9,0xcccc00,0.5,4);
    [[4,2,0xcc6622],[2,-4,0x886622],[-4,-2,0xaa7744],[0,6,0xcc7722]].forEach(([dx,dz,col])=>this._box(cx+dx,0,cz+dz,2.5,2.5,2.5,col,0.88));
    // no zone light (harbor — save uniforms)
  }
  _marina(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a3a5a,0.018);
    this._plane(cx+10,cz,CFG.BLOCK*0.45,CFG.BLOCK-1,0x2266aa,0.02,0.15);
    for(let i=0;i<5;i++) this._box(cx-8+i*3.5,0.3,cz,3.2,0.3,CFG.BLOCK*0.7,0x3a2c18,0.9);
    for(let i=0;i<3;i++){
      const bx=cx+8+i*7,bz=cz+(rng()-0.5)*25;
      this._box(bx,0.4,bz,3,0.8,7,0xeeddcc,0.5,0.1); this._cyl(bx,1,bz,0.1,8,0x885522,0.8);
      const sail=new THREE.Mesh(new THREE.PlaneGeometry(2.2,5),new THREE.MeshBasicMaterial({color:0xf5f5e8,side:THREE.DoubleSide}));
      sail.position.set(bx,4,bz); sail.rotation.y=rng()*0.4; sail.rotation.z=0.18; this.scene.add(sail);
    }
    this._cyl(cx-18,0,cz,1.4,14,0xf0eeee,0.5,12); this._cone(cx-18,14,cz,2.2,3,0xcc2222,0.5,12);
    this._box(cx-18,14,cz,1.5,1.5,1.5,0xffe8a0,0.1,0.5,2);
    const pl=new THREE.PointLight(0xffffcc,1.2,45,2); pl.position.set(cx-18,16,cz); this.scene.add(pl);
  }
  _waterfront(cx,cz,rng){
    this._plane(cx+14,cz,CFG.BLOCK*0.45,CFG.BLOCK-1,0x1a6aaa,0.018,0.15);
    for(let i=0;i<10;i++){ const rz=cz-22+i*5; this._cyl(cx+18,0,rz,0.12,1.1,0xaaaacc,0.5,6); if(i<9)this._box(cx+18,1.05,rz+2.5,0.08,0.08,5,0xaaaacc,0.5,0.5); }
    for(let i=0;i<5;i++){ const rz=cz-20+i*9; this._bench(cx+10,rz,Math.PI/2); this._streetLamp(cx+14,rz+4,0xffffff); }
    // no zone light (waterfront — save uniforms)
  }
  _chinatown(cx,cz,rng){
    const bw=18,bh=12,bd=16; this._box(cx,0,cz,bw,bh,bd,0xcc2211,0.75);
    [[bw+3,bh+0.5],[bw+6,bh+2.5],[bw+2,bh+4.5]].forEach(([rw,ry],i)=>this._box(cx,ry,cz,rw,0.7,bd+3-i,0x880000,0.7));
    this._box(cx,bh-1,cz,bw+0.2,0.5,bd+0.2,0xffcc00,0.4,0.5,0.3); this.phys.addBox(cx,cz,9.3,8.3);
    [[-16,0],[16,0],[0,-14]].forEach(([dx,dz])=>{ const sh=5+rng()*4; this._box(cx+dx,0,cz+dz,8,sh,8,pick([0xcc2211,0xaa1a08,0xbb2218],rng),0.75); this._box(cx+dx,sh,cz+dz,9.5,0.6,9.5,0x880000,0.7); this.phys.addBox(cx+dx,cz+dz,4.3,4.3); });
    for(let i=0;i<8;i++){ const x=cx+(rng()-0.5)*36,z=cz+(rng()-0.5)*30; this._sphere(x,3.8,z,0.55,0xff4400,0.1); }
    this._box(cx,0,cz+bd/2+4,10,5,0.4,0xcc2211,0.7); this._box(cx,4.5,cz+bd/2+4,12,0.7,1.2,0x880000,0.7);
    const pl=new THREE.PointLight(0xff2200,1.5,45,1.8); pl.position.set(cx,8,cz); this.scene.add(pl);
  }
  _campus(cx,cz,rng){
    const bw=20,bh=10,bd=16; this._dayBuilding(cx,cz,bw,bh,bd,'campus',rng,0xe8dcc0);
    [-bw/2+2,bw/2-2].forEach(dx=>{ for(let i=0;i<3;i++) this._cyl(cx+dx,0,cz-6+i*4,0.55,bh*0.85,0xf0ead8,0.5); });
    [[-18,0],[18,0]].forEach(([dx,dz])=>this._dayBuilding(cx+dx,cz+dz,10,7,12,'campus',rng,0xddd0b0));
    this._cyl(cx,0,cz+bd/2+7,0.6,2,0xcccccc,0.6,8); this._sphere(cx,2,cz+bd/2+7,0.9,0xbbbbbb,0.5);
    this._fountain(cx,cz+bd/2+14);
    for(let i=0;i<5;i++){ this._bench(cx+(i-2)*8,cz+bd/2+8,0); this._tree(cx+(i-2)*8+3,cz+bd/2+3,4+rng()*3,rng); }
    this._cyl(cx+20,0,cz,0.15,10,0xaaaaaa,0.5,6); this._box(cx+21,9,cz,3,1.8,0.15,0xff3333,0.4);
    // no zone light (campus — save uniforms)
  }
  _stadium(cx,cz,rng){
    const R=20,H=10,segs=24;
    const outer=new THREE.Mesh(new THREE.CylinderGeometry(R,R,H,segs,1,true),new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:0.9,metalness:0.2})); outer.position.set(cx,H/2,cz); outer.castShadow=true; this.scene.add(outer);
    this._plane(cx,cz,R*1.4,R*1.1,0x2a7a20,0.016); this._plane(cx,cz,R*1.2,0.4,0xffffff,0.02); this._plane(cx,cz,0.4,R*0.9,0xffffff,0.02);
    const seats=new THREE.Mesh(new THREE.CylinderGeometry(R-1,R-1,H*0.6,segs,1,true),new THREE.MeshStandardMaterial({color:0x3355cc,roughness:0.8})); seats.position.set(cx,H*0.3,cz); this.scene.add(seats);
    [0,Math.PI,].forEach(a=>{ const fx=cx+Math.cos(a)*(R+3),fz=cz+Math.sin(a)*(R+3); this._cyl(fx,H,fz,0.4,14,0xccaa44,0.6,6); this._box(fx,H+14,fz,4,1.2,2,0xffffee,0.2,0.5,1.5); const fl=new THREE.PointLight(0xfff8e0,1.5,70,1.5); fl.position.set(fx,H+15,fz); this.scene.add(fl); });
    // Other 2 towers — visual only, no light
    [Math.PI/2,3*Math.PI/2].forEach(a=>{ const fx=cx+Math.cos(a)*(R+3),fz=cz+Math.sin(a)*(R+3); this._cyl(fx,H,fz,0.4,14,0xccaa44,0.6,6); this._box(fx,H+14,fz,4,1.2,2,0xffffee,0.2,0.5,1.5); });
    this.phys.addBox(cx,cz,R+0.5,R+0.5);
  }
  _hospital(cx,cz,rng){
    const bw=22,bh=14,bd=18; this._box(cx,0,cz,bw,bh,bd,0xf4f4f2,0.55,0.05); this._box(cx,bh,cz,bw+1,0.6,bd+1,0xe8e8e6,0.55);
    this._box(cx,bh-1,cz+bd/2+0.1,3.5,0.6,0.2,0xff3333,0.3,0,0.8); this._box(cx,bh-1,cz+bd/2+0.1,0.6,3.5,0.2,0xff3333,0.3,0,0.8);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4); this._box(cx+bw/2+7,0,cz-4,14,bh*0.6,12,0xf0f0ee,0.55); this.phys.addBox(cx+bw/2+7,cz-4,7.4,6.4);
    // no zone light (hospital — save uniforms)
  }
  _construction(cx,cz,rng){
    const bw=20,bd=18,floors=4;
    for(let f=0;f<floors;f++){ this._box(cx,f*3+0.1,cz,bw,0.3,bd,0x9a9090,0.9,0.2); [-bw/2+1,bw/2-1].forEach(dx=>[-bd/2+1,bd/2-1].forEach(dz=>this._box(cx+dx,f*3,cz+dz,0.8,3,0.8,0x888080,0.8,0.3))); }
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    this._box(cx+bw/2+2,0,cz,0.3,floors*3+2,0.3,0xaaaa88,0.6,0.4); this._box(cx+bw/2+6,0,cz,0.3,floors*3+2,0.3,0xaaaa88,0.6,0.4);
    const kx=cx-bw/2-5,kz=cz; this._box(kx,0,kz,1.5,20,1.5,0xffcc00,0.6,0.3); this._box(kx+8,20,kz,16,0.8,0.8,0xffcc00,0.6,0.3);
    for(let i=0;i<5;i++) this._box(cx+(rng()-0.5)*20,0.5,cz+(rng()-0.5)*16,1.5,1,1.5,0x888888,0.95);
    this._plane(cx,cz,CFG.BLOCK-1,CFG.BLOCK-1,0x4a3828,0.016);
  }
  _slum(cx,cz,rng){
    for(let i=0;i<3+Math.floor(rng()*2);i++){ const bw=7+rng()*8,bd=7+rng()*6,bh=3+rng()*5,x=cx+(rng()-0.5)*CFG.BLOCK*0.7,z=cz+(rng()-0.5)*CFG.BLOCK*0.7; this._box(x,0,z,bw,bh,bd,pick([0x1a1612,0x141210,0x1c1814],rng),0.97); this.phys.addBox(x,z,bw/2+0.3,bd/2+0.3); }
    for(let i=0;i<6;i++) this._box(cx+(rng()-0.5)*40,0.2,cz+(rng()-0.5)*40,1+rng()*2,0.6+rng(),0.8+rng()*1.5,pick([0x442211,0x332208,0x3a2218],rng),0.97);
    // no zone light (slum — save uniforms)
  }
  _mall(cx,cz,rng){
    const bw=34,bh=8,bd=28,ws=this._dayWin[Math.floor(rng()*this._dayWin.length)];
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),new THREE.MeshStandardMaterial({map:ws.m,roughness:0.6,metalness:0.1})); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(8,16,12,0,Math.PI*2,0,Math.PI*0.5),new THREE.MeshStandardMaterial({color:0x88bbdd,transparent:true,opacity:0.5,roughness:0.05,metalness:0.2})); dome.position.set(cx,bh,cz); this.scene.add(dome);
    this._box(cx,7.5,cz+bd/2+1.5,bw*0.4,0.3,3,0x3355aa,0.5,0.2,0.15);
    for(let i=-3;i<=3;i++) this._plane(cx+i*5,cz+bd/2+12,0.3,7,0xffffff,0.018);
    this._box(cx,bh+0.6,cz+bd/2+0.1,bw*0.6,1.4,0.2,0xff4422,0.4,0,0.5);
    // no zone light (mall — save uniforms)
  }
  _cemetery(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x0e1208,0.016);
    for(let i=0;i<12+Math.floor(rng()*8);i++){ const x=cx+(rng()-0.5)*46,z=cz+(rng()-0.5)*46,h=0.8+rng()*0.8; this._box(x,0,z,0.6,h,0.18,pick([0x666666,0x555555,0x777766],rng),0.95); }
    for(let i=0;i<5;i++){ const x=cx+(rng()-0.5)*40,z=cz+(rng()-0.5)*38; this._box(x,0,z,0.2,1.5,0.2,0x888888,0.9); this._box(x,0.9,z,0.7,0.2,0.2,0x888888,0.9); }
    const chx=cx+10,chz=cz-10; this._box(chx,0,chz,8,5,10,0x888878,0.9); this._pitchedRoof(chx,chz,8,10,3,5,new THREE.MeshStandardMaterial({color:0x666658,roughness:0.9})); this.phys.addBox(chx,chz,4.3,5.3);
    // no zone light (cemetery — save uniforms)
  }
  _mountain(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x363230,0.016);
    for(let i=0;i<5+Math.floor(rng()*4);i++){ const rx=cx+(rng()-0.5)*46,rz=cz+(rng()-0.5)*46,rw=4+rng()*10,rh=5+rng()*15,rd=4+rng()*10; const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(Math.min(rw,rd)/2*0.9),new THREE.MeshStandardMaterial({color:pick([0x555048,0x484440,0x606058,0x4a4844],rng),roughness:0.97})); rock.scale.set(rw/3.5,rh/3.5,rd/3.5); rock.position.set(rx,rh/4,rz); rock.rotation.y=rng()*Math.PI; rock.castShadow=true; this.scene.add(rock); this.phys.addBox(rx,rz,rw/2,rd/2); }
    for(let i=0;i<3;i++){ const sx=cx+(rng()-0.5)*30,sz=cz+(rng()-0.5)*30,sh=8+rng()*12; this._cone(sx,sh*0.4,sz,3+rng()*3,sh,0x363230,0.95); this._cone(sx,sh*0.95,sz,2+rng()*2,sh*0.2,0xf0f0f8,0.2); }
    for(let i=0;i<5;i++) this._tree(cx+(rng()-0.5)*40,cz+(rng()-0.5)*40,5+rng()*5,rng);
  }
  _desert(cx,cz,rng){
    for(let i=0;i<4+Math.floor(rng()*4);i++){ const dx=cx+(rng()-0.5)*44,dz=cz+(rng()-0.5)*44,h=3+rng()*4; this._cyl(dx,0,dz,0.4,h,0x3a6a22,0.85,8); if(rng()>0.4){ const ah=h*0.5,ar=h*0.3; this._cyl(dx+ar,ah,dz,0.28,ar*0.8,0x3a6a22,0.85,6); this._cyl(dx+ar,ah+ar*0.7,dz,0.28,ar*0.4,0x3a6a22,0.85,6); } }
    for(let i=0;i<5+Math.floor(rng()*4);i++){ const rx=cx+(rng()-0.5)*44,rz=cz+(rng()-0.5)*44,rs=0.6+rng()*2; this._sphere(rx,rs*0.3,rz,rs,pick([0xb8a070,0xc4a868,0xa89060],rng)); }
    if(rng()>0.5){ const mx=cx+(rng()-0.5)*20,mz=cz+(rng()-0.5)*20,mh=4+rng()*5; this._box(mx,0,mz,12+rng()*8,mh,10+rng()*8,pick([0xb88050,0xc49060,0xaa7848],rng),0.95); this.phys.addBox(mx,mz,7,6); }
    // no zone light (desert — save uniforms)
  }
  _zoo(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1e3a16,0.016);
    [[0.2,-0.2],[-.2,0.15],[0.1,0.22],[-0.15,-0.12]].forEach(([dx,dz])=>{
      const ex=cx+dx*CFG.BLOCK,ez=cz+dz*CFG.BLOCK,ew=10+rng()*6,ed=8+rng()*5;
      const wMat=new THREE.MeshStandardMaterial({color:pick([0x334422,0x2a3c1e,0x304028],rng),roughness:0.9});
      [[-ew/2,0,0,1.8,ed],[ew/2,0,0,1.8,ed],[0,0,-ed/2,ew,1.8,0.5],[0,0,ed/2,ew,1.8,0.5]].forEach(([px,py,pz,w,h,d])=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w||0.5,h,d||0.5),wMat); m.position.set(ex+px,py+h/2,ez+pz); this.scene.add(m); });
      this._plane(ex,ez,ew-0.5,ed-0.5,0x2a6020,0.018);
    });
    for(let i=0;i<5;i++) this._tree(cx+(rng()-0.5)*46,cz+(rng()-0.5)*46,4+rng()*4,rng);
  }
  _golf(cx,cz,rng){
    for(let i=0;i<2+Math.floor(rng()*2);i++){ const bx=cx+(rng()-0.5)*40,bz=cz+(rng()-0.5)*40; this._plane(bx,bz,6+rng()*4,5+rng()*3,0xd4b870,0.018); }
    for(let i=0;i<3;i++){ const hx=cx+(rng()-0.5)*40,hz=cz+(rng()-0.5)*40; this._plane(hx,hz,1.5,1.5,0x111111,0.02); this._cyl(hx,0,hz,0.06,2.5,0xcccccc,0.5,6); this._box(hx,2.5,hz+0.6,1.4,0.8,0.12,pick([0xff3333,0x3333ff,0x33cc33],rng),0.4,0,0.3); }
    this._box(cx-20,0,cz-20,12,5,10,0xeedd88,0.7); this._pitchedRoof(cx-20,cz-20,12,10,3,5,new THREE.MeshStandardMaterial({color:0x553322,roughness:0.9})); this.phys.addBox(cx-20,cz-20,6.3,5.3);
    for(let i=0;i<6;i++) this._tree(cx+(rng()-0.5)*52,cz+(rng()-0.5)*52,4+rng()*4,rng);
  }

  // ── NEW ZONES ──────────────────────────────────────────────────

  // Airport: terminal, control tower, runway
  _airport(cx,cz,rng){
    // Terminal building
    const bw=32,bh=7,bd=16;
    this._box(cx,0,cz,bw,bh,bd,0xd8d0c0,0.7,0.1);
    this._box(cx,bh,cz,bw+1,0.6,bd+1,0xc8c0b0,0.7);
    // Glass facade
    this._box(cx,bh*0.5,cz+bd/2+0.1,bw*0.7,bh*0.7,0.3,0x88bbdd,0.05,0.15);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Control tower
    this._cyl(cx+bw/2+6,0,cz,1.2,18,0xddd8cc,0.7,8);
    this._box(cx+bw/2+6,18,cz,4,3,4,0xc8e0ff,0.1,0.2);
    this._box(cx+bw/2+6,21.5,cz,4.5,0.3,4.5,0xaaaaaa,0.6,0.3);
    this.phys.addBox(cx+bw/2+6,cz,2,2);
    // Runway markings
    this._plane(cx,cz-18,bw*0.35,20,0x1a1c1e,0.02);
    for(let i=-4;i<=4;i++) this._plane(cx+i*3.5,cz-18,1,4,0xffffff,0.025);
    this._plane(cx,cz+20,4,CFG.BLOCK*0.45,0x222428,0.02);
    // Planes (simple box shapes)
    [[10,-15,0],[-10,-12,0.3]].forEach(([dx,dz,a])=>{
      const body=this._mesh(new THREE.BoxGeometry(3,1,12),0xeeeeff,0.4,0.1);
      body.position.set(cx+dx,1,cz+dz); body.rotation.y=a; body.castShadow=true; this.scene.add(body);
      const wing=this._mesh(new THREE.BoxGeometry(14,0.3,3),0xeeeeff,0.4,0.1);
      wing.position.set(cx+dx,1.2,cz+dz); wing.rotation.y=a; this.scene.add(wing);
    });
    // Taxiway light strip
    for(let i=-5;i<=5;i++){ const lm=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.1,0.3),new THREE.MeshStandardMaterial({color:0xffff00,emissive:new THREE.Color(0xffff00),emissiveIntensity:1.5})); lm.position.set(cx+i*5,0.08,cz+20+i*2); this.scene.add(lm); }
  }

  // Casino: lavish neon palace
  _casino(cx,cz,rng){
    const bw=26,bh=12,bd=22;
    const mat=new THREE.MeshStandardMaterial({color:0x1a0a18,roughness:0.3,metalness:0.4});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Gold trim bands
    [2,5,8,11].forEach(y=>this._box(cx,y,cz,bw+0.3,0.35,bd+0.3,0xddaa00,0.3,0.6,0.4));
    // Neon sign (large)
    const nCol=pick([0xff00cc,0xff4400,0xffdd00,0x00ffcc],rng);
    this._box(cx,bh+1.5,cz+bd/2+0.1,bw*0.6,2.5,0.2,nCol,0.05,0.3,3.0);
    // Columns at entrance
    [-bw/2+2,bw/2-2].forEach(dx=>{this._cyl(cx+dx,0,cz+bd/2+1.5,0.55,bh*0.7,0xe8d880,0.4,10);});
    // Fountains
    this._fountain(cx-8,cz+bd/2+8); this._fountain(cx+8,cz+bd/2+8);
    // Neon lights
    const pl=new THREE.PointLight(nCol,2.5,50,2); pl.position.set(cx,bh+4,cz); this.scene.add(pl);
  }

  // Prison: cell blocks, guard towers, perimeter
  _prison(cx,cz,rng){
    // Main cell block
    this._box(cx-8,0,cz,18,7,CFG.BLOCK*0.55,0x282820,0.95,0.1);
    this.phys.addBox(cx-8,cz,9.3,(CFG.BLOCK*0.55)/2+0.3);
    // Admin wing
    this._box(cx+12,0,cz-5,10,6,14,0x242420,0.9,0.1);
    this.phys.addBox(cx+12,cz-5,5.3,7.3);
    // Guard towers (corners)
    [[-22,-22],[22,-22],[-22,22],[22,22]].forEach(([dx,dz])=>{
      this._cyl(cx+dx,0,cz+dz,1.2,10,0x333328,0.9,8);
      this._box(cx+dx,10,cz+dz,3.5,2,3.5,0x2a2820,0.9);
      const spot=new THREE.Mesh(new THREE.ConeGeometry(0.5,1,8),new THREE.MeshBasicMaterial({color:0xffffcc})); spot.position.set(cx+dx,12.5,cz+dz); this.scene.add(spot);
    });
    // Perimeter wall
    this._box(cx,0.6,cz-25,CFG.BLOCK*0.9,2.5,0.6,0x333328,0.95);
    this._box(cx,0.6,cz+25,CFG.BLOCK*0.9,2.5,0.6,0x333328,0.95);
    this._box(cx-25,0.6,cz,0.6,2.5,CFG.BLOCK*0.9,0x333328,0.95);
    this._box(cx+25,0.6,cz,0.6,2.5,CFG.BLOCK*0.9,0x333328,0.95);
    // Yard
    this._plane(cx+8,cz+8,18,14,0x222220,0.018);
  }

  // Museum: classical facade, sculptures
  _museum(cx,cz,rng){
    const bw=24,bh=11,bd=18;
    this._box(cx,0,cz,bw,bh,bd,0xe8e0cc,0.65,0.05);
    this._box(cx,bh,cz,bw+1,0.8,bd+1,0xddd8c4,0.65);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Greek columns
    for(let i=-3;i<=3;i+=2) this._cyl(cx+i*3.5,0,cz+bd/2+0.5,0.5,bh*0.88,0xf0ead8,0.4,12);
    // Pediment (triangular front)
    this._box(cx,bh,cz+bd/2+0.5,bw*0.85,0.4,1,0xe8e0cc,0.65);
    this._cone(cx,bh+0.3,cz+bd/2+0.4,bw*0.42,2.5,0xddd8c4,0.65,3);
    // Steps
    [0.4,0.8,1.2].forEach((y,i)=>this._box(cx,y/2,cz+bd/2+2+i*0.6,bw-i,y,1.2,0xe0d8c0,0.7));
    // Sculptures
    [[bw/2+3,0],[-(bw/2+3),0]].forEach(([dx,dz])=>{
      this._cyl(cx+dx,0,cz+dz,0.5,1.8,0xccc8b8,0.6,8);
      this._sphere(cx+dx,1.8,cz+dz,0.8,0xbbb8a8,0.5);
    });
    // Banner sign
    this._box(cx,bh*0.6,cz+bd/2+0.15,bw*0.45,1.2,0.1,0x334488,0.3,0,0.3);
  }

  // Temple: Asian multi-tier pagoda
  _temple(cx,cz,rng){
    const baseColors=[0xcc3311,0xaa2208,0xbb2e10];
    // Base platform
    this._box(cx,0,cz,22,1.2,22,0xc8a860,0.8);
    // Tiers
    [[20,6,20,5],[16,4,16,9.5],[12,3.5,12,12.5],[8,3,8,15]].forEach(([w,h,d,y],i)=>{
      this._box(cx,y,cz,w,h,d,pick(baseColors,rng),0.7);
      this._box(cx,y+h,cz,w+4-i,0.8,d+4-i,0x880000,0.65);
    });
    // Spire
    this._cyl(cx,18,cz,0.3,5,0xddaa00,0.4,8); this._sphere(cx,23,cz,0.5,0xffcc00,0.3);
    // Dragon statues
    [[-12,0],[12,0],[0,-12],[0,12]].forEach(([dx,dz])=>{
      this._sphere(cx+dx,1.2,cz+dz,0.9,0xcc4400,0.7);
      this._cyl(cx+dx,1.8,cz+dz,0.3,1.4,0xcc4400,0.7,6);
    });
    // Garden wall
    for(let i=0;i<8;i++){ const a=i*Math.PI/4,r=14; this._box(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r,0.6,1.5,0.6,0xb88840,0.8); }
    this.phys.addBox(cx,cz,11.3,11.3);
    const pl=new THREE.PointLight(0xff4400,1.2,40,2); pl.position.set(cx,10,cz); this.scene.add(pl);
  }

  // Church: gothic cathedral with spire
  _church(cx,cz,rng){
    const bw=14,bh=12,bd=26;
    this._box(cx,0,cz,bw,bh,bd,0xd8d4cc,0.8,0.05);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Pitched roof
    this._pitchedRoof(cx,cz,bw,bd,bh*0.55,bh,new THREE.MeshStandardMaterial({color:0x4a5868,roughness:0.85}));
    // Main spire
    this._box(cx,bh,cz-bd/2+4,3,2,3,0xd0ccc4,0.8);
    this._cone(cx,bh+2,cz-bd/2+4,2.2,12,0x3a4858,0.85,8);
    // Side spires
    [[-bw/2+1,0],[bw/2-1,0]].forEach(([dx,dz])=>{
      this._box(cx+dx,bh-2,cz-bd/2+4,1.2,2,1.2,0xd0ccc4,0.8);
      this._cone(cx+dx,bh,cz-bd/2+4,1,4,0x3a4858,0.85,8);
    });
    // Rose window (circular)
    const rwMat=new THREE.MeshBasicMaterial({color:0x88aaff});
    const rw=new THREE.Mesh(new THREE.CircleGeometry(1.8,12),rwMat); rw.position.set(cx,bh*0.6,cz-bd/2-0.05); rw.rotation.y=Math.PI; this.scene.add(rw);
    // Stained glass windows
    const sgCols=[0xff8844,0x4488ff,0x88ff44,0xffff44,0xff44aa];
    for(let i=0;i<4;i++){ const col=pick(sgCols,rng); const sg=new THREE.Mesh(new THREE.BoxGeometry(1.2,2.5,0.12),new THREE.MeshStandardMaterial({color:col,emissive:new THREE.Color(col),emissiveIntensity:0.6,transparent:true,opacity:0.7})); sg.position.set(cx+(i-1.5)*3.2,bh*0.4,cz+bd/2+0.06); this.scene.add(sg); }
    // Bell
    this._sphere(cx,bh+10,cz-bd/2+3.5,0.4,0xaa8820,0.4);
  }

  // Racetrack: oval circuit with pit lane
  _racetrack(cx,cz,rng){
    const ow=26,oh=18;
    // Track surface (outer oval)
    const trackMat=new THREE.MeshStandardMaterial({color:0x1a1c20,roughness:0.95});
    const trackO=new THREE.Mesh(new THREE.RingGeometry(oh-2,oh+2,32),trackMat); trackO.rotation.x=-Math.PI/2; trackO.scale.set(ow/oh,1,1); trackO.position.set(cx,0.02,cz); this.scene.add(trackO);
    // Inner grass
    this._plane(cx,cz,ow*1.4,oh*1.4,0x2a6a20,0.016);
    // Start/finish line
    this._plane(cx,cz+oh,4,3,0xffffff,0.025);
    // Pit lane (straight)
    this._box(cx,0.1,cz+oh+5,ow*1.6,0.2,4,0x2a2c30,0.9);
    // Pit garages
    for(let i=-3;i<=3;i++) this._box(cx+i*7,0,cz+oh+10,6,3.5,5,pick([0xff3322,0x2244ff,0x22cc44,0xffcc00,0x8822cc],rng),0.7);
    // Grandstand
    this._box(cx,0,cz-oh-5,ow*1.5,5,6,0x2a2e38,0.8,0.2);
    // Podium
    this._box(cx,0,cz+oh+15,2,2,2,0xffdd00,0.5);
    this._box(cx-3,0,cz+oh+15,2,1.5,2,0xaaaaaa,0.5);
    this._box(cx+3,0,cz+oh+15,2,1.2,2,0xcc6622,0.6);
    this.phys.addBox(cx,cz-oh-5,ow*0.75+0.4,3.3);
  }

  // Skatepark: ramps, rails, graffiti walls
  _skatepark(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-1,CFG.BLOCK-1,0x2a2c30,0.016);
    // Quarter pipes
    [[-15,-15],[15,-15],[-15,15],[15,15]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,8,4,8,0x333840,0.9);
      this._box(cx+dx,3.5,cz+dz,8.5,0.4,8.5,0x3a4048,0.85);
    });
    // Half pipe
    this._box(cx,0,cz,16,5,12,0x2e3440,0.9);
    this._box(cx,4.5,cz,16.5,0.5,12.5,0x383e4a,0.85);
    // Rails
    for(let i=-2;i<=2;i++){ this._box(cx+i*5,1.5,cz+15,0.1,0.1,8,0x888888,0.3,0.7); this._cyl(cx+i*5-2,0,cz+15,0.1,1.6,0x666666,0.4,6); this._cyl(cx+i*5+2,0,cz+15,0.1,1.6,0x666666,0.4,6); }
    // Graffiti walls
    const gCols=[0xff3344,0x44aaff,0xffcc00,0x44ff88,0xff44aa,0xaa44ff];
    for(let i=0;i<6;i++){ const col=pick(gCols,rng); this._box(cx-22+i*8,0,cz-22,0.4,4,6,col,0.6,0,0.15); }
    // Kicker ramp
    this._box(cx+18,0.8,cz,6,1.6,4,0x2a3038,0.9);
  }

  // Junkyard: wrecked cars, scrap metal
  _junkyard(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a1410,0.016);
    // Chain-link fence
    this._box(cx,0.8,cz-24,CFG.BLOCK*0.9,1.8,0.3,0x555544,0.9,0.5);
    this._box(cx,0.8,cz+24,CFG.BLOCK*0.9,1.8,0.3,0x555544,0.9,0.5);
    this._box(cx-24,0.8,cz,0.3,1.8,CFG.BLOCK*0.9,0x555544,0.9,0.5);
    this._box(cx+24,0.8,cz,0.3,1.8,CFG.BLOCK*0.9,0x555544,0.9,0.5);
    // Stacked crushed cars
    const carCols=[0x442211,0x334422,0x222244,0x443322,0x334433];
    for(let i=0;i<8;i++){
      const x=cx+(rng()-0.5)*36,z=cz+(rng()-0.5)*36;
      const col=pick(carCols,rng),h=1+Math.floor(rng()*3);
      for(let s=0;s<h;s++) this._box(x,s*1.2,z,3.5+rng()*1.5,1.1,1.8+rng(),col,0.98);
    }
    // Scrap piles
    for(let i=0;i<12;i++){ const col=pick([0x333322,0x223322,0x442211],rng); this._sphere(cx+(rng()-0.5)*40,0.6,cz+(rng()-0.5)*40,0.5+rng()*0.8,col,0.98); }
    // Crane
    this._box(cx+18,0,cz,1.2,16,1.2,0xcc9922,0.7,0.3); this._box(cx+24,16,cz,12,0.6,0.6,0xcc9922,0.7,0.3); this._cyl(cx+29,8,cz,0.08,9,0xaaaa00,0.5,4);
    // Guard hut
    this._box(cx-20,0,cz-20,3.5,3,3.5,0x333322,0.9);
  }

  // Power plant: cooling towers, pylons
  _powerplant(cx,cz,rng){
    // Cooling towers (iconic hyperboloid shape — approximate with cylinders)
    [[-12,0],[0,0],[12,0]].forEach(([dx,dz])=>{
      this._cyl(cx+dx,0,cz+dz,5,20,0xc8c4b8,0.85,16);
      this._cyl(cx+dx,18,cz+dz,4,2,0xd8d4c8,0.85,16);
      this._cyl(cx+dx,19,cz+dz,3.5,0.5,0xe8e4d8,0.8,16);
    });
    // Main building
    this._box(cx,0,cz+16,28,8,12,0x3a3c40,0.9,0.3);
    this.phys.addBox(cx,cz+16,14.3,6.3);
    // Pylons
    for(let i=0;i<3;i++){
      const px=cx-20+i*20,pz=cz+25;
      this._box(px,0,pz,0.5,14,0.5,0xcccc88,0.6,0.4); this._box(px,14,pz,8,0.3,0.3,0xcccc88,0.6,0.4);
    }
    // Pipes
    for(let i=0;i<4;i++) this._cyl(cx-12+i*8,4,cz+10,0.5,12,0x888880,0.8,8);
    // Emission vents (emissive steam look)
    [[-12,0],[0,0],[12,0]].forEach(([dx,dz])=>{
      const vm=new THREE.Mesh(new THREE.SphereGeometry(2.5,8,6),new THREE.MeshStandardMaterial({color:0xdddddd,transparent:true,opacity:0.35}));
      vm.position.set(cx+dx,24,cz+dz); this.scene.add(vm);
    });
    this.phys.addBox(cx-12,cz,5.3,5.3); this.phys.addBox(cx,cz,5.3,5.3); this.phys.addBox(cx+12,cz,5.3,5.3);
  }

  // Military base: barracks, tanks, watchtower
  _military(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a2010,0.016);
    // Barracks
    [[-12,-8],[12,-8],[0,8]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,16,4,8,0x3a4828,0.9,0.1);
      this._box(cx+dx,4,cz+dz,16.5,0.4,8.5,0x2e3c20,0.9);
      this.phys.addBox(cx+dx,cz+dz,8.3,4.3);
    });
    // Tanks (simple)
    [[-16,14],[0,14],[16,14]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,4,2,6,0x3a4828,0.9,0.2);
      this._cyl(cx+dx,2,cz+dz,1.5,1,0x2e3c20,0.9,8);
      this._box(cx+dx,2.5,cz+dz-2,0.4,0.4,5,0x333820,0.85);
    });
    // Watchtower
    this._box(cx-20,0,cz-20,2,10,2,0x4a5830,0.85); this._box(cx-20,10,cz-20,5,2.5,5,0x3e4c28,0.85);
    // Gate
    this._box(cx,0,cz+24,0.6,4,0.6,0x555544,0.8,0.4); this._box(cx+4,0,cz+24,0.6,4,0.6,0x555544,0.8,0.4);
    this._box(cx+2,4,cz+24,4.6,0.4,0.6,0x555544,0.8,0.4);
    // Helicopter pad
    this._plane(cx+16,cz+14,8,8,0x223322,0.018); this._plane(cx+16,cz+14,1,8,0xffffff,0.02); this._plane(cx+16,cz+14,8,1,0xffffff,0.02);
    // Barbed wire fence
    this._box(cx,0.8,cz-26,CFG.BLOCK*0.85,0.5,0.2,0x666655,0.9,0.4);
    this._box(cx-26,0.8,cz,0.2,0.5,CFG.BLOCK*0.85,0x666655,0.9,0.4);
  }

  // Amusement park: ferris wheel, carousel, stalls
  _amusement(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1e2818,0.016);
    // Ferris wheel (spokes + outer ring)
    const fwCx=cx,fwCz=cz-8,fwR=12,fwSegs=12;
    // Support legs
    this._box(fwCx-2,0,fwCz,0.6,3,0.6,0x888888,0.7,0.4); this._box(fwCx+2,0,fwCz,0.6,3,0.6,0x888888,0.7,0.4);
    // Axle
    this._cyl(fwCx,3,fwCz,0.3,0.6,0xaaaaaa,0.5,8);
    // Spokes
    for(let i=0;i<fwSegs;i++){
      const a=i*Math.PI*2/fwSegs;
      const spoke=this._mesh(new THREE.BoxGeometry(0.2,fwR*2,0.2),0x888899,0.7,0.3);
      spoke.position.set(fwCx,3+fwR,fwCz); spoke.rotation.z=a; this.scene.add(spoke);
    }
    // Outer ring segments
    for(let i=0;i<fwSegs;i++){
      const a=i*Math.PI*2/fwSegs,na=(i+1)*Math.PI*2/fwSegs;
      const x1=Math.cos(a)*fwR,y1=Math.sin(a)*fwR,x2=Math.cos(na)*fwR,y2=Math.sin(na)*fwR;
      const mx=(x1+x2)/2,my=(y1+y2)/2,len=Math.sqrt((x2-x1)**2+(y2-y1)**2),ang=Math.atan2(y2-y1,x2-x1);
      const seg=this._mesh(new THREE.BoxGeometry(len,0.3,0.3),pick([0xff4422,0x44aaff,0xffcc22,0x44ff88],rng),0.4,0,0.3);
      seg.position.set(fwCx+mx,3+fwR+my,fwCz); seg.rotation.z=ang; this.scene.add(seg);
    }
    // Gondolas
    for(let i=0;i<6;i++){ const a=i*Math.PI/3; const gx=fwCx+Math.cos(a)*fwR,gy=3+fwR+Math.sin(a)*fwR; this._box(gx,gy-0.6,fwCz,1.2,1,0.8,pick([0xff4422,0x44aaff,0xffcc22],rng),0.5); }
    // Carousel
    this._cyl(cx+14,0,cz+10,5,1.5,0xee88cc,0.4,16); this._cyl(cx+14,1.5,cz+10,0.3,5,0xccaa44,0.4);
    this._cone(cx+14,6.5,cz+10,5.5,2,0xff88cc,0.4,16);
    for(let i=0;i<6;i++){ const a=i*Math.PI/3; this._cyl(cx+14+Math.cos(a)*3.5,1.5,cz+10+Math.sin(a)*3.5,0.1,3.5,0xffffcc,0.4); }
    // Game stalls
    const sCols=[0xff4422,0xffcc22,0x44aaff,0xaa44ff];
    for(let i=0;i<4;i++){ const x=cx-18+i*10,z=cz+18; this._box(x,0,z,5,3,3,0x223322,0.8); this._box(x,3.2,z,5.5,0.3,3.5,pick(sCols,rng),0.5); }
  }

  // Quarry: rocky excavation pit
  _quarry(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x3a3028,0.016);
    // Pit walls (tiered steps inward)
    [[24,4],[18,8],[12,12],[6,14]].forEach(([r,h],i)=>{
      const mat=new THREE.MeshStandardMaterial({color:pick([0x706050,0x605040,0x7a6858],rng),roughness:0.98});
      const ring=new THREE.Mesh(new THREE.CylinderGeometry(r,r+2,h,16,1,true),mat); ring.position.set(cx,h/2,cz); ring.castShadow=true; this.scene.add(ring);
    });
    // Rock face bottom
    this._plane(cx,cz,10,10,0x5a4a38,0.02,0.99);
    // Boulders
    for(let i=0;i<8;i++){ const rx=cx+(rng()-0.5)*20,rz=cz+(rng()-0.5)*20,rs=1+rng()*3; const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(rs),new THREE.MeshStandardMaterial({color:pick([0x706050,0x605040,0x807060],rng),roughness:0.98})); rock.position.set(rx,rs*0.5,rz); rock.rotation.y=rng()*Math.PI; rock.castShadow=true; this.scene.add(rock); }
    // Excavator
    this._box(cx+12,0,cz-8,4,3,6,0xffcc00,0.7,0.3); this._box(cx+12,3,cz-8,3.5,2,3.5,0xffcc00,0.7,0.3);
    this._box(cx+16,4,cz-8,8,0.5,0.5,0xffaa00,0.7,0.3);
    // Conveyor belt
    this._box(cx-12,2,cz-12,1,0.4,14,0x444434,0.9); this._box(cx-12,2,cz-12,2,0.2,14.5,0x333324,0.9);
    // Dump truck
    this._box(cx-14,0,cz+10,4,2.5,7,0xffcc00,0.7,0.3); this._box(cx-14,2.5,cz+12,4,2,5,0xeeaa00,0.7,0.3);
  }

  // Vineyard: rows of grapes, winery
  _vineyard(cx,cz,rng){
    // Vine rows
    for(let r=-4;r<=4;r++){
      const rz=cz+r*8;
      // Trellis posts
      for(let p=-4;p<=4;p++) this._cyl(cx+p*8,0,rz,0.12,1.5,0x884422,0.9,6);
      // Wire
      this._box(cx,0.9,rz,CFG.BLOCK*0.75,0.08,0.08,0x666644,0.8);
      // Vines (low boxes with leaf color)
      for(let p=-3;p<=3;p++) this._box(cx+p*8,0,rz,5.5,0.9,1.2,pick([0x2a6820,0x336a22,0x3a7228],rng),0.88);
    }
    // Winery building
    const wx=cx+20,wz=cz-18;
    this._box(wx,0,wz,12,6,14,0xd4c4a0,0.8); this._pitchedRoof(wx,wz,12,14,3.5,6,new THREE.MeshStandardMaterial({color:0x884422,roughness:0.9}));
    this.phys.addBox(wx,wz,6.3,7.3);
    // Water tower
    this._cyl(cx-18,0,cz-18,0.5,6,0xaa8844,0.9); this._cyl(cx-18,6,cz-18,1.8,3,0x885522,0.85,10);
    // Gate arch
    this._box(cx,0,cz-26,0.4,4,0.4,0xaa8844,0.8); this._box(cx+4,0,cz-26,0.4,4,0.4,0xaa8844,0.8);
    this._box(cx+2,4.2,cz-26,4.6,0.4,0.5,0xaa8844,0.8);
  }

  // Observatory: dome, telescope, mountain setting
  _observatory(cx,cz,rng){
    // Stone base building
    this._cyl(cx,0,cz,10,6,0xd0c8b0,0.8,16);
    this.phys.addBox(cx,cz,10.3,10.3);
    // Dome
    const domeMat=new THREE.MeshStandardMaterial({color:0xe8e0d0,roughness:0.4,metalness:0.2});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(8,16,16,0,Math.PI*2,0,Math.PI*0.5),domeMat);
    dome.position.set(cx,6,cz); dome.castShadow=true; this.scene.add(dome);
    // Slit in dome
    const slitMat=new THREE.MeshBasicMaterial({color:0x0a0c14});
    const slit=new THREE.Mesh(new THREE.BoxGeometry(1.5,8,0.3),slitMat); slit.position.set(cx,10,cz+8); this.scene.add(slit);
    // Telescope peek
    this._cyl(cx,12,cz+2,0.6,6,0x888888,0.3,12);
    // Small annex
    this._box(cx+14,0,cz,8,4,8,0xc8c0b0,0.8); this._pitchedRoof(cx+14,cz,8,8,3,4,new THREE.MeshStandardMaterial({color:0x886655,roughness:0.9}));
    this.phys.addBox(cx+14,cz,4.3,4.3);
    // Rocky terrain
    for(let i=0;i<6;i++){ const rx=cx+(rng()-0.5)*36,rz=cz+(rng()-0.5)*36; const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.5+rng()*2),new THREE.MeshStandardMaterial({color:0x888070,roughness:0.97})); rock.position.set(rx,0.5,rz); rock.rotation.y=rng()*Math.PI; rock.castShadow=true; this.scene.add(rock); }
  }

  // Aquarium: large curved glass building
  _aquarium(cx,cz,rng){
    const bw=24,bh=10,bd=20;
    const glassMat=new THREE.MeshStandardMaterial({color:0x0a4466,transparent:true,opacity:0.6,roughness:0.05,metalness:0.2});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),glassMat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Frame
    const frameMat=new THREE.MeshStandardMaterial({color:0x1a3a50,roughness:0.6,metalness:0.5});
    [-bw/2,bw/2].forEach(dx=>{ const f=new THREE.Mesh(new THREE.BoxGeometry(0.6,bh+0.5,bd+0.5),frameMat); f.position.set(cx+dx,bh/2,cz); this.scene.add(f); });
    [-bd/2,bd/2].forEach(dz=>{ const f=new THREE.Mesh(new THREE.BoxGeometry(bw+0.5,bh+0.5,0.6),frameMat); f.position.set(cx,bh/2,cz+dz); this.scene.add(f); });
    // Roof dome
    const rdome=new THREE.Mesh(new THREE.SphereGeometry(bw*0.5,12,8,0,Math.PI*2,0,Math.PI*0.45),glassMat); rdome.position.set(cx,bh,cz); rdome.scale.set(1,0.5,bd/bw); this.scene.add(rdome);
    // Fish silhouettes (simple spheres in blue light)
    for(let i=0;i<8;i++){ const fx=cx+(rng()-0.5)*bw*0.7,fy=2+rng()*6,fz=cz+(rng()-0.5)*bd*0.7; const fish=this._mesh(new THREE.SphereGeometry(0.4+rng()*0.3,6,4),pick([0xff8844,0x44aaff,0xffcc22,0xaa44ff],rng),0.3); fish.scale.set(2,1,1); fish.position.set(fx,fy,fz); this.scene.add(fish); }
    // Entrance
    this._box(cx,0,cz+bd/2+2,8,3.5,0.3,0x1a3a50,0.6,0.5);
    const pl=new THREE.PointLight(0x0066ff,1.8,35,2); pl.position.set(cx,4,cz); this.scene.add(pl);
  }

  // Theater / cinema
  _theater(cx,cz,rng){
    const bw=22,bh=9,bd=18;
    this._box(cx,0,cz,bw,bh,bd,0x1e1820,0.85);
    this._box(cx,bh,cz,bw+1,0.6,bd+1,0x181418,0.85);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Grand entrance columns
    for(let i=-2;i<=2;i++) this._cyl(cx+i*4,0,cz+bd/2+1.5,0.4,bh*0.8,0xe0d8c8,0.5,10);
    this._box(cx,bh*0.82,cz+bd/2+2,bw*0.9,0.5,4,0xd8d0c0,0.65);
    // Marquee sign
    const mCol=pick([0xff5522,0xffcc00,0xee3388,0x00ccff],rng);
    this._box(cx,bh*0.5,cz+bd/2+0.15,bw*0.65,2.5,0.2,mCol,0.1,0.2,2.5);
    // Neon border
    this._box(cx,bh*0.5,cz+bd/2+0.2,bw*0.68,2.8,0.15,0xffffff,0.1,0,0.5);
    // Red carpet
    this._plane(cx,cz+bd/2+7,4,12,0xcc2233,0.018);
    // Movie poster boards
    [[-8,0],[8,0]].forEach(([dx,dz])=>{ const pc=pick([0xff4422,0x4488ff,0xffcc22],rng); this._box(cx+dx,0.5,cz+bd/2+4,3,4,0.2,pc,0.5,0,0.15); });
    const pl=new THREE.PointLight(mCol,1.5,30,2); pl.position.set(cx,bh+2,cz+bd/2+2); this.scene.add(pl);
  }

  // Oil refinery: tanks, pipes, flare
  _refinery(cx,cz,rng){
    // Storage tanks (cylindrical)
    [[-12,-8,6],[0,-8,8],[12,-8,6],[-6,6,5],[6,6,5]].forEach(([dx,dz,r])=>{
      this._cyl(cx+dx,0,cz+dz,r,8+rng()*5,pick([0x888888,0x778888,0x668899],rng),0.85,16);
      this._box(cx+dx,8+rng()*5,cz+dz,r*2+0.5,0.5,r*2+0.5,0x666666,0.85);
    });
    // Main distillation tower
    this._cyl(cx+18,0,cz,2.5,24,0x778888,0.8,12); this._cyl(cx+18,24,cz,2.8,1,0x666666,0.8,12);
    this.phys.addBox(cx+18,cz,3,3);
    // Flare tower
    this._cyl(cx-18,0,cz+10,0.4,18,0x888888,0.7,8);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(1.2,3,8),new THREE.MeshStandardMaterial({color:0xff6600,emissive:new THREE.Color(0xff4400),emissiveIntensity:2.5}));
    flame.position.set(cx-18,20,cz+10); flame.castShadow=true; this.scene.add(flame);
    // Pipes
    for(let i=0;i<6;i++) this._box(cx-5+i*3,1.5,cz,0.3,0.3,CFG.BLOCK*0.6,0x777788,0.8,0.3);
    for(let i=0;i<4;i++) this._cyl(cx-6+i*4,0,cz-8,0.3,3.5,0x888888,0.8);
  }

  // Shipyard: dry dock, ships under construction
  _shipyard(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x141820,0.016);
    // Dry dock walls
    this._box(cx,0,cz-10,CFG.BLOCK*0.85,4,2,0x1e2838,0.9,0.2);
    this._box(cx,0,cz+10,CFG.BLOCK*0.85,4,2,0x1e2838,0.9,0.2);
    this._plane(cx,cz,CFG.BLOCK*0.7,16,0x0a2040,0.02,0.05);
    // Ship hulls
    [[0,0,0],[20,-4,0.2]].forEach(([dx,dz,a])=>{
      this._box(cx+dx,1,cz+dz,8,5,28,0x1c2c3c,0.8,0.3);
      this._box(cx+dx,5.5,cz+dz-6,7,4,16,0x22303e,0.8,0.2);
      this._cyl(cx+dx,9,cz+dz-12,0.5,6,0xbbbb88,0.5,8);
    });
    // Gantry cranes
    [[-18,0],[18,0]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,2,20,2,0xffcc22,0.6,0.4);
      this._box(cx+dx,20,cz+dz,18,0.8,1,0xffcc22,0.6,0.4);
      this._cyl(cx+dx+8,10,cz+dz,0.12,11,0xcccc00,0.5,4);
    });
    // Warehouse
    this._box(cx,0,cz+22,24,8,10,0x222830,0.9,0.2);
    this.phys.addBox(cx,cz+22,12.3,5.3);
    // Water shimmer
    this._plane(cx,cz,CFG.BLOCK*0.7,14,0x1a3a5a,0.02,0.15);
  }

  // Trailer park: mobile homes, rundown
  _trailerpark(cx,cz,rng){
    const trailerCols=[0xcc9944,0xaabb88,0xbb9966,0xccaa77,0x99aa88];
    const rows=3,cols=3;
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const x=cx-16+c*16,z=cz-12+r*12;
      const col=pick(trailerCols,rng);
      this._box(x,0,z,10,2.8,5.5,col,0.9);
      this._box(x,2.8,z,10.5,0.25,5.8,pick([0x886644,0x998866],rng),0.9);
      // Steps
      this._box(x+5.5,0.4,z,0.8,0.8,1.2,0x886644,0.9);
      // Satellite dish
      if(rng()>0.5){ this._cyl(x+4,2.8,z-2.5,0.08,0.6,0x888888,0.5,6); const dish=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,0.06,8),new THREE.MeshStandardMaterial({color:0x888888,roughness:0.7})); dish.rotation.x=Math.PI/3; dish.position.set(x+4,3.5,z-2.5); this.scene.add(dish); }
      this.phys.addBox(x,z,5.3,3);
    }
    // Chain-link perimeter
    this._box(cx,0.6,cz-22,CFG.BLOCK*0.8,1.2,0.2,0x666655,0.9,0.4);
    this._box(cx,0.6,cz+22,CFG.BLOCK*0.8,1.2,0.2,0x666655,0.9,0.4);
    // Laundromat
    this._box(cx+18,0,cz-18,6,3,5,0xccbb88,0.85); this._box(cx+18,3.2,cz-18,6.5,0.3,5.5,0xaa9966,0.85);
  }

  // Diner: retro roadside diner
  _diner(cx,cz,rng){
    // Main building — classic 50s chrome
    this._box(cx,0,cz,16,4.5,10,0xddddcc,0.3,0.5);
    this._box(cx,4.5,cz,16.5,0.35,10.5,0xccccbb,0.3,0.5);
    this.phys.addBox(cx,cz,8.3,5.3);
    // Chrome trim
    this._box(cx,3.8,cz,16.3,0.3,10.3,0xcccccc,0.1,0.8);
    // Big neon sign on pole
    const nCol=pick([0xff4422,0xff88aa,0xffee44,0x44ccff],rng);
    this._cyl(cx+9,0,cz,0.15,7,0xaaaaaa,0.4,6);
    this._box(cx+9,7.5,cz,6,2.5,0.3,nCol,0.1,0.3,2.5);
    this._box(cx+9,7.5,cz,6.5,3,0.2,0xffffff,0.1,0.1,0.6);
    // Outdoor seating
    for(let i=-3;i<=3;i+=3){ this._box(cx+i,0.4,cz+7,2,0.12,2,0xddccaa,0.7); this._cyl(cx+i,0,cz+7,0.05,0.4,0x888888,0.4,6); [[-0.8,0.8],[0.8,0.8],[-0.8,-0.8],[0.8,-0.8]].forEach(([dx,dz])=>{ const stool=this._mesh(new THREE.CylinderGeometry(0.3,0.3,0.08,8),0xcc2244,0.5); stool.position.set(cx+i+dx,0.45,cz+7+dz); this.scene.add(stool); }); }
    // Checkered awning
    for(let i=0;i<4;i++){ const col=i%2===0?0xff3322:0xffffff; this._box(cx-6+i*4,4.6,cz+5.5,4,0.3,2,col,0.6); }
    // Jukebox visible through window (glow)
    const jb=new THREE.Mesh(new THREE.BoxGeometry(1.2,2,0.5),new THREE.MeshStandardMaterial({color:0xff44aa,emissive:new THREE.Color(0xff44aa),emissiveIntensity:0.8})); jb.position.set(cx-5,1,cz+5.3); this.scene.add(jb);
    const pl=new THREE.PointLight(nCol,1.5,22,2); pl.position.set(cx+9,9,cz); this.scene.add(pl);
  }

  // Arcade hall: neon gaming paradise
  _arcade(cx,cz,rng){
    const bw=20,bh=7,bd=16;
    const mat=new THREE.MeshStandardMaterial({color:0x0a0812,roughness:0.8,metalness:0.1});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Neon exterior panels
    const nCols=[0xff00cc,0x00ffcc,0xffcc00,0xff4422,0x4422ff];
    for(let i=0;i<5;i++){ const col=nCols[i]; this._box(cx-8+i*4,bh*0.5,cz+bd/2+0.15,3,bh*0.7,0.2,col,0.1,0.2,2.0); }
    // Rooftop lettering (blocks)
    for(let i=0;i<6;i++) this._box(cx-7.5+i*3,bh+0.6,cz+bd/2+0.2,2,1.2,0.2,pick(nCols,rng),0.1,0.1,1.5);
    // Game machines inside (silhouettes through glass front)
    const glassMat=new THREE.MeshStandardMaterial({color:0x334466,transparent:true,opacity:0.35,roughness:0.05});
    const glass=new THREE.Mesh(new THREE.BoxGeometry(bw-0.5,bh-0.5,0.25),glassMat); glass.position.set(cx,bh/2,cz+bd/2); this.scene.add(glass);
    for(let i=0;i<4;i++){ const col=pick(nCols,rng); const cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,4,1),new THREE.MeshStandardMaterial({color:col,emissive:new THREE.Color(col),emissiveIntensity:0.7})); cab.position.set(cx-4.5+i*3,2,cz+bd/2-1); this.scene.add(cab); }
    const pl=new THREE.PointLight(0xff00cc,2.5,35,2); pl.position.set(cx,bh+2,cz); this.scene.add(pl);
  }

  // Library: classical architecture, quiet
  _library(cx,cz,rng){
    const bw=20,bh=8,bd=16;
    this._box(cx,0,cz,bw,bh,bd,0xe8e0cc,0.7,0.05);
    this._box(cx,bh,cz,bw+1,0.7,bd+1,0xddd8c4,0.7);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Columns across front
    for(let i=-2;i<=2;i++) this._cyl(cx+i*3.8,0,cz+bd/2+0.5,0.42,bh*0.9,0xf0ead8,0.4,12);
    this._box(cx,bh*0.92,cz+bd/2+0.5,bw*0.82,0.4,1.2,0xe0d8c4,0.65);
    // Pediment
    this._box(cx,bh+0.4,cz+bd/2+0.4,bw*0.85,0.35,0.8,0xddd8c4,0.65);
    this._cone(cx,bh+0.55,cz+bd/2+0.35,bw*0.43,1.8,0xddd0bc,0.65,3);
    // Steps
    [0,0.4,0.8].forEach((y,i)=>this._box(cx,y/2+0.2,cz+bd/2+2.8+i*0.6,bw-i*2,0.4,1.2,0xe0d8c0,0.7));
    // Warm windows
    for(let i=-2;i<=2;i++){ const win=new THREE.Mesh(new THREE.BoxGeometry(1.4,2.2,0.12),new THREE.MeshStandardMaterial({color:0xffd880,emissive:new THREE.Color(0xffd880),emissiveIntensity:0.4,transparent:true,opacity:0.75})); win.position.set(cx+i*3.5,bh*0.45,cz-bd/2-0.06); this.scene.add(win); }
    // Lampposts with warm light
    [-bw/2-2,bw/2+2].forEach(dx=>this._streetLamp(cx+dx,cz+bd/2+5,0xffd880));
  }

  // Fire station: red building, truck bays
  _firestation(cx,cz,rng){
    const bw=18,bh=6,bd=14;
    this._box(cx,0,cz,bw,bh,bd,0xcc2211,0.75,0.05);
    this._box(cx,bh,cz,bw+0.8,0.6,bd+0.8,0xaa1a08,0.8);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Bay doors (3 large)
    for(let i=-1;i<=1;i++){ this._box(cx+i*5.5,bh*0.35,cz+bd/2+0.15,4.5,bh*0.7,0.2,0x444444,0.7,0.3); this._box(cx+i*5.5+2.1,bh*0.35,cz+bd/2+0.2,0.2,bh*0.7,0.25,0x888888,0.5,0.5); }
    // Fire trucks (red boxes in bays)
    for(let i=-1;i<=1;i++){ this._box(cx+i*5.5,1.2,cz-2,4,2.4,8,0xff3311,0.5,0.1); this._box(cx+i*5.5,2.4,cz-2,3.8,1.6,5,0xff2200,0.5,0.1); this._box(cx+i*5.5,3.8,cz-0.5,2.5,0.3,1.5,0xdd1100,0.4); }
    // Tower/flag
    this._cyl(cx+bw/2+3,0,cz,0.18,10,0xaaaaaa,0.5,6); this._box(cx+bw/2+3+1.5,9,cz,3,1.8,0.15,0xff3311,0.4,0,0.3);
    // Hose rack
    this._cyl(cx-8,0,cz-bd/2-3,0.6,1,0xdd2200,0.6,16); this._box(cx-8,1,cz-bd/2-3,1.4,0.4,1.4,0x884422,0.8);
  }

  // Police station: imposing headquarters
  _policestation(cx,cz,rng){
    const bw=22,bh=10,bd=18;
    this._box(cx,0,cz,bw,bh,bd,0x2e3240,0.7,0.2);
    this._box(cx,bh,cz,bw+1,0.7,bd+1,0x262a38,0.75);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Columns at entrance
    [-bw/2+2,bw/2-2].forEach(dx=>this._cyl(cx+dx,0,cz+bd/2+0.5,0.5,bh*0.85,0x3a3e50,0.6,10));
    this._box(cx,bh*0.9,cz+bd/2+1,bw*0.7,0.5,2.5,0x2a2e3c,0.7);
    // Badge / emblem
    const badge=new THREE.Mesh(new THREE.CylinderGeometry(2,2,0.3,8),new THREE.MeshStandardMaterial({color:0xddaa00,roughness:0.3,metalness:0.6,emissive:new THREE.Color(0x886600),emissiveIntensity:0.3}));
    badge.position.set(cx,bh*0.5,cz+bd/2+0.2); badge.rotation.x=Math.PI/2; this.scene.add(badge);
    // Police cruisers outside
    [[-7,bd/2+8],[0,bd/2+8],[7,bd/2+8]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,2.2,1.2,4.5,0xdddddd,0.4,0.1);
      this._box(cx+dx,1.2,cz+dz,2.0,0.9,2.8,0xdddddd,0.4,0.1);
      this._box(cx+dx,1.8,cz+dz,1.8,0.35,1.2,0x222222,0.6);
    });
    // Flag
    this._cyl(cx+bw/2+3,0,cz,0.15,8,0xaaaaaa,0.5,6);
    this._box(cx+bw/2+4.5,7.5,cz,3,1.8,0.15,0x2233aa,0.4,0,0.2);
    // Blue lights (emissive)
    const bl=new THREE.Mesh(new THREE.BoxGeometry(bw+0.5,0.25,0.25),new THREE.MeshStandardMaterial({color:0x0022ff,emissive:new THREE.Color(0x0022ff),emissiveIntensity:1.5}));
    bl.position.set(cx,bh+0.4,cz-bd/2-0.12); this.scene.add(bl);
  }

  // Metro: subway entrance
  _metro(cx,cz,rng){
    // Multiple entrance structures around the zone
    [[0,0],[-16,-16],[16,-16],[-16,16],[16,16]].forEach(([dx,dz],i)=>{
      const ex=cx+dx,ez=cz+dz;
      // Entry canopy
      const col=pick([0x1122cc,0x2233dd,0x1a28aa],rng);
      this._box(ex,0,ez,5,3.5,4.5,0x2a2e38,0.7,0.3);
      this._box(ex,3.5,ez,5.5,0.3,5,col,0.5,0.2,0.15);
      // M sign
      const msign=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,0.3,8),new THREE.MeshStandardMaterial({color:0xffcc00,emissive:new THREE.Color(0xffcc00),emissiveIntensity:1.5,roughness:0.3}));
      msign.position.set(ex,4.2,ez); this.scene.add(msign);
      // Stairs down
      for(let s=0;s<4;s++) this._box(ex,-(s*0.4),ez+2.5+s*0.5,4,0.3,0.8,0x333344,0.9);
      // Ventilation grilles
      this._box(ex+3,0.5,ez,2.5,0.8,2,0x444454,0.7,0.4);
    });
    // Underground passage lines (just surface markers)
    this._plane(cx-16,cz,1,32,0x1122cc,0.02); this._plane(cx,cz,32,1,0x1122cc,0.02);
    this._plane(cx+16,cz,1,32,0x1122cc,0.02);
  }

  // Botanical garden: greenhouse, exotic plants
  _botanical(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a3a12,0.016);
    // Main greenhouse dome
    const gMat=new THREE.MeshStandardMaterial({color:0x88ccaa,transparent:true,opacity:0.4,roughness:0.05,metalness:0.1});
    const gdome=new THREE.Mesh(new THREE.SphereGeometry(14,16,12,0,Math.PI*2,0,Math.PI*0.55),gMat); gdome.position.set(cx,0,cz); gdome.scale.y=0.65; this.scene.add(gdome);
    // Frame ribs
    const fMat=new THREE.MeshStandardMaterial({color:0x336644,roughness:0.5,metalness:0.3});
    for(let i=0;i<8;i++){ const a=i*Math.PI/4; const rib=new THREE.Mesh(new THREE.BoxGeometry(0.2,14,0.15),fMat); rib.position.set(cx,4.5,cz); rib.rotation.z=a*0.5; rib.rotation.y=a; this.scene.add(rib); }
    // Exotic trees inside
    for(let i=0;i<5;i++){ const tx=cx+(rng()-0.5)*18,tz=cz+(rng()-0.5)*18,th=4+rng()*5; this._tree(tx,tz,th,rng); }
    // Flower beds
    const flCols=[0xff4488,0xff8844,0xffcc44,0x44aaff,0xaa44ff,0xff4444];
    for(let i=0;i<10;i++){ const fx=cx+(rng()-0.5)*22,fz=cz+(rng()-0.5)*22,fr=1+rng()*2; const fbm=new THREE.MeshStandardMaterial({color:pick(flCols,rng),emissive:new THREE.Color(pick(flCols,rng)),emissiveIntensity:0.3,roughness:0.8}); const fb=new THREE.Mesh(new THREE.CylinderGeometry(fr,fr,0.4,8),fbm); fb.position.set(fx,0.2,fz); this.scene.add(fb); }
    // Winding paths
    this._plane(cx,cz,2,CFG.BLOCK*0.7,0x2a2418,0.018); this._plane(cx,cz,CFG.BLOCK*0.7,2,0x2a2418,0.018);
    // Side annex
    this._box(cx+20,0,cz-18,10,4,8,0x336644,0.6,0.2); this._box(cx+20,4,cz-18,10.5,0.3,8.5,0x22553a,0.6);
    this.phys.addBox(cx+20,cz-18,5.3,4.3);
  }

  // Night market: lanterns, dense stalls, festive
  _nightmarket(cx,cz,rng){
    const aCols=[0xff9944,0xffcc44,0xff6644,0x44cc88,0xff88bb,0xaaee44,0x44bbff,0xff4488];
    // Dense stall grid
    for(let r=-2;r<=2;r++) for(let s=-2;s<=2;s++){
      const x=cx+s*11+(rng()-0.5)*2,z=cz+r*11+(rng()-0.5)*2;
      const col=pick(aCols,rng);
      this._box(x,0,z,7,0.1,4.5,0xcc9966,0.85);
      this._box(x,2,z,7.5,0.2,5,col,0.4);
      [-2.8,2.8].forEach(dx=>[-1.8,1.8].forEach(dz=>this._cyl(x+dx,0,z+dz,0.1,2.1,0x886644,0.8)));
      // Food items on stall
      for(let f=0;f<3;f++) this._sphere(x+(rng()-0.5)*3,0.35,z+(rng()-0.5)*2,0.2+rng()*0.15,pick([0xff8844,0xffcc44,0xff4444,0x44cc44],rng),0.7);
    }
    // String lights
    for(let i=-20;i<=20;i+=5){ const lm=new THREE.Mesh(new THREE.SphereGeometry(0.18,6,4),new THREE.MeshStandardMaterial({color:pick([0xff8844,0xffcc44,0xff4488,0x44aaff],rng),emissive:new THREE.Color(0xff8844),emissiveIntensity:1.8})); lm.position.set(cx+i,4.5,cz); this.scene.add(lm); }
    for(let i=-20;i<=20;i+=5){ const lm=new THREE.Mesh(new THREE.SphereGeometry(0.18,6,4),new THREE.MeshStandardMaterial({color:pick([0xff8844,0xffcc44,0xff4488,0x44aaff],rng),emissive:new THREE.Color(0xffcc44),emissiveIntensity:1.8})); lm.position.set(cx,4.5,cz+i); this.scene.add(lm); }
    // Lanterns
    for(let i=0;i<12;i++){ const lx=cx+(rng()-0.5)*40,lz=cz+(rng()-0.5)*40; this._cyl(lx,0,lz,0.06,4,0x886644,0.8); this._sphere(lx,4.5,lz,0.55,pick([0xff4400,0xff2200,0xcc3300],rng),0.1); }
    const pl=new THREE.PointLight(0xffcc88,1.8,40,2); pl.position.set(cx,6,cz); this.scene.add(pl);
  }

  _globalProps(){
    const rng=this._rng,HALF=CFG.HALF;
    for(let col=0;col<=CFG.GRID;col++) for(let row=0;row<CFG.GRID;row++){ const zone=CITY[row]?.[Math.min(col,CFG.GRID-1)]; if(zone===Z.FOREST||zone===Z.MOUNTAIN) continue; const rx=-HALF+col*CFG.CELL,rz=-HALF+row*CFG.CELL+CFG.CELL/2; const lamCol=zone===Z.CLUB?0xff44cc:zone===Z.CHINATOWN?0xff4400:0xffe8a0; [-10,10].forEach(off=>this._streetLamp(rx+off,rz,lamCol)); }
    const hydMat=new THREE.MeshStandardMaterial({color:0xff2222,roughness:0.6,metalness:0.3});
    for(let i=0;i<30;i++){ const col=Math.floor(rng()*CFG.GRID),row=Math.floor(rng()*CFG.GRID); const rx=-HALF+col*CFG.CELL+(rng()-0.5)*10,rz=-HALF+row*CFG.CELL+CFG.CELL/2+(rng()-0.5)*CFG.CELL*0.6; const hyd=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.27,0.58,8),hydMat); hyd.position.set(rx,0.29,rz); this.scene.add(hyd); }
  }
  _boundary(){
    const HALF=CFG.HALF+6;
    [[HALF,0,5,HALF],[-HALF,0,5,HALF],[0,HALF,HALF,5],[0,-HALF,HALF,5]].forEach(([cx,cz,hw,hd])=>this.phys.addBox(cx,cz,hw,hd));
  }
}

// ══════════════════════════════════════
//  MINIMAP
// ══════════════════════════════════════
function drawMinimap(ctx, player, vehicles, npcs, police, collectibles) {
  const size=128, HALF=CFG.HALF, scale=size/(HALF*2);
  ctx.fillStyle='#0a0e16'; ctx.fillRect(0,0,size,size);
  const wx=p=>(p+HALF)*scale, wz=p=>(p+HALF)*scale;
  ctx.strokeStyle='#1a2540'; ctx.lineWidth=2;
  const CELL=CFG.CELL*scale;
  for(let i=0;i<=CFG.GRID;i++){ const off=i*CELL; ctx.beginPath(); ctx.moveTo(off,0); ctx.lineTo(off,size); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0,off); ctx.lineTo(size,off); ctx.stroke(); }
  for(const c of collectibles){ if(!c.alive)continue; ctx.fillStyle=c.def.id==='money'?'#ffd700':c.def.id==='health'?'#ff4444':'#00ccff'; ctx.fillRect(wx(c.pos.x)-1.5,wz(c.pos.z)-1.5,3,3); }
  ctx.fillStyle='#334466'; for(const v of vehicles){ if(v.occupied)continue; ctx.fillRect(wx(v.pos.x)-1.5,wz(v.pos.z)-1.5,3,3); }
  ctx.fillStyle='#ff3344'; for(const cop of police){ ctx.fillRect(wx(cop.pos.x)-2,wz(cop.pos.z)-2,4,4); }
  ctx.fillStyle='#aabbcc'; for(const npc of npcs){ ctx.fillRect(wx(npc.pos.x)-1,wz(npc.pos.z)-1,2,2); }
  const pp=player.worldPos; ctx.fillStyle='#5ef9ff'; ctx.beginPath(); ctx.arc(wx(pp.x),wz(pp.z),3.5,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='#9dd3ff44'; ctx.lineWidth=1; ctx.strokeRect(0,0,size,size);
}


// ══════════════════════════════════════
//  WEATHER SYSTEM
// ══════════════════════════════════════
const WEATHERS = [
  { id:'CLEAR',   label:'☀ Clear',    fog:[100,680], fogColor:0x0d1a2e,
    turb:6,  rayl:1.4,  mie:0.005, sunEl:72,
    ambCol:0x2a3a60, ambInt:0.45, hemiSky:0x5588cc, hemiGnd:0x112222, hemiInt:0.38, sunInt:1.4, sunCol:0xffe8c0 },
  { id:'CLOUDY',  label:'☁ Cloudy',   fog:[80,480],  fogColor:0x7a8899,
    turb:18, rayl:0.6,  mie:0.012, sunEl:62,
    ambCol:0x556677, ambInt:0.55, hemiSky:0x889aaa, hemiGnd:0x334455, hemiInt:0.50, sunInt:0.6, sunCol:0xddddcc },
  { id:'RAIN',    label:'🌧 Rain',     fog:[40,300],  fogColor:0x3a4a55,
    turb:22, rayl:0.4,  mie:0.018, sunEl:55,
    ambCol:0x223344, ambInt:0.60, hemiSky:0x445566, hemiGnd:0x223344, hemiInt:0.55, sunInt:0.3, sunCol:0xaabbcc },
  { id:'STORM',   label:'⛈ Storm',    fog:[20,180],  fogColor:0x1a2022,
    turb:30, rayl:0.2,  mie:0.030, sunEl:45,
    ambCol:0x111a22, ambInt:0.70, hemiSky:0x223344, hemiGnd:0x111111, hemiInt:0.60, sunInt:0.1, sunCol:0x889aaa },
  { id:'FOG',     label:'🌫 Fog',      fog:[8,120],   fogColor:0xaabbcc,
    turb:25, rayl:1.0,  mie:0.040, sunEl:65,
    ambCol:0x8899aa, ambInt:0.70, hemiSky:0xaabbcc, hemiGnd:0x778899, hemiInt:0.65, sunInt:0.5, sunCol:0xccddee },
  { id:'SNOW',    label:'❄ Snow',     fog:[50,350],  fogColor:0xc0ccdd,
    turb:14, rayl:0.8,  mie:0.008, sunEl:30,
    ambCol:0x8899cc, ambInt:0.55, hemiSky:0xcce0ff, hemiGnd:0x889aaa, hemiInt:0.60, sunInt:0.9, sunCol:0xe8eeff },
];

class WeatherSystem {
  constructor(scene, skyMesh, ambLight, hemiLight, sunLight) {
    this.scene   = scene;
    this.sky     = skyMesh;
    this.amb     = ambLight;
    this.hemi    = hemiLight;
    this.sun     = sunLight;
    this._idx    = 0;            // current weather index
    this._t      = 0;            // transition progress 0→1
    this._prev   = WEATHERS[0];
    this._next   = WEATHERS[0];
    this._transitioning = false;
    this._lightTimer = 0;        // lightning countdown
    this._lightFlash = 0;        // flash brightness
    this._precipTime = 0;

    // ── Rain particles ──────────────────────────────────────
    const RDROP = 3000;
    const rPos = new Float32Array(RDROP * 3);
    for (let i = 0; i < RDROP; i++) {
      rPos[i*3]   = (Math.random()-0.5)*320;
      rPos[i*3+1] = Math.random()*120;
      rPos[i*3+2] = (Math.random()-0.5)*320;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    const rMat = new THREE.PointsMaterial({ color:0x88bbdd, size:0.18, transparent:true, opacity:0.55, depthWrite:false });
    this.rain = new THREE.Points(rGeo, rMat);
    this.rain.visible = false;
    scene.add(this.rain);
    this._rainPos = rPos;

    // ── Snow particles ──────────────────────────────────────
    const SNOW = 2000;
    const sPos = new Float32Array(SNOW * 3);
    for (let i = 0; i < SNOW; i++) {
      sPos[i*3]   = (Math.random()-0.5)*320;
      sPos[i*3+1] = Math.random()*120;
      sPos[i*3+2] = (Math.random()-0.5)*320;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({ color:0xddeeff, size:0.35, transparent:true, opacity:0.75, depthWrite:false });
    this.snow = new THREE.Points(sGeo, sMat);
    this.snow.visible = false;
    scene.add(this.snow);
    this._snowPos = sPos;

    // Apply initial weather immediately
    this._applyImmediate(WEATHERS[0]);
  }

  // Cycle to next weather (called by 'g' key press)
  cycle() {
    this._idx = (this._idx + 1) % WEATHERS.length;
    this._prev = this._next;
    this._next = WEATHERS[this._idx];
    this._t = 0;
    this._transitioning = true;
  }

  get label() { return this._next.label; }

  _applyImmediate(w) {
    this.scene.fog.color.setHex(w.fogColor);
    this.scene.fog.near = w.fog[0];
    this.scene.fog.far  = w.fog[1];
    if (this.amb)  { this.amb.color.setHex(w.ambCol);     this.amb.intensity  = w.ambInt; }
    if (this.hemi) { this.hemi.color.setHex(w.hemiSky);   this.hemi.groundColor.setHex(w.hemiGnd); this.hemi.intensity = w.hemiInt; }
    if (this.sun)  { this.sun.color.setHex(w.sunCol);     this.sun.intensity  = w.sunInt; }
    if (this.sky) {
      const u = this.sky.material.uniforms;
      u.turbidity.value    = w.turb;
      u.rayleigh.value     = w.rayl;
      u.mieCoefficient.value = w.mie;
      const dir = new THREE.Vector3();
      dir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(w.sunEl), THREE.MathUtils.degToRad(185));
      u.sunPosition.value.copy(dir);
    }
    this.rain.visible = (w.id === 'RAIN' || w.id === 'STORM');
    this.snow.visible = (w.id === 'SNOW');
  }

  _lerpWeather(a, b, t) {
    const lerp  = (x,y,f) => x + (y-x)*f;
    const lerpC = (ca, cb, f) => { const r=new THREE.Color(ca); return r.lerp(new THREE.Color(cb), f); };

    this.scene.fog.color.copy(lerpC(a.fogColor, b.fogColor, t));
    this.scene.fog.near = lerp(a.fog[0], b.fog[0], t);
    this.scene.fog.far  = lerp(a.fog[1], b.fog[1], t);

    if (this.amb) {
      this.amb.color.copy(lerpC(a.ambCol, b.ambCol, t));
      this.amb.intensity = lerp(a.ambInt, b.ambInt, t);
    }
    if (this.hemi) {
      this.hemi.color.copy(lerpC(a.hemiSky, b.hemiSky, t));
      this.hemi.groundColor.copy(lerpC(a.hemiGnd, b.hemiGnd, t));
      this.hemi.intensity = lerp(a.hemiInt, b.hemiInt, t);
    }
    if (this.sun) {
      this.sun.color.copy(lerpC(a.sunCol, b.sunCol, t));
      this.sun.intensity = lerp(a.sunInt, b.sunInt, t);
    }
    if (this.sky) {
      const u = this.sky.material.uniforms;
      u.turbidity.value      = lerp(a.turb, b.turb, t);
      u.rayleigh.value       = lerp(a.rayl, b.rayl, t);
      u.mieCoefficient.value = lerp(a.mie,  b.mie,  t);
      const dirA = new THREE.Vector3(), dirB = new THREE.Vector3(), dirC = new THREE.Vector3();
      dirA.setFromSphericalCoords(1, THREE.MathUtils.degToRad(a.sunEl), THREE.MathUtils.degToRad(185));
      dirB.setFromSphericalCoords(1, THREE.MathUtils.degToRad(b.sunEl), THREE.MathUtils.degToRad(185));
      dirC.lerpVectors(dirA, dirB, t);
      u.sunPosition.value.copy(dirC);
    }
    // Show particles when target weather has them (fade in after 50% transition)
    this.rain.visible = ((b.id === 'RAIN' || b.id === 'STORM') && t > 0.5) ||
                        ((a.id === 'RAIN' || a.id === 'STORM') && t < 0.5);
    this.snow.visible = (b.id === 'SNOW' && t > 0.5) || (a.id === 'SNOW' && t < 0.5);
    // Particle opacity fade
    this.rain.material.opacity = (b.id === 'RAIN' || b.id === 'STORM') ? Math.min(t*2, 0.55) : Math.max((1-t)*2*0.55, 0);
    this.snow.material.opacity = (b.id === 'SNOW') ? Math.min(t*2, 0.75) : Math.max((1-t)*2*0.75, 0);
  }

  update(dt, playerPos) {
    // Transition
    if (this._transitioning) {
      this._t = Math.min(this._t + dt * 0.4, 1); // ~2.5s transition
      this._lerpWeather(this._prev, this._next, this._t);
      if (this._t >= 1) { this._transitioning = false; }
    }

    const cur = this._next;

    // ── Rain particle update ────────────────────────────────
    if (this.rain.visible) {
      const pos = this._rainPos;
      const cx = playerPos ? playerPos.x : 0;
      const cz = playerPos ? playerPos.z : 0;
      for (let i = 0; i < pos.length / 3; i++) {
        pos[i*3+1] -= (cur.id === 'STORM' ? 48 : 32) * dt;
        if (pos[i*3+1] < -2) {
          pos[i*3]   = cx + (Math.random()-0.5)*320;
          pos[i*3+1] = 105 + Math.random()*20;
          pos[i*3+2] = cz + (Math.random()-0.5)*320;
        }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      // Drift rain sideways in storm
      if (cur.id === 'STORM') {
        this.rain.position.x = Math.sin(this._precipTime * 0.7) * 2;
        this.rain.position.z = Math.cos(this._precipTime * 0.5) * 1.5;
      } else {
        this.rain.position.set(0,0,0);
      }
    }

    // ── Snow particle update ────────────────────────────────
    if (this.snow.visible) {
      const pos = this._snowPos;
      const cx = playerPos ? playerPos.x : 0;
      const cz = playerPos ? playerPos.z : 0;
      for (let i = 0; i < pos.length / 3; i++) {
        pos[i*3+1] -= 5 * dt;
        pos[i*3]   += Math.sin(this._precipTime * 1.3 + i * 0.1) * 0.8 * dt;
        if (pos[i*3+1] < -2) {
          pos[i*3]   = cx + (Math.random()-0.5)*320;
          pos[i*3+1] = 105 + Math.random()*20;
          pos[i*3+2] = cz + (Math.random()-0.5)*320;
        }
      }
      this.snow.geometry.attributes.position.needsUpdate = true;
    }

    this._precipTime += dt;

    // ── Lightning flash (STORM only) ────────────────────────
    if (cur.id === 'STORM') {
      this._lightTimer -= dt;
      if (this._lightFlash > 0) {
        this._lightFlash = Math.max(0, this._lightFlash - dt * 6);
        if (this.amb) this.amb.intensity = cur.ambInt + this._lightFlash * 2.5;
      }
      if (this._lightTimer <= 0) {
        // Trigger a flash
        this._lightFlash = 1.0;
        this._lightTimer = 2 + Math.random() * 5; // next flash in 2–7s
        // Audio: thunder (if audio system available)
        if (window._gameAudio) window._gameAudio.beep(55, 0.18, 0.9);
      }
    } else {
      this._lightFlash = 0;
    }
  }

  dispose() {
    this.scene.remove(this.rain); this.rain.geometry.dispose(); this.rain.material.dispose();
    this.scene.remove(this.snow); this.snow.geometry.dispose(); this.snow.material.dispose();
  }
}

// ══════════════════════════════════════
//  MAIN GAME
// ══════════════════════════════════════
class Game {
  constructor(container, onHUD, onMM, onWin, onWasted) {
    this.container=container; this.onHUD=onHUD; this.onMM=onMM; this.onWin=onWin; this.onWasted=onWasted;
    this._running=false; this._raf=null; this._lastT=0;
    this._initRenderer(); this._initScene(); this._initPost(); this._initGame();
  }
  _initRenderer(){
    this.renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
    const w=this.container.clientWidth||window.innerWidth, h=this.container.clientHeight||window.innerHeight;
    this.renderer.setSize(w,h);
    this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure=0.85;
    this.container.appendChild(this.renderer.domElement);
    this.camera=new THREE.PerspectiveCamera(70,w/h,0.1,2000); this.camera.position.set(0,20,-30);
    this._onResize=()=>{
      const w=this.container.clientWidth||window.innerWidth, h=this.container.clientHeight||window.innerHeight;
      this.camera.aspect=w/h; this.camera.updateProjectionMatrix(); this.renderer.setSize(w,h); this.composer.setSize(w,h);
      if(this.fxaaPass) this.fxaaPass.material.uniforms['resolution'].value.set(1/w,1/h);
    };
    window.addEventListener('resize',this._onResize);
  }
  _initScene(){
    this.scene=new THREE.Scene();
    this.scene.fog=new THREE.Fog(0x0d1a2e,100,680);
  }
  _initPost(){
    const w=this.container.clientWidth||window.innerWidth, h=this.container.clientHeight||window.innerHeight;
    this.composer=new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    const bloom=new UnrealBloomPass(new THREE.Vector2(w,h),0.5,0.45,0.78);
    this.composer.addPass(bloom);
    this.fxaaPass=new ShaderPass(FXAAShader);
    this.fxaaPass.material.uniforms['resolution'].value.set(1/w,1/h);
    this.composer.addPass(this.fxaaPass);
  }
  _initGame(){
    this.audio=new AudioSystem(); this.audio.init();
    this.input=new InputManager(this.container);
    this.physics=new PhysicsEngine();
    this.world=new WorldBuilder(this.scene,this.physics); this.world.build();
    this.player=new Player(this.scene,this.physics);
    this.vehicles=[];
    const R=CFG.HALF-10;
    for(let i=0;i<90;i++){ const x=(Math.random()*2-1)*R,z=(Math.random()*2-1)*R; const v=new Vehicle(this.scene,this.physics,null,null,false,x,z); v.angle=Math.floor(Math.random()*4)*(Math.PI/2); v.mesh.rotation.y=v.angle; this.vehicles.push(v); }
    this.npcs=[];
    for(let i=0;i<45;i++) this.npcs.push(new NPC(this.scene,this.physics));
    this.collectibles=[];
    const R2=CFG.HALF-12;
    for(let i=0;i<28;i++){ const t=CTYPES[Math.floor(Math.random()*CTYPES.length)]; this.collectibles.push(new Collectible(this.scene,t,(Math.random()*2-1)*R2,(Math.random()*2-1)*R2)); }
    this.police=new PoliceSystem(this.scene,this.physics,this.audio);
    this.gameCamera=new GameCamera(this.camera); this.gameCamera.snap(this.player);
    this.engineNode=null;
    // Weather system — needs lights built by WorldBuilder._lighting()
    this.weather=new WeatherSystem(this.scene, this.world._skyMesh, this.world._ambLight, this.world._hemiLight, this.world._sunLight);
    window._gameAudio=this.audio;
    this.input.onMouseMove=(dx,dy)=>this.gameCamera.applyMouseDelta(dx,dy);
    // minimap canvas
    this.mmCanvas=document.createElement('canvas'); this.mmCanvas.width=128; this.mmCanvas.height=128; this.mmCtx=this.mmCanvas.getContext('2d');
  }
  start(){ this._running=true; this._lastT=performance.now(); this._loop(); }
  stop(){ this._running=false; if(this._raf){cancelAnimationFrame(this._raf);this._raf=null;} }
  dispose(){
    this.stop(); this.weather.dispose(); this.input.dispose(); this.police.dispose();
    this.collectibles.forEach(c=>c.dispose()); this.npcs.forEach(n=>n.dispose()); this.vehicles.forEach(v=>v.dispose()); this.player.dispose();
    window.removeEventListener('resize',this._onResize); this.container.removeChild(this.renderer.domElement); this.renderer.dispose();
  }
  _loop(){
    if(!this._running) return;
    this._raf=requestAnimationFrame(t=>{ const dt=Math.min((t-this._lastT)/1000,0.05); this._lastT=t; this._update(dt); this.composer.render(); drawMinimap(this.mmCtx,this.player,this.vehicles,this.npcs,this.police.cops,this.collectibles); this.onHUD(this._hudState()); this.onMM(this.mmCanvas); this._loop(); });
  }
  _update(dt){
    const inp=this.input, pl=this.player;
    if(inp.justPressed('f')){
      if(pl.inVehicle){ if(this.engineNode){this.audio.driveEngine(this.engineNode,0,false);this.engineNode=null;} pl.exitVehicle(); this.gameCamera.snap(pl); }
      else{ const nearV=this._nearV(pl.pos,5); if(nearV){ nearV.occupied=true; nearV.driver=pl; pl.enterVehicle(nearV); this.engineNode=this.audio.createEngine(); this.gameCamera.snap(pl); } }
    }
    if(!pl.inVehicle) pl.update(inp,dt,this.gameCamera.yaw);
    if(pl.inVehicle&&pl.vehicle){
      const v=pl.vehicle; v.driveUpdate(inp,dt); pl.pos.copy(v.pos);
      if(this.engineNode) this.audio.driveEngine(this.engineNode,v.speed,true);
      if(inp.justPressed('h')) this.audio.beep(420,0.4,0.22);
      for(const npc of this.npcs){ const dx=npc.pos.x-v.pos.x,dz=npc.pos.z-v.pos.z; if(dx*dx+dz*dz<4&&Math.abs(v.speed)>5){pl.gainWanted(1);break;} }
    }
    const pp=pl.worldPos;
    for(const npc of this.npcs) npc.update(pp,dt);
    this.police.update(pl,dt);
    for(const c of this.collectibles){
      c.update(dt); const r=c.checkCollect(pp);
      if(r){ if(r.id==='money'){pl.addMoney(r.value);this.audio.beep(660,0.12);} else if(r.id==='health'){pl.health=Math.min(100,pl.health+r.value);this.audio.beep(880,0.12);} else if(r.id==='star'){pl.addMoney(r.value);this.audio.beep(1100,0.15);} }
    }
    this.gameCamera.update(pl,dt);
    // Weather: cycle with G key
    if(inp.justPressed('g')) this.weather.cycle();
    this.weather.update(dt, pl.worldPos);
    if(pl.money>=CFG.WIN_MONEY){this.stop();this.onWin();}
    if(pl.health<=0){this.stop();this.onWasted();}
    this.input.flush();
  }
  _nearV(pos,maxDist){ let best=null,bestD=maxDist*maxDist; for(const v of this.vehicles){ if(v.occupied)continue; const dx=v.pos.x-pos.x,dz=v.pos.z-pos.z,d2=dx*dx+dz*dz; if(d2<bestD){bestD=d2;best=v;} } return best; }
  _hudState(){ const pl=this.player; return{health:Math.round(pl.health),money:pl.money,wanted:pl.wanted,speed:pl.inVehicle?Math.round(Math.abs(pl.vehicle.speed)):0,inVehicle:pl.inVehicle,weather:this.weather.label}; }
}


export { Game };
