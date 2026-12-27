/* Floor Plan Studio — render. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- isometric 2.5-D ----
var ISOFC={bed:'#c5d0d4',sofa:'#b0bec5',chair:'#cfd8dc',wardrobe:'#d5dce0',dresser:'#d5dce0',table:'#e8d5b5',dining:'#e8d5b5',counter:'#e6d5b8',stove:'#455a64',sink:'#eef4f6',fridge:'#eceff1',wc:'#ffffff',basin:'#ffffff',shower:'#eef4f6',tub:'#eef4f6',tv:'#37474f',plant:'#c8e6c9',outlet:'#fff59d',ac:'#b3e5fc',shaft:'#cfd8dc',column:'#90a4ae',fan:'#cfd8dc',light:'#fff59d',desk:'#e8d5b5',shelf:'#cfd8dc',rug:'#e8d5c4',swing:'#b0bec5',partition:'#b0bec5',car:'#90a4ae'};
var _ISO={S:30,ox:0,oy:0};
function _proj(x,y,z){ var cx=COLS/2, cy=ROWS/2, dx=x-cx, dy=y-cy; var cw=Math.cos(isoYaw), sw=Math.sin(isoYaw); var ux=dx*cw-dy*sw, vy=dx*sw+dy*cw; return [ux, vy*Math.sin(isoPitch) - (z||0)*Math.cos(isoPitch)]; }
function _depth(x,y,z){ var cx=COLS/2, cy=ROWS/2, dx=x-cx, dy=y-cy; var vy=dx*Math.sin(isoYaw)+dy*Math.cos(isoYaw); return vy*Math.cos(isoPitch) + (z||0)*Math.sin(isoPitch); }
function iso(x,y,z){ var q=_proj(x,y,z); return [_ISO.ox + q[0]*_ISO.S, _ISO.oy + q[1]*_ISO.S]; }
function isoCanvasSize(){
  var pr=document.querySelector('.panel-right');
  var w=(pr&&pr.clientWidth)||920, h=(pr&&pr.clientHeight)||640;
  return {w:Math.max(280,Math.round(w)), h:Math.max(220,Math.round(h))};
}
function _fitIso(H){
  var x0=0,y0=0,x1=COLS,y1=ROWS;
  if(isolateCells&&isolateCells.length){
    var minc=1e9,maxc=-1e9,minr=1e9,maxr=-1e9;
    isolateCells.forEach(function(cl){ if(cl[0]<minc)minc=cl[0]; if(cl[0]>maxc)maxc=cl[0]; if(cl[1]<minr)minr=cl[1]; if(cl[1]>maxr)maxr=cl[1]; });
    x0=minc-0.7; y0=minr-0.7; x1=maxc+1.7; y1=maxr+1.7;
  }
  var zTop=H*(stairStoreys>1?stairStoreys:1)+(stairs&&stairs.size?H*0.72:0);
  var minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
  for(var xx=x0;xx<=x1;xx+=Math.max(0.5,(x1-x0)/12)) for(var yy=y0;yy<=y1;yy+=Math.max(0.5,(y1-y0)/12)){
    [0,zTop].forEach(function(zz){ var q=_proj(xx,yy,zz); if(q[0]<minx)minx=q[0]; if(q[0]>maxx)maxx=q[0]; if(q[1]<miny)miny=q[1]; if(q[1]>maxy)maxy=q[1]; });
  }
  var sz=isoCanvasSize(), CW=sz.w, CH=sz.h, M=Math.min(54, Math.min(CW,CH)*0.08);
  _ISO.cw=CW; _ISO.ch=CH;
  var S=Math.min((CW-2*M)/((maxx-minx)||1),(CH-2*M)/((maxy-miny)||1));
  _ISO.S=S*(isoZoom||1); _ISO.ox=(CW-(minx+maxx)*S)/2+(isoPanX||0); _ISO.oy=(CH-(miny+maxy)*S)/2+(isoPanY||0);
}
function resetIsoCam(){ isoYaw=Math.PI/4; isoPitch=Math.PI/6; isoZoom=1; isoPanX=0; isoPanY=0; }
function lookAtRoom(rm){
  if(!rm||!rm.cells)return;
  isolateCells=rm.cells.slice();
  inspectSel={kind:'room',cells:rm.cells.slice(),label:rm.label||'(unnamed)',type:rm.type,win:rm.win};
  isoZoom=1; isoPanX=0; isoPanY=0;
  if(!isoView){ isoView=true; if(fpView) fpView=false; if(typeof syncIsoChrome==='function') syncIsoChrome(); }
  render();
}
function wallRuns(){
  var runs=[], c, r, c0;
  for(r=0;r<=ROWS;r++){ c=0; while(c<COLS){ if(walls.has(kH(c,r))){ c0=c; while(c<COLS&&walls.has(kH(c,r))) c++; runs.push({t:'h',c0:c0,c1:c,r:r,len:(c-c0)*ftPerCell}); } else c++; } }
  for(c=0;c<=COLS;c++){ r=0; while(r<ROWS){ if(walls.has(kV(c,r))){ var r0=r; while(r<ROWS&&walls.has(kV(c,r))) r++; runs.push({t:'v',r0:r0,r1:r,c:c,len:(r-r0)*ftPerCell}); } else r++; } }
  return runs;
}
// ---- measured wall lengths (#2): real lengths per wall run, kept beside the grid ----
var wallLens=new Map();
function runKey(run){ return run.t==='h'?('h:'+run.c0+':'+run.c1+':'+run.r):('v:'+run.r0+':'+run.r1+':'+run.c); }
function isRunKey(k){ return typeof k==='string'&&/^(h|v):\d{1,2}:\d{1,2}:\d{1,2}$/.test(k); }
function runLenFt(run){ var v=wallLens.get(runKey(run)); return v>0?v:run.len; }
function editRunLength(rk){
  if(viewOnly)return; var run=wallRuns().filter(function(r){ return runKey(r)===rk; })[0]; if(!run)return;
  var cur=wallLens.get(rk), v=window.prompt('Measured length of this wall run (grid: '+fmtLen(run.len)+').\nExamples: 11\'2"  ·  3400 mm  ·  3.4 m. Leave empty to clear.', cur?fmtLen(cur):'');
  if(v==null)return; pushHist();
  if(!String(v).trim()) wallLens.delete(rk); else { var f=parseFtIn(v); if(!(f>0)){ toast('Could not read that length'); return; } wallLens.set(rk,f); }
  saveLS(); render();
}
function appendEdgeDims(p){
  wallRuns().forEach(function(run){
    if(run.len<ftPerCell*1.5) return;
    if(run.t==='h'&&(run.r===0||run.r===ROWS)&&!LY.compound) return;
    if(run.t==='v'&&(run.c===0||run.c===COLS)&&!LY.compound) return;
    var rk=runKey(run), ov=wallLens.get(rk), lab=fmtFtIn(ov||run.len), mx, my;
    if(run.t==='h'){ mx=GX+((run.c0+run.c1)/2)*CS; my=GY+run.r*CS-7; }
    else { mx=GX+run.c*CS+8; my=GY+((run.r0+run.r1)/2)*CS; }
    var bw=Math.max(36,lab.length*5.2+6);
    p.push('<g class="dimhot" data-run="'+rk+'" style="cursor:text"><title>Double-click to enter the measured length</title><rect x="'+(mx-bw/2)+'" y="'+(my-8)+'" width="'+bw+'" height="12" rx="2" fill="#fff" opacity="0.82"'+(ov?' stroke="#1565c0" stroke-width="0.8"':'')+'/><text x="'+mx+'" y="'+(my+2)+'" font-size="8" fill="'+(ov?'#1565c0':'#455a64')+'"'+(ov?' font-weight="700"':'')+' text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace">'+lab+'</text></g>');
  });
}
function cleanWalls(){
  var added=0, c, r;
  for(r=0;r<=ROWS;r++) for(c=1;c<COLS-1;c++){
    if(!walls.has(kH(c,r))&&walls.has(kH(c-1,r))&&walls.has(kH(c+1,r))){ walls.add(kH(c,r)); added++; }
  }
  for(c=0;c<=COLS;c++) for(r=1;r<ROWS-1;r++){
    if(!walls.has(kV(c,r))&&walls.has(kV(c,r-1))&&walls.has(kV(c,r+1))){ walls.add(kV(c,r)); added++; }
  }
  invalidateRooms();
  return added;
}
function openingCrowded(key){
  var a=key.split(':'), t=a[0], c=+a[1], r=+a[2];
  var next=t==='h'?[kH(c-1,r),kH(c+1,r)]:[kV(c,r-1),kV(c,r+1)];
  return next.some(function(k){ return doors.has(k)||windows.has(k); });
}
function _viewCube(){ // small orientation cube, top-right of the 3D canvas
  var cxp=(_ISO.cw||920)-62, cyp=70, sc=22; function P(x,y,z){ var cw=Math.cos(isoYaw),sw=Math.sin(isoYaw); var ux=x*cw-y*sw, vy=x*sw+y*cw; return [cxp+ux*sc, cyp+(vy*Math.sin(isoPitch)-z*Math.cos(isoPitch))*sc]; }
  var out=[]; var top=[P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1)];
  var faces=[ {q:[P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1)],c:'#b7c2c9',d:1}, {q:[P(1,-1,1),P(1,1,1),P(1,1,-1),P(1,-1,-1)],c:'#c9d2d8',d:0}, {q:[P(-1,-1,1),P(1,-1,1),P(1,-1,-1),P(-1,-1,-1)],c:'#c9d2d8',d:-1}, {q:[P(-1,-1,1),P(-1,1,1),P(-1,1,-1),P(-1,-1,-1)],c:'#b7c2c9',d:0} ];
  out.push('<circle cx="'+cxp+'" cy="'+cyp+'" r="34" fill="rgba(255,255,255,.55)"/>');
  faces.sort(function(a,b){return a.d-b.d;}); faces.forEach(function(f){ out.push(polyStr(f.q,f.c,'#8a959b',1,0.9)); });
  out.push(polyStr(top,'#e3e8eb','#8a959b',1));
  // compass letters on top ring
  function lbl(dir,ang){ var a=isoYaw; ang+=({S:0,E:90,N:180,W:270}[mainFace]||0)*Math.PI/180; var rx=Math.sin(ang - a), ry=-Math.cos(ang - a); return '<text x="'+(cxp+rx*30)+'" y="'+(cyp+ry*30*Math.sin(isoPitch)+3)+'" font-size="9" fill="#37474f" text-anchor="middle" font-family="Arial" font-weight="700">'+dir+'</text>'; }
  out.push(lbl('N',0)); out.push(lbl('E',Math.PI/2)); out.push(lbl('S',Math.PI)); out.push(lbl('W',-Math.PI/2));
  return out.join(''); }
function polyStr(pts,fill,st,sw,op){
  var f=fill, stroke=st, width=sw, o=op;
  if(_isoShade==='wire'){ f='none'; stroke=(st&&st!=='none')?st:'#455a64'; width=Math.max(sw||1, 1.15); o=1; }
  else if(_isoShade==='xray' && f && f!=='none'){ o=(op==null?1:op)*0.28; }
  var d=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ');
  return '<polygon points="'+d+'" fill="'+f+'" stroke="'+(stroke||'#7a868c')+'" stroke-width="'+(width||1)+'" opacity="'+(o==null?1:o)+'"/>';
}
function darkHex(hex,f){ var h=hex.replace('#',''); function x(v){v=Math.round(v*f);return ('0'+v.toString(16)).slice(-2);} return '#'+x(parseInt(h.substr(0,2),16))+x(parseInt(h.substr(2,2),16))+x(parseInt(h.substr(4,2),16)); }
function _doorFrac(k){
  if(animState.solo) return k===animState.solo?animState.doorFrac:1;
  if(animState.roomDoors) return animState.roomDoors.has(k)?animState.doorFrac:1;
  return animState.doorFrac;
}
function _winSlide(k){
  if(animState.winSolo) return k===animState.winSolo?animState.slideFrac:0;
  if(animState.roomWins) return animState.roomWins.has(k)?animState.slideFrac:0;
  return animState.windowsAnim?animState.slideFrac:0;
}
var _winCodes=new Map();
function refreshWinCodes(){
  _winCodes=new Map(); var s=1, a=1;
  var v=1, f=1, c=1;
  [...windows.keys()].sort().forEach(function(k){
    var t=winType(windows.get(k));
    _winCodes.set(k, t==='A'?('A'+a++):t==='V'?('V'+v++):t==='F'?('F'+f++):t==='C'?('C'+c++):('S'+s++));
  });
}
function winCode(k){ if(!_winCodes.size) refreshWinCodes(); return _winCodes.get(k)||'S'; }
function isWinKind(t){ return t==='S'||t==='A'||t==='V'||t==='F'||t==='C'; }
function winType(v){ if(v&&typeof v==='object') return v.t||'S'; return v||'S'; }
function winAspect(v){ return v&&typeof v==='object'&&v.aspect==='vertical'?'vertical':'wide'; }
function winKindName(v){ var t=isWinKind(v)?v:winType(v); if(t==='S'&&winAspect(v)==='vertical')return 'Vertical sliding'; return t==='A'?'Awning':t==='V'?'Ventilator':t==='F'?'Fixed':t==='C'?'Clerestory':'Sliding'; }
function winHasLower(v){ return winType(v)!=='C'; }
function winHasGrill(v){ var t=winType(v); if(v&&typeof v==='object'&&v.grill===false) return false; if(v&&typeof v==='object'&&v.grill===true) return true; return t==='S'||t==='V'||t==='F'; }
function winHasChajja(v){ var t=winType(v); if(v&&typeof v==='object'&&v.chajja===false) return false; if(v&&typeof v==='object'&&v.chajja===true) return true; return t==='S'||t==='V'; }
function winHasClere(v){ if(winType(v)==='C') return true; return !!(v&&typeof v==='object'&&v.clere); }
function winTint(v){ var t=winType(v); return t==='A'?'#00897b':t==='V'?'#ef6c00':t==='F'?'#546e7a':t==='C'?'#7b1fa2':'#1565c0'; }
function ensureWinObj(k){ var v=windows.get(k); if(v&&typeof v==='object') return v; var o={t:v||'S'}; windows.set(k,o); return o; }
function doorGateKind(v,k){ if(!k||!isCompoundEdge(k)) return null; if(v&&(v.gate==='swing'||v.gate==='wicket'||v.gate==='slide')) return v.gate; return 'slide'; }
function doorCode(v,k){ if(k&&isCompoundEdge(k)){ var g=doorGateKind(v,k); return g==='wicket'?'WICKET':g==='swing'?'GATE': 'GATE'; } return 'D'+(v&&v.id!=null?v.id:'?'); }
function edgeTouchesRoom(t,c,r,rm){
  var set={}; rm.cells.forEach(function(cl){ set[cl[0]+':'+cl[1]]=1; });
  if(t==='h'){ if(r>0&&set[c+':'+(r-1)])return true; if(r<ROWS&&set[c+':'+r])return true; }
  else { if(c>0&&set[(c-1)+':'+r])return true; if(c<COLS&&set[c+':'+r])return true; }
  return false;
}
function openingsForRoom(rm){
  var dSet=new Set(), wSet=new Set();
  doors.forEach(function(v,k){ var a=k.split(':'); if(edgeTouchesRoom(a[0],+a[1],+a[2],rm)) dSet.add(k); });
  windows.forEach(function(v,k){ var a=k.split(':'); if(edgeTouchesRoom(a[0],+a[1],+a[2],rm)) wSet.add(k); });
  return {doors:dSet, wins:wSet};
}
/** Exterior window for airflow: building shell or plot compound */
// Cells that are open to the sky: off-grid, outside the building footprint, a yard, or an
// unlabelled region that reaches the edge of the grid (the outdoors around a user-drawn house).
var _outdoorFor=null, _outdoor=null;
function outdoorCells(){
  var rooms=computeRooms();
  if(_outdoorFor===rooms) return _outdoor;
  var set={};
  rooms.forEach(function(rm){
    var edge=!rm.label && rm.cells.some(function(q){ return q[0]===0||q[1]===0||q[0]===COLS-1||q[1]===ROWS-1; });
    if(edge||isYardRoom(rm)) rm.cells.forEach(function(q){ set[q[0]+':'+q[1]]=1; });
  });
  _outdoorFor=rooms; _outdoor=set; return set;
}
function edgeOutward(t,c,r){
  var open=outdoorCells();
  function isOpen(q){ return !cellInGrid(q[0],q[1]) || !inBuilding(q[0],q[1]) || !!open[q[0]+':'+q[1]]; }
  var sides=edgeSideCells(t+':'+c+':'+r), a=isOpen(sides[0]), b=isOpen(sides[1]);
  if(a===b) return null;
  var s=a?-1:1;
  return t==='v'?{nx:s,ny:0}:{nx:0,ny:s};
}
function airflowDir(t,c,r){
  var o=edgeOutward(t,c,r); if(!o) return null;
  var x=GX+c*CS+(t==='h'?CS/2:0), y=GY+r*CS+(t==='v'?CS/2:0);
  return {ix:x-o.nx*2, iy:y-o.ny*2, dx:-o.nx, dy:-o.ny};
}
function edgeSides(t,c,r){
  var out=edgeOutward(t,c,r);
  if(out) return {ox:out.nx, oy:out.ny, ix:-out.nx, iy:-out.ny};
  if(t==='v'){
    var leftIn=inBuilding(c-1,r), rightIn=inBuilding(c,r);
    if(leftIn && !rightIn) return {ox:1, oy:0, ix:-1, iy:0};
    if(rightIn && !leftIn) return {ox:-1, oy:0, ix:1, iy:0};
    var cx=SITE.offC+SITE.bCols/2;
    return (c>=cx) ? {ox:1,oy:0,ix:-1,iy:0} : {ox:-1,oy:0,ix:1,iy:0};
  }
  var upIn=inBuilding(c,r-1), downIn=inBuilding(c,r);
  if(upIn && !downIn) return {ox:0, oy:1, ix:0, iy:-1};
  if(downIn && !upIn) return {ox:0, oy:-1, ix:0, iy:1};
  var cy=SITE.offR+SITE.bRows/2;
  return (r>=cy) ? {ox:0,oy:1,ix:0,iy:-1} : {ox:0,oy:-1,ix:0,iy:1};
}
function hasWallDir(c,r,dc,dr){
  var e; if(dc===1)e=kV(c+1,r); else if(dc===-1)e=kV(c,r); else if(dr===1)e=kH(c,r+1); else e=kH(c,r);
  return walls.has(e);
}
function porchCells(){
  var cells=[], seen={};
  labels.forEach(function(txt,k){
    if(!/porch/i.test(txt||'')) return;
    var a=k.split(':'), stack=[[+a[0],+a[1]]];
    while(stack.length){
      var cur=stack.pop(), cc=cur[0], rr=cur[1], key=cc+':'+rr;
      if(seen[key]) continue;
      if(!inBuilding(cc,rr)) continue;
      seen[key]=1; cells.push([cc,rr]);
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        var nc=cc+d[0], nr=rr+d[1];
        if(nc<0||nr<0||nc>=COLS||nr>=ROWS) return;
        if(hasWallDir(cc,rr,d[0],d[1])) return;
        if(!inBuilding(nc,nr)) return;
        stack.push([nc,nr]);
      });
    }
  });
  return cells;
}
var _porchSetCache=null;
function porchCellSet(){
  if(_porchSetCache) return _porchSetCache;
  var s={};
  porchCells().forEach(function(cl){ s[cl[0]+':'+cl[1]]=1; });
  _porchSetCache=s; return s;
}
function edgeOutNorm(t,c,r){
  if(t==='h'){
    var up=inBuilding(c,r-1), down=inBuilding(c,r);
    if(down&&!up) return {nx:0,ny:-1};
    if(up&&!down) return {nx:0,ny:1};
    return {nx:0,ny:1};
  }
  var left=inBuilding(c-1,r), right=inBuilding(c,r);
  if(right&&!left) return {nx:-1,ny:0};
  if(left&&!right) return {nx:1,ny:0};
  return {nx:1,ny:0};
}
function porchRailEdges(){
  var cells=porchCells(), set={}, edges=[], seen={};
  cells.forEach(function(cl){ set[cl[0]+':'+cl[1]]=1; });
  cells.forEach(function(cl){
    var c=cl[0], r=cl[1];
    [['h',c,r,0,-1],['h',c,r+1,0,1],['v',c,r,-1,0],['v',c+1,r,1,0]].forEach(function(s){
      var t=s[0], ec=s[1], er=s[2], dc=s[3], dr=s[4], nk=(c+dc)+':'+(r+dr);
      if(set[nk]) return;
      var ek=t+':'+ec+':'+er;
      if(walls.has(ek)||seen[ek]) return;
      if(railMarks&&railMarks.get(ek)==='X') return;
      seen[ek]=1; edges.push({t:t,c:ec,r:er,nx:dc,ny:dr,ek:ek});
    });
  });
  return edges;
}
function groupEdgeRuns(edges, extra){
  var groups={}, runs=[];
  edges.forEach(function(e){
    var gk=e.t==='h' ? 'h|'+e.r+'|'+e.nx+'|'+e.ny : 'v|'+e.c+'|'+e.nx+'|'+e.ny;
    (groups[gk]=groups[gk]||[]).push(e);
  });
  Object.keys(groups).forEach(function(gk){
    var list=groups[gk].slice().sort(function(a,b){ return a.t==='h'?a.c-b.c:a.r-b.r; });
    if(!list.length) return;
    var cur=[list[0]];
    function flush(){
      var first=cur[0], last=cur[cur.length-1], t=first.t;
      var x0=first.c, y0=first.r;
      var x1=t==='h'?last.c+1:last.c, y1=t==='h'?last.r:last.r+1;
      var rec={t:t, nx:first.nx, ny:first.ny, n:cur.length, edges:cur.slice(),
        key:(t==='h'?'h:'+first.c+'-'+last.c+':'+first.r:'v:'+first.c+':'+first.r+'-'+last.r),
        x0:x0, y0:y0, x1:x1, y1:y1, len:cur.length, mx:(x0+x1)/2, my:(y0+y1)/2, gate:false};
      if(extra) extra(rec, cur);
      runs.push(rec);
    }
    for(var i=1;i<list.length;i++){
      var prev=cur[cur.length-1], e=list[i];
      var cons=e.t==='h'?e.c===prev.c+1:e.r===prev.r+1;
      if(cons) cur.push(e); else { flush(); cur=[e]; }
    }
    flush();
  });
  return runs;
}
var _railCache=null;
function porchRailRuns(){
  if(_railCache) return _railCache;
  var seen={}, edges=[];
  porchRailEdges().forEach(function(e){ seen[e.ek]=1; edges.push(e); });
  if(railMarks) railMarks.forEach(function(kind,ek){
    if(kind==='X'||kind==='P') return;
    if(seen[ek]&&kind!=='S'&&kind!=='F') return;
    var a=ek.split(':'), t=a[0], c=+a[1], r=+a[2], n=edgeOutNorm(t,c,r);
    if(seen[ek]){
      edges.forEach(function(e){ if(e.ek===ek) e.kind=kind; });
      return;
    }
    if(walls.has(ek)) return;
    seen[ek]=1; edges.push({t:t,c:c,r:r,nx:n.nx,ny:n.ny,ek:ek,kind:kind});
  });
  var runs=groupEdgeRuns(edges, function(rec, cur){
    rec.gate=cur.some(function(e){ return e.kind==='S'||railMarks&&railMarks.get(e.ek)==='S'; });
  });
  if(!runs.some(function(r){ return r.gate; })){
    var cgates=typeof compoundGateRuns==='function'?compoundGateRuns():[];
    if(cgates.length && runs.length){
      var best=null, bestD=1e9;
      runs.forEach(function(r){
        if(r.edges.some(function(e){ return railMarks&&railMarks.get(e.ek)==='F'; })) return;
        cgates.forEach(function(g){
          var d=Math.hypot(r.mx-g.mx, r.my-g.my);
          if(d<bestD){ bestD=d; best=r; }
        });
      });
      if(best) best.gate=true;
    } else {
      var maxN=0; runs.forEach(function(r){ if(r.n>maxN)maxN=r.n; });
      var marked=false;
      runs.forEach(function(r){ if(!marked && r.n===maxN && r.n>=1 && !r.edges.some(function(e){ return railMarks&&railMarks.get(e.ek)==='F'; })){ r.gate=true; marked=true; } });
    }
  }
  _railCache=runs; return runs;
}
function openingCellSet(){
  var set=stairWellKeys();
  if(skyOpen) skyOpen.forEach(function(k){ set[k]=1; });
  if(slabFill) slabFill.forEach(function(k){ delete set[k]; });
  return set;
}
function inSlabFootprint(c,r){
  if(c<0||c>=COLS||r<0||r>=ROWS) return false;
  if(stairPlaceHasCanopy() && stairs && stairs.has(c+':'+r) && !inBuilding(c,r)) return true;
  if(r>=SITE.offR+SITE.bRows) return false;
  return true;
}
function stairPlaceHasCanopy(){
  var p=stairPlaceSpec(); return !!(p&&p.canopy);
}
function slabCoverSet(bathSkip){
  var well=openingCellSet(), set={};
  for(var r=0;r<ROWS;r++)for(var c=0;c<COLS;c++){
    if(!inSlabFootprint(c,r)) continue;
    var k=c+':'+r;
    if(well[k]) continue;
    if(bathSkip&&bathSkip[k]) continue;
    set[k]=1;
  }
  return set;
}
function slabPerimeterEdges(){
  var slab=slabCoverSet(), open=openingCellSet(), edges=[], seen={};
  Object.keys(slab).forEach(function(k){
    var a=k.split(':'), c=+a[0], r=+a[1];
    [['h',c,r,0,-1],['h',c,r+1,0,1],['v',c,r,-1,0],['v',c+1,r,1,0]].forEach(function(s){
      var t=s[0], ec=s[1], er=s[2], dc=s[3], dr=s[4], nk=(c+dc)+':'+(r+dr);
      if(slab[nk]) return;
      var ek=t+':'+ec+':'+er;
      if(seen[ek]) return;
      if(railMarks&&railMarks.get(ek)==='X') return;
      seen[ek]=1;
      edges.push({t:t,c:ec,r:er,nx:dc,ny:dr,ek:ek,well:!!open[nk]});
    });
  });
  return edges;
}
function slabParapetRuns(){
  return groupEdgeRuns(slabPerimeterEdges().filter(function(e){ return !e.well; }));
}
function slabWellRailRuns(){
  return groupEdgeRuns(slabPerimeterEdges().filter(function(e){ return e.well; }));
}
function _railOpen(key){
  if(!animState.railsAnim && animState.railFrac<=0) return 0;
  if(animState.railSolo) return key===animState.railSolo?animState.railFrac:0;
  if(animState.roomRails) return animState.roomRails.has(key)?animState.railFrac:0;
  return animState.railsAnim?animState.railFrac:0;
}
function railRunByEdge(t,c,r){
  var runs=porchRailRuns();
  for(var i=0;i<runs.length;i++){
    for(var j=0;j<runs[i].edges.length;j++){
      var e=runs[i].edges[j]; if(e.t===t&&e.c===c&&e.r===r) return runs[i];
    }
  }
  return null;
}
function railsForRoom(rm){
  var keys=new Set();
  porchRailRuns().forEach(function(run){
    run.edges.forEach(function(e){ if(edgeTouchesRoom(e.t,e.c,e.r,rm)) keys.add(run.key); });
  });
  return keys;
}
function _isoRailLeaf(x0,y0,x1,y1,rh,mh,z0){
  z0=z0||0;
  var out=[], dx=x1-x0, dy=y1-y0, len=Math.hypot(dx,dy)||1;
  var n=Math.max(2, Math.round(len*4));
  for(var i=0;i<=n;i++){
    var t=i/n, x=x0+dx*t, y=y0+dy*t, a=iso(x,y,z0), b=iso(x,y,z0+rh);
    out.push('<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="#90a4ae" stroke-width="'+(i===0||i===n?2.2:1.15)+'"/>');
  }
  var t0=iso(x0,y0,z0+rh), t1=iso(x1,y1,z0+rh), m0=iso(x0,y0,z0+mh), m1=iso(x1,y1,z0+mh);
  out.push('<line x1="'+t0[0].toFixed(1)+'" y1="'+t0[1].toFixed(1)+'" x2="'+t1[0].toFixed(1)+'" y2="'+t1[1].toFixed(1)+'" stroke="#eceff1" stroke-width="2.3"/>');
  out.push('<line x1="'+m0[0].toFixed(1)+'" y1="'+m0[1].toFixed(1)+'" x2="'+m1[0].toFixed(1)+'" y2="'+m1[1].toFixed(1)+'" stroke="#b0bec5" stroke-width="1.5"/>');
  out.push(polyStr([iso(x0,y0,z0),iso(x1,y1,z0),iso(x1,y1,z0+rh),iso(x0,y0,z0+rh)], '#cfd8dc','#90a4ae',0.6,0.28));
  return out.join('');
}
function _isoStairRail(x0,y0,x1,y1,z0,z1,ex){
  var out=[], hand=isoZ(3)*ex, mid=isoZ(1.55)*ex;
  function line(a,b,col,w){
    out.push('<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round"/>');
  }
  for(var i=0;i<=2;i++){
    var t=i/2, x=x0+(x1-x0)*t, y=y0+(y1-y0)*t, z=z0+(z1-z0)*t;
    line(iso(x,y,z+0.03),iso(x,y,z+hand),'#78909c',i===1?1.35:1.8);
  }
  line(iso(x0,y0,z0+hand),iso(x1,y1,z1+hand),'#eceff1',2.7);
  line(iso(x0,y0,z0+mid),iso(x1,y1,z1+mid),'#90a4ae',1.55);
  return out.join('');
}
function _stairSideLines(c,r,dir){
  if(dir===0) return [[c+0.10,r+0.92,c+0.10,r+0.08],[c+0.90,r+0.92,c+0.90,r+0.08]];
  if(dir===2) return [[c+0.10,r+0.08,c+0.10,r+0.92],[c+0.90,r+0.08,c+0.90,r+0.92]];
  if(dir===1) return [[c+0.08,r+0.10,c+0.92,r+0.10],[c+0.08,r+0.90,c+0.92,r+0.90]];
  return [[c+0.92,r+0.10,c+0.08,r+0.10],[c+0.92,r+0.90,c+0.08,r+0.90]];
}
function _outerStairSide(c,r,dir){
  var lines=_stairSideLines(c,r,dir);
  if(dir===0||dir===2){
    var left=Math.abs((c+0.10)-SITE.offC), right=Math.abs((SITE.offC+SITE.bCols)-(c+0.90));
    return left<=right?lines[0]:lines[1];
  }
  var top=Math.abs((r+0.10)-SITE.offR), bottom=Math.abs((SITE.offR+SITE.bRows)-(r+0.90));
  return top<=bottom?lines[0]:lines[1];
}
function _stairSideAgainstWall(c,r,line){
  var mx=(line[0]+line[2])/2, my=(line[1]+line[3])/2;
  if(Math.abs(line[0]-line[2])<0.25) return walls.has('v:'+Math.round(mx)+':'+r);
  return walls.has('h:'+c+':'+Math.round(my));
}
function stairStandingZ(fl){
  fl=fl||((stairs&&stairs.size)?stairFlights():null);
  if(!fl||!fl.info) return 0.45;
  var z=null;
  Object.keys(fl.info).forEach(function(k){
    var inf=fl.info[k];
    if(!inf.landing) return;
    var zz=(inf.idx||0)/Math.max(1,inf.n||1);
    if(z==null||zz<z) z=zz;
  });
  if(z==null||z<0.15) z=0.45;
  return Math.max(0.22, Math.min(0.7, z));
}
function _isoParapet(x0,y0,x1,y1,nx,ny,z0,h){
  var t=0.08, x2=x0+nx*t, y2=y0+ny*t, x3=x1+nx*t, y3=y1+ny*t, z1=z0+h;
  return polyStr([iso(x0,y0,z0),iso(x1,y1,z0),iso(x1,y1,z1),iso(x0,y0,z1)], '#b0bec5','#78909c',0.7,0.88)
    + polyStr([iso(x1,y1,z0),iso(x3,y3,z0),iso(x3,y3,z1),iso(x1,y1,z1)], '#90a4ae','#607d8b',0.6,0.8)
    + polyStr([iso(x0,y0,z1),iso(x1,y1,z1),iso(x3,y3,z1),iso(x2,y2,z1)], '#cfd8dc','#78909c',0.7,0.92)
    + (function(){ var a=iso(x0,y0,z1+0.02), b=iso(x1,y1,z1+0.02); return '<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="#eceff1" stroke-width="1.8"/>'; })();
}
function nearestWallRot(c,r){
  var sides=[[0,'h',c,r+1],[2,'h',c,r],[3,'v',c+1,r],[1,'v',c,r]];
  for(var i=0;i<sides.length;i++){
    if(walls.has(sides[i][1]+':'+sides[i][2]+':'+sides[i][3])) return sides[i][0];
  }
  return 0;
}
function mergeStairRuns(runs){
  if(!runs||runs.length<=1) return runs||[];
  var n=runs.length, parent=[], i, j;
  for(i=0;i<n;i++) parent[i]=i;
  function find(x){ return parent[x]===x?x:(parent[x]=find(parent[x])); }
  function touches(a,b){
    var p,q;
    for(p=0;p<a.length;p++) for(q=0;q<b.length;q++)
      if(Math.abs(a[p].c-b[q].c)+Math.abs(a[p].r-b[q].r)===1) return true;
    return false;
  }
  function southOf(run){
    var m=-1; run.forEach(function(o){ if(o.r>m) m=o.r; }); return m;
  }
  for(i=0;i<n;i++) for(j=i+1;j<n;j++) if(touches(runs[i],runs[j])) parent[find(i)]=find(j);
  var groups={};
  for(i=0;i<n;i++){ var r=find(i); (groups[r]=groups[r]||[]).push(runs[i]); }
  var out=[];
  Object.keys(groups).forEach(function(k){
    var g=groups[k].slice().sort(function(a,b){ return southOf(b)-southOf(a); });
    var merged=[];
    g.forEach(function(run){ merged=merged.concat(run); });
    out.push(merged);
  });
  return out;
}
function stairFlights(stSrc, ldSrc){
  var src=stSrc||stairs, lands=ldSrc||landings;
  var by={}, list=[];
  src.forEach(function(dir,k){
    var a=k.split(':'), o={k:k,c:+a[0],r:+a[1],dir:dir|0};
    by[k]=o; list.push(o);
  });
  function fwd(o){ return (o.c+[0,1,0,-1][o.dir])+':'+(o.r+[-1,0,1,0][o.dir]); }
  function back(o){ return (o.c-[0,1,0,-1][o.dir])+':'+(o.r-[-1,0,1,0][o.dir]); }
  var used={}, runs=[];
  list.forEach(function(o){
    if(used[o.k]) return;
    var cur=o, g=0;
    while(g++<40){ var p=by[back(cur)]; if(!p||used[p.k]) break; cur=p; }
    var run=[];
    while(cur && !used[cur.k] && g++<80){
      used[cur.k]=1; run.push(cur);
      var nxt=by[fwd(cur)];
      if(!nxt){
        var lc=cur.c+[0,1,0,-1][cur.dir], lr=cur.r+[-1,0,1,0][cur.dir], lk=lc+':'+lr;
        if(!by[lk] && inBuilding(lc,lr) && !inFrontYard(lc,lr)){
          var nbrs=[[lc+1,lr],[lc-1,lr],[lc,lr+1],[lc,lr-1]];
          for(var i=0;i<4;i++){
            var q=by[nbrs[i][0]+':'+nbrs[i][1]];
            if(q&&!used[q.k]){ run.push({k:lk,c:lc,r:lr,dir:q.dir,virt:true}); nxt=q; break; }
          }
        }
        if(!nxt){
          var turn=[[cur.c+1,cur.r],[cur.c-1,cur.r],[cur.c,cur.r+1],[cur.c,cur.r-1]];
          for(var t=0;t<4;t++){
            var q2=by[turn[t][0]+':'+turn[t][1]];
            if(q2&&!used[q2.k]){ nxt=q2; break; }
          }
        }
      }
      cur=nxt;
    }
    if(run.length) runs.push(run);
  });
  runs=mergeStairRuns(runs);
  var info={}, extra=[];
  runs.forEach(function(run){
    var stepped=0;
    run.forEach(function(o,i){
      var prev=run[i-1];
      o.landing=!!(o.virt || (lands&&lands.has(o.k)) || (prev && prev.dir!==o.dir));
      if(!o.landing) stepped++;
    });
    var n=Math.max(1,stepped), si=0;
    run.forEach(function(o){
      var rec={idx:si, n:n, landing:o.landing, dir:o.dir, virt:!!o.virt, c:o.c, r:o.r};
      if(!o.landing) si++;
      info[o.k]=rec;
      if(o.virt) extra.push(rec);
    });
  });
  return {info:info, extra:extra, runs:runs};
}
// Terrace stair head: one rectangle over the parallel flights, door on the
// porch side, one sliding window, translucent sheet as the roof.
function stairHeadBox(flights){
  if(!stairs||!stairs.size) return null;
  var fl=flights||stairFlights(stairs,landings), topKey=null, topZ=-1;
  Object.keys(fl.info||{}).forEach(function(k){
    var inf=fl.info[k], z=(inf.idx||0)+(inf.landing?0.5:0);
    if(z>topZ){ topZ=z; topKey=k; }
  });
  if(!topKey) return null;
  var cells=[], colN={}, rowN={};
  stairs.forEach(function(d,k){ var a=k.split(':'); cells.push([+a[0],+a[1]]); });
  (fl.extra||[]).forEach(function(e){ cells.push([e.c,e.r]); });
  cells.forEach(function(cl){ colN[cl[0]]=(colN[cl[0]]||0)+1; rowN[cl[1]]=(rowN[cl[1]]||0)+1; });
  // Drop a lone turn tread sitting off the end of the flights, which would
  // otherwise stretch the roof over a whole extra bay. Only an outermost line
  // holding a single cell next to a line that carries a run goes, so straight
  // flights, switchbacks and L-shaped stairs all keep their full span.
  function band(counts){
    var keys=Object.keys(counts).map(Number).sort(function(a,b){ return a-b; });
    var lo=0, hi=keys.length-1;
    if(hi-lo>=2){
      if(counts[keys[lo]]===1 && counts[keys[lo+1]]>=2) lo++;
      if(counts[keys[hi]]===1 && counts[keys[hi-1]]>=2) hi--;
    }
    return [keys[lo],keys[hi]];
  }
  var cb=band(colN), rb=band(rowN);
  var c0=cb[0], c1=cb[1]+1, r0=rb[0], r1=rb[1]+1;
  var bx=(c0+c1)/2, by=(r0+r1)/2, px=0, py=0, pn=0, door=null;
  porchCells().forEach(function(cl){ px+=cl[0]+0.5; py+=cl[1]+0.5; pn++; });
  if(pn){
    px/=pn; py/=pn;
    // an ambiguous centroid (porch flooding under the stair) is no help
    if(px<c0-0.25||px>c1+0.25||py<r0-0.25||py>r1+0.25)
      door=Math.abs(px-bx)>=Math.abs(py-by)?(px<bx?'W':'E'):(py<by?'N':'S');
  }
  if(!door) door=['N','E','S','W'][stairs.get(topKey)|0];
  var win=['S','E','N','W'].filter(function(f){ return f!==door; })[0];
  return {c0:c0,c1:c1,r0:r0,r1:r1,door:door,win:win,top:topKey};
}
function makeTerracePlan(raw){
  raw=raw||{};
  var ed=new Map();
  (raw.edges instanceof Map?[...raw.edges.entries()]:(raw.e||raw.edges||[])).forEach(function(pair){
    if(!Array.isArray(pair)||!isPlanEdgeKey(pair[0])) return;
    var v=pair[1]||{}, above=/^(wall|door|sliderH|sliderV)$/.test(v.a)?v.a:null;
    if(v.b||above) ed.set(pair[0],{b:!!v.b,a:above});
  });
  return {
    authored:!!raw.authored,
    platform:raw.platform instanceof Set?new Set(raw.platform):new Set((raw.p||raw.platform||[]).filter(isPlanCellKey)),
    canopy:raw.canopy instanceof Set?new Set(raw.canopy):new Set((raw.c||raw.canopy||[]).filter(isPlanCellKey)),
    edges:ed
  };
}
function terraceCellBoundary(cells){
  var set={}, out=[];
  cells.forEach(function(k){ set[k]=1; });
  cells.forEach(function(k){
    var a=k.split(':'),c=+a[0],r=+a[1];
    [['h',c,r,0,-1],['h',c,r+1,0,1],['v',c,r,-1,0],['v',c+1,r,1,0]].forEach(function(e){
      if(!set[(c+e[3])+':'+(r+e[4])]) out.push(e[0]+':'+e[1]+':'+e[2]);
    });
  });
  return out;
}
function terraceFaceEdge(head,face){
  var c=Math.floor((head.c0+head.c1-1)/2), r=Math.floor((head.r0+head.r1-1)/2);
  if(face==='N') return kH(c,head.r0);
  if(face==='S') return kH(c,head.r1);
  if(face==='W') return kV(head.c0,r);
  return kV(head.c1,r);
}
function autoTerracePlan(flights){
  var head=stairHeadBox(flights), tp=makeTerracePlan();
  if(!head) return tp;
  for(var r=head.r0;r<head.r1;r++) for(var c=head.c0;c<head.c1;c++) tp.canopy.add(kC(c,r));
  // Push the canopy one setback bay off any stair-back building face so the
  // wall above sits on the plot line, not stacked on the porch-end GF wall.
  [...tp.canopy].forEach(function(ck){
    var a=ck.split(':'),c=+a[0],r=+a[1];
    ['h:'+c+':'+r,'h:'+c+':'+(r+1),'v:'+c+':'+r,'v:'+(c+1)+':'+r].forEach(function(ek){
      if(!isStairBackBuildingEdge(ek)) return;
      edgeSideCells(ek).forEach(function(cl){
        if(isNwSetbackCell(cl[0],cl[1])) tp.canopy.add(cl[0]+':'+cl[1]);
      });
    });
  });
  terraceCellBoundary(tp.canopy).forEach(function(k){ tp.edges.set(k,{b:false,a:'wall'}); });
  tp.edges.set(terraceFaceEdge(head,head.door),{b:false,a:'door'});
  tp.edges.set(terraceFaceEdge(head,head.win),{b:false,a:'sliderH'});
  [...tp.edges.keys()].forEach(function(k){
    var cur=tp.edges.get(k); if(!cur||cur.a==='door') return;
    if(isStairBackBuildingEdge(k)){ cur.a=null; if(cur.b) tp.edges.set(k,cur); else tp.edges.delete(k); return; }
    if(!isStairHeadOuterEdge(k)) return;
    cur.b=false; tp.edges.set(k,cur);
    var inner=porchEndEdgeForOuter(k)||porchEndEdgeFromCompound(k);
    if(!inner) return;
    var iv=tp.edges.get(inner)||{b:false,a:null};
    iv.b=true;
    if(iv.a&&iv.a!=='door') iv.a=null;
    tp.edges.set(inner,iv);
  });
  return splitStairTerraceEdges(tp);
}
function terraceBelowKey(key){
  if(isStairHeadOuterEdge(key)){
    var inner=porchEndEdgeForOuter(key)||porchEndEdgeFromCompound(key);
    if(inner) return inner;
  }
  return key;
}
function terraceAboveKey(key){
  if(isStairBackBuildingEdge(key)){
    var outer=compoundEdgeBeyondBuildingFace(key);
    if(outer) return outer;
  }
  return key;
}
// Keep wall-below on the porch-end / GF face and wall-above on the outer
// tower edge so 3D can extrude the 2D plan with no extra relocation.
function splitStairTerraceEdges(tp){
  if(!tp||!tp.edges) return tp;
  [...tp.edges.keys()].forEach(function(k){
    var v=tp.edges.get(k); if(!v) return;
    if(v.b && isStairHeadOuterEdge(k)){
      var inner=porchEndEdgeForOuter(k)||porchEndEdgeFromCompound(k);
      v.b=false;
      if(inner){
        var iv=tp.edges.get(inner)||{b:false,a:null};
        iv.b=true;
        if(iv.a&&iv.a!=='door') iv.a=null;
        tp.edges.set(inner,iv);
      }
      if(v.a) tp.edges.set(k,v); else tp.edges.delete(k);
    }
    v=tp.edges.get(k); if(!v) return;
    if(v.a && v.a!=='door' && isStairBackBuildingEdge(k)){
      var outer=compoundEdgeBeyondBuildingFace(k);
      if(!outer) return;
      var ov=tp.edges.get(outer)||{b:false,a:null};
      if(!ov.a) ov.a=v.a;
      ov.b=false;
      tp.edges.set(outer,ov);
      v.a=null;
      if(v.b) tp.edges.set(k,v); else tp.edges.delete(k);
    }
  });
  return tp;
}
function resolvedTerracePlan(flights){
  var tp=terracePlan&&terracePlan.authored?terracePlan:autoTerracePlan(flights);
  return splitStairTerraceEdges(tp);
}
function ensureTerraceAuthored(){
  if(terracePlan&&terracePlan.authored) return splitStairTerraceEdges(terracePlan);
  terracePlan=autoTerracePlan();
  terracePlan.authored=true;
  return terracePlan;
}
function serializeTerracePlan(){
  if(!terracePlan||!terracePlan.authored) return null;
  return {authored:true,p:[...terracePlan.platform],c:[...terracePlan.canopy],e:[...terracePlan.edges.entries()]};
}
function syncTerraceBtns(){
  document.querySelectorAll('[data-trb]').forEach(function(b){ b.classList.toggle('on',b.dataset.trb===terraceBrush); });
}
function terraceCellOp(c,r){
  if(c<0||c>=COLS||r<0||r>=ROWS) return;
  var tp=ensureTerraceAuthored(), k=kC(c,r);
  if(terraceBrush==='platform'){
    if(slabFill&&slabFill.has(k)){ toast('This cell already has a slab cover — add wall below on its perimeter edges'); return; }
    if(tp.platform.has(k)) tp.platform.delete(k);
    else {
      tp.platform.add(k);
      if(!inBuilding(c,r)) toast('Setback platform added — provide a wall below / column support and verify with a structural engineer');
    }
  } else if(terraceBrush==='canopy'){
    if(tp.canopy.has(k)) tp.canopy.delete(k); else tp.canopy.add(k);
  } else if(terraceBrush==='erase'){
    tp.platform.delete(k); tp.canopy.delete(k);
  } else toast('This terrace brush is for grid edges');
}
function applyStairBackHalf(key){
  var outer=isStairHeadOuterEdge(key)?key:(isStairBackBuildingEdge(key)?compoundEdgeBeyondBuildingFace(key):setbackStairOuterForInner(key));
  if(!outer) return false;
  var inner=porchEndEdgeForOuter(outer)||porchEndEdgeFromCompound(outer), tp=ensureTerraceAuthored();
  var ov=tp.edges.get(outer)||{b:false,a:null};
  ov.b=false;
  if(!ov.a) ov.a='wall';
  tp.edges.set(outer,ov);
  if(inner){
    var iv=tp.edges.get(inner)||{b:false,a:null};
    if(iv.a&&iv.a!=='door') iv.a=null;
    iv.b=true;
    tp.edges.set(inner,iv);
  }
  if(tallWalls) tallWalls.delete(outer);
  splitStairTerraceEdges(tp);
  return true;
}
function applyTerraceBrush(key, paint){
  if(terraceBrush==='halfBack') return applyStairBackHalf(key);
  if(terraceBrush==='platform'||terraceBrush==='canopy') return false;
  var tp=ensureTerraceAuthored(), brush=terraceBrush, src=key;
  if(brush==='wallBelow') key=terraceBelowKey(key);
  else if(brush==='wallAbove'||brush==='sliderH'||brush==='sliderV') key=terraceAboveKey(key);
  var cur=tp.edges.get(key)||{b:false,a:null};
  function stripMoved(flag){
    if(src===key) return;
    var mv=tp.edges.get(src); if(!mv) return;
    if(flag==='b') mv.b=false; else if(mv.a&&mv.a!=='door') mv.a=null;
    if(mv.b||mv.a) tp.edges.set(src,mv); else tp.edges.delete(src);
  }
  if(brush==='wallBelow'){
    cur.b=paint?true:!cur.b;
    if(cur.b && cur.a!=='door') cur.a=null;
    stripMoved('b');
  } else if(brush==='wallAbove'){
    if(paint) cur.a='wall'; else cur.a=cur.a==='wall'?null:'wall';
    if(cur.a) cur.b=false;
    if(cur.a) stripMoved('a');
  } else if(brush==='door'){
    if(paint) cur.a='door'; else cur.a=cur.a==='door'?null:'door';
  } else if(brush==='sliderH'){
    if(paint) cur.a='sliderH'; else cur.a=cur.a==='sliderH'?null:'sliderH';
    if(cur.a) cur.b=false;
    if(cur.a) stripMoved('a');
  } else if(brush==='sliderV'){
    if(paint) cur.a='sliderV'; else cur.a=cur.a==='sliderV'?null:'sliderV';
    if(cur.a) cur.b=false;
    if(cur.a) stripMoved('a');
  } else if(brush==='erase'){ cur.b=false; cur.a=null; }
  else return false;
  if(cur.b||cur.a) tp.edges.set(key,cur); else tp.edges.delete(key);
  splitStairTerraceEdges(tp);
  return true;
}
function terraceEdgeOp(key){
  if(terraceBrush==='halfBack'){
    if(applyStairBackHalf(key)) toast('Half backside — tower wall on the outer edge, wall below on the porch end (not in the tower)');
    else toast('Tap the outer stair-back edge or the porch-end wall');
    return;
  }
  if(terraceBrush==='platform'||terraceBrush==='canopy'){ toast('Platform and canopy brushes use grid cells'); return; }
  var src=key;
  applyTerraceBrush(key, false);
  if(terraceBrush==='wallBelow' && terraceBelowKey(src)!==src) toast('Wall below sits on the porch-end wall — it does not go up into the terrace tower');
  else if((terraceBrush==='wallAbove'||terraceBrush==='sliderH'||terraceBrush==='sliderV') && terraceAboveKey(src)!==src) toast('Tower wall stays on the outer / plot edge');
}
function applyAutoTerracePlan(){
  var next=autoTerracePlan();
  if(!next.canopy.size){ toast('Draw stairs first'); return false; }
  next.authored=true; terracePlan=next; syncTerraceBtns();
  toast('Editable terrace head created from the stairs');
  return true;
}
function stairWellKeys(){
  var set={};
  stairs.forEach(function(d,k){ set[k]=1; });
  stairFlights().extra.forEach(function(e){ set[e.c+':'+e.r]=1; });
  if(stairPlaceHasCanopy()){
    Object.keys(set).forEach(function(k){
      var a=k.split(':');
      if(!inBuilding(+a[0],+a[1])) delete set[k];
    });
  }
  if(slabFill) slabFill.forEach(function(k){ delete set[k]; });
  return set;
}
function stairPack(risers, goingFt, widthFt){
  var sc=stairCode(), riseIn=SLAB_FT*12, R=risers?riseIn/risers:0, treads=Math.max(0,risers-1), T=treads?(goingFt*12)/treads:0, B=2*R+T;
  return {
    risers:risers, treads:treads, riserIn:R, treadIn:T, blondel:B, code:sc.id,
    riserOk:R<=sc.maxR+0.04 && R>=sc.minR, treadOk:T>=sc.minT-0.04,
    blondelOk:B>=sc.bLo-0.2 && B<=sc.bHi, widthOk:(widthFt*12)>=sc.minW-0.4
  };
}
// Every flight is checked. Headline numbers come from the first failing flight, else the first one.
function stairDesignReport(){
  var fl=stairFlights(), runs=(fl.runs&&fl.runs.length)?fl.runs:[[]];
  var reps=runs.map(function(run){ return stairRunReport(fl, run); });
  var bad=reps.filter(function(r){ return !r.ok; })[0], rep=bad||reps[0], by={};
  reps.forEach(function(r){ Object.keys(r.by).forEach(function(k){ by[k]=r.by[k]; }); });
  rep.run=runs[0]; rep.all=[].concat.apply([],runs); rep.by=by; rep.ok=!bad;
  return rep;
}
function stairRunReport(fl, run){
  var going=[], lands=[], i, o;
  for(i=0;i<run.length;i++){ o=run[i]; if(o.landing) lands.push(o); else going.push(o); }
  var goingFt=going.length*ftPerCell, widthFt=ftPerCell, landingFt=lands.length?ftPerCell:0;
  var riseFt=SLAB_FT, riseIn=riseFt*12, minR=Math.ceil(riseIn/stairCode().maxR), bMid=(stairCode().bLo+stairCode().bHi)/2;
  var shown=stairPack(18, goingFt, widthFt);
  if(!shown.riserOk) shown=stairPack(minR, goingFt, widthFt);
  // the "extend the porch" advice is specific to the bundled porch stair
  var porchStair=(stairPlace==='se'||stairPlace==='str') && ftPerCell===3 && run.some(function(q){ return q.c===12&&q.r===15; });
  var hasExt=!porchStair||!!(stairs.has('10:16')||stairs.has('11:16')||stairs.has('12:16'));
  var targetGo=hasExt?goingFt:goingFt+ftPerCell, target=stairPack(18, targetGo, widthFt);
  var t17=stairPack(17, targetGo, widthFt);
  if(Math.abs(t17.blondel-bMid)<Math.abs(target.blondel-bMid) && t17.riserOk && t17.treadOk) target=t17;
  if(!target.riserOk){ var tm=stairPack(minR, targetGo, widthFt); if(tm.riserOk) target=tm; }
  var needPorchFt=hasExt?0:Math.max(0, +(15-goingFt).toFixed(1));
  var landAt= -1;
  for(i=0;i<run.length;i++){ if(run[i].landing){ landAt=i; break; } }
  var f1=[], f2=[];
  for(i=0;i<run.length;i++){
    if(run[i].landing) continue;
    if(landAt<0||i<landAt) f1.push(run[i]); else f2.push(run[i]);
  }
  var n1=f2.length?Math.round(shown.risers*f1.length/Math.max(1,f1.length+f2.length)):shown.risers;
  if(f1.length&&f2.length){ n1=Math.max(f1.length, Math.min(shown.risers-f2.length, n1)); }
  var n2=shown.risers-n1, rAcc=0;
  function give(cells, n){
    if(!cells.length||n<=0) return;
    var base=Math.floor(n/cells.length), rem=n%cells.length, j;
    for(j=0;j<cells.length;j++){
      var st=base+(j<rem?1:0);
      cells[j].steps=st; cells[j].z0=rAcc/shown.risers; cells[j].z1=(rAcc+st)/shown.risers; rAcc+=st;
    }
  }
  give(f1, n1);
  for(i=0;i<lands.length;i++){ lands[i].steps=0; lands[i].z0=rAcc/shown.risers; lands[i].z1=rAcc/shown.risers; }
  give(f2, n2);
  var by={};
  run.forEach(function(c){
    var key=c.k||(c.c+':'+c.r); by[key]=c;
    var rec=fl.info[key];
    if(rec){ rec.steps=c.steps||0; rec.z0=c.z0; rec.z1=c.z1; }
  });
  var ok=shown.riserOk&&shown.treadOk&&shown.blondelOk&&shown.widthOk;
  var ghost=needPorchFt>0?[[10,16],[11,16],[12,16]]:[];
  return {riseFt:riseFt, riseIn:riseIn, goingFt:goingFt, widthFt:widthFt, landingFt:landingFt, widthIn:widthFt*12,
    shown:shown, target:target, needPorchFt:needPorchFt, hasExt:hasExt, ok:ok, ghost:ghost, by:by, run:run, fl:fl};
}
function stairArriveName(s, n){
  if(s===n-1) return 'Terrace';
  return (s===0?'1st':(s===1?'2nd':'3rd'))+' floor lobby';
}
function stairClimbPath(H, storeys){
  var pts=[], s, i, o, k, t, x, y, z0, z1, n, dc=[0,1,0,-1], dr=[-1,0,1,0];
  function addRun(run, base){
    for(i=0;i<run.length;i++){
      o=run[i];
      if(base>0 && !inUpperFloor(o.c,o.r)) continue;
      z0=base+H*(o.z0||0);
      z1=base+H*(o.landing?(o.z0||0):(o.z1!=null?o.z1:1));
      n=o.landing?2:Math.max(3,o.steps||4);
      for(k=0;k<=n;k++){
        t=k/n; x=o.c+0.5; y=o.r+0.5;
        if(!o.landing){ x+=dc[o.dir||0]*(t-0.5)*0.72; y+=dr[o.dir||0]*(t-0.5)*0.72; }
        pts.push({x:x,y:y,z:z0+(z1-z0)*t, floor:Math.round(base/H), land:!!o.landing});
      }
    }
  }
  for(s=0;s<storeys;s++){
    var src=stairStoreySource(s);
    withStairSrc(src.st, src.ld, function(){
      var rep=stairDesignReport();
      if(rep&&rep.run) addRun(rep.run, s*H);
    });
  }
  return pts;
}
function stairMapFromList(arr){
  var m=new Map(); (arr||[]).forEach(function(e){ m.set(e[0], e[1]); });
  return m;
}
function stairStoreySource(sy){
  var p=stairPlace?stairPlaceSpec(stairPlace):null;
  if(sy>0 && p && p.upperSt){
    return {st:stairMapFromList(p.upperSt), ld:new Set(p.upperLd||[])};
  }
  return {st:stairs, ld:landings};
}
function withStairSrc(st, ld, fn){
  var a=stairs, b=landings;
  stairs=st; landings=ld;
  try{ return fn(); } finally { stairs=a; landings=b; }
}
function rotCell(c,r,lx,ly,rot){
  var x=lx-0.5, y=ly-0.5;
  if(rot===1){ var t=x; x=-y; y=t; }
  else if(rot===2){ x=-x; y=-y; }
  else if(rot===3){ var t=x; x=y; y=-t; }
  return [c+0.5+x, r+0.5+y];
}
function _isoAABB(c,r,lx0,ly0,lx1,ly1,rot){
  var pts=[[lx0,ly0],[lx1,ly0],[lx1,ly1],[lx0,ly1]].map(function(p){ return rotCell(c,r,p[0],p[1],rot); });
  var xs=pts.map(function(p){return p[0];}), ys=pts.map(function(p){return p[1];});
  return {x0:Math.min.apply(null,xs), x1:Math.max.apply(null,xs), y0:Math.min.apply(null,ys), y1:Math.max.apply(null,ys)};
}
function _isoBox(b,z0,z1,col){
  return polyStr([iso(b.x0,b.y1,z0),iso(b.x1,b.y1,z0),iso(b.x1,b.y1,z1),iso(b.x0,b.y1,z1)], darkHex(col,0.82),'#7a868c',0.45)
    + polyStr([iso(b.x1,b.y0,z0),iso(b.x1,b.y1,z0),iso(b.x1,b.y1,z1),iso(b.x1,b.y0,z1)], darkHex(col,0.7),'#7a868c',0.45)
    + polyStr([iso(b.x0,b.y0,z1),iso(b.x1,b.y0,z1),iso(b.x1,b.y1,z1),iso(b.x0,b.y1,z1)], col,'#7a868c',0.45);
}
function planBadge(p,x,y,txt,fill){
  var w=Math.max(18, String(txt).length*6.4+8);
  p.push('<rect x="'+(x-w/2)+'" y="'+(y-8)+'" width="'+w+'" height="16" rx="3" fill="'+fill+'"/>');
  p.push('<text x="'+x+'" y="'+(y+3.5)+'" font-size="8" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">'+txt+'</text>');
}
function _isoDoorLeaf(t,c,r,s,fr,H){
  var L=0.85, hx,hy,cx,cy,ox,oy;
  if(t==='h'){ if(s<2){ hx=c; hy=r; cx=1; cy=0; ox=0; oy=(s===0?1:-1); } else { hx=c+1; hy=r; cx=-1; cy=0; ox=0; oy=(s===2?1:-1); } }
  else { if(s<2){ hx=c; hy=r; cx=0; cy=1; ox=(s===0?1:-1); oy=0; } else { hx=c; hy=r+1; cx=0; cy=-1; ox=(s===2?1:-1); oy=0; } }
  var a0=Math.atan2(cy,cx), a1=Math.atan2(oy,ox);
  while(a1-a0>Math.PI)a1-=2*Math.PI; while(a1-a0<-Math.PI)a1+=2*Math.PI;
  var a=a0+(a1-a0)*fr, tx=hx+L*Math.cos(a), ty=hy+L*Math.sin(a), dh=H*0.9;
  var b0=iso(hx,hy,0), b1=iso(tx,ty,0), t1=iso(tx,ty,dh), t0=iso(hx,hy,dh);
  var hx2=hx+L*Math.cos(a)*0.86, hy2=hy+L*Math.sin(a)*0.86, hp=iso(hx2,hy2,dh*0.48);
  return polyStr([b0,b1,t1,t0],'#efebe9','#78909c',1.05)+'<circle cx="'+hp[0].toFixed(1)+'" cy="'+hp[1].toFixed(1)+'" r="2.1" fill="#b0bec5" stroke="#546e7a" stroke-width="0.6"/>';
}
function _isoWinGrill(t,x0,y0,x1,y1,z0,z1){
  var out=[], i, w=0.016, g='#b0bec5', e='#78909c', hi='#eceff1';
  function barH(xa,ya,xb,yb,z){ out.push(polyStr([iso(xa,ya,z),iso(xb,yb,z),iso(xb,yb,z+w),iso(xa,ya,z+w)], hi,e,0.45,0.92)); }
  function barV(x,y,za,zb,dx,dy){ out.push(polyStr([iso(x,y,za),iso(x+dx,y+dy,za),iso(x+dx,y+dy,zb),iso(x,y,zb)], g,e,0.45,0.9)); }
  barH(x0,y0,x1,y1,z0); barH(x0,y0,x1,y1,z1-w);
  for(i=1;i<=3;i++) barH(x0,y0,x1,y1, z0+(z1-z0)*i/4);
  if(t==='h'){
    barV(x0,y0,z0,z1,w,0); barV(x1-w,y0,z0,z1,w,0);
    barV(x0+(x1-x0)/3,y0,z0,z1,w,0); barV(x0+(x1-x0)*2/3,y0,z0,z1,w,0);
  } else {
    barV(x0,y0,z0,z1,0,w); barV(x0,y1-w,z0,z1,0,w);
    barV(x0,y0+(y1-y0)/3,z0,z1,0,w); barV(x0,y0+(y1-y0)*2/3,z0,z1,0,w);
  }
  return out.join('');
}
function _isoWindowPanel(t,x0,y0,x1,y1,H,type,key,Hls,Hslab){
  var kind=winType(type), lower=winHasLower(type)?kind:null, clere=winHasClere(type);
  var vertical=lower==='S'&&winAspect(type)==='vertical';
  var z0=lower==='V'?H*0.55:vertical?H*0.18:H*0.22, z1=vertical?H*0.92:H*0.82, out=[];
  var wallCol=t==='v'?'#c9d0d4':'#bcc4c9';
  if(vertical){
    var ox0=x0,oy0=y0,ox1=x1,oy1=y1, a=0.24,b=0.76;
    x0=ox0+(ox1-ox0)*a; y0=oy0+(oy1-oy0)*a;
    x1=ox0+(ox1-ox0)*b; y1=oy0+(oy1-oy0)*b;
    out.push(polyStr([iso(ox0,oy0,0),iso(x0,y0,0),iso(x0,y0,H),iso(ox0,oy0,H)],wallCol,'#8a959b',1));
    out.push(polyStr([iso(x1,y1,0),iso(ox1,oy1,0),iso(ox1,oy1,H),iso(x1,y1,H)],wallCol,'#8a959b',1));
  }
  if(!lower){
    out.push(polyStr([iso(x0,y0,0),iso(x1,y1,0),iso(x1,y1,H),iso(x0,y0,H)], wallCol,'#8a959b',1));
  } else {
    out.push(polyStr([iso(x0,y0,0),iso(x1,y1,0),iso(x1,y1,z0),iso(x0,y0,z0)], wallCol,'#8a959b',1));
    out.push(polyStr([iso(x0,y0,z1),iso(x1,y1,z1),iso(x1,y1,H),iso(x0,y0,H)], wallCol,'#8a959b',1));
  }
  var slide=_winSlide(key||'');
  var sides={ox:0,oy:0,ix:0,iy:0};
  if(key){ var ka=key.split(':'); sides=edgeSides(ka[0],+ka[1],+ka[2]); }
  var go=0.08, si=0.07;
  var gx0=x0+sides.ox*go, gy0=y0+sides.oy*go, gx1=x1+sides.ox*go, gy1=y1+sides.oy*go;
  var sx0=x0+sides.ix*si, sy0=y0+sides.iy*si, sx1=x1+sides.ix*si, sy1=y1+sides.iy*si;
  if(lower==='S'){
    if(LY.sash!==false){
      var half=0.5, u=slide*0.5;
      if(t==='h'){ var xa=sx0+u, xb=xa+half; out.push(polyStr([iso(xa,sy0,z0),iso(xb,sy0,z0),iso(xb,sy0,z1),iso(xa,sy0,z1)], '#9cc0ea','#1e5fa8',1.15,0.55));
        out.push(polyStr([iso(sx0+half,sy0,z0),iso(sx1,sy0,z0),iso(sx1,sy0,z1),iso(sx0+half,sy0,z1)], '#bfe0ef','#4a90c2',0.8,0.38)); }
      else { var ya=sy0+u, yb=ya+half; out.push(polyStr([iso(sx0,ya,z0),iso(sx0,yb,z0),iso(sx0,yb,z1),iso(sx0,ya,z1)], '#9cc0ea','#1e5fa8',1.15,0.55));
        out.push(polyStr([iso(sx0,sy0+half,z0),iso(sx0,sy1,z0),iso(sx0,sy1,z1),iso(sx0,sy0+half,z1)], '#bfe0ef','#4a90c2',0.8,0.38)); }
    }
  } else if(lower==='A'){
    if(LY.sash!==false){
      var tip=slide ? (0.12+0.18*Math.sin(slide*Math.PI)) : 0.04;
      out.push(polyStr([iso(x0,y0,z1),iso(x1,y1,z1),iso(x1+sides.ox*tip,y1+sides.oy*tip,z0),iso(x0+sides.ox*tip,y0+sides.oy*tip,z0)], '#bfe6df','#00897b',1.1,0.55));
    }
  } else if(lower==='V'){
    if(LY.sash!==false){
      var vtip=slide ? (0.08+0.20*Math.min(1,slide)) : 0.03;
      out.push(polyStr([iso(sx0,sy0,z1),iso(sx1,sy1,z1),iso(sx1+sides.ox*vtip,sy1+sides.oy*vtip,z0),iso(sx0+sides.ox*vtip,sy0+sides.oy*vtip,z0)], '#ffe0b2','#ef6c00',1.05,0.48));
      for(var li=1;li<=3;li++){
        var za=z0+(z1-z0)*(li-0.28)/4, zb=z0+(z1-z0)*(li+0.18)/4, to=vtip*(1-(li-0.4)/4);
        out.push(polyStr([iso(sx0+sides.ox*to,sy0+sides.oy*to,za),iso(sx1+sides.ox*to,sy1+sides.oy*to,za),iso(sx1+sides.ox*to*0.65,sy1+sides.oy*to*0.65,zb),iso(sx0+sides.ox*to*0.65,sy0+sides.oy*to*0.65,zb)], '#ffcc80','#e65100',0.85,0.72));
      }
    }
  } else if(lower==='F'){
    if(LY.sash!==false) out.push(polyStr([iso(sx0,sy0,z0),iso(sx1,sy1,z0),iso(sx1,sy1,z1),iso(sx0,sy0,z1)], '#cfd8dc','#546e7a',1.05,0.45));
  }
  if(lower && LY.grill && winHasGrill(type)) out.push(_isoWinGrill(t,gx0,gy0,gx1,gy1,z0,z1));
  if(Hls && Hslab && Hslab>Hls){
    out.push(polyStr([iso(x0,y0,H),iso(x1,y1,H),iso(x1,y1,Hls),iso(x0,y0,Hls)], '#d7ccc8','#8d6e63',1));
    var upCol=darkHex(wallCol,0.92);
    if(!clere){
      out.push(polyStr([iso(x0,y0,Hls),iso(x1,y1,Hls),iso(x1,y1,Hslab),iso(x0,y0,Hslab)], upCol,'#8a959b',1));
    } else {
      var m=0.07, cz0=Hls+0.015, cz1=Hslab-0.03, ctip=0.12+(slide?0.18*Math.min(1,slide):0);
      var ox=sides.ox*ctip, oy=sides.oy*ctip, fx=sides.ox*0.05, fy=sides.oy*0.05;
      function jamb(a0,b0,a1,b1){ out.push(polyStr([iso(a0,b0,Hls),iso(a1,b1,Hls),iso(a1,b1,Hslab),iso(a0,b0,Hslab)], upCol,'#6b7981',1)); }
      if(t==='h'){
        jamb(x0,y0,x0+m,y0); jamb(x1-m,y0,x1,y0);
        out.push(polyStr([iso(x0+m,y0,Hls),iso(x1-m,y0,Hls),iso(x1-m,y0,cz0),iso(x0+m,y0,cz0)], upCol,'#6b7981',1));
        out.push(polyStr([iso(x0+m,y0,cz1),iso(x1-m,y0,cz1),iso(x1-m,y0,Hslab),iso(x0+m,y0,Hslab)], upCol,'#6b7981',1));
        out.push(polyStr([iso(x0+m+fx,y0+fy,cz0),iso(x1-m+fx,y0+fy,cz0),iso(x1-m+fx,y0+fy,cz1),iso(x0+m+fx,y0+fy,cz1)], '#4a148c','#311b92',1.4));
        if(LY.sash!==false){
          out.push(polyStr([iso(x0+m+ox,y0+oy,cz1),iso(x1-m+ox,y0+oy,cz1),iso(x1-m+ox,y0+oy,cz0),iso(x0+m+ox,y0+oy,cz0)], '#4fc3f7','#01579b',1.6,0.82));
          var mid=x0+(x1-x0)/2;
          out.push(polyStr([iso(mid-0.03+ox,y0+oy,cz0),iso(mid+0.03+ox,y0+oy,cz0),iso(mid+0.03+ox,y0+oy,cz1),iso(mid-0.03+ox,y0+oy,cz1)], '#0277bd','#01579b',1));
        }
      } else {
        jamb(x0,y0,x0,y0+m); jamb(x0,y1-m,x0,y1);
        out.push(polyStr([iso(x0,y0+m,Hls),iso(x0,y1-m,Hls),iso(x0,y1-m,cz0),iso(x0,y0+m,cz0)], upCol,'#6b7981',1));
        out.push(polyStr([iso(x0,y0+m,cz1),iso(x0,y1-m,cz1),iso(x0,y1-m,Hslab),iso(x0,y0+m,Hslab)], upCol,'#6b7981',1));
        out.push(polyStr([iso(x0+fx,y0+m+fy,cz0),iso(x0+fx,y1-m+fy,cz0),iso(x0+fx,y1-m+fy,cz1),iso(x0+fx,y0+m+fy,cz1)], '#4a148c','#311b92',1.4));
        if(LY.sash!==false){
          out.push(polyStr([iso(x0+ox,y0+m+oy,cz1),iso(x0+ox,y1-m+oy,cz1),iso(x0+ox,y1-m+oy,cz0),iso(x0+ox,y0+m+oy,cz0)], '#4fc3f7','#01579b',1.6,0.82));
          var midy=y0+(y1-y0)/2;
          out.push(polyStr([iso(x0+ox,midy-0.03+oy,cz0),iso(x0+ox,midy+0.03+oy,cz0),iso(x0+ox,midy+0.03+oy,cz1),iso(x0+ox,midy-0.03+oy,cz1)], '#0277bd','#01579b',1));
        }
      }
    }
  }
  return out.join('');
}
function _isoJaliPanel(t,x0,y0,x1,y1,H){
  var out=[], fill='#c5cdd2', edge='#78909c';
  out.push(polyStr([iso(x0,y0,0),iso(x1,y1,0),iso(x1,y1,H),iso(x0,y0,H)], fill,edge,0.9,0.42));
  var cols=5, rows=7, i, j;
  for(i=0;i<=cols;i++){
    var u=i/cols, xa=x0+(x1-x0)*u, ya=y0+(y1-y0)*u;
    var a=iso(xa,ya,0.02), b=iso(xa,ya,H-0.02);
    out.push('<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="#90a4ae" stroke-width="1.15"/>');
  }
  for(j=0;j<=rows;j++){
    var z=H*(j/rows);
    var c=iso(x0,y0,z), d=iso(x1,y1,z);
    out.push('<line x1="'+c[0].toFixed(1)+'" y1="'+c[1].toFixed(1)+'" x2="'+d[0].toFixed(1)+'" y2="'+d[1].toFixed(1)+'" stroke="#b0bec5" stroke-width="1.05"/>');
  }
  return out.join('');
}
function renderIso(){
  refreshWinCodes();
  _isoShade=LY.wire?'wire':(LY.xray?'xray':'solid');
  var dark3d=(document.documentElement.getAttribute('data-theme')==='dark')||!!LY.night;
  var ex=(isoWallH||0.62)/0.62; // slider exaggerates fixed 10.5 ft stack
  var Hlo=isoZ(SITE.wallLo)*ex, Hls=isoZ(SITE.wallLo+SITE.loftSlab)*ex, H=isoZ(SLAB_FT)*ex, Hc=isoZ(SITE.compoundH||5)*ex;
  var p=[]; _fitIso(H); var ROOMS=computeRooms(); var cc={};
  ROOMS.forEach(function(rm){ var col=TYPECOL[rm.type]||TYPECOL.other; rm.cells.forEach(function(cl){ cc[cl[0]+':'+cl[1]]=col; }); });
  var isoSet=null, hiSet=null;
  if(isolateCells&&isolateCells.length){ isoSet={}; isolateCells.forEach(function(cl){isoSet[cl[0]+':'+cl[1]]=1;}); }
  if(inspectSel&&inspectSel.kind==='room'&&inspectSel.cells){ hiSet={}; inspectSel.cells.forEach(function(cl){hiSet[cl[0]+':'+cl[1]]=1;}); }
  p.push('<rect x="0" y="0" width="'+(_ISO.cw||920)+'" height="'+(_ISO.ch||640)+'" fill="'+(dark3d?'#1a1d21':'#ffffff')+'"/>');
  // plot ground (one poly) + building cells only — faster orbit
  p.push(polyStr([iso(0,0,0),iso(COLS,0,0),iso(COLS,ROWS,0),iso(0,ROWS,0)], dark3d?'#2a3328':'#dfe8d8', dark3d?'#3d4a38':'#c5d0bc',0.6));
  // transparent floor-level pick layer (bottom): lets a tap select a room/cell in 3D when no slab or furniture covers it
  for(var _fpr=0;_fpr<ROWS;_fpr++)for(var _fpc=0;_fpc<COLS;_fpc++){ if(!inBuilding(_fpc,_fpr))continue; var _q0=iso(_fpc,_fpr,0),_q1=iso(_fpc+1,_fpr,0),_q2=iso(_fpc+1,_fpr+1,0),_q3=iso(_fpc,_fpr+1,0); p.push('<polygon class="isofloorpick" data-cell="'+_fpc+':'+_fpr+'" points="'+_q0[0].toFixed(1)+','+_q0[1].toFixed(1)+' '+_q1[0].toFixed(1)+','+_q1[1].toFixed(1)+' '+_q2[0].toFixed(1)+','+_q2[1].toFixed(1)+' '+_q3[0].toFixed(1)+','+_q3[1].toFixed(1)+'" fill="#000" fill-opacity="0" stroke="none"/>'); }
  for(var r=SITE.offR;r<SITE.offR+SITE.bRows;r++)for(var c=SITE.offC;c<SITE.offC+SITE.bCols;c++){
    var fk=c+':'+r, col=cc[fk]||'#eceef0';
    if(isoSet) col=isoSet[fk]?'#ffe082':'#d5d8dc';
    else if(hiSet&&hiSet[fk]) col='#b3e5fc';
    p.push(polyStr([iso(c,r,0),iso(c+1,r,0),iso(c+1,r+1,0),iso(c,r+1,0)], col,'#e0e4e7',0.5));
  }
  if(isoSet) isolateCells.forEach(function(cl){
    p.push(polyStr([iso(cl[0],cl[1],0.02),iso(cl[0]+1,cl[1],0.02),iso(cl[0]+1,cl[1]+1,0.02),iso(cl[0],cl[1]+1,0.02)], 'none','#7c4dff',2.2));
  });
  if(animState.tour){ animState.tour.forEach(function(cl){ p.push(polyStr([iso(cl[0],cl[1],0),iso(cl[0]+1,cl[1],0),iso(cl[0]+1,cl[1]+1,0),iso(cl[0],cl[1]+1,0)], '#ffd54f','#f9a825',0.5,0.45)); }); }
  var stand=[];
  walls.forEach(function(k){ if(doors.has(k))return; var a=k.split(':'),t=a[0],c=+a[1],r=+a[2],x0,y0,x1,y1; if(t==='h'){x0=c;y0=r;x1=c+1;y1=r;}else{x0=c;y0=r;x1=c;y1=r+1;}
    var compound=isCompoundLook(k); if(compound&&!LY.compound)return;
    var midc=(x0+x1)/2, midr=(y0+y1)/2;
    var bldgWall=!compound && (inBuilding(Math.floor(midc-(t==='v'?0.01:0)), Math.floor(midr-(t==='h'?0.01:0))) || inBuilding(Math.floor(midc-0.5), Math.floor(midr-0.5)));
    stand.push({d:_depth(midc,midr,(compound?Hc:H)*0.5),kind:'w',t:t,k:k,x0:x0,y0:y0,x1:x1,y1:y1,compound:compound,bldg:bldgWall}); });
  if(beams) beams.forEach(function(kind,k){
    var g=edgeXY(k), hide=kind!=='drop', z1=H, z0=hide?H-isoZ(BEAM_SLAB_FT)*ex:H-isoZ(BEAM_DROP_FT)*ex;
    stand.push({d:_depth((g.x0+g.x1)/2,(g.y0+g.y1)/2,H+0.08),kind:'beam',k:k,hide:hide,box:beamBox(k),z0:z0,z1:z1});
  });
  var cgateKeys={};
  if(LY.compound) compoundGateRuns().forEach(function(run){
    Object.keys(run.keys).forEach(function(k){ cgateKeys[k]=1; });
    stand.push({d:_depth(run.mx,run.my,Hc*0.45),kind:'cgate',run:run});
  });
  doors.forEach(function(v,k){ var gate=isCompoundEdge(k); if(gate&&!LY.compound)return;
    if(cgateKeys[k]) return;
    var a=k.split(':'),t=a[0],c=+a[1],r=+a[2],x0,y0,x1,y1; if(t==='h'){x0=c;y0=r;x1=c+1;y1=r;}else{x0=c;y0=r;x1=c;y1=r+1;} stand.push({d:_depth((x0+x1)/2,(y0+y1)/2,H*0.4),kind:'d',t:t,k:k,v:v,x0:x0,y0:y0,x1:x1,y1:y1,c:c,r:r,gate:gate}); });
  furniture.forEach(function(v,k){ if(typeof ELEC_TYPES!=='undefined'&&ELEC_TYPES[v.t])return; if(!LY.furniture && v.t!=='column') return; var a=k.split(':'); stand.push({d:_depth(+a[0]+0.5,+a[1]+0.5,v.t==='column'?H*0.5:0.15),kind:'f',ty:v.t,c:+a[0],r:+a[1],rot:v.r||0}); });
  var stairRep=stairs.size?stairDesignReport():null;
  var flights=stairRep?stairRep.fl:stairFlights();
  var tp=resolvedTerracePlan(flights), terraceZ=stairStoreys*H, terraceTop=terraceZ+isoZ(7)*ex;
  function pushStair(c,r,dir,inf,zOff,storey){
    var z0=inf.z0!=null?inf.z0:(inf.idx||0)/Math.max(1,inf.n||1);
    var z1=inf.z1!=null?inf.z1:((inf.idx||0)+1)/Math.max(1,inf.n||1);
    var off=zOff||0;
    var zmid=off+H*((z0+z1)*0.5);
    stand.push({d:_depth(c+0.5,r+0.5,zmid),kind:'st',c:c,r:r,dir:dir,idx:inf.idx,n:inf.n,landing:!!inf.landing,steps:inf.steps,z0:z0,z1:z1,zOff:off,storey:storey||0});
  }
  stairs.forEach(function(dir,k){ var a=k.split(':'),c=+a[0],r=+a[1], inf=flights.info[k]||{idx:0,n:1,landing:false}; pushStair(c,r,dir,inf,0,0); });
  flights.extra.forEach(function(e){ pushStair(e.c,e.r,e.dir,e,0,0); });
  if(stairStoreys>1){
    for(var sy=1;sy<stairStoreys;sy++){
      (function(storey){
        var src=stairStoreySource(storey);
        withStairSrc(src.st, src.ld, function(){
          var repU=stairDesignReport(), flU=repU.fl;
          src.st.forEach(function(dir,k){
            var a=k.split(':'),c=+a[0],r=+a[1];
            if(!inUpperFloor(c,r)) return;
            var inf=flU.info[k]||{idx:0,n:1,landing:false};
            pushStair(c,r,dir,inf,storey*H,storey);
          });
          (flU.extra||[]).forEach(function(e){
            if(!inUpperFloor(e.c,e.r)) return;
            pushStair(e.c,e.r,e.dir,e,storey*H,storey);
          });
        });
      })(sy);
    }
  }
  // loft slabs + roof + bath mini slabs as depth-sorted tops
  if(LY.loft) lofts.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1]; stand.push({d:_depth(c+0.5,r+0.5,Hls),kind:'loft',c:c,r:r}); });
  var bathLoftCells={};
  if(LY.bathloft) bathLoftSplits(ROOMS).forEach(function(s){ s.bath.cells.forEach(function(cl){ bathLoftCells[cl[0]+':'+cl[1]]=1; }); });
  if(LY.slab){ var porchSet={}; porchCells().forEach(function(cl){ porchSet[cl[0]+':'+cl[1]]=1; });
    var well=stairWellKeys();
    for(var br=0;br<ROWS;br++)for(var bc=0;bc<COLS;bc++){
    if(!inSlabFootprint(bc,br)) continue;
    if(slabFill&&slabFill.has(bc+':'+br)){ stand.push({d:_depth(bc+0.5,br+0.5,H+0.02),kind:'slab',c:bc,r:br,porch:false,hang:!inBuilding(bc,br)}); continue; }
    if(well[bc+':'+br]||(skyOpen&&skyOpen.has(bc+':'+br))){ stand.push({d:_depth(bc+0.5,br+0.5,H+0.04),kind:'slabopen',c:bc,r:br,sky:!!(skyOpen&&skyOpen.has(bc+':'+br))}); continue; }
    if(bathLoftCells[bc+':'+br]) continue;
    stand.push({d:_depth(bc+0.5,br+0.5,H+0.02),kind:'slab',c:bc,r:br,porch:!!porchSet[bc+':'+br],hang:!inBuilding(bc,br)});
  } }
  if(stairStoreys>1){
    for(var sy=1;sy<stairStoreys;sy++){
      var zW=sy*H, zS=(sy+1)*H;
      walls.forEach(function(k){
        if(doors.has(k)||isCompoundLook(k)) return;
        var te=tp.edges.get(k); if(te&&te.b&&!te.a) return;
        var a=k.split(':'),t=a[0],c=+a[1],r=+a[2],x0,y0,x1,y1;
        if(t==='h'){x0=c;y0=r;x1=c+1;y1=r;}else{x0=c;y0=r;x1=c;y1=r+1;}
        var midc=(x0+x1)/2, midr=(y0+y1)/2;
        if(!(inUpperFloor(Math.floor(midc-(t==='v'?0.01:0)), Math.floor(midr-(t==='h'?0.01:0))) || inUpperFloor(Math.floor(midc-0.5), Math.floor(midr-0.5)))) return;
        stand.push({d:_depth(midc,midr,zW+H*0.5),kind:'wghost',t:t,x0:x0,y0:y0,x1:x1,y1:y1,z0:zW,z1:zS});
      });
      furniture.forEach(function(v,k){
        if(v.t!=='column') return;
        var a=k.split(':'); if(!inUpperFloor(+a[0],+a[1])) return;
        stand.push({d:_depth(+a[0]+0.5,+a[1]+0.5,zW+H*0.5),kind:'f',ty:'column',c:+a[0],r:+a[1],rot:0,zOff:zW});
      });
      if(LY.slab){
        var wellU=stairWellKeys();
        if(stairPlaceSpec().upperSt){
          withStairSrc(stairStoreySource(sy).st, stairStoreySource(sy).ld, function(){ wellU=stairWellKeys(); });
        }
        for(var br2=SITE.offR;br2<SITE.offR+SITE.bRows;br2++)for(var bc2=SITE.offC;bc2<SITE.offC+SITE.bCols;bc2++){
          if(!inUpperFloor(bc2,br2)) continue;
          if(wellU[bc2+':'+br2]){
            stand.push({d:_depth(bc2+0.5,br2+0.5,zS+0.04),kind:'slabopen',c:bc2,r:br2,z:zS+0.01});
            continue;
          }
          stand.push({d:_depth(bc2+0.5,br2+0.5,zS+0.02),kind:'slab',c:bc2,r:br2,z:zS,porch:false,hang:false});
        }
      }
    }
  }
  // Terrace construction is a straight extrude of the 2D terrace plan:
  // wall-below stops at the slab; wall-above / door / slider start at the slab.
  var supportCells=new Set(tp.platform); if(slabFill)slabFill.forEach(function(k){supportCells.add(k);});
  supportCells.forEach(function(k){
    var a=k.split(':'),c=+a[0],r=+a[1];
    stand.push({d:_depth(c+0.5,r+0.5,terraceZ+0.02),kind:'terraceslab',c:c,r:r,z:terraceZ});
  });
  tp.canopy.forEach(function(k){
    var a=k.split(':'),c=+a[0],r=+a[1];
    stand.push({d:_depth(c+0.5,r+0.5,terraceTop+0.02),kind:'terracecanopy',c:c,r:r,z:terraceTop});
  });
  tp.edges.forEach(function(v,k){
    var geom=edgeXY(k);
    if(v.b){
      if(!(walls.has(k) && !isCompoundLook(k)))
        stand.push({d:_depth((geom.x0+geom.x1)/2,(geom.y0+geom.y1)/2,terraceZ-H*0.5),kind:'terraceedge',part:'wallBelow',t:geom.t,k:k,x0:geom.x0,y0:geom.y0,x1:geom.x1,y1:geom.y1,z0:Math.max(0,terraceZ-H),z1:terraceZ});
    }
    if(v.a){
      var hideAbove=v.a!=='door'&&(isStairHeadOuterEdge(k)||isSetbackStairOuterEdge(k));
      stand.push({d:_depth((geom.x0+geom.x1)/2,(geom.y0+geom.y1)/2,(terraceZ+terraceTop)*0.5),kind:'terraceedge',part:v.a,t:geom.t,k:k,x0:geom.x0,y0:geom.y0,x1:geom.x1,y1:geom.y1,z0:terraceZ,z1:terraceTop,hide:hideAbove});
    }
  });
  if(LY.bathslab) ROOMS.forEach(function(rm){ if(rm.type!=='wet')return; rm.cells.forEach(function(cl){ if(bathLoftCells[cl[0]+':'+cl[1]])return; stand.push({d:_depth(cl[0]+0.5,cl[1]+0.5,H+0.06),kind:'bathslab',c:cl[0],r:cl[1]}); }); });
  if(LY.bathloft) bathLoftSplits(ROOMS).forEach(function(s){
    if(isoSet && !s.bath.cells.some(function(cl){return isoSet[cl[0]+':'+cl[1]];}) && !s.bed.cells.some(function(cl){return isoSet[cl[0]+':'+cl[1]];})) return;
    var z0=Hlo, z1=H-0.01, zMid=(z0+z1)*0.5;
    var bedTip=s.bed.label+' loft '+bathLoftBedLbl()+' deep × 5′5″ × 3′ high · strip against bedroom wall, opening at 7′';
    var wetTip=s.bath.label+' loft '+bathLoftWetLbl()+' deep × 5′5″ × 3′ high · strip toward washroom, use from above mini-slab';
    stand.push({d:_depth((s.bedBox.c0+s.bedBox.c1)/2,(s.bedBox.r0+s.bedBox.r1)/2,z0),kind:'bathloftfloor',box:s.bedBox});
    stand.push({d:_depth((s.wetBox.c0+s.wetBox.c1)/2,(s.wetBox.r0+s.wetBox.r1)/2,z0),kind:'bathlofthatch',box:s.wetBox,z0:z0,tip:wetTip,label:'OPEN'});
    stand.push({d:_depth((s.bedBox.c0+s.bedBox.c1)/2,(s.bedBox.r0+s.bedBox.r1)/2,zMid),kind:'bathloft',side:'bed',box:s.bedBox,openDir:s.dir,z0:z0,z1:z1,tip:bedTip,label:'Bed '+bathLoftBedLbl()+' OPEN'});
    if(s.alongX) stand.push({d:_depth(s.splitC,(s.r0+s.r1)/2,z0+isoZ(0.75)*ex),kind:'bathloftdiv',alongX:true,split:s.splitC,a0:s.r0,a1:s.r1,z0:z0,z1:z0+isoZ(1.5)*ex});
    else stand.push({d:_depth((s.c0+s.c1)/2,s.splitR,z0+isoZ(0.75)*ex),kind:'bathloftdiv',alongX:false,split:s.splitR,a0:s.c0,a1:s.c1,z0:z0,z1:z0+isoZ(1.5)*ex});
  });
  if(LY.chajja) windows.forEach(function(type,k){
    if(!winHasChajja(type)) return; if(isCompoundLook(k)&&!LY.compound) return;
    var a=k.split(':'),t=a[0],c=+a[1],r=+a[2], out=edgeOutward(t,c,r); if(!out) return;
    var x0,y0,x1,y1; if(t==='h'){x0=c;y0=r;x1=c+1;y1=r;} else {x0=c;y0=r;x1=c;y1=r+1;}
    var zh=Hlo*0.82;
    stand.push({d:_depth((x0+x1)/2+out.nx*0.2,(y0+y1)/2+out.ny*0.2,zh),kind:'chajja',x0:x0,y0:y0,x1:x1,y1:y1,nx:out.nx,ny:out.ny});
  });
  if(LY.rail) porchRailRuns().forEach(function(run){
    stand.push({d:_depth(run.mx,run.my,isoZ(3)*ex),kind:'railrun',run:run});
  });
  var dwarfRail=stairDwarfRailRun();
  if(dwarfRail) stand.push({d:_depth(dwarfRail.mx,dwarfRail.my,isoZ(3)*ex),kind:'railrun',run:dwarfRail});
  var tH=H*Math.max(1,stairStoreys), mH=isoZ(7)*ex, twI=0;
  eachTower(function(tw){
    var tint=TOWER_TINTS[twI++%TOWER_TINTS.length];
    towerEdgesOf(tw).forEach(function(e){
      var x0,y0,x1,y1;
      if(e.t==='h'){ x0=e.c; y0=e.r; x1=e.c+1; y1=e.r; } else { x0=e.c; y0=e.r; x1=e.c; y1=e.r+1; }
      stand.push({d:_depth((x0+x1)/2,(y0+y1)/2,tH*0.55),kind:'wtower',t:e.t,x0:x0,y0:y0,x1:x1,y1:y1,z0:0,z1:tH,tint:tint});
    });
    var mum=[...tw.m];
    if(!mum.length && tw.c.size) mum=[[...tw.c][0]];
    if(!mum.length) return;
    var tc=1e9,tr=1e9,tC=-1e9,tR=-1e9, mi;
    for(mi=0;mi<mum.length;mi++){ var ma=mum[mi].split(':'), cc=+ma[0], rr=+ma[1]; if(cc<tc)tc=cc; if(cc>tC)tC=cc; if(rr<tr)tr=rr; if(rr>tR)tR=rr; }
    stand.push({d:_depth((tc+tC+1)/2,(tr+tR+1)/2,tH+mH*0.5),kind:'mumty',c0:tc,r0:tr,c1:tC+1,r1:tR+1,z0:tH,z1:tH+mH,name:tw.n});
  });
  if(LY.slab){
    if(LY.ssroof){
      slabParapetRuns().concat(slabWellRailRuns()).forEach(function(run){
        stand.push({d:_depth(run.mx,run.my,H+isoZ(1.6)*ex),kind:'wellrail',run:run});
      });
    } else {
      slabParapetRuns().forEach(function(run){
        stand.push({d:_depth(run.mx,run.my,H+isoZ(1.6)*ex),kind:'parapet',run:run});
      });
      slabWellRailRuns().forEach(function(run){
        stand.push({d:_depth(run.mx,run.my,H+isoZ(1.6)*ex),kind:'wellrail',run:run});
      });
    }
  }
  stand.sort(function(A,B){return A.d-B.d;});
  stand.forEach(function(s){
    if(s.kind==='terraceslab'){
      var tsz=s.z, th=isoZ(0.45)*ex;
      p.push(polyStr([iso(s.c,s.r,tsz),iso(s.c+1,s.r,tsz),iso(s.c+1,s.r+1,tsz),iso(s.c,s.r+1,tsz)],'#d9dde0','#607d8b',1.1,0.96));
      p.push(polyStr([iso(s.c,s.r+1,tsz-th),iso(s.c+1,s.r+1,tsz-th),iso(s.c+1,s.r+1,tsz),iso(s.c,s.r+1,tsz)],'#aab4ba','#607d8b',0.8,0.94));
    } else if(s.kind==='terracecanopy'){
      var cz=s.z, co=0.035;
      p.push(polyStr([iso(s.c-co,s.r-co,cz),iso(s.c+1+co,s.r-co,cz),iso(s.c+1+co,s.r+1+co,cz),iso(s.c-co,s.r+1+co,cz)],'#b3e5fc','#0288d1',1.05,0.27));
      for(var cr=0;cr<=4;cr++){
        var cx=s.c+cr/4, ca=iso(cx,s.r-co,cz+0.004), cb=iso(cx,s.r+1+co,cz+0.004);
        p.push('<line x1="'+ca[0].toFixed(1)+'" y1="'+ca[1].toFixed(1)+'" x2="'+cb[0].toFixed(1)+'" y2="'+cb[1].toFixed(1)+'" stroke="#4fc3f7" stroke-width="0.75" opacity="0.85"/>');
      }
    } else if(s.kind==='terraceedge'){
      var hide=!!s.hide && s.part!=='door';
      var ez0=s.z0, ez1=s.z1, eh=ez1-ez0, ecol=s.part==='wallBelow'?'#aeb7bc':(hide?'#c4ccd1':'#b7c1c6'), eop=s.part==='wallBelow'?0.9:(hide?0.96:0.58);
      function ept(t,z){ return iso(s.x0+(s.x1-s.x0)*t,s.y0+(s.y1-s.y0)*t,z); }
      function epanel(a,b,z0,z1,fill,op){
        p.push(polyStr([ept(a,z0),ept(b,z0),ept(b,z1),ept(a,z1)],fill||ecol,'#546e7a',1,op==null?eop:op));
      }
      if(s.part==='wallBelow'||s.part==='wall'){
        epanel(0,1,ez0,ez1);
      } else if(s.part==='door'){
        var da=0.12,db=0.88,dt=ez0+eh*0.86;
        epanel(0,da,ez0,ez1); epanel(db,1,ez0,ez1); epanel(da,db,dt,ez1);
        epanel(da,db,ez0,dt,'#8d6e63',0.9);
        var dk=ept(db-0.09,ez0+eh*0.43);
        p.push('<circle cx="'+dk[0].toFixed(1)+'" cy="'+dk[1].toFixed(1)+'" r="1.8" fill="#ffd54f" stroke="#4e342e" stroke-width="0.7"/>');
      } else {
        var vertical=s.part==='sliderV', wa=vertical?0.28:0.08, wb=1-wa;
        var wz0=ez0+eh*(vertical?0.20:0.40), wz1=ez0+eh*(vertical?0.88:0.78), wm=(wa+wb)/2;
        epanel(0,wa,ez0,ez1); epanel(wb,1,ez0,ez1); epanel(wa,wb,ez0,wz0); epanel(wa,wb,wz1,ez1);
        epanel(wa,wm,wz0,wz1,'#81d4fa',0.62); epanel(wm,wb,wz0,wz1,'#b3e5fc',0.54);
        var m0=ept(wm,wz0),m1=ept(wm,wz1);
        p.push('<line x1="'+m0[0].toFixed(1)+'" y1="'+m0[1].toFixed(1)+'" x2="'+m1[0].toFixed(1)+'" y2="'+m1[1].toFixed(1)+'" stroke="#01579b" stroke-width="1.5"/>');
      }
    } else if(s.kind==='beam'){
      var bcol=s.hide?'#80cbc4':'#8d6e63', bop=s.hide?0.55:0.92, zt=s.z1+0.05;
      p.push(polyStr([iso(s.box.x0,s.box.y0,s.z0),iso(s.box.x1,s.box.y0,s.z0),iso(s.box.x1,s.box.y1,s.z0),iso(s.box.x0,s.box.y1,s.z0)], bcol,'#4e342e',0.8,bop));
      p.push(_isoBox(s.box,s.z0,s.z1,bcol));
      p.push(polyStr([iso(s.box.x0,s.box.y0,zt),iso(s.box.x1,s.box.y0,zt),iso(s.box.x1,s.box.y1,zt),iso(s.box.x0,s.box.y1,zt)], bcol,'#004d40',1.1,s.hide?0.72:0.88));
      var bm=iso((s.box.x0+s.box.x1)/2,(s.box.y0+s.box.y1)/2,zt);
      p.push('<text x="'+bm[0].toFixed(1)+'" y="'+bm[1].toFixed(1)+'" font-size="7" fill="'+(s.hide?'#004d40':'#3e2723')+'" text-anchor="middle" font-family="Arial" font-weight="700">'+beamLabel(s.hide)+'</text>');
    } else if(s.kind==='w'){
      if(windows.has(s.k)) {
        p.push(_isoWindowPanel(s.t,s.x0,s.y0,s.x1,s.y1,Hlo,windows.get(s.k),s.k,Hls,H));
        if(LY.codes){ var wv=windows.get(s.k), wc=winCode(s.k), tint=winTint(wv);
          if(winHasLower(wv)){ var wmid=iso((s.x0+s.x1)/2,(s.y0+s.y1)/2,Hlo*0.52);
            p.push('<circle cx="'+wmid[0].toFixed(1)+'" cy="'+wmid[1].toFixed(1)+'" r="8" fill="'+tint+'"/><text x="'+wmid[0].toFixed(1)+'" y="'+(wmid[1]+3).toFixed(1)+'" font-size="7.5" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">'+wc+'</text>'); }
          if(winHasClere(wv)){ var cmid=iso((s.x0+s.x1)/2,(s.y0+s.y1)/2,(Hls+H)*0.52);
            p.push('<circle cx="'+cmid[0].toFixed(1)+'" cy="'+cmid[1].toFixed(1)+'" r="7" fill="#7b1fa2"/><text x="'+cmid[0].toFixed(1)+'" y="'+(cmid[1]+3).toFixed(1)+'" font-size="7" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">'+(winType(wv)==='C'?wc:'C')+'</text>'); } }
      }
      else if(s.compound){
        var b0=iso(s.x0,s.y0,0),b1=iso(s.x1,s.y1,0),t1=iso(s.x1,s.y1,Hc),t0=iso(s.x0,s.y0,Hc);
        p.push(polyStr([b0,b1,t1,t0],'#a8b5a0','#6d7a66',1.2));
      } else if(stairFrontStyle==='dwarf' && isStairFrontSouth(s.k)){
        var zh=isoZ(3)*ex;
        p.push(polyStr([iso(s.x0,s.y0,0),iso(s.x1,s.y1,0),iso(s.x1,s.y1,zh),iso(s.x0,s.y0,zh)], '#c9d0d4','#8a959b',1));
      } else if(stairFrontStyle==='jali' && isStairFrontSouth(s.k)){
        p.push(_isoJaliPanel(s.t,s.x0,s.y0,s.x1,s.y1,H));
      } else {
        // 7' lower + 0.5' loft band + 3' upper = 10.5'
        var z0=s.z0!=null?s.z0:0, z1=Hlo, z2=Hls, z3=s.z1!=null?s.z1:H;
        if(z0>=z3-0.01) {} else {
        var cols=['#c9d0d4','#bcc4c9']; var fill=s.t==='v'?cols[0]:cols[1];
        var hole=wallLoftHole(s.t,s.x0,s.y0,s.x1,s.y1,ROOMS);
        var fin=(!hole&&LY.stylefin)?wallFinish(s.k,ROOMS):null;
        function wallBand(xa,ya,xb,yb,za,zb,fl,st){ if(zb<=za+0.01)return; p.push(polyStr([iso(xa,ya,za),iso(xb,yb,za),iso(xb,yb,zb),iso(xa,ya,zb)], fl,st,1)); }
        function tileHatch(za,zb){
          if(zb<=za+0.01) return;
          var dx=s.x1-s.x0, dy=s.y1-s.y0, n=4, i, a,b;
          for(i=1;i<n;i++){ a=iso(s.x0+dx*i/n,s.y0+dy*i/n,za); b=iso(s.x0+dx*i/n,s.y0+dy*i/n,zb);
            p.push('<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="#ffffff" stroke-width="0.6" opacity="0.35"/>'); }
          var zs=zb-za, nz=Math.max(1, Math.round(zs/Math.max(0.04,isoZ(1)*ex)));
          for(i=1;i<nz;i++){ a=iso(s.x0,s.y0,za+zs*i/nz); b=iso(s.x1,s.y1,za+zs*i/nz);
            p.push('<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="#ffffff" stroke-width="0.55" opacity="0.28"/>'); }
        }
        if(fin&&fin.bands){
          fin.bands.forEach(function(b){
            var za=Math.max(z0, isoZ(b.ft0)*ex), zb=Math.min(z3, isoZ(b.ft1)*ex);
            wallBand(s.x0,s.y0,s.x1,s.y1,za,zb,b.fill,b.stroke);
            if(b.tile) tileHatch(za,zb);
            if(b.label){ var mid=iso((s.x0+s.x1)/2,(s.y0+s.y1)/2,(za+zb)*0.5);
              p.push('<text x="'+mid[0].toFixed(1)+'" y="'+mid[1].toFixed(1)+'" font-size="6.5" fill="#263238" text-anchor="middle" font-family="Arial" font-weight="700">'+b.label+'</text>'); }
          });
          var cap=iso(s.x0,s.y0,z3), cap1=iso(s.x1,s.y1,z3);
          p.push('<line x1="'+cap[0].toFixed(1)+'" y1="'+cap[1].toFixed(1)+'" x2="'+cap1[0].toFixed(1)+'" y2="'+cap1[1].toFixed(1)+'" stroke="#6b7981" stroke-width="1.3"/>');
        } else {
        if(z0<z1) p.push(polyStr([iso(s.x0,s.y0,z0),iso(s.x1,s.y1,z0),iso(s.x1,s.y1,Math.min(z1,z3)),iso(s.x0,s.y0,Math.min(z1,z3))], fill,'#8a959b',1));
        if(hole){
          if(s.t==='h'){
            if(hole.a>s.x0+0.05){ wallBand(s.x0,s.y0,hole.a,s.y1,Math.max(z0,z1),z2,'#d7ccc8','#8d6e63'); wallBand(s.x0,s.y0,hole.a,s.y1,Math.max(z0,z2),z3,darkHex(fill,0.92),'#8a959b'); }
            if(s.x1>hole.b+0.05){ wallBand(hole.b,s.y0,s.x1,s.y1,Math.max(z0,z1),z2,'#d7ccc8','#8d6e63'); wallBand(hole.b,s.y0,s.x1,s.y1,Math.max(z0,z2),z3,darkHex(fill,0.92),'#8a959b'); }
            if(z0<z3) p.push(polyStr([iso(hole.a,s.y0,Math.max(z0,z1)),iso(hole.b,s.y0,Math.max(z0,z1)),iso(hole.b,s.y0,z3),iso(hole.a,s.y0,z3)], '#fff8e1','#ef6c00',1.6,0.22));
          } else {
            if(hole.a>s.y0+0.05){ wallBand(s.x0,s.y0,s.x1,hole.a,Math.max(z0,z1),z2,'#d7ccc8','#8d6e63'); wallBand(s.x0,s.y0,s.x1,hole.a,Math.max(z0,z2),z3,darkHex(fill,0.92),'#8a959b'); }
            if(s.y1>hole.b+0.05){ wallBand(s.x0,hole.b,s.x1,s.y1,Math.max(z0,z1),z2,'#d7ccc8','#8d6e63'); wallBand(s.x0,hole.b,s.x1,s.y1,Math.max(z0,z2),z3,darkHex(fill,0.92),'#8a959b'); }
            if(z0<z3) p.push(polyStr([iso(s.x0,hole.a,Math.max(z0,z1)),iso(s.x0,hole.b,Math.max(z0,z1)),iso(s.x0,hole.b,z3),iso(s.x0,hole.a,z3)], '#fff8e1','#ef6c00',1.6,0.22));
          }
        } else {
          if(z2>z0) p.push(polyStr([iso(s.x0,s.y0,Math.max(z0,z1)),iso(s.x1,s.y1,Math.max(z0,z1)),iso(s.x1,s.y1,Math.max(z0,z2)),iso(s.x0,s.y0,Math.max(z0,z2))], '#d7ccc8','#8d6e63',1));
          if(z3>z0) p.push(polyStr([iso(s.x0,s.y0,Math.max(z0,z2)),iso(s.x1,s.y1,Math.max(z0,z2)),iso(s.x1,s.y1,z3),iso(s.x0,s.y0,z3)], darkHex(fill,0.92),'#8a959b',1));
          var t0=iso(s.x0,s.y0,z3), t1=iso(s.x1,s.y1,z3);
          p.push('<line x1="'+t0[0].toFixed(1)+'" y1="'+t0[1].toFixed(1)+'" x2="'+t1[0].toFixed(1)+'" y2="'+t1[1].toFixed(1)+'" stroke="#6b7981" stroke-width="1.3"/>');
        }
        }
        }
      }
    } else if(s.kind==='wghost'){
      p.push(polyStr([iso(s.x0,s.y0,s.z0),iso(s.x1,s.y1,s.z0),iso(s.x1,s.y1,s.z1),iso(s.x0,s.y0,s.z1)], s.t==='v'?'#cfd8dc':'#b0bec5','#90a4ae',0.7,0.18));
    } else if(s.kind==='wtower'){
      var twFill=s.tint||(s.t==='v'?'#90a4ae':'#78909c');
      p.push(polyStr([iso(s.x0,s.y0,s.z0),iso(s.x1,s.y1,s.z0),iso(s.x1,s.y1,s.z1),iso(s.x0,s.y0,s.z1)], twFill,'#37474f',1.15,0.94));
      p.push('<line x1="'+iso(s.x0,s.y0,s.z1)[0].toFixed(1)+'" y1="'+iso(s.x0,s.y0,s.z1)[1].toFixed(1)+'" x2="'+iso(s.x1,s.y1,s.z1)[0].toFixed(1)+'" y2="'+iso(s.x1,s.y1,s.z1)[1].toFixed(1)+'" stroke="#eceff1" stroke-width="1.2"/>');
    } else if(s.kind==='mumty'){
      var mz0=s.z0, mz1=s.z1, mc0=s.c0, mr0=s.r0, mc1=s.c1, mr1=s.r1;
      p.push(polyStr([iso(mc0,mr0,mz0),iso(mc1,mr0,mz0),iso(mc1,mr0,mz1),iso(mc0,mr0,mz1)], '#90a4ae','#455a64',1,0.92));
      p.push(polyStr([iso(mc0,mr1,mz0),iso(mc1,mr1,mz0),iso(mc1,mr1,mz1),iso(mc0,mr1,mz1)], '#78909c','#455a64',1,0.92));
      p.push(polyStr([iso(mc1,mr0,mz0),iso(mc1,mr1,mz0),iso(mc1,mr1,mz1),iso(mc1,mr0,mz1)], '#607d8b','#37474f',1,0.92));
      p.push(polyStr([iso(mc0,mr0,mz0),iso(mc0,mr1,mz0),iso(mc0,mr1,mz1),iso(mc0,mr0,mz1)], '#90a4ae','#455a64',1,0.9));
      p.push(polyStr([iso(mc0,mr0,mz1),iso(mc1,mr0,mz1),iso(mc1,mr1,mz1),iso(mc0,mr1,mz1)], '#cfd8dc','#546e7a',1.1,0.96));
      var mm=iso((mc0+mc1)/2,(mr0+mr1)/2,mz1+0.04);
      p.push('<text x="'+mm[0].toFixed(1)+'" y="'+mm[1].toFixed(1)+'" font-size="9" fill="#37474f" text-anchor="middle" font-family="Arial" font-weight="700">'+(s.name?esc(s.name).slice(0,8):'MUMTY')+'</text>');
    } else if(s.kind==='roofhead'){
      var hc0=s.c0,hc1=s.c1,hr0=s.r0,hr1=s.r1,hz0=s.z0,hz1=s.z1;
      var wallEdge='#607d8b', faceCol={N:'#b0bec5',S:'#aeb9c0',W:'#9fabb3',E:'#8d9ba3'};
      var hgt=hz1-hz0, doorTop=hz0+hgt*0.80, winB=hz0+hgt*0.34, winT=hz0+hgt*0.80;
      function facePt(f,t){
        if(f==='N') return [hc0+(hc1-hc0)*t, hr0];
        if(f==='S') return [hc0+(hc1-hc0)*t, hr1];
        if(f==='W') return [hc0, hr0+(hr1-hr0)*t];
        return [hc1, hr0+(hr1-hr0)*t];
      }
      function faceLine(f,t0,t1,z,col,w){
        var A=facePt(f,t0), B=facePt(f,t1), a=iso(A[0],A[1],z), b=iso(B[0],B[1],z);
        p.push('<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="'+col+'" stroke-width="'+w+'"/>');
      }
      var faceLen={N:hc1-hc0,S:hc1-hc0,W:hr1-hr0,E:hr1-hr0};
      var faceMid={N:[(hc0+hc1)/2,hr0],S:[(hc0+hc1)/2,hr1],W:[hc0,(hr0+hr1)/2],E:[hc1,(hr0+hr1)/2]};
      // far walls first so the near ones cover them at any yaw; the two walls
      // facing the camera fade so the flights inside stay readable
      var order=['N','S','W','E'].sort(function(A,B){
        return _depth(faceMid[A][0],faceMid[A][1],(hz0+hz1)/2)-_depth(faceMid[B][0],faceMid[B][1],(hz0+hz1)/2);
      });
      var faceOp=[0.94,0.94,0.55,0.24];
      order.forEach(function(f,fi){
        var col=faceCol[f], L=faceLen[f]||1, fo=faceOp[fi];
        // wall panels fade with the camera; joinery keeps a legible minimum
        function band(t0,t1,za,zb,fill,edge,op,keep){
          var A=facePt(f,t0), B=facePt(f,t1), base=(op==null?0.94:op);
          var o=keep?Math.max(base*0.62,base*fo/0.94):base*fo/0.94;
          p.push(polyStr([iso(A[0],A[1],za),iso(B[0],B[1],za),iso(B[0],B[1],zb),iso(A[0],A[1],zb)], fill,edge,1,o));
        }
        if(f===s.door){
          var dw=Math.min(0.9,1/L), a=0.5-dw/2, b=0.5+dw/2;
          band(0,a,hz0,hz1,col,wallEdge);
          band(b,1,hz0,hz1,col,wallEdge);
          band(a,b,doorTop,hz1,col,wallEdge);
          band(a,b,hz0,doorTop,'#8d6e63','#4e342e',0.96,true);
          faceLine(f,a+dw*0.06,b-dw*0.06,hz0+hgt*0.44,'#5d4037',1.1);
          var kp=facePt(f,b-dw*0.16), kn=iso(kp[0],kp[1],hz0+hgt*0.42);
          p.push('<circle cx="'+kn[0].toFixed(1)+'" cy="'+kn[1].toFixed(1)+'" r="1.9" fill="#ffd54f" stroke="#4e342e" stroke-width="0.7"/>');
          var dm=facePt(f,0.5), dl2=iso(dm[0],dm[1],hz0+hgt*0.92);
          p.push('<text x="'+dl2[0].toFixed(1)+'" y="'+dl2[1].toFixed(1)+'" font-size="7.5" fill="#33691e" text-anchor="middle" font-family="Arial" font-weight="700">DOOR · porch side</text>');
        } else if(f===s.win){
          var ww=Math.min(0.86,1.4/L), wa=0.5-ww/2, wb=0.5+ww/2, wm=0.5;
          band(0,wa,hz0,hz1,col,wallEdge);
          band(wb,1,hz0,hz1,col,wallEdge);
          band(wa,wb,hz0,winB,col,wallEdge);
          band(wa,wb,winT,hz1,col,wallEdge);
          band(wa,wm,winB,winT,'#81d4fa','#0277bd',0.62,true);
          band(wm,wb,winB,winT,'#b3e5fc','#0277bd',0.5,true);
          faceLine(f,wa,wb,winB,'#0277bd',1.4); faceLine(f,wa,wb,winT,'#0277bd',1.4);
          var mp=facePt(f,wm), m0=iso(mp[0],mp[1],winB), m1=iso(mp[0],mp[1],winT);
          p.push('<line x1="'+m0[0].toFixed(1)+'" y1="'+m0[1].toFixed(1)+'" x2="'+m1[0].toFixed(1)+'" y2="'+m1[1].toFixed(1)+'" stroke="#01579b" stroke-width="1.6"/>');
          var wl=facePt(f,0.5), wlp=iso(wl[0],wl[1],hz0+hgt*0.90);
          p.push('<text x="'+wlp[0].toFixed(1)+'" y="'+wlp[1].toFixed(1)+'" font-size="7" fill="#01579b" text-anchor="middle" font-family="Arial" font-weight="700">'+f+' · sliding</text>');
        } else band(0,1,hz0,hz1,col,wallEdge);
      });
      // translucent FRP / polycarbonate sheet — daylight into the stair
      var oh=0.07;
      p.push(polyStr([iso(hc0-oh,hr0-oh,hz1),iso(hc1+oh,hr0-oh,hz1),iso(hc1+oh,hr1+oh,hz1),iso(hc0-oh,hr1+oh,hz1)], '#b3e5fc','#4fc3f7',1.3,0.28));
      for(var rb=0;rb<=Math.round((hc1-hc0)*2);rb++){
        var rx=hc0+rb*0.5; if(rx>hc1) break;
        var ra=iso(rx,hr0-oh,hz1), rbp=iso(rx,hr1+oh,hz1);
        p.push('<line x1="'+ra[0].toFixed(1)+'" y1="'+ra[1].toFixed(1)+'" x2="'+rbp[0].toFixed(1)+'" y2="'+rbp[1].toFixed(1)+'" stroke="#81d4fa" stroke-width="0.9" opacity="0.85"/>');
      }
      var hm=iso((hc0+hc1)/2,(hr0+hr1)/2,hz1+0.05);
      p.push('<text x="'+hm[0].toFixed(1)+'" y="'+hm[1].toFixed(1)+'" font-size="8" fill="#0277bd" text-anchor="middle" font-family="Arial" font-weight="700">FRP SHEET · translucent</text>');
    } else if(s.kind==='cgate'){
      var run=s.run, open=_cgateOpen(run), rh=Hc, mh=Hc*0.48;
      var dx=run.x1-run.x0, dy=run.y1-run.y0;
      if(open<0.02){
        p.push(_isoRailLeaf(run.x0,run.y0,run.x1,run.y1,rh,mh));
      } else {
        var leaf=0.5, gap=open*leaf*0.9;
        var a1=Math.max(0.04, leaf-gap), b0=Math.min(0.96, leaf+gap);
        p.push(_isoRailLeaf(run.x0,run.y0, run.x0+dx*a1, run.y0+dy*a1, rh,mh));
        p.push(_isoRailLeaf(run.x0+dx*b0, run.y0+dy*b0, run.x1,run.y1, rh,mh));
      }
      if(LY.codes){ var gm=iso(run.mx,run.my,rh*0.55); p.push('<text x="'+gm[0].toFixed(1)+'" y="'+gm[1].toFixed(1)+'" font-size="8" fill="#546e7a" text-anchor="middle" font-family="Arial" font-weight="700">GATE</text>'); }
    } else if(s.kind==='d'){
      var sill=H*0.04; var dH=s.gate?Hc:Hlo;
      p.push(polyStr([iso(s.x0,s.y0,0),iso(s.x1,s.y1,0),iso(s.x1,s.y1,sill),iso(s.x0,s.y0,sill)], s.gate?'#5d4037':'#efebe9',s.gate?'#3e2723':'#bcaaa4',0.8));
      p.push(_isoDoorLeaf(s.t,s.c,s.r,s.v.s,_doorFrac(s.k),dH));
      if(LY.codes){ var mid=iso((s.x0+s.x1)/2,(s.y0+s.y1)/2,dH*0.55);
      if(!s.gate){ var dc=doorCode(s.v,s.k), dw=Math.max(18,dc.length*6.2+8); p.push('<rect x="'+(mid[0]-dw/2)+'" y="'+(mid[1]-7)+'" width="'+dw+'" height="14" rx="3" fill="#455a64"/><text x="'+mid[0].toFixed(1)+'" y="'+(mid[1]+3).toFixed(1)+'" font-size="7.5" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">'+dc+'</text>'); }
      else p.push('<text x="'+mid[0].toFixed(1)+'" y="'+mid[1].toFixed(1)+'" font-size="9" fill="#546e7a" text-anchor="middle" font-family="Arial" font-weight="700">GATE</text>'); }
    } else if(s.kind==='st'){
      var dir=s.dir|0, landing=!!s.landing, zOff=s.zOff||0;
      var z0=H*(s.z0!=null?s.z0:0)+zOff, z1=H*(s.z1!=null?s.z1:1)+zOff, inset=0.05;
      var tints=[['#eceff1','#90a4ae','#fafafa'],['#e3f2fd','#42a5f5','#bbdefb'],['#fff8e1','#ffa000','#ffe082']];
      var tn=tints[s.storey||0]||tints[0];
      var tread=tn[0], riser=tn[1], edge='#78909c', nos=tn[2];
      if(landing){
        var th=isoZ(0.35)*ex;
        p.push(polyStr([iso(s.c+inset,s.r+inset,z0),iso(s.c+1-inset,s.r+inset,z0),iso(s.c+1-inset,s.r+1-inset,z0),iso(s.c+inset,s.r+1-inset,z0)], tread,edge,0.55));
        p.push(polyStr([iso(s.c+inset,s.r+1-inset,z0-th),iso(s.c+1-inset,s.r+1-inset,z0-th),iso(s.c+1-inset,s.r+1-inset,z0),iso(s.c+inset,s.r+1-inset,z0)], riser,edge,0.5));
      } else {
        var steps=Math.max(2, s.steps||4);
        for(var i=0;i<steps;i++){
          var t=i/steps, t2=(i+1)/steps, zh=z0+(z1-z0)*t2, zl=z0+(z1-z0)*t;
          var x0=s.c+inset, y0=s.r+inset, x1=s.c+1-inset, y1=s.r+1-inset;
          if(dir===0){ y0=s.r+(1-t2); y1=s.r+(1-t); }
          else if(dir===2){ y0=s.r+t; y1=s.r+t2; }
          else if(dir===1){ x0=s.c+t; x1=s.c+t2; }
          else { x0=s.c+(1-t2); x1=s.c+(1-t); }
          p.push(polyStr([iso(x0,y0,zh),iso(x1,y0,zh),iso(x1,y1,zh),iso(x0,y1,zh)], (i%2?nos:tread),edge,0.5));
          if(dir===0) p.push(polyStr([iso(x0,y1,zl),iso(x1,y1,zl),iso(x1,y1,zh),iso(x0,y1,zh)], riser,edge,0.5));
          else if(dir===2) p.push(polyStr([iso(x0,y0,zl),iso(x1,y0,zl),iso(x1,y0,zh),iso(x0,y0,zh)], riser,edge,0.5));
          else if(dir===1) p.push(polyStr([iso(x0,y0,zl),iso(x0,y1,zl),iso(x0,y1,zh),iso(x0,y0,zh)], riser,edge,0.5));
          else p.push(polyStr([iso(x1,y0,zl),iso(x1,y1,zl),iso(x1,y1,zh),iso(x1,y0,zh)], riser,edge,0.5));
        }
      }
      var sideLines=_stairSideLines(s.c,s.r,dir), railZ1=landing?z0:z1;
      var outer=_outerStairSide(s.c,s.r,dir);
      sideLines.forEach(function(sl){
        var isOuter=Math.abs(sl[0]-outer[0])<0.02&&Math.abs(sl[1]-outer[1])<0.02;
        if(_stairSideAgainstWall(s.c,s.r,sl)) return;
        var sideK=Math.abs(sl[0]-sl[2])<0.25?('v:'+Math.round((sl[0]+sl[2])/2)+':'+s.r):('h:'+s.c+':'+Math.round((sl[1]+sl[3])/2));
        var te=tp.edges.get(sideK);
        if(te&&te.a) return;
        if(te&&te.b&&!isOuter) return;
        p.push(_isoStairRail(sl[0],sl[1],sl[2],sl[3],z0,railZ1,ex));
      });
      if(landing){
        [[s.c,s.r,s.c+1,s.r,'h',s.c,s.r],[s.c,s.r+1,s.c+1,s.r+1,'h',s.c,s.r+1],[s.c,s.r,s.c,s.r+1,'v',s.c,s.r],[s.c+1,s.r,s.c+1,s.r+1,'v',s.c+1,s.r]].forEach(function(e){
          var ek=e[4]+':'+e[5]+':'+e[6];
          if(walls.has(ek)||isCompoundLook(ek)) return;
          var already=Math.abs((e[0]+e[2])/2-(outer[0]+outer[2])/2)<0.2 && Math.abs((e[1]+e[3])/2-(outer[1]+outer[3])/2)<0.2;
          if(already) return;
          p.push(_isoStairRail(e[0],e[1],e[2],e[3],z0,z0,ex));
        });
      }
    } else if(s.kind==='loft'){
      p.push(polyStr([iso(s.c,s.r,Hlo),iso(s.c+1,s.r,Hlo),iso(s.c+1,s.r+1,Hlo),iso(s.c,s.r+1,Hlo)], '#eceff1','#90a4ae',0.7,0.88));
      p.push(polyStr([iso(s.c,s.r,Hls),iso(s.c+1,s.r,Hls),iso(s.c+1,s.r+1,Hls),iso(s.c,s.r+1,Hls)], '#cfd8dc','#78909c',0.7,0.9));
    } else if(s.kind==='slab'){
      var top=s.hang?'#b0bec5':(s.porch?'#b0bec5':'#90a4ae'), op=s.hang?0.72:(s.porch?0.5:0.55);
      var zSl=s.z!=null?s.z:H;
      p.push('<g class="isoslabpick" data-cell="'+s.c+':'+s.r+'">'+polyStr([iso(s.c,s.r,zSl),iso(s.c+1,s.r,zSl),iso(s.c+1,s.r+1,zSl),iso(s.c,s.r+1,zSl)], top,'#546e7a',s.hang?0.7:0.5,op)+'</g>');
      if(s.hang) p.push(polyStr([iso(s.c,s.r,zSl-0.035),iso(s.c+1,s.r,zSl-0.035),iso(s.c+1,s.r+1,zSl-0.035),iso(s.c,s.r+1,zSl-0.035)], '#78909c','#546e7a',0.45,0.4));
    } else if(s.kind==='slabopen'){
      var z=s.z!=null?s.z:(H+0.01), m=0.06;
      p.push(polyStr([iso(s.c+m,s.r+m,z),iso(s.c+1-m,s.r+m,z),iso(s.c+1-m,s.r+1-m,z),iso(s.c+m,s.r+1-m,z)], 'none','#546e7a',1.35));
    } else if(s.kind==='bathslab'){
      p.push(polyStr([iso(s.c+0.05,s.r+0.05,H+isoZ(0.15)),iso(s.c+0.95,s.r+0.05,H+isoZ(0.15)),iso(s.c+0.95,s.r+0.95,H+isoZ(0.15)),iso(s.c+0.05,s.r+0.95,H+isoZ(0.15))], '#80cbc4','#00897b',0.6,0.75));
    } else if(s.kind==='bathloftfloor'){
      var fb=s.box; p.push(polyStr([iso(fb.c0,fb.r0,Hlo),iso(fb.c1,fb.r0,Hlo),iso(fb.c1,fb.r1,Hlo),iso(fb.c0,fb.r1,Hlo)], '#efebe9','#8d6e63',0.8,0.92));
    } else if(s.kind==='bathlofthatch'){
      var hb=s.box, m=0.14, zf=s.z0;
      p.push('<g class="etip" data-etip="'+escAttr(s.tip)+'">');
      p.push(polyStr([iso(hb.c0,hb.r0,zf),iso(hb.c1,hb.r0,zf),iso(hb.c1,hb.r0+m,zf),iso(hb.c0,hb.r0+m,zf)], '#b2dfdb','#00695c',0.7,0.9));
      p.push(polyStr([iso(hb.c0,hb.r1-m,zf),iso(hb.c1,hb.r1-m,zf),iso(hb.c1,hb.r1,zf),iso(hb.c0,hb.r1,zf)], '#b2dfdb','#00695c',0.7,0.9));
      p.push(polyStr([iso(hb.c0,hb.r0,zf),iso(hb.c0+m,hb.r0,zf),iso(hb.c0+m,hb.r1,zf),iso(hb.c0,hb.r1,zf)], '#b2dfdb','#00695c',0.7,0.9));
      p.push(polyStr([iso(hb.c1-m,hb.r0,zf),iso(hb.c1,hb.r0,zf),iso(hb.c1,hb.r1,zf),iso(hb.c1-m,hb.r1,zf)], '#b2dfdb','#00695c',0.7,0.9));
      var h0=iso(hb.c0+m,hb.r0+m,zf), h1=iso(hb.c1-m,hb.r0+m,zf), h2=iso(hb.c1-m,hb.r1-m,zf), h3=iso(hb.c0+m,hb.r1-m,zf);
      p.push('<polygon points="'+h0[0].toFixed(1)+','+h0[1].toFixed(1)+' '+h1[0].toFixed(1)+','+h1[1].toFixed(1)+' '+h2[0].toFixed(1)+','+h2[1].toFixed(1)+' '+h3[0].toFixed(1)+','+h3[1].toFixed(1)+'" fill="#e0f7fa" fill-opacity="0.15" stroke="#00897b" stroke-width="1.8" stroke-dasharray="5 3"/>');
      var hm=iso((hb.c0+hb.c1)/2,(hb.r0+hb.r1)/2,zf+0.02);
      p.push('<text x="'+hm[0].toFixed(1)+'" y="'+hm[1].toFixed(1)+'" font-size="8" fill="#00695c" text-anchor="middle" font-family="Arial" font-weight="700">OPEN</text>');
      p.push('</g>');
    } else if(s.kind==='bathloft'){
      var bx=s.box, fill='#d7ccc8', st='#6d4c41', od=s.openDir;
      p.push('<g class="etip" data-etip="'+escAttr(s.tip)+'">');
      if(od!=='S') p.push(polyStr([iso(bx.c0,bx.r1,s.z0),iso(bx.c1,bx.r1,s.z0),iso(bx.c1,bx.r1,s.z1),iso(bx.c0,bx.r1,s.z1)], darkHex(fill,0.82),st,0.6,0.45));
      if(od!=='E') p.push(polyStr([iso(bx.c1,bx.r0,s.z0),iso(bx.c1,bx.r1,s.z0),iso(bx.c1,bx.r1,s.z1),iso(bx.c1,bx.r0,s.z1)], darkHex(fill,0.7),st,0.6,0.45));
      if(od!=='N') p.push(polyStr([iso(bx.c0,bx.r0,s.z0),iso(bx.c1,bx.r0,s.z0),iso(bx.c1,bx.r0,s.z1),iso(bx.c0,bx.r0,s.z1)], darkHex(fill,0.88),st,0.5,0.35));
      if(od!=='W') p.push(polyStr([iso(bx.c0,bx.r0,s.z0),iso(bx.c0,bx.r1,s.z0),iso(bx.c0,bx.r1,s.z1),iso(bx.c0,bx.r0,s.z1)], darkHex(fill,0.75),st,0.5,0.35));
      if(od==='S') p.push(polyStr([iso(bx.c0,bx.r1,s.z0),iso(bx.c1,bx.r1,s.z0),iso(bx.c1,bx.r1,s.z1),iso(bx.c0,bx.r1,s.z1)], '#fff8e1','#ef6c00',1.5,0.2));
      if(od==='N') p.push(polyStr([iso(bx.c0,bx.r0,s.z0),iso(bx.c1,bx.r0,s.z0),iso(bx.c1,bx.r0,s.z1),iso(bx.c0,bx.r0,s.z1)], '#fff8e1','#ef6c00',1.5,0.2));
      if(od==='E') p.push(polyStr([iso(bx.c1,bx.r0,s.z0),iso(bx.c1,bx.r1,s.z0),iso(bx.c1,bx.r1,s.z1),iso(bx.c1,bx.r0,s.z1)], '#fff8e1','#ef6c00',1.5,0.2));
      if(od==='W') p.push(polyStr([iso(bx.c0,bx.r0,s.z0),iso(bx.c0,bx.r1,s.z0),iso(bx.c0,bx.r1,s.z1),iso(bx.c0,bx.r0,s.z1)], '#fff8e1','#ef6c00',1.5,0.2));
      p.push(polyStr([iso(bx.c0,bx.r0,s.z1),iso(bx.c1,bx.r0,s.z1),iso(bx.c1,bx.r1,s.z1),iso(bx.c0,bx.r1,s.z1)], fill,st,0.5,0.28));
      var lab=iso((bx.c0+bx.c1)/2,(bx.r0+bx.r1)/2,s.z1+0.04);
      p.push('<text x="'+lab[0].toFixed(1)+'" y="'+lab[1].toFixed(1)+'" font-size="8" fill="#e65100" text-anchor="middle" font-family="Arial" font-weight="700">'+esc(s.label)+'</text>');
      p.push('</g>');
    } else if(s.kind==='bathloftdiv'){
      var t=0.06, z0=s.z0, z1=s.z1;
      if(s.alongX){
        p.push(polyStr([iso(s.split-t,s.a0,z0),iso(s.split+t,s.a0,z0),iso(s.split+t,s.a0,z1),iso(s.split-t,s.a0,z1)], '#8d6e63','#5d4037',0.6,0.9));
        p.push(polyStr([iso(s.split-t,s.a0,z1),iso(s.split+t,s.a0,z1),iso(s.split+t,s.a1,z1),iso(s.split-t,s.a1,z1)], '#a1887f','#5d4037',0.7,0.95));
        p.push(polyStr([iso(s.split+t,s.a0,z0),iso(s.split+t,s.a1,z0),iso(s.split+t,s.a1,z1),iso(s.split+t,s.a0,z1)], '#6d4c41','#5d4037',0.6,0.9));
      } else {
        p.push(polyStr([iso(s.a0,s.split-t,z0),iso(s.a1,s.split-t,z0),iso(s.a1,s.split-t,z1),iso(s.a0,s.split-t,z1)], '#8d6e63','#5d4037',0.6,0.9));
        p.push(polyStr([iso(s.a0,s.split-t,z1),iso(s.a1,s.split-t,z1),iso(s.a1,s.split+t,z1),iso(s.a0,s.split+t,z1)], '#a1887f','#5d4037',0.7,0.95));
        p.push(polyStr([iso(s.a1,s.split-t,z0),iso(s.a1,s.split+t,z0),iso(s.a1,s.split+t,z1),iso(s.a1,s.split-t,z1)], '#6d4c41','#5d4037',0.6,0.9));
      }
    } else if(s.kind==='chajja'){
      var proj=0.48, th=isoZ(0.4)*ex, z0=Hlo*0.82, z1=z0+th;
      var ox=s.nx*proj, oy=s.ny*proj;
      p.push(polyStr([iso(s.x0,s.y0,z1),iso(s.x1,s.y1,z1),iso(s.x1+ox,s.y1+oy,z1),iso(s.x0+ox,s.y0+oy,z1)], '#cfd8dc','#78909c',0.8,0.92));
      p.push(polyStr([iso(s.x0,s.y0,z0),iso(s.x1,s.y1,z0),iso(s.x1+ox,s.y1+oy,z0),iso(s.x0+ox,s.y0+oy,z0)], '#b0bec5','#607d8b',0.6,0.7));
      p.push(polyStr([iso(s.x0+ox,s.y0+oy,z0),iso(s.x1+ox,s.y1+oy,z0),iso(s.x1+ox,s.y1+oy,z1),iso(s.x0+ox,s.y0+oy,z1)], '#90a4ae','#607d8b',0.7,0.85));
    } else if(s.kind==='railrun'){
      var rh=isoZ(3.2)*ex, mh=isoZ(1.5)*ex, run=s.run, open=run.gate?_railOpen(run.key):0;
      var dx=run.x1-run.x0, dy=run.y1-run.y0;
      if(!run.gate || open<0.02){
        p.push(_isoRailLeaf(run.x0,run.y0,run.x1,run.y1,rh,mh));
      } else {
        var leaf=0.5, gap=open*leaf*0.92;
        var a1=Math.max(0.03, leaf-gap), b0=Math.min(0.97, leaf+gap);
        p.push(_isoRailLeaf(run.x0,run.y0, run.x0+dx*a1, run.y0+dy*a1, rh,mh));
        p.push(_isoRailLeaf(run.x0+dx*b0, run.y0+dy*b0, run.x1,run.y1, rh,mh));
        var g0=iso(run.x0+dx*a1, run.y0+dy*a1, 0.02), g1=iso(run.x0+dx*b0, run.y0+dy*b0, 0.02);
        p.push('<line x1="'+g0[0].toFixed(1)+'" y1="'+g0[1].toFixed(1)+'" x2="'+g1[0].toFixed(1)+'" y2="'+g1[1].toFixed(1)+'" stroke="#90a4ae" stroke-width="1.2" stroke-dasharray="4 3"/>');
      }
    } else if(s.kind==='parapet'){
      var pr=s.run, ph=isoZ(3)*ex;
      p.push(_isoParapet(pr.x0,pr.y0,pr.x1,pr.y1,pr.nx,pr.ny,H,ph));
    } else if(s.kind==='wellrail'){
      var wr=s.run, wrh=isoZ(3.2)*ex, wmh=isoZ(1.5)*ex;
      p.push(_isoRailLeaf(wr.x0,wr.y0,wr.x1,wr.y1,wrh,wmh,H));
    } else if(s.kind==='f' && (s.ty==='fan'||s.ty==='light')){
      var zh=Hlo*0.92, col=s.ty==='light'?'#fff59d':'#cfd8dc', cx=s.c+0.5, cy=s.r+0.5;
      var hub=iso(cx,cy,zh);
      p.push('<g class="etip isofpick" data-cell="'+s.c+':'+s.r+'" data-etip="'+escAttr(itemTipText(s.ty))+'" transform="translate('+hub[0].toFixed(1)+' '+hub[1].toFixed(1)+')">');
      p.push('<g class="'+(s.ty==='fan'?'elec-3d-spin':'elec-glow')+'" style="pointer-events:none">');
      if(s.ty==='light') p.push('<circle class="elec-3d-halo" cx="0" cy="0" r="16" fill="#ffe082"/>');
      if(s.ty==='fan'){ [0,90,180,270].forEach(function(a){ var rad=a*Math.PI/180; p.push('<line x1="0" y1="0" x2="'+(Math.cos(rad)*12).toFixed(1)+'" y2="'+(Math.sin(rad)*12).toFixed(1)+'" stroke="#78909c" stroke-width="2.2" stroke-linecap="round"/>'); }); p.push('<circle cx="0" cy="0" r="3" fill="#546e7a"/>'); }
      else { p.push('<circle cx="0" cy="0" r="7" fill="'+col+'" stroke="#78909c" stroke-width="0.8"/>'); }
      if(FDRAW[s.ty]) p.push('<g transform="scale(0.4) translate(-28 -28)">'+FDRAW[s.ty]()+'</g>');
      p.push('</g></g>');
    } else if(s.kind==='f' && s.ty==='rug'){
      p.push('<g class="etip isofpick" data-cell="'+s.c+':'+s.r+'" data-etip="'+escAttr(itemTipText(s.ty))+'">');
      p.push(polyStr([iso(s.c+0.08,s.r+0.12,0.02),iso(s.c+0.92,s.r+0.12,0.02),iso(s.c+0.92,s.r+0.88,0.02),iso(s.c+0.08,s.r+0.88,0.02)], '#e8d5c4','#a1887f',0.6,0.85));
      p.push('</g>');
    } else if(s.kind==='f' && s.ty==='column'){
      var inset=0.34, cap=0.30, base=0.28, zh=H, zOff=s.zOff||0;
      p.push('<g class="etip isofpick" data-cell="'+s.c+':'+s.r+'" data-etip="'+escAttr(itemTipText('column'))+'">');
      p.push(_isoBox({x0:s.c+base,x1:s.c+1-base,y0:s.r+base,y1:s.r+1-base},zOff,zOff+0.05,'#546e7a'));
      p.push(_isoBox({x0:s.c+inset,x1:s.c+1-inset,y0:s.r+inset,y1:s.r+1-inset},zOff+0.05,zOff+zh-0.06,'#c5ccd1'));
      p.push(_isoBox({x0:s.c+cap,x1:s.c+1-cap,y0:s.r+cap,y1:s.r+1-cap},zOff+zh-0.06,zOff+zh,'#455a64'));
      p.push('</g>');
    } else if(s.kind==='f' && s.ty==='partition'){
      var ph=Hlo*0.55;
      p.push('<g class="etip isofpick" data-cell="'+s.c+':'+s.r+'" data-etip="'+escAttr(itemTipText(s.ty))+'">');
      p.push(polyStr([iso(s.c+0.42,s.r+0.08,0),iso(s.c+0.58,s.r+0.08,0),iso(s.c+0.58,s.r+0.08,ph),iso(s.c+0.42,s.r+0.08,ph)], '#90a4ae','#546e7a',0.6));
      p.push(polyStr([iso(s.c+0.42,s.r+0.08,ph),iso(s.c+0.58,s.r+0.08,ph),iso(s.c+0.58,s.r+0.92,ph),iso(s.c+0.42,s.r+0.92,ph)], '#b0bec5','#546e7a',0.6));
      p.push('</g>');
    } else {
      var ty=s.ty, rot=s.rot||0, col=ISOFC[ty]||'#cde0e4';
      var fh=Math.min(ty==='car'?0.18:ty==='table'||ty==='dining'||ty==='desk'?0.14:ty==='bed'?0.20:ty==='wardrobe'||ty==='fridge'?Math.min(0.52,Hlo*0.55):0.26, Hlo*0.5);
      var body=_isoAABB(s.c,s.r,0.14,0.14,0.86,0.86,rot);
      p.push('<g class="etip isofpick" data-cell="'+s.c+':'+s.r+'" data-etip="'+escAttr(itemTipText(ty||'?'))+'">');
      p.push(_isoBox(body,0,fh,col));
      if(ty==='bed') p.push(_isoBox(_isoAABB(s.c,s.r,0.18,0.12,0.82,0.30,rot),fh,fh+0.055,'#f5f5f5'));
      else if(ty==='sofa') p.push(_isoBox(_isoAABB(s.c,s.r,0.14,0.12,0.86,0.28,rot),fh,fh+0.15,darkHex(col,0.88)));
      p.push('</g>');
    }
  });
  if(stairRep && (LY.dims || LY.edgedims || LY.codes || (inspectSel&&inspectSel.kind==='stair'))){
    var sh=stairRep.shown, tg=stairRep.target, pass=stairRep.ok;
    if(stairRep.ghost && stairRep.ghost.length && stairRep.needPorchFt>0){
      stairRep.ghost.forEach(function(cl){
        var g0=iso(cl[0]+0.08,cl[1]+0.08,0.03), g1=iso(cl[0]+0.92,cl[1]+0.08,0.03), g2=iso(cl[0]+0.92,cl[1]+0.92,0.03), g3=iso(cl[0]+0.08,cl[1]+0.92,0.03);
        p.push('<polygon points="'+g0[0].toFixed(1)+','+g0[1].toFixed(1)+' '+g1[0].toFixed(1)+','+g1[1].toFixed(1)+' '+g2[0].toFixed(1)+','+g2[1].toFixed(1)+' '+g3[0].toFixed(1)+','+g3[1].toFixed(1)+'" fill="#ffe0b2" fill-opacity="0.28" stroke="#ef6c00" stroke-width="1.4" stroke-dasharray="5 3"/>');
      });
      var gm=iso(11.5,16.5,0.12);
      p.push('<text x="'+gm[0].toFixed(1)+'" y="'+gm[1].toFixed(1)+'" font-size="8" fill="#e65100" text-anchor="middle" font-family="Arial" font-weight="700">+'+fmtLen(3)+' porch · Blondel</text>');
    }
    var sc=stairRep.run.length?stairRep.run[0]:null, mid=stairRep.run[Math.floor(stairRep.run.length/2)]||sc;
    if(mid){
      var chip=function(x,y,z,txt,fill){
        var q=iso(x,y,z), w=Math.max(22, String(txt).length*5.6+10);
        p.push('<rect x="'+(q[0]-w/2)+'" y="'+(q[1]-7)+'" width="'+w+'" height="14" rx="3" fill="'+fill+'" fill-opacity="0.92"/>');
        p.push('<text x="'+q[0].toFixed(1)+'" y="'+(q[1]+3.2).toFixed(1)+'" font-size="7.5" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="700">'+esc(txt)+'</text>');
      };
      chip(mid.c+0.5, mid.r+0.5, H*0.22, 'R '+fmtIn(sh.riserIn)+' '+(sh.riserOk?'≤':'&gt;')+fmtIn(stairCode().maxR), sh.riserOk?'#2e7d32':'#c62828');
      chip(mid.c+0.5, mid.r+0.5, H*0.42, 'T '+fmtIn(sh.treadIn)+' '+(sh.treadOk?'≥':'&lt;')+fmtIn(stairCode().minT), sh.treadOk?'#2e7d32':'#c62828');
      chip(mid.c+1.05, mid.r+0.5, H*0.12, fmtIn(stairRep.widthIn)+' wide', stairRep.shown.widthOk?'#1565c0':'#c62828');
      chip(mid.c+0.5, mid.r+0.5, H*0.68, '2R+T '+fmtIn(sh.blondel), sh.blondelOk?'#2e7d32':'#ef6c00');
      chip(mid.c+0.5, mid.r+0.5, H+0.22, fmtLen(stairRep.riseFt)+' · '+sh.risers+'R / '+sh.treads+'T', pass?'#37474f':'#455a64');
      if(stairRep.needPorchFt>0) chip(mid.c+0.5, mid.r+1.15, 0.18, 'Need +'+fmtLen(stairRep.needPorchFt)+' going → 2R+T '+fmtIn(tg.blondel), '#e65100');
    }
  }
  if(stairStoreys>1 && stairRep && stairRep.run.length){
    var run0=stairRep.run[0], runL=stairRep.run[stairRep.run.length-1];
    var chipF=function(x,y,z,txt,fill){
      var q=iso(x,y,z), w=Math.max(26, String(txt).length*5.7+12);
      p.push('<rect x="'+(q[0]-w/2)+'" y="'+(q[1]-8)+'" width="'+w+'" height="16" rx="3" fill="'+fill+'" fill-opacity="0.92"/>');
      p.push('<text x="'+q[0].toFixed(1)+'" y="'+(q[1]+3.5).toFixed(1)+'" font-size="8" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="700">'+esc(txt)+'</text>');
    };
    chipF(run0.c+0.5, run0.r+0.5, 0.2, 'GF start', '#455a64');
    for(var fs=0;fs<stairStoreys;fs++){
      chipF(runL.c+0.5, runL.r+0.15, (fs+1)*H+0.08, stairArriveName(fs, stairStoreys), fs===stairStoreys-1?'#ef6c00':'#1565c0');
    }
    var rx=runL.c+1.35, ry=run0.r+0.5;
    var h0=iso(rx,ry,0), h1=iso(rx,ry,stairStoreys*H);
    p.push('<line x1="'+h0[0].toFixed(1)+'" y1="'+h0[1].toFixed(1)+'" x2="'+h1[0].toFixed(1)+'" y2="'+h1[1].toFixed(1)+'" stroke="#546e7a" stroke-width="1.4"/>');
    for(var fi=0;fi<=stairStoreys;fi++){
      var hz=iso(rx,ry,fi*H), ft=fi*SLAB_FT;
      p.push('<circle cx="'+hz[0].toFixed(1)+'" cy="'+hz[1].toFixed(1)+'" r="2.2" fill="#37474f"/>');
      p.push('<text x="'+(hz[0]+8).toFixed(1)+'" y="'+(hz[1]+3).toFixed(1)+'" font-size="8" fill="#37474f" font-family="Arial" font-weight="700">'+fmtLen(ft)+'</text>');
    }
  }
  if(stairClimbT!=null && stairs.size){
    var cpts=stairClimbPath(H, Math.max(1,stairStoreys));
    if(cpts.length>1){
      var u=stairClimbT*(cpts.length-1), ci=Math.floor(u), cf=u-ci;
      var ca=cpts[Math.min(ci,cpts.length-1)], cb=cpts[Math.min(ci+1,cpts.length-1)];
      var cxp=ca.x+(cb.x-ca.x)*cf, cyp=ca.y+(cb.y-ca.y)*cf, czp=ca.z+(cb.z-ca.z)*cf;
      var cp=iso(cxp,cyp,czp+0.12);
      p.push('<circle cx="'+cp[0].toFixed(1)+'" cy="'+cp[1].toFixed(1)+'" r="7" fill="#ff5722"/><circle cx="'+cp[0].toFixed(1)+'" cy="'+(cp[1]-4).toFixed(1)+'" r="3.2" fill="#fff"/>');
    }
  }
  ROOMS.forEach(function(rm){
    if(isoSet && !rm.cells.some(function(cl){return isoSet[cl[0]+':'+cl[1]];})) return;
    var px=iso(rm.cx+0.5,rm.cy+0.5,H+0.18);
    if(LY.names&&rm.label) p.push('<text x="'+px[0].toFixed(1)+'" y="'+px[1].toFixed(1)+'" font-size="11" fill="'+(dark3d?'#eceff1':'#37474f')+'" text-anchor="middle" font-family="Arial" font-weight="700">'+esc(rm.label)+'</text>');
    if(LY.dims||LY.areas){ var di=roomDimInfo(rm); var y2=px[1]+12;
      if(LY.dims&&di.dimStr) p.push('<text x="'+px[0].toFixed(1)+'" y="'+y2.toFixed(1)+'" font-size="9" fill="#546e7a" text-anchor="middle" font-family="Arial">'+esc(di.dimStr)+'</text>');
      if(LY.areas) p.push('<text x="'+px[0].toFixed(1)+'" y="'+(y2+(LY.dims&&di.dimStr?11:0)).toFixed(1)+'" font-size="9" fill="#3b7a57" text-anchor="middle" font-family="Arial">≈ '+fmtAreaNum(di.area)+' '+areaUnit()+'</text>'); }
  });
  if(animState.manIdx!=null && trail.length>1){ var idx=animState.manIdx, i=Math.floor(idx), f=idx-i, n=trail.length;
    var Aa=trail[Math.min(i,n-1)], Bb=trail[Math.min(i+1,n-1)];
    var mx=Aa[0]+(Bb[0]-Aa[0])*f+0.5, my=Aa[1]+(Bb[1]-Aa[1])*f+0.5; var mp=iso(mx,my,0.35);
    p.push('<circle cx="'+mp[0].toFixed(1)+'" cy="'+mp[1].toFixed(1)+'" r="8" fill="#ff5722"/><circle cx="'+mp[0].toFixed(1)+'" cy="'+(mp[1]-3).toFixed(1)+'" r="3" fill="#fff"/>'); }
  else if(LY.walk && man){ var mp2=iso(man.c+0.5,man.r+0.5,0.35); p.push('<circle cx="'+mp2[0].toFixed(1)+'" cy="'+mp2[1].toFixed(1)+'" r="8" fill="#ff5722"/>'); }
  p.push(_viewCube());
  if(LY.stylefin){
    var lgX=14, lgY=14, items=[
      ['#8d6e63','Hall TV accent · full'],
      ['#a1887f','Kitchen pass wall'],
      ['#26a69a','Kitchen splash 2′'],
      ['#eceff1','Paint above splash / dado'],
      ['#4db6ac','Bath wet · full height'],
      ['#80cbc4','Bath dado 4′']
    ];
    p.push('<rect x="'+lgX+'" y="'+lgY+'" width="196" height="'+(28+items.length*16)+'" rx="6" fill="#ffffff" fill-opacity="0.92" stroke="#90a4ae"/>');
    p.push('<text x="'+(lgX+10)+'" y="'+(lgY+16)+'" font-size="10" fill="#37474f" font-family="Arial" font-weight="700">Cost-save wall style</text>');
    items.forEach(function(it,ii){
      var iy=lgY+28+ii*16;
      p.push('<rect x="'+(lgX+10)+'" y="'+(iy-8)+'" width="12" height="12" rx="2" fill="'+it[0]+'" stroke="#546e7a"/>');
      p.push('<text x="'+(lgX+28)+'" y="'+iy+'" font-size="9" fill="#455a64" font-family="Arial">'+it[1]+'</text>');
    });
  }
  markups.forEach(function(mk){ if(mk.type==='highlight') drawMarkup(p, mk); });
  stand.forEach(function(s){
    if(s.kind==='f'){
      var zh=(s.ty==='fan'||s.ty==='light')?Hlo*0.92:0.22;
      var hub=iso(s.c+0.5,s.r+0.5,zh);
      p.push('<circle class="etip etip-hit" data-etip="'+escAttr(itemTipText(s.ty))+'" cx="'+hub[0].toFixed(1)+'" cy="'+hub[1].toFixed(1)+'" r="14" fill="#000" fill-opacity="0"/>');
    } else if(s.kind==='bathloft'||s.kind==='bathlofthatch'){
      var hub2=iso((s.box.c0+s.box.c1)/2,(s.box.r0+s.box.r1)/2,s.z1!=null?s.z1:(s.z0||Hlo));
      p.push('<circle class="etip etip-hit" data-etip="'+escAttr(s.tip)+'" cx="'+hub2[0].toFixed(1)+'" cy="'+hub2[1].toFixed(1)+'" r="16" fill="#000" fill-opacity="0"/>');
    }
  });
  var svg=document.getElementById('svg'); svg.setAttribute('viewBox','0 0 '+(_ISO.cw||920)+' '+(_ISO.ch||640)); svg.setAttribute('class','mode-edge'); svg.innerHTML=p.join('');
  var animNote=(animating||animState.windowsAnim||animState.railsAnim||animState.doorFrac<0.999||animState.railFrac>0.02||stairClimbT!=null)?' · animating':'';
  document.getElementById('stat').textContent='3D · '+(LY.wire?'wire':(LY.xray?'x-ray':'solid'))+' · '+fmtLen(SLAB_FT)+' · '+(stairStoreys===1?'GF':(stairStoreys===2?'G+1':'G+2'))+' · cmpd '+(LY.compound?fmtLen(SITE.compoundH):'off')+' · slab '+(LY.slab?'on':'off')+' · bath '+(LY.bathslab?'on':'off')+' · names '+(LY.names?'on':'off')+' · chajja '+(LY.chajja?'on':'off')+' · grill '+(LY.grill?'on':'off')+' · sash '+(LY.sash!==false?'on':'off')+' · rail '+(LY.rail?'on':'off')+(isoSet?' · isolated':'')+' · yaw '+Math.round(((isoYaw*180/Math.PI)%360+360)%360)+'°'+animNote; }

