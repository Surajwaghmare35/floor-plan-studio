/* Floor Plan Studio — editor. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- modal ----
function openModal(c,r){ modalCell=[c,r]; const k=kC(c,r); document.getElementById('mInput').value=labels.get(k)||''; document.getElementById('modal').classList.add('show'); setTimeout(function(){document.getElementById('mInput').focus();},50); }
function closeModal(){ document.getElementById('modal').classList.remove('show'); modalCell=null; }
document.getElementById('mSave').onclick=function(){ if(!modalCell)return; pushHist(); const k=kC(modalCell[0],modalCell[1]); const v=sanitizePlanText(document.getElementById('mInput').value.trim(),80); if(v)labels.set(k,v); else labels.delete(k); invalidateRooms(); closeModal(); render(); };
document.getElementById('mDel').onclick=function(){ if(!modalCell)return; pushHist(); labels.delete(kC(modalCell[0],modalCell[1])); closeModal(); render(); };
document.getElementById('mCancel').onclick=closeModal;
function openSize(rm){ sizeRoomKey=roomSizeKey(rm); var cur=roomSizes.get(sizeRoomKey); document.getElementById('sw').value=cur?fmtFtIn(cur.w):''; document.getElementById('sh').value=cur?fmtFtIn(cur.h):''; document.getElementById('smodal').classList.add('show'); setTimeout(function(){document.getElementById('sw').focus();},50); }
function closeSize(){ document.getElementById('smodal').classList.remove('show'); sizeRoomKey=null; }
document.getElementById('sSave').onclick=function(){ if(!sizeRoomKey)return; var sw=document.getElementById('sw').value.trim(), sh=document.getElementById('sh').value.trim(), w=parseFtIn(sw), h=parseFtIn(sh);
  if((sw||sh)&&!(w>0&&h>0)){ toast('Enter both sizes, e.g. 11\'2" and 8\'6"'); return; }
  pushHist(); if(w>0&&h>0)roomSizes.set(sizeRoomKey,{w:w,h:h}); else roomSizes.delete(sizeRoomKey); closeSize(); saveLS(); render(); };
document.getElementById('sClear').onclick=function(){ if(!sizeRoomKey)return; pushHist(); roomSizes.delete(sizeRoomKey); closeSize(); render(); };
document.getElementById('sCancel').onclick=closeSize;

// ---- events ----
document.getElementById('svg').addEventListener('click',function(e){
  if(viewOnly){
    var np0=e.target.closest('.notepin'); if(np0){ toast('📌 '+(notes.get(np0.dataset.note)||'')); return; }
    if(isoView)return;
    if(mode==='inspect'||mode==='measure'){
      var el0=e.target.closest('.cellhot,.edgehot'); if(!el0)return;
      if(el0.classList.contains('edgehot')&&mode==='inspect'){ doInspectEdge(el0.dataset.e); render(); return; }
      if(el0.classList.contains('cellhot')){ var a0=el0.dataset.cell.split(':'); cellOp(+a0[0],+a0[1]); render(); }
    }
    return;
  }
  if(window._compareAPlan){ toast('Clear compare to edit'); return; }
  if(justDragged){ justDragged=false; return; }
  var np=e.target.closest('.notepin'); if(np){ toast('📌 '+(notes.get(np.dataset.note)||'')); return; }
  if(isoView)return;
  var mh=e.target.closest('.mkhit'); if(mh&&mode==='markup'&&markupTool==='erase'){ pushHist(); markups=markups.filter(function(x){return String(x.id)!==String(mh.dataset.mk);}); render(); toast('Markup removed'); return; }
  var dh=e.target.closest('.doorhit'); if(dh){ animDoorSolo(dh.dataset.door); return; }
  var wh=e.target.closest('.winhit'); if(wh){ animWindowSolo(wh.dataset.win); return; }
  var rh=e.target.closest('.railhit'); if(rh){ animRailSolo(rh.dataset.rail); return; }
  if(mode==='animate'){
    var cel=e.target.closest('.cellhot'); if(cel){ var ca=cel.dataset.cell.split(':'); var rm=findRoom(computeRooms(),+ca[0],+ca[1]); if(rm) animRoomOpenings(rm); else toast('Tap a room to animate its doors/windows/rail'); }
    return;
  }
  window._selAdd=!!e.shiftKey;
  const el=e.target.closest('.edgehot,.cellhot'); if(!el)return;
  if(el.classList.contains('edgehot')){
    if(mode==='inspect'){ doInspectEdge(el.dataset.e); render(); return; }
    pushHist(); edgeOp(el.dataset.e); render();
  }
  else { const a=el.dataset.cell.split(':'); if(mode!=='label'&&mode!=='measure'&&mode!=='inspect'&&mode!=='markup'&&mode!=='copy'&&mode!=='size'&&mode!=='template'&&mode!=='mirror'&&mode!=='note'&&mode!=='select'&&mode!=='library')pushHist(); cellOp(+a[0],+a[1]); if(mode!=='label'&&mode!=='size'&&mode!=='note'&&!(mode==='markup'&&markupTool==='text'&&markupPendingCell))render(); }
});
document.querySelectorAll('[data-mode]').forEach(function(b){ b.onclick=function(){ setMode(b.dataset.mode); }; });
function setMode(m){ if(animating)stopAnim(); if(m!=='measure'){ measurePts=[]; } if(m!=='markup'){ markupDraft=[]; markupPendingCell=null; } if(m!=='copy')copySource=null; if(m!=='select')selectedKeys=new Set(); if(m!=='library'){ /* keep libStamp until stamped */ } mode=m; document.querySelectorAll('[data-mode]').forEach(function(x){ x.classList.toggle('on',x.dataset.mode===m); });
  document.querySelectorAll('[data-vomode]').forEach(function(x){ x.classList.toggle('on',x.dataset.vomode===m); });
  document.getElementById('pad').classList.toggle('show',m==='walk'&&!viewOnly);
  document.getElementById('fpal').classList.toggle('show',m==='furniture'&&!viewOnly);
  document.getElementById('epal').classList.toggle('show',m==='electrical'&&!viewOnly);
  document.getElementById('apal').classList.toggle('show',(m==='animate'||isoView)&&!viewOnly);
  document.getElementById('tpal').classList.toggle('show',m==='template'&&!viewOnly);
  var mpal=document.getElementById('mpal'); if(mpal)mpal.classList.toggle('show',m==='measure'&&!viewOnly);
  var mkpal=document.getElementById('mkpal'); if(mkpal)mkpal.classList.toggle('show',m==='markup'&&!viewOnly);
  var twpal=document.getElementById('twpal'); if(twpal)twpal.classList.toggle('show',m==='tower'&&!viewOnly);
  var trpal=document.getElementById('trpal'); if(trpal)trpal.classList.toggle('show',m==='terrace'&&!viewOnly);
  var bmpal=document.getElementById('bmpal'); if(bmpal)bmpal.classList.toggle('show',m==='beam'&&!viewOnly);
  if(m==='tower'&&typeof syncTowerBtns==='function') syncTowerBtns();
  if(m==='terrace') syncTerraceBtns();
  if(m==='beam') document.querySelectorAll('[data-bmk]').forEach(function(b){ b.classList.toggle('on',b.dataset.bmk===beamBrush); });
  if(m==='markup'&&markupTool==='highlight') toast('Highlighter — click and drag the mouse (works in 2D and 3D)');
  // show measure subtools also in view-only
  if(viewOnly&&mpal) mpal.classList.toggle('show', m==='measure');
  var lb=document.getElementById('libbar'); if(lb)lb.style.display=m==='library'?'block':'none';
  if(m==='library')refreshLibList();
  var _bim=document.getElementById('btnInspectMode'); if(_bim)_bim.classList.toggle('on', m==='inspect');
  if(m==='inspect'){ var det=document.getElementById('sec-inspect'); if(det)det.open=true; if(typeof setChromeGroup==='function') setChromeGroup('inspect'); }
  if(typeof MODE_GROUP!=='undefined'&&MODE_GROUP[m]&&typeof setChromeGroup==='function'&&m!=='inspect') setChromeGroup(MODE_GROUP[m]);
  if(typeof syncWinTypeBar==='function') syncWinTypeBar();
  refreshSelUI(); hint(); render(); }
