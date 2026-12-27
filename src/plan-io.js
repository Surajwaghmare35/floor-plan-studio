/* Floor Plan Studio — plan-io. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- history + plan schema (v0, inbound validate / migrate) ----
var SCHEMA_VERSION=0, PLAN_MAX_BYTES=1500000;
function snap(){ return JSON.stringify({schemaVersion:SCHEMA_VERSION,w:[...walls],d:[...doors.entries()],win:[...windows.entries()],lo:[...lofts],st:[...stairs.entries()],fn:[...furniture.entries()],rs:[...roomSizes.entries()],nt:[...notes.entries()],lab:[...labels.entries()],rl:railMarks?[...railMarks.entries()]:[],ld:landings?[...landings]:[],sk:skyOpen?[...skyOpen]:[],sf:slabFill?[...slabFill]:[],bw:tallWalls?[...tallWalls]:[],bm:beams?[...beams.entries()]:[],tw:typeof serializeTowers==='function'?serializeTowers():[],th:typeof serializeTerracePlan==='function'?serializeTerracePlan():null,sst:stairStoreys,mk:markups,mI:markupId,pn:projectName,man:man,tr:trail,dI:dId,wI:wId,face:mainFace,sfv:stairFrontView||'',spl:stairPlace||'',ft:ftPerCell,pj:PROJ,wl:[...wallLens.entries()]}); }
function pushHist(){ history.push(snap()); redoStack=[]; if(history.length>80)history.shift(); }
function isPlanEdgeKey(k){ var m=typeof k==='string'&&k.match(/^(h|v):(\d+):(\d+)$/); return !!(m&&+m[2]<=80&&+m[3]<=80); }
function isPlanCellKey(k){ var m=typeof k==='string'&&k.match(/^(\d+):(\d+)$/); return !!(m&&+m[1]<=80&&+m[2]<=80); }
function extractPlanJson(s){
  if(s==null) return {ok:false, err:'empty'};
  var t=typeof s==='string'?s:JSON.stringify(s);
  if(t.length>PLAN_MAX_BYTES) return {ok:false, err:'too large'};
  t=t.trim();
  // "DATA:" prefix from older text exports — never search inside JSON (a label may contain it)
  if(t.charAt(0)!=='{' && t.indexOf('DATA:')>=0) t=t.slice(t.indexOf('DATA:')+5).trim();
  var j=t.indexOf('{'); if(j>0) t=t.slice(j);
  if(t.charAt(0)!=='{') return {ok:false, err:'not JSON'};
  var o; try{ o=JSON.parse(t); }catch(e){ return {ok:false, err:'bad JSON'}; }
  if(!o||typeof o!=='object'||Array.isArray(o)) return {ok:false, err:'not a plan'};
  if(o.objects&&!o.w&&!o.lab) return {ok:false, err:'BIM JSON, not a plan'};
  if(!Array.isArray(o.w)&&!Array.isArray(o.lab)&&!Array.isArray(o.fn)) return {ok:false, err:'not a plan'};
  return {ok:true, obj:o};
}
function migratePlanObject(o){
  var v=o.schemaVersion; if(v==null||typeof v!=='number'||v<0) v=0;
  o.schemaVersion=SCHEMA_VERSION;
  return o;
}
// Markup fields are concatenated into SVG, so only known types, hex colours and finite numbers get through.
function safeColor(v){ v=String(v||''); return /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)?v:''; }
function normalizeMarkup(m){
  if(!m||typeof m!=='object'||!/^(arrow|cloud|text|highlight)$/.test(m.type)) return null;
  var pts=(Array.isArray(m.pts)?m.pts:[]).slice(0,m.type==='highlight'?400:24)
    .filter(function(p){ return Array.isArray(p)&&typeof p[0]==='number'&&typeof p[1]==='number'&&isFinite(p[0])&&isFinite(p[1]); })
    .map(function(p){ return [p[0],p[1]]; });
  if(pts.length<(m.type==='text'?1:2)) return null;
  return {id:+m.id||0,type:m.type,pts:pts,text:sanitizePlanText(m.text,200),color:safeColor(m.color),view:m.view==='iso'?'iso':'plan'};
}
function normalizePlanObject(o){
  if(!o||typeof o!=='object') return null;
  o=migratePlanObject(o);
  function arr(x){ return Array.isArray(x)?x:[]; }
  var w=arr(o.w).filter(isPlanEdgeKey);
  var d=[]; arr(o.d).forEach(function(e){ if(!Array.isArray(e)||!isPlanEdgeKey(e[0])||!e[1]||typeof e[1]!=='object')return; var s=+e[1].s,id=+e[1].id; var rec={s:isFinite(s)?s:0,id:isFinite(id)?id:0}; if(e[1].gate==='slide'||e[1].gate==='swing'||e[1].gate==='wicket') rec.gate=e[1].gate; d.push([e[0],rec]); });
  var win=[]; arr(o.win).forEach(function(e){ if(typeof e==='string'&&isPlanEdgeKey(e)){ win.push([e,'S']); return; } if(!Array.isArray(e)||!isPlanEdgeKey(e[0]))return; var raw=e[1], t, rec;
    if(raw&&typeof raw==='object'){ t=raw.t; rec={t:isWinKind(t)?t:'S'}; if(raw.grill===false||raw.grill===true) rec.grill=raw.grill; if(raw.chajja===false||raw.chajja===true) rec.chajja=raw.chajja; if(raw.clere===true||raw.clere===false) rec.clere=raw.clere; if(raw.aspect==='vertical') rec.aspect='vertical'; win.push([e[0], (rec.grill!=null||rec.chajja!=null||rec.clere!=null||rec.aspect)?rec:rec.t]); }
    else { t=raw; win.push([e[0], isWinKind(t)?t:'S']); } });
  var lo=arr(o.lo).filter(isPlanCellKey);
  var st=[]; arr(o.st).forEach(function(e){ if(!Array.isArray(e)||!isPlanCellKey(e[0]))return; var dir=+e[1]; st.push([e[0],isFinite(dir)?((dir%4)+4)%4:0]); });
  var rl=[]; arr(o.rl).forEach(function(e){ if(!Array.isArray(e)||!isPlanEdgeKey(e[0]))return; var k=e[1]; if(k==='F'||k==='S'||k==='X') rl.push([e[0],k]); });
  var ld=arr(o.ld).filter(isPlanCellKey);
  var sk=arr(o.sk).filter(isPlanCellKey);
  var sf=arr(o.sf).filter(isPlanCellKey);
  var bw=arr(o.bw).filter(isPlanEdgeKey);
  var bm=[]; arr(o.bm).forEach(function(e){ if(!Array.isArray(e)||!isPlanEdgeKey(e[0]))return; var k=e[1]; if(k==='drop'||k==='hide') bm.push([e[0],k]); else if(k) bm.push([e[0],'hide']); });
  var fn=[]; arr(o.fn).forEach(function(e){ if(!Array.isArray(e)||!isPlanCellKey(e[0])||!e[1]||typeof e[1]!=='object')return; var t=String(e[1].t||'').replace(/[^A-Za-z0-9_]/g,'').slice(0,40); if(!t||t in Object.prototype)return; var r=+e[1].r; fn.push([e[0],{t:t,r:isFinite(r)?((r%4)+4)%4:0}]); });
  var rs=[]; arr(o.rs).forEach(function(e){ if(!Array.isArray(e)||!isPlanCellKey(e[0])||!e[1]||typeof e[1]!=='object')return; var ww=+e[1].w,hh=+e[1].h; if(!(ww>0&&hh>0))return; rs.push([e[0],{w:ww,h:hh}]); });
  var nt=[]; arr(o.nt).forEach(function(e){ if(!Array.isArray(e)||!isPlanCellKey(e[0]))return; nt.push([e[0],sanitizePlanText(e[1],500)]); });
  var lab=[]; arr(o.lab).forEach(function(e){ if(!Array.isArray(e)||!isPlanCellKey(e[0]))return; lab.push([e[0],sanitizePlanText(e[1],80)]); });
  var mk=[]; arr(o.mk).forEach(function(m){ var rec=normalizeMarkup(m); if(rec) mk.push(rec); });
  var man=null; if(o.man&&typeof o.man==='object'){ var mc=+o.man.c, mr=+o.man.r; if(isFinite(mc)&&isFinite(mr)) man={c:mc,r:mr}; }
  var tr=[]; arr(o.tr).forEach(function(p){ if(!Array.isArray(p)||p.length<2)return; var c=+p[0],r=+p[1]; if(isFinite(c)&&isFinite(r)) tr.push([c,r]); });
  var face=({N:1,E:1,S:1,W:1}[o.face])?o.face:'W';
  var dI=+o.dI, wI=+o.wI, mI=+o.mI;
  var sfv=String(o.sfv||'');
  if(!STAIR_FRONT_VIEWS.some(function(v){ return v.id===sfv; })) sfv='';
  var spl=String(o.spl||'');
  if(!STAIR_PLACES.some(function(v){ return v.id===spl; })) spl='';
  var sst=o.sst==null?null:Math.max(1,Math.min(3,+o.sst||1));
  var tw=[]; arr(o.tw).forEach(function(raw){
    if(!raw||typeof raw!=='object') return;
    var c=arr(raw.c).filter(isPlanCellKey), ope=arr(raw.o).filter(isPlanEdgeKey), m=arr(raw.m).filter(isPlanCellKey);
    if(!c.length) return;
    tw.push({id:+raw.id||0,n:sanitizePlanText(raw.n||'',40),c:c,o:ope,m:m});
  });
  var th=null;
  if(o.th&&typeof o.th==='object'){
    var tph=makeTerracePlan({authored:true,p:arr(o.th.p),c:arr(o.th.c),e:arr(o.th.e)});
    tph.authored=true;
    th={authored:true,p:[...tph.platform],c:[...tph.canopy],e:[...tph.edges.entries()]};
  }
  return {schemaVersion:SCHEMA_VERSION,w:w,d:d,win:win,lo:lo,st:st,fn:fn,rs:rs,nt:nt,lab:lab,rl:rl,ld:ld,sk:sk,sf:sf,bw:bw,bm:bm,tw:tw,th:th,sst:sst,mk:mk,mI:isFinite(mI)?mI:1,pn:sanitizePlanText(o.pn||'My Home Plan',80),man:man,tr:tr,dI:isFinite(dI)?dI:1,wI:isFinite(wI)?wI:1,face:face,sfv:sfv,spl:spl,ft:(+o.ft>=1&&+o.ft<=20)?+o.ft:3,pj:normalizeProj(o.pj),wl:arr(o.wl).filter(function(e){ return Array.isArray(e)&&isRunKey(e[0])&&+e[1]>0&&+e[1]<2000; }).map(function(e){ return [e[0],+e[1]]; })};
}
// opts.preset: the bundled sample is stored compactly and is completed (healing, stair preset) on load.
// Every other load (saved, shared, imported, undo/redo) must reproduce the plan exactly as stored.
function applyNormalizedPlan(n, opts){
  var preset=!!(opts&&opts.preset);
  ftPerCell=n.ft||3; var scEl=document.getElementById('scaleft'); if(scEl) scEl.value=ftPerCell;
  applyProj(n.pj); wallLens=new Map(n.wl||[]);
  walls=new Set(n.w); doors=new Map(n.d); windows=new Map(n.win); lofts=new Set(n.lo); stairs=new Map(n.st);
  furniture=new Map(n.fn); roomSizes=new Map(n.rs); notes=new Map(n.nt); labels=new Map(n.lab);
  railMarks=new Map(n.rl||[]); landings=new Set(n.ld||[]); skyOpen=new Set(n.sk||[]); slabFill=new Set(n.sf||[]); tallWalls=new Set((n.bw||[]).filter(function(k){ return walls.has(k); }));
  beams=new Map(n.bm||[]);
  if(typeof loadTowers==='function') loadTowers(n.tw||[]);
  terracePlan=n.th?makeTerracePlan(n.th):makeTerracePlan();
  markups=n.mk.slice(); markupId=n.mI||(markups.reduce(function(m,x){return Math.max(m,(x.id||0)+1);},1)); markupDraft=[];
  projectName=n.pn||'My Home Plan'; man=n.man; trail=n.tr; dId=n.dI; wId=n.wI; mainFace=n.face||'W'; stairStoreys=n.sst||1;
  var pnEl=document.getElementById('pname'); if(pnEl) pnEl.value=projectName;
  if(preset){
    migrateSampleLabels(); healModernLayout();
    if(stairPlaceAvailable()){
      var placeId=n.spl||inferStairPlace();
      if(n.st && n.st.length){
        stairPlace=placeId||'';
        var pKeep=placeId?stairPlaceSpec(placeId):null;
        setStairFrontEdges(pKeep&&pKeep.front?pKeep.front:[]);
        if((!towers||!towers.length) && stairPlace==='hyb'){
          var dse=TOWER_DESIGNS.filter(function(x){return x.id==='se';})[0];
          if(dse){ towers=[makeTower({n:dse.n,c:dse.cells,o:dse.open,m:dse.mum})]; activeTower=towers[0].id; }
        }
      } else if(placeId) applyStairPlace(placeId, true);
      else { stairPlace=''; setStairFrontEdges([]); }
    }
    if(stairFrontAvailable()) applyStairFrontView(n.sfv||inferStairFrontView(), true);
  } else {
    stairPlace=n.spl||'';
    var spec=stairPlace?stairPlaceSpec(stairPlace):null;
    setStairFrontEdges(spec&&spec.front?spec.front:[]);
    stairFrontView=n.sfv||'open';
    stairFrontStyle=n.sfv==='half'?'dwarf':n.sfv==='jali'?'jali':null;
    if(typeof _railCache!=='undefined') _railCache=null;
    syncStairPlaceBtns(); syncStairFrontBtns();
  }
  if(n.sst!=null) stairStoreys=n.sst;
  syncStairStoreyBtns();
  invalidateRooms(); syncFace(); if(typeof refreshFpsBim==='function') refreshFpsBim();
}
function restore(s, opts){
  var parsed=extractPlanJson(s); if(!parsed.ok) throw new Error(parsed.err);
  var n=normalizePlanObject(parsed.obj); if(!n) throw new Error('not a plan');
  applyNormalizedPlan(n, opts);
}
function tryRestorePlan(s){ try{ restore(s); return true; }catch(e){ return false; } }
function healModernLayout(){
  if((labels.get('6:10')||'')!=='3BHK Hall') return;
  ['h:5:7','h:6:7','h:7:7','h:8:7'].forEach(function(k){ walls.add(k); windows.delete(k); });
  if(!doors.has('h:5:7')) doors.set('h:5:7',{s:1,id:6});
  labels.set('6:5','3BHK Guest');
  labels.set('6:10','3BHK Hall');
  labels.set('6:8','Dining');
  if(furniture.get('6:5')&&furniture.get('6:5').t==='dining') furniture.delete('6:5');
  if(!(furniture.get('6:8')&&furniture.get('6:8').t==='dining')) furniture.set('6:8',{t:'dining',r:0});
  if(furniture.get('6:10')&&furniture.get('6:10').t==='table') furniture.delete('6:10');
  var guestHasBed=false;
  ['5:4','6:4','7:4','5:5','6:5','7:5','5:6','6:6','7:6'].forEach(function(k){ var it=furniture.get(k); if(it&&it.t==='bed') guestHasBed=true; });
  if(!guestHasBed) furniture.set('6:5',{t:'bed',r:1});
  if(!furniture.has('8:4')||(typeof ELEC_TYPES!=='undefined'&&ELEC_TYPES[furniture.get('8:4').t])) furniture.set('8:4',{t:'wardrobe',r:0});
  invalidateRooms();
  computeRooms().forEach(function(rm){
    var key=roomSizeKey(rm);
    if(/3BHK Guest/.test(rm.label||'')) roomSizes.set(key,{w:11+2/12,h:10+5/12});
    else if((rm.label||'')==='3BHK Hall'||(rm.label||'')==='3BHK Hall + Dining') roomSizes.set(key,{w:21,h:12+2/12});
  });
  if(windows.has('h:6:1') && windows.has('h:7:1')) windows.delete('h:7:1');
  ['v:1:1','v:1:3','v:1:13','v:1:15','v:13:1','v:13:3'].forEach(function(k){
    if(!windows.has(k)) return;
    var v=windows.get(k);
    if(winType(v)!=='A') return;
    if(v&&typeof v==='object') v.t='V'; else windows.set(k,'V');
  });
  if(!labels.has('10:13')) labels.set('10:13','Store');
  if(!furniture.has('10:13')) furniture.set('10:13',{t:'shelf',r:0});
  if(!furniture.has('8:14')) furniture.set('8:14',{t:'plant',r:0});
  if(furniture.has('12:13') && furniture.get('12:13').t==='e_bell'){
    furniture.delete('12:13');
    if(!furniture.has('9:14')) furniture.set('9:14',{t:'e_bell',r:0});
  }
  ['8:8','8:9','8:11','8:7','7:7','6:7','6:6','7:6','8:6','8:5'].forEach(function(k){
    var it=furniture.get(k); if(it&&(it.t==='sofa'||it.t==='dresser')) furniture.delete(k);
  });
  var dsk=furniture.get('3:4'); if(dsk&&dsk.t==='dresser') furniture.set('3:4',{t:'desk',r:dsk.r||1});
  ['v:1:5','v:1:8','v:1:11','v:13:5','v:13:8','v:13:11','h:11:13','h:7:13'].forEach(function(k){
    if(winType(windows.get(k))==='C') windows.set(k,{t:'S',clere:true});
  });
}
function stairPlaceSpec(id){
  var want=id||stairPlace, hit=null;
  STAIR_PLACES.forEach(function(p){ if(p.id===want) hit=p; });
  return hit||STAIR_PLACES[0];
}
function makeTower(o){
  var id=(o&&+o.id)||towerSeq++;
  if(id>=towerSeq) towerSeq=id+1;
  return {
    id:id,
    n:(o&&o.n)||('Tower '+id),
    c:o&&o.c instanceof Set?o.c:new Set((o&&o.c)||[]),
    o:o&&o.o instanceof Set?o.o:new Set((o&&o.o)||[]),
    m:o&&o.m instanceof Set?o.m:new Set((o&&o.m)||[])
  };
}
function serializeTowers(){
  return (towers||[]).map(function(t){ return {id:t.id,n:t.n,c:[...t.c],o:[...t.o],m:[...t.m]}; });
}
function loadTowers(arr){
  towers=[]; towerSeq=1; activeTower=null;
  (arr||[]).forEach(function(raw){
    if(!raw||typeof raw!=='object') return;
    var c=(raw.c||[]).filter(isPlanCellKey);
    var o=(raw.o||[]).filter(isPlanEdgeKey);
    var m=(raw.m||[]).filter(isPlanCellKey);
    towers.push(makeTower({id:raw.id,n:sanitizePlanText(raw.n||'',40)||undefined,c:c,o:o,m:m}));
  });
  if(towers[0]) activeTower=towers[0].id;
}
function towerById(id){
  var i; for(i=0;i<(towers||[]).length;i++) if(towers[i].id===id) return towers[i];
  return null;
}
function towerAtCell(k){
  var i; for(i=0;i<(towers||[]).length;i++) if(towers[i].c.has(k)) return towers[i];
  return null;
}
function ensureActiveTower(){
  var t=towerById(activeTower);
  if(t) return t;
  t=makeTower({n:'Tower '+(towers.length+1)});
  towers.push(t);
  activeTower=t.id;
  return t;
}
function eachTower(fn){
  if(towers&&towers.length){ towers.forEach(fn); return; }
  var p=stairPlaceSpec();
  if(p&&p.tower) fn(makeTower({id:0,n:p.label||'Tower',c:p.towerCells||[],o:p.towerOpen||[],m:p.mumtyCells||[]}));
}
function stairTowerSet(){
  var set={};
  eachTower(function(t){ t.c.forEach(function(k){ set[k]=1; }); });
  return set;
}
function stairTowerOpen(){
  var o={};
  eachTower(function(t){ t.o.forEach(function(k){ o[k]=1; }); });
  return o;
}
function towerEdgesOf(tw){
  var set={}, open={}, edges=[];
  tw.c.forEach(function(k){ set[k]=1; });
  tw.o.forEach(function(k){ open[k]=1; });
  tw.c.forEach(function(k){
    var a=k.split(':'), c=+a[0], r=+a[1];
    [['h',c,r,0,-1],['h',c,r+1,0,1],['v',c,r,-1,0],['v',c+1,r,1,0]].forEach(function(s){
      var nk=(c+s[3])+':'+(r+s[4]), ek=s[0]+':'+s[1]+':'+s[2];
      if(set[nk]||open[ek]) return;
      edges.push({t:s[0],c:s[1],r:s[2],ek:ek,nx:s[3],ny:s[4]});
    });
  });
  return edges;
}
function stairTowerEdges(){
  var edges=[];
  eachTower(function(t){ towerEdgesOf(t).forEach(function(e){ edges.push(e); }); });
  return edges;
}
function inferTowerDesign(){
  if(!towers||!towers.length) return '';
  var keys=[...towers[0].c].sort().join(',');
  var hit='';
  TOWER_DESIGNS.forEach(function(d){ if(d.cells.slice().sort().join(',')===keys) hit=d.id; });
  return hit;
}
function applyTowerDesign(id, silent){
  var d=null;
  TOWER_DESIGNS.forEach(function(x){ if(x.id===id) d=x; });
  if(!d) return;
  towers=[makeTower({n:d.n,c:d.cells,o:d.open,m:d.mum})];
  activeTower=towers[0].id;
  stairs=new Map(); landings=new Set();
  d.st.forEach(function(e){ stairs.set(e[0], e[1]); });
  (d.ld||[]).forEach(function(k){ landings.add(k); });
  var drop=[];
  labels.forEach(function(txt,k){ if(/^stairs$/i.test(txt||'')) drop.push(k); });
  drop.forEach(function(k){ labels.delete(k); });
  labels.set(d.ld&&d.ld[0]?d.ld[0]:d.cells[0],'Stairs');
  stairPlace='hyb';
  stairFrontView=d.sfv||'open';
  setStairFrontEdges(d.front||[]);
  if(typeof applyStairFrontView==='function') applyStairFrontView(stairFrontView, true);
  stairStoreys=3;
  if(typeof _railCache!=='undefined') _railCache=null;
  invalidateRooms();
  syncStairPlaceBtns();
  syncStairFrontBtns();
  if(typeof syncStairStoreyBtns==='function') syncStairStoreyBtns();
  if(typeof syncTowerBtns==='function') syncTowerBtns();
  if(silent) return;
  lookStairPlace({tower:true,yaw:d.yaw||Math.PI});
  render();
  toast(d.toast);
}
function addEmptyTower(){
  var t=makeTower({n:'Tower '+(towers.length+1)});
  towers.push(t);
  activeTower=t.id;
  towerBrush='shaft';
  stairPlace='hyb';
  syncTowerBtns();
  toast(t.n+' — tap cells to paint the shaft');
}
function deleteActiveTower(){
  if(!towers.length){ toast('No tower to delete'); return; }
  towers=towers.filter(function(t){ return t.id!==activeTower; });
  activeTower=towers[0]?towers[0].id:null;
  if(!towers.length) stairPlace=inferStairPlace();
  syncTowerBtns();
  toast(towers.length?('Active: '+towerById(activeTower).n):'All towers removed');
}
function towerCellOp(c,r){
  var k=c+':'+r, existing=towerAtCell(k);
  if(towerBrush==='entry'){ toast('Tap a tower edge to open or close the entry'); return; }
  if(towerBrush==='erase'){
    if(!existing) return;
    existing.c.delete(k); existing.m.delete(k);
    if(!existing.c.size){
      towers=towers.filter(function(t){ return t.id!==existing.id; });
      activeTower=towers[0]?towers[0].id:null;
    } else activeTower=existing.id;
    syncTowerBtns();
    return;
  }
  if(existing && existing.id!==activeTower && towerBrush==='shaft'){
    activeTower=existing.id;
    syncTowerBtns();
    toast('Editing '+existing.n);
    return;
  }
  var t=existing||ensureActiveTower();
  activeTower=t.id;
  if(towerBrush==='mumty'){
    if(!t.c.has(k)) t.c.add(k);
    if(t.m.has(k)) t.m.delete(k); else t.m.add(k);
    toast(t.m.has(k)?(t.n+' mumty'):(t.n+' mumty cleared'));
  } else {
    if(t.c.has(k)){ t.c.delete(k); t.m.delete(k); }
    else t.c.add(k);
  }
  stairPlace='hyb';
  syncTowerBtns();
}
function stairPlaceAvailable(){
  // Presets are optional templates, not a feature gate tied to the bundled
  // sample plan. Any user on the fixed editor grid can start or edit stairs.
  return true;
}
function inferStairPlace(){
  if(stairs&&stairs.has('13:13')&&stairs.has('10:15')) return 'hyb';
  if(stairs&&stairs.has('10:14')&&stairs.has('10:15')) return stairPlace==='hyb'?'hyb':'u';
  if(stairs&&stairs.has('12:16')&&stairs.has('12:13')&&!stairs.has('10:15')) return 'str';
  if(stairs&&stairs.has('10:15')&&stairs.has('12:13')) return 'se';
  return '';
}
function setStairFrontEdges(keys){
  STAIR_FRONT_SOUTH=keys?keys.slice():[];
}
function lookStairPlace(p){
  if(fpView) fpView=false;
  if(!isoView){ isoView=true; if(typeof syncIsoChrome==='function') syncIsoChrome(); }
  isoYaw=(p&&p.yaw!=null)?p.yaw:Math.PI; isoPanX=0; isoPanY=p&&p.id==='north'?-18:18;
  if((p&&p.tower)||(towers&&towers.length)){ isoPitch=stairStoreys===3?0.48:0.40; isoZoom=stairStoreys===3?0.76:0.92; }
  else { isoPitch=0.34; isoZoom=1.45; }
}
function applyStairPlace(id, silent){
  if(!stairPlaceAvailable()) return;
  if(id==='hyb'){ applyTowerDesign('se', silent); return; }
  var p=stairPlaceSpec(id);
  if(typeof clearStairFrontGeom==='function') clearStairFrontGeom();
  towers=[]; activeTower=null;
  stairs=new Map(); landings=new Set();
  p.st.forEach(function(e){ stairs.set(e[0], e[1]); });
  (p.ld||[]).forEach(function(k){ landings.add(k); });
  var drop=[];
  labels.forEach(function(txt,k){ if(/^stairs$/i.test(txt||'')) drop.push(k); });
  drop.forEach(function(k){ labels.delete(k); });
  if(p.lab) labels.set(p.lab,'Stairs');
  stairPlace=p.id;
  stairFrontView=p.sfv||'open';
  setStairFrontEdges(p.front||[]);
  if(p.tower) stairStoreys=3;
  if(typeof applyStairFrontView==='function') applyStairFrontView(stairFrontView, true);
  if(typeof _railCache!=='undefined') _railCache=null;
  invalidateRooms();
  syncStairPlaceBtns();
  syncStairFrontBtns();
  if(typeof syncStairStoreyBtns==='function') syncStairStoreyBtns();
  if(silent) return;
  lookStairPlace(p);
  render();
  toast(p.toast);
}
function applyBlondelPorch(){
  var p=stairPlaceSpec('se');
  if(!p) return;
  p.st=[['10:16',1],['11:16',1],['12:16',0],['12:15',0],['12:14',0],['12:13',0]];
  p.ld=['12:16'];
  p.lab='12:14';
  p.front=['h:10:17','h:11:17','h:12:17','h:13:17'];
  p.canopy=true;
  p.toast='Porch +3 ft · 18×7″ · treads 10.6″ · Blondel 2R+T 24.6″';
  inspectSel={kind:'stair',key:'12:16',c:12,r:16,dir:0,land:true};
  applyStairPlace('se');
  if(typeof refreshProps==='function') refreshProps();
}
function syncStairStoreyBtns(){
  var bar=document.getElementById('stairbar');
  if(bar) bar.querySelectorAll('[data-sst]').forEach(function(b){ b.classList.toggle('on', +b.getAttribute('data-sst')===stairStoreys); });
  var bf=document.getElementById('btnStairFloors'); if(bf){ bf.classList.toggle('on', stairStoreys>1); bf.textContent=stairStoreys===1?'G+':(stairStoreys===2?'G+1':'G+2'); }
}
function setStairStoreys(n, silent){
  stairStoreys=Math.max(1, Math.min(3, n|0||1));
  if(stairClimbT!=null && stairStoreys===1) stairClimbT=null;
  if(!isoView){ isoView=true; if(fpView) fpView=false; if(typeof syncIsoChrome==='function') syncIsoChrome(); }
  if(stairStoreys>1){
    if(typeof lookStairPlace==='function') lookStairPlace(stairPlaceSpec());
    isoPitch=stairStoreys===3?0.46:0.40; isoZoom=stairStoreys===3?0.82:0.9;
  } else { isoPitch=Math.PI/6; isoZoom=1; }
  syncStairStoreyBtns();
  if(silent) return;
  render();
  toast(stairStoreys===1?'Ground floor stair':(stairStoreys===2?'G+1 — same shaft to 1st floor, then terrace':'G+2 — 1st, 2nd, then terrace'));
}
function animStairClimb(){
  if(!stairs||!stairs.size){ toast('Draw stairs first'); return; }
  if(stairStoreys<2) setStairStoreys(3, true);
  if(animRAF)cancelAnimationFrame(animRAF);
  animating=true; stairClimbT=0;
  if(!isoView){ isoView=true; if(typeof syncIsoChrome==='function') syncIsoChrome(); }
  tween(2800*stairStoreys, function(t){ stairClimbT=t; render(); }, function(){ stairClimbT=1; animating=false; render(); toast('Arrived · '+stairArriveName(stairStoreys-1, stairStoreys)); });
}
function syncStairPlaceBtns(){
  var ok=stairPlaceAvailable();
  var bar=document.getElementById('stairplace');
  if(bar) bar.classList.toggle('show', ok);
  document.querySelectorAll('[data-spl]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-spl')===stairPlace); });
  if(typeof syncTowerBtns==='function') syncTowerBtns();
}
function syncTowerBtns(){
  var did=inferTowerDesign();
  document.querySelectorAll('[data-twp]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-twp')===did); });
  document.querySelectorAll('[data-twb]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-twb')===towerBrush); });
}
function stairFrontAvailable(){
  return !!(stairPlaceAvailable() && STAIR_FRONT_SOUTH && STAIR_FRONT_SOUTH.length);
}
function isStairFrontSouth(k){ return STAIR_FRONT_SOUTH.indexOf(k)>=0; }
function stairFrontOwned(k){ return isStairFrontSouth(k)||k===STAIR_FRONT_WEST; }
function inferStairFrontView(){
  var hasS=STAIR_FRONT_SOUTH.every(function(k){ return walls.has(k); });
  var wt=winType(windows.get(STAIR_FRONT_SOUTH[0]));
  if(!hasS) return 'open';
  if(wt==='C') return 'clere';
  if(wt==='V') return 'vent';
  if(wt==='A') return 'awn';
  return 'wall';
}
function clearStairFrontGeom(){
  STAIR_FRONT_SOUTH.forEach(function(k){
    walls.delete(k); doors.delete(k); windows.delete(k);
    if(railMarks) railMarks.delete(k);
  });
  stairFrontStyle=null;
}
function lookStairFront(){
  lookStairPlace(stairPlaceSpec());
}
function applyStairFrontView(id, silent){
  if(!stairFrontAvailable()) return;
  var spec=null;
  STAIR_FRONT_VIEWS.forEach(function(v){ if(v.id===id) spec=v; });
  if(!spec) spec=STAIR_FRONT_VIEWS[0];
  clearStairFrontGeom();
  stairFrontView=spec.id;
  if(spec.id==='wall'||spec.id==='clere'||spec.id==='vent'||spec.id==='awn'||spec.id==='half'||spec.id==='jali'){
    STAIR_FRONT_SOUTH.forEach(function(k){ walls.add(k); });
  }
  if(spec.id==='clere') windows.set(STAIR_FRONT_SOUTH[0],{t:'C'});
  else if(spec.id==='vent') windows.set(STAIR_FRONT_SOUTH[0],'V');
  else if(spec.id==='awn') windows.set(STAIR_FRONT_SOUTH[0],'A');
  if(spec.id==='half') stairFrontStyle='dwarf';
  if(spec.id==='jali') stairFrontStyle='jali';
  if(typeof _railCache!=='undefined') _railCache=null;
  invalidateRooms();
  syncStairFrontBtns();
  if(silent) return;
  lookStairFront();
  render();
  toast(spec.toast);
}
function stairDwarfRailRun(){
  if(stairFrontStyle!=='dwarf'||!STAIR_FRONT_SOUTH.length) return null;
  var edges=STAIR_FRONT_SOUTH.map(function(k){ var a=k.split(':'); return {t:a[0],c:+a[1],r:+a[2],nx:0,ny:1,ek:k}; });
  var first=edges[0], last=edges[edges.length-1];
  return {t:'h', nx:0, ny:1, n:edges.length, edges:edges, key:'stair-dwarf',
    x0:first.c, y0:first.r, x1:last.c+1, y1:last.r, len:edges.length, mx:(first.c+last.c+1)/2, my:first.r, gate:false};
}
function syncStairFrontBtns(){
  var bar=document.getElementById('stairbar');
  if(!bar){ if(typeof syncStairStoreyBtns==='function') syncStairStoreyBtns(); return; }
  var ok=stairFrontAvailable() || !!(stairs&&stairs.size);
  bar.classList.toggle('show', ok);
  if(stairFrontAvailable()) bar.querySelectorAll('[data-sfv]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-sfv')===stairFrontView); });
  syncStairStoreyBtns();
  if(typeof layoutCanvasChrome==='function') layoutCanvasChrome();
}
function migrateSampleLabels(){
  var map={
    '2:5':['3BHK Study'], '2:8':['3BHK R2'], '2:11':['3BHK R3'],
    '2:2':['3BHK Bath'], '2:14':['3BHK Bath S'], '11:2':['1BHK Bath'],
    '2:1':['3BHK WC'], '11:1':['1BHK WC'], '3:15':['Common WC'],
    '6:2':['3BHK Kit'], '11:8':['1BHK Kit'],
    '6:10':['3BHK Hall'], '11:11':['1BHK Hall'],
    '11:5':['1BHK Bed'],
    '6:5':['3BHK Guest'],
    '4:2':['3BHK Pass'], '9:2':['1BHK Pass'],
    '6:25':['Main Gate']
  };
  var old={
    '2:5':['Room','2BHK R1','3BHK R1'], '2:8':['Room','2BHK R2'], '2:11':['Room','2BHK R3'],
    '2:2':['WC / Bath','2BHK Bath'], '2:14':['WC / Bath','2BHK Bath S'],
    '2:1':['Toilet','2BHK WC'],
    '6:2':['Kitchen','2BHK Kit'],
    '6:10':['Hall','2BHK Hall'],
    '6:5':['Dining + Dressing + Store','2BHK Dining','3BHK Dining'],
    '4:2':['Passage','2BHK Pass'],
    '11:2':['WC / Bath'], '11:1':['Toilet'], '11:8':['Kitchen'], '11:11':['Hall'], '11:5':['Bedroom'],
    '9:2':['Passage'], '3:15':['Toilet'], '6:25':['Main Gate (W)']
  };
  Object.keys(map).forEach(function(k){
    var cur=labels.get(k), next=map[k][0];
    if(!cur || cur===next) return;
    var prev=old[k]||[];
    if(prev.indexOf(cur)>=0 || /^2BHK /.test(cur)) labels.set(k, next);
  });
}

/** BIM snapshot from the legacy grid. Phase 2 dual-write: refreshed after every saved edit; DXF reads wall thickness from it. */
function refreshFpsBim(){
  if(typeof FPSBim==='undefined'||typeof FPSBimLegacy==='undefined')return null;
  try{
    var _wt={}, _we={}, _full={}; walls.forEach(function(k){ _wt[k]=wallThkIn(k); if(isExteriorWall(k)) _we[k]=1; if(isCompoundEdge(k)&&!isCompoundLook(k)) _full[k]=1; });
    var bag=FPSBimLegacy.legacyBagFromEditor({wallThickness:_wt,wallExterior:_we,fullHeight:_full,walls:walls,doors:doors,windows:windows,lofts:lofts,stairs:stairs,furniture:furniture,labels:labels,roomSizes:roomSizes,notes:notes,projectName:projectName,mainFace:mainFace,COLS:COLS,ROWS:ROWS,ftPerCell:ftPerCell,SITE:SITE,schemaVersion:0});
    var out=FPSBimLegacy.convertLegacyToBim(bag);
    window.__fpsBim=out.model;
    window.__fpsBimJson=out.model.toJSON();
    window.__fpsBimStats=out.stats;
    updateBimStatus();
    return out;
  }catch(e){ console.warn('FPS BIM snapshot failed', e); return null; }
}
function updateBimStatus(){
  var st=window.__fpsBimStats; if(!st)return;
  var sbs=document.getElementById('sbstat');
  if(sbs){
    var bt=st.byType||{};
    sbs.textContent='Walls '+walls.size+' · Doors '+doors.size+' · Win '+windows.size+' · BIM '+st.count;
    sbs.title='BIM: '+(bt.IfcWall||0)+' walls, '+(bt.IfcDoor||0)+' doors, '+(bt.IfcWindow||0)+' windows, '+(bt.IfcSpace||0)+' spaces (parallel model)';
  }
}
function bimLookup(kind, legacyKey){
  if(!window.__fpsBim||typeof FPSBimLegacy==='undefined')return null;
  return FPSBimLegacy.findByLegacy(window.__fpsBim, kind, legacyKey);
}
function bimPropsHtml(obj){
  if(!obj)return '';
  var q=obj.quantities||{}, p=obj.properties||{};
  var bits=['<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border2)"><b>BIM</b>'];
  bits.push('<br>Type: '+esc(obj.type));
  bits.push('<br>Id: <code style="font-size:10px">'+esc(obj.id)+'</code>');
  if(obj.name)bits.push('<br>Name: '+esc(obj.name));
  if(q.area!=null)bits.push('<br>Qty area: '+Math.round(q.area)+' sf');
  if(q.length!=null)bits.push('<br>Qty length: '+fmtLen(q.length));
  if(p.thicknessIn!=null)bits.push('<br>Thickness: '+fmtIn(p.thicknessIn)+(p.exterior?' (exterior)':' (interior)'));
  if(q.height!=null)bits.push('<br>Qty height: '+q.height+' ft');
  if(p.heightFt!=null)bits.push('<br>Height: '+p.heightFt+' ft');
  if(p.compound)bits.push('<br>Compound wall: yes');
  bits.push('</div>');
  return bits.join('');
}
function exportBimJson(){
  var out=refreshFpsBim(); if(!out){ toast('BIM layer unavailable'); return; }
  var blob=new Blob([JSON.stringify(out.model.toJSON(),null,2)],{type:'application/json'});
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=(projectName||'plan').replace(/\s+/g,'_')+'_bim.json'; a.click();
  toast('BIM JSON · '+out.stats.count+' objects');
}
var PLAN_VERSION='v13'; var LSKEY='fps_plan_'+PLAN_VERSION; var LSBAK=LSKEY+'_bak';
var _bimT=null; function scheduleBimRefresh(){ clearTimeout(_bimT); _bimT=setTimeout(function(){ if(typeof refreshFpsBim==='function') refreshFpsBim(); },250); }
function saveLS(){ scheduleBimRefresh(); if(viewOnly||fromShare)return; try{ var s=snap(); var prev=null; try{ prev=localStorage.getItem(LSKEY); }catch(e0){} if(prev&&prev!==s){ try{ localStorage.setItem(LSBAK, prev); }catch(e1){} } localStorage.setItem(LSKEY, s); localStorage.setItem('fps_plan_dims', JSON.stringify([...roomSizes.entries()])); }catch(e){} }
function loadLS(){ try{
    var s=localStorage.getItem(LSKEY);
    if(s){
      if(tryRestorePlan(s)){ try{ if(!roomSizes.size){ var d=localStorage.getItem('fps_plan_dims'); if(d) roomSizes=new Map(JSON.parse(d)); } }catch(e2){} return true; }
      var bak=localStorage.getItem(LSBAK);
      if(bak&&tryRestorePlan(bak)){ toast('Restored last good plan — the last save was damaged'); return true; }
    }
  }catch(e){} return false; }