const kH=(c,r)=>'h:'+c+':'+r, kV=(c,r)=>'v:'+c+':'+r, kC=(c,r)=>c+':'+r;

var PRESET='{"schemaVersion":0,"w":["h:1:1","h:1:16","h:2:1","h:3:1","h:4:1","h:5:1","h:6:1","h:7:1","h:8:1","h:9:1","h:10:1","h:11:1","h:12:1","v:1:1","v:13:1","v:1:2","v:13:2","v:1:3","v:13:3","v:1:4","v:13:4","v:1:5","v:13:5","v:1:6","v:13:6","v:1:7","v:13:7","v:1:8","v:13:8","v:1:9","v:13:9","v:1:10","v:13:10","v:1:11","v:13:11","v:1:12","v:13:12","v:1:13","v:13:13","v:13:14","v:1:15","v:13:15","v:5:1","v:9:1","v:5:2","v:9:2","v:5:3","v:9:3","v:9:4","v:9:5","v:5:6","v:9:6","v:5:7","v:9:7","v:5:8","v:9:8","v:5:9","v:9:9","v:5:10","v:9:10","v:5:11","v:9:11","v:5:12","v:9:12","h:1:4","h:3:4","h:1:7","h:2:7","h:3:7","h:4:7","h:5:4","h:6:4","h:7:4","h:8:4","h:9:4","h:10:4","h:12:4","h:9:7","h:10:7","h:11:7","h:12:7","h:9:10","h:10:10","h:11:10","h:12:10","h:9:13","h:10:13","h:11:13","h:12:13","h:1:13","h:2:13","h:8:13","h:7:13","h:6:13","h:5:13","h:3:13","h:4:13","h:3:10","h:2:10","h:1:10","h:4:10","h:4:5","v:4:4","h:4:4","v:5:5","v:1:14","h:2:16","h:2:15","h:1:15","v:11:3","v:11:2","h:11:4","h:11:2","h:12:2","v:11:1","v:3:2","h:2:2","h:1:2","v:3:1","h:2:4","v:3:3","h:3:16","h:3:15","v:4:13","v:4:14","v:4:15","h:0:0","h:0:26","h:1:0","h:1:26","h:2:0","h:2:26","h:3:0","h:3:26","h:4:0","h:4:26","h:5:0","h:6:0","h:7:0","h:8:0","h:8:26","h:9:0","h:9:26","h:10:0","h:10:26","h:11:0","h:11:26","h:12:0","h:12:26","h:13:0","h:13:26","v:0:0","v:14:0","v:0:1","v:14:1","v:0:2","v:14:2","v:0:3","v:14:3","v:0:4","v:14:4","v:0:5","v:14:5","v:0:6","v:14:6","v:0:7","v:14:7","v:0:8","v:14:8","v:0:9","v:14:9","v:0:10","v:14:10","v:0:11","v:14:11","v:0:12","v:14:12","v:0:13","v:14:13","v:0:14","v:14:14","v:0:15","v:14:15","v:0:16","v:14:16","v:0:17","v:14:17","v:0:18","v:14:18","v:0:19","v:14:19","v:0:20","v:14:20","v:0:21","v:14:21","v:0:22","v:14:22","v:0:23","v:14:23","v:0:24","v:14:24","v:0:25","v:14:25","h:5:26","h:6:26","h:7:26","h:5:7","h:6:7","h:7:7","h:8:7"],"d":[["h:9:13",{"s":1,"id":1}],["h:9:10",{"s":1,"id":2}],["h:9:7",{"s":1,"id":3}],["h:9:4",{"s":1,"id":4}],["h:5:4",{"s":1,"id":7}],["h:5:13",{"s":1,"id":8}],["h:4:13",{"s":3,"id":9}],["h:4:10",{"s":3,"id":10}],["v:5:7",{"s":1,"id":11}],["h:4:7",{"s":3,"id":12}],["h:4:4",{"s":3,"id":13}],["v:5:5",{"s":1,"id":14}],["v:11:3",{"s":2,"id":15}],["v:11:1",{"s":2,"id":16}],["v:3:1",{"s":3,"id":17}],["v:3:3",{"s":3,"id":18}],["v:4:14",{"s":3,"id":19}],["v:4:15",{"s":3,"id":20}],["v:9:4",{"s":1,"id":21}],["h:5:26",{"s":1,"id":30}],["h:6:26",{"s":1,"id":31}],["h:7:26",{"s":1,"id":32}],["h:5:7",{"s":1,"id":6}]],"win":[["h:11:13",{"t":"S","clere":true}],["v:13:11",{"t":"S","clere":true}],["v:13:8",{"t":"S","clere":true}],["v:13:5",{"t":"S","clere":true}],["v:1:13","V"],["v:1:15","V"],["v:13:1","V"],["v:13:3","V"],["v:1:1","V"],["v:1:3","V"],["v:1:5",{"t":"S","clere":true}],["v:1:8",{"t":"S","clere":true}],["v:1:11",{"t":"S","clere":true}],["h:4:1","S"],["h:9:1","S"],["h:7:13",{"t":"S","clere":true}],["h:6:1","S"]],"lo":["10:9","11:9","12:9","1:10","2:10","3:10","10:6","11:6","12:6","9:6","9:9","4:10","6:3","7:3","8:3","8:2","8:1","5:3","1:6","2:6","3:6","4:6","1:9","2:9","3:9","4:9","10:7","11:7","12:7","9:7","5:6","6:6","7:6","8:6","8:5","8:4"],"st":[["10:15",1],["11:15",1],["12:15",0],["12:14",0],["12:13",0]],"fn":[["1:4",{"t":"wardrobe","r":0}],["1:7",{"t":"wardrobe","r":0}],["12:1",{"t":"wc","r":1}],["5:1",{"t":"fridge","r":0}],["6:1",{"t":"stove","r":0}],["5:9",{"t":"tv","r":1}],["6:12",{"t":"sofa","r":0}],["6:14",{"t":"table","r":0}],["5:14",{"t":"chair","r":3}],["7:14",{"t":"chair","r":1}],["11:11",{"t":"table","r":0}],["10:12",{"t":"sofa","r":0}],["11:12",{"t":"sofa","r":0}],["12:12",{"t":"sofa","r":0}],["12:7",{"t":"sink","r":1}],["12:9",{"t":"counter","r":0}],["12:8",{"t":"stove","r":0}],["1:13",{"t":"shower","r":2}],["12:2",{"t":"shower","r":3}],["1:2",{"t":"shower","r":2}],["4:1",{"t":"basin","r":0}],["3:13",{"t":"basin","r":0}],["1:15",{"t":"wc","r":3}],["10:7",{"t":"fridge","r":0}],["12:4",{"t":"wardrobe","r":0}],["7:12",{"t":"sofa","r":0}],["8:10",{"t":"sofa","r":3}],["5:10",{"t":"tv","r":1}],["1:10",{"t":"bed","r":3}],["1:12",{"t":"wardrobe","r":0}],["8:12",{"t":"sofa","r":0}],["11:7",{"t":"wardrobe","r":1}],["1:1",{"t":"wc","r":3}],["9:1",{"t":"basin","r":0}],["3:4",{"t":"desk","r":1}],["2:4",{"t":"sofa","r":2}],["1:6",{"t":"bed","r":3}],["1:9",{"t":"bed","r":3}],["2:7",{"t":"sofa","r":2}],["11:4",{"t":"sofa","r":2}],["2:12",{"t":"sofa","r":0}],["8:3",{"t":"counter","r":0}],["8:1",{"t":"sink","r":0}],["12:6",{"t":"bed","r":1}],["10:4",{"t":"table","r":0}],["3:7",{"t":"table","r":0}],["3:12",{"t":"table","r":0}],["12:11",{"t":"sofa","r":3}],["12:10",{"t":"sofa","r":3}],["11:10",{"t":"tv","r":2}],["10:13",{"t":"shelf","r":0}],["8:14",{"t":"plant","r":0}],["2:1",{"t":"e_light","r":0}],["1:3",{"t":"e_light","r":0}],["2:3",{"t":"e_exhaust","r":0}],["2:2",{"t":"e_geyser","r":0}],["2:5",{"t":"e_light","r":0}],["3:8",{"t":"e_light","r":0}],["2:8",{"t":"e_fan","r":0}],["4:7",{"t":"e_ac","r":0}],["4:9",{"t":"e_sock6","r":0}],["1:8",{"t":"e_sock16","r":0}],["4:8",{"t":"e_switch","r":0}],["2:9",{"t":"e_data","r":0}],["3:11",{"t":"e_light","r":0}],["2:11",{"t":"e_fan","r":0}],["4:10",{"t":"e_ac","r":0}],["4:12",{"t":"e_sock6","r":0}],["1:11",{"t":"e_sock16","r":0}],["4:11",{"t":"e_switch","r":0}],["3:10",{"t":"e_data","r":0}],["2:14",{"t":"e_light","r":0}],["1:14",{"t":"e_exhaust","r":0}],["3:14",{"t":"e_geyser","r":0}],["2:13",{"t":"e_sock6","r":0}],["2:15",{"t":"e_light","r":0}],["3:15",{"t":"e_exhaust","r":0}],["3:2",{"t":"e_light","r":0}],["3:1",{"t":"e_switch","r":0}],["3:3",{"t":"e_board","r":0}],["7:5",{"t":"e_light","r":0}],["6:4",{"t":"e_fan","r":0}],["4:4",{"t":"e_sock6","r":0}],["8:6",{"t":"e_board","r":0}],["8:13",{"t":"e_light","r":0}],["4:13",{"t":"e_wlight","r":0}],["4:15",{"t":"e_sock6","r":0}],["7:2",{"t":"e_light","r":0}],["5:3",{"t":"e_exhaust","r":0}],["5:2",{"t":"e_sock16","r":0}],["8:2",{"t":"e_sock6","r":0}],["6:3",{"t":"e_board","r":0}],["6:2",{"t":"e_tube","r":0}],["7:10",{"t":"e_light","r":0}],["7:9",{"t":"e_fan","r":0}],["5:7",{"t":"e_sock6","r":0}],["5:12",{"t":"e_tv","r":0}],["8:7",{"t":"e_ac","r":0}],["6:9",{"t":"e_smoke","r":0}],["7:7",{"t":"e_board","r":0}],["9:2",{"t":"e_light","r":0}],["9:3",{"t":"e_switch","r":0}],["10:3",{"t":"e_board","r":0}],["11:5",{"t":"e_light","r":0}],["10:5",{"t":"e_fan","r":0}],["9:4",{"t":"e_ac","r":0}],["9:6",{"t":"e_sock6","r":0}],["9:5",{"t":"e_sock16","r":0}],["12:5",{"t":"e_switch","r":0}],["10:6",{"t":"e_data","r":0}],["11:8",{"t":"e_light","r":0}],["9:7",{"t":"e_exhaust","r":0}],["9:9",{"t":"e_sock16","r":0}],["9:8",{"t":"e_sock6","r":0}],["10:9",{"t":"e_board","r":0}],["10:8",{"t":"e_tube","r":0}],["10:11",{"t":"e_light","r":0}],["10:10",{"t":"e_fan","r":0}],["9:10",{"t":"e_sock6","r":0}],["9:12",{"t":"e_tv","r":0}],["9:11",{"t":"e_ac","r":0}],["11:1",{"t":"e_light","r":0}],["11:2",{"t":"e_light","r":0}],["12:3",{"t":"e_geyser","r":0}],["4:3",{"t":"e_db","r":0}],["6:25",{"t":"e_glight","r":0}],["5:25",{"t":"e_cctv","r":0}],["1:20",{"t":"e_glight","r":0}],["12:20",{"t":"e_glight","r":0}],["7:18",{"t":"e_glight","r":0}],["5:15",{"t":"column","r":0}],["9:15",{"t":"column","r":0}],["9:14",{"t":"e_bell","r":0}],["10:14",{"t":"e_cctv","r":0}],["6:8",{"t":"dining","r":0}],["8:4",{"t":"wardrobe","r":0}],["6:5",{"t":"bed","r":1}]],"rs":[["1:2",{"w":3.25,"h":5.416666666666667}],["1:4",{"w":11.166666666666666,"h":8.5}],["1:7",{"w":10.5,"h":8.5}],["1:10",{"w":10.5,"h":8.5}],["1:13",{"w":3.25,"h":5.416666666666667}],["4:4",{"w":11.166666666666666,"h":10.416666666666666}],["5:1",{"w":6.5,"h":10.416666666666666}],["5:7",{"w":21,"h":12.166666666666666}],["9:4",{"w":11.166666666666666,"h":12.166666666666666}],["9:7",{"w":9.166666666666666,"h":12.166666666666666}],["9:10",{"w":11.833333333333334,"h":12.166666666666666}],["11:2",{"w":3.25,"h":5.416666666666667}],["1:15",{"w":3.25,"h":5.416666666666667}],["11:1",{"w":3.25,"h":5.416666666666667}],["4:13",{"w":27,"h":9}]],"nt":[["6:15","Setback 2ft 3in on N/S/E; Building 34ft6 x 52ft; Plot 84x39; Facing West"]],"lab":[["2:2","3BHK Bath"],["2:5","3BHK Study"],["2:8","3BHK R2"],["2:11","3BHK R3"],["2:14","3BHK Bath S"],["6:2","3BHK Kit"],["6:5","3BHK Guest"],["6:10","3BHK Hall"],["11:2","1BHK Bath"],["11:5","1BHK Bed"],["11:8","1BHK Kit"],["11:11","1BHK Hall"],["6:14","Porch"],["4:2","3BHK Pass"],["2:1","3BHK WC"],["11:1","1BHK WC"],["3:15","Common WC"],["9:2","1BHK Pass"],["6:19","Front yard"],["6:25","Main Gate"],["0:13","Compound"],["10:13","Store"],["12:14","Stairs"],["6:8","Dining"]],"rl":[],"ld":["12:15"],"sk":[],"mk":[],"mI":1,"pn":"Sample Home Plan","man":null,"tr":[],"dI":40,"wI":1,"face":"W","sfv":"open","spl":"se"}';
function loadPreset(){ restore(PRESET, {preset:true}); seedPresetDims(); if(typeof seedElecLayout==='function') seedElecLayout(false); }