function syncWinTypeBar(){
  var wrap=document.getElementById('winTypeWrap');
  if(wrap) wrap.style.display=(mode==='window'&&!viewOnly)?'block':'none';
  document.querySelectorAll('[data-wintype]').forEach(function(b){ b.classList.toggle('on', b.dataset.wintype===winPlaceType); });
}
document.querySelectorAll('[data-wintype]').forEach(function(b){ b.onclick=function(){ winPlaceType=b.dataset.wintype||'S'; syncWinTypeBar(); setMode('window'); toast((winPlaceType==='SC'?'Sliding + clerestory':winPlaceType==='SV'?'Vertical sliding window':winKindName(winPlaceType))+' — tap a wall to place'); }; });
document.querySelectorAll('[data-trb]').forEach(function(b){ b.onclick=function(){ terraceBrush=b.dataset.trb; syncTerraceBtns(); setMode('terrace'); }; });
document.getElementById('btnTerraceAuto').onclick=function(){ pushHist(); if(applyAutoTerracePlan()) render(); };
document.getElementById('btnTerraceClear').onclick=function(){ pushHist(); terracePlan=makeTerracePlan({authored:true}); render(); toast('Terrace head cleared — redraw it from 2D or use Auto from stairs'); };
document.querySelectorAll('[data-bmk]').forEach(function(b){ b.onclick=function(){ beamBrush=b.dataset.bmk||'hide'; document.querySelectorAll('[data-bmk]').forEach(function(x){ x.classList.toggle('on',x.dataset.bmk===beamBrush); }); setMode('beam'); toast(beamBrush==='drop'?'Dropped 9″×12″ — 5″ in the slab, 7″ below the soffit.':'Hidden 9″×12″ — whole depth in the slab.'); }; });
document.getElementById('btnHallBeam').onclick=function(){
  var keys=hallMidBeamKeys();
  if(!keys.length){ toast('No 3BHK hall found — label the hall first'); return; }
  pushHist(); keys.forEach(function(k){ beams.set(k, beamBrush); });
  setMode('beam'); render();
  toast((beamBrush==='drop'?'Dropped':'Hidden')+' 9″×12″ mid-hall beam, 12′2″ wall to wall. 3D shows '+(beamBrush==='drop'?'5″ in slab + 7″ drop.':'the full 12″ in the slab.'));
};
document.querySelectorAll('[data-furn]').forEach(function(b){ b.onclick=function(){ selectedFurn=b.dataset.furn; document.querySelectorAll('[data-furn]').forEach(function(x){ x.classList.toggle('on',x.dataset.furn===selectedFurn); }); }; });
var _fsnap=document.getElementById('furnsnap'); if(_fsnap)_fsnap.onchange=function(){ furnWallSnap=_fsnap.checked; toast(furnWallSnap?'New furniture snaps to nearest wall':'Wall snap off'); };
// ---- animation ----
var animTimer=null;
function stopAnim(){ if(animRAF){cancelAnimationFrame(animRAF);animRAF=null;} if(animTimer){clearTimeout(animTimer);animTimer=null;} animating=false; stairClimbT=null; animState.doorFrac=1; animState.slideFrac=0; animState.windowsAnim=false; animState.manIdx=null; animState.tour=null; animState.solo=null; animState.winSolo=null; animState.roomDoors=null; animState.roomWins=null; animState.railFrac=0; animState.railsAnim=false; animState.railSolo=null; animState.roomRails=null; if(typeof stopElecAnim==='function') stopElecAnim(true); render(); }
function tween(dur,upd,done){ var t0=performance.now(); function stp(now){ var t=Math.min(1,(now-t0)/dur); upd(t); if(t<1) animRAF=requestAnimationFrame(stp); else { animRAF=null; if(done)done(); } } animRAF=requestAnimationFrame(stp); }
function animDoorSolo(k){ if(animRAF)cancelAnimationFrame(animRAF); animating=true; animState.solo=k; animState.roomDoors=null; animState.winSolo=null; animState.roomWins=null;
  tween(550,function(t){animState.doorFrac=1-t;render();},function(){ tween(650,function(t){animState.doorFrac=t;render();},function(){animState.doorFrac=1;animState.solo=null;animating=false;render();}); }); }
function animWindowSolo(k){ if(animRAF)cancelAnimationFrame(animRAF); animating=true; animState.winSolo=k; animState.windowsAnim=true; animState.solo=null; animState.roomDoors=null; animState.roomWins=null;
  tween(1400,function(t){animState.slideFrac=Math.sin(t*Math.PI)*0.9;render();},function(){animState.slideFrac=0;animState.windowsAnim=false;animState.winSolo=null;animating=false;render();}); }
function animRoomOpenings(rm){ if(!rm){toast('Tap a labelled room');return;} var op=openingsForRoom(rm); var rSet=railsForRoom(rm);
  if(!op.doors.size&&!op.wins.size&&!rSet.size){toast('No doors/windows/rail on this room');return;}
  if(rSet.size&&!LY.rail){ LY.rail=true; syncViewBtns(); }
  if(animRAF)cancelAnimationFrame(animRAF); animating=true; animState.solo=null; animState.winSolo=null; animState.railSolo=null; animState.roomDoors=op.doors; animState.roomWins=op.wins; animState.roomRails=rSet.size?rSet:null; animState.tour=rm.cells; animState.windowsAnim=!!op.wins.size; animState.railsAnim=!!rSet.size;
  toast((rm.label||'Room')+': '+op.doors.size+' door(s), '+op.wins.size+' window(s)'+(rSet.size?', '+rSet.size+' rail run(s)':''));
  tween(700,function(t){animState.doorFrac=1-t; if(op.wins.size)animState.slideFrac=Math.sin(t*Math.PI)*0.85; if(rSet.size)animState.railFrac=t; render();},function(){
    tween(800,function(t){animState.doorFrac=t; if(op.wins.size)animState.slideFrac=Math.sin((1-t)*Math.PI)*0.5; if(rSet.size)animState.railFrac=1-t; render();},function(){
      animState.doorFrac=1; animState.slideFrac=0; animState.windowsAnim=false; animState.railFrac=0; animState.railsAnim=false; animState.roomDoors=null; animState.roomWins=null; animState.roomRails=null; animState.tour=null; animating=false; render();
    });
  });
}
function _animRailTween(doneMsg){
  if(animRAF)cancelAnimationFrame(animRAF); animating=true;
  if(!LY.rail){ LY.rail=true; syncViewBtns(); }
  toast(doneMsg||'Porch sliding rail');
  tween(700,function(t){animState.railFrac=t;render();},function(){
    tween(850,function(t){animState.railFrac=1-t;render();},function(){
      animState.railFrac=0; animState.railsAnim=false; animState.railSolo=null; animState.roomRails=null; animating=false; render();
    });
  });
}
function animRails(){
  var runs=porchRailRuns(); if(!runs.length){ toast('No porch railing — add a Porch label on an open building edge'); return; }
  animState.railSolo=null; animState.roomRails=null; animState.railsAnim=true;
  _animRailTween('Porch rail sliding open');
}
function animRailSolo(key){
  var runs=porchRailRuns(); if(!runs.length){ toast('No porch railing'); return; }
  animState.railSolo=key; animState.roomRails=null; animState.railsAnim=true;
  _animRailTween('Porch rail sliding');
}
function animTour(){ stopAnim(); var rooms=computeRooms().filter(function(r){return r.label;}); if(!rooms.length){toast('No labelled rooms');return;} animating=true; var i=0;
  function stepR(){ if(i>=rooms.length){ animState.tour=null; animating=false; render(); return; } animState.tour=rooms[i].cells; render(); i++; animTimer=setTimeout(stepR,850); } stepR(); }
function animDoors(){ if(animRAF)cancelAnimationFrame(animRAF); animating=true; animState.solo=null; animState.roomDoors=null; animState.railsAnim=false; animState.railFrac=0;
  tween(700,function(t){animState.doorFrac=1-t;render();},function(){ tween(800,function(t){animState.doorFrac=t;render();},function(){animState.doorFrac=1;animating=false;render();}); }); }
function animWindows(){ if(animRAF)cancelAnimationFrame(animRAF); animating=true; animState.windowsAnim=true; animState.winSolo=null; animState.roomWins=null; animState.railsAnim=false; animState.railFrac=0;
  toast('Windows: sliders slide, awnings tip, ventilators / clerestories open');
  tween(1600,function(t){animState.slideFrac=Math.sin(t*Math.PI)*0.9;render();},function(){animState.slideFrac=0;animState.windowsAnim=false;animating=false;render();}); }
function animWalk(){ if(!trail||trail.length<2){ toast('Record a walk first: Walk tab → drop 🚶 → move'); return; } if(animRAF)cancelAnimationFrame(animRAF); animating=true; var n=trail.length;
  tween(Math.min(24000,n*260)/walkSpeed,function(t){animState.manIdx=t*(n-1);render();},function(){animState.manIdx=null;animating=false;render();}); }
