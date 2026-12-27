/* Floor Plan Studio — walk3d. WebGL walkthrough (SketchUp-style Orbit + Walk) built from the plan.
   Classic script: shares the global scope with the other src/*.js files. Three.js is loaded lazily from
   vendor/three-walk.js (or the copy embedded by tools/build.mjs) the first time the view opens.
   Units: 1 scene unit = 1 foot. x = column direction, z = row direction, y = up. */

var W3D = { open:false, mode:'orbit', T:null, renderer:null, scene:null, camera:null, orbit:null, raf:0, clock:null,
  root:null, roof:null, sun:null, blockers:[], stairCells:{}, slabCells:{},
  pos:{x:0,z:0}, yaw:0, pitch:0, floorY:0, eyeY:0, keys:{}, joy:{x:0,y:0}, showRoof:false, shadows:true, built:false };
var W3D_EYE=5.5, W3D_RADIUS=0.9, W3D_WALK=4.5, W3D_RUN=9, W3D_STEP=1.25, W3D_DROP=3, W3D_SLAB_T=0.45;

// ---- loading three (#walk3d) ----
function loadThree(cb){
  if(window.FPSThree){ cb(window.FPSThree); return; }
  if(loadThree._q){ loadThree._q.push(cb); return; }
  loadThree._q=[cb];
  var s=document.createElement('script'), emb=document.getElementById('fps-three-b64');
  function done(ok){ var q=loadThree._q||[]; loadThree._q=null; q.forEach(function(f){ f(ok?window.FPSThree:null); }); }
  s.onload=function(){ done(!!window.FPSThree); }; s.onerror=function(){ done(false); };
  if(emb){ try{ var bin=atob(emb.textContent.trim()), u=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    s.src=URL.createObjectURL(new Blob([u],{type:'text/javascript'})); }catch(e){ done(false); return; } }
  else s.src='vendor/three-walk.js';
  document.head.appendChild(s);
}
// Probe once and release the context: browsers cap live WebGL contexts and evict the oldest (ours).
var _webglOk=null;
function webglOk(){
  if(_webglOk!==null) return _webglOk;
  try{ var c=document.createElement('canvas'), gl=c.getContext('webgl2')||c.getContext('webgl'); _webglOk=!!gl;
    var lose=gl&&gl.getExtension('WEBGL_lose_context'); if(lose) lose.loseContext(); }catch(e){ _webglOk=false; }
  return _webglOk;
}
// narrower cells need a narrower visitor, or doorways become impassable
function w3dRadius(){ return Math.min(W3D_RADIUS, ftPerCell*0.3); }

// ---- plan -> world helpers ----
function w3dPx(px,py){ var f=ftPerCell; return {x:(px-GX)/CS*f, z:(py-GY)/CS*f}; }
function w3dWallH(k){ return isCompoundLook(k)?(SITE.compoundH||5):SLAB_FT; }
function w3dRoomAt(){ var map={}; (computeRooms()||[]).forEach(function(rm){ rm.cells.forEach(function(q){ map[q[0]+':'+q[1]]=rm; }); }); return map; }
function w3dStairInfo(){
  var out={}; try{
    var rep=stairDesignReport(); (rep.all||[]).forEach(function(o){ out[o.c+':'+o.r]={dir:o.dir|0, z0:o.z0||0, z1:(o.z1==null?o.z0:o.z1)||0, landing:!!o.landing}; });
  }catch(e){}
  stairs.forEach(function(dir,k){ if(!out[k]) out[k]={dir:dir|0, z0:0, z1:0, landing:false, loose:true}; });
  return out;
}
// height of the walking surface in a stair cell at (fx,fz) = fractional position inside the cell
function w3dStairY(st, fx, fz){
  var t=st.dir===0?1-fz:st.dir===1?fx:st.dir===2?fz:1-fx;
  return (st.z0+(st.z1-st.z0)*Math.max(0,Math.min(1,t)))*SLAB_FT;
}

