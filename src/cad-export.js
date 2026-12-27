/* Floor Plan Studio — cad-export. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- DXF export ----
// ---- CAD export: shared layer standard + R12 DXF (#6 #7) ----
var CAD_LAYERS=[
  ['A-WALL',7,'Walls (cut)'],['A-DOOR',1,'Doors + swings'],['A-GLAZ',5,'Windows'],['A-FLOR-STRS',6,'Stairs'],
  ['A-ANNO-TEXT',3,'Room names, tags'],['A-ANNO-DIMS',2,'Dimensions'],['A-SITE',8,'Plot / compound'],['A-ANNO-TTLB',7,'Title block']
];
function cadAscii(str){ // R12 DXF / LISP text is ANSI: keep it to plain ASCII
  return String(str).replace(/[\r\n]+/g,' ').replace(/[·•]/g,'-').replace(/[″“”]/g,'"').replace(/[′‘’]/g,"'").replace(/×/g,'x').replace(/²/g,'2').replace(/[–—]/g,'-').replace(/[^\x20-\x7e]/g,'');
}
function cadScale(){ return isMetric()?MM_PER_FT:1; }           // drawing units per foot
function cadInsUnits(){ return isMetric()?4:2; }                 // $INSUNITS 4=mm, 2=feet
// grid px (SVG) -> CAD units, Y up
function cadPt(px,py){ var s=cadScale(), f=ftPerCell, HT=ROWS*f; return [((px-GX)/CS*f)*s, (HT-(py-GY)/CS*f)*s]; }
function cadEdge(k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]); return [cadPt(P[0][0],P[0][1]), cadPt(P[1][0],P[1][1]), a[0]]; }
function bimWallThicknessFt(k){
  // Phase 2 wiring: prefer the BIM model (dual-written on every save) for wall thickness
  try{ var o=bimLookup('wall',k); if(o&&o.properties&&o.properties.thicknessIn!=null) return o.properties.thicknessIn/12; }catch(e){}
  return wallThkIn(k)/12;
}
function exportDXF(){
  var L=[]; function g(code,val){ L.push(String(code)); L.push(String(val)); }
  function num(v){ return (+v).toFixed(4); }
  if(typeof refreshFpsBim==='function') refreshFpsBim();
  var s=cadScale(), name=(projectName||'floor_plan');
  // HEADER
  g(0,'SECTION'); g(2,'HEADER');
  g(9,'$ACADVER'); g(1,'AC1009');
  g(9,'$INSUNITS'); g(70,cadInsUnits());
  g(9,'$MEASUREMENT'); g(70,isMetric()?1:0);
  g(9,'$EXTMIN'); g(10,0); g(20,0); g(30,0);
  g(9,'$EXTMAX'); g(10,num(COLS*ftPerCell*s)); g(20,num(ROWS*ftPerCell*s)); g(30,0);
  g(0,'ENDSEC');
  // TABLES: LTYPE + LAYER
  g(0,'SECTION'); g(2,'TABLES');
  g(0,'TABLE'); g(2,'LTYPE'); g(70,1);
  g(0,'LTYPE'); g(2,'CONTINUOUS'); g(70,0); g(3,'Solid line'); g(72,65); g(73,0); g(40,0);
  g(0,'ENDTAB');
  g(0,'TABLE'); g(2,'LAYER'); g(70,CAD_LAYERS.length);
  CAD_LAYERS.forEach(function(l){ g(0,'LAYER'); g(2,l[0]); g(70,0); g(62,l[1]); g(6,'CONTINUOUS'); });
  g(0,'ENDTAB');
  g(0,'ENDSEC');
  // ENTITIES
  g(0,'SECTION'); g(2,'ENTITIES');
  function line(a,b,layer){ g(0,'LINE'); g(8,layer); g(10,num(a[0])); g(20,num(a[1])); g(30,0); g(11,num(b[0])); g(21,num(b[1])); g(31,0); }
  function poly(ptsArr,layer){ g(0,'POLYLINE'); g(8,layer); g(66,1); g(10,0); g(20,0); g(30,0); g(70,1);
    ptsArr.forEach(function(p){ g(0,'VERTEX'); g(8,layer); g(10,num(p[0])); g(20,num(p[1])); g(30,0); }); g(0,'SEQEND'); g(8,layer); }
  function text(p,h,str,layer,center){ g(0,'TEXT'); g(8,layer); g(10,num(p[0])); g(20,num(p[1])); g(30,0); g(40,num(h)); g(1,cadAscii(str).slice(0,250));
    if(center){ g(72,1); g(73,2); g(11,num(p[0])); g(21,num(p[1])); g(31,0); } }
  function arc(c,r,a0,a1,layer){ g(0,'ARC'); g(8,layer); g(10,num(c[0])); g(20,num(c[1])); g(30,0); g(40,num(r)); g(50,num(a0)); g(51,num(a1)); }
  function wallRect(A,B,t,ht,layer,extA,extB){ // A,B in CAD units; ht = half thickness
    var dx=B[0]-A[0], dy=B[1]-A[1], len=Math.hypot(dx,dy)||1, ux=dx/len, uy=dy/len, nx=-uy, ny=ux;
    var a=[A[0]-ux*extA, A[1]-uy*extA], b=[B[0]+ux*extB, B[1]+uy*extB];
    poly([[a[0]+nx*ht,a[1]+ny*ht],[b[0]+nx*ht,b[1]+ny*ht],[b[0]-nx*ht,b[1]-ny*ht],[a[0]-nx*ht,a[1]-ny*ht]], layer);
  }
  var tH=(isMetric()?200:0.6), tagH=(isMetric()?120:0.35);
  // walls: one closed outline per straight run between openings
  var open=function(k){ return doors.has(k)||windows.has(k); };
  wallRuns().forEach(function(run){
    var keys=[], i;
    if(run.t==='h') for(i=run.c0;i<run.c1;i++) keys.push(kH(i,run.r)); else for(i=run.r0;i<run.r1;i++) keys.push(kV(run.c,i));
    var seg=[]; function flush(atOpening){ if(!seg.length)return;
      var layer=isCompoundEdge(seg[0])?'A-SITE':'A-WALL';
      var A=cadEdge(seg[0])[0], B=cadEdge(seg[seg.length-1])[1];
      var ht=bimWallThicknessFt(seg[0])*s/2;
      wallRect(A,B,0,ht,layer, seg[0]!==keys[0]?0:ht, atOpening?0:ht); seg=[]; }
    keys.forEach(function(k){ if(open(k)) flush(true); else seg.push(k); }); flush(false);
  });
  // doors: jambs, leaf, swing arc
  doors.forEach(function(v,k){
    var a=k.split(':'), gm=geom(a[0],+a[1],+a[2],v.s), ht=bimWallThicknessFt(k)*s/2;
    var A=cadPt(gm.A[0],gm.A[1]), B=cadPt(gm.B[0],gm.B[1]), H=cadPt(gm.Hh[0],gm.Hh[1]), Tc=cadPt(gm.Tc[0],gm.Tc[1]), To=cadPt(gm.To[0],gm.To[1]);
    var nx=(a[0]==='h')?0:1, ny=(a[0]==='h')?1:0;
    line([A[0]-nx*ht,A[1]-ny*ht],[A[0]+nx*ht,A[1]+ny*ht],'A-DOOR'); line([B[0]-nx*ht,B[1]-ny*ht],[B[0]+nx*ht,B[1]+ny*ht],'A-DOOR');
    line(H,To,'A-DOOR');
    var r=Math.hypot(To[0]-H[0],To[1]-H[1]), a0=Math.atan2(Tc[1]-H[1],Tc[0]-H[0])*180/Math.PI, a1=Math.atan2(To[1]-H[1],To[0]-H[0])*180/Math.PI;
    var d=((a1-a0)%360+360)%360; if(d>180){ var t=a0; a0=a1; a1=t; }
    arc(H,r,(a0+360)%360,(a1+360)%360,'A-DOOR');
    text([(A[0]+B[0])/2,(A[1]+B[1])/2], tagH, doorCode(v,k), 'A-ANNO-TEXT', true);
  });
  // windows: wall faces + glass line + jambs
  windows.forEach(function(ty,k){
    var e=cadEdge(k), A=e[0], B=e[1], ht=bimWallThicknessFt(k)*s/2, nx=(e[2]==='h')?0:1, ny=(e[2]==='h')?1:0;
    [-ht,0,ht].forEach(function(o){ line([A[0]+nx*o,A[1]+ny*o],[B[0]+nx*o,B[1]+ny*o],'A-GLAZ'); });
    line([A[0]-nx*ht,A[1]-ny*ht],[A[0]+nx*ht,A[1]+ny*ht],'A-GLAZ'); line([B[0]-nx*ht,B[1]-ny*ht],[B[0]+nx*ht,B[1]+ny*ht],'A-GLAZ');
    text([(A[0]+B[0])/2+nx*ht*3,(A[1]+B[1])/2+ny*ht*3], tagH, winCode(k), 'A-ANNO-TEXT', true);
  });
  // stairs: cell outline + tread lines
  stairs.forEach(function(dir,k){ var a=k.split(':'),c=+a[0],r=+a[1];
    var p0=cadPt(GX+c*CS,GY+r*CS), p1=cadPt(GX+(c+1)*CS,GY+(r+1)*CS);
    poly([[p0[0],p0[1]],[p1[0],p0[1]],[p1[0],p1[1]],[p0[0],p1[1]]],'A-FLOR-STRS');
    for(var i=1;i<4;i++){ var f=i/4; if(dir%2===0) line([p0[0],p0[1]+(p1[1]-p0[1])*f],[p1[0],p0[1]+(p1[1]-p0[1])*f],'A-FLOR-STRS'); else line([p0[0]+(p1[0]-p0[0])*f,p0[1]],[p0[0]+(p1[0]-p0[0])*f,p1[1]],'A-FLOR-STRS'); }
  });
  // room names + areas
  labels.forEach(function(txt,k){ var a=k.split(':'), cc=cellCenter(+a[0],+a[1]), p=cadPt(cc[0],cc[1]); text(p,tH,txt,'A-ANNO-TEXT',true); });
  // overall wall-run dimensions (as lines + text, so any CAD reads them)
  wallRuns().forEach(function(run){
    if(run.len<ftPerCell*1.5) return; if(isCompoundEdge(run.t==='h'?kH(run.c0,run.r):kV(run.c,run.r0))) return;
    var off=(isMetric()?450:1.5), A, B, n;
    if(run.t==='h'){ A=cadPt(GX+run.c0*CS,GY+run.r*CS); B=cadPt(GX+run.c1*CS,GY+run.r*CS); n=[0,1]; }
    else { A=cadPt(GX+run.c*CS,GY+run.r0*CS); B=cadPt(GX+run.c*CS,GY+run.r1*CS); n=[-1,0]; }
    var a2=[A[0]+n[0]*off,A[1]+n[1]*off], b2=[B[0]+n[0]*off,B[1]+n[1]*off], tk=off*0.15;
    line(a2,b2,'A-ANNO-DIMS'); line(A,[a2[0]+n[0]*tk,a2[1]+n[1]*tk],'A-ANNO-DIMS'); line(B,[b2[0]+n[0]*tk,b2[1]+n[1]*tk],'A-ANNO-DIMS');
    line([a2[0]-tk,a2[1]-tk],[a2[0]+tk,a2[1]+tk],'A-ANNO-DIMS'); line([b2[0]-tk,b2[1]-tk],[b2[0]+tk,b2[1]+tk],'A-ANNO-DIMS');
    text([(a2[0]+b2[0])/2+n[0]*tagH,(a2[1]+b2[1])/2+n[1]*tagH], tagH, fmtLen(runLenFt(run)), 'A-ANNO-DIMS', true);
  });
  text([0,-(isMetric()?600:2)], tagH, name+' · '+(PROJ.dwg||'')+' · '+unitsNote()+' · stair code '+stairCode().id, 'A-ANNO-TTLB', false);
  g(0,'ENDSEC'); g(0,'EOF');
  var blob=new Blob([L.join('\r\n')],{type:'application/dxf'}); var el=document.createElement('a'); el.href=URL.createObjectURL(blob);
  el.download=String(name).replace(/[^\w\- ]+/g,'_').replace(/\s+/g,'_')+'.dxf'; el.click(); toast('DXF exported ('+(isMetric()?'mm':'feet')+', '+CAD_LAYERS.length+' layers)');
  return L.join('\r\n');
}