document.querySelectorAll('[data-anim]').forEach(function(b){ b.onclick=function(){ var a=b.dataset.anim; if(a==='doors')animDoors(); else if(a==='windows')animWindows(); else if(a==='rails')animRails(); else if(a==='room'){ setMode('animate'); toast('Tap a room, door, window, or porch rail'); } else if(a==='walk')animWalk(); else if(a==='tour')animTour(); else if(a==='elec')toggleElecAnim(); else stopAnim(); }; });
function hint(){ const h={
  wall:'WALL — tap a grid line to add; tap a wall to remove. On the plot edge it cycles: compound wall (5 ft) → FULL-HEIGHT wall (10.5 ft, green halo in 2D) → open. Stair backs in the setback stay 5 ft on the plot line; the wall under the landing sits on the porch end (Terrace head → Half backside).',
  door:'DOOR — tap a wall to add a door; tap again to rotate the swing, once more to remove. On the plot edge, adjacent doors become one sliding compound gate. Inspect a gate to set Sliding / Swing / Wicket.',
  window:'WINDOW — S wide slider · Vertical slider (tall/narrow) · A awning · V vent · F fixed · C clerestory only · Both S+C. Choose a type, then tap any horizontal or vertical wall edge; edge direction and window proportions are independent.',
  loft:'LOFT — tap squares to mark the loft/mezzanine area (dashed). Tap again to clear.',
  stairs:'STAIRS — tap a square to lay a run; tap again to rotate UP (4 ways), then once more to mark a landing (L), then remove. Connected cells climb as one flight; a turn also gets a landing. On the terrace the flights are auto-roofed as one rectangle (a lone turn tread off the end is left out): 7 ft walls, door on the porch side, a 4 ft sliding window, and a translucent FRP sheet overhead.',
  tower:'TOWER — pick a design (SE / Shaft / Porch / SW) or paint your own. Shaft = enclosure cells · Mumty = roof room · Entry = tap an edge to leave a door. New tower adds a second shaft. Saved with the plan.',
  terrace:'TERRACE HEAD — 3D only extrudes what you draw here. Wall below (GF) = ground to terrace slab on that edge; for stair backs it is stored on the porch-end wall and never appears in the tower. Wall above / door / slider = slab to FRP canopy (the tower). Half backside writes below on the porch end and the tower wall on the plot line. Auto from stairs applies that split.',
  rail:'RAIL — tap an open edge: Fixed 3 ft SS → Sliding → Off (no rail / no parapet) → clear. On a wall edge, first tap suppresses the roof parapet. Porch rails still infer from a Porch label until you override them.',
  sky:'OPEN SKY / COVER — tap an open cell to punch the slab (courtyard / light well / double height). Tap a stair well or an open cell again to COVER it with slab (grey hatch, "SLAB"). One more tap returns it to default.',
  column:'COLUMN — tap a square (porch or room) for a modern engineering column to the slab. Tap again to remove. 2D and 3D stay in sync.',
  beam:'BEAM — same section 9″ × 12″ (230 × 300 mm). Hidden: all 12″ in the slab. Dropped: 5″ in the slab, 7″ below the soffit. Mid 3BHK hall is 12′2″ east–west, wall to wall. Confirm steel with a structural engineer.',
  furniture:'FURNITURE — pick an item, tap a square to place. Same item again rotates (4 ways), once more removes. Snap to wall orients toward the nearest wall. New: fan, light, desk, shelf, rug, swing, partition, car.',
  electrical:'ELECTRICAL — pick a point, tap a square to place (2D plan only — hidden in 3D). Room canvases = one zoomed drawing per room. PDF by room opens print → Save as PDF. Animate runs fixtures. Edits save with the plan.',
  animate:'ANIMATE — click a door (swing), window (S slide / A tip / V louvers / C slider+clerestory), or porch rail. Fixed glass stays shut. Electrical = fans, bulbs, exhaust. Or tap a room / use the buttons. Works in 2D and 3D.',
  measure:'MEASURE — pick Distance (2 taps), Angle (3 taps), or Area (3+ taps, retap first cell to close). Uses scale in View / layers. Clear keeps sticky dims until cleared.',
  inspect:'INSPECT — tap a room, furniture, door, or window. Structure tree click frames that room in 3D. Escape or Clear isolate to exit.',
  markup:'MARKUP — Highlighter: click-drag the mouse (Mac trackpad or mouse) in 2D or 3D to explain. Arrow (2 taps), Cloud (2 corners), Text (tap + type). Erase removes a markup. Saved with the plan.',
  copy:'COPY ROOM — tap any square in the room to copy FROM (it highlights green), then tap a square in the room to copy INTO. Furniture is duplicated, aligned to the target room. Best for same-size rooms.',
  size:'SIZE — tap a room to set real L × B (e.g. 11\'2" × 8\'6"). Shown under Dimensions layer; green area updates. Clear reverts to cell estimate.',
  template:'TEMPLATE — pick a room type (Bedroom, Bath, Kitchen, Living, Study, Porch), then tap a room to stamp furniture into it.',
  mirror:'MIRROR — tap a room to flip its furniture left↔right (rotations flip too). Handy to mirror an opposite-side room.',
  note:'NOTE — tap a square to add a note/comment (yellow pin). Click a pin any time to read it. Good for reminders like "client wants window here".',
  select:'SELECT — tap furniture, Shift+tap to add, drag a box to multi-select. Arrows move · Duplicate / Rotate / Delete on the floating bar. Empty tap clears.',
  library:'LIBRARY — enter a name + tap a room to SAVE its furniture, or pick Stamp then tap a target room. Reuse furnished rooms instantly.',
  label:'RENAME — tap any room to name or rename it.',
  erase:'ERASE — tap a door, window, or rail mark to delete it, or a wall to delete the wall.',
  walk:'WALK — tap a square to drop 🚶 (try just outside the main door). Use the arrows to walk; it can pass doors & openings but not walls/windows. The orange trail = your in/out route.'
  }; document.getElementById('hint').textContent=h[mode]; }
document.querySelectorAll('[data-face]').forEach(function(b){ b.onclick=function(){ pushHist(); mainFace=b.dataset.face; syncFace(); render(); }; });
function syncFace(){ document.querySelectorAll('[data-face]').forEach(function(x){ x.classList.toggle('on',x.dataset.face===mainFace); }); }
document.querySelectorAll('[data-step]').forEach(function(b){ b.onclick=function(){ step(b.dataset.step); }; });
document.getElementById('ptrail').onclick=function(){ if(man){trail=[[man.c,man.r]];render();} };
document.getElementById('premove').onclick=function(){ man=null; trail=[]; render(); };
window.addEventListener('keydown',function(e){ if(mode!=='walk'||fpView)return; if(/^(input|textarea|select)$/i.test((e.target&&e.target.tagName)||''))return; const m={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key]; if(m){e.preventDefault();step(m);} });
document.getElementById('undo').onclick=function(){ if(!viewOnly&&!window._compareAPlan&&history.length){ redoStack.push(snap()); restore(history.pop()); render(); } };
document.getElementById('redo').onclick=function(){ if(!viewOnly&&!window._compareAPlan&&redoStack.length){ history.push(snap()); restore(redoStack.pop()); render(); } };
document.getElementById('reset').onclick=function(){ pushHist(); loadPreset(); syncFace(); render(); };
document.getElementById('clear').onclick=function(){ pushHist(); const per=new Set(); for(let c=0;c<COLS;c++){per.add(kH(c,0));per.add(kH(c,ROWS));} for(let r=0;r<ROWS;r++){per.add(kV(0,r));per.add(kV(COLS,r));} walls=per; doors=new Map(); windows=new Map(); lofts=new Set(); stairs=new Map(); stairStoreys=1; stairPlace=''; setStairFrontEdges([]); railMarks=new Map(); landings=new Set(); skyOpen=new Set(); slabFill=new Set(); tallWalls=new Set(); beams=new Map(); towers=[]; towerSeq=1; activeTower=null; terracePlan=makeTerracePlan({authored:true}); furniture=new Map(); roomSizes=new Map(); notes=new Map(); labels=new Map(); markups=[]; markupDraft=[]; markupId=1; measurePts=[]; measureSticky=null; inspectSel=null; isolateCells=null; man=null; trail=[]; render(); };

// ---- export ----
function buildText(){
  const north={S:'North=UP',E:'North=RIGHT',N:'North=DOWN',W:'North=LEFT'}[mainFace];
  const L=[]; L.push('=== FLOOR PLAN v2 ===');
  L.push('Grid '+COLS+'x'+ROWS+', origin top-left. Main door faces '+mainFace+' ('+north+')');
  L.push(''); L.push('DOORS:');
  doors.forEach(function(v,k){ const a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; let sw;
    if(t==='h'){ sw='H (col '+c+', row '+r+') hinge '+(v.s<2?'W-end':'E-end')+', swings '+((v.s===0||v.s===2)?'DOWN':'UP'); }
    else { sw='V (col '+c+', row '+r+') hinge '+(v.s<2?'top':'bottom')+', swings '+((v.s===0||v.s===2)?'RIGHT':'LEFT'); }
    L.push('  D'+v.id+': '+sw); });
  L.push(''); L.push('WINDOWS:');
  windows.forEach(function(type,k){ const a=k.split(':'); L.push('  '+winCode(k)+': '+(a[0]==='h'?'H':'V')+' col '+a[1]+', row '+a[2]+' — '+winKindName(type)); });
  L.push(''); L.push('ROOMS:');
  labels.forEach(function(t,k){ const a=k.split(':'); L.push('  ('+a[0]+','+a[1]+') = '+t); });
  L.push(''); L.push('LOFT cells: '+([...lofts].join(' ')||'none'));
  L.push('STAIRS: '+([...stairs.entries()].map(function(e){return e[0]+'(up '+['up','right','down','left'][e[1]]+')';}).join(' ')||'none'));
  L.push('STAIR STOREYS: '+stairStoreys+' ('+(stairStoreys===1?'GF to terrace':stairStoreys===2?'G+1 stack':'G+2 stack')+')');
  (function(){
    var tp=resolvedTerracePlan(), ed={wallAbove:[],wallBelow:[],door:[],sliderH:[],sliderV:[]};
    tp.edges.forEach(function(v,k){ if(v.b)ed.wallBelow.push(k); if(v.a==='wall')ed.wallAbove.push(k); else if(v.a)ed[v.a].push(k); });
    L.push('TERRACE PLATFORM cells: '+([...tp.platform].join(' ')||'none'));
    L.push('TERRACE FRP CANOPY cells: '+([...tp.canopy].join(' ')||'none')+(terracePlan.authored?'':' (automatic; edit in Terrace head tool)'));
    L.push('TERRACE EDGES: walls above ['+ed.wallAbove.join(' ')+'] · walls below ['+ed.wallBelow.join(' ')+'] · doors ['+ed.door.join(' ')+'] · wide sliders ['+ed.sliderH.join(' ')+'] · vertical sliders ['+ed.sliderV.join(' ')+']');
  })();
  L.push('FULL-HEIGHT boundary walls: '+((tallWalls&&tallWalls.size)?[...tallWalls].join(' '):'none'));
  L.push('SLAB COVER cells: '+((slabFill&&slabFill.size)?[...slabFill].join(' '):'none'));
  L.push('TOWERS: '+(towers&&towers.length?towers.map(function(t){return t.n+'['+[...t.c].join(' ')+(t.m.size?' mum '+[...t.m].join(' '):'')+']';}).join(' · '):'none'));
  L.push('FURNITURE: '+([...furniture.entries()].map(function(e){return e[0]+'='+e[1].t+'(rot '+e[1].r+')';}).join(' ')||'none'));
  if(trail.length>1) L.push('WALK route (cells): '+trail.map(function(p){return '('+p[0]+','+p[1]+')';}).join(' -> '));
  L.push(''); L.push('DATA: '+snap());
  document.getElementById('out').value=L.join('\n');
}
function toast(m){ const t=document.getElementById('toast'); t.textContent=m; t.classList.add('show'); clearTimeout(t._t); t._t=setTimeout(function(){t.classList.remove('show');},1500); }
function toastUndo(m){
  var t=document.getElementById('toast'); if(!t){ toast(m); return; }
  t.innerHTML=esc(m)+' <button type="button" id="toastUndo">Undo</button>';
  t.classList.add('show'); clearTimeout(t._t);
  var b=document.getElementById('toastUndo'); if(b)b.onclick=function(){ var u=document.getElementById('undo'); if(u)u.click(); t.classList.remove('show'); };
  t._t=setTimeout(function(){t.classList.remove('show');},4000);
}
document.getElementById('copy').onclick=function(){ buildText(); const txt=document.getElementById('out').value;
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){toast('Copied — paste to Claude');},function(){fallbackCopy();}); } else fallbackCopy();
  function fallbackCopy(){ const ta=document.getElementById('out'); ta.closest('details').open=true; ta.removeAttribute('readonly'); ta.focus(); ta.select(); toast('Select & copy the text'); } };