// ---- scene ----
function w3dBuild(){
  var T=W3D.T, f=ftPerCell, H=SLAB_FT;
  if(W3D.root){ W3D.scene.remove(W3D.root); W3D.root.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); }
  var root=new T.Group(); W3D.root=root; W3D.blockers=[];
  var buckets={}; // material key -> [geometries]
  function add(key, g){ (buckets[key]=buckets[key]||[]).push(g); }
  function box(key,x0,y0,z0,x1,y1,z1){ if(y1-y0<=0.001) return; var g=new T.BoxGeometry(Math.max(0.02,Math.abs(x1-x0)), y1-y0, Math.max(0.02,Math.abs(z1-z0)));
    g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); add(key,g); }
  var MAT={
    wall:new T.MeshStandardMaterial({color:0xf1ede4, roughness:0.92}),
    compound:new T.MeshStandardMaterial({color:0xb9b3a3, roughness:0.95}),
    slab:new T.MeshStandardMaterial({color:0xdedad2, roughness:0.9}),
    lintel:new T.MeshStandardMaterial({color:0xe7e2d7, roughness:0.9}),
    glass:new T.MeshPhysicalMaterial({color:0xbfdcef, transparent:true, opacity:0.28, roughness:0.05, metalness:0, depthWrite:false}),
    frame:new T.MeshStandardMaterial({color:0x6d5a45, roughness:0.7}),
    door:new T.MeshStandardMaterial({color:0x8a6a4a, roughness:0.6}),
    stair:new T.MeshStandardMaterial({color:0xcfc8bb, roughness:0.85}),
    loft:new T.MeshStandardMaterial({color:0xd7d1c4, roughness:0.9}),
    ground:new T.MeshStandardMaterial({color:0x8fa874, roughness:1}),
    paving:new T.MeshStandardMaterial({color:0xc9c2b4, roughness:1})
  };
  var floorMats={};
  function floorMat(col){ if(!floorMats[col]) floorMats[col]=new T.MeshStandardMaterial({color:new T.Color(col), roughness:0.85}); return 'floor:'+col; }

  // walls, split around openings
  walls.forEach(function(k){
    var a=k.split(':'), t=a[0], c=+a[1], r=+a[2], th=wallThkIn(k)/12/2, h=w3dWallH(k), comp=isCompoundLook(k);
    var x0,z0,x1,z1; if(t==='h'){ x0=c*f; x1=(c+1)*f; z0=r*f-th; z1=r*f+th; } else { x0=c*f-th; x1=c*f+th; z0=r*f; z1=(r+1)*f; }
    var key=comp?'compound':'wall';
    // fill the corner notch where only a perpendicular wall meets this end
    function cornerAt(i,j){ var same=t==='h'?[kH(i-1,j),kH(i,j)]:[kV(i,j-1),kV(i,j)], cross=t==='h'?[kV(i,j-1),kV(i,j)]:[kH(i-1,j),kH(i,j)];
      return same.filter(function(e){ return walls.has(e); }).length===1 && cross.some(function(e){ return walls.has(e); }); }
    if(!doors.has(k)&&!windows.has(k)){
      if(t==='h'){ if(cornerAt(c,r)) x0-=th; if(cornerAt(c+1,r)) x1+=th; }
      else { if(cornerAt(c,r)) z0-=th; if(cornerAt(c,r+1)) z1+=th; }
    }
    if(doors.has(k)){
      if(!comp) box('lintel',x0,7,z0,x1,h,z1);
      // open leaf at 90° about the hinge, using the 2D swing geometry
      var v=doors.get(k), gm=geom(t,c,r,v.s), Hh=w3dPx(gm.Hh[0],gm.Hh[1]), To=w3dPx(gm.To[0],gm.To[1]);
      var len=Math.hypot(To.x-Hh.x,To.z-Hh.z), lt=0.13, dh=comp?Math.min(h,5):7;
      var g=new T.BoxGeometry(len, dh-0.05, lt); g.translate(len/2,(dh-0.05)/2,0);
      g.rotateY(-Math.atan2(To.z-Hh.z, To.x-Hh.x)); g.translate(Hh.x,0,Hh.z); add('door',g);
      return;
    }
    W3D.blockers.push({x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1),h:h,k:k});
    if(windows.has(k)){
      var ty=windows.get(k), nm=(typeof WIN_NOM!=='undefined'&&WIN_NOM[winType(ty)])||[4,3], sill=nm[1], head=Math.min(h-0.3,sill+nm[0]);
      box(key,x0,0,z0,x1,sill,z1); box('lintel',x0,head,z0,x1,h,z1);
      var gt=0.04; if(t==='h') box('glass',x0+0.1,sill,r*f-gt,x1-0.1,head,r*f+gt); else box('glass',c*f-gt,sill,z0+0.1,c*f+gt,head,z1-0.1);
      // frame
      var ft=0.12; if(t==='h'){ box('frame',x0,sill,z0,x0+ft,head,z1); box('frame',x1-ft,sill,z0,x1,head,z1); } else { box('frame',x0,sill,z0,x1,head,z0+ft); box('frame',x0,sill,z1-ft,x1,head,z1); }
      return;
    }
    box(key,x0,0,z0,x1,h,z1);
  });

  // floors by room colour; open ground elsewhere
  var roomAt=w3dRoomAt(), st=w3dStairInfo(); W3D.stairCells=st; W3D.slabCells={};
  var cover=slabCoverSet(null); // same roof as the 2D views, including slab fills
  for(var r=0;r<ROWS;r++) for(var c=0;c<COLS;c++){
    var k=c+':'+r, rm=roomAt[k], key;
    if(rm && !isYardRoom(rm)) key=floorMat(TYPECOL[rm.type]||TYPECOL.other||'#eef0f2');
    else key=inBuilding(c,r)?'paving':'ground';
    box(key,c*f,-0.25,r*f,(c+1)*f,0,(r+1)*f);
    if(cover[k] && (!st[k] || (slabFill&&slabFill.has(k)))) W3D.slabCells[k]=1;
  }
  // roof slab (own mesh so Orbit can hide it)
  var slabG=[]; Object.keys(W3D.slabCells).forEach(function(k){ var a=k.split(':'), c=+a[0], r=+a[1]; var g=new T.BoxGeometry(f,W3D_SLAB_T,f); g.translate(c*f+f/2,H-W3D_SLAB_T/2,r*f+f/2); slabG.push(g); });
  // lofts at lintel level
  lofts.forEach(function(k){ var a=k.split(':'), c=+a[0], r=+a[1]; box('loft',c*f,(SITE.wallLo||7),r*f,(c+1)*f,(SITE.wallLo||7)+(SITE.loftSlab||0.5),(r+1)*f); });
  // stairs: solid steps under each cell's walking surface
  Object.keys(st).forEach(function(k){
    var s=st[k], a=k.split(':'), c=+a[0], r=+a[1], n=s.landing||s.z1===s.z0?1:Math.max(1,Math.round((s.z1-s.z0)*SLAB_FT*12/7));
    for(var i=0;i<n;i++){
      var t0=i/n, t1=(i+1)/n, yTop=(s.landing||n===1&&s.z1===s.z0)?s.z1*SLAB_FT:(s.z0+(s.z1-s.z0)*t1)*SLAB_FT;
      var bx0,bx1,bz0,bz1; // slice of the cell along the climb direction
      if(s.dir===1){ bx0=c*f+t0*f; bx1=c*f+t1*f; bz0=r*f; bz1=(r+1)*f; }
      else if(s.dir===3){ bx0=(c+1)*f-t1*f; bx1=(c+1)*f-t0*f; bz0=r*f; bz1=(r+1)*f; }
      else if(s.dir===2){ bz0=r*f+t0*f; bz1=r*f+t1*f; bx0=c*f; bx1=(c+1)*f; }
      else { bz0=(r+1)*f-t1*f; bz1=(r+1)*f-t0*f; bx0=c*f; bx1=(c+1)*f; }
      box('stair',bx0,0,bz0,bx1,Math.max(0.05,yTop),bz1);
    }
  });

  Object.keys(buckets).forEach(function(key){
    var m=key.indexOf('floor:')===0?floorMats[key.slice(6)]:MAT[key];
    var mesh=new T.Mesh(T.mergeGeometries(buckets[key],false), m);
    mesh.castShadow=key!=='glass'&&key.indexOf('floor:')!==0&&key!=='ground'&&key!=='paving'; mesh.receiveShadow=key!=='glass';
    mesh.name='w3d-'+key; root.add(mesh);
    buckets[key].forEach(function(g){ g.dispose(); });
  });
  if(slabG.length){ var sm=new T.Mesh(T.mergeGeometries(slabG,false), MAT.slab); sm.castShadow=sm.receiveShadow=true; sm.name='w3d-roof'; root.add(sm); W3D.roof=sm; slabG.forEach(function(g){ g.dispose(); }); } else W3D.roof=null;
  // a wide ground plane beyond the plot
  var gp=new T.Mesh(new T.PlaneGeometry(600,600), new T.MeshStandardMaterial({color:0x9db384, roughness:1})); gp.rotation.x=-Math.PI/2; gp.position.set(COLS*f/2,-0.26,ROWS*f/2); gp.receiveShadow=true; gp.name='w3d-earth'; root.add(gp);
  W3D.scene.add(root);
  w3dApplyRoof(); w3dPlaceSun();
  W3D.built=true;
}