function pts(t,c,r){ const x=GX+c*CS,y=GY+r*CS; return t==='h'?[[x,y],[x+CS,y]]:[[x,y],[x,y+CS]]; }
function geom(t,c,r,s){
  const P=pts(t,c,r),A=P[0],B=P[1],L=CS*0.82; let Hh,Tc,To;
  if(t==='h'){ if(s<2){Hh=A;Tc=[A[0]+L,A[1]];To=[A[0],A[1]+(s===0?L:-L)];} else {Hh=B;Tc=[B[0]-L,B[1]];To=[B[0],B[1]+(s===2?L:-L)];} }
  else { if(s<2){Hh=A;Tc=[A[0],A[1]+L];To=[A[0]+(s===0?L:-L),A[1]];} else {Hh=B;Tc=[B[0],B[1]-L];To=[B[0]+(s===2?L:-L),B[1]];} }
  return {A:A,B:B,Hh:Hh,Tc:Tc,To:To,L:L};
}
function arcD(Hh,Tc,To,L){
  let a0=Math.atan2(Tc[1]-Hh[1],Tc[0]-Hh[0]),a1=Math.atan2(To[1]-Hh[1],To[0]-Hh[0]);
  while(a1-a0>Math.PI)a1-=2*Math.PI; while(a1-a0<-Math.PI)a1+=2*Math.PI;
  let d=''; for(let i=0;i<=12;i++){const a=a0+(a1-a0)*i/12; d+=(i?'L':'M')+(Hh[0]+L*Math.cos(a)).toFixed(1)+' '+(Hh[1]+L*Math.sin(a)).toFixed(1)+' ';}
  return d;
}
function cellCenter(c,r){ return [GX+c*CS+CS/2, GY+r*CS+CS/2]; }
function _r(x,y,w,h,rx,fl,st,sw){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+fl+'" stroke="'+st+'" stroke-width="'+(sw||1.1)+'"/>'; }
function _c(x,y){ return '<circle cx="'+x+'" cy="'+y+'" r="4.2" fill="none" stroke="#90a4ae" stroke-width="1.2"/><circle cx="'+x+'" cy="'+y+'" r="1.3" fill="#78909c"/>'; }
var FC={fs:'#d5dce0',fst:'#607d8b',mat:'#eef2f4',bl:'#c5d4d8',bk:'#90a4ae',wd:'#e8d5b5',wds:'#a68b5b',cn:'#e6d5b8',fx:'#fff',fxs:'#8aa1a6',tv:'#37474f'};
var FDRAW={
 bed:function(){return _r(6,4,44,48,3,FC.mat,FC.fst)+_r(6,4,44,6,1,FC.fs,FC.fst)+_r(10,12,15,8,2,'#fff','#9bb8bd')+_r(31,12,15,8,2,'#fff','#9bb8bd')+_r(8,24,40,26,2,FC.bl,FC.fst);},
 sofa:function(){return _r(6,40,44,10,2,FC.bk,FC.fst)+_r(8,12,40,30,3,FC.fs,FC.fst)+_r(6,12,7,30,2,FC.bk,FC.fst)+_r(43,12,7,30,2,FC.bk,FC.fst);},
 chair:function(){return _r(18,16,20,6,1,FC.bk,FC.fst)+_r(18,20,20,20,2,FC.fs,FC.fst);},
 table:function(){return _r(12,14,32,28,4,FC.wd,FC.wds);},
 dining:function(){return _r(8,12,40,32,5,FC.wd,FC.wds)+_r(16,4,10,7,1,FC.fs,FC.fst)+_r(30,4,10,7,1,FC.fs,FC.fst)+_r(16,45,10,7,1,FC.fs,FC.fst)+_r(30,45,10,7,1,FC.fs,FC.fst);},
 wardrobe:function(){return _r(8,6,40,44,2,FC.fs,FC.fst)+'<line x1="28" y1="6" x2="28" y2="50" stroke="'+FC.fst+'" stroke-width="1"/>';},
 dresser:function(){return _r(8,16,40,26,2,FC.fs,FC.fst)+'<line x1="21" y1="16" x2="21" y2="42" stroke="'+FC.fst+'" stroke-width="0.8"/><line x1="35" y1="16" x2="35" y2="42" stroke="'+FC.fst+'" stroke-width="0.8"/>';},
 tv:function(){return _r(8,42,40,9,1,'#607d8b','#37474f')+_r(14,29,28,13,1,'#263238','#111')+_r(16,31,24,9,0,'#4a90c2','#111')+'<rect x="27" y="42" width="2" height="3" fill="#37474f"/>';},
 counter:function(){return _r(5,5,46,46,1,FC.cn,FC.wds);},
 stove:function(){return _r(13,13,30,30,2,'#37474f','#263238')+_c(21,21)+_c(35,21)+_c(21,35)+_c(35,35);},
 sink:function(){return _r(12,18,32,22,3,FC.fx,FC.fxs)+'<circle cx="28" cy="29" r="2.4" fill="none" stroke="'+FC.fxs+'"/>';},
 fridge:function(){return _r(16,7,24,42,2,'#dfe8ea',FC.fst)+'<line x1="16" y1="20" x2="40" y2="20" stroke="'+FC.fst+'" stroke-width="1"/>';},
 wc:function(){return _r(20,9,16,10,2,FC.fx,FC.fxs)+_r(22,19,12,16,5,FC.fx,FC.fxs);},
 basin:function(){return _r(16,18,24,16,3,FC.fx,FC.fxs)+'<circle cx="28" cy="26" r="3.4" fill="none" stroke="'+FC.fxs+'"/>';},
 shower:function(){return _r(10,10,36,36,1,'#eef4f6',FC.fxs)+'<line x1="10" y1="10" x2="46" y2="46" stroke="#b0c4c9" stroke-width="1"/><circle cx="17" cy="17" r="3" fill="none" stroke="'+FC.fxs+'"/>';},
 tub:function(){return _r(4,13,48,30,8,FC.fx,FC.fxs)+_r(8,17,36,22,9,'#eef4f6','#9bb8bd')+'<circle cx="46" cy="28" r="2.4" fill="none" stroke="'+FC.fxs+'"/><rect x="42" y="25" width="6" height="6" rx="1.5" fill="'+FC.fx+'" stroke="'+FC.fxs+'"/><line x1="45" y1="27" x2="48" y2="24" stroke="'+FC.fxs+'" stroke-width="1.1"/>';},
 plant:function(){return '<path d="M20 46 L36 46 L34 36 L22 36 Z" fill="'+FC.wd+'" stroke="'+FC.wds+'" stroke-width="1"/><line x1="28" y1="37" x2="28" y2="24" stroke="#4e8a52" stroke-width="1.2"/><ellipse cx="28" cy="22" rx="6" ry="9" fill="#7cba7f" stroke="#4e8a52" stroke-width="1"/><ellipse cx="20" cy="27" rx="4.5" ry="7" fill="#8fc891" stroke="#4e8a52" stroke-width="1" transform="rotate(-32 20 27)"/><ellipse cx="36" cy="27" rx="4.5" ry="7" fill="#8fc891" stroke="#4e8a52" stroke-width="1" transform="rotate(32 36 27)"/>';},
 outlet:function(){return '<rect x="20" y="20" width="16" height="16" rx="2" fill="#fff59d" stroke="#f9a825" stroke-width="1.2"/><circle cx="25" cy="28" r="1.6" fill="#5d4037"/><circle cx="31" cy="28" r="1.6" fill="#5d4037"/>';},
 ac:function(){return _r(8,18,40,16,2,'#e1f5fe','#0277bd')+'<line x1="12" y1="24" x2="44" y2="24" stroke="#4fc3f7" stroke-width="1"/><line x1="12" y1="28" x2="44" y2="28" stroke="#4fc3f7" stroke-width="1"/><text x="28" y="30" font-size="8" fill="#01579b" text-anchor="middle" font-family="Arial">AC</text>';},
 shaft:function(){return _r(14,14,28,28,1,'#eceff1','#607d8b')+'<line x1="14" y1="14" x2="42" y2="42" stroke="#90a4ae"/><line x1="42" y1="14" x2="14" y2="42" stroke="#90a4ae"/>';},
 column:function(){return _r(16,16,24,24,2,'#cfd8dc','#37474f',1.6)+_r(20,20,16,16,1,'#eceff1','#546e7a')+'<line x1="28" y1="16" x2="28" y2="40" stroke="#546e7a" stroke-width="1"/><line x1="16" y1="28" x2="40" y2="28" stroke="#546e7a" stroke-width="1"/>';},
 fan:function(){return '<circle cx="28" cy="28" r="16" fill="none" stroke="#78909c" stroke-width="1.4"/><ellipse cx="28" cy="16" rx="7" ry="9" fill="#cfd8dc" stroke="#546e7a"/><ellipse cx="28" cy="40" rx="7" ry="9" fill="#cfd8dc" stroke="#546e7a"/><ellipse cx="16" cy="28" rx="9" ry="7" fill="#cfd8dc" stroke="#546e7a"/><ellipse cx="40" cy="28" rx="9" ry="7" fill="#cfd8dc" stroke="#546e7a"/><circle cx="28" cy="28" r="4" fill="#546e7a"/>';},
 light:function(){return '<circle cx="28" cy="28" r="10" fill="#fff59d" stroke="#f9a825" stroke-width="1.3"/><circle cx="28" cy="28" r="4" fill="#ffe082"/>';},
 desk:function(){return _r(6,14,44,28,2,FC.wd,FC.wds)+_r(8,10,12,8,1,FC.fs,FC.fst);},
 shelf:function(){return _r(10,6,36,44,1,'#cfd8dc','#607d8b')+'<line x1="10" y1="20" x2="46" y2="20" stroke="#607d8b"/><line x1="10" y1="34" x2="46" y2="34" stroke="#607d8b"/>';},
 rug:function(){return _r(6,10,44,36,2,'#e8d5c4','#a1887f')+_r(10,14,36,28,0,'#f3e6d8','#d7ccc8');},
 swing:function(){return _r(8,22,40,18,3,FC.fs,FC.fst)+'<line x1="12" y1="8" x2="12" y2="24" stroke="#78909c" stroke-width="1.4"/><line x1="44" y1="8" x2="44" y2="24" stroke="#78909c" stroke-width="1.4"/><line x1="12" y1="8" x2="44" y2="8" stroke="#90a4ae" stroke-width="1.6"/>';},
 partition:function(){return _r(24,6,8,44,1,'#b0bec5','#546e7a')+'<line x1="28" y1="10" x2="28" y2="46" stroke="#90a4ae" stroke-dasharray="3 2"/>';},
 car:function(){return _r(8,16,40,24,6,'#90a4ae','#455a64')+_r(12,20,10,8,2,'#cfd8dc','#607d8b')+_r(34,20,10,8,2,'#cfd8dc','#607d8b')+'<circle cx="16" cy="42" r="4" fill="#37474f"/><circle cx="40" cy="42" r="4" fill="#37474f"/>';}
};