document.getElementById('png').onclick=function(){ exportSvgPng(document.getElementById('svg'), (projectName||'floor_plan').replace(/\s+/g,'_')+'.png', 'PNG saved'); };
var _pngElec=document.getElementById('pngElec'); if(_pngElec)_pngElec.onclick=exportElecPng;
var _pngElec2=document.getElementById('pngElec2'); if(_pngElec2)_pngElec2.onclick=exportElecPng;
function exportSvgPng(svgSrc, filename, doneMsg){
  if(!svgSrc){ toast('Nothing to export'); return; }
  const svg=svgSrc.cloneNode(true);
  svg.querySelectorAll('.edgehot,.cellhot,.doorhit,.winhit,.railhit,.notepin,.mkhit').forEach(function(n){n.remove();});
  var vb=(svg.getAttribute('viewBox')||('0 0 '+OUTW+' '+OUTH)).split(/[\s,]+/).map(Number);
  var w=vb[2]||OUTW, h=vb[3]||OUTH;
  svg.setAttribute('width',w); svg.setAttribute('height',h); svg.setAttribute('class',''); svg.removeAttribute('style');
  const bg=document.createElementNS('http://www.w3.org/2000/svg','rect'); bg.setAttribute('x',vb[0]||0); bg.setAttribute('y',vb[1]||0); bg.setAttribute('width',w); bg.setAttribute('height',h); bg.setAttribute('fill','#fff'); svg.insertBefore(bg,svg.firstChild);
  const str=new XMLSerializer().serializeToString(svg);
  const url='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(str)));
  const img=new Image(); img.onload=function(){ const sc=typeof PNG_SCALE==='number'?PNG_SCALE:3; const cv=document.createElement('canvas'); cv.width=w*sc; cv.height=h*sc; const ctx=cv.getContext('2d'); ctx.scale(sc,sc); ctx.drawImage(img,0,0);
    cv.toBlob(function(b){ const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=filename; a.click(); toast(doneMsg||'PNG saved'); }); };
  img.onerror=function(){ toast('Export blocked — screenshot instead'); }; img.src=url;
}
function exportElecPng(){
  var has=false; furniture.forEach(function(v){ if(typeof ELEC_TYPES!=='undefined'&&ELEC_TYPES[v.t]) has=true; });
  if(!has){ toast('No electrical points yet — place some or tap Typical layout'); return; }
  var wasElec=LY.elecOnly, wasIso=isoView, wasLive=document.querySelector('.app').classList.contains('elec-live');
  if(wasLive) document.querySelector('.app').classList.remove('elec-live');
  isoView=false; if(typeof syncIsoChrome==='function') syncIsoChrome();
  setElecOnly(true, true);
  requestAnimationFrame(function(){
    var src=document.getElementById('svg');
    var clone=src.cloneNode(true);
    var title=document.createElementNS('http://www.w3.org/2000/svg','text');
    title.setAttribute('x', String(OUTW/2)); title.setAttribute('y','22');
    title.setAttribute('text-anchor','middle'); title.setAttribute('font-family','Arial'); title.setAttribute('font-size','15'); title.setAttribute('font-weight','700'); title.setAttribute('fill','#c62828');
    title.textContent='ELECTRICAL LAYOUT — '+(projectName||'Home');
    clone.appendChild(title);
    var sub=document.createElementNS('http://www.w3.org/2000/svg','text');
    sub.setAttribute('x', String(OUTW/2)); sub.setAttribute('y','38');
    sub.setAttribute('text-anchor','middle'); sub.setAttribute('font-family','Arial'); sub.setAttribute('font-size','10'); sub.setAttribute('fill','#607d8b');
    sub.textContent='Lights · fans · sockets · switches · AC · geyser · DB · CCTV  (edit on plan, then re-export)';
    clone.appendChild(sub);
    exportSvgPng(clone, (projectName||'floor_plan').replace(/\s+/g,'_')+'_electrical.png', 'Electrical PNG saved');
    if(!wasElec) setElecOnly(false, true);
    if(wasIso){ isoView=true; if(typeof syncIsoChrome==='function') syncIsoChrome(); render(); }
    if(wasLive){ document.querySelector('.app').classList.add('elec-live'); if(typeof syncElecAnimBtns==='function') syncElecAnimBtns(); }
  });
}