// sun from the app's solar position, rotated to the plan's north
function w3dPlaceSun(){
  var T=W3D.T, f=ftPerCell, cx=COLS*f/2, cz=ROWS*f/2, sol={az:135,alt:45,up:true};
  try{ sol=currentSolar(); }catch(e){}
  var N={S:[0,-1],E:[1,0],N:[0,1],W:[-1,0]}[mainFace]||[0,-1], E=[-N[1],N[0]];
  var az=sol.az*Math.PI/180, alt=Math.max(8,sol.up?sol.alt:20)*Math.PI/180, D=120;
  var hx=N[0]*Math.cos(az)+E[0]*Math.sin(az), hz=N[1]*Math.cos(az)+E[1]*Math.sin(az);
  var s=W3D.sun; s.position.set(cx+hx*Math.cos(alt)*D, Math.sin(alt)*D, cz+hz*Math.cos(alt)*D); s.target.position.set(cx,0,cz); s.target.updateMatrixWorld();
  var sc=s.shadow.camera, ext=Math.max(COLS,ROWS)*f*0.62; sc.left=-ext; sc.right=ext; sc.top=ext; sc.bottom=-ext; sc.near=1; sc.far=D*2.2; sc.updateProjectionMatrix();
  s.intensity=sol.up?2.4:0.6;
}
function w3dApplyRoof(){ if(W3D.roof) W3D.roof.visible=(W3D.mode==='walk')||W3D.showRoof; }

