/* Floor Plan Studio — core. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
const CS=48,GX=44,GY=74,COLS=14,ROWS=26;
const OUTW=GX+COLS*CS+44, OUTH=GY+ROWS*CS+50;
// Site: plot 84x39 ft, building 34.5x52 ft, GF setback 2.25 ft N/E/W; front south open; roof slab over those three
const SITE={plotL:84,plotW:39,bldgL:52,bldgW:34.5,setback:2.25,offC:1,offR:1,bCols:12,bRows:15,wallLo:7,loftSlab:0.5,wallHi:3,compoundH:5};
const SLAB_FT=SITE.wallLo+SITE.loftSlab+SITE.wallHi; // 10.5 ft
const ISO_FT=0.075;
function isoZ(ft){ return ft*ISO_FT; }
function inBuilding(c,r){ return c>=SITE.offC&&c<SITE.offC+SITE.bCols&&r>=SITE.offR&&r<SITE.offR+SITE.bRows; }
function inFrontYard(c,r){ return r>=SITE.offR+SITE.bRows; }
function inUpperFloor(c,r){
  if(inFrontYard(c,r)) return false;
  var tw=typeof stairTowerSet==='function'?stairTowerSet():{};
  if(tw[c+':'+r]) return true;
  if(inBuilding(c,r)){
    var porch=porchCellSet();
    if(porch[c+':'+r]) return stairCellOnUpper(c,r);
    return true;
  }
  return stairCellOnUpper(c,r);
}
function stairCellOnUpper(c,r){
  var p=(stairPlace&&typeof stairPlaceSpec==='function')?stairPlaceSpec(stairPlace):null;
  var list=p&&p.upperSt;
  if(list&&list.length){
    var k=c+':'+r, i;
    for(i=0;i<list.length;i++) if(list[i][0]===k) return true;
    return false;
  }
  return !!(stairs&&stairs.has(c+':'+r));
}
function isCompoundEdge(k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(t==='h')return r===0||r===ROWS; return c===0||c===COLS; }
// A boundary edge raised to full building height — the plot line doubles as a structural wall.
function isTallWall(k){ return !!(tallWalls&&tallWalls.has(k)); }
function isSetbackStairCell(c,r){ return !!(stairs&&stairs.has(c+':'+r) && !inBuilding(c,r)); }
function edgeSideCells(k){
  var a=k.split(':'),t=a[0],c=+a[1],r=+a[2];
  return t==='h'?[[c,r-1],[c,r]]:[[c-1,r],[c,r]];
}
function cellInGrid(c,r){ return c>=0&&r>=0&&c<COLS&&r<ROWS; }
// Outer edge of a stair that sits in the setback — plot line or open yard, not the porch face.
function isSetbackStairOuterEdge(k){
  if(!k||!stairs||!stairs.size) return false;
  var cells=edgeSideCells(k), i, stairSide=false, otherOpen=false;
  for(i=0;i<2;i++){
    var c=cells[i][0], r=cells[i][1];
    if(!cellInGrid(c,r)){ otherOpen=true; continue; }
    if(isSetbackStairCell(c,r)) stairSide=true;
    else if(!inBuilding(c,r) && !stairs.has(c+':'+r)) otherOpen=true;
  }
  return stairSide && otherOpen;
}
// Walk inward from that outer edge to the first building / porch-end wall.
function porchEndEdgeForOuter(k){
  if(!isSetbackStairOuterEdge(k)) return null;
  var cells=edgeSideCells(k), sc=null, i;
  for(i=0;i<2;i++) if(cellInGrid(cells[i][0],cells[i][1]) && isSetbackStairCell(cells[i][0],cells[i][1])) sc=cells[i];
  if(!sc) return null;
  var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  for(i=0;i<dirs.length;i++){
    var ac=sc[0]+dirs[i][0], ar=sc[1]+dirs[i][1];
    if(cellInGrid(ac,ar)&&inBuilding(ac,ar))
      return dirs[i][0]?('v:'+Math.max(sc[0],ac)+':'+sc[1]):('h:'+sc[0]+':'+Math.max(sc[1],ar));
  }
  var dc=0, dr=0;
  if(sc[0]>=SITE.offC+SITE.bCols) dc=-1;
  else if(sc[0]<SITE.offC) dc=1;
  else if(sc[1]>=SITE.offR+SITE.bRows) dr=-1;
  else if(sc[1]<SITE.offR) dr=1;
  else {
    var bc=SITE.offC+(SITE.bCols-1)/2, br=SITE.offR+(SITE.bRows-1)/2;
    dc=Math.abs(bc-sc[0])>=Math.abs(br-sc[1])?(bc>sc[0]?1:-1):0;
    dr=dc?0:(br>sc[1]?1:-1);
  }
  var cc=sc[0], rr=sc[1], step;
  for(step=0;step<COLS+ROWS;step++){
    var nc=cc+dc, nr=rr+dr;
    if(!cellInGrid(nc,nr)) break;
    if(inBuilding(nc,nr)) return dc?('v:'+Math.max(cc,nc)+':'+rr):('h:'+cc+':'+Math.max(rr,nr));
    cc=nc; rr=nr;
  }
  return porchEndEdgeFromCompound(k);
}
function isNwSetbackCell(c,r){
  if(!cellInGrid(c,r)||inBuilding(c,r)) return false;
  if(r>=SITE.offR+SITE.bRows) return false;
  return true;
}
function isStairBackBuildingEdge(k){
  if(!k||!stairs||!stairs.size) return false;
  var cells=edgeSideCells(k), i, inS=false, outS=false;
  for(i=0;i<2;i++){
    var c=cells[i][0], r=cells[i][1];
    if(!cellInGrid(c,r)){
      if(isCompoundEdge(k)) outS=true;
      continue;
    }
    if(stairs.has(c+':'+r)&&inBuilding(c,r)) inS=true;
    else if(isNwSetbackCell(c,r)) outS=true;
  }
  return inS&&outS;
}
function compoundEdgeBeyondBuildingFace(k){
  var a=k.split(':'),t=a[0],c=+a[1],r=+a[2];
  if(t==='v'){
    if(c===SITE.offC) return 'v:0:'+r;
    if(c===SITE.offC+SITE.bCols) return 'v:'+COLS+':'+r;
  } else if(r===SITE.offR) return 'h:'+c+':0';
  return null;
}
function porchEndEdgeFromCompound(k){
  if(!isCompoundEdge(k)) return null;
  var a=k.split(':'),t=a[0],c=+a[1],r=+a[2];
  if(t==='v'){
    if(c===COLS) return 'v:'+(SITE.offC+SITE.bCols)+':'+r;
    if(c===0) return 'v:'+SITE.offC+':'+r;
  } else if(r===0) return 'h:'+c+':'+SITE.offR;
  return null;
}
function isStairHeadOuterEdge(k){
  if(isSetbackStairOuterEdge(k)) return true;
  var inner=porchEndEdgeFromCompound(k);
  return !!(inner&&isStairBackBuildingEdge(inner));
}
function setbackStairOuterForInner(inner){
  if(!inner||!stairs||!stairs.size) return null;
  var found=null;
  stairs.forEach(function(_d,sk){
    var p=sk.split(':'),sc=+p[0],sr=+p[1];
    if(inBuilding(sc,sr)) return;
    ['h:'+sc+':'+sr,'h:'+sc+':'+(sr+1),'v:'+sc+':'+sr,'v:'+(sc+1)+':'+sr].forEach(function(ek){
      if((isSetbackStairOuterEdge(ek)||isStairHeadOuterEdge(ek)) && (porchEndEdgeForOuter(ek)||porchEndEdgeFromCompound(ek))===inner) found=ek;
    });
    var face=['v:'+(sc+1)+':'+sr,'v:'+sc+':'+sr,'h:'+sc+':'+sr,'h:'+sc+':'+(sr+1)];
    face.forEach(function(ek){
      if(isStairBackBuildingEdge(ek) && compoundEdgeBeyondBuildingFace(ek) && (porchEndEdgeFromCompound(compoundEdgeBeyondBuildingFace(ek))===inner || ek===inner))
        found=found||compoundEdgeBeyondBuildingFace(ek);
    });
  });
  return found;
}
function edgeXY(k){
  var a=k.split(':'),t=a[0],c=+a[1],r=+a[2];
  return t==='h'?{t:t,c:c,r:r,x0:c,y0:r,x1:c+1,y1:r}:{t:t,c:c,r:r,x0:c,y0:r,x1:c,y1:r+1};
}
function beamKind(k){ var v=beams&&beams.get(k); return v==='drop'?'drop':(v==='hide'||v?'hide':null); }
// Same RCC section for both: 9″ × 12″. Hidden sits wholly in the slab.
// Dropped keeps 5″ in the slab and shows 7″ below the soffit.
var BEAM_W_FT=9/12, BEAM_D_FT=12/12, BEAM_SLAB_FT=5/12, BEAM_DROP_FT=7/12;
function beamHalfCells(){ return BEAM_W_FT/(2*(ftPerCell||3)); }
function beamBox(k){
  var g=edgeXY(k), t=beamHalfCells();
  return g.t==='h'?{x0:g.x0,x1:g.x1,y0:g.y0-t,y1:g.y0+t}:{x0:g.x0-t,x1:g.x0+t,y0:g.y0,y1:g.y1};
}
function beamLabel(hide){ return hide?'HIDDEN 9″×12″':'DROP 9″×12″ · 7″'; }
function isHallRoom(rm){ return /hall|living/i.test((rm&&rm.label)||''); }
function hallLivingCells(rm){
  var cells=(rm&&rm.cells)||[];
  var hasDin=cells.some(function(cl){ return /dining/i.test(labels.get(cl[0]+':'+cl[1])||''); });
  var hasHall=cells.some(function(cl){ return /hall/i.test(labels.get(cl[0]+':'+cl[1])||''); });
  if(hasDin&&hasHall) return cells.filter(function(cl){ return cl[1]>=7; });
  return cells;
}
function hallBeamKeysForRoom(rm){
  var cells=hallLivingCells(rm);
  if(!cells.length) return [];
  var c0=1e9,c1=-1,r0=1e9,r1=-1;
  cells.forEach(function(cl){ if(cl[0]<c0)c0=cl[0]; if(cl[0]>c1)c1=cl[0]; if(cl[1]<r0)r0=cl[1]; if(cl[1]>r1)r1=cl[1]; });
  var keys=[], c, r;
  // Run the beam the short way so the long slab span is split in half.
  if((r1-r0)>=(c1-c0)){ r=r0+Math.floor((r1-r0+1)/2); for(c=c0;c<=c1;c++) keys.push(kH(c,r)); }
  else { c=c0+Math.floor((c1-c0+1)/2); for(r=r0;r<=r1;r++) keys.push(kV(c,r)); }
  return keys;
}
function hallMidBeamKeys(){
  var hall=null;
  computeRooms().forEach(function(rm){
    if(/3BHK Hall/.test(rm.label||'')) hall=rm;
    else if(!hall&&/2BHK Hall/.test(rm.label||'')) hall=rm;
    else if(!hall&&isHallRoom(rm)&&rm.cx<SITE.offC+8) hall=rm;
  });
  return hall?hallBeamKeysForRoom(hall):[];
}
// Plot-line stair backs stay compound height. Full-height enclosure belongs on the porch end below the landing.
function isCompoundLook(k){ return isCompoundEdge(k) && (!isTallWall(k) || isStairHeadOuterEdge(k)); }
function compoundInward(t,c,r){
  if(t==='h') return r===0?{nx:0,ny:1}:{nx:0,ny:-1};
  return c===0?{nx:1,ny:0}:{nx:-1,ny:0};
}
function compoundGateRuns(){
  var items=[];
  doors.forEach(function(v,k){
    if(!isCompoundEdge(k)) return;
    if(doorGateKind(v,k)!=='slide') return;
    var a=k.split(':');
    items.push({k:k,v:v,t:a[0],c:+a[1],r:+a[2]});
  });
  items.sort(function(a,b){ if(a.t!==b.t) return a.t<b.t?-1:1; return a.t==='h'?(a.r-b.r||a.c-b.c):(a.c-b.c||a.r-b.r); });
  var runs=[], used={};
  items.forEach(function(o){
    if(used[o.k]) return;
    var run=[o]; used[o.k]=1;
    var grew=true;
    while(grew){
      grew=false;
      items.forEach(function(n){
        if(used[n.k]) return;
        var last=run[run.length-1], first=run[0];
        var adj=(n.t===last.t)&&((n.t==='h'&&n.r===last.r&&(n.c===last.c+1||n.c===first.c-1))||(n.t==='v'&&n.c===last.c&&(n.r===last.r+1||n.r===first.r-1)));
        if(!adj) return;
        run.push(n); used[n.k]=1; grew=true;
        run.sort(function(a,b){ return a.t==='h'?a.c-b.c:a.r-b.r; });
      });
    }
    var first=run[0], last=run[run.length-1], t=first.t, keys={};
    run.forEach(function(x){ keys[x.k]=1; });
    var x0=t==='h'?first.c:first.c, y0=first.r;
    var x1=t==='h'?last.c+1:last.c, y1=t==='h'?last.r:last.r+1;
    runs.push({t:t,n:run.length,keys:keys,items:run,key:first.k,x0:x0,y0:y0,x1:x1,y1:y1,mx:(x0+x1)/2,my:(y0+y1)/2});
  });
  return runs;
}
function _cgateOpen(run){
  if(animState.solo){ if(!run.keys[animState.solo]) return 0; return 1-_doorFrac(animState.solo); }
  if(animState.roomDoors){ var hit=false; Object.keys(run.keys).forEach(function(k){ if(animState.roomDoors.has(k)) hit=true; }); if(!hit) return 0; }
  if(!animating) return 0;
  return 1-_doorFrac(run.key);
}
let mode='door', mainFace='W';
let walls,doors,windows,lofts,labels,stairs,furniture,roomSizes,notes,man,trail,dId,wId;
let railMarks=new Map(), landings=new Set(), skyOpen=new Set(), slabFill=new Set(), tallWalls=new Set(), beams=new Map();
let beamBrush='hide';
let towers=[], towerSeq=1, activeTower=null, towerBrush='shaft';
// 2D-authored terrace construction. `platform` is an elevated slab extension,
// `canopy` is the translucent roof footprint, and every edge record belongs to
// the terrace level rather than silently reusing a ground-floor wall.
let terracePlan={authored:false,platform:new Set(),canopy:new Set(),edges:new Map()};
let terraceBrush='canopy';
let history=[];
let modalCell=null;
let selectedFurn='bed';
let selectedElec='e_light';
let winPlaceType='S';
var EC='#c62828';
var EPTS={
 light:{n:'Ceiling light',w:40,c:'light',d:function(){return '<circle r="6.5" fill="#fff" stroke="'+EC+'" stroke-width="1.4"/><path d="M-4.6 -4.6 L4.6 4.6 M-4.6 4.6 L4.6 -4.6" stroke="'+EC+'" stroke-width="1.2"/>';}},
 wlight:{n:'Wall light',w:40,c:'light',d:function(){return '<path d="M-6 4 A6 6 0 0 1 6 4 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><line x1="-6" y1="4" x2="6" y2="4" stroke="'+EC+'" stroke-width="1.3"/>';}},
 fan:{n:'Ceiling fan',w:75,c:'light',d:function(){return '<circle r="2" fill="'+EC+'"/><path d="M0 0 Q6 -3 8 2 M0 0 Q-3 6 -6 4 M0 0 Q-6 3 -8 -2 M0 0 Q3 -6 6 -4" fill="none" stroke="'+EC+'" stroke-width="1.2"/>';}},
 tube:{n:'Tube light',w:40,c:'light',d:function(){return '<rect x="-8" y="-2" width="16" height="4" rx="1.5" fill="#fff" stroke="'+EC+'" stroke-width="1.2"/>';}},
 s6:{n:'6A socket',w:100,c:'power',d:function(){return '<path d="M-6 3 A6 6 0 0 1 6 3 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><line x1="-6" y1="3" x2="6" y2="3" stroke="'+EC+'" stroke-width="1.3"/><line x1="0" y1="3" x2="0" y2="8" stroke="'+EC+'" stroke-width="1.3"/>';}},
 s16:{n:'16A socket',w:1500,c:'power',d:function(){return '<path d="M-6 3 A6 6 0 0 1 6 3 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><line x1="-6" y1="3" x2="6" y2="3" stroke="'+EC+'" stroke-width="1.3"/><line x1="0" y1="3" x2="0" y2="8" stroke="'+EC+'" stroke-width="1.3"/><line x1="-4" y1="6" x2="4" y2="6" stroke="'+EC+'" stroke-width="1.3"/>';}},
 sw:{n:'Switch',w:0,c:'ctrl',d:function(){return '<circle r="2" fill="'+EC+'"/><line x1="0" y1="0" x2="6" y2="-6" stroke="'+EC+'" stroke-width="1.3"/>';}},
 board:{n:'Switchboard',w:0,c:'ctrl',d:function(){return '<rect x="-8" y="-5" width="16" height="10" rx="1.5" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><line x1="-4" y1="-5" x2="-4" y2="5" stroke="'+EC+'" stroke-width="0.8"/><line x1="1" y1="-5" x2="1" y2="5" stroke="'+EC+'" stroke-width="0.8"/>';}},
 ac:{n:'AC point',w:1500,c:'dedicated',d:function(){return '<rect x="-8" y="-5" width="16" height="10" rx="2" fill="#fff" stroke="'+EC+'" stroke-width="1.2"/><text y="2.6" font-size="7" text-anchor="middle" fill="'+EC+'" font-family="Arial" font-weight="bold">AC</text>';}},
 geyser:{n:'Geyser point',w:2000,c:'dedicated',d:function(){return '<rect x="-8" y="-5" width="16" height="10" rx="2" fill="#fff" stroke="'+EC+'" stroke-width="1.2"/><text y="2.6" font-size="7" text-anchor="middle" fill="'+EC+'" font-family="Arial" font-weight="bold">GY</text>';}},
 exhaust:{n:'Exhaust fan',w:40,c:'light',d:function(){return '<rect x="-7" y="-7" width="14" height="14" rx="1.5" fill="#fff" stroke="'+EC+'" stroke-width="1.1"/><circle r="1.6" fill="'+EC+'"/><path d="M0 0 Q5 -2 6 2 M0 0 Q-2 5 -6 3 M0 0 Q-5 2 -6 -2 M0 0 Q2 -5 6 -3" fill="none" stroke="'+EC+'" stroke-width="1"/>';}},
 smoke:{n:'Smoke detector',w:0,c:'ctrl',d:function(){return '<circle r="7" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><text y="2.6" font-size="6" text-anchor="middle" fill="'+EC+'" font-family="Arial" font-weight="bold">SD</text>';}},
 db:{n:'Distribution board',w:0,c:'source',d:function(){return '<rect x="-9" y="-6" width="18" height="12" rx="1.5" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/><text y="2.8" font-size="7" text-anchor="middle" fill="'+EC+'" font-family="Arial" font-weight="bold">DB</text>';}},
 inv:{n:'Inverter point',w:0,c:'source',d:function(){return '<rect x="-10" y="-6" width="20" height="12" rx="1.5" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><text y="2.6" font-size="6.5" text-anchor="middle" fill="'+EC+'" font-family="Arial" font-weight="bold">INV</text>';}},
 tv:{n:'TV / data point',w:0,c:'power',d:function(){return '<path d="M-6 4 A6 6 0 0 1 6 4 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><line x1="-6" y1="4" x2="6" y2="4" stroke="'+EC+'" stroke-width="1.3"/><text y="1" font-size="5" text-anchor="middle" fill="'+EC+'" font-family="Arial">TV</text>';}},
 cctv:{n:'CCTV point',w:10,c:'ctrl',d:function(){return '<rect x="-7" y="-3" width="10" height="6" rx="1" fill="#fff" stroke="'+EC+'" stroke-width="1.1"/><path d="M3 -2 L8 -4 L8 4 L3 2 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.1"/>';}},
 bell:{n:'Doorbell',w:0,c:'ctrl',d:function(){return '<path d="M-5 4 Q-5 -5 0 -6 Q5 -5 5 4 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.3"/><circle cy="6" r="1.4" fill="'+EC+'"/>';}}
};
var animRAF=null, animating=false;
var animState={doorFrac:1, slideFrac:0, windowsAnim:false, manIdx:null, tour:null, solo:null, winSolo:null, roomDoors:null, roomWins:null, railFrac:0, railsAnim:false, railSolo:null, roomRails:null};
var LY={colors:true, zones:false, material:false, stylefin:true, areas:true, dims:true, edgedims:true, furniture:true, elec:true, elecOnly:false, walk:true, loft:true, bathloft:true, legend:false, clash:false, daylight:false, sun:false, shadow:false, heat:false, airflow:false, night:false, grid:false, wire:false, xray:false, slab:true, bathslab:true, compound:true, rail:true, ssroof:false, names:true, codes:false, chajja:true, grill:true, sash:true};
var _isoShade='solid';
var furnWallSnap=false;
var isoView=false, isoOrbiting=false, copySource=null, isoRot=0, isoWallH=0.62, projectName='My Home Plan', noteCell=null;
var isoYaw=Math.PI/4, isoPitch=Math.PI/6, isoZoom=1, isoPanX=0, isoPanY=0;
var stairFrontView='open', stairFrontStyle=null, stairPlace='se';
var stairStoreys=1, stairClimbT=null;
var STAIR_FRONT_SOUTH=['h:10:16','h:11:16','h:12:16','h:13:16'], STAIR_FRONT_WEST='v:10:15';
var STAIR_PLACES=[
  {id:'str', label:'Straight', toast:'Straight col 12 · GF includes yard 12:16 · 1st/2nd continue 12:13–15',
    st:[['12:13',0],['12:14',0],['12:15',0],['12:16',0]], ld:[], lab:'12:14', sfv:'open',
    front:['h:12:16','h:12:17'], yaw:Math.PI,
    upperSt:[['12:13',0],['12:14',0],['12:15',0]], upperLd:[]},
  {id:'se', label:'Dogleg', toast:'Dogleg porch 10:15–12:15 · landing 12:15 · return col 12',
    st:[['10:15',1],['11:15',1],['12:15',0],['12:14',0],['12:13',0]], ld:['12:15'], lab:'12:14', sfv:'vent',
    front:['h:10:16','h:11:16','h:12:16','h:13:16'], yaw:Math.PI},
  {id:'u', label:'U-porch', toast:'U-porch 10:15→13:15 · return 12:14–10:14 · landing 13:13',
    st:[['10:15',1],['11:15',1],['12:14',3],['12:15',1],['11:14',3],['10:14',3],['13:15',0],['13:14',3],['13:13',3]], ld:['13:13'], lab:'12:14', sfv:'open',
    front:['h:10:16','h:11:16','h:12:16','h:13:16'], yaw:Math.PI,
    upperSt:[['10:15',1],['11:15',1],['12:14',3],['12:15',1],['11:14',3],['10:14',3],['13:15',0],['13:14',3],['13:13',3]], upperLd:['13:13']},
  {id:'hyb', label:'Tower', toast:'Stair tower · SE corner enclosed · mumty on the terrace · hall window v:13:11 stays clear',
    st:[['10:15',1],['11:15',1],['12:14',3],['12:15',1],['11:14',3],['10:14',3],['13:15',0],['13:14',3],['13:13',3]], ld:['13:13'], lab:'12:14', sfv:'vent',
    front:['h:10:16','h:11:16','h:12:16','h:13:16'], yaw:Math.PI,
    tower:true, towerOpen:['v:10:14','v:10:15'],
    towerCells:['10:14','11:14','12:14','10:15','11:15','12:15','13:13','13:14','13:15'],
    mumtyCells:['13:13'],
    upperSt:[['10:15',1],['11:15',1],['12:14',3],['12:15',1],['11:14',3],['10:14',3],['13:15',0],['13:14',3],['13:13',3]], upperLd:['13:13']}
];
var TOWER_DESIGNS=[
  {id:'se', n:'SE', toast:'SE stair tower · U-porch + east wrap · mumty 13:13 · hall window clear',
    st:[['10:15',1],['11:15',1],['12:14',3],['12:15',1],['11:14',3],['10:14',3],['13:15',0],['13:14',3],['13:13',3]], ld:['13:13'],
    cells:['10:14','11:14','12:14','10:15','11:15','12:15','13:13','13:14','13:15'], open:['v:10:14','v:10:15'], mum:['13:13'],
    sfv:'vent', front:['h:10:16','h:11:16','h:12:16','h:13:16'], yaw:Math.PI},
  {id:'shaft', n:'Shaft', toast:'Slim shaft tower on col 12 · entry from the porch south',
    st:[['12:13',0],['12:14',0],['12:15',0]], ld:['12:13'],
    cells:['12:13','12:14','12:15'], open:['h:12:16'], mum:['12:13'],
    sfv:'open', front:['h:12:16','h:12:17'], yaw:Math.PI},
  {id:'porch', n:'Porch', toast:'Porch tower on 10–12 · no setback climb · mumty 12:14',
    st:[['10:15',1],['11:15',1],['12:15',1],['12:14',3],['11:14',3],['10:14',3]], ld:['12:14'],
    cells:['10:14','11:14','12:14','10:15','11:15','12:15'], open:['v:10:14','v:10:15'], mum:['12:14'],
    sfv:'vent', front:['h:10:16','h:11:16','h:12:16'], yaw:Math.PI},
  {id:'sw', n:'SW', toast:'West porch tower · 3BHK side · mumty 5:14',
    st:[['5:15',1],['6:15',1],['7:15',0],['7:14',0],['6:14',3],['5:14',3]], ld:['7:14'],
    cells:['5:14','6:14','7:14','5:15','6:15','7:15'], open:['v:8:14','v:8:15'], mum:['5:14'],
    sfv:'open', front:['h:5:16','h:6:16','h:7:16'], yaw:Math.PI}
];
var TOWER_TINTS=['#455a64','#6d4c41','#1565c0','#2e7d32','#6a1b9a'];
var STAIR_FRONT_VIEWS=[
  {id:'open', label:'Open', toast:'Open dogleg in front of 1BHK hall · walking line on 3 ft cells'},
  {id:'wall', label:'Wall', toast:'Screen on the stair south face · hall east window still clear'},
  {id:'clere', label:'High light', toast:'South screen + clerestory'},
  {id:'vent', label:'Vent', toast:'South screen + ventilator'},
  {id:'awn', label:'Awning', toast:'South screen + awning'},
  {id:'half', label:'Half+rail', toast:'3 ft dwarf wall + rail on the south face'},
  {id:'jali', label:'Jali', toast:'Jali screen on the south face'}
];
var fpView=false, fpX=6.5, fpY=13.5, fpYaw=-Math.PI/2;
var ftPerCell=3;
// ---- project settings: units, code profile, wall thickness, sheet, site (#3 #4 #5 #10) ----
var STAIR_CODES={
  NBC:{id:'NBC', name:'NBC 2016 Part 4 (India, residential)', maxR:190/25.4, minR:140/25.4, minT:250/25.4, minW:900/25.4, bLo:600/25.4, bHi:640/25.4},
  IRC:{id:'IRC', name:'IRC R311.7 (US)', maxR:7.75, minR:6.25, minT:10, minW:36, bLo:24, bHi:25.5}
};
var SITE_DEFAULT={plotL:SITE.plotL,plotW:SITE.plotW,bldgL:SITE.bldgL,bldgW:SITE.bldgW,setback:SITE.setback,bCols:SITE.bCols,bRows:SITE.bRows};
function defaultProj(){ return {units:'ftin', code:'NBC', wallExt:9, wallInt:4.5, wallTrue:true, sheet:'A3', scale:100, dwg:'A-101', owner:'', by:'', rev:'R0', site:null}; }
var PROJ=defaultProj();
function normalizeProj(o){
  var d=defaultProj(); if(!o||typeof o!=='object') return d;
  function num(v,lo,hi,def){ v=+v; return (isFinite(v)&&v>=lo&&v<=hi)?v:def; }
  function txt(v,n){ return typeof sanitizePlanText==='function'?sanitizePlanText(v||'',n):String(v||'').slice(0,n); }
  var p={
    units:({ftin:1,mm:1,m:1}[o.units])?o.units:d.units,
    code:STAIR_CODES[o.code]?o.code:d.code,
    wallExt:num(o.wallExt,2,24,d.wallExt), wallInt:num(o.wallInt,2,24,d.wallInt),
    wallTrue:o.wallTrue!==false,
    sheet:({A4:1,A3:1,A2:1,A1:1}[o.sheet])?o.sheet:d.sheet,
    scale:({50:1,75:1,100:1,150:1,200:1}[+o.scale])?+o.scale:d.scale,
    dwg:txt(o.dwg,20)||d.dwg, owner:txt(o.owner,80), by:txt(o.by,80), rev:txt(o.rev,10)||d.rev, site:null
  };
  if(o.site&&typeof o.site==='object'){ var s=o.site; p.site={
    plotL:num(s.plotL,5,2000,SITE_DEFAULT.plotL), plotW:num(s.plotW,5,2000,SITE_DEFAULT.plotW),
    bldgL:num(s.bldgL,5,2000,SITE_DEFAULT.bldgL), bldgW:num(s.bldgW,5,2000,SITE_DEFAULT.bldgW),
    setback:num(s.setback,0,200,SITE_DEFAULT.setback),
    bCols:Math.round(num(s.bCols,1,COLS,SITE_DEFAULT.bCols)), bRows:Math.round(num(s.bRows,1,ROWS,SITE_DEFAULT.bRows)) }; }
  return p;
}
function applyProj(p){
  PROJ=normalizeProj(p);
  var s=PROJ.site||SITE_DEFAULT;
  SITE.plotL=s.plotL; SITE.plotW=s.plotW; SITE.bldgL=s.bldgL; SITE.bldgW=s.bldgW; SITE.setback=s.setback; SITE.bCols=s.bCols; SITE.bRows=s.bRows;
  try{ document.documentElement.setAttribute('data-units', PROJ.units); }catch(e){}
}
function stairCode(){ return STAIR_CODES[PROJ.code]||STAIR_CODES.NBC; }
// ---- units ----
var MM_PER_FT=304.8, SQM_PER_SQFT=0.09290304;
function isMetric(){ return PROJ.units==='mm'||PROJ.units==='m'; }
function fmtFtInImperial(ft){
  if(ft==null||!(ft>0))return '?';
  var whole=Math.floor(ft+1e-9), inch=Math.round((ft-whole)*12);
  if(inch===12){ whole++; inch=0; }
  if(inch===0) return whole+"'";
  return whole+"'"+inch+'"';
}
function fmtLen(ft){
  if(ft==null||!(ft>0))return '?';
  if(PROJ.units==='mm') return String(Math.round(ft*MM_PER_FT/5)*5);
  if(PROJ.units==='m') return (ft*0.3048).toFixed(2)+' m';
  return fmtFtInImperial(ft);
}
function fmtIn(inches){ // small sizes: risers, treads, wall thickness
  if(isMetric()) return Math.round(inches*25.4)+' mm';
  return (Math.round(inches*100)/100)+'″';
}
function areaUnit(){ return isMetric()?'m²':'sq ft'; }
function fmtAreaNum(sqft, dp){
  sqft=+sqft||0;
  if(isMetric()) return (sqft*SQM_PER_SQFT).toFixed(dp==null?1:dp);
  return dp?sqft.toFixed(dp):String(Math.round(sqft));
}
function fmtArea(sqft, dp){ return fmtAreaNum(sqft,dp)+' '+areaUnit(); }
function unitsNote(){ return PROJ.units==='mm'?'All dimensions in mm unless noted':(PROJ.units==='m'?'All dimensions in metres unless noted':'All dimensions in feet-inches unless noted'); }
// ---- wall thickness (#1) ----
function isExteriorWall(k){
  var sc=edgeSideCells(k), i, c, r;
  for(i=0;i<2;i++){ c=sc[i][0]; r=sc[i][1]; if(!cellInGrid(c,r)||!inBuilding(c,r)) return true; }
  return false;
}
function wallThkIn(k){ return isExteriorWall(k)?PROJ.wallExt:PROJ.wallInt; }
function pxPerFt(){ return CS/(ftPerCell||3); }
function wallPx(k){ return Math.max(2.5, wallThkIn(k)/12*pxPerFt()); }
// ---- paper sizes for print sheet (#8) ----
var SHEETS={A4:[297,210],A3:[420,297],A2:[594,420],A1:[841,594]};
var walkSpeed=1;
var sizeRoomKey=null;
var redoStack=[];
var measurePts=[];
var measureKind='dist'; // dist | angle | area
var measureSticky=null; // {kind, pts, label}
var sunHour=12;
var sunLat=19.9, sunLon=79.2, sunDateStr='';
var finishVariant='default';
var TYPECOL_BASE={wet:'#c5e6e2', kitchen:'#f3d0a4', sleep:'#e8d5c6', living:'#cfd9ec', stair:'#d8d6e0', other:'#eef0f2'};
var selectedKeys=new Set();
var analyzeHighlight=null; // [{c,r}] or null
var inspectSel=null; // {kind, ...}
var isolateCells=null; // [[c,r],...] or null
var markups=[]; // {id,type,pts,text,color}
var markupTool='arrow';
var markupDraft=[];
var markupPendingCell=null;
var markupId=1;
var libStamp=null; // {name, items:[[dc,dr,t,rot],...]} pending stamp
var LIBKEY='fps_room_lib_v1';
var VIEWSKEY='fps_named_views_v1';
var lastAnalysis=null;
var compareGhost=null; // parsed plan for ghost/split B
var compareName='';
var compareSplit=false;
var compareLabelA='Current';
var viewOnly=false;
var fromShare=false; // loaded via link/url — don't clobber localStorage unless user edits in editable copy

var TYPECOL=Object.assign({},TYPECOL_BASE);
function applyFinishVariant(v){
  finishVariant=v||'default';
  var packs={
    default:TYPECOL_BASE,
    warm:{wet:'#d5ebe4',kitchen:'#f0c48a',sleep:'#edd4bc',living:'#e6d5c4',stair:'#e0d4c8',other:'#f4eee6'},
    cool:{wet:'#b7dde4',kitchen:'#d5e0ec',sleep:'#d2dce8',living:'#c2d0e4',stair:'#cfd6de',other:'#e8eef3'},
    clay:{wet:'#d4cfc6',kitchen:'#e2c4a4',sleep:'#e6d2bc',living:'#d8cfc2',stair:'#cfc6ba',other:'#ebe4db'},
    night:{wet:'#1e3336',kitchen:'#3a2c20',sleep:'#2c2824',living:'#243044',stair:'#2a2834',other:'#262a30'}
  };
  TYPECOL=Object.assign({}, packs[finishVariant]||TYPECOL_BASE);
  if(finishVariant==='night') LY.night=true; else if(v==='default'||v==='warm'||v==='cool'||v==='clay'){ /* leave night as user set */ }
  var fs=document.getElementById('finishSel'); if(fs)fs.value=finishVariant;
  if(typeof refreshRoomKey==='function') refreshRoomKey();
}
function refreshRoomKey(){
  var el=document.getElementById('roomkey'); if(!el)return;
  var items=[['wet','Bath'],['kitchen','Kitchen'],['sleep','Bed'],['living','Living'],['stair','Stairs'],['other','Other']];
  el.innerHTML=items.map(function(it){ return '<span><i style="background:'+(TYPECOL[it[0]]||'#eee')+'"></i>'+it[1]+'</span>'; }).join('');
}
function roomType(lbl){ var s=(lbl||'').toLowerCase();
  if(/wc|bath|toilet|wash/.test(s))return 'wet';
  if(/kitchen|\bkit\b/.test(s))return 'kitchen';
  if(/bed|\br[123]\b|study|guest/.test(s))return 'sleep';
  if(/hall|living|dining|porch|lobby|foyer/.test(s))return 'living';
  if(/stair|ladder/.test(s))return 'stair';
  if(/store/.test(s))return 'other';
  return 'other'; }