function loadPlanFromText(t, okMsg){
  var parsed=extractPlanJson(t); if(!parsed.ok){ toast(parsed.err==='BIM JSON, not a plan'?'That is BIM JSON — use Open JSON for a plan file':'Could not read that plan ('+parsed.err+')'); return false; }
  var n=normalizePlanObject(parsed.obj); if(!n){ toast('Could not read that plan'); return false; }
  pushHist(); applyNormalizedPlan(n); return true;
}
function importPlan(){ var t=(document.getElementById('importbox').value||'').trim(); if(!t){ toast('Paste a plan first'); return; } if(loadPlanFromText(t)){ render(); toast('Plan loaded'); document.getElementById('importbox').value=''; } }
function restoreLastGood(){ try{ var bak=localStorage.getItem(LSBAK); if(!bak){ toast('No last-good backup in this browser'); return; } if(loadPlanFromText(bak)){ render(); toast('Restored last good plan'); } }catch(e){ toast('Could not restore last good plan'); } }

// ---- ops ----
function edgeOp(key){ invalidateRooms();
  if(mode==='wall'){
    if(!tallWalls) tallWalls=new Set();
    if(isCompoundEdge(key)){
      // plot line: compound height → full height → gone.
      // A stair back in the setback never becomes a full-height plot wall —
      // the GF enclosure stays on the porch end (use Terrace → Half backside).
      if(!walls.has(key)){ walls.add(key); tallWalls.delete(key); toast('Compound wall '+(SITE.compoundH||5)+' ft'+(isStairHeadOuterEdge(key)?' — stair backside stays half, GF wall on the porch end':' — tap again for a full-height wall')); }
      else if(!tallWalls.has(key) && !isStairHeadOuterEdge(key)){ tallWalls.add(key); toast('Full-height wall on the plot line ('+SLAB_FT+' ft)'); }
      else { walls.delete(key); tallWalls.delete(key); doors.delete(key); windows.delete(key); toast('Boundary opened'); }
    }
    else if(walls.has(key)){ walls.delete(key); doors.delete(key); windows.delete(key); }
    else walls.add(key);
  }
  else if(mode==='door'){ if(!walls.has(key))walls.add(key); windows.delete(key);
    if(!doors.has(key)){ doors.set(key,{s:0,id:dId++}); if(openingCrowded(key)) toast('Door next to another opening — leave a stud if you can'); } else { const d=doors.get(key); if(d.s>=3)doors.delete(key); else d.s++; } }
  else if(mode==='window'){ if(!walls.has(key))walls.add(key); doors.delete(key);
    const cur=windows.get(key); if(!cur){ if(winPlaceType==='SC') windows.set(key,{t:'S',clere:true}); else if(winPlaceType==='SV')windows.set(key,{t:'S',aspect:'vertical'}); else windows.set(key,winPlaceType||'S'); if(openingCrowded(key)) toast('Window next to another opening — leave a stud if you can'); else toast(winPlaceType==='SC'?'Sliding + clerestory':winPlaceType==='SV'?'Vertical sliding window':winKindName(winPlaceType||'S')); }
    else { var t=winType(cur), cyc=['S','A','V','F','C'], i=cyc.indexOf(t);
      if(i<0||i>=cyc.length-1) windows.delete(key);
      else if(cur&&typeof cur==='object'){ cur.t=cyc[i+1]; if(cur.t!=='S')delete cur.aspect; }
      else windows.set(key,cyc[i+1]);
      refreshWinCodes(); if(windows.has(key)) toast(winKindName(windows.get(key))); } }
  else if(mode==='rail'){
    if(!railMarks) railMarks=new Map();
    var rk=railMarks.get(key);
    if(walls.has(key)&&!rk){ railMarks.set(key,'X'); toast('Parapet / rail off on this edge'); }
    else if(!rk){ railMarks.set(key,'F'); toast('Fixed 3 ft SS rail'); }
    else if(rk==='F'){ railMarks.set(key,'S'); toast('Sliding rail'); }
    else if(rk==='S'){ railMarks.set(key,'X'); toast('Rail / parapet suppressed'); }
    else railMarks.delete(key);
  }
  else if(mode==='erase'){ if(doors.has(key))doors.delete(key); else if(windows.has(key))windows.delete(key); else if(railMarks&&railMarks.has(key))railMarks.delete(key); else if(walls.has(key)){ walls.delete(key); if(tallWalls)tallWalls.delete(key); } }
  else if(mode==='tower'){
    var hit=null;
    eachTower(function(t){ if(t.o.has(key)||towerEdgesOf(t).some(function(e){return e.ek===key;})) hit=t; });
    if(!hit){ toast('Tap an edge of a tower shaft'); return; }
    activeTower=hit.id;
    if(hit.o.has(key)){ hit.o.delete(key); toast(hit.n+' entry closed'); }
    else { hit.o.add(key); toast(hit.n+' entry opening'); }
    syncTowerBtns();
  }
  else if(mode==='terrace') terraceEdgeOp(key);
  else if(mode==='beam'){
    if(beams.has(key)&&beams.get(key)===beamBrush) beams.delete(key);
    else beams.set(key, beamBrush);
  }
}
function cellOp(c,r){
  const inside = c>=0&&c<COLS&&r>=0&&r<ROWS;
  if(mode==='loft'){ if(!inside)return; const k=kC(c,r); if(lofts.has(k))lofts.delete(k); else lofts.add(k); }
  else if(mode==='label'){ if(!inside)return; openModal(c,r); }
  else if(mode==='sky'){ if(!inside)return; const k=kC(c,r);
    if(!skyOpen) skyOpen=new Set(); if(!slabFill) slabFill=new Set();
    if(slabFill.has(k)){ slabFill.delete(k); toast('Slab back to default here'); }
    else if(skyOpen.has(k)){ skyOpen.delete(k); slabFill.add(k); toast('Covered with slab'); }
    else if(stairWellKeys()[k]){ slabFill.add(k); toast('Stair well covered with slab'); }
    else { skyOpen.add(k); toast('Open to sky'); }
    invalidateRooms(); }
  else if(mode==='column'){ if(!inside)return; const k=kC(c,r); if(furniture.has(k)&&furniture.get(k).t==='column') furniture.delete(k); else furniture.set(k,{t:'column',r:0}); }
  else if(mode==='stairs'){ if(!inside)return; const k=kC(c,r); if(!landings) landings=new Set();
    if(!stairs.has(k)) stairs.set(k,0);
    else if(!landings.has(k)){ let d=stairs.get(k)|0; if(d<3) stairs.set(k,d+1); else landings.add(k); }
    else { stairs.delete(k); landings.delete(k); } }
  else if(mode==='tower'){ if(!inside)return; towerCellOp(c,r); }
  else if(mode==='terrace'){ if(!inside)return; terraceCellOp(c,r); }
  else if(mode==='furniture'){ if(!inside)return; const k=kC(c,r);
    if(selectedFurn==='eraser'){ furniture.delete(k); }
    else { const cur=furniture.get(k); if(cur&&cur.t===selectedFurn){ if(cur.r>=3)furniture.delete(k); else cur.r++; } else furniture.set(k,{t:selectedFurn,r:furnWallSnap?nearestWallRot(c,r):0}); } }
  else if(mode==='electrical'){ if(!inside)return; const k=kC(c,r);
    if(selectedElec==='eraser'){ if(furniture.has(k)&&ELEC_TYPES[furniture.get(k).t])furniture.delete(k); }
    else { const cur=furniture.get(k); if(cur&&cur.t===selectedElec){ if(cur.r>=3)furniture.delete(k); else cur.r++; } else furniture.set(k,{t:selectedElec,r:0}); } }
  else if(mode==='measure'){ if(!inside)return; doMeasureClick(c,r); }
  else if(mode==='inspect'){ if(!inside)return; doInspectCell(c,r); }
  else if(mode==='markup'){ if(!inside)return; doMarkupClick(c,r); }
  else if(mode==='copy'){ if(!inside)return; doCopy(c,r); }
  else if(mode==='size'){ if(!inside)return; var rms=computeRooms(); var rm=findRoom(rms,c,r); if(rm)openSize(rm); }
  else if(mode==='template'){ if(!inside)return; stampTemplate(c,r); }
  else if(mode==='mirror'){ if(!inside)return; mirrorRoom(c,r); }
  else if(mode==='note'){ if(!inside)return; openNote(c,r); }
  else if(mode==='select'){ if(!inside)return; var sk=kC(c,r); var add=!!window._selAdd;
    if(furniture.has(sk)){ if(add){ if(selectedKeys.has(sk))selectedKeys.delete(sk); else selectedKeys.add(sk); } else { selectedKeys=new Set([sk]); } }
    else { if(!add) selectedKeys=new Set(); } }
  else if(mode==='library'){ if(!inside)return; stampLibrary(c,r); }
  else if(mode==='walk'){ man={c:c,r:r}; trail=[[c,r]]; }
}
function passable(c,r,dx,dy){
  const nc=c+dx,nr=r+dy;
  if(nc<-1||nc>COLS||nr<-1||nr>ROWS) return false;
  let e; if(dx===1)e=kV(c+1,r); else if(dx===-1)e=kV(c,r); else if(dy===1)e=kH(c,r+1); else e=kH(c,r);
  if(windows.has(e)) return false;
  if(walls.has(e) && !doors.has(e)) return false;
  return true;
}
function step(dir){
  if(!man){ toast('Tap a square to place 🚶 first'); return; }
  const map={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}; const d=map[dir];
  if(passable(man.c,man.r,d[0],d[1])){ pushHist(); man={c:man.c+d[0],r:man.r+d[1]}; trail.push([man.c,man.r]); render(); }
  else toast('🧱 Blocked — wall/window that way');
}