// ---- walking ----
function w3dCellAt(x,z){ var f=ftPerCell; return {c:Math.floor(x/f), r:Math.floor(z/f), fx:(x/f)-Math.floor(x/f), fz:(z/f)-Math.floor(z/f)}; }
// walking surface under (x,z) for someone currently standing at height curY
function w3dFloorAt(x,z,curY){
  var q=w3dCellAt(x,z), k=q.c+':'+q.r, s=W3D.stairCells[k];
  if(s && !s.loose) return w3dStairY(s,q.fx,q.fz);
  if(curY>SLAB_FT-W3D_STEP-0.01 && W3D.slabCells[k]) return SLAB_FT;
  return 0;
}
function w3dBlocked(x,z,feetY){
  var R=w3dRadius(), f=ftPerCell;
  if(x<R*0.5||z<R*0.5||x>COLS*f-R*0.5||z>ROWS*f-R*0.5) return true;
  for(var i=0;i<W3D.blockers.length;i++){ var b=W3D.blockers[i];
    if(feetY>=b.h-W3D_STEP) continue; // top is within one step: you can step onto it (stairs arriving at the slab, terrace)
    if(x>b.x0-R&&x<b.x1+R&&z>b.z0-R&&z<b.z1+R) return true; }
  return false;
}
// one movement step; fwd/right in -1..1, dt in seconds. Returns true if the player moved.
function w3dMove(fwd,right,dt,run){
  var sp=(run?W3D_RUN:W3D_WALK)*dt, sy=Math.sin(W3D.yaw), cy=Math.cos(W3D.yaw);
  // yaw 0 looks along -z (up the plan)
  var dx=(-sy*fwd+cy*right)*sp, dz=(-cy*fwd-sy*right)*sp, moved=false, p=W3D.pos;
  function tryTo(nx,nz){ var ny=w3dFloorAt(nx,nz,W3D.floorY); if(ny-W3D.floorY>W3D_STEP) return false; if(W3D.floorY-ny>W3D_DROP) return false; /* no walking off the terrace */ if(w3dBlocked(nx,nz,Math.min(ny,W3D.floorY))) return false; p.x=nx; p.z=nz; W3D.floorY=ny; return true; }
  // sub-steps keep collisions tight at run speed
  var n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/0.25));
  for(var i=0;i<n;i++){ if(dx&&tryTo(p.x+dx/n,p.z)) moved=true; if(dz&&tryTo(p.x,p.z+dz/n)) moved=true; }
  return moved;
}
function w3dStartPos(){
  // stand in the largest living room (else the largest labelled room), on its middle cell, facing the longest clear view
  var f=ftPerCell, rooms=(computeRooms()||[]).filter(function(r){ return r.label&&!isYardRoom(r)&&!isPorchRoom(r); });
  rooms.sort(function(a,b){ return (b.type==='living')-(a.type==='living') || b.cells.length-a.cells.length; });
  var rm=rooms[0], x=COLS*f/2, z=ROWS*f/2;
  if(rm){ var cx=0,cz=0; rm.cells.forEach(function(q){ cx+=q[0]; cz+=q[1]; }); cx/=rm.cells.length; cz/=rm.cells.length;
    var best=rm.cells.slice().sort(function(a,b){ return Math.hypot(a[0]-cx,a[1]-cz)-Math.hypot(b[0]-cx,b[1]-cz); })[0]; x=(best[0]+0.5)*f; z=(best[1]+0.5)*f; }
  W3D.pos={x:x,z:z}; W3D.floorY=w3dFloorAt(x,z,0); W3D.pitch=0;
  var yaws=[0,Math.PI/2,Math.PI,-Math.PI/2], bestYaw=0, bestD=-1;
  yaws.forEach(function(y){ var d=0; while(d<60&&!w3dBlocked(x-Math.sin(y)*d,z-Math.cos(y)*d,0)) d+=0.5; if(d>bestD){ bestD=d; bestYaw=y; } });
  W3D.yaw=bestYaw; W3D.eyeY=W3D.floorY+W3D_EYE;
}
function w3dUpdateWalk(dt){
  var k=W3D.keys, fwd=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+(-W3D.joy.y), right=(k.KeyD?1:0)-(k.KeyA?1:0)+W3D.joy.x;
  if(k.ArrowLeft) W3D.yaw+=1.8*dt; if(k.ArrowRight) W3D.yaw-=1.8*dt;
  fwd=Math.max(-1,Math.min(1,fwd)); right=Math.max(-1,Math.min(1,right));
  if(fwd||right) w3dMove(fwd,right,dt,k.ShiftLeft||k.ShiftRight);
  var target=W3D.floorY+W3D_EYE; W3D.eyeY+=(target-W3D.eyeY)*Math.min(1,dt*(target<W3D.eyeY-2?3:10)); // ease steps, slower falls
  var cam=W3D.camera; cam.position.set(W3D.pos.x,W3D.eyeY,W3D.pos.z);
  cam.rotation.set(W3D.pitch,W3D.yaw,0,'YXZ');
  var hud=document.getElementById('w3dPos'); if(hud){ var q=w3dCellAt(W3D.pos.x,W3D.pos.z), rm=w3dRoomAt()[q.c+':'+q.r]; hud.textContent=(rm&&rm.label?rm.label:'Outside')+(W3D.floorY>SLAB_FT-0.5?' · terrace':(W3D.floorY>0.3?' · on stairs':'')); }
}