function zoneOf(t){ if(t==='wet')return 'wet'; if(t==='kitchen'||t==='stair')return 'service'; if(t==='sleep')return 'private'; if(t==='living')return 'public'; return 'other'; }
var ZONECOL={private:'#e8d5c6', public:'#cfd9ec', wet:'#c5e6e2', service:'#f3d0a4', other:'#eef0f2'};
function doorSwingCell(t,c,r,s){ if(t==='h'){ return (s===0||s===2)?[c,r]:[c,r-1]; } else { return (s===0||s===2)?[c,r]:[c-1,r]; } }
function faceVecs(){ return {N:{S:[0,-1],E:[1,0],N:[0,1],W:[-1,0]}[mainFace],E:{S:[1,0],E:[0,1],N:[-1,0],W:[0,-1]}[mainFace]}; }
function roomFacing(rm){ var v=faceVecs(); var ox=rm.cx-(COLS-1)/2, oy=rm.cy-(ROWS-1)/2; var nc=ox*v.N[0]+oy*v.N[1], ec=ox*v.E[0]+oy*v.E[1]; if(Math.abs(nc)<0.4&&Math.abs(ec)<0.4)return 'Central'; var ang=Math.atan2(nc,ec)*180/Math.PI; var dirs=['E','NE','N','NW','W','SW','S','SE']; var idx=Math.round(((ang+360)%360)/45)%8; return dirs[idx]; }
var _roomsCache=null;
function invalidateRooms(){ _roomsCache=null; _railCache=null; _porchSetCache=null; }
function isPorchRoom(rm){ return /porch/i.test((rm&&rm.label)||''); }
function isYardRoom(rm){ return /compound|front yard|main gate/i.test((rm&&rm.label)||''); }
function pickRoomLabel(cells){
  var found=[];
  cells.forEach(function(cl){ var t=labels.get(cl[0]+':'+cl[1]); if(t) found.push(t); });
  if(!found.length) return '';
  function hit(re){ for(var i=0;i<found.length;i++) if(re.test(found[i])) return found[i]; return ''; }
  var hallL=hit(/hall/i), dinL=hit(/dining/i);
  if(hallL&&dinL) return hallL.replace(/\s*\+\s*Dining$/i,'')+' + Dining';
  return hit(/porch/i) || hit(/stair/i) || hallL || hit(/^(?!(compound|front yard|main gate)$).+/i) || hit(/compound/i) || found[0];
}
function computeRooms(){
  if(_roomsCache) return _roomsCache;
  var seen={}, rooms=[], porchSet={};
  porchCells().forEach(function(cl){ porchSet[cl[0]+':'+cl[1]]=1; });
  function walled(c,r,dc,dr){ var e; if(dc===1)e=kV(c+1,r); else if(dc===-1)e=kV(c,r); else if(dr===1)e=kH(c,r+1); else e=kH(c,r); return walls.has(e); }
  for(var c=0;c<COLS;c++)for(var r=0;r<ROWS;r++){ var key=c+':'+r; if(seen[key])continue;
    var stack=[[c,r]], cells=[]; seen[key]=1;
    while(stack.length){ var cur=stack.pop(); cells.push(cur); var cc=cur[0],rr=cur[1];
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var nc=cc+d[0],nr=rr+d[1];
        if(nc<0||nc>=COLS||nr<0||nr>=ROWS)return; if(walled(cc,rr,d[0],d[1]))return;
        if(!!porchSet[cc+':'+rr]!==!!porchSet[nc+':'+nr])return;
        var nk=nc+':'+nr; if(seen[nk])return; seen[nk]=1; stack.push([nc,nr]); }); }
    rooms.push({cells:cells}); }
  rooms.forEach(function(rm){ rm.label=pickRoomLabel(rm.cells);
    rm.type=roomType(rm.label); rm.win=0;
    rm.cells.forEach(function(cl){ var c2=cl[0],r2=cl[1];
      [['v',c2,r2],['v',c2+1,r2],['h',c2,r2],['h',c2,r2+1]].forEach(function(ed){ if(windows.has(ed[0]+':'+ed[1]+':'+ed[2]))rm.win++; }); });
    var sx=0,sy=0; rm.cells.forEach(function(cl){sx+=cl[0];sy+=cl[1];}); rm.cx=sx/rm.cells.length; rm.cy=sy/rm.cells.length; });
  _roomsCache=rooms; return rooms; }