var BATH_LOFT_PAIRS=[{bath:'3BHK Bath',bed:'3BHK Study'},{bath:'3BHK Bath S',bed:'3BHK R3'},{bath:'1BHK Bath',bed:'1BHK Bed'}];
var BATH_LOFT_BED_FT=2, BATH_LOFT_WET_FT=1+3/12, BATH_LOFT_SPAN_FT=3+3/12, BATH_LOFT_WIDTH_FT=5+5/12;
function bathLoftBedLbl(){ return fmtLen(2); }
function bathLoftWetLbl(){ return fmtLen(1.25); }
function findRoomByLabel(rooms,name){ for(var i=0;i<rooms.length;i++){ if((rooms[i].label||'')===name) return rooms[i]; } return null; }
function bathLoftSplits(rooms){
  rooms=rooms||computeRooms();
  var out=[];
  BATH_LOFT_PAIRS.forEach(function(pair){
    var bath=findRoomByLabel(rooms,pair.bath), bed=findRoomByLabel(rooms,pair.bed);
    if(!bath||!bed) return;
    var sb={}; bed.cells.forEach(function(cl){ sb[cl[0]+':'+cl[1]]=1; });
    var hits={N:0,S:0,E:0,W:0};
    bath.cells.forEach(function(cl){
      var c=cl[0],r=cl[1];
      if(sb[c+':'+(r-1)]) hits.N++;
      if(sb[c+':'+(r+1)]) hits.S++;
      if(sb[(c+1)+':'+r]) hits.E++;
      if(sb[(c-1)+':'+r]) hits.W++;
    });
    var dir=null, n=0; ['N','S','E','W'].forEach(function(d){ if(hits[d]>n){ n=hits[d]; dir=d; } });
    if(!dir) return;
    var minc=1e9,maxc=-1e9,minr=1e9,maxr=-1e9;
    bath.cells.forEach(function(cl){ if(cl[0]<minc)minc=cl[0]; if(cl[0]>maxc)maxc=cl[0]; if(cl[1]<minr)minr=cl[1]; if(cl[1]>maxr)maxr=cl[1]; });
    var c0=minc, c1=maxc+1, r0=minr, r1=maxr+1;
    var frac=BATH_LOFT_BED_FT/BATH_LOFT_SPAN_FT;
    var alongX=(dir==='E'||dir==='W');
    var bedBox, wetBox, splitC=null, splitR=null;
    if(dir==='S'){
      splitR=r1-(r1-r0)*frac;
      bedBox={c0:c0,r0:splitR,c1:c1,r1:r1}; wetBox={c0:c0,r0:r0,c1:c1,r1:splitR};
    } else if(dir==='N'){
      splitR=r0+(r1-r0)*frac;
      bedBox={c0:c0,r0:r0,c1:c1,r1:splitR}; wetBox={c0:c0,r0:splitR,c1:c1,r1:r1};
    } else if(dir==='E'){
      splitC=c1-(c1-c0)*frac;
      bedBox={c0:splitC,r0:r0,c1:c1,r1:r1}; wetBox={c0:c0,r0:r0,c1:splitC,r1:r1};
    } else {
      splitC=c0+(c1-c0)*frac;
      bedBox={c0:c0,r0:r0,c1:splitC,r1:r1}; wetBox={c0:splitC,r0:r0,c1:c1,r1:r1};
    }
    function pix(box){ return {x:GX+box.c0*CS, y:GY+box.r0*CS, w:(box.c1-box.c0)*CS, h:(box.r1-box.r0)*CS}; }
    out.push({bath:bath,bed:bed,dir:dir,alongX:alongX,c0:c0,c1:c1,r0:r0,r1:r1,splitC:splitC,splitR:splitR,bedBox:bedBox,wetBox:wetBox,x0:GX+c0*CS,y0:GY+r0*CS,x1:GX+c1*CS,y1:GY+r1*CS,split:alongX?(GX+splitC*CS):(GY+splitR*CS),bedRect:pix(bedBox),wetRect:pix(wetBox)});
  });
  return out;
}
function wallLoftHole(t,x0,y0,x1,y1,rooms){
  if(!LY.bathloft) return null;
  var hits=bathLoftSplits(rooms);
  for(var i=0;i<hits.length;i++){
    var s=hits[i], o=null;
    if(s.dir==='S') o={t:'h',y:s.r1,a0:s.c0,a1:s.c1};
    else if(s.dir==='N') o={t:'h',y:s.r0,a0:s.c0,a1:s.c1};
    else if(s.dir==='E') o={t:'v',x:s.c1,a0:s.r0,a1:s.r1};
    else o={t:'v',x:s.c0,a0:s.r0,a1:s.r1};
    if(t==='h'&&o.t==='h'&&Math.abs(y0-o.y)<0.02){
      var a=Math.max(x0,o.a0), b=Math.min(x1,o.a1);
      if(b-a>0.08) return {a:a,b:b,axis:'h'};
    }
    if(t==='v'&&o.t==='v'&&Math.abs(x0-o.x)<0.02){
      var a2=Math.max(y0,o.a0), b2=Math.min(y1,o.a1);
      if(b2-a2>0.08) return {a:a2,b:b2,axis:'v'};
    }
  }
  return null;
}
function appendBathLoftSplits(p, rooms){
  if(!LY.bathloft || LY.elecOnly) return;
  var iso=null;
  if(isolateCells&&isolateCells.length){ iso={}; isolateCells.forEach(function(cl){ iso[cl[0]+':'+cl[1]]=1; }); }
  function mid(rc){ return [rc.x+rc.w/2, rc.y+rc.h/2]; }
  bathLoftSplits(rooms).forEach(function(s){
    if(iso && !s.bath.cells.some(function(cl){ return iso[cl[0]+':'+cl[1]]; }) && !s.bed.cells.some(function(cl){ return iso[cl[0]+':'+cl[1]]; })) return;
    var br=s.bedRect, wr=s.wetRect;
    var bedTip=s.bed.label+' loft '+bathLoftBedLbl()+' deep × '+fmtFtIn(BATH_LOFT_WIDTH_FT)+' × 3′ high · strip against bedroom wall, opening at 7′';
    var wetTip=s.bath.label+' loft '+bathLoftWetLbl()+' deep × '+fmtFtIn(BATH_LOFT_WIDTH_FT)+' × 3′ high · strip toward washroom, use from above mini-slab';
    p.push('<g class="etip" data-etip="'+escAttr(bedTip)+'"><rect x="'+br.x.toFixed(1)+'" y="'+br.y.toFixed(1)+'" width="'+br.w.toFixed(1)+'" height="'+br.h.toFixed(1)+'" fill="url(#loftpat)" fill-opacity="0.55" stroke="#6d4c41" stroke-width="1.1"/></g>');
    p.push('<g class="etip" data-etip="'+escAttr(wetTip)+'"><rect x="'+wr.x.toFixed(1)+'" y="'+wr.y.toFixed(1)+'" width="'+wr.w.toFixed(1)+'" height="'+wr.h.toFixed(1)+'" fill="url(#bathloftpat)" fill-opacity="0.5" stroke="#00695c" stroke-width="1.1"/></g>');
    if(s.alongX) p.push('<line x1="'+s.split.toFixed(1)+'" y1="'+s.y0.toFixed(1)+'" x2="'+s.split.toFixed(1)+'" y2="'+s.y1.toFixed(1)+'" stroke="#4e342e" stroke-width="2" stroke-dasharray="5 3"/>');
    else p.push('<line x1="'+s.x0.toFixed(1)+'" y1="'+s.split.toFixed(1)+'" x2="'+s.x1.toFixed(1)+'" y2="'+s.split.toFixed(1)+'" stroke="#4e342e" stroke-width="2" stroke-dasharray="5 3"/>');
    var bm=mid(br), wm=mid(wr);
    p.push('<text x="'+bm[0].toFixed(1)+'" y="'+(bm[1]-3).toFixed(1)+'" font-size="8" fill="#5d4037" text-anchor="middle" font-family="Arial" font-weight="700">Bed '+bathLoftBedLbl()+'</text>');
    p.push('<text x="'+bm[0].toFixed(1)+'" y="'+(bm[1]+8).toFixed(1)+'" font-size="7" fill="#6d4c41" text-anchor="middle" font-family="Arial">from '+esc(s.bed.label)+'</text>');
    p.push('<text x="'+wm[0].toFixed(1)+'" y="'+(wm[1]-3).toFixed(1)+'" font-size="8" fill="#004d40" text-anchor="middle" font-family="Arial" font-weight="700">Bath '+bathLoftWetLbl()+'</text>');
    p.push('<text x="'+wm[0].toFixed(1)+'" y="'+(wm[1]+8).toFixed(1)+'" font-size="7" fill="#00695c" text-anchor="middle" font-family="Arial">from washroom</text>');
    if(s.alongX){
      var dimY=(s.dir==='W')?(s.y0+11):(s.y1-8);
      var left=wr.x<br.x?wr:br, right=wr.x<br.x?br:wr;
      p.push('<line x1="'+s.x0.toFixed(1)+'" y1="'+dimY.toFixed(1)+'" x2="'+s.x1.toFixed(1)+'" y2="'+dimY.toFixed(1)+'" stroke="#5d4037" stroke-width="0.9"/>');
      p.push('<text x="'+(left.x+left.w/2).toFixed(1)+'" y="'+(dimY-3).toFixed(1)+'" font-size="8" fill="#4e342e" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace">'+(left===br?bathLoftBedLbl():bathLoftWetLbl())+'</text>');
      p.push('<text x="'+(right.x+right.w/2).toFixed(1)+'" y="'+(dimY-3).toFixed(1)+'" font-size="8" fill="#4e342e" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace">'+(right===br?bathLoftBedLbl():bathLoftWetLbl())+'</text>');
    } else {
      var dimX=s.x0+11;
      var top=wr.y<br.y?wr:br, bot=wr.y<br.y?br:wr;
      p.push('<line x1="'+dimX.toFixed(1)+'" y1="'+s.y0.toFixed(1)+'" x2="'+dimX.toFixed(1)+'" y2="'+s.y1.toFixed(1)+'" stroke="#5d4037" stroke-width="0.9"/>');
      p.push('<text x="'+(dimX+2).toFixed(1)+'" y="'+(top.y+top.h/2+3).toFixed(1)+'" font-size="8" fill="#4e342e" font-family="ui-monospace,Menlo,Consolas,monospace">'+(top===br?bathLoftBedLbl():bathLoftWetLbl())+'</text>');
      p.push('<text x="'+(dimX+2).toFixed(1)+'" y="'+(bot.y+bot.h/2+3).toFixed(1)+'" font-size="8" fill="#4e342e" font-family="ui-monospace,Menlo,Consolas,monospace">'+(bot===br?bathLoftBedLbl():bathLoftWetLbl())+'</text>');
    }
  });
}

