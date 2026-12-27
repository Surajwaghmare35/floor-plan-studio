/* Floor Plan Studio — inspect-walk. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- inspect / tree / measure / markup / named views ----
function polyAreaCells(pts){
  if(!pts||pts.length<3)return 0;
  var s=0; for(var i=0;i<pts.length;i++){ var j=(i+1)%pts.length; s+=pts[i][0]*pts[j][1]-pts[j][0]*pts[i][1]; }
  return Math.abs(s)/2*ftPerCell*ftPerCell;
}
function markupAnchor(mk){
  if(!mk||!mk.pts||!mk.pts.length)return null;
  if(mk.type==='highlight'){
    var hp=mk.pts[Math.floor(mk.pts.length/2)];
    return mk.view==='iso'?[hp[0],hp[1]]:[GX+hp[0]*CS, GY+hp[1]*CS];
  }
  if(mk.type==='text'){ var t=cellCenter(mk.pts[0][0],mk.pts[0][1]); return t; }
  if(mk.type==='arrow'&&mk.pts.length>=2) return cellCenter(mk.pts[1][0],mk.pts[1][1]);
  if(mk.type==='cloud'&&mk.pts.length>=2){ var x1=Math.min(mk.pts[0][0],mk.pts[1][0]),x2=Math.max(mk.pts[0][0],mk.pts[1][0]),y1=Math.min(mk.pts[0][1],mk.pts[1][1]),y2=Math.max(mk.pts[0][1],mk.pts[1][1]); return [GX+((x1+x2+1)/2)*CS, GY+((y1+y2+1)/2)*CS]; }
  return cellCenter(mk.pts[0][0],mk.pts[0][1]);
}
function drawMarkup(p, mk){
  var col=safeColor(mk.color)||'#e65100';
  if(mk.type==='arrow'&&mk.pts.length>=2){ var A=cellCenter(mk.pts[0][0],mk.pts[0][1]),B=cellCenter(mk.pts[1][0],mk.pts[1][1]);
    var dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,px=-uy,py=ux,ah=10;
    p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+(B[0]-ux*6)+'" y2="'+(B[1]-uy*6)+'" stroke="'+col+'" stroke-width="2.5"/>');
    p.push('<polygon points="'+B[0]+','+B[1]+' '+(B[0]-ux*ah+px*ah*0.55)+','+(B[1]-uy*ah+py*ah*0.55)+' '+(B[0]-ux*ah-px*ah*0.55)+','+(B[1]-uy*ah-py*ah*0.55)+'" fill="'+col+'"/>'); }
  else if(mk.type==='cloud'&&mk.pts.length>=2){ var x1=Math.min(mk.pts[0][0],mk.pts[1][0]),x2=Math.max(mk.pts[0][0],mk.pts[1][0]),y1=Math.min(mk.pts[0][1],mk.pts[1][1]),y2=Math.max(mk.pts[0][1],mk.pts[1][1]);
    var rx=GX+x1*CS+4, ry=GY+y1*CS+4, rw=(x2-x1+1)*CS-8, rh=(y2-y1+1)*CS-8;
    p.push('<rect x="'+rx+'" y="'+ry+'" width="'+rw+'" height="'+rh+'" fill="'+col+'" fill-opacity="0.08" stroke="'+col+'" stroke-width="2.2" stroke-dasharray="5 3" rx="12"/>'); }
  else if(mk.type==='text'&&mk.pts.length){ var cc=cellCenter(mk.pts[0][0],mk.pts[0][1]); var txt=mk.text||'…'; var tw=Math.min(160, Math.max(40, txt.length*6.5+16));
    p.push('<rect x="'+(cc[0]-tw/2)+'" y="'+(cc[1]-22)+'" width="'+tw+'" height="18" rx="4" fill="#fff8e1" stroke="'+col+'" stroke-width="1.4"/>');
    p.push('<text x="'+cc[0]+'" y="'+(cc[1]-9)+'" font-size="10" fill="'+col+'" text-anchor="middle" font-family="Arial" font-weight="600">'+esc(txt)+'</text>');
    p.push('<circle cx="'+cc[0]+'" cy="'+cc[1]+'" r="3.5" fill="'+col+'"/>'); }
  else if(mk.type==='highlight'&&mk.pts.length>=2){
    if(isoView && mk.view!=='iso') return;
    if(!isoView && mk.view==='iso') return;
    var hd=mk.pts.map(function(pt,i){
      var x=mk.view==='iso'?pt[0]:(GX+pt[0]*CS), y=mk.view==='iso'?pt[1]:(GY+pt[1]*CS);
      return (i?'L':'M')+x.toFixed(1)+','+y.toFixed(1);
    }).join(' ');
    p.push('<path data-mk="'+(+mk.id)+'" d="'+hd+'" fill="none" stroke="'+(safeColor(mk.color)||'#fdd835')+'" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity="0.42"/>');
  }
}
function doMeasureClick(c,r){
  var need = measureKind==='dist'?2: measureKind==='angle'?3: 0;
  if(measureKind==='area'){
    if(measurePts.length>=3 && measurePts[0][0]===c && measurePts[0][1]===r){
      var area=polyAreaCells(measurePts);
      measureSticky={kind:'area', pts:measurePts.slice(), label:fmtArea(area,1)};
      measurePts=[]; toast(measureSticky.label); return;
    }
    if(measurePts.length && measurePts[measurePts.length-1][0]===c && measurePts[measurePts.length-1][1]===r) return;
    measurePts.push([c,r]);
    if(measurePts.length>=3) toast('Retap first cell to close area ('+measurePts.length+' pts)');
    return;
  }
  if(measurePts.length>=need) measurePts=[];
  measurePts.push([c,r]);
  if(measurePts.length===need){
    if(measureKind==='dist'){ var dist=Math.hypot(measurePts[1][0]-measurePts[0][0],measurePts[1][1]-measurePts[0][1])*ftPerCell; measureSticky={kind:'dist',pts:measurePts.slice(),label:fmtLen(dist)}; toast(measureSticky.label); }
    else { var a=Math.atan2(measurePts[0][1]-measurePts[1][1],measurePts[0][0]-measurePts[1][0]), b=Math.atan2(measurePts[2][1]-measurePts[1][1],measurePts[2][0]-measurePts[1][0]); var d=Math.abs(a-b)*180/Math.PI; if(d>180)d=360-d; measureSticky={kind:'angle',pts:measurePts.slice(),label:d.toFixed(0)+'°'}; toast(measureSticky.label); }
    measurePts=[];
  }
}
function nearestDoorOrWin(c,r){
  var best=null, bd=1.6;
  function consider(map, kind){ map.forEach(function(v,k){ var a=k.split(':'), t=a[0], ec=+a[1], er=+a[2]; var cx,cy; if(t==='h'){cx=ec+0.5;cy=er;} else {cx=ec;cy=er+0.5;} var d=Math.hypot(cx-(c+0.5), cy-(r+0.5)); if(d<bd){bd=d;best={kind:kind,key:k,val:v};} }); }
  consider(doors,'door'); consider(windows,'win'); return best;
}
function doInspectCell(c,r){
  if(typeof setInspTab==='function') setInspTab('props');
  var fk=c+':'+r;
  if(stairs.has(fk)){ inspectSel={kind:'stair',key:fk,c:c,r:r,dir:stairs.get(fk)|0,land:!!(landings&&landings.has(fk))}; refreshProps(); toast(inspectSel.land?'Stair landing':'Stairs'); return; }
  var tp=resolvedTerracePlan();
  if(tp.platform.has(fk)||tp.canopy.has(fk)){ inspectSel={kind:'terracecell',key:fk,c:c,r:r,platform:tp.platform.has(fk),canopy:tp.canopy.has(fk)}; refreshProps(); toast('Terrace construction'); return; }
  if(slabFill&&slabFill.has(fk)){ inspectSel={kind:'slabfill',key:fk,c:c,r:r}; refreshProps(); toast('Covered with slab'); return; }
  var tw=typeof towerAtCell==='function'?towerAtCell(fk):null;
  if(tw){ inspectSel={kind:'tower',key:fk,c:c,r:r,id:tw.id,name:tw.n,n:tw.c.size,mum:[...tw.m],open:[...tw.o]}; refreshProps(); toast(tw.n+' stair tower'); return; }
  if(skyOpen&&skyOpen.has(fk)){ inspectSel={kind:'sky',key:fk,c:c,r:r}; refreshProps(); toast('Open to sky'); return; }
  if(furniture.has(fk)){ var v=furniture.get(fk); inspectSel={kind:'furn',key:fk,c:c,r:r,t:v.t,rot:v.r}; refreshProps(); toast((typeof FNAME!=='undefined'&&FNAME[v.t])?FNAME[v.t]:v.t); return; }
  var ow=nearestDoorOrWin(c,r); if(ow){ inspectSel={kind:ow.kind,key:ow.key,val:ow.val,c:c,r:r}; refreshProps(); toast(ow.kind==='door'?doorCode(ow.val,ow.key):winCode(ow.key)); return; }
  var rooms=computeRooms(); var rm=findRoom(rooms,c,r);
  if(rm){ isolateCells=rm.cells.slice(); inspectSel={kind:'room',cells:rm.cells.slice(),label:rm.label||'(unnamed)',type:rm.type,win:rm.win,c:c,r:r}; if(isoView){ isoZoom=1; isoPanX=0; isoPanY=0; } refreshProps(); render(); toast(inspectSel.label+(isoView?' · framed in 3D':'')); return; }
  inspectSel={kind:'cell',c:c,r:r}; refreshProps();
}
function doInspectEdge(key){
  if(typeof setInspTab==='function') setInspTab('props');
  var te=resolvedTerracePlan().edges.get(key);
  if(te){ inspectSel={kind:'terraceedge',key:key,val:te}; refreshProps(); toast('Terrace-level edge'); return; }
  if(doors.has(key)){ inspectSel={kind:'door',key:key,val:doors.get(key)}; refreshProps(); toast(doorCode(doors.get(key),key)); return; }
  if(windows.has(key)){ inspectSel={kind:'win',key:key,val:windows.get(key)}; refreshProps(); toast(winCode(key)); return; }
  if(beams&&beams.has(key)){ inspectSel={kind:'beam',key:key,val:beams.get(key)}; refreshProps(); toast(beamKind(key)==='drop'?'Dropped beam':'Hidden beam'); return; }
  if(railMarks&&railMarks.has(key)){ inspectSel={kind:'railmark',key:key,mark:railMarks.get(key)}; refreshProps(); toast(railMarks.get(key)==='X'?'Rail / parapet off':railMarks.get(key)==='S'?'Sliding rail':'Fixed rail'); return; }
  if(LY.rail){ var a=key.split(':'), run=railRunByEdge(a[0],+a[1],+a[2]); if(run){ inspectSel={kind:'rail',key:run.key,gate:run.gate,n:run.n,edge:key}; refreshProps(); toast(run.gate?'Sliding rail':'Fixed railing'); return; } }
  if(walls.has(key)){ inspectSel={kind:'wall',key:key}; refreshProps(); toast('Wall'); return; }
  inspectSel={kind:'edge',key:key}; refreshProps();
}
function refreshProps(){
  var el=document.getElementById('propsBox'); if(!el)return;
  if(!inspectSel){ el.innerHTML='Tap a room, furniture, door, or window.'; return; }
  if(!window.__fpsBim) refreshFpsBim();
  var s=inspectSel, h='', bim=null;
  if(s.kind==='room'){ var rm={cells:s.cells,label:s.label,type:s.type,win:s.win}; var sx=0,sy=0; s.cells.forEach(function(cl){sx+=cl[0];sy+=cl[1];}); rm.cx=sx/s.cells.length; rm.cy=sy/s.cells.length;
    var di=roomDimInfo(rm); h='<b>Room</b><br>Name: '+esc(s.label)+'<br>Type: '+esc(s.type)+'<br>Cells: '+s.cells.length+'<br>Size: '+(di.dimStr||'? × ? (set via Size)')+'<br>Area: ≈ '+fmtAreaNum(di.area)+' '+areaUnit()+'<br>Facing: '+roomFacing(rm)+'<br>Windows: '+(s.win||0);
    var furnN=0; s.cells.forEach(function(cl){ if(furniture.has(cl[0]+':'+cl[1]))furnN++; }); h+='<br>Furniture: '+furnN;
    var rk=roomSizeKey(rm); bim=bimLookup('space', rk); }
  else if(s.kind==='furn'){ h='<b>Furniture</b><br>Type: '+esc((typeof FNAME!=='undefined'&&FNAME[s.t])?FNAME[s.t]:s.t)+'<br>Cell: ('+s.c+', '+s.r+')<br>Rotation: '+(s.rot*90)+'°'; var nt=notes.get(s.key); if(nt)h+='<br>Note: '+esc(nt);
    if(!viewOnly){ h+='<div class="bar" style="margin-top:6px;flex-wrap:wrap;gap:4px">'
      +'<button type="button" data-furnrot="1" title="Rotate 90°">⟳ Rotate</button>'
      +'<button type="button" data-furnmove="0,-1" title="Move up">↑</button>'
      +'<button type="button" data-furnmove="0,1" title="Move down">↓</button>'
      +'<button type="button" data-furnmove="-1,0" title="Move left">←</button>'
      +'<button type="button" data-furnmove="1,0" title="Move right">→</button>'
      +'<button type="button" data-furndup="1" title="Duplicate to a free neighbour cell">⧉ Copy</button>'
      +'<button type="button" data-furndel="1" title="Delete this item">🗑 Delete</button>'
      +'</div><div style="font-size:11px;color:var(--muted);margin-top:3px">Edit works the same in 2D and 3D.</div>'; }
    bim=bimLookup('furn', s.key); }
  else if(s.kind==='door'){ var a=s.key.split(':'), v=s.val||doors.get(s.key)||{};
    if(isCompoundEdge(s.key)){ var gk=doorGateKind(v,s.key); var gr=compoundGateRuns().filter(function(r){return r.keys[s.key];})[0];
      h='<b>Compound opening</b><br>Type: '+(gk==='wicket'?'Wicket (single swing)':gk==='swing'?'Swing pair':'Sliding gate (two leaves, centre split)')+'<br>'+(gr?gr.n+' cell run. ':'')+'Sliding leaves run along the inner face — not into the road.<br><button type="button" data-gate="slide">Sliding</button> <button type="button" data-gate="swing">Swing</button> <button type="button" data-gate="wicket">Wicket</button>'; }
    else { h='<b>'+doorCode(v,s.key)+'</b><br>ID: '+doorCode(v,s.key)+'<br>Edge: '+(a[0]==='h'?'horizontal':'vertical')+' @ col '+a[1]+', row '+a[2]+'<br>Swing: '+(v.s!=null?v.s:'—')+'<br>Compass: '+(edgeCompass(a[0],+a[1],+a[2])||'interior'); }
    bim=bimLookup('door', s.key); }
  else if(s.kind==='win'){ var a2=s.key.split(':'), wv=windows.get(s.key), wt=winType(wv), wtn=winKindName(wv);
    h='<b>'+winCode(s.key)+'</b><br>Type: '+wtn+' ('+wt+')'+(wt==='C'?' · upper hopper only':wt==='V'?' · hopper louvers':wt==='A'?' · tips out':wt==='S'?(winHasClere(wv)?' · slides + clerestory':' · slides'):wt==='F'?' · no open':'')+'<br>Proportion: '+winAspect(wv)+'<br>Grill: '+(winHasGrill(wv)?'on':'off')+' · Chajja: '+(winHasChajja(wv)?'on':'off')+' · Clerestory: '+(winHasClere(wv)?'on':'off')+'<br>C = top light only. Both = slider + top. Codes shows C in 3D.<br>Edge: '+(a2[0]==='h'?'horizontal':'vertical')+' @ col '+a2[1]+', row '+a2[2]+'<br>Compass: '+(edgeCompass(a2[0],+a2[1],+a2[2])||'interior')+'<br><button type="button" data-wint="S">S</button> <button type="button" data-wint="A">A</button> <button type="button" data-wint="V">V</button> <button type="button" data-wint="F">F</button> <button type="button" data-wint="C">C</button> <button type="button" data-winaspect="1">'+(winAspect(wv)==='vertical'?'Make wide':'Make vertical')+'</button><br><button type="button" data-winflag="grill">Toggle grill</button> <button type="button" data-winflag="chajja">Toggle chajja</button> <button type="button" data-winflag="clere">Toggle clerestory above</button>';
    bim=bimLookup('win', s.key); }
  else if(s.kind==='beam'){ var ab=s.key.split(':'), bk=beamKind(s.key);
    h='<b>'+(bk==='drop'?'Dropped beam':'Hidden beam')+'</b><br>Section: 9″ × 12″ (230 × 300 mm)<br>Edge: '+(ab[0]==='h'?'east–west · 12′2″ wall to wall on the 3BHK hall':'north–south')+' @ col '+ab[1]+', row '+ab[2]+
      '<br>'+(bk==='drop'?'5″ stays in the slab; 7″ drops below the soffit.':'All 12″ sits in the slab — no drop in the hall.')+
      '<br>Confirm steel with a structural engineer.<br><button type="button" data-bmtog="1">'+(bk==='drop'?'Make hidden (in slab)':'Make dropped (5″ in · 7″ below)')+'</button> <button type="button" data-bmdel="1">Remove beam</button>'; }
  else if(s.kind==='wall'){ var a3=s.key.split(':'); h='<b>Wall</b><br>Edge: '+(a3[0]==='h'?'horizontal':'vertical')+' @ col '+a3[1]+', row '+a3[2]+'<br>Length: '+fmtLen(ftPerCell)+' (1 cell)';
    if(isCompoundEdge(s.key)){ var tw2=isTallWall(s.key), halfBack=isStairHeadOuterEdge(s.key);
      h+='<br>On the plot line · Height: '+(halfBack?((SITE.compoundH||5)+' ft compound · stair backside is half'):(tw2?('full '+SLAB_FT+' ft (structural)'):((SITE.compoundH||5)+' ft compound')));
      if(halfBack){
        var porchK=porchEndEdgeForOuter(s.key)||porchEndEdgeFromCompound(s.key);
        h+='<br>This edge is the outer stair back. Above the landing the enclosure stays here; below it the wall sits on the porch end'+(porchK?' ('+porchK+')':'')+'.';
        h+='<br><button type="button" data-stairhalf="1">Half backside (tower here, below on porch end)</button>';
      } else {
        h+='<br>'+(tw2?'Carries the slab, so it is not hidden by the Cmpd layer.':'Raise it when the boundary doubles as a room or stair wall.');
        h+='<br><button type="button" data-tallwall="1">'+(tw2?'Back to compound height':'Raise to full height')+'</button>';
      } }
    bim=bimLookup('wall', s.key); }
  else if(s.kind==='terraceedge'){ var ae=s.key.split(':'),tv=resolvedTerracePlan().edges.get(s.key)||{};
    h='<b>Terrace-level edge</b><br>Edge: '+(ae[0]==='h'?'horizontal':'vertical')+' @ col '+ae[1]+', row '+ae[2]+
      '<br>Below slab (GF / porch): '+(tv.b?'yes — stops at the terrace floor, never the tower':'open')+
      '<br>Tower (above slab): '+(tv.a==='wall'?'7 ft wall':tv.a==='door'?'door':tv.a==='sliderH'?'wide sliding window':tv.a==='sliderV'?'vertical sliding window':'open')+
      (isStairHeadOuterEdge(s.key)||isStairBackBuildingEdge(s.key)?'<br>Half backside: wall below is the porch-end GF wall; the tower wall is on the outer/plot edge. 3D does not invent extra walls.':'')+
      '<br>Edit these in 2D — 3D is a straight extrude (below stops at the slab, above starts at the slab).<br><button type="button" data-tredit="1">Edit in 2D</button>'+
      (isStairHeadOuterEdge(s.key)||isStairBackBuildingEdge(s.key)||setbackStairOuterForInner(s.key)?' <button type="button" data-stairhalf="1">Apply half backside</button>':''); }
  else if(s.kind==='terracecell'){ h='<b>Terrace construction</b><br>Cell: ('+s.c+', '+s.r+')<br>Platform slab: '+(s.platform?'yes':'no')+'<br>Translucent canopy: '+(s.canopy?'yes':'no')+'<br><button type="button" data-tredit="1">Edit in 2D</button>'; }
  else if(s.kind==='rail'){ h='<b>Railing</b><br>'+(s.gate?'Sliding opening (two leaves, centre split)':'Fixed SS rail — 3 ft')+'<br>Run length: '+(s.n||1)+' cell(s)<br>Animate: Animate tool → click the RAIL badge.'; }
  else if(s.kind==='railmark'){ h='<b>Rail mark</b><br>'+(s.mark==='X'?'Suppressed — no floor rail and no roof parapet on this edge.':s.mark==='S'?'Sliding 3 ft SS rail.':'Fixed 3 ft SS rail.')+'<br>Use the Rail tool to cycle.'; }
  else if(s.kind==='stair'){
    var sr=(typeof stairDesignReport==='function')?stairDesignReport():null, sh=sr&&sr.shown, tg=sr&&sr.target;
    h='<b>Stairs · Blondel</b><br>Direction: '+(['N','E','S','W'][s.dir]||s.dir)+' · Landing: '+(s.land?'yes':'no');
    if(sr){
      h+='<br>Floor-to-floor: '+fmtLen(sr.riseFt)+' ('+fmtIn(sr.riseIn)+') — room stack 7 + 0.5 loft + 3. Headroom ≥ 6.7 ft (2.0 m).';
      h+='<br>Width: '+fmtIn(sr.widthIn)+' '+(sh.widthOk?'✓ ≥'+fmtIn(stairCode().minW):'✗ below '+fmtIn(stairCode().minW))+' · Going: '+fmtLen(sr.goingFt)+' · Landing: '+(sr.landingFt?fmtLen(sr.landingFt):'—');
      h+='<br>Now: '+sh.risers+' risers × '+fmtIn(sh.riserIn)+' '+(sh.riserOk?'✓':'✗ max '+fmtIn(stairCode().maxR))+' · '+sh.treads+' treads × '+fmtIn(sh.treadIn)+' '+(sh.treadOk?'✓ ≥'+fmtIn(stairCode().minT):'✗ min '+fmtIn(stairCode().minT))+' · code '+stairCode().id;
      h+='<br>Blondel 2R+T = '+fmtIn(sh.blondel)+' '+(sh.blondelOk?'✓ ':'· want ')+fmtIn(stairCode().bLo)+'–'+fmtIn(stairCode().bHi);
      if(sr.needPorchFt>0) h+='<br>Porch +'+fmtLen(sr.needPorchFt)+' going → '+tg.risers+' × '+fmtIn(tg.riserIn)+' · T '+fmtIn(tg.treadIn)+' · 2R+T '+fmtIn(tg.blondel);
    }
    var covered=!!(slabFill&&slabFill.has(s.key));
    h+='<br>Slab above: '+(covered?'covered (no well)':'open well');
    h+='<br><button type="button" data-slabfill="1">'+(covered?'Open the well again':'Cover with slab')+'</button>';
    h+='<br><button type="button" data-land="1">'+(s.land?'Clear landing':'Mark landing')+'</button>';
    if(sr&&sr.needPorchFt>0) h+=' <button type="button" data-blondel="1">Apply porch +3 ft (Blondel)</button>';
    h+='<br><button type="button" data-sst="1">GF</button> <button type="button" data-sst="2">G+1</button> <button type="button" data-sst="3">G+2</button> <button type="button" data-stclimb="1">Play climb</button>';
  }
  else if(s.kind==='sky'){ h='<b>Open to sky</b><br>Cell ('+s.c+', '+s.r+') — no slab. Stair wells open automatically; this is for courtyards and light wells.<br><button type="button" data-skyoff="1">Cover with slab</button>'; }
  else if(s.kind==='slabfill'){ h='<b>Slab cover</b><br>Cell ('+s.c+', '+s.r+') — roof slab forced on, so no stair well or sky opening here.<br>Watch headroom if a flight passes under this cell.<br><button type="button" data-slabfill="1">Remove cover (back to default)</button>'; }
  else if(s.kind==='tower'){ h='<b>Stair tower · '+esc(s.name||'Tower')+'</b><br>Cell ('+s.c+', '+s.r+') · Shaft '+s.n+' cell(s) · Mumty '+(s.mum&&s.mum.length?s.mum.join(', '):'none')+' · Entries '+(s.open?s.open.length:0)+'<br>Use the Tower tool to paint shaft, mumty, and entry openings. New tower adds another shaft.<br><button type="button" data-twact="edit">Edit</button> <button type="button" data-twact="mum">Toggle mumty</button> <button type="button" data-twact="del">Delete tower</button>'; }
  else if(s.kind==='cell'){ h='<b>Cell</b><br>('+s.c+', '+s.r+')'; }
  else h='<b>Selection</b><br>'+esc(JSON.stringify(s));
  if(bim) h+=bimPropsHtml(bim);
  else if(s.kind==='room'||s.kind==='door'||s.kind==='win'||s.kind==='wall'||s.kind==='furn') h+='<div style="margin-top:8px;color:var(--muted);font-size:11px">No BIM match yet — run Refresh BIM / edit then inspect again.</div>';
  el.innerHTML=h;
  if(viewOnly) el.querySelectorAll('button:not([data-stclimb])').forEach(function(b){ b.remove(); }); // read-only: no edit actions
  el.querySelectorAll('[data-gate]').forEach(function(b){ b.onclick=function(){ var d=doors.get(s.key); if(!d)return; pushHist(); d.gate=b.dataset.gate; inspectSel.val=d; invalidateRooms(); render(); toast('Gate: '+d.gate); }; });
  el.querySelectorAll('[data-furnrot]').forEach(function(b){ b.onclick=function(){ var v=furniture.get(s.key); if(!v)return; pushHist(); v.r=(v.r+1)%4; inspectSel.rot=v.r; render(); refreshProps(); toast('Rotated '+(v.r*90)+'°'); }; });
  el.querySelectorAll('[data-furnmove]').forEach(function(b){ b.onclick=function(){ var v=furniture.get(s.key); if(!v)return; var d=b.dataset.furnmove.split(',').map(Number), nc=s.c+d[0], nr=s.r+d[1]; if(nc<0||nc>=COLS||nr<0||nr>=ROWS){ toast('Edge of grid'); return; } var nk=nc+':'+nr; if(furniture.has(nk)){ toast('That cell is occupied'); return; } pushHist(); furniture.delete(s.key); furniture.set(nk,v); inspectSel.key=nk; inspectSel.c=nc; inspectSel.r=nr; render(); refreshProps(); }; });
  el.querySelectorAll('[data-furndup]').forEach(function(b){ b.onclick=function(){ var v=furniture.get(s.key); if(!v)return; var dirs=[[1,0],[0,1],[-1,0],[0,-1]], placed=null; for(var i=0;i<dirs.length;i++){ var nc=s.c+dirs[i][0], nr=s.r+dirs[i][1]; if(nc<0||nc>=COLS||nr<0||nr>=ROWS)continue; var nk=nc+':'+nr; if(!furniture.has(nk)){ placed=nk; break; } } if(!placed){ toast('No free neighbouring cell'); return; } pushHist(); furniture.set(placed,{t:v.t,r:v.r}); render(); toast('Duplicated'); }; });
  el.querySelectorAll('[data-furndel]').forEach(function(b){ b.onclick=function(){ if(!furniture.has(s.key))return; pushHist(); furniture.delete(s.key); inspectSel=null; render(); refreshProps(); toast('Deleted'); }; });
  el.querySelectorAll('[data-wint]').forEach(function(b){ b.onclick=function(){ pushHist(); var o=ensureWinObj(s.key); o.t=b.dataset.wint; if(o.t!=='S')delete o.aspect; refreshWinCodes(); inspectSel.val=windows.get(s.key); render(); toast('Window '+o.t); }; });
  el.querySelectorAll('[data-winaspect]').forEach(function(b){ b.onclick=function(){ pushHist(); var o=ensureWinObj(s.key); o.aspect=o.aspect==='vertical'?'wide':'vertical'; inspectSel.val=o; render(); toast(o.aspect==='vertical'?'Vertical window':'Wide window'); }; });
  el.querySelectorAll('[data-tredit]').forEach(function(b){ b.onclick=function(){ setMode('terrace'); toast('Terrace head editing enabled'); }; });
  el.querySelectorAll('[data-stairhalf]').forEach(function(b){ b.onclick=function(){ pushHist(); if(applyStairBackHalf(s.key)){ render(); refreshProps(); toast('Half backside — tower on the outer edge, wall below on the porch end'); } }; });
  el.querySelectorAll('[data-winflag]').forEach(function(b){ b.onclick=function(){ pushHist(); var o=ensureWinObj(s.key), f=b.dataset.winflag;
    if(f==='clere'){
      if(winType(o)==='C'){ windows.delete(s.key); inspectSel=null; render(); toast('Clerestory removed'); return; }
      o.clere=!winHasClere(o); inspectSel.val=o; render(); toast('Clerestory above '+(o.clere?'on':'off')); return;
    }
    var cur=f==='grill'?winHasGrill(o):winHasChajja(o); o[f]=!cur; inspectSel.val=o; render(); toast((f==='grill'?'Grill ':'Chajja ')+(o[f]?'on':'off')); }; });
  el.querySelectorAll('[data-land]').forEach(function(b){ b.onclick=function(){ if(!landings) landings=new Set(); pushHist(); if(landings.has(s.key)) landings.delete(s.key); else landings.add(s.key); inspectSel.land=landings.has(s.key); render(); toast(inspectSel.land?'Landing marked':'Landing cleared'); }; });
  el.querySelectorAll('[data-blondel]').forEach(function(b){ b.onclick=function(){ if(typeof applyBlondelPorch==='function'){ pushHist(); applyBlondelPorch(); } }; });
  el.querySelectorAll('[data-sst]').forEach(function(b){ b.onclick=function(){ setStairStoreys(+b.dataset.sst); }; });
  el.querySelectorAll('[data-stclimb]').forEach(function(b){ b.onclick=function(){ animStairClimb(); }; });
  el.querySelectorAll('[data-skyoff]').forEach(function(b){ b.onclick=function(){ if(!skyOpen)return; pushHist(); skyOpen.delete(s.key); inspectSel={kind:'cell',c:s.c,r:s.r}; invalidateRooms(); render(); toast('Slab covered'); }; });
  el.querySelectorAll('[data-bmtog]').forEach(function(b){ b.onclick=function(){
    if(!beams||!s.key)return; pushHist();
    var next=beamKind(s.key)==='drop'?'hide':'drop';
    beams.set(s.key, next); inspectSel.val=next; render(); refreshProps(); toast(next==='drop'?'Dropped beam':'Hidden beam');
  }; });
  el.querySelectorAll('[data-bmdel]').forEach(function(b){ b.onclick=function(){
    if(!beams||!s.key)return; pushHist(); beams.delete(s.key); inspectSel=null; render(); refreshProps(); toast('Beam removed');
  }; });
  el.querySelectorAll('[data-tallwall]').forEach(function(b){ b.onclick=function(){
    if(!tallWalls) tallWalls=new Set();
    pushHist();
    if(tallWalls.has(s.key)){ tallWalls.delete(s.key); toast('Back to '+(SITE.compoundH||5)+' ft compound wall'); }
    else { walls.add(s.key); tallWalls.add(s.key); toast('Full-height wall on the plot line'); }
    render(); refreshProps();
  }; });
  el.querySelectorAll('[data-slabfill]').forEach(function(b){ b.onclick=function(){
    if(!slabFill) slabFill=new Set();
    pushHist();
    if(slabFill.has(s.key)){ slabFill.delete(s.key); toast('Well open again'); }
    else { slabFill.add(s.key); skyOpen.delete(s.key); toast('Covered with slab'); }
    invalidateRooms(); render(); refreshProps();
  }; });
  el.querySelectorAll('[data-twact]').forEach(function(b){ b.onclick=function(){
    var act=b.getAttribute('data-twact'), tw=towerById(s.id);
    if(!tw) return;
    if(act==='edit'){ activeTower=tw.id; setMode('tower'); toast('Editing '+tw.n); return; }
    if(act==='mum'){ pushHist(); if(tw.m.has(s.key)) tw.m.delete(s.key); else { tw.c.add(s.key); tw.m.add(s.key); } inspectSel.mum=[...tw.m]; render(); refreshProps(); toast(tw.m.has(s.key)?'Mumty marked':'Mumty cleared'); return; }
    if(act==='del'){ pushHist(); activeTower=tw.id; deleteActiveTower(); inspectSel=null; render(); }
  }; });
}
function roomContents(rm){
  var set={}; rm.cells.forEach(function(cl){set[cl[0]+':'+cl[1]]=1;});
  var furn=[], dlist=[], wlist=[];
  furniture.forEach(function(v,k){ if(set[k])furn.push({k:k,v:v}); });
  function edgeTouchesRoom(key){ var a=key.split(':'),t=a[0],c=+a[1],r=+a[2];
    if(t==='h'){ if(r>0&&set[c+':'+(r-1)])return true; if(r<ROWS&&set[c+':'+r])return true; }
    else { if(c>0&&set[(c-1)+':'+r])return true; if(c<COLS&&set[c+':'+r])return true; } return false; }
  doors.forEach(function(v,k){ if(edgeTouchesRoom(k))dlist.push({k:k,v:v}); });
  windows.forEach(function(v,k){ if(edgeTouchesRoom(k))wlist.push({k:k,v:v}); });
  return {furn:furn,doors:dlist,wins:wlist};
}
function refreshTree(){
  var el=document.getElementById('treeBox'); if(!el)return;
  if(!window.__fpsBim) refreshFpsBim();
  var rooms=computeRooms().filter(function(rm){ return !!rm.label; }).slice().sort(function(a,b){ return (a.label||'').localeCompare(b.label||''); });
  var st=window.__fpsBimStats, h='';
  if(st){
    var bt=st.byType||{};
    h+='<div class="tree-sub" style="margin-bottom:6px">BIM · '+st.count+' objs · '+(bt.IfcSpace||0)+' spaces · '+(bt.IfcWall||0)+' walls · '+(bt.IfcDoor||0)+' doors</div>';
  }
  if(!rooms.length){ el.innerHTML=h+'<div style="color:var(--muted)">No labelled rooms yet.</div>'; return; }
  rooms.forEach(function(rm,i){ var rc=roomContents(rm); var name=rm.label||('Room '+(i+1));
    var active=isolateCells&&rm.cells.length===isolateCells.length&&rm.cells.every(function(cl,j){return isolateCells[j]&&isolateCells[j][0]===cl[0]&&isolateCells[j][1]===cl[1];});
    var space=bimLookup('space', roomSizeKey(rm));
    var bimTag=space?' · <span style="opacity:.75">BIM</span>':'';
    h+='<button type="button" class="tree-item'+(active?' on':'')+'" data-tree="'+i+'">'+esc(name)+' · '+fmtArea(roomAreaSq(rm))+bimTag+'</button>';
    var dmarks=rc.doors.map(function(d){return doorCode(d.v,d.k);}).join(' ');
    var wmarks=rc.wins.map(function(w){return winCode(w.k);}).join(' ');
    h+='<div class="tree-sub">'+(dmarks||'no doors')+' · '+(wmarks||'no windows')+' · '+rc.furn.length+' furniture'+(space?' · id …'+esc(space.id.slice(-8)):'')+'</div>'; });
  el.innerHTML=h;
  el.querySelectorAll('[data-tree]').forEach(function(b){ b.onclick=function(){ var rm=rooms[+b.dataset.tree]; if(!rm)return; lookAtRoom(rm); if(typeof setInspTab==='function') setInspTab('props'); toast('Looking at '+(rm.label||'room')); }; });
}
var highlightDraft=null;
function svgPtFromEvent(e){
  var svg=document.getElementById('svg'); if(!svg||!svg.createSVGPoint) return null;
  var pt=svg.createSVGPoint(); pt.x=e.clientX; pt.y=e.clientY;
  var m=svg.getScreenCTM(); if(!m) return null;
  var p=pt.matrixTransform(m.inverse());
  return [p.x, p.y];
}
function paintHighlightOverlay(pts){
  var svg=document.getElementById('svg'); if(!svg||!pts||pts.length<2) return;
  var ov=document.getElementById('hlOverlay');
  if(!ov){ ov=document.createElementNS('http://www.w3.org/2000/svg','path'); ov.setAttribute('id','hlOverlay'); ov.setAttribute('fill','none'); ov.setAttribute('stroke','#fdd835'); ov.setAttribute('stroke-width','16'); ov.setAttribute('stroke-linecap','round'); ov.setAttribute('stroke-linejoin','round'); ov.setAttribute('opacity','0.42'); ov.setAttribute('pointer-events','none'); svg.appendChild(ov); }
  ov.setAttribute('d', pts.map(function(pt,i){ return (i?'L':'M')+pt[0].toFixed(1)+','+pt[1].toFixed(1); }).join(' '));
}
function startHighlightStroke(e){
  var p=svgPtFromEvent(e); if(!p) return false;
  highlightDraft={pts:[p], view:isoView?'iso':'plan'};
  try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(_){}
  return true;
}
function moveHighlightStroke(e){
  if(!highlightDraft) return;
  var p=svgPtFromEvent(e); if(!p) return;
  var last=highlightDraft.pts[highlightDraft.pts.length-1];
  if(Math.hypot(p[0]-last[0],p[1]-last[1])<4) return;
  highlightDraft.pts.push(p);
  if(highlightDraft.pts.length>400) highlightDraft.pts=highlightDraft.pts.slice(-400);
  paintHighlightOverlay(highlightDraft.pts);
}
function endHighlightStroke(){
  if(!highlightDraft) return;
  var draft=highlightDraft; highlightDraft=null;
  var ov=document.getElementById('hlOverlay'); if(ov) ov.remove();
  if(!draft.pts||draft.pts.length<2) return;
  pushHist();
  var rec={id:markupId++, type:'highlight', pts:[], text:'', color:'#fdd835', view:draft.view};
  if(draft.view==='iso') rec.pts=draft.pts;
  else rec.pts=draft.pts.map(function(p){ return [(p[0]-GX)/CS,(p[1]-GY)/CS]; });
  markups.push(rec);
  render();
}
function doMarkupClick(c,r){
  if(markupTool==='highlight'){ toast('Click and drag the mouse to highlight'); return; }
  if(markupTool==='erase'){ // erase nearest by cell
    var hit=null, bd=1.2;
    markups.forEach(function(mk){ mk.pts.forEach(function(pt){ var d=Math.hypot(pt[0]-c,pt[1]-r); if(d<bd){bd=d;hit=mk;} }); });
    if(hit){ pushHist(); markups=markups.filter(function(x){return x.id!==hit.id;}); toast('Markup removed'); }
    else toast('Tap closer to a markup');
    return;
  }
  if(markupTool==='text'){ markupPendingCell=[c,r]; document.getElementById('mkinput').value=''; document.getElementById('mkmodal').classList.add('show'); setTimeout(function(){document.getElementById('mkinput').focus();},40); return; }
  markupDraft.push([c,r]);
  if(markupDraft.length>=2){ pushHist(); markups.push({id:markupId++, type:markupTool, pts:markupDraft.slice(), text:'', color:'#e65100'}); markupDraft=[]; toast(markupTool==='arrow'?'Arrow added':'Cloud added'); }
}
document.getElementById('mkSave').onclick=function(){ if(!markupPendingCell)return; var v=sanitizePlanText((document.getElementById('mkinput').value||'').trim(),200); if(!v){ toast('Enter text'); return; } pushHist(); markups.push({id:markupId++, type:'text', pts:[markupPendingCell.slice()], text:v, color:'#e65100'}); markupPendingCell=null; document.getElementById('mkmodal').classList.remove('show'); render(); toast('Text markup added'); };
document.getElementById('mkCancel').onclick=function(){ markupPendingCell=null; document.getElementById('mkmodal').classList.remove('show'); };
document.querySelectorAll('[data-mkind]').forEach(function(b){ b.onclick=function(){ measureKind=b.dataset.mkind; measurePts=[]; document.querySelectorAll('[data-mkind]').forEach(function(x){x.classList.toggle('on',x.dataset.mkind===measureKind);}); toast(measureKind==='dist'?'Distance: 2 taps':measureKind==='angle'?'Angle: 3 taps':'Area: 3+ taps, retap first to close'); render(); }; });
document.getElementById('mClear').onclick=function(){ measurePts=[]; measureSticky=null; render(); toast('Measure cleared'); };
document.querySelectorAll('[data-mktool]').forEach(function(b){ b.onclick=function(){ markupTool=b.dataset.mktool; markupDraft=[]; document.querySelectorAll('[data-mktool]').forEach(function(x){x.classList.toggle('on',x.dataset.mktool===markupTool);}); if(markupTool==='highlight') toast('Highlighter — click and drag the mouse (2D or 3D)'); render(); }; });
document.getElementById('mkClearAll').onclick=function(){ if(!markups.length){toast('No markups');return;} pushHist(); markups=[]; markupDraft=[]; render(); toast('All markups cleared'); };
document.querySelectorAll('[data-vomode]').forEach(function(b){ b.onclick=function(){ setMode(b.dataset.vomode); }; });
document.getElementById('voClearIso').onclick=function(){ isolateCells=null; render(); };
document.getElementById('btnClearIsolate').onclick=function(){ isolateCells=null; inspectSel=null; render(); };
document.getElementById('btnInspectMode').onclick=function(){ setMode('inspect'); };
function loadNamedViews(){ try{ return JSON.parse(localStorage.getItem(VIEWSKEY)||'[]'); }catch(e){ return []; } }
function saveNamedViews(list){ try{ localStorage.setItem(VIEWSKEY, JSON.stringify(list)); }catch(e){ toast('Could not save view'); } }
function refreshViewList(){
  var el=document.getElementById('viewlist'); if(!el)return;
  var list=loadNamedViews();
  if(!list.length){ el.innerHTML='<div style="font-size:11px;color:var(--muted)">No saved views yet.</div>'; return; }
  el.innerHTML=list.map(function(v,i){ return '<div class="viewrow"><span style="flex:1">'+esc(v.name)+'</span><button data-viewgo="'+i+'">Go</button><button data-viewdel="'+i+'">✕</button></div>'; }).join('');
  el.querySelectorAll('[data-viewgo]').forEach(function(b){ b.onclick=function(){ restoreNamedView(loadNamedViews()[+b.dataset.viewgo]); }; });
  el.querySelectorAll('[data-viewdel]').forEach(function(b){ b.onclick=function(){ var list=loadNamedViews(); list.splice(+b.dataset.viewdel,1); saveNamedViews(list); refreshViewList(); toast('View deleted'); }; });
}
function captureNamedView(name){
  return { name:name, zoom:zoom, layers:Object.assign({},LY), sunHour:sunHour, isoView:!!isoView, isoRot:isoRot, isoYaw:isoYaw, isoPitch:isoPitch, isoZoom:isoZoom, isoPanX:isoPanX, isoPanY:isoPanY, isoWallH:isoWallH, stairStoreys:stairStoreys, isolate:isolateCells?isolateCells.map(function(cl){return cl.slice();}):null };
}
function restoreNamedView(v){
  if(!v)return;
  zoom=v.zoom||1; applyZoom();
  if(v.layers){ Object.keys(LY).forEach(function(k){ if(v.layers[k]!=null) LY[k]=!!v.layers[k]; });
    Object.keys(LY).forEach(function(k){ var cb=document.getElementById('ly_'+k); if(cb)cb.checked=!!LY[k]; }); }
  if(v.sunHour!=null){ sunHour=v.sunHour; var sh=document.getElementById('sunhour'); if(sh)sh.value=sunHour; var sl=document.getElementById('sunlbl'); if(sl)sl.textContent=(sunHour<10?'0':'')+sunHour+':00'; }
  isoView=!!v.isoView; isoRot=v.isoRot||0; isoYaw=(v.isoYaw!=null)?v.isoYaw:(isoRot*Math.PI/2); isoPitch=(v.isoPitch!=null)?v.isoPitch:Math.PI/6;
  isoZoom=(v.isoZoom!=null)?v.isoZoom:1; isoPanX=(v.isoPanX!=null)?v.isoPanX:0; isoPanY=(v.isoPanY!=null)?v.isoPanY:0;
  if(v.isoWallH!=null)isoWallH=v.isoWallH;
  if(v.stairStoreys!=null) stairStoreys=Math.max(1,Math.min(3,v.stairStoreys|0||1));
  syncIsoChrome();
  syncStairStoreyBtns();
  var ih=document.getElementById('isoh'); if(ih&&v.isoWallH!=null)ih.value=isoWallH;
  isolateCells=v.isolate?v.isolate.map(function(cl){return cl.slice();}):null;
  render(); applyZoom(); toast('Restored view “'+v.name+'”');
}
document.getElementById('viewSave').onclick=function(){ var name=(document.getElementById('viewname').value||'').trim(); if(!name){toast('Enter a view name');return;} var list=loadNamedViews(); list=list.filter(function(v){return v.name!==name;}); list.push(captureNamedView(name)); saveNamedViews(list); document.getElementById('viewname').value=''; refreshViewList(); toast('View saved'); };

// ---- first-person walk (raycaster) ----
function fpBlocked(x,y){
  var c=Math.floor(x), r=Math.floor(y); if(c<0||c>=COLS||r<0||r>=ROWS)return true;
  // treat solid wall cells as blocked only via edges; free inside rooms
  return false;
}
function fpCrossesWall(x0,y0,x1,y1){
  var c0=Math.floor(x0), r0=Math.floor(y0), c1=Math.floor(x1), r1=Math.floor(y1);
  if(c0===c1&&r0===r1)return false;
  if(c1!==c0){ var ec=Math.max(c0,c1); var e=kV(ec,r0); if(walls.has(e)&&!doors.has(e))return true; if(windows.has(e))return true; }
  if(r1!==r0){ var er=Math.max(r0,r1); var e2=kH(c0,er); if(walls.has(e2)&&!doors.has(e2))return true; if(windows.has(e2))return true; }
  return false;
}
function fpTryMove(dx,dy){
  var nx=fpX+dx, ny=fpY+dy;
  if(nx<0.15||ny<0.15||nx>COLS-0.15||ny>ROWS-0.15)return;
  if(!fpCrossesWall(fpX,fpY,nx,fpY)) fpX=nx;
  if(!fpCrossesWall(fpX,fpY,fpX,ny)) fpY=ny;
}
function renderFirstPerson(){
  var W=920, H=640, fov=Math.PI*0.72, rays=160;
  var p=[]; p.push('<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="'+(finishVariant==='night'||LY.night?'#12151a':'#cfe4f5')+'"/>');
  p.push('<rect x="0" y="'+(H/2)+'" width="'+W+'" height="'+(H/2)+'" fill="'+(finishVariant==='warm'?'#d8c3a5':finishVariant==='clay'?'#cbb9a6':'#b8b0a4')+'"/>');
  for(var i=0;i<rays;i++){
    var ang=fpYaw - fov/2 + fov*(i+0.5)/rays;
    var dist=0, hit=null, step=0.04, maxD=18;
    var px=fpX, py=fpY;
    while(dist<maxD){
      px+=Math.cos(ang)*step; py+=Math.sin(ang)*step; dist+=step;
      var c=Math.floor(px), r=Math.floor(py);
      if(c<0||r<0||c>=COLS||r>=ROWS){ hit={kind:'out'}; break; }
      // check nearest edge crossed
      var fx=px-c, fy=py-r;
      if(fx<0.06){ var e=kV(c,r); if(doors.has(e)){hit={kind:'door',k:e};break;} if(windows.has(e)){hit={kind:'win',k:e,t:windows.get(e)};break;} if(walls.has(e)){hit={kind:'wall'};break;} if(LY.rail){ var rr=railRunByEdge('v',c,r); if(rr && !(rr.gate&&_railOpen(rr.key)>0.45)){hit={kind:'rail'};break;} } }
      if(fx>0.94){ var e2=kV(c+1,r); if(doors.has(e2)){hit={kind:'door',k:e2};break;} if(windows.has(e2)){hit={kind:'win',k:e2,t:windows.get(e2)};break;} if(walls.has(e2)){hit={kind:'wall'};break;} if(LY.rail){ var rr2=railRunByEdge('v',c+1,r); if(rr2 && !(rr2.gate&&_railOpen(rr2.key)>0.45)){hit={kind:'rail'};break;} } }
      if(fy<0.06){ var e3=kH(c,r); if(doors.has(e3)){hit={kind:'door',k:e3};break;} if(windows.has(e3)){hit={kind:'win',k:e3,t:windows.get(e3)};break;} if(walls.has(e3)){hit={kind:'wall'};break;} if(LY.rail){ var rr3=railRunByEdge('h',c,r); if(rr3 && !(rr3.gate&&_railOpen(rr3.key)>0.45)){hit={kind:'rail'};break;} } }
      if(fy>0.94){ var e4=kH(c,r+1); if(doors.has(e4)){hit={kind:'door',k:e4};break;} if(windows.has(e4)){hit={kind:'win',k:e4,t:windows.get(e4)};break;} if(walls.has(e4)){hit={kind:'wall'};break;} if(LY.rail){ var rr4=railRunByEdge('h',c,r+1); if(rr4 && !(rr4.gate&&_railOpen(rr4.key)>0.45)){hit={kind:'rail'};break;} } }
    }
    if(!hit)continue;
    var corr=dist*Math.cos(ang-fpYaw); if(corr<0.08)corr=0.08;
    var colH=Math.min(H*0.95,(H*0.85)/corr);
    var x=i*(W/rays), w=W/rays+0.6;
    var y=(H-colH)/2;
    var fill='#8a959b';
    if(hit.kind==='door') fill='#c62828';
    else if(hit.kind==='win') fill=(hit.t==='A'?'#26a69a':'#42a5f5');
    else if(hit.kind==='rail'){ fill='#546e7a'; colH=colH*0.32; y=H/2-colH*0.06; }
    else if(hit.kind==='out') fill='#90a4ae';
    var shade=Math.max(0.35, Math.min(1, 1.2/corr));
    p.push('<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+colH.toFixed(1)+'" fill="'+fill+'" opacity="'+shade.toFixed(2)+'"/>');
    if(hit.kind==='win'){ var wh=colH*0.45, wy=y+colH*0.28; p.push('<rect x="'+x.toFixed(1)+'" y="'+wy.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+wh.toFixed(1)+'" fill="#e3f2fd" opacity="0.55"/>'); }
  }
  // minimap
  var ms=6, mx=16, my=16;
  p.push('<rect x="'+mx+'" y="'+my+'" width="'+(COLS*ms+8)+'" height="'+(ROWS*ms+8)+'" rx="4" fill="rgba(0,0,0,.45)"/>');
  for(var rr=0;rr<ROWS;rr++)for(var cc=0;cc<COLS;cc++) p.push('<rect x="'+(mx+4+cc*ms)+'" y="'+(my+4+rr*ms)+'" width="'+ms+'" height="'+ms+'" fill="rgba(255,255,255,.08)"/>');
  walls.forEach(function(k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(t==='h') p.push('<line x1="'+(mx+4+c*ms)+'" y1="'+(my+4+r*ms)+'" x2="'+(mx+4+(c+1)*ms)+'" y2="'+(my+4+r*ms)+'" stroke="#fff" stroke-width="1"/>'); else p.push('<line x1="'+(mx+4+c*ms)+'" y1="'+(my+4+r*ms)+'" x2="'+(mx+4+c*ms)+'" y2="'+(my+4+(r+1)*ms)+'" stroke="#fff" stroke-width="1"/>'); });
  var ax=mx+4+fpX*ms, ay=my+4+fpY*ms;
  p.push('<circle cx="'+ax+'" cy="'+ay+'" r="3" fill="#ff5722"/>');
  p.push('<line x1="'+ax+'" y1="'+ay+'" x2="'+(ax+Math.cos(fpYaw)*10)+'" y2="'+(ay+Math.sin(fpYaw)*10)+'" stroke="#ffcc80" stroke-width="2"/>');
  p.push('<text x="16" y="'+(H-18)+'" font-size="12" fill="#263238" font-family="Arial">First-person · WASD / arrows move · Q/E or ←/→ turn · Esc exit</text>');
  var svg=document.getElementById('svg'); svg.setAttribute('viewBox','0 0 '+W+' '+H); svg.setAttribute('class','mode-edge'); svg.innerHTML=p.join('');
  document.getElementById('stat').textContent='FPS walk · cell '+fpX.toFixed(1)+','+fpY.toFixed(1);
  var bf=document.getElementById('btnFp'); if(bf)bf.classList.add('on');
}
function setFpView(on){
  fpView=!!on;
  if(!fpView&&typeof stopFlythrough==='function')stopFlythrough();
  if(fpView){ isoView=false;
    if(man){ fpX=man.c+0.5; fpY=man.r+0.5; } else { fpX=COLS/2; fpY=ROWS-1.2; }
    fpYaw=-Math.PI/2; toast('First-person walk — WASD move, Q/E turn'); }
  syncIsoChrome();
  var bf=document.getElementById('btnFp'); if(bf)bf.classList.toggle('on',fpView);
  render();
}
var _btnFp=document.getElementById('btnFp'); if(_btnFp)_btnFp.onclick=function(){ if(!isoView&&!fpView){ isoView=true; } setFpView(!fpView); syncIsoChrome(); };
window.addEventListener('keydown',function(e){
  if(!fpView)return; var tg=(e.target&&e.target.tagName||'').toLowerCase(); if(tg==='input'||tg==='textarea'||tg==='select')return;
  var sp=0.12; var k=e.key;
  if(k==='w'||k==='W'||k==='ArrowUp'){ e.preventDefault(); fpTryMove(Math.cos(fpYaw)*sp, Math.sin(fpYaw)*sp); render(); }
  else if(k==='s'||k==='S'||k==='ArrowDown'){ e.preventDefault(); fpTryMove(-Math.cos(fpYaw)*sp, -Math.sin(fpYaw)*sp); render(); }
  else if(k==='a'||k==='A'){ e.preventDefault(); fpTryMove(Math.cos(fpYaw-Math.PI/2)*sp, Math.sin(fpYaw-Math.PI/2)*sp); render(); }
  else if(k==='d'||k==='D'){ e.preventDefault(); fpTryMove(Math.cos(fpYaw+Math.PI/2)*sp, Math.sin(fpYaw+Math.PI/2)*sp); render(); }
  else if(k==='q'||k==='Q'||k==='ArrowLeft'){ e.preventDefault(); fpYaw-=0.09; render(); }
  else if(k==='e'||k==='E'||k==='ArrowRight'){ e.preventDefault(); fpYaw+=0.09; render(); }
  else if(k==='Escape'){ e.preventDefault(); setFpView(false); }
});