function findRoom(rooms,c,r){ var found=null; rooms.forEach(function(rm){ rm.cells.forEach(function(cl){ if(cl[0]===c&&cl[1]===r)found=rm; }); }); return found; }
function furnBackWall(c,r,rot){
  rot=rot|0;
  if(rot===0) return kH(c,r+1);
  if(rot===2) return kH(c,r);
  if(rot===1) return kV(c,r);
  return kV(c+1,r);
}
function roomHasCell(rm,c,r){
  if(!rm||!rm.cells) return false;
  for(var i=0;i<rm.cells.length;i++) if(rm.cells[i][0]===c&&rm.cells[i][1]===r) return true;
  return false;
}
function furnOnWall(types,k,rm){
  var hit=false;
  furniture.forEach(function(v,fk){
    if(hit) return;
    if(types.indexOf(v.t)<0) return;
    var a=fk.split(':'),c=+a[0],r=+a[1];
    if(roomHasCell(rm,c,r) && furnBackWall(c,r,v.r)===k) hit=true;
  });
  return hit;
}
function wallFinish(k,rooms){
  if(!k||!LY.stylefin||isCompoundLook(k)) return null;
  rooms=rooms||computeRooms();
  var sides=edgeSideCells(k), rms=[];
  sides.forEach(function(cl){ rms.push(cellInGrid(cl[0],cl[1])?findRoom(rooms,cl[0],cl[1]):null); });
  var wet=false, dado=false, splash=false, accent=false, kitPass=false;
  rms.forEach(function(rm){
    if(!rm) return;
    if(rm.type==='wet'){
      dado=true;
      if(furnOnWall(['shower'],k,rm)) wet=true;
    }
    if(rm.type==='kitchen'){
      if(furnOnWall(['counter','stove','sink'],k,rm)) splash=true;
      var other=rms[0]===rm?rms[1]:rms[0];
      if(other&&/pass/i.test(other.label||'')) kitPass=true;
    }
    if(rm.type==='living'&&/hall|dining/i.test(rm.label||'')&&furnOnWall(['tv'],k,rm)) accent=true;
  });
  if(wet) return {kind:'wet', bands:[{ft0:0,ft1:SLAB_FT,fill:'#4db6ac',stroke:'#00695c',tile:true,label:'WET TILE'}]};
  if(splash) return {kind:'splash', bands:[
    {ft0:0,ft1:3,fill:'#cfd8dc',stroke:'#90a4ae',tile:false,label:''},
    {ft0:3,ft1:5,fill:'#26a69a',stroke:'#00695c',tile:true,label:'SPLASH 2\''},
    {ft0:5,ft1:SLAB_FT,fill:'#eceff1',stroke:'#b0bec5',tile:false,label:'PAINT above'}
  ]};
  if(accent) return {kind:'accent', bands:[{ft0:0,ft1:SLAB_FT,fill:'#8d6e63',stroke:'#5d4037',tile:false,label:'HALL ACCENT'}]};
  if(kitPass) return {kind:'kitpass', bands:[{ft0:0,ft1:SLAB_FT,fill:'#a1887f',stroke:'#6d4c41',tile:false,label:'KIT PASS'}]};
  if(dado) return {kind:'dado', bands:[
    {ft0:0,ft1:4,fill:'#80cbc4',stroke:'#00897b',tile:true,label:'DADO 4\''},
    {ft0:4,ft1:SLAB_FT,fill:'#eceff1',stroke:'#b0bec5',tile:false,label:''}
  ]};
  return null;
}
function wallFinishStroke(k){
  var st=wallFinish(k);
  if(!st) return null;
  return {wet:'#00695c',splash:'#00897b',accent:'#5d4037',kitpass:'#6d4c41',dado:'#26a69a',paint:'#90a4ae'}[st.kind]||'#00897b';
}
function doCopy(c,r){
  var rooms=computeRooms(); var tgt=findRoom(rooms,c,r); if(!tgt)return;
  if(!copySource){ copySource=tgt.cells; toast('Source room selected — now tap the target room'); return; }
  var srcSet={}; copySource.forEach(function(x){srcSet[x[0]+':'+x[1]]=1;});
  if(srcSet[c+':'+r]){ toast('That is the source — tap a different room'); return; }
  var sMinC=Math.min.apply(null,copySource.map(function(x){return x[0];})), sMinR=Math.min.apply(null,copySource.map(function(x){return x[1];}));
  var tMinC=Math.min.apply(null,tgt.cells.map(function(x){return x[0];})), tMinR=Math.min.apply(null,tgt.cells.map(function(x){return x[1];}));
  var offC=tMinC-sMinC, offR=tMinR-sMinR, tgtSet={}; tgt.cells.forEach(function(x){tgtSet[x[0]+':'+x[1]]=1;});
  pushHist(); var adds=[];
  furniture.forEach(function(v,k){ var a=k.split(':'),fc=+a[0],fr=+a[1]; if(srcSet[fc+':'+fr]){ var nk=(fc+offC)+':'+(fr+offR); if(tgtSet[nk])adds.push([nk,{t:v.t,r:v.r}]); } });
  adds.forEach(function(a){ furniture.set(a[0],a[1]); });
  copySource=null; toast('Copied '+adds.length+' items'); }