function render(){
  refreshWinCodes();
  _isoShade='solid';
  if(window._compareAPlan){ syncCompareUI(); renderCompareSnapshot(window._compareAPlan); if(compareGhost)renderGhostPane(compareGhost); return; }
  if(fpView){ renderFirstPerson(); return; }
  if(isoView){ renderIso(); return; }
  const p=[];
  p.push('<defs><pattern id="slabover" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><line x1="0" y1="0" x2="0" y2="10" stroke="#90a4ae" stroke-width="1.2"/></pattern><pattern id="loftpat" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#b0bec5" stroke-width="2"/></pattern><pattern id="bathloftpat" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#80cbc4" stroke-width="2"/></pattern><pattern id="chajjapat" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#90a4ae" stroke-width="1.4"/></pattern><pattern id="railpat" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="none"/><line x1="0" y1="0" x2="0" y2="8" stroke="#546e7a" stroke-width="1.6"/></pattern><pattern id="tilepat" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#e3f0f4"/><path d="M0 0H14M0 0V14" stroke="#c3dde4" stroke-width="1"/></pattern><pattern id="woodpat" width="26" height="9" patternUnits="userSpaceOnUse"><rect width="26" height="9" fill="#f3e6cf"/><line x1="0" y1="0" x2="26" y2="0" stroke="#e0cba6" stroke-width="1"/></pattern><marker id="mkarrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#e65100"/></marker></defs>');
  p.push('<rect x="0" y="0" width="'+OUTW+'" height="'+OUTH+'" fill="#ffffff"/>');
  p.push('<rect x="'+GX+'" y="'+GY+'" width="'+(COLS*CS)+'" height="'+(ROWS*CS)+'" fill="'+(LY.night?'#20232a':'#eef5ea')+'"/>');
  // building footprint (construction) vs plot / setback yard
  p.push('<rect x="'+(GX+SITE.offC*CS)+'" y="'+(GY+SITE.offR*CS)+'" width="'+(SITE.bCols*CS)+'" height="'+(SITE.bRows*CS)+'" fill="'+(LY.night?'#20232a':'#fafcfc')+'" stroke="#78909c" stroke-width="1.2" stroke-dasharray="6 3"/>');
  p.push('<text x="'+(GX+8)+'" y="'+(GY-8)+'" font-size="11" fill="#546e7a" font-family="Arial">Plot '+fmtLen(SITE.plotL)+' x '+fmtLen(SITE.plotW)+' · Building '+fmtFtIn(SITE.bldgW)+' x '+fmtFtIn(SITE.bldgL)+' · GF setback '+fmtFtIn(SITE.setback)+' N/E/W · roof slab over those three · front open</text>');
  if(LY.slab){
    for(var sr=0;sr<ROWS;sr++)for(var sc=0;sc<COLS;sc++){
      if(!inSlabFootprint(sc,sr)||inBuilding(sc,sr)) continue;
      if(openingCellSet()[sc+':'+sr]) continue;
      p.push('<rect x="'+(GX+sc*CS)+'" y="'+(GY+sr*CS)+'" width="'+CS+'" height="'+CS+'" fill="url(#slabover)" fill-opacity="0.55" stroke="#78909c" stroke-width="0.6"/>');
    }
  }
  var ROOMS=computeRooms();
  // color-code by type
  if(LY.colors){ ROOMS.forEach(function(rm){ var col=TYPECOL[rm.type]||TYPECOL.other; rm.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+col+'"/>'); }); }); }
  if(LY.zones){ ROOMS.forEach(function(rm){ var col=ZONECOL[zoneOf(rm.type)]||ZONECOL.other; rm.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+col+'"/>'); }); }); }
  if(LY.material){ ROOMS.forEach(function(rm){ var pat=(rm.type==='wet'||rm.type==='kitchen')?'url(#tilepat)':((rm.type==='sleep'||rm.type==='living')?'url(#woodpat)':null); if(!pat)return; rm.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+pat+'"/>'); }); }); }
  // daylight heuristic tint (more exterior windows = warmer)
  if(LY.daylight){ ROOMS.forEach(function(rm){ var w=rm.win; var col = w>=3?'#fff2c8': w===2?'#fdf6de': w===1?'#eef4f0':'#dfe6ee'; rm.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+col+'" opacity="0.85"/>'); }); }); }
  // sun-by-hour (India / N-hemisphere: E morning → S noon → W evening)
  if(LY.sun){ var sunScores=sunRoomScores(ROOMS, sunHour); ROOMS.forEach(function(rm,i){ var sc=sunScores[i]||0; var col=sc>=0.7?'#ffecb3':sc>=0.35?'#fff8e1':sc>0?'#f5f5f5':'#cfd8dc'; rm.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+col+'" opacity="0.82"/>'); }); }); }
  if(LY.sun||LY.shadow) syncSunUI();
  if(LY.shadow) drawSunShadows(p);
  // circulation heatmap
  if(LY.heat){ var heat=circulationHeat(); var maxH=1; Object.keys(heat).forEach(function(k){ if(heat[k]>maxH)maxH=heat[k]; });
    for(var hc=0;hc<COLS;hc++)for(var hr=0;hr<ROWS;hr++){ var hv=heat[hc+':'+hr]||0; if(!hv)continue; var t=hv/maxH, op=0.15+t*0.55; var fill=t>0.66?'#e53935':t>0.33?'#fb8c00':'#43a047'; p.push('<rect x="'+(GX+hc*CS)+'" y="'+(GY+hr*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+fill+'" opacity="'+op.toFixed(2)+'"/>'); } }
  // tour highlight
  if(animState.tour){ animState.tour.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="#ffd54f" opacity="0.5"/>'); }); }
  if(mode==='copy' && copySource){ copySource.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="#66bb6a" opacity="0.35"/>'); }); }
  if(analyzeHighlight&&analyzeHighlight.length){ analyzeHighlight.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="#7c4dff" opacity="0.28" stroke="#5e35b1" stroke-width="2"/>'); }); }
  if(mode==='select'&&selectedKeys.size){ selectedKeys.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1]; p.push('<rect x="'+(GX+c*CS+2)+'" y="'+(GY+r*CS+2)+'" width="'+(CS-4)+'" height="'+(CS-4)+'" fill="none" stroke="#2979ff" stroke-width="2.5" stroke-dasharray="5 3"/>'); }); }
  if(skyOpen&&skyOpen.size){ skyOpen.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1];
    if(slabFill&&slabFill.has(k)) return;
    p.push('<rect x="'+(GX+c*CS+3)+'" y="'+(GY+r*CS+3)+'" width="'+(CS-6)+'" height="'+(CS-6)+'" fill="#e3f2fd" stroke="#0277bd" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.85"/>');
    p.push('<text x="'+(GX+c*CS+CS/2)+'" y="'+(GY+r*CS+CS/2+3)+'" font-size="8" fill="#01579b" text-anchor="middle" font-family="Arial" font-weight="700">SKY</text>');
  }); }
  if(slabFill&&slabFill.size){ slabFill.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1];
    p.push('<rect x="'+(GX+c*CS+3)+'" y="'+(GY+r*CS+3)+'" width="'+(CS-6)+'" height="'+(CS-6)+'" fill="url(#slabover)" fill-opacity="0.7" stroke="#455a64" stroke-width="1.3"/>');
    p.push('<text x="'+(GX+c*CS+CS/2)+'" y="'+(GY+r*CS+CS/2+3)+'" font-size="8" fill="#263238" text-anchor="middle" font-family="Arial" font-weight="700">SLAB</text>');
  }); }
  if(typeof eachTower==='function'){
    var _ti=0;
    eachTower(function(tw){
      var col=TOWER_TINTS[_ti++%TOWER_TINTS.length], on=tw.id===activeTower;
      tw.c.forEach(function(k){
        var a=k.split(':'),c=+a[0],r=+a[1], mum=tw.m.has(k);
        p.push('<rect x="'+(GX+c*CS)+'" y="'+(GY+r*CS)+'" width="'+CS+'" height="'+CS+'" fill="'+col+'" opacity="'+(mum?0.38:0.20)+'" stroke="'+col+'" stroke-width="'+(on?2.2:1.3)+'" stroke-dasharray="5 3"/>');
        if(mum) p.push('<text x="'+(GX+c*CS+CS/2)+'" y="'+(GY+r*CS+11)+'" font-size="8" fill="#37474f" text-anchor="middle" font-family="Arial" font-weight="700">M</text>');
      });
    });
  }
  // lofts
  if(LY.loft) lofts.forEach(function(k){ const a=k.split(':'),c=+a[0],r=+a[1];
    p.push('<rect x="'+(GX+c*CS)+'" y="'+(GY+r*CS)+'" width="'+CS+'" height="'+CS+'" fill="url(#loftpat)" stroke="#90a4ae" stroke-width="1.5" stroke-dasharray="5 3"/>');
    p.push('<text x="'+(GX+c*CS+CS/2)+'" y="'+(GY+r*CS+CS/2+3)+'" font-size="9" fill="#546e7a" text-anchor="middle" font-family="Arial">loft</text>');
  });
  // stairs
  var _stFl=stairFlights();
  function drawStairCell(d,c,r,landing){
    const x0=GX+c*CS,y0=GY+r*CS,cx=x0+CS/2,cy=y0+CS/2;
    p.push('<rect x="'+x0+'" y="'+y0+'" width="'+CS+'" height="'+CS+'" fill="#f4f6f8" stroke="#90a4ae" stroke-width="1.15"/>');
    if(!landing){
      const n=7, pad=4;
      if(d===0||d===2){ for(let i=1;i<n;i++){ const y=y0+CS*i/n; p.push('<line x1="'+(x0+pad)+'" y1="'+y+'" x2="'+(x0+CS-pad)+'" y2="'+y+'" stroke="#90a4ae" stroke-width="1.05"/>'); } }
      else { for(let i=1;i<n;i++){ const x=x0+CS*i/n; p.push('<line x1="'+x+'" y1="'+(y0+pad)+'" x2="'+x+'" y2="'+(y0+CS-pad)+'" stroke="#90a4ae" stroke-width="1.05"/>'); } }
    }
    let ax,ay,bx,by; const g=CS*0.26;
    if(d===0){ax=cx;ay=cy+g;bx=cx;by=cy-g;} else if(d===2){ax=cx;ay=cy-g;bx=cx;by=cy+g;} else if(d===1){ax=cx-g;ay=cy;bx=cx+g;by=cy;} else {ax=cx+g;ay=cy;bx=cx-g;by=cy;}
    const ah=6,dxn=bx-ax,dyn=by-ay,len=Math.hypot(dxn,dyn)||1,ux=dxn/len,uy=dyn/len,pxn=-uy,pyn=ux;
    p.push('<line x1="'+ax+'" y1="'+ay+'" x2="'+bx+'" y2="'+by+'" stroke="#455a64" stroke-width="1.8" stroke-linecap="round"/>');
    p.push('<polygon points="'+bx+','+by+' '+(bx-ux*ah+pxn*ah*0.62)+','+(by-uy*ah+pyn*ah*0.62)+' '+(bx-ux*ah-pxn*ah*0.62)+','+(by-uy*ah-pyn*ah*0.62)+'" fill="#455a64"/>');
    p.push('<text x="'+(cx+pxn*11)+'" y="'+(cy+pyn*11+3)+'" font-size="7" fill="#546e7a" text-anchor="middle" font-family="Arial" font-weight="700">'+(landing?'L':'UP')+'</text>');
  }
  stairs.forEach(function(d,k){ const a=k.split(':'); var inf=_stFl.info[k]; drawStairCell(d,+a[0],+a[1], !!(inf&&inf.landing)); });
  _stFl.extra.forEach(function(e){ drawStairCell(e.dir,e.c,e.r,true); });
  (function(){
    var tp=resolvedTerracePlan(_stFl), first=null;
    tp.platform.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1];
      p.push('<rect x="'+(GX+c*CS+2)+'" y="'+(GY+r*CS+2)+'" width="'+(CS-4)+'" height="'+(CS-4)+'" fill="#ce93d8" fill-opacity="0.22" stroke="#7b1fa2" stroke-width="1.5"/>');
      p.push('<text x="'+(GX+c*CS+CS/2)+'" y="'+(GY+r*CS+CS/2+3)+'" font-size="6.5" fill="#6a1b9a" text-anchor="middle" font-family="Arial" font-weight="700">PLATFORM</text>');
    });
    tp.canopy.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1]; if(!first)first=[c,r];
      p.push('<rect x="'+(GX+c*CS+1)+'" y="'+(GY+r*CS+1)+'" width="'+(CS-2)+'" height="'+(CS-2)+'" fill="#b3e5fc" fill-opacity="0.15" stroke="#0288d1" stroke-width="1.3" stroke-dasharray="6 3"/>');
      for(var ri=1;ri<4;ri++) p.push('<line x1="'+(GX+c*CS+ri*CS/4)+'" y1="'+(GY+r*CS+3)+'" x2="'+(GX+c*CS+ri*CS/4)+'" y2="'+(GY+(r+1)*CS-3)+'" stroke="#4fc3f7" stroke-width="0.65"/>');
    });
    if(first) p.push('<text x="'+(GX+first[0]*CS+4)+'" y="'+(GY+first[1]*CS+11)+'" font-size="7" fill="#0277bd" font-family="Arial" font-weight="700">FRP'+(terracePlan.authored?'':' · AUTO')+'</text>');
    tp.edges.forEach(function(v,k){
      var a=k.split(':'),P=pts(a[0],+a[1],+a[2]),A=P[0],B=P[1],mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
      if(v.b){
        p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="#ef6c00" stroke-width="7" opacity="0.32" stroke-dasharray="4 2"/>');
        p.push('<text x="'+mx+'" y="'+(my-4)+'" font-size="6.5" fill="#e65100" text-anchor="middle" font-family="Arial" font-weight="700">'+(setbackStairOuterForInner(k)||isStairBackBuildingEdge(k)?'BELOW · PORCH':'BELOW (not tower)')+'</text>');
      }
      if(v.a && isStairHeadOuterEdge(k) && !v.b){
        p.push('<text x="'+mx+'" y="'+(my-8)+'" font-size="6" fill="#455a64" text-anchor="middle" font-family="Arial" font-weight="700">HALF</text>');
      }
      if(!v.a) return;
      var style={wall:['#546e7a',5,(isStairHeadOuterEdge(k)?'TOWER':'WALL')],door:['#33691e',5,'DOOR'],sliderH:['#0277bd',5,'SLIDER'],sliderV:['#6a1b9a',5,'V-SLIDER']}[v.a];
      p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="'+style[0]+'" stroke-width="'+style[1]+'" stroke-linecap="round"/>');
      if(v.a==='sliderH'||v.a==='sliderV'){
        var dx=B[0]-A[0],dy=B[1]-A[1],ln=Math.hypot(dx,dy)||1,nx=-dy/ln*3,ny=dx/ln*3;
        p.push('<line x1="'+(A[0]+nx)+'" y1="'+(A[1]+ny)+'" x2="'+(B[0]+nx)+'" y2="'+(B[1]+ny)+'" stroke="'+style[0]+'" stroke-width="1.4"/>');
      }
      p.push('<text x="'+mx+'" y="'+(my+10)+'" font-size="6.5" fill="'+style[0]+'" text-anchor="middle" font-family="Arial" font-weight="700">'+style[2]+'</text>');
    });
    tp.edges.forEach(function(v,k){
      if(!v.a||v.b||!isStairHeadOuterEdge(k)) return;
      var inner=porchEndEdgeForOuter(k)||porchEndEdgeFromCompound(k); if(!inner) return;
      var iv=tp.edges.get(inner);
      if(iv&&iv.b) return;
      if(!walls.has(inner)||isCompoundLook(inner)) return;
      var P2=pts.apply(null,inner.split(':')), A2=P2[0], B2=P2[1], mx2=(A2[0]+B2[0])/2, my2=(A2[1]+B2[1])/2;
      p.push('<line x1="'+A2[0]+'" y1="'+A2[1]+'" x2="'+B2[0]+'" y2="'+B2[1]+'" stroke="#ef6c00" stroke-width="7" opacity="0.28" stroke-dasharray="4 2"/>');
      p.push('<text x="'+mx2+'" y="'+(my2-4)+'" font-size="6.5" fill="#e65100" text-anchor="middle" font-family="Arial" font-weight="700">BELOW · PORCH</text>');
    });
  })();
  if(LY.dims && stairs.size && typeof stairDesignReport==='function'){
    var _sr=stairDesignReport(), _sh=_sr.shown, _lab=null;
    stairs.forEach(function(d,k){ if(!_lab) _lab=k; });
    if(_lab){ var _sa=_lab.split(':'), _sx=GX+(+_sa[0])*CS+CS/2, _sy=GY+(+_sa[1])*CS-8;
      p.push('<text x="'+_sx+'" y="'+_sy+'" font-size="8" fill="'+(_sr.ok?'#2e7d32':'#c62828')+'" text-anchor="middle" font-family="Arial" font-weight="700">'+_sh.risers+'R × '+fmtIn(_sh.riserIn)+' · T '+fmtIn(_sh.treadIn)+' · 2R+T '+fmtIn(_sh.blondel)+'</text>');
    }
  }
  // furniture
  furniture.forEach(function(v,k){ const a=k.split(':'),c=+a[0],r=+a[1]; const isE=(typeof ELEC_TYPES!=='undefined')&&!!ELEC_TYPES[v.t]; if(isE)return; if(!LY.furniture && v.t!=='column')return; const fn=FDRAW[v.t]; if(!fn)return;
    var inner=fn(), cls=(typeof elecAnimClass==='function')?elecAnimClass(v.t):'';
    if(cls){ var halo=(cls==='elec-glow')?'<circle class="elec-halo" cx="28" cy="28" r="15" fill="#ffe082"/>':''; inner=halo+'<g class="'+cls+'">'+inner+'</g>'; }
    var tlab=(typeof itemTipText==='function')?itemTipText(v.t):(FNAME[v.t]||v.t);
    p.push('<g class="etip" data-etip="'+escAttr(tlab)+'" transform="translate('+(GX+c*CS-4)+' '+(GY+r*CS-4)+') rotate('+(v.r*90)+' 28 28)">'+inner+'</g>');
  });
  // ghost overlay (saved version under/over current) — skip when split shows B separately
  if(compareGhost && !compareSplit && !isoView){ appendGhostOverlay(p, compareGhost); }
  // grid dots
  if(LY.grid) for(let c=0;c<=COLS;c++)for(let r=0;r<=ROWS;r++)p.push('<circle cx="'+(GX+c*CS)+'" cy="'+(GY+r*CS)+'" r="1" fill="#d5dee1"/>');
  // airflow (heuristic: inflow arrow at each exterior / building-shell window)
  if(LY.airflow){ windows.forEach(function(type,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; var ad=airflowDir(t,c,r); if(!ad)return;
    var L2=26,ex=ad.ix+ad.dx*L2,ey=ad.iy+ad.dy*L2;
    p.push('<line x1="'+ad.ix+'" y1="'+ad.iy+'" x2="'+ex+'" y2="'+ey+'" stroke="#26a69a" stroke-width="2.4" stroke-linecap="round"/>');
    var px=-ad.dy,py=ad.dx; p.push('<polygon points="'+ex+','+ey+' '+(ex-ad.dx*7+px*4.5)+','+(ey-ad.dy*7+py*4.5)+' '+(ex-ad.dx*7-px*4.5)+','+(ey-ad.dy*7-py*4.5)+'" fill="#26a69a"/>');
    p.push('<circle cx="'+ad.ix+'" cy="'+ad.iy+'" r="3.5" fill="#80cbc4" stroke="#00897b" stroke-width="1"/>'); }); }
  // dimension L×B + area labels
  if(LY.dims||LY.areas){ ROOMS.forEach(function(rm){ if(rm.cells.length<1)return;
      var di=roomDimInfo(rm); var tx=GX+rm.cx*CS+CS/2, ty=GY+rm.cy*CS+CS/2+ (rm.label?12:2);
      if(LY.dims && (di.dimStr || !isYardRoom(rm))){ p.push('<text x="'+tx+'" y="'+ty+'" font-size="10" fill="'+(LY.night?'#cfd8dc':(di.known?'#4a5563':'#d23a3a'))+'" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace">'+(di.dimStr||'? × ?')+'</text>'); ty+=12; }
      if(LY.areas){ p.push('<text x="'+tx+'" y="'+ty+'" font-size="9" fill="'+(LY.night?'#b0bec5':'#3b7a57')+'" text-anchor="middle" font-family="Arial">'+(di.known?'≈ ':'')+fmtAreaNum(di.area)+' '+areaUnit()+'</text>'); }
    }); }
  // room labels
  if(LY.names) labels.forEach(function(txt,k){ const a=k.split(':'),c=+a[0],r=+a[1]; const cc=cellCenter(c,r);
    p.push('<text x="'+cc[0]+'" y="'+(cc[1]+4)+'" font-size="12" fill="'+(LY.night?'#e0e6ea':'#546e7a')+'" text-anchor="middle" font-family="Arial" font-weight="600">'+esc(txt)+'</text>');
  });
  if(typeof appendBathLoftSplits==='function') appendBathLoftSplits(p, ROOMS);
  // walls (compound can be hidden for clearer building view)
  if(!LY.compound){
    p.push('<rect x="'+GX+'" y="'+GY+'" width="'+(COLS*CS)+'" height="'+(ROWS*CS)+'" fill="none" stroke="#90a4ae" stroke-width="1.5" stroke-dasharray="8 5" opacity="0.7"/>');
  }
  walls.forEach(function(k){ if(!LY.compound&&isCompoundLook(k))return; const a=k.split(':'),P=pts(a[0],+a[1],+a[2]);
    var compound=isCompoundLook(k), tall=isTallWall(k);
    var sf=isStairFrontSouth(k)?stairFrontStyle:null;
    var sw=compound?5:(sf==='dwarf'?3.4:(PROJ.wallTrue?wallPx(k):6)), col=compound?'#6d7a66':(sf==='jali'?'#78909c':(sf==='dwarf'?'#546e7a':'#263238'));
    var dash=sf==='jali'?'3 2.5':(sf==='dwarf'?'7 3':'');
    if(tall && !isStairHeadOuterEdge(k)) p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#7fae5e" stroke-width="10" stroke-linecap="square" opacity="0.55"/>');
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="'+col+'" stroke-width="'+sw+'" stroke-linecap="square"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>');
    if(LY.stylefin && !compound){
      var sc=wallFinishStroke(k);
      if(sc) p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="'+sc+'" stroke-width="3.2" stroke-linecap="square" opacity="0.85"/>');
    }
  });
  if(beams&&beams.size) beams.forEach(function(kind,k){
    var P=pts.apply(null,k.split(':').map(function(x,i){ return i?+x:x; })), hide=kind!=='drop';
    var mx=(P[0][0]+P[1][0])/2, my=(P[0][1]+P[1][1])/2;
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="'+(hide?'#00897b':'#6d4c41')+'" stroke-width="'+(hide?7:9)+'" stroke-linecap="round" opacity="'+(hide?0.38:0.55)+'"'+(hide?' stroke-dasharray="5 3"':'')+'/>');
    p.push('<text x="'+mx+'" y="'+(my-6)+'" font-size="6.5" fill="'+(hide?'#00695c':'#4e342e')+'" text-anchor="middle" font-family="Arial" font-weight="700">'+beamLabel(hide)+'</text>');
  });
  if(LY.edgedims && !LY.elecOnly) appendEdgeDims(p);
  function appendWinGrill(p,t,A,B){
    var i, ss='#90a4ae', hi='#cfd8dc', len=t==='h'?(B[0]-A[0]):(B[1]-A[1]);
    if(t==='h'){
      p.push('<rect x="'+A[0]+'" y="'+(A[1]-4.2)+'" width="'+len+'" height="8.4" fill="none" stroke="'+ss+'" stroke-width="0.9"/>');
      for(i=1;i<=2;i++){ var x=A[0]+len*i/3; p.push('<line x1="'+x+'" y1="'+(A[1]-4.2)+'" x2="'+x+'" y2="'+(A[1]+4.2)+'" stroke="'+ss+'" stroke-width="0.75"/>'); }
      for(i=1;i<=3;i++){ var y=A[1]-4.2+8.4*i/4; p.push('<line x1="'+A[0]+'" y1="'+y+'" x2="'+B[0]+'" y2="'+y+'" stroke="'+hi+'" stroke-width="0.65"/>'); }
    } else {
      p.push('<rect x="'+(A[0]-4.2)+'" y="'+A[1]+'" width="8.4" height="'+len+'" fill="none" stroke="'+ss+'" stroke-width="0.9"/>');
      for(i=1;i<=2;i++){ var y=A[1]+len*i/3; p.push('<line x1="'+(A[0]-4.2)+'" y1="'+y+'" x2="'+(A[0]+4.2)+'" y2="'+y+'" stroke="'+ss+'" stroke-width="0.75"/>'); }
      for(i=1;i<=3;i++){ var x=A[0]-4.2+8.4*i/4; p.push('<line x1="'+x+'" y1="'+A[1]+'" x2="'+x+'" y2="'+B[1]+'" stroke="'+hi+'" stroke-width="0.65"/>'); }
    }
  }
  // windows: grill on the outside face, sliding sash on the inside (room) face
  windows.forEach(function(type,k){ if(!LY.compound&&isCompoundLook(k))return; const a=k.split(':'),t=a[0],c=+a[1],r=+a[2],P=pts(t,c,r); var A=P[0],B=P[1];
    if(winType(type)==='S'&&winAspect(type)==='vertical'){
      var OA=A,OB=B; A=[OA[0]+(OB[0]-OA[0])*0.24,OA[1]+(OB[1]-OA[1])*0.24]; B=[OA[0]+(OB[0]-OA[0])*0.76,OA[1]+(OB[1]-OA[1])*0.76];
    }
    var kind=winType(type), col=winTint(type), gl=kind==='A'?'#e0f2f1':kind==='V'?'#fff3e0':kind==='F'?'#eceff1':kind==='C'?'#f3e5f5':'#eaf3fb';
    const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
    var sd=edgeSides(t,c,r), go=6, si=5, hasLower=winHasLower(type);
    var gA=[A[0]+sd.ox*go,A[1]+sd.oy*go], gB=[B[0]+sd.ox*go,B[1]+sd.oy*go];
    var sA=[A[0]+sd.ix*si,A[1]+sd.iy*si], sB=[B[0]+sd.ix*si,B[1]+sd.iy*si];
    if(hasLower) p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="#fafcfc" stroke-width="8"/>');
    if(hasLower && LY.grill && winHasGrill(type)) appendWinGrill(p,t,gA,gB);
    if(LY.sash!==false && hasLower){
      if(t==='h'){
        p.push('<rect x="'+Math.min(sA[0],sB[0])+'" y="'+(sA[1]-2.4)+'" width="'+CS+'" height="4.8" fill="'+gl+'" stroke="'+col+'" stroke-width="1.3"/>');
        if(kind==='A'){ p.push('<path d="M'+(mx-8)+' '+(sA[1]-2.4)+' L'+mx+' '+(sA[1]+5)+' L'+(mx+8)+' '+(sA[1]-2.4)+'" fill="none" stroke="'+col+'" stroke-width="1.2"/>'); }
        else if(kind==='S'){ p.push('<line x1="'+(sA[0]+3)+'" y1="'+(sA[1]-0.6)+'" x2="'+(mx+4)+'" y2="'+(sA[1]-0.6)+'" stroke="'+col+'" stroke-width="1.2"/><line x1="'+(mx-4)+'" y1="'+(sA[1]+0.6)+'" x2="'+(sB[0]-3)+'" y2="'+(sA[1]+0.6)+'" stroke="'+col+'" stroke-width="1.2"/>'); }
        else if(kind==='V'){ for(var vi=0;vi<3;vi++){ var vy=sA[1]-1.5+vi*1.5; p.push('<line x1="'+(Math.min(sA[0],sB[0])+4)+'" y1="'+vy+'" x2="'+(Math.max(sA[0],sB[0])-4)+'" y2="'+vy+'" stroke="'+col+'" stroke-width="1.15"/>'); } }
        else if(kind==='F'){ p.push('<line x1="'+(mx-5)+'" y1="'+(sA[1]-1.6)+'" x2="'+(mx+5)+'" y2="'+(sA[1]+1.6)+'" stroke="'+col+'" stroke-width="1.15"/><line x1="'+(mx-5)+'" y1="'+(sA[1]+1.6)+'" x2="'+(mx+5)+'" y2="'+(sA[1]-1.6)+'" stroke="'+col+'" stroke-width="1.15"/>'); }
      } else {
        p.push('<rect x="'+(sA[0]-2.4)+'" y="'+Math.min(sA[1],sB[1])+'" width="4.8" height="'+CS+'" fill="'+gl+'" stroke="'+col+'" stroke-width="1.3"/>');
        if(kind==='A'){ p.push('<path d="M'+(sA[0]-2.4)+' '+(my-8)+' L'+(sA[0]+5)+' '+my+' L'+(sA[0]-2.4)+' '+(my+8)+'" fill="none" stroke="'+col+'" stroke-width="1.2"/>'); }
        else if(kind==='S'){ p.push('<line x1="'+(sA[0]-0.6)+'" y1="'+(sA[1]+3)+'" x2="'+(sA[0]-0.6)+'" y2="'+(my+4)+'" stroke="'+col+'" stroke-width="1.2"/><line x1="'+(sA[0]+0.6)+'" y1="'+(my-4)+'" x2="'+(sA[0]+0.6)+'" y2="'+(sB[1]-3)+'" stroke="'+col+'" stroke-width="1.2"/>'); }
        else if(kind==='V'){ for(var vj=0;vj<3;vj++){ var vx=sA[0]-1.5+vj*1.5; p.push('<line x1="'+vx+'" y1="'+(Math.min(sA[1],sB[1])+4)+'" x2="'+vx+'" y2="'+(Math.max(sA[1],sB[1])-4)+'" stroke="'+col+'" stroke-width="1.15"/>'); } }
        else if(kind==='F'){ p.push('<line x1="'+(sA[0]-1.6)+'" y1="'+(my-5)+'" x2="'+(sA[0]+1.6)+'" y2="'+(my+5)+'" stroke="'+col+'" stroke-width="1.15"/><line x1="'+(sA[0]+1.6)+'" y1="'+(my-5)+'" x2="'+(sA[0]-1.6)+'" y2="'+(my+5)+'" stroke="'+col+'" stroke-width="1.15"/>'); }
      }
    } else if(hasLower) {
      p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="'+col+'" stroke-width="1.6" stroke-dasharray="4 3"/>');
    }
    if(LY.sash!==false && winHasClere(type)){
      var cA=[A[0]+sd.ox*12,A[1]+sd.oy*12], cB=[B[0]+sd.ox*12,B[1]+sd.oy*12];
      if(t==='h'){ p.push('<rect x="'+Math.min(cA[0],cB[0])+'" y="'+(cA[1]-2.2)+'" width="'+CS+'" height="4.4" fill="#4fc3f7" stroke="#7b1fa2" stroke-width="1.6"/>'); p.push('<line x1="'+mx+'" y1="'+(cA[1]-2.2)+'" x2="'+mx+'" y2="'+(cA[1]+2.2)+'" stroke="#01579b" stroke-width="1.1"/>'); }
      else { p.push('<rect x="'+(cA[0]-2.2)+'" y="'+Math.min(cA[1],cB[1])+'" width="4.4" height="'+CS+'" fill="#4fc3f7" stroke="#7b1fa2" stroke-width="1.6"/>'); p.push('<line x1="'+(cA[0]-2.2)+'" y1="'+my+'" x2="'+(cA[0]+2.2)+'" y2="'+my+'" stroke="#01579b" stroke-width="1.1"/>'); }
    }
    planBadge(p,mx,my,winCode(k)+(winAspect(type)==='vertical'?'↕':''),col);
  });
  if(LY.chajja){ windows.forEach(function(type,k){
    if(!winHasChajja(type)) return; if(!LY.compound&&isCompoundLook(k)) return;
    var a=k.split(':'),t=a[0],c=+a[1],r=+a[2], out=edgeOutward(t,c,r); if(!out) return;
    var P=pts(t,c,r), A=P[0], B=P[1], d=CS*0.38, ox=out.nx*d, oy=out.ny*d;
    if(winType(type)==='S'&&winAspect(type)==='vertical'){ var OA=A,OB=B; A=[OA[0]+(OB[0]-OA[0])*0.24,OA[1]+(OB[1]-OA[1])*0.24]; B=[OA[0]+(OB[0]-OA[0])*0.76,OA[1]+(OB[1]-OA[1])*0.76]; }
    p.push('<polygon points="'+A[0]+','+A[1]+' '+B[0]+','+B[1]+' '+(B[0]+ox)+','+(B[1]+oy)+' '+(A[0]+ox)+','+(A[1]+oy)+'" fill="url(#chajjapat)" stroke="#78909c" stroke-width="1.1" opacity="0.92"/>');
  }); }
  var _dwr=stairDwarfRailRun();
  if(_dwr){
    var dA=pts(_dwr.t,_dwr.x0,_dwr.y0)[0], dB=pts(_dwr.t,_dwr.x1-1,_dwr.y1)[1];
    p.push('<line x1="'+dA[0]+'" y1="'+(dA[1]+7)+'" x2="'+dB[0]+'" y2="'+(dB[1]+7)+'" stroke="#90a4ae" stroke-width="2"/>');
    p.push('<line x1="'+dA[0]+'" y1="'+(dA[1]+14)+'" x2="'+dB[0]+'" y2="'+(dB[1]+14)+'" stroke="#eceff1" stroke-width="2.2"/>');
  }
  if(LY.rail){ porchRailRuns().forEach(function(run){
    var first=run.edges[0], last=run.edges[run.edges.length-1];
    var A=pts(first.t,first.c,first.r)[0], B=pts(last.t,last.c,last.r)[1];
    var open=run.gate?_railOpen(run.key):0;
    var dx=B[0]-A[0], dy=B[1]-A[1], nx=run.nx, ny=run.ny, inset=6;
    function leaf(p0,p1){
      var ox=nx*inset, oy=ny*inset, ox2=nx*(inset+8), oy2=ny*(inset+8);
      var a0=p0[0]+ox, a1=p0[1]+oy, b0=p1[0]+ox, b1=p1[1]+oy;
      var c0=p1[0]+ox2, c1=p1[1]+oy2, d0=p0[0]+ox2, d1=p0[1]+oy2;
      p.push('<polygon points="'+a0+','+a1+' '+b0+','+b1+' '+c0+','+c1+' '+d0+','+d1+'" fill="#eceff1" stroke="#90a4ae" stroke-width="1.15" opacity="0.92"/>');
      p.push('<line x1="'+a0+'" y1="'+a1+'" x2="'+b0+'" y2="'+b1+'" stroke="#eceff1" stroke-width="2.1"/>');
      var len=Math.hypot(b0-a0,b1-a1)||1, n=Math.max(2, Math.round(len/13));
      for(var i=0;i<=n;i++){ var t=i/n, px=a0+(b0-a0)*t, py=a1+(b1-a1)*t;
        p.push('<line x1="'+px+'" y1="'+py+'" x2="'+(px+nx*8)+'" y2="'+(py+ny*8)+'" stroke="#90a4ae" stroke-width="'+(i===0||i===n?2:1.2)+'"/>'); }
    }
    if(!run.gate || open<0.02){
      leaf(A,B);
    } else {
      var leafW=0.5, gap=open*leafW*0.92;
      var a1=Math.max(0.04, leafW-gap), b0=Math.min(0.96, leafW+gap);
      leaf(A, [A[0]+dx*a1, A[1]+dy*a1]);
      leaf([A[0]+dx*b0, A[1]+dy*b0], B);
      p.push('<line x1="'+(A[0]+dx*a1)+'" y1="'+(A[1]+dy*a1)+'" x2="'+(A[0]+dx*b0)+'" y2="'+(A[1]+dy*b0)+'" stroke="#90a4ae" stroke-width="1.4" stroke-dasharray="5 4"/>');
    }
    if(run.gate){
      var mx=(A[0]+B[0])/2+nx*18, my=(A[1]+B[1])/2+ny*18;
      p.push('<rect x="'+(mx-16)+'" y="'+(my-7)+'" width="32" height="14" rx="3" fill="#eceff1" stroke="#546e7a" stroke-width="1"/>');
      p.push('<text x="'+mx+'" y="'+(my+3.5)+'" font-size="8" fill="#37474f" text-anchor="middle" font-family="Arial" font-weight="700">'+(open>0.15?'OPEN':'RAIL')+'</text>');
    }
  }); }
  if(LY.slab){ (LY.ssroof?slabParapetRuns().concat(slabWellRailRuns()):slabParapetRuns()).forEach(function(run){
    var A=pts(run.t,run.edges[0].c,run.edges[0].r)[0], B=pts(run.t,run.edges[run.edges.length-1].c,run.edges[run.edges.length-1].r)[1];
    p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="'+(LY.ssroof?'#90a4ae':'#78909c')+'" stroke-width="'+(LY.ssroof?1.6:2.2)+'" stroke-dasharray="'+(LY.ssroof?'1 3':'3 2')+'" opacity="0.7"/>');
  }); }
  if(railMarks) railMarks.forEach(function(kind,ek){
    if(kind!=='X') return;
    var a=ek.split(':'), P=pts(a[0],+a[1],+a[2]);
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#ef6c00" stroke-width="1.6" stroke-dasharray="5 3" opacity="0.7"/>');
  });
  // doors (house swings) + one sliding compound gate per adjacent run
  var _cgateKeys={};
  if(LY.compound) compoundGateRuns().forEach(function(run){
    Object.keys(run.keys).forEach(function(k){ _cgateKeys[k]=1; });
    var first=run.items[0], last=run.items[run.n-1];
    var A=pts(first.t,first.c,first.r)[0], B=pts(last.t,last.c,last.r)[1];
    var inn=compoundInward(first.t,first.c,first.r), open=_cgateOpen(run);
    var dx=B[0]-A[0], dy=B[1]-A[1], nx=inn.nx, ny=inn.ny, inset=5;
    p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="#fafcfc" stroke-width="10"/>');
    function gateLeaf(p0,p1){
      var ox=nx*inset, oy=ny*inset, ox2=nx*(inset+10), oy2=ny*(inset+10);
      var a0=p0[0]+ox, a1=p0[1]+oy, b0=p1[0]+ox, b1=p1[1]+oy;
      var c0=p1[0]+ox2, c1=p1[1]+oy2, d0=p0[0]+ox2, d1=p0[1]+oy2;
      p.push('<polygon points="'+a0+','+a1+' '+b0+','+b1+' '+c0+','+c1+' '+d0+','+d1+'" fill="#cfd8dc" stroke="#607d8b" stroke-width="1.2"/>');
      var len=Math.hypot(b0-a0,b1-a1)||1, n=Math.max(3, Math.round(len/10));
      for(var i=0;i<=n;i++){ var t=i/n, px=a0+(b0-a0)*t, py=a1+(b1-a1)*t;
        p.push('<line x1="'+px+'" y1="'+py+'" x2="'+(px+nx*10)+'" y2="'+(py+ny*10)+'" stroke="#78909c" stroke-width="'+(i===0||i===n?2:1.15)+'"/>'); }
    }
    if(open<0.02){ gateLeaf(A,B); }
    else {
      var leafW=0.5, gap=open*leafW*0.9;
      var a1=Math.max(0.05, leafW-gap), b0=Math.min(0.95, leafW+gap);
      gateLeaf(A, [A[0]+dx*a1, A[1]+dy*a1]);
      gateLeaf([A[0]+dx*b0, A[1]+dy*b0], B);
    }
    var mx=(A[0]+B[0])/2+nx*18, my=(A[1]+B[1])/2+ny*18;
    planBadge(p,mx,my, open>0.15?'OPEN':'GATE', '#455a64');
  });
  doors.forEach(function(v,k){ if(!LY.compound&&isCompoundEdge(k))return; if(_cgateKeys[k])return; const a=k.split(':'),t=a[0]; const g=geom(t,+a[1],+a[2],v.s);
    var _wp=PROJ.wallTrue?wallPx(k):6, _ko=Math.max(9,_wp+1.5), _jh=Math.max(5,_wp/2);
    p.push('<line x1="'+g.A[0]+'" y1="'+g.A[1]+'" x2="'+g.B[0]+'" y2="'+g.B[1]+'" stroke="#fafcfc" stroke-width="'+_ko+'"/>');
    if(t==='h') p.push('<line x1="'+g.A[0]+'" y1="'+(g.A[1]-_jh)+'" x2="'+g.A[0]+'" y2="'+(g.A[1]+_jh)+'" stroke="#263238" stroke-width="4"/><line x1="'+g.B[0]+'" y1="'+(g.B[1]-_jh)+'" x2="'+g.B[0]+'" y2="'+(g.B[1]+_jh)+'" stroke="#263238" stroke-width="4"/>');
    else p.push('<line x1="'+(g.A[0]-_jh)+'" y1="'+g.A[1]+'" x2="'+(g.A[0]+_jh)+'" y2="'+g.A[1]+'" stroke="#263238" stroke-width="4"/><line x1="'+(g.B[0]-_jh)+'" y1="'+g.B[1]+'" x2="'+(g.B[0]+_jh)+'" y2="'+g.B[1]+'" stroke="#263238" stroke-width="4"/>');
    p.push('<path d="'+arcD(g.Hh,g.Tc,g.To,g.L)+'" fill="none" stroke="#90a4ae" stroke-width="1.6"/>');
    var _aC=Math.atan2(g.Tc[1]-g.Hh[1],g.Tc[0]-g.Hh[0]),_aO=Math.atan2(g.To[1]-g.Hh[1],g.To[0]-g.Hh[0]);
    while(_aO-_aC>Math.PI)_aO-=2*Math.PI; while(_aO-_aC<-Math.PI)_aO+=2*Math.PI;
    var _fr = _doorFrac(k);
    var _a=_aC+(_aO-_aC)*_fr, _lx=g.Hh[0]+g.L*Math.cos(_a), _ly=g.Hh[1]+g.L*Math.sin(_a);
    p.push('<line x1="'+g.Hh[0]+'" y1="'+g.Hh[1]+'" x2="'+_lx.toFixed(1)+'" y2="'+_ly.toFixed(1)+'" stroke="#37474f" stroke-width="3"/>');
    p.push('<circle cx="'+g.Hh[0]+'" cy="'+g.Hh[1]+'" r="2.6" fill="#37474f"/>');
    const mx=(g.A[0]+g.B[0])/2,my=(g.A[1]+g.B[1])/2;
    planBadge(p,mx,my,doorCode(v,k),'#455a64');
  });
  // sash animation — S slides, A tips, V louvers open (inside face)
  if(LY.sash!==false) windows.forEach(function(type,k){ var sl=_winSlide(k); if(!sl)return; var kind=winType(type); if(kind==='F')return;
    const a=k.split(':'),t=a[0],c=+a[1],r=+a[2],P=pts(t,c,r),A=P[0],B=P[1], sd=edgeSides(t,c,r), si=5;
    var sAy=A[1]+sd.iy*si, sAx=A[0]+sd.ix*si, mx=(A[0]+B[0])/2, my=(A[1]+B[1])/2;
    if(kind==='S'){
      if(t==='h'){ const off=sl*(CS/2); p.push('<rect x="'+(A[0]+off)+'" y="'+(sAy-2.4)+'" width="'+(CS/2)+'" height="4.8" fill="#9cc0ea" stroke="#1e5fa8" stroke-width="1" opacity="0.7"/>'); }
      else { const off=sl*(CS/2); p.push('<rect x="'+(sAx-2.4)+'" y="'+(A[1]+off)+'" width="4.8" height="'+(CS/2)+'" fill="#9cc0ea" stroke="#1e5fa8" stroke-width="1" opacity="0.7"/>'); }
    } else if(kind==='A'){
      var tip=5+sl*9;
      if(t==='h') p.push('<path d="M'+(mx-9)+' '+(sAy-2.4)+' L'+mx+' '+(sAy+tip)+' L'+(mx+9)+' '+(sAy-2.4)+'" fill="#bfe6df" fill-opacity="0.35" stroke="#00897b" stroke-width="1.35"/>');
      else p.push('<path d="M'+(sAx-2.4)+' '+(my-9)+' L'+(sAx+tip)+' '+my+' L'+(sAx-2.4)+' '+(my+9)+'" fill="#bfe6df" fill-opacity="0.35" stroke="#00897b" stroke-width="1.35"/>');
    } else if(kind==='V'){
      var vo=sl*6;
      if(t==='h'){ for(var vi=0;vi<3;vi++){ var vy=sAy-1.6+vi*1.6; p.push('<line x1="'+(Math.min(A[0],B[0])+4)+'" y1="'+vy+'" x2="'+(Math.max(A[0],B[0])-4)+'" y2="'+(vy+vo)+'" stroke="#ef6c00" stroke-width="1.4"/>'); } }
      else { for(var vj=0;vj<3;vj++){ var vx=sAx-1.6+vj*1.6; p.push('<line x1="'+vx+'" y1="'+(Math.min(A[1],B[1])+4)+'" x2="'+(vx+vo)+'" y2="'+(Math.max(A[1],B[1])-4)+'" stroke="#ef6c00" stroke-width="1.4"/>'); } }
    }
    if(winHasClere(type)){
      var cvo=sl*5, cox=sd.ox*11, coy=sd.oy*11;
      if(t==='h') p.push('<line x1="'+(Math.min(A[0],B[0])+5+cox)+'" y1="'+(A[1]+coy)+'" x2="'+(Math.max(A[0],B[0])-5+cox)+'" y2="'+(A[1]+coy+cvo)+'" stroke="#7b1fa2" stroke-width="1.4"/>');
      else p.push('<line x1="'+(A[0]+cox)+'" y1="'+(Math.min(A[1],B[1])+5+coy)+'" x2="'+(A[0]+cox+cvo)+'" y2="'+(Math.max(A[1],B[1])-5+coy)+'" stroke="#7b1fa2" stroke-width="1.4"/>');
    }
  });
  // trail + man
  if(animState.manIdx!=null && trail.length>1){ var idx=animState.manIdx, i=Math.floor(idx), f=idx-i, n=trail.length;
    var d=''; for(var q=0;q<=Math.min(i,n-1);q++){ var cq=cellCenter(trail[q][0],trail[q][1]); d+=(q?'L':'M')+cq[0]+' '+cq[1]+' '; }
    var Aa=cellCenter(trail[Math.min(i,n-1)][0],trail[Math.min(i,n-1)][1]), Bb=cellCenter(trail[Math.min(i+1,n-1)][0],trail[Math.min(i+1,n-1)][1]);
    var px=Aa[0]+(Bb[0]-Aa[0])*f, py=Aa[1]+(Bb[1]-Aa[1])*f;
    d+='L'+px+' '+py+' ';
    p.push('<path d="'+d+'" fill="none" stroke="#ff7043" stroke-width="2.5" stroke-dasharray="6 4" stroke-linejoin="round"/>');
    p.push('<circle cx="'+px+'" cy="'+py+'" r="12" fill="#ff5722"/><circle cx="'+px+'" cy="'+(py-4)+'" r="4" fill="#fff"/><rect x="'+(px-4)+'" y="'+(py+1)+'" width="8" height="7" rx="2" fill="#fff"/>');
  } else if(LY.walk){
  if(trail.length>1){ let d='';
    for(let i=0;i<trail.length;i++){ const cc=cellCenter(trail[i][0],trail[i][1]); d+=(i?'L':'M')+cc[0]+' '+cc[1]+' '; }
    p.push('<path d="'+d+'" fill="none" stroke="#ff7043" stroke-width="2.5" stroke-dasharray="6 4" stroke-linejoin="round"/>');
    const s=cellCenter(trail[0][0],trail[0][1]);
    p.push('<circle cx="'+s[0]+'" cy="'+s[1]+'" r="4" fill="#ff7043"/><text x="'+s[0]+'" y="'+(s[1]-8)+'" font-size="9" fill="#e64a19" text-anchor="middle" font-family="Arial">start</text>');
  }
  if(man){ const cc=cellCenter(man.c,man.r);
    p.push('<circle cx="'+cc[0]+'" cy="'+cc[1]+'" r="12" fill="#ff5722" opacity="0.9"/>');
    p.push('<circle cx="'+cc[0]+'" cy="'+(cc[1]-4)+'" r="4" fill="#fff"/>');
    p.push('<rect x="'+(cc[0]-4)+'" y="'+(cc[1]+1)+'" width="8" height="7" rx="2" fill="#fff"/>');
  }
  }
  // night glow (lamp in each room + lit windows)
  if(LY.night){ ROOMS.forEach(function(rm){ if(rm.type==='stair')return; var gx=GX+rm.cx*CS+CS/2, gy=GY+rm.cy*CS+CS/2;
    p.push('<circle cx="'+gx+'" cy="'+gy+'" r="'+(18+rm.cells.length*1.5)+'" fill="#ffd54f" opacity="0.16"/><circle cx="'+gx+'" cy="'+gy+'" r="5" fill="#fff59d"/>'); });
    windows.forEach(function(type,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; var P=pts(t,c,r); p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#fff59d" stroke-width="3" opacity="0.8"/>'); }); }
  // isolate room dim
  if(isolateCells&&isolateCells.length){ var isoSet={}; isolateCells.forEach(function(cl){isoSet[cl[0]+':'+cl[1]]=1;});
    for(var ic=0;ic<COLS;ic++)for(var ir=0;ir<ROWS;ir++){ if(!isoSet[ic+':'+ir]) p.push('<rect x="'+(GX+ic*CS)+'" y="'+(GY+ir*CS)+'" width="'+CS+'" height="'+CS+'" fill="#263238" opacity="0.35"/>'); }
    isolateCells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS+1)+'" y="'+(GY+cl[1]*CS+1)+'" width="'+(CS-2)+'" height="'+(CS-2)+'" fill="none" stroke="#7c4dff" stroke-width="2"/>'); }); }
  // inspect highlight
  if(inspectSel){ if(inspectSel.kind==='room'&&inspectSel.cells){ inspectSel.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="#29b6f6" opacity="0.22"/>'); }); }
    else if(inspectSel.kind==='furn'&&inspectSel.key){ var ia=inspectSel.key.split(':'); p.push('<rect x="'+(GX+(+ia[0])*CS+2)+'" y="'+(GY+(+ia[1])*CS+2)+'" width="'+(CS-4)+'" height="'+(CS-4)+'" fill="none" stroke="#0297d7" stroke-width="2.5"/>'); }
    else if((inspectSel.kind==='door'||inspectSel.kind==='win'||inspectSel.kind==='beam')&&inspectSel.key){ var ea=inspectSel.key.split(':'),EP=pts(ea[0],+ea[1],+ea[2]); p.push('<line x1="'+EP[0][0]+'" y1="'+EP[0][1]+'" x2="'+EP[1][0]+'" y2="'+EP[1][1]+'" stroke="#0297d7" stroke-width="8" opacity="0.55"/>'); }
    else if(inspectSel.kind==='rail'){ porchRailRuns().forEach(function(run){ if(run.key!==inspectSel.key)return; run.edges.forEach(function(e){ var EP=pts(e.t,e.c,e.r); p.push('<line x1="'+EP[0][0]+'" y1="'+EP[0][1]+'" x2="'+EP[1][0]+'" y2="'+EP[1][1]+'" stroke="#0297d7" stroke-width="8" opacity="0.5"/>'); }); }); } }
  // measure overlay (live + sticky)
  function drawMeasure(pts,kind,label,col){ if(!pts||!pts.length)return; col=col||'#d81b60';
    pts.forEach(function(pt){ var cc=cellCenter(pt[0],pt[1]); p.push('<circle cx="'+cc[0]+'" cy="'+cc[1]+'" r="4" fill="'+col+'"/>'); });
    if(kind==='dist'&&pts.length>=2){ var A=cellCenter(pts[0][0],pts[0][1]),B=cellCenter(pts[1][0],pts[1][1]);
      p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="'+col+'" stroke-width="2" stroke-dasharray="5 3"/>');
      var mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2, lab=label||''; var tw=Math.max(52, lab.length*7+8);
      p.push('<rect x="'+(mx-tw/2)+'" y="'+(my-9)+'" width="'+tw+'" height="16" rx="4" fill="#fff" opacity="0.92"/><text x="'+mx+'" y="'+(my+3)+'" font-size="11" fill="'+col+'" text-anchor="middle" font-family="Arial" font-weight="bold">'+esc(lab)+'</text>'); }
    else if(kind==='angle'&&pts.length>=3){ var A2=cellCenter(pts[0][0],pts[0][1]),B2=cellCenter(pts[1][0],pts[1][1]),C2=cellCenter(pts[2][0],pts[2][1]);
      p.push('<line x1="'+A2[0]+'" y1="'+A2[1]+'" x2="'+B2[0]+'" y2="'+B2[1]+'" stroke="'+col+'" stroke-width="2"/><line x1="'+B2[0]+'" y1="'+B2[1]+'" x2="'+C2[0]+'" y2="'+C2[1]+'" stroke="'+col+'" stroke-width="2"/>');
      p.push('<rect x="'+(B2[0]-30)+'" y="'+(B2[1]-22)+'" width="60" height="16" rx="4" fill="#fff" opacity="0.92"/><text x="'+B2[0]+'" y="'+(B2[1]-10)+'" font-size="11" fill="'+col+'" text-anchor="middle" font-family="Arial" font-weight="bold">'+esc(label||'')+'</text>'); }
    else if(kind==='area'&&pts.length>=2){ var d=''; for(var mi=0;mi<pts.length;mi++){ var cc=cellCenter(pts[mi][0],pts[mi][1]); d+=(mi?'L':'M')+cc[0]+' '+cc[1]+' '; } d+='Z';
      p.push('<path d="'+d+'" fill="'+col+'" fill-opacity="0.12" stroke="'+col+'" stroke-width="2" stroke-dasharray="5 3"/>');
      if(label){ var cx=0,cy=0; pts.forEach(function(pt){ var q=cellCenter(pt[0],pt[1]); cx+=q[0];cy+=q[1];}); cx/=pts.length;cy/=pts.length;
        p.push('<rect x="'+(cx-36)+'" y="'+(cy-9)+'" width="72" height="16" rx="4" fill="#fff" opacity="0.92"/><text x="'+cx+'" y="'+(cy+3)+'" font-size="11" fill="'+col+'" text-anchor="middle" font-family="Arial" font-weight="bold">'+esc(label)+'</text>'); } }
  }
  if(measureSticky) drawMeasure(measureSticky.pts, measureSticky.kind, measureSticky.label, '#ad1457');
  if(measurePts.length) drawMeasure(measurePts, measureKind, (measureKind==='dist'&&measurePts.length===2)?fmtLen(Math.hypot(measurePts[1][0]-measurePts[0][0],measurePts[1][1]-measurePts[0][1])*ftPerCell): (measureKind==='angle'&&measurePts.length===3)?(function(){var a=Math.atan2(measurePts[0][1]-measurePts[1][1],measurePts[0][0]-measurePts[1][0]),b=Math.atan2(measurePts[2][1]-measurePts[1][1],measurePts[2][0]-measurePts[1][0]);var d=Math.abs(a-b)*180/Math.PI; if(d>180)d=360-d; return d.toFixed(0)+'°';})(): (measureKind==='area'&&measurePts.length>=3)?(fmtArea(polyAreaCells(measurePts),1)):null, '#d81b60');
  // markups
  markups.forEach(function(mk){ drawMarkup(p, mk); });
  if(markupDraft.length){ markupDraft.forEach(function(pt){ var cc=cellCenter(pt[0],pt[1]); p.push('<circle cx="'+cc[0]+'" cy="'+cc[1]+'" r="4" fill="#e65100"/>'); });
    if(markupTool==='arrow'&&markupDraft.length===2){ var mA=cellCenter(markupDraft[0][0],markupDraft[0][1]),mB=cellCenter(markupDraft[1][0],markupDraft[1][1]);
      p.push('<line x1="'+mA[0]+'" y1="'+mA[1]+'" x2="'+mB[0]+'" y2="'+mB[1]+'" stroke="#e65100" stroke-width="2.5" marker-end="url(#mkarrow)"/>'); }
    if(markupTool==='cloud'&&markupDraft.length===2){ var x1=Math.min(markupDraft[0][0],markupDraft[1][0]),x2=Math.max(markupDraft[0][0],markupDraft[1][0]),y1=Math.min(markupDraft[0][1],markupDraft[1][1]),y2=Math.max(markupDraft[0][1],markupDraft[1][1]);
      p.push('<rect x="'+(GX+x1*CS+4)+'" y="'+(GY+y1*CS+4)+'" width="'+((x2-x1+1)*CS-8)+'" height="'+((y2-y1+1)*CS-8)+'" fill="none" stroke="#e65100" stroke-width="2" stroke-dasharray="4 3" rx="10"/>'); } }
  // door / window click-targets (animate mode)
  if(mode==='animate' && !animating){
    doors.forEach(function(v,k){ var a=k.split(':'); var g=geom(a[0],+a[1],+a[2],v.s); var mx=(g.A[0]+g.B[0])/2,my=(g.A[1]+g.B[1])/2; p.push('<circle class="doorhit" data-door="'+k+'" cx="'+mx+'" cy="'+my+'" r="12" fill="#000" fill-opacity="0" style="cursor:pointer"/>'); });
    windows.forEach(function(type,k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]); var mx=(P[0][0]+P[1][0])/2,my=(P[0][1]+P[1][1])/2; p.push('<circle class="winhit" data-win="'+k+'" cx="'+mx+'" cy="'+my+'" r="11" fill="#000" fill-opacity="0" style="cursor:pointer"/>'); });
    if(LY.rail) porchRailRuns().forEach(function(run){
      var first=run.edges[0], last=run.edges[run.edges.length-1];
      var A=pts(first.t,first.c,first.r)[0], B=pts(last.t,last.c,last.r)[1];
      var mx=(A[0]+B[0])/2+run.nx*12, my=(A[1]+B[1])/2+run.ny*12;
      p.push('<circle class="railhit" data-rail="'+run.key+'" cx="'+mx+'" cy="'+my+'" r="14" fill="#000" fill-opacity="0" style="cursor:pointer"/>');
    });
  }
  // clash check (doors blocked by furniture, or two doors into same cell)
  if(LY.clash){ var scount={}; var marks=[];
    doors.forEach(function(v,k){ var a=k.split(':'); var sc=doorSwingCell(a[0],+a[1],+a[2],v.s); var ck=sc[0]+':'+sc[1]; scount[ck]=(scount[ck]||0)+1; if(furniture.has(ck))marks.push(ck); });
    Object.keys(scount).forEach(function(ck){ if(scount[ck]>1)marks.push(ck); });
    marks.forEach(function(ck){ var a=ck.split(':'),c=+a[0],r=+a[1],x=GX+c*CS,y=GY+r*CS; p.push('<rect x="'+x+'" y="'+y+'" width="'+CS+'" height="'+CS+'" fill="#e53935" opacity="0.22"/><circle cx="'+(x+CS/2)+'" cy="'+(y+CS/2)+'" r="9" fill="#e53935"/><text x="'+(x+CS/2)+'" y="'+(y+CS/2+3.5)+'" font-size="11" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">!</text>'); }); }
  // legend box
    if(LY.legend){ var lx=GX+8, ly=GY+8, lw=176, lh=(LY.bathloft?426:406)+(LY.colors?70:0); var boxAt=p.length; p.push('<rect x="'+lx+'" y="'+ly+'" width="'+lw+'" height="'+lh+'" rx="6" fill="#ffffff" opacity="0.95" stroke="#cfd8dc"/>');
    var yy=ly+18; function leg(sym,txt){ p.push(sym); p.push('<text x="'+(lx+30)+'" y="'+(yy+4)+'" font-size="10" fill="#455a64" font-family="Arial">'+txt+'</text>'); yy+=20; }
    p.push('<text x="'+(lx+8)+'" y="'+(ly+13)+'" font-size="10" fill="#263238" font-family="Arial" font-weight="bold">LEGEND</text>'); yy=ly+30;
    leg('<path d="M'+(lx+10)+' '+(yy+6)+' A 12 12 0 0 1 '+(lx+22)+' '+(yy-6)+'" fill="none" stroke="#37474f" stroke-width="2"/><line x1="'+(lx+10)+'" y1="'+(yy+6)+'" x2="'+(lx+10)+'" y2="'+(yy-6)+'" stroke="#37474f" stroke-width="2"/>','Door (swing)');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="#eaf3fb" stroke="#3a7bd5"/>','Sliding S1, S2…');
    leg('<rect x="'+(lx+12)+'" y="'+(yy-7)+'" width="8" height="12" fill="#eaf3fb" stroke="#3a7bd5"/>','Vertical sliding S↕');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="#e0f2f1" stroke="#00897b"/>','Awning A1, A2…');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="#fff3e0" stroke="#ef6c00"/><line x1="'+(lx+10)+'" y1="'+(yy-2)+'" x2="'+(lx+22)+'" y2="'+(yy-2)+'" stroke="#ef6c00"/><line x1="'+(lx+10)+'" y1="'+yy+'" x2="'+(lx+22)+'" y2="'+yy+'" stroke="#ef6c00"/>','Ventilator V1, V2…');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="#eceff1" stroke="#546e7a"/><line x1="'+(lx+11)+'" y1="'+(yy-3)+'" x2="'+(lx+21)+'" y2="'+(yy+1)+'" stroke="#546e7a"/><line x1="'+(lx+11)+'" y1="'+(yy+1)+'" x2="'+(lx+21)+'" y2="'+(yy-3)+'" stroke="#546e7a"/>','Fixed F1, F2…');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="#4fc3f7" stroke="#7b1fa2"/>','Clerestory C only');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-5)+'" width="16" height="5" fill="#eaf3fb" stroke="#1565c0"/><rect x="'+(lx+8)+'" y="'+(yy+1)+'" width="16" height="3" fill="#4fc3f7" stroke="#7b1fa2"/>','Both S+C');
    leg('<rect x="'+(lx+12)+'" y="'+(yy-6)+'" width="8" height="12" fill="#cfd8dc" stroke="#37474f"/>','Eng. column');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="#cfd8dc" stroke="#546e7a"/>','Floor / porch rail');
    leg('<line x1="'+(lx+8)+'" y1="'+yy+'" x2="'+(lx+24)+'" y2="'+yy+'" stroke="#78909c" stroke-width="2" stroke-dasharray="3 2"/>','Roof parapet '+fmtLen(3));
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="#e3f2fd" stroke="#0277bd" stroke-dasharray="3 2"/>','Open to sky');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="#cfd8dc" stroke="#607d8b"/><line x1="'+(lx+12)+'" y1="'+(yy-4)+'" x2="'+(lx+12)+'" y2="'+(yy+2)+'" stroke="#78909c"/>','Compound sliding gate');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-4)+'" width="16" height="6" fill="url(#chajjapat)" stroke="#6d4c41"/>','Chajja (S / V)');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="16" height="12" fill="none" stroke="#90a4ae" stroke-width="0.9"/><line x1="'+(lx+13)+'" y1="'+(yy-6)+'" x2="'+(lx+13)+'" y2="'+(yy+6)+'" stroke="#90a4ae" stroke-width="0.7"/><line x1="'+(lx+8)+'" y1="'+yy+'" x2="'+(lx+24)+'" y2="'+yy+'" stroke="#cfd8dc" stroke-width="0.6"/>','SS grill (modern)');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="#f4f6f8" stroke="#90a4ae"/><line x1="'+(lx+8)+'" y1="'+(yy-2)+'" x2="'+(lx+22)+'" y2="'+(yy-2)+'" stroke="#90a4ae"/><line x1="'+(lx+15)+'" y1="'+(yy+4)+'" x2="'+(lx+15)+'" y2="'+(yy-5)+'" stroke="#455a64" stroke-width="1.2"/>','Stairs (UP)');
    if(LY.slab) leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="url(#slabover)" stroke="#78909c"/>','Roof over N/E/W setback');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="#b3e5fc" fill-opacity=".25" stroke="#0288d1" stroke-dasharray="3 2"/>','Terrace FRP / platform plan');
    leg('<line x1="'+(lx+8)+'" y1="'+yy+'" x2="'+(lx+22)+'" y2="'+yy+'" stroke="#ef6c00" stroke-width="3" stroke-dasharray="3 2"/>','Wall below · not in tower');
    if(beams&&beams.size) leg('<line x1="'+(lx+8)+'" y1="'+yy+'" x2="'+(lx+22)+'" y2="'+yy+'" stroke="#00897b" stroke-width="3" stroke-dasharray="4 2"/>','Beam '+fmtIn(9)+'×'+fmtIn(12)+' (hidden / '+fmtIn(7)+' drop)');
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="url(#loftpat)" stroke="#90a4ae" stroke-dasharray="3 2"/>','Loft (over)');
    if(LY.bathloft) leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="7" height="12" fill="url(#loftpat)" stroke="#6d4c41"/><rect x="'+(lx+15)+'" y="'+(yy-6)+'" width="7" height="12" fill="url(#bathloftpat)" stroke="#00695c"/>','Bath loft '+fmtLen(2)+' / '+fmtLen(1.25));
    if(LY.colors){
      [['wet','Bath / WC'],['kitchen','Kitchen'],['sleep','Bedroom'],['living','Living / hall'],['stair','Stairs']].forEach(function(it){
        leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" rx="2" fill="'+(TYPECOL[it[0]]||'#eee')+'" stroke="#90a4ae"/>', it[1]);
      });
    }
    leg('<rect x="'+(lx+8)+'" y="'+(yy-6)+'" width="14" height="12" fill="#e53935" opacity="0.4"/>','Clash / blocked');
      p[boxAt]=p[boxAt].replace('height="'+lh+'"','height="'+(yy-ly)+'"'); }
  // note pins
  notes.forEach(function(txt,k){ var a=k.split(':'),c=+a[0],r=+a[1],x=GX+c*CS+CS-9,y=GY+r*CS+9; p.push('<circle class="notepin" data-note="'+k+'" cx="'+x+'" cy="'+y+'" r="8" fill="#fbc02d" stroke="#f57f17" stroke-width="1.3"/><text x="'+x+'" y="'+(y+3.5)+'" font-size="10" fill="#5d4037" text-anchor="middle" font-family="Arial" font-weight="bold">i</text>'); });
  // ---- electrical layer: drawn on top; Electrical mode / focus dims the architecture so points read clearly ----
  if(LY.elec){
    var _efocus=(mode==='electrical')||LY.elecOnly;
    if(mode==='electrical' && !LY.elecOnly){ p.push('<rect x="'+GX+'" y="'+GY+'" width="'+(COLS*CS)+'" height="'+(ROWS*CS)+'" fill="#ffffff" opacity="0.68"/>'); }
    var _eS=_efocus?1.34:1.0, _eHalo=_efocus?19:13;
    furniture.forEach(function(v,k){ if(!ELEC_TYPES[v.t])return; var a=k.split(':'),c=+a[0],r=+a[1]; var fn=FDRAW[v.t]; if(!fn)return;
      var cls=(typeof elecAnimClass==='function')?elecAnimClass(v.t):''; var glow=(cls==='elec-glow');
      var tlab=(typeof itemTipText==='function')?itemTipText(v.t):((typeof FNAME!=='undefined'&&FNAME[v.t])?FNAME[v.t]:v.t);
      var g='<g class="etip" data-etip="'+escAttr(tlab)+'" transform="translate('+(GX+c*CS-4)+' '+(GY+r*CS-4)+')">';
      if(glow) g+='<circle class="elec-halo" cx="28" cy="28" r="'+(_eHalo+3)+'" fill="#ffe082"/>';
      g+='<circle cx="28" cy="28" r="'+_eHalo+'" fill="#ffffff" opacity="0.94"/>';
      var inner=fn(); if(cls) inner='<g class="'+cls+'">'+inner+'</g>';
      g+='<g transform="translate(28 28) scale('+_eS+') translate(-28 -28) rotate('+(v.r*90)+' 28 28)">'+inner+'</g></g>';
      p.push(g);
    });
  }
  // north arrow
  const rot={S:0,E:90,N:180,W:270}[mainFace]; const nx=GX+COLS*CS-14, ny=ny_top();
  p.push('<g transform="translate('+nx+' '+ny+') rotate('+rot+')"><line x1="0" y1="14" x2="0" y2="-14" stroke="#263238" stroke-width="2.5"/><polygon points="0,-20 -6,-6 6,-6" fill="#263238"/><text x="0" y="27" font-size="12" fill="#455a64" text-anchor="middle" font-family="Arial" transform="rotate('+(-rot)+')">N</text></g>');
  // hotspots — edit modes, or view-only inspect/measure
  var allowHot = !animating && (!viewOnly || mode==='inspect' || mode==='measure');
  if(allowHot){
  if(!viewOnly || mode==='inspect'){
  for(let c=0;c<COLS;c++)for(let r=0;r<=ROWS;r++)p.push('<rect class="edgehot" data-e="'+kH(c,r)+'" x="'+(GX+c*CS+9)+'" y="'+(GY+r*CS-9)+'" width="'+(CS-18)+'" height="18"/>');
  for(let c=0;c<=COLS;c++)for(let r=0;r<ROWS;r++)p.push('<rect class="edgehot" data-e="'+kV(c,r)+'" x="'+(GX+c*CS-9)+'" y="'+(GY+r*CS+9)+'" width="18" height="'+(CS-18)+'"/>');
  }
  for(let c=-1;c<=COLS;c++)for(let r=-1;r<=ROWS;r++)p.push('<rect class="cellhot" data-cell="'+kC(c,r)+'" x="'+(GX+c*CS)+'" y="'+(GY+r*CS)+'" width="'+CS+'" height="'+CS+'"/>');
  }
  // markup hit targets for erase
  if(!viewOnly && mode==='markup' && markupTool==='erase'){ markups.forEach(function(mk){ var mid=markupAnchor(mk); if(!mid)return; p.push('<circle class="mkhit" data-mk="'+mk.id+'" cx="'+mid[0]+'" cy="'+mid[1]+'" r="14" fill="#000" fill-opacity="0" style="cursor:pointer"/>'); }); }
  const svg=document.getElementById('svg');
  svg.setAttribute('viewBox','0 0 '+OUTW+' '+OUTH);
  svg.innerHTML=p.join('');
  var terraceCellMode=mode==='terrace'&&(terraceBrush==='platform'||terraceBrush==='canopy');
  svg.setAttribute('class', (mode==='markup'&&markupTool==='highlight')?'mode-highlight':(mode==='terrace'?(terraceCellMode?'mode-cell':'mode-edge'):(mode==='inspect'||(mode==='tower'&&towerBrush==='entry'))?'mode-both':((mode==='loft'||mode==='stairs'||mode==='tower'||mode==='sky'||mode==='column'||mode==='furniture'||mode==='electrical'||mode==='label'||mode==='walk'||mode==='measure'||mode==='markup'||mode==='copy'||mode==='size'||mode==='template'||mode==='mirror'||mode==='note'||mode==='select'||mode==='library')?'mode-cell':'mode-edge')));
  document.getElementById('stat').textContent='Walls '+walls.size+' · Doors '+doors.size+' · Windows '+windows.size+' · Loft '+lofts.size+' cells';
  var sbs=document.getElementById('sbstat'); if(sbs){ if(window.__fpsBimStats) updateBimStatus(); else sbs.textContent='Walls '+walls.size+' · Doors '+doors.size+' · Windows '+windows.size; }
  if(typeof updateShell==='function')updateShell();
  if(typeof syncStairPlaceBtns==='function') syncStairPlaceBtns();
  if(typeof syncStairFrontBtns==='function') syncStairFrontBtns();
  var scEl=document.getElementById('selcount'); if(scEl)scEl.textContent=selectedKeys.size+' selected';
  var sunctl=document.getElementById('sunctl'); if(sunctl)sunctl.style.display=(LY.sun||LY.shadow)?'flex':'none';
  syncCompareUI();
  if(compareGhost && compareSplit) renderGhostPane(compareGhost);
  if(typeof refreshProps==='function')refreshProps();
  if(typeof refreshTree==='function')refreshTree();
  if(typeof placeSelFloat==='function')placeSelFloat();
  if(!animating){ buildText(); saveLS(); updateSchedule(); updateBOQ(); updateOrient(); updateArea(); if(typeof updateElecSchedule==='function')updateElecSchedule(); }
}
function ny_top(){ return 34; }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function sanitizePlanText(s, max){
  s=String(s==null?'':s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').replace(/<[^>]*>/g,'');
  if(s.length>(max||200)) s=s.slice(0,max||200);
  return s;
}