// ---- UI ----
function w3dEnsureDom(){
  if(document.getElementById('w3d')) return;
  var d=document.createElement('div'); d.id='w3d'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','3D walkthrough');
  d.innerHTML='<canvas id="w3dCanvas" tabindex="0" aria-label="3D view. Walk: W A S D or arrows, drag or click to look."></canvas>'
    +'<div class="w3d-bar"><button type="button" data-w3d="orbit">Orbit</button><button type="button" data-w3d="walk">Walk</button>'
    +'<button type="button" data-w3d="roof" title="Show / hide roof slab in Orbit">Roof</button><button type="button" data-w3d="shadows" class="on">Shadows</button>'
    +'<span id="w3dPos" class="w3d-pos"></span><button type="button" data-w3d="close" aria-label="Close 3D walkthrough">✕</button></div>'
    +'<div class="w3d-hint" id="w3dHint"></div><div class="w3d-joy" id="w3dJoy" aria-hidden="true"><i></i></div>';
  document.body.appendChild(d);
  d.querySelectorAll('[data-w3d]').forEach(function(b){ b.onclick=function(){ var a=b.getAttribute('data-w3d');
    if(a==='close') closeWalk3D(); else if(a==='orbit'||a==='walk') w3dSetMode(a);
    else if(a==='roof'){ W3D.showRoof=!W3D.showRoof; w3dApplyRoof(); w3dSyncBar(); }
    else if(a==='shadows'){ W3D.shadows=!W3D.shadows; W3D.renderer.shadowMap.enabled=W3D.shadows; W3D.root.traverse(function(o){ if(o.material) o.material.needsUpdate=true; }); w3dSyncBar(); } }; });
  w3dWireInput(d);
}
function w3dSyncBar(){
  var d=document.getElementById('w3d'); if(!d) return;
  d.querySelector('[data-w3d="orbit"]').classList.toggle('on',W3D.mode==='orbit');
  d.querySelector('[data-w3d="walk"]').classList.toggle('on',W3D.mode==='walk');
  d.querySelector('[data-w3d="roof"]').classList.toggle('on',W3D.showRoof);
  d.querySelector('[data-w3d="roof"]').disabled=W3D.mode==='walk';
  d.querySelector('[data-w3d="shadows"]').classList.toggle('on',W3D.shadows);
  var touch=matchMedia('(pointer: coarse)').matches;
  document.getElementById('w3dHint').textContent=W3D.mode==='walk'
    ?(touch?'Left stick: move · drag right side: look':'Click to look with the mouse (Esc releases) · W A S D / arrows move · Shift runs · climb the stairs to reach the terrace')
    :'Drag: orbit · right-drag / two fingers: pan · wheel / pinch: zoom · Walk to go inside';
  document.getElementById('w3dJoy').style.display=(W3D.mode==='walk'&&touch)?'block':'none';
}
function w3dSetMode(m){
  W3D.mode=m; var cam=W3D.camera, f=ftPerCell;
  if(m==='walk'){ W3D.orbit.enabled=false; w3dStartPos(); cam.fov=70; }
  else { if(document.pointerLockElement) document.exitPointerLock(); W3D.orbit.enabled=true; cam.fov=45;
    var cx=COLS*f/2, cz=ROWS*f/2; W3D.orbit.target.set(cx,SLAB_FT*0.3,cz);
    cam.position.set(cx+COLS*f*0.9, ROWS*f*0.85, cz+ROWS*f*0.75); W3D.orbit.update(); }
  cam.updateProjectionMatrix(); w3dApplyRoof(); w3dSyncBar();
}
function w3dWireInput(d){
  var cv=d.querySelector('#w3dCanvas'), drag=null;
  function look(dx,dy){ W3D.yaw-=dx*0.0032; W3D.pitch=Math.max(-1.35,Math.min(1.35,W3D.pitch-dy*0.0032)); }
  cv.addEventListener('pointerdown',function(e){ if(W3D.mode!=='walk') return; cv.focus();
    if(e.pointerType==='mouse'&&!document.pointerLockElement&&cv.requestPointerLock){ try{ var pr=cv.requestPointerLock(); if(pr&&pr.catch) pr.catch(function(){}); }catch(er){} }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}; });
  cv.addEventListener('pointermove',function(e){ if(W3D.mode!=='walk') return;
    if(document.pointerLockElement===cv){ look(e.movementX||0,e.movementY||0); return; }
    if(drag&&drag.id===e.pointerId){ look((e.clientX-drag.x)*1.4,(e.clientY-drag.y)*1.4); drag.x=e.clientX; drag.y=e.clientY; } });
  function end(e){ if(drag&&drag.id===e.pointerId) drag=null; }
  cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
  // touch joystick
  var joy=d.querySelector('#w3dJoy'), knob=joy.querySelector('i'), jid=null, jc=null;
  joy.addEventListener('pointerdown',function(e){ jid=e.pointerId; var b=joy.getBoundingClientRect(); jc={x:b.left+b.width/2,y:b.top+b.height/2,R:b.width/2}; joy.setPointerCapture(jid); e.preventDefault(); e.stopPropagation(); });
  joy.addEventListener('pointermove',function(e){ if(e.pointerId!==jid) return; var dx=e.clientX-jc.x, dy=e.clientY-jc.y, L=Math.hypot(dx,dy), m=Math.min(L,jc.R);
    if(L>0){ dx=dx/L*m; dy=dy/L*m; } W3D.joy={x:dx/jc.R,y:dy/jc.R}; knob.style.transform='translate('+dx+'px,'+dy+'px)'; });
  function jend(e){ if(e.pointerId!==jid) return; jid=null; W3D.joy={x:0,y:0}; knob.style.transform=''; }
  joy.addEventListener('pointerup',jend); joy.addEventListener('pointercancel',jend);
  // while the 3D view is open, keys belong to it (the editor's tool shortcuts must not fire underneath)
  window.addEventListener('keydown',function(e){ if(!W3D.open) return;
    if(e.target&&e.target.closest&&e.target.closest('input,select,textarea')) return;
    e.stopPropagation();
    if(e.code==='Escape'){ if(!document.pointerLockElement){ e.preventDefault(); closeWalk3D(); } return; }
    if(W3D.mode==='walk'&&/^(Key[WASD]|Arrow\w+|Shift\w+)$/.test(e.code)){ W3D.keys[e.code]=true; e.preventDefault(); }
    if(e.code==='KeyO') w3dSetMode('orbit'); else if(e.code==='KeyG'&&W3D.mode!=='walk') w3dSetMode('walk'); },true);
  window.addEventListener('keyup',function(e){ if(W3D.keys[e.code]){ W3D.keys[e.code]=false; } },true);
  window.addEventListener('blur',function(){ W3D.keys={}; });
  window.addEventListener('resize',function(){ if(W3D.open) w3dResize(); });
}
function w3dResize(){ var cv=W3D.renderer.domElement, w=cv.clientWidth||innerWidth, h=cv.clientHeight||innerHeight; W3D.renderer.setSize(w,h,false); W3D.camera.aspect=w/h; W3D.camera.updateProjectionMatrix(); }
function w3dLoop(){
  if(!W3D.open) return; W3D.raf=requestAnimationFrame(w3dLoop);
  var dt=Math.min(0.1,W3D.clock.getDelta()); // keep real walking speed on slow devices, but no huge jumps after a stall
  if(W3D.mode==='walk') w3dUpdateWalk(dt); else W3D.orbit.update();
  W3D.renderer.render(W3D.scene,W3D.camera);
}
function openWalk3D(mode){
  if(!webglOk()){ toast('WebGL not available — using the simple walk'); if(typeof setFpView==='function') setFpView(true); return; }
  toast('Loading 3D…');
  loadThree(function(T){
    if(!T){ toast('Could not load the 3D engine (vendor/three-walk.js)'); return; }
    W3D.T=T; w3dEnsureDom();
    var d=document.getElementById('w3d'), cv=document.getElementById('w3dCanvas');
    if(!W3D.renderer){
      var R=new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true});
      R.setPixelRatio(Math.min(2,devicePixelRatio||1)); R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
      R.outputColorSpace=T.SRGBColorSpace; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.05;
      W3D.renderer=R; W3D.scene=new T.Scene(); W3D.scene.background=new T.Color(0xcfe4f5); W3D.scene.fog=new T.Fog(0xcfe4f5,180,520);
      W3D.camera=new T.PerspectiveCamera(45,1,0.1,1500);
      W3D.scene.add(new T.HemisphereLight(0xf2f7ff,0xd9d0bf,1.35)); W3D.scene.add(new T.AmbientLight(0xfff8ee,0.55)); // rooms under the slab get only this
      var s=new T.DirectionalLight(0xfff3df,2.4); s.castShadow=true; s.shadow.mapSize.set(2048,2048); s.shadow.bias=-0.0004; s.shadow.normalBias=0.04;
      W3D.scene.add(s); W3D.scene.add(s.target); W3D.sun=s;
      W3D.orbit=new T.OrbitControls(W3D.camera,cv); W3D.orbit.enableDamping=true; W3D.orbit.maxPolarAngle=Math.PI*0.495; W3D.orbit.minDistance=4; W3D.orbit.maxDistance=400;
      W3D.clock=new T.Clock();
    }
    d.classList.add('show'); W3D.open=true; document.body.classList.add('w3d-open');
    w3dBuild(); w3dResize(); w3dSetMode(mode||W3D.mode||'orbit'); W3D.clock.getDelta(); cancelAnimationFrame(W3D.raf); w3dLoop();
    setTimeout(function(){ cv.focus(); },0);
  });
}
function closeWalk3D(){
  W3D.open=false; cancelAnimationFrame(W3D.raf); W3D.keys={}; if(document.pointerLockElement) document.exitPointerLock();
  var d=document.getElementById('w3d'); if(d) d.classList.remove('show'); document.body.classList.remove('w3d-open');
}
// test / automation hook
window.__w3d={ open:openWalk3D, close:closeWalk3D, mode:w3dSetMode, move:function(f,r,dt,run){ return w3dMove(f,r,dt||0.1,run); },
  setPos:function(x,z,yaw){ W3D.pos={x:x,z:z}; W3D.floorY=w3dFloorAt(x,z,W3D.floorY); if(yaw!=null) W3D.yaw=yaw; },
  state:function(){ return {open:W3D.open, mode:W3D.mode, x:W3D.pos.x, z:W3D.pos.z, floorY:W3D.floorY, yaw:W3D.yaw, built:W3D.built,
    meshes:W3D.root?W3D.root.children.length:0, blockers:W3D.blockers.length, roofVisible:!!(W3D.roof&&W3D.roof.visible), three:W3D.T&&W3D.T.REVISION}; },
  floorAt:function(x,z,y){ return w3dFloorAt(x,z,y||0); }, blocked:function(x,z,y){ return w3dBlocked(x,z,y||0); } };

// toolbar button (wired here: this file loads before tools-boot.js)
(function(){ var b=document.getElementById('btnW3d'); if(b) b.onclick=function(){ openWalk3D(W3D.mode||'orbit'); }; })();