document.getElementById('loadbtn').onclick=importPlan;
// ---- analysis / sun / heat / select / library ----
function parseFtIn(s){
  if(s==null)return null; s=String(s).trim().replace(/[\u201c\u201d\u2033]/g,'"').replace(/[\u2018\u2019\u2032]/g,"'"); if(!s||s==='?')return null;
  var inch=s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)$/i); if(inch) return parseFloat(inch[1])/12;
  var mm=s.match(/^(\d+(?:\.\d+)?)\s*mm$/i); if(mm) return parseFloat(mm[1])/MM_PER_FT;
  var mt=s.match(/^(\d+(?:\.\d+)?)\s*m$/i); if(mt) return parseFloat(mt[1])/0.3048;
  if(PROJ.units==='mm' && /^\d+(?:\.\d+)?$/.test(s)) return parseFloat(s)/MM_PER_FT;
  if(PROJ.units==='m' && /^\d+(?:\.\d+)?$/.test(s)) return parseFloat(s)/0.3048;
  var m=s.match(/^(\d+)\s*'\s*(\d+)?/); if(m) return parseInt(m[1],10)+(m[2]?parseInt(m[2],10)/12:0);
  m=s.match(/^(\d+(?:\.\d+)?)\s*(?:ft|feet)?$/i); if(m) return parseFloat(m[1]);
  var n=parseFloat(s); return isFinite(n)&&n>0?n:null;
}
function fmtFtIn(ft){ return fmtLen(ft); }
// topmost-then-leftmost cell OF the room (a bounding-box corner can belong to a neighbour)
function roomSizeKey(rm){ var b=rm.cells.reduce(function(a,q){ return (q[1]<a[1]||(q[1]===a[1]&&q[0]<a[0]))?q:a; }); return b[0]+':'+b[1]; }
function roomDimInfo(rm){
  var key=roomSizeKey(rm), ov=roomSizes.get(key);
  if(ov&&ov.w>0&&ov.h>0) return {known:true, w:ov.w, h:ov.h, area:ov.w*ov.h, dimStr:fmtFtIn(ov.w)+' × '+fmtFtIn(ov.h)};
  var area=rm.cells.length*ftPerCell*ftPerCell;
  return {known:false, w:null, h:null, area:area, dimStr:null};
}
function roomAreaSq(rm){ return roomDimInfo(rm).area; }
function seedPresetDims(){
  // Fill missing room sizes from labelled defaults (does not overwrite user Size edits)
  var byLabel={
    'WC / Bath':[3+3/12,5+5/12],
    '2BHK Bath':[3+3/12,5+5/12],
    '3BHK Bath':[3+3/12,5+5/12],
    '1BHK Bath':[3+3/12,5+5/12],
    'Toilet / WC':[3+3/12,5+5/12],
    '2BHK Kit':[6.5,10+5/12],
    '3BHK Kit':[6.5,10+5/12],
    '1BHK Kit':[9+2/12,12+2/12],
    'Kitchen':[6.5,10+5/12],
    '1BHK Bed':[11+2/12,12+2/12],
    'Bedroom':[11+2/12,12+2/12],
    '2BHK Dining':[11+2/12,10+5/12],
    '3BHK Dining':[11+2/12,10+5/12],
    '3BHK Guest':[11+2/12,10+5/12],
    'Dining + Dressing + Store':[11+2/12,10+5/12],
    '2BHK Hall':[21,12+2/12],
    '3BHK Hall':[21,12+2/12],
    '1BHK Hall':[11+10/12,12+2/12],
    'Hall':[21,12+2/12],
    '2BHK R1':[11+2/12,8.5],
    '3BHK R1':[11+2/12,8.5],
    '3BHK Study':[11+2/12,8.5],
    '2BHK R2':[8.5,10.5],
    '3BHK R2':[8.5,10.5],
    '2BHK R3':[8.5,10.5],
    '3BHK R3':[8.5,10.5],
    'Room':[11+2/12,8.5],
    'Porch':[27,9]
  };
  // precise per-label-cell overrides from plan layout
  var byCell={
    '2:2':[3+3/12,5+5/12],
    '2:5':[11+2/12,8.5],
    '2:8':[8.5,10.5],
    '2:11':[8.5,10.5],
    '6:2':[6.5,10+5/12],
    '6:5':[11+2/12,10+5/12],
    '6:10':[21,12+2/12],
    '11:2':[3+3/12,5+5/12],
    '11:5':[11+2/12,12+2/12],
    '11:8':[9+2/12,12+2/12],
    '11:11':[11+10/12,12+2/12],
    '6:14':[27,9]
  };
  var rooms=computeRooms();
  rooms.forEach(function(rm){
    var key=roomSizeKey(rm); if(roomSizes.has(key))return;
    var dim=null;
    // find label cell belonging to room
    rm.cells.forEach(function(cl){ var lk=cl[0]+':'+cl[1]; if(byCell[lk]) dim=byCell[lk]; });
    if(!dim&&rm.label&&byLabel[rm.label]) dim=byLabel[rm.label];
    // second kitchen (right) prefers 9'2"×12'2"
    if(rm.label==='Kitchen'&&rm.cx>SITE.offC+6) dim=[9+2/12,12+2/12];
    if(rm.label==='Hall'&&rm.cx>SITE.offC+6) dim=[11+10/12,12+2/12];
    if(/1BHK Kit/.test(rm.label||'')) dim=[9+2/12,12+2/12];
    if(/1BHK Hall/.test(rm.label||'')) dim=[11+10/12,12+2/12];
    if(dim) roomSizes.set(key,{w:dim[0],h:dim[1]});
  });
}
function edgeCompass(t,c,r){
  // map edge to absolute N/E/S/W given mainFace (door-facing) orientation
  var o=edgeOutward(t,c,r); if(!o) return null;
  var local=o.nx<0?'W':o.nx>0?'E':o.ny<0?'N':'S';
  var map={N:{N:'S',E:'W',S:'N',W:'E'},E:{N:'W',E:'N',S:'E',W:'S'},S:{N:'N',E:'E',S:'S',W:'W'},W:{N:'E',E:'S',S:'W',W:'N'}};
  return (map[mainFace]||map.S)[local];
}
function dirAngle(d){ return {N:0,E:90,S:180,W:270}[d]; }
function angDiff(a,b){ var d=Math.abs(a-b)%360; return d>180?360-d:d; }
function solarPosition(lat, lon, date, hour){
  // NOAA-ish approximation → azimuth (deg from N clockwise) + altitude (deg)
  lat=lat||19.9; lon=lon||79.2;
  var d=date instanceof Date?date:new Date();
  var start=new Date(Date.UTC(d.getFullYear(),0,0));
  var day=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-start)/86400000);
  var gamma=2*Math.PI/365*(day-1+(hour-12)/24);
  var eqTime=229.18*(0.000075+0.001868*Math.cos(gamma)-0.032077*Math.sin(gamma)-0.014615*Math.cos(2*gamma)-0.040849*Math.sin(2*gamma));
  var decl=0.006918-0.399912*Math.cos(gamma)+0.070257*Math.sin(gamma)-0.006758*Math.cos(2*gamma)+0.000907*Math.sin(2*gamma)-0.002697*Math.cos(3*gamma)+0.00148*Math.sin(3*gamma);
  var timeOffset=eqTime+4*lon; // minutes; assume local ≈ solar + lon (no TZ table)
  var tzOff=d.getTimezoneOffset(); // minutes west of UTC
  var trueSolar=hour*60+timeOffset+tzOff;
  var ha=((trueSolar/4)-180)*Math.PI/180;
  var latR=lat*Math.PI/180;
  var cosZen=Math.sin(latR)*Math.sin(decl)+Math.cos(latR)*Math.cos(decl)*Math.cos(ha);
  cosZen=Math.max(-1,Math.min(1,cosZen));
  var zen=Math.acos(cosZen);
  var alt=90-zen*180/Math.PI;
  var az=Math.atan2(-Math.sin(ha), Math.tan(decl)*Math.cos(latR)-Math.sin(latR)*Math.cos(ha));
  az=(az*180/Math.PI+360)%360; // from N clockwise
  return {az:az, alt:alt, up:alt>0};
}
function currentSolar(){ var d=sunDateStr?new Date(sunDateStr+'T12:00:00'):new Date(); return solarPosition(sunLat,sunLon,d,sunHour); }
function sunAzimuth(hour){ sunHour=hour; return currentSolar().az; }
function sunRoomScores(rooms, hour){
  if(hour!=null)sunHour=hour;
  var sol=currentSolar();
  var az=sol.az, altFactor=sol.up?Math.max(0.15,Math.min(1,sol.alt/55)):0;
  return rooms.map(function(rm){
    var best=0, hits=0;
    rm.cells.forEach(function(cl){ var c2=cl[0],r2=cl[1];
      [['v',c2,r2],['v',c2+1,r2],['h',c2,r2],['h',c2,r2+1]].forEach(function(ed){
        var key=ed[0]+':'+ed[1]+':'+ed[2]; if(!windows.has(key))return;
        var comp=edgeCompass(ed[0],ed[1],ed[2]); if(!comp)return;
        hits++; var diff=angDiff(dirAngle(comp), az); var sc=Math.max(0,1-diff/110)*altFactor; if(sc>best)best=sc;
      });
    });
    return hits?best:0;
  });
}
function drawSunShadows(p){
  var sol=currentSolar(); if(!sol.up)return;
  // sunlight direction on plan: from sun azimuth → rays cast opposite (shadow)
  var rad=(sol.az+180)*Math.PI/180; // shadow direction
  var dx=Math.sin(rad), dy=-Math.cos(rad); // N=up (-y in svg grid rows)
  var len=Math.max(18, 70*(1-Math.min(1,sol.alt/70)));
  windows.forEach(function(type,k){
    var a=k.split(':'),t=a[0],c=+a[1],r=+a[2], P=pts(t,c,r);
    var mx=(P[0][0]+P[1][0])/2, my=(P[0][1]+P[1][1])/2;
    var x2=mx+dx*len, y2=my+dy*len;
    p.push('<line x1="'+mx+'" y1="'+my+'" x2="'+x2+'" y2="'+y2+'" stroke="#ffb300" stroke-width="1.4" opacity="0.55" stroke-dasharray="3 2"/>');
    p.push('<polygon points="'+P[0][0]+','+P[0][1]+' '+P[1][0]+','+P[1][1]+' '+(P[1][0]+dx*len*0.55)+','+(P[1][1]+dy*len*0.55)+' '+(P[0][0]+dx*len*0.55)+','+(P[0][1]+dy*len*0.55)+'" fill="#263238" opacity="0.12"/>');
  });
}
function syncSunUI(){
  var sol=currentSolar();
  var meta=document.getElementById('sunmeta');
  if(meta) meta.textContent=(sol.up?'☀':'☽')+' Az '+sol.az.toFixed(0)+'° · Alt '+sol.alt.toFixed(0)+'°'+(sol.up?'':' (below horizon)');
  var sl=document.getElementById('sunlbl'); if(sl){ var h=Math.floor(sunHour), m=Math.round((sunHour-h)*60); sl.textContent=(h<10?'0':'')+h+':'+(m<10?'0':'')+m; }
}
function canStepCell(c,r,dx,dy){
  var nc=c+dx,nr=r+dy; if(nc<0||nc>=COLS||nr<0||nr>=ROWS)return false;
  var e; if(dx===1)e=kV(c+1,r); else if(dx===-1)e=kV(c,r); else if(dy===1)e=kH(c,r+1); else e=kH(c,r);
  if(windows.has(e))return false; if(walls.has(e)&&!doors.has(e))return false; return true;
}
function bfsPath(sc,sr,gc,gr){
  var q=[[sc,sr]], seen={}, prev={}; seen[sc+':'+sr]=1;
  while(q.length){ var cur=q.shift(),c=cur[0],r=cur[1]; if(c===gc&&r===gr){ var path=[[c,r]]; while(prev[c+':'+r]){ var p=prev[c+':'+r]; c=p[0];r=p[1]; path.push([c,r]); } path.reverse(); return path; }
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ if(!canStepCell(c,r,d[0],d[1]))return; var nc=c+d[0],nr=r+d[1],nk=nc+':'+nr; if(seen[nk])return; seen[nk]=1; prev[nk]=[c,r]; q.push([nc,nr]); }); }
  return null;
}
function circulationHeat(){
  var heat={};
  function bump(path){ if(!path)return; path.forEach(function(cl){ var k=cl[0]+':'+cl[1]; heat[k]=(heat[k]||0)+1; }); }
  if(trail&&trail.length>1){ trail.forEach(function(cl){ if(cl[0]>=0&&cl[0]<COLS&&cl[1]>=0&&cl[1]<ROWS){ var k=cl[0]+':'+cl[1]; heat[k]=(heat[k]||0)+2; } }); }
  var rooms=computeRooms().filter(function(r){return r.label;});
  var hubs=[]; doors.forEach(function(v,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(t==='h'){ if(r>0)hubs.push([c,r-1]); if(r<ROWS)hubs.push([c,r]); } else { if(c>0)hubs.push([c-1,r]); if(c<COLS)hubs.push([c,r]); } });
  // sample paths between room centers via door hubs
  for(var i=0;i<rooms.length;i++)for(var j=i+1;j<rooms.length;j++){
    var a=rooms[i],b=rooms[j]; var ac=Math.round(a.cx),ar=Math.round(a.cy),bc=Math.round(b.cx),br=Math.round(b.cy);
    bump(bfsPath(ac,ar,bc,br));
  }
  return heat;
}
function kitchenTriangle(rm){
  var pts={stove:null,sink:null,fridge:null};
  rm.cells.forEach(function(cl){ var it=furniture.get(cl[0]+':'+cl[1]); if(it&&pts.hasOwnProperty(it.t)&&!pts[it.t])pts[it.t]=cl; });
  if(!pts.stove||!pts.sink||!pts.fridge)return null;
  function dist(a,b){ return Math.hypot(a[0]-b[0],a[1]-b[1])*ftPerCell; }
  var d1=dist(pts.stove,pts.sink), d2=dist(pts.sink,pts.fridge), d3=dist(pts.fridge,pts.stove);
  var peri=d1+d2+d3;
  return {peri:peri, ok:peri>=12&&peri<=26, d1:d1,d2:d2,d3:d3};
}
// ceiling fittings, rugs and wall-mounted electrical points do not obstruct anyone
function isFloorObstacle(it){ return !!it && !(typeof ELEC_TYPES!=='undefined'&&ELEC_TYPES[it.t]) && !/^(fan|light|rug)$/.test(it.t); }
function analyzePlan(){
  var rooms=computeRooms();
  var issues=[];
  var total=0, circ=0, privateA=0, publicA=0, wetA=0, serviceA=0, porchA=0, yardA=0;
  rooms.forEach(function(rm){ var a=roomAreaSq(rm);
    if(isYardRoom(rm)){ yardA+=a; return; }
    if(isPorchRoom(rm)){ porchA+=a; return; }
    total+=a; var z=zoneOf(rm.type); if(z==='private')privateA+=a; else if(z==='public')publicA+=a; else if(z==='wet')wetA+=a; else if(z==='service')serviceA+=a;
    if(!rm.label||rm.type==='living'||/hall|corridor|passage|lobby|foyer/i.test(rm.label||''))circ+=a*0.35; });
  // min sizes
  var mins={sleep:100, wet:20, kitchen:50, living:120};
  rooms.forEach(function(rm){ if(!rm.label||isYardRoom(rm)||isPorchRoom(rm))return; var a=roomAreaSq(rm); var min=mins[rm.type]; if(min&&a<min) issues.push({sev:'warn', code:'area', msg:(rm.label||rm.type)+' is '+fmtAreaNum(a)+' '+areaUnit()+' (min ~'+fmtArea(min)+')', cells:rm.cells}); });
  // no window / dark rooms
  rooms.forEach(function(rm){ if(!rm.label||rm.type==='stair'||rm.type==='wet'||isYardRoom(rm)||isPorchRoom(rm))return; if(rm.win===0) issues.push({sev:'warn', code:'light', msg:(rm.label)+' has no window', cells:rm.cells}); });
  // door clashes
  var scount={};
  doors.forEach(function(v,k){ var a=k.split(':'); var sc=doorSwingCell(a[0],+a[1],+a[2],v.s); var ck=sc[0]+':'+sc[1]; scount[ck]=(scount[ck]||0)+1;
    var fc=furniture.get(ck); if(isFloorObstacle(fc)){ issues.push({sev:'error', code:'clash', msg:'Door D'+v.id+' swing blocked by '+fc.t, cells:[[sc[0],sc[1]]]}); } });
  Object.keys(scount).forEach(function(ck){ if(scount[ck]>1){ var a=ck.split(':'); issues.push({sev:'error', code:'clash', msg:'Overlapping door swings', cells:[[+a[0],+a[1]]]}); } });
  // bed access clearance (cell in front of bed by rotation)
  furniture.forEach(function(v,k){ if(v.t!=='bed')return; var a=k.split(':'),c=+a[0],r=+a[1]; var front=[[0,1],[-1,0],[0,-1],[1,0]][v.r]||[0,1]; var fc=c+front[0],fr=r+front[1];
    var blocked=fc<0||fc>=COLS||fr<0||fr>=ROWS||isFloorObstacle(furniture.get(fc+':'+fr))||!canStepCell(c,r,front[0],front[1]);
    if(blocked){ var cells=[[c,r]]; if(fc>=0&&fc<COLS&&fr>=0&&fr<ROWS)cells.push([fc,fr]); issues.push({sev:'warn', code:'clear', msg:'Bed at '+k+' may lack clearance', cells:cells}); } });
  // kitchen triangle
  rooms.forEach(function(rm){ if(rm.type!=='kitchen')return; var tri=kitchenTriangle(rm); if(!tri){ issues.push({sev:'info', code:'kitchen', msg:(rm.label||'Kitchen')+' missing stove/sink/fridge triangle', cells:rm.cells}); return; }
    if(!tri.ok) issues.push({sev:'warn', code:'kitchen', msg:(rm.label||'Kitchen')+' work triangle '+fmtLen(tri.peri)+' (ideal '+fmtLen(12)+'–'+fmtLen(26)+')', cells:rm.cells});
    else issues.push({sev:'ok', code:'kitchen', msg:(rm.label||'Kitchen')+' work triangle OK ('+fmtLen(tri.peri)+')', cells:rm.cells}); });
  // measured wall lengths vs grid (#2)
  wallRuns().forEach(function(run){ var v=wallLens.get(runKey(run)); if(v>0&&Math.abs(v-run.len)>ftPerCell/2) issues.push({sev:'warn', code:'wall-len', msg:'Wall measured '+fmtLen(v)+' but drawn '+fmtLen(run.len)+' on the grid — redraw or check the measurement', cells:[]}); });
  // site vs grid footprint (#3)
  (function(){ var gw=SITE.bCols*ftPerCell, gl=SITE.bRows*ftPerCell, tol=ftPerCell/2+0.01;
    if(Math.abs(gw-SITE.bldgW)>tol||Math.abs(gl-SITE.bldgL)>tol) issues.push({sev:'warn', code:'site', msg:'Building is set to '+fmtLen(SITE.bldgW)+' × '+fmtLen(SITE.bldgL)+' but the grid footprint is '+fmtLen(gw)+' × '+fmtLen(gl)+' ('+SITE.bCols+'×'+SITE.bRows+' cells at '+fmtLen(ftPerCell)+'). Fix in Project settings.', cells:[]});
    var pw=COLS*ftPerCell, pl=ROWS*ftPerCell;
    if(SITE.plotW>pw+tol||SITE.plotL>pl+tol) issues.push({sev:'warn', code:'site', msg:'Plot '+fmtLen(SITE.plotW)+' × '+fmtLen(SITE.plotL)+' is larger than the drawing grid '+fmtLen(pw)+' × '+fmtLen(pl)+'.', cells:[]});
  })();
  // egress to exterior / perimeter door
  var exits=[]; doors.forEach(function(v,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2];
    if(t==='h'&&(r===0||r===ROWS)){ exits.push(r===0?[c,0]:[c,ROWS-1]); }
    else if(t==='v'&&(c===0||c===COLS)){ exits.push(c===0?[0,r]:[COLS-1,r]); } });
  if(!exits.length){ // any door near perimeter
    doors.forEach(function(v,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(t==='h'){ if(r<=1)exits.push([c,0]); if(r>=ROWS-1)exits.push([c,ROWS-1]); } else { if(c<=1)exits.push([0,r]); if(c>=COLS-1)exits.push([COLS-1,r]); } }); }
  rooms.forEach(function(rm){ if(!rm.label||rm.type==='stair'||isYardRoom(rm)||isPorchRoom(rm))return; var start=[Math.round(rm.cx),Math.round(rm.cy)]; var ok=false, best=null;
    for(var ei=0;ei<exits.length;ei++){ var path=bfsPath(start[0],start[1],exits[ei][0],exits[ei][1]); if(path){ ok=true; best=path; break; } }
    if(!ok) issues.push({sev:'error', code:'egress', msg:(rm.label)+' has no clear path to an exit door', cells:rm.cells});
    else if(best&&best.length>18) issues.push({sev:'warn', code:'egress', msg:(rm.label)+' long egress (~'+(best.length*ftPerCell)+' ft)', cells:best}); });
  // adjacent openings (no stud between door/window)
  function edgeCells(key){ var a=key.split(':'),t=a[0],c=+a[1],r=+a[2]; return t==='h'?[[c,Math.max(0,r-1)],[c,Math.min(ROWS-1,r)]]:[[Math.max(0,c-1),r],[Math.min(COLS-1,c),r]]; }
  var seenOpen={};
  function markOpenNeighbors(key){ var a=key.split(':'),t=a[0],c=+a[1],r=+a[2]; (t==='h'?[kH(c-1,r),kH(c+1,r)]:[kV(c,r-1),kV(c,r+1)]).forEach(function(nk){ if(doors.has(nk)||windows.has(nk)) seenOpen[nk]=1; }); }
  doors.forEach(function(v,k){ if(!openingCrowded(k)||seenOpen[k])return; seenOpen[k]=1; markOpenNeighbors(k); issues.push({sev:'warn', code:'open', msg:'Door '+doorCode(v,k)+' sits next to another opening', cells:edgeCells(k)}); });
  windows.forEach(function(ty,k){ if(!openingCrowded(k)||seenOpen[k])return; seenOpen[k]=1; markOpenNeighbors(k); issues.push({sev:'warn', code:'open', msg:'Window '+winCode(k)+' sits next to another opening', cells:edgeCells(k)}); });
  // unlabelled interior spaces (room not closed / not named)
  rooms.forEach(function(rm){
    if(rm.label||isYardRoom(rm)||isPorchRoom(rm)) return;
    var inside=rm.cells.some(function(cl){ return inBuilding(cl[0],cl[1]); });
    if(!inside||rm.cells.length<2) return;
    issues.push({sev:'warn', code:'close', msg:'Unlabelled space inside the building (~'+fmtAreaNum(roomAreaSq(rm))+' '+areaUnit()+') — name it or close walls', cells:rm.cells});
  });
  // wet clustering: wet rooms far from other wet
  var wets=rooms.filter(function(r){return r.type==='wet';});
  if(wets.length>=2){ var maxd=0, pair=null; for(var i=0;i<wets.length;i++)for(var j=i+1;j<wets.length;j++){ var d=Math.hypot(wets[i].cx-wets[j].cx,wets[i].cy-wets[j].cy)*ftPerCell; if(d>maxd){maxd=d;pair=[wets[i],wets[j]];} }
    if(maxd>ftPerCell*6) issues.push({sev:'info', code:'wet', msg:'Wet areas spread ~'+Math.round(maxd)+' ft apart (plumbing longer)', cells:pair[0].cells.concat(pair[1].cells)}); }
  if(stairs&&stairs.size&&typeof stairDesignReport==='function'){
    var sr=stairDesignReport(), sh=sr.shown, cells=sr.run.map(function(o){return [o.c,o.r];});
    if(!sr.ok) issues.push({sev:'warn', code:'stair', msg:'Stairs ('+stairCode().id+'): R '+fmtIn(sh.riserIn)+' / T '+fmtIn(sh.treadIn)+' / 2R+T '+fmtIn(sh.blondel)+' (want R≤'+fmtIn(stairCode().maxR)+', T≥'+fmtIn(stairCode().minT)+', 2R+T '+fmtIn(stairCode().bLo)+'–'+fmtIn(stairCode().bHi)+', width≥'+fmtIn(stairCode().minW)+'). Porch +'+(sr.needPorchFt||3)+' ft going fixes Blondel.', cells:cells});
    else issues.push({sev:'ok', code:'stair', msg:'Stairs OK ('+stairCode().id+') — '+sh.risers+' × '+fmtIn(sh.riserIn)+', T '+fmtIn(sh.treadIn)+', 2R+T '+fmtIn(sh.blondel), cells:cells});
  }
  // Terrace/setback construction checks. These are drafting warnings, not a
  // substitute for structural design or local setback approval.
  var tp=resolvedTerracePlan(), terraceDoors=0, terraceAbove=0;
  tp.edges.forEach(function(v){ if(v.a)terraceAbove++; if(v.a==='door')terraceDoors++; });
  if(tp.canopy.size&&terraceAbove&&!terraceDoors) issues.push({sev:'error',code:'terrace',msg:'Terrace stair head has walls but no exit door',cells:[...tp.canopy].map(function(k){var a=k.split(':');return [+a[0],+a[1]];})});
  if(tp.canopy.size&&!terraceAbove) issues.push({sev:'warn',code:'terrace',msg:'FRP canopy has no authored perimeter wall/frame edges',cells:[...tp.canopy].map(function(k){var a=k.split(':');return [+a[0],+a[1]];})});
  if(tallWalls&&tallWalls.size) tallWalls.forEach(function(k){
    if(!isStairHeadOuterEdge(k)) return;
    var a=k.split(':'), cells=edgeSideCells(k);
    issues.push({sev:'info',code:'terrace',msg:'Stair backside on the plot line stays half — GF wall is on the porch end, not a full-height compound wall',cells:cells.filter(function(cl){return cellInGrid(cl[0],cl[1]);})});
  });
  tp.platform.forEach(function(k){
    var a=k.split(':'),c=+a[0],r=+a[1]; if(inBuilding(c,r))return;
    var support=furniture.has(k)&&furniture.get(k).t==='column';
    [kH(c,r),kH(c,r+1),kV(c,r),kV(c+1,r)].forEach(function(e){ var v=tp.edges.get(e); if(v&&v.b)support=true; });
    if(!support) issues.push({sev:'warn',code:'structure',msg:'Setback platform at '+k+' has no wall-below or column support shown — verify cantilever and setback approval',cells:[[c,r]]});
  });
  rooms.forEach(function(rm){
    if(!isHallRoom(rm)||isYardRoom(rm)||isPorchRoom(rm)) return;
    var di=roomDimInfo(rm), span=Math.max(di.w||0, di.h||0);
    if(span<18) return;
    var mid=hallBeamKeysForRoom(rm), has=mid.some(function(k){ return beams&&beams.has(k); });
    if(!has) issues.push({sev:'info',code:'beam',msg:rm.label+' is '+span.toFixed(0)+' ft on the long side. A hidden mid-hall beam (short way) splits the slab into ~'+(span/2).toFixed(0)+' ft spans and does not spoil the ceiling. Use Beam → Mid 3BHK hall. Confirm with a structural engineer.',cells:rm.cells});
  });
  // MEP presence
  var mep={outlet:0,ac:0,shaft:0,column:0}; furniture.forEach(function(v){ if(mep[v.t]!=null)mep[v.t]++; });
  var circPct=total?Math.round((circ/total)*100):0;
  var score=100;
  issues.forEach(function(is){ if(is.sev==='error')score-=12; else if(is.sev==='warn')score-=6; else if(is.sev==='info')score-=2; });
  score=Math.max(0,Math.min(100,score));
  lastAnalysis={issues:issues, total:total, porchA:porchA, yardA:yardA, circPct:circPct, privateA:privateA, publicA:publicA, wetA:wetA, serviceA:serviceA, score:score, mep:mep, rooms:rooms.length};
  return lastAnalysis;
}
function renderAnalysis(boxScore, boxIssues, showBox){
  var A=analyzePlan();
  var sc=document.getElementById(boxScore), il=document.getElementById(boxIssues);
  if(sc) sc.innerHTML='<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><span style="font-size:22px;font-weight:700;color:'+(A.score>=80?'#2e7d32':A.score>=60?'#ef6c00':'#c62828')+'">'+A.score+'</span><span>Plan score</span></div>'
    +'<table style="width:100%;border-collapse:collapse;margin-top:6px"><tr><td>Building floor</td><td><b>'+fmtAreaNum(A.total)+' '+areaUnit()+'</b></td></tr>'
    +'<tr><td>Porch (separate)</td><td>'+fmtAreaNum(A.porchA||0)+' '+areaUnit()+'</td></tr>'
    +'<tr><td>Compound / yard</td><td>'+fmtAreaNum(A.yardA||0)+' '+areaUnit()+'</td></tr>'
    +'<tr><td>Private / Public / Wet / Service</td><td>'+fmtAreaNum(A.privateA)+' / '+fmtAreaNum(A.publicA)+' / '+fmtAreaNum(A.wetA)+' / '+fmtAreaNum(A.serviceA)+' '+areaUnit()+'</td></tr>'
    +'<tr><td>Circulation (est.)</td><td>~'+A.circPct+'%</td></tr>'
    +'<tr><td>MEP (outlet/AC/shaft/col)</td><td>'+A.mep.outlet+'/'+A.mep.ac+'/'+A.mep.shaft+'/'+A.mep.column+'</td></tr>'
    +'<tr><td>Issues</td><td>'+A.issues.filter(function(x){return x.sev!=='ok';}).length+' ('+A.issues.filter(function(x){return x.sev==='error';}).length+' errors)</td></tr></table>';
  if(il){ var h=''; if(!A.issues.length)h='<div style="color:#2e7d32">No issues found.</div>';
    A.issues.forEach(function(is,idx){ if(is.sev==='ok')return; var col=is.sev==='error'?'#c62828':is.sev==='warn'?'#ef6c00':'#546e7a';
      h+='<div data-issue="'+idx+'" style="cursor:pointer;padding:5px 4px;border-bottom:1px solid var(--border2);color:'+col+'"><b style="text-transform:uppercase;font-size:9px">'+is.sev+'</b> · '+esc(is.msg)+'</div>'; });
    il.innerHTML=h||'<div style="color:#2e7d32">All checks passed.</div>';
    il.querySelectorAll('[data-issue]').forEach(function(el){ el.onclick=function(){ var is=A.issues[+el.dataset.issue]; if(!is)return; analyzeHighlight=is.cells||[]; LY.clash=is.code==='clash'?true:LY.clash; render(); toast('Jumped to issue'); var det=document.getElementById('sec-analyze'); if(det)det.open=true; }; }); }
  if(showBox){ var box=document.getElementById('analyzeBox'); if(box)box.style.display='block'; }
  toast('Analysis score '+A.score+'/100');
  return A;
}
function runAnalyze(){ renderAnalysis('scorecard','issueList',true); renderAnalysis('scorecard2','issueList2',false); var det=document.getElementById('sec-analyze'); if(det)det.open=true; if(typeof setChromeGroup==='function'){ setChromeGroup('analyze'); setInspTab('analyze'); } }
document.getElementById('btnAnalyze').onclick=runAnalyze;
document.getElementById('btnAnalyze2').onclick=runAnalyze;
document.getElementById('analyzeClose').onclick=function(){ document.getElementById('analyzeBox').style.display='none'; analyzeHighlight=null; render(); };
// select helpers
function refreshSelUI(){ var bar=document.getElementById('selbar'); if(bar)bar.style.display=mode==='select'?'flex':'none'; var sc=document.getElementById('selcount'); if(sc)sc.textContent=selectedKeys.size+' selected'; if(typeof placeSelFloat==='function')placeSelFloat(); }
function placeSelFloat(){
  var el=document.getElementById('selFloat'); if(!el)return;
  if(viewOnly||isoView||mode!=='select'||!selectedKeys.size){ el.classList.remove('show'); return; }
  var svg=document.getElementById('svg'), card=document.getElementById('cardMain');
  if(!svg||!card){ el.classList.remove('show'); return; }
  var minc=1e9,minr=1e9,maxc=-1,maxr=-1;
  selectedKeys.forEach(function(k){ var a=k.split(':'); minc=Math.min(minc,+a[0]); minr=Math.min(minr,+a[1]); maxc=Math.max(maxc,+a[0]); maxr=Math.max(maxr,+a[1]); });
  var pt=svgToCardPx(GX+((minc+maxc+1)/2)*CS, GY+minr*CS);
  el.style.left=Math.max(4, pt.x-70)+'px'; el.style.top=Math.max(4, pt.y-36)+'px';
  el.classList.add('show');
}
function svgToCardPx(x,y){
  var svg=document.getElementById('svg'), card=document.getElementById('cardMain');
  if(!svg||!card) return {x:0,y:0};
  var r=svg.getBoundingClientRect(), cr=card.getBoundingClientRect(), vb=svg.viewBox.baseVal;
  var sx=r.width/(vb.width||1), sy=r.height/(vb.height||1);
  return {x:r.left-cr.left+x*sx, y:r.top-cr.top+y*sy};
}
function svgCellAt(clientX,clientY){
  var svg=document.getElementById('svg'); if(!svg)return null;
  var ctm=svg.getScreenCTM(); if(!ctm)return null;
  var pt=svg.createSVGPoint(); pt.x=clientX; pt.y=clientY;
  var p=pt.matrixTransform(ctm.inverse());
  return [Math.floor((p.x-GX)/CS), Math.floor((p.y-GY)/CS)];
}
function moveSelection(dc,dr){ if(!selectedKeys.size)return; var items=[]; selectedKeys.forEach(function(k){ var v=furniture.get(k); if(v)items.push([k,v]); }); if(!items.length)return;
  for(var i=0;i<items.length;i++){ var a=items[i][0].split(':'),nc=+a[0]+dc,nr=+a[1]+dr; if(nc<0||nc>=COLS||nr<0||nr>=ROWS){toast('Blocked at edge');return;} var nk=nc+':'+nr; if(furniture.has(nk)&&!selectedKeys.has(nk)){toast('Blocked by furniture');return;} }
  pushHist(); var next=new Set(); items.forEach(function(it){ furniture.delete(it[0]); });
  items.forEach(function(it){ var a=it[0].split(':'),nk=(+a[0]+dc)+':'+(+a[1]+dr); furniture.set(nk,{t:it[1].t,r:it[1].r}); next.add(nk); });
  selectedKeys=next; render(); }
function rotateSelection(){ if(!selectedKeys.size)return; pushHist(); selectedKeys.forEach(function(k){ var v=furniture.get(k); if(v)v.r=(v.r+1)%4; }); render(); }
function duplicateSelection(){
  if(!selectedKeys.size)return;
  var items=[]; selectedKeys.forEach(function(k){ var v=furniture.get(k); if(v)items.push([k,{t:v.t,r:v.r}]); });
  if(!items.length)return;
  var offs=[[1,0],[0,1],[-1,0],[0,-1],[1,1]], off=null, i, ok;
  for(i=0;i<offs.length;i++){ ok=true; items.forEach(function(it){ var a=it[0].split(':'),nc=+a[0]+offs[i][0],nr=+a[1]+offs[i][1]; if(nc<0||nc>=COLS||nr<0||nr>=ROWS||furniture.has(nc+':'+nr)) ok=false; }); if(ok){ off=offs[i]; break; } }
  if(!off){ toast('No empty cell to duplicate into'); return; }
  pushHist(); var next=new Set();
  items.forEach(function(it){ var a=it[0].split(':'),nk=(+a[0]+off[0])+':'+(+a[1]+off[1]); furniture.set(nk,{t:it[1].t,r:it[1].r}); next.add(nk); });
  selectedKeys=next; render(); toast('Duplicated '+items.length+' item'+(items.length>1?'s':''));
}
function deleteSelection(){ if(!selectedKeys.size)return; pushHist(); selectedKeys.forEach(function(k){ furniture.delete(k); }); selectedKeys=new Set(); render(); toastUndo('Deleted selection'); }
['selMoveUp','selMoveLeft','selMoveDown','selMoveRight'].forEach(function(id){ var el=document.getElementById(id); if(!el)return; el.onclick=function(){ var m={selMoveUp:[0,-1],selMoveDown:[0,1],selMoveLeft:[-1,0],selMoveRight:[1,0]}[id]; moveSelection(m[0],m[1]); }; });
document.getElementById('selRot').onclick=rotateSelection;
var _selDup=document.getElementById('selDup'); if(_selDup)_selDup.onclick=duplicateSelection;
document.getElementById('selClear').onclick=function(){ selectedKeys=new Set(); render(); };
document.getElementById('selDel').onclick=deleteSelection;
var _sfDup=document.getElementById('sfDup'); if(_sfDup)_sfDup.onclick=duplicateSelection;
var _sfRot=document.getElementById('sfRot'); if(_sfRot)_sfRot.onclick=rotateSelection;
var _sfDel=document.getElementById('sfDel'); if(_sfDel)_sfDel.onclick=deleteSelection;
var _tbUndo=document.getElementById('tbUndo'); if(_tbUndo)_tbUndo.onclick=function(){ document.getElementById('undo').click(); };
var _tbRedo=document.getElementById('tbRedo'); if(_tbRedo)_tbRedo.onclick=function(){ document.getElementById('redo').click(); };
(function(){
  var sv=document.getElementById('svg'), mq=document.getElementById('selMarquee');
  var on=false, moved=false, add=false, x0=0,y0=0, c0=null;
  function showMq(x1,y1,x2,y2){
    if(!mq)return; var a=svgToCardPx(Math.min(x1,x2),Math.min(y1,y2)), b=svgToCardPx(Math.max(x1,x2),Math.max(y1,y2));
    mq.style.display='block'; mq.style.left=a.x+'px'; mq.style.top=a.y+'px'; mq.style.width=Math.max(2,b.x-a.x)+'px'; mq.style.height=Math.max(2,b.y-a.y)+'px';
  }
  function hideMq(){ if(mq)mq.style.display='none'; }
  sv.addEventListener('pointerdown',function(e){
    if(viewOnly||isoView||mode!=='select')return;
    var cell=svgCellAt(e.clientX,e.clientY); if(!cell)return;
    on=true; moved=false; add=!!e.shiftKey; x0=e.clientX; y0=e.clientY; c0=cell;
    try{sv.setPointerCapture(e.pointerId);}catch(_){}
  });
  sv.addEventListener('pointermove',function(e){
    if(!on)return;
    if(!moved && Math.hypot(e.clientX-x0,e.clientY-y0)<8)return;
    moved=true;
    var a=svgCellAt(x0,y0), b=svgCellAt(e.clientX,e.clientY); if(!a||!b)return;
    showMq(GX+a[0]*CS, GY+a[1]*CS, GX+(b[0]+1)*CS, GY+(b[1]+1)*CS);
  });
  function endBox(e){
    if(!on)return; on=false; hideMq();
    if(!moved)return;
    justDragged=true;
    var a=c0, b=svgCellAt(e.clientX,e.clientY); if(!a||!b)return;
    var cmin=Math.min(a[0],b[0]), cmax=Math.max(a[0],b[0]), rmin=Math.min(a[1],b[1]), rmax=Math.max(a[1],b[1]);
    if(!add) selectedKeys=new Set();
    furniture.forEach(function(v,k){ var p=k.split(':'),c=+p[0],r=+p[1]; if(c>=cmin&&c<=cmax&&r>=rmin&&r<=rmax) selectedKeys.add(k); });
    render(); toast(selectedKeys.size? (selectedKeys.size+' selected') : 'Nothing in that box');
  }
  sv.addEventListener('pointerup',endBox);
  sv.addEventListener('pointercancel',function(){ on=false; hideMq(); });
})();
// room library
function loadLib(){ try{ return JSON.parse(localStorage.getItem(LIBKEY)||'[]'); }catch(e){ return []; } }
function saveLib(list){ try{ localStorage.setItem(LIBKEY, JSON.stringify(list)); }catch(e){ toast('Library save failed'); } }
function refreshLibList(){ var el=document.getElementById('liblist'); if(!el)return; var list=loadLib(); if(!list.length){ el.innerHTML='<div style="color:var(--muted)">No saved rooms yet. Tap a room after naming it.</div>'; return; }
  el.innerHTML=list.map(function(it,i){ return '<div style="display:flex;justify-content:space-between;gap:6px;margin:3px 0;align-items:center"><span>'+esc(it.name)+' <span style="color:var(--muted)">('+it.items.length+' items)</span></span><span><button data-libstamp="'+i+'">Stamp</button> <button data-libdel="'+i+'">✕</button></span></div>'; }).join('');
  el.querySelectorAll('[data-libstamp]').forEach(function(b){ b.onclick=function(){ libStamp=loadLib()[+b.dataset.libstamp]; toast('Tap a room to stamp “'+libStamp.name+'”'); setMode('library'); }; });
  el.querySelectorAll('[data-libdel]').forEach(function(b){ b.onclick=function(){ var list=loadLib(); list.splice(+b.dataset.libdel,1); saveLib(list); refreshLibList(); }; }); }
function saveRoomToLib(c,r){ var name=(document.getElementById('libname').value||'').trim(); if(!name){toast('Enter a library name first');return;}
  var rooms=computeRooms(); var rm=findRoom(rooms,c,r); if(!rm)return;
  var mc=Math.min.apply(null,rm.cells.map(function(x){return x[0];})), mr=Math.min.apply(null,rm.cells.map(function(x){return x[1];}));
  var cs={}; rm.cells.forEach(function(x){cs[x[0]+':'+x[1]]=1;});
  var items=[]; furniture.forEach(function(v,k){ var a=k.split(':'); if(cs[k])items.push([+a[0]-mc,+a[1]-mr,v.t,v.r]); });
  if(!items.length){toast('Room has no furniture');return;}
  var list=loadLib(); list.push({name:sanitizePlanText(name,80), items:items, label:sanitizePlanText(rm.label||'',80)}); saveLib(list); refreshLibList(); toast('Saved “'+sanitizePlanText(name,80)+'” ('+items.length+' items)'); document.getElementById('libname').value=''; }
function stampLibrary(c,r){ if(!libStamp){ saveRoomToLib(c,r); return; }
  var rooms=computeRooms(); var rm=findRoom(rooms,c,r); if(!rm)return;
  var mc=Math.min.apply(null,rm.cells.map(function(x){return x[0];})), mr=Math.min.apply(null,rm.cells.map(function(x){return x[1];}));
  var cs={}; rm.cells.forEach(function(x){cs[x[0]+':'+x[1]]=1;}); pushHist(); var n=0;
  libStamp.items.forEach(function(it){ var nk=(mc+it[0])+':'+(mr+it[1]); if(cs[nk]){ furniture.set(nk,{t:it[2],r:it[3]}); n++; } });
  toast('Stamped '+libStamp.name+' ('+n+' items)'); libStamp=null; }
document.getElementById('libSaveBtn').onclick=function(){ libStamp=null; toast('Tap a room to save into library'); setMode('library'); };
