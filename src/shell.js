/* Floor Plan Studio — shell. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- shell + theme wiring ----
(function initTheme(){
  var KEY='fps_theme_pref';
  var sel=document.getElementById('themeSel');
  var mq=window.matchMedia('(prefers-color-scheme: dark)');
  function systemTheme(){ return mq.matches?'dark':'light'; }
  function resolve(pref){
    if(pref==='light'||pref==='mint'||pref==='dark')return pref;
    return systemTheme();
  }
  function apply(pref, persist){
    if(pref!=='system'&&pref!=='light'&&pref!=='mint'&&pref!=='dark')pref='system';
    var resolved=resolve(pref);
    document.documentElement.setAttribute('data-theme', resolved);
    if(sel)sel.value=pref;
    document.querySelectorAll('#themeSeg [data-th]').forEach(function(b){ b.classList.toggle('on', b.dataset.th===resolved); });
    if(persist!==false){ try{ localStorage.setItem(KEY,pref); }catch(e){} }
  }
  var saved=null; try{ saved=localStorage.getItem(KEY); }catch(e){}
  if(saved!=='system'&&saved!=='light'&&saved!=='mint'&&saved!=='dark')saved='system';
  apply(saved, true);
  if(sel)sel.onchange=function(){ apply(sel.value); toast('Theme: '+sel.options[sel.selectedIndex].text); };
  document.querySelectorAll('#themeSeg [data-th]').forEach(function(b){ b.onclick=function(){ apply(b.dataset.th); toast('Theme: '+b.dataset.th); }; });
  function onSysChange(){ if(!sel||sel.value==='system') apply('system', false); }
  if(mq.addEventListener) mq.addEventListener('change', onSysChange);
  else if(mq.addListener) mq.addListener(onSysChange);
})();
document.querySelectorAll('.ab-btn[data-g]').forEach(function(b){ b.onclick=function(){
  var app=document.querySelector('.app'), g=b.dataset.g, inspG=g==='inspect'||g==='analyze'||g==='site';
  if(isCompact() && app.getAttribute('data-group')===g){
    if(inspG && !app.classList.contains('insp-closed')){ closeSheets(); return; }
    if(!inspG && !app.classList.contains('collapsed')){ closeSheets(); return; }
  }
  setChromeGroup(g);
}; });
document.getElementById('abToggle').onclick=function(){ document.querySelector('.app').classList.toggle('collapsed'); };
var CHROME_META={draw:['Draw','6 elements'],furnish:['Furnish','furniture'],annotate:['Annotate','markup'],inspect:['Inspect','tap to isolate'],analyze:['Analyze','scorecard'],site:['Site & areas','plot 84×39'],view:['View','2D · layers'],share:['Share & export','no login']};
var MODE_GROUP={wall:'draw',door:'draw',window:'draw',loft:'draw',stairs:'draw',tower:'draw',terrace:'draw',rail:'draw',sky:'draw',column:'draw',beam:'draw',erase:'draw',walk:'draw',animate:'draw',furniture:'furnish',electrical:'furnish',template:'furnish',library:'furnish',select:'furnish',label:'annotate',size:'annotate',measure:'annotate',markup:'annotate',note:'annotate',copy:'annotate',mirror:'annotate',inspect:'inspect'};
function isCompact(){ return window.matchMedia('(max-width:900px)').matches; }
var chromeReady=false;
function closeSheets(){ var app=document.querySelector('.app'); if(!app||!isCompact())return; app.classList.add('collapsed','insp-closed'); }
function openToolsSheet(){ var app=document.querySelector('.app'); if(!app)return; app.classList.remove('collapsed'); if(isCompact()) app.classList.add('insp-closed'); }
function openInspSheet(){ var app=document.querySelector('.app'); if(!app)return; app.classList.remove('insp-closed'); if(isCompact()) app.classList.add('collapsed'); }
function setChromeGroup(g){
  var app=document.querySelector('.app'); if(!app)return;
  app.setAttribute('data-group', g||'draw');
  document.querySelectorAll('.ab-btn[data-g]').forEach(function(x){ x.classList.toggle('on', x.dataset.g===g); });
  var meta=CHROME_META[g]||[g,''];
  var st=document.getElementById('sideTitle'); if(st)st.textContent=meta[0];
  var sc=document.getElementById('sideCount'); if(sc)sc.textContent=meta[1];
  if(g==='inspect') setInspTab('props');
  if(g==='analyze') setInspTab('analyze');
  if(g==='site') setInspTab('areas');
  if(chromeReady && isCompact() && g!=='inspect' && g!=='analyze' && g!=='site') openToolsSheet();
}
function setInspTab(t){
  var app=document.querySelector('.app'); if(!app)return;
  app.setAttribute('data-tab', t||'areas');
  app.classList.remove('insp-closed');
  if(chromeReady && isCompact()) app.classList.add('collapsed');
  document.querySelectorAll('.insp-tab').forEach(function(x){ x.classList.toggle('on', x.dataset.t===t); });
  if(t==='analyze'){ var d=document.getElementById('sec-analyze'); if(d)d.open=true; }
  if(t==='props'){ var d2=document.getElementById('sec-inspect'); if(d2)d2.open=true; }
  if(t==='areas'){ document.querySelectorAll('.pane-areas details').forEach(function(d3){ d3.open=true; }); }
}
function layoutCanvasChrome(){
  var ch=document.getElementById('canvasChrome');
  var pr=document.querySelector('.panel-right');
  if(!ch||!pr) return;
  var fill=pr.classList.contains('fill-canvas');
  var apply=function(){
    if(fill){ pr.style.setProperty('--chrome-pad','0px'); return; }
    var h=Math.ceil(ch.getBoundingClientRect().height||0);
    pr.style.setProperty('--chrome-pad', Math.max(48, h+16)+'px');
  };
  apply();
  if(typeof requestAnimationFrame==='function') requestAnimationFrame(apply);
}
function syncIsoChrome(){
  var app=document.querySelector('.app');
  if(app) app.classList.toggle('iso-on', !!isoView);
  var bi=document.getElementById('btniso'); if(bi)bi.classList.toggle('on', !!isoView);
  var vb=document.querySelector('.viewbar'); if(vb){ vb.classList.toggle('isoon', !!isoView); if(!isoView) vb.classList.remove('layers-open'); }
  var b2=document.getElementById('btn2d'); if(b2)b2.classList.toggle('on', !isoView && !fpView);
  var b3=document.getElementById('btn3d'); if(b3)b3.classList.toggle('on', !!isoView);
  var bl=document.getElementById('btnLayers'); if(bl) bl.classList.toggle('on', !!(vb&&vb.classList.contains('layers-open')));
  if(typeof applyZoom==='function') applyZoom();
  layoutCanvasChrome();
}
(function(){
  var ch=document.getElementById('canvasChrome');
  if(ch && typeof ResizeObserver==='function'){
    new ResizeObserver(function(){ layoutCanvasChrome(); }).observe(ch);
  }
  var pr=document.querySelector('.panel-right');
  if(pr && typeof ResizeObserver==='function'){
    var _isoRsT=null;
    new ResizeObserver(function(){
      if(!isoView) return;
      if(_isoRsT) cancelAnimationFrame(_isoRsT);
      _isoRsT=requestAnimationFrame(function(){ _isoRsT=null; if(isoView) render(); });
    }).observe(pr);
  }
  window.addEventListener('resize', function(){ layoutCanvasChrome(); if(isoView) render(); });
})();
document.querySelectorAll('.insp-tab').forEach(function(b){ b.onclick=function(){ setInspTab(b.dataset.t); }; });
var _btnOpenAreas=document.getElementById('btnOpenAreas'); if(_btnOpenAreas)_btnOpenAreas.onclick=function(){ setChromeGroup('site'); setInspTab('areas'); };
var _btnInsp=document.getElementById('btnInsp'); if(_btnInsp)_btnInsp.onclick=function(){
  var app=document.querySelector('.app'); var opening=app.classList.contains('insp-closed');
  app.classList.toggle('insp-closed');
  if(isCompact() && opening) app.classList.add('collapsed');
};
var _btnLayers=document.getElementById('btnLayers'); if(_btnLayers)_btnLayers.onclick=function(){
  var vb=document.querySelector('.viewbar'); if(!vb) return;
  vb.classList.toggle('layers-open');
  _btnLayers.classList.toggle('on', vb.classList.contains('layers-open'));
};
var _sheetDim=document.getElementById('sheetDim'); if(_sheetDim)_sheetDim.onclick=closeSheets;
var _btn2d=document.getElementById('btn2d'); if(_btn2d)_btn2d.onclick=function(){ if(fpView) setFpView(false); if(isoView) document.getElementById('btniso').click(); else syncIsoChrome(); };
var _btn3d=document.getElementById('btn3d'); if(_btn3d)_btn3d.onclick=function(){ if(fpView) setFpView(false); if(!isoView) document.getElementById('btniso').click(); else syncIsoChrome(); };
function updateShell(){ var m=document.getElementById('sbmode'); if(m)m.textContent=mode.charAt(0).toUpperCase()+mode.slice(1); var v=document.getElementById('sbver'); if(v)v.textContent='v16 · door faces '+mainFace; var t=document.getElementById('tbtitle'); if(t)t.innerHTML=esc(projectName||'My Home Plan')+' · <b>Duplex 3BHK + 1BHK</b> · plot 84′×39′'; }
var wspd=document.getElementById('walkspd'); if(wspd)wspd.onchange=function(){ walkSpeed=parseFloat(wspd.value)||1; };
// ---- room templates ----
var TEMPLATES={ bedroom:[[0,0,'wardrobe',0],[1,0,'bed',0],[0,1,'light',0]], bathroom:[[0,0,'wc',0],[1,0,'basin',0],[1,1,'shower',0]], kitchen:[[0,0,'counter',0],[1,0,'stove',0],[2,0,'sink',0],[3,0,'fridge',0]], living:[[0,0,'sofa',0],[1,0,'table',0],[2,0,'tv',2],[1,1,'rug',0],[0,1,'fan',0]], study:[[0,0,'desk',0],[1,0,'chair',0],[0,1,'shelf',0],[1,1,'light',0]], porch:[[0,0,'swing',0],[1,0,'plant',0],[2,0,'chair',1]], porchbath:[[0,0,'wc',0],[0,1,'basin',0],[0,2,'tub',0]], dining:[[0,0,'dining',0],[1,0,'chair',1],[0,1,'chair',0]] };
var PNG_SCALE=3;
var selectedTemplate='bedroom';
function stampTemplate(c,r){ var rooms=computeRooms(); var rm=findRoom(rooms,c,r); if(!rm)return;
  var mc=Math.min.apply(null,rm.cells.map(function(x){return x[0];})), mr=Math.min.apply(null,rm.cells.map(function(x){return x[1];}));
  var cs={}; rm.cells.forEach(function(x){cs[x[0]+':'+x[1]]=1;}); pushHist(); var n=0;
  (TEMPLATES[selectedTemplate]||[]).forEach(function(it){ var nk=(mc+it[0])+':'+(mr+it[1]); if(cs[nk]){ furniture.set(nk,{t:it[2],r:it[3]}); n++; } });
  toast('Stamped '+selectedTemplate+' ('+n+' items)'); }
document.querySelectorAll('[data-tpl]').forEach(function(b){ b.onclick=function(){ selectedTemplate=b.dataset.tpl; document.querySelectorAll('[data-tpl]').forEach(function(x){ x.classList.toggle('on',x.dataset.tpl===selectedTemplate); }); }; });
function seedFurnLayout(force){
  function isElec(t){ return typeof ELEC_TYPES!=='undefined'&&ELEC_TYPES[t]; }
  var has=false; furniture.forEach(function(v){ if(!isElec(v.t)) has=true; });
  if(has&&!force) return 0;
  if(force){ var drop=[]; furniture.forEach(function(v,k){ if(!isElec(v.t)) drop.push(k); }); drop.forEach(function(k){ furniture.delete(k); }); }
  function stampRoom(rm, tpl){
    if(!rm||!rm.cells||!rm.cells.length) return 0;
    var mc=Math.min.apply(null,rm.cells.map(function(x){return x[0];})), mr=Math.min.apply(null,rm.cells.map(function(x){return x[1];}));
    var cs={}; rm.cells.forEach(function(x){cs[x[0]+':'+x[1]]=1;});
    var n=0; (tpl||[]).forEach(function(it){ var nk=(mc+it[0])+':'+(mr+it[1]); if(cs[nk]&&!furniture.has(nk)){ furniture.set(nk,{t:it[2],r:it[3]}); n++; } });
    return n;
  }
  var n=0;
  computeRooms().forEach(function(rm){
    var L=rm.label||'';
    if(!L||/^(Compound|Front yard|Main Gate)$/i.test(L)) return;
    if(/porch\s*bath/i.test(L)) n+=stampRoom(rm, TEMPLATES.porchbath);
    else if(/porch/i.test(L)) n+=stampRoom(rm, TEMPLATES.porch);
    else if(/bath|wc|toilet/i.test(L)) n+=stampRoom(rm, TEMPLATES.bathroom);
    else if(/kit/i.test(L)) n+=stampRoom(rm, TEMPLATES.kitchen);
    else if(/dining/i.test(L)) n+=stampRoom(rm, TEMPLATES.dining);
    else if(/R\d|Bed|Guest/i.test(L)) n+=stampRoom(rm, TEMPLATES.bedroom);
    else if(/study/i.test(L)) n+=stampRoom(rm, TEMPLATES.study);
    else if(/hall|living/i.test(L)) n+=stampRoom(rm, TEMPLATES.living);
  });
  return n;
}
// ---- drag-to-draw ----
function paintEdge(m,key){ if(m==='wall'){walls.add(key);} else if(m==='door'){ if(!walls.has(key))walls.add(key); windows.delete(key); if(!doors.has(key)){ doors.set(key,{s:0,id:dId++}); if(openingCrowded(key)) toast('Door next to another opening — leave a stud if you can'); } } else if(m==='window'){ if(!walls.has(key))walls.add(key); doors.delete(key); if(!windows.has(key)){ if(winPlaceType==='SC') windows.set(key,{t:'S',clere:true}); else if(winPlaceType==='SV')windows.set(key,{t:'S',aspect:'vertical'}); else windows.set(key,winPlaceType||'S'); if(openingCrowded(key)) toast('Window next to another opening — leave a stud if you can'); } } else if(m==='rail'){ if(!railMarks)railMarks=new Map(); if(!railMarks.has(key)) railMarks.set(key, walls.has(key)?'X':'F'); } else if(m==='terrace'){ applyTerraceBrush(key, true); } else if(m==='beam'){ beams.set(key, beamBrush); } else if(m==='erase'){ if(doors.has(key))doors.delete(key); else if(windows.has(key))windows.delete(key); else if(railMarks&&railMarks.has(key))railMarks.delete(key); else if(beams&&beams.has(key))beams.delete(key); else { walls.delete(key); if(tallWalls)tallWalls.delete(key); } } }
function paintCell(m,c,r){ if(m==='loft'){lofts.add(c+':'+r);} else if(m==='stairs'){ if(!stairs.has(c+':'+r))stairs.set(c+':'+r,0); } else if(m==='tower'){ var t=ensureActiveTower(), k=c+':'+r; if(towerBrush==='erase'){ t.c.delete(k); t.m.delete(k); } else if(towerBrush==='mumty'){ t.c.add(k); t.m.add(k); } else if(towerBrush!=='entry') t.c.add(k); } else if(m==='terrace'){ var tp=ensureTerraceAuthored(),tk=c+':'+r; if(terraceBrush==='platform'){if(!(slabFill&&slabFill.has(tk)))tp.platform.add(tk);} else if(terraceBrush==='canopy')tp.canopy.add(tk); else if(terraceBrush==='erase'){tp.platform.delete(tk);tp.canopy.delete(tk);} } else if(m==='sky'){ if(!skyOpen)skyOpen=new Set(); if(!slabFill)slabFill=new Set(); var skk=c+':'+r; if(stairWellKeys()[skk]) slabFill.add(skk); else skyOpen.add(skk); } else if(m==='column'){ var ck=c+':'+r; if(!(furniture.has(ck)&&furniture.get(ck).t==='column')) furniture.set(ck,{t:'column',r:0}); } else if(m==='electrical'){ if(selectedElec==='eraser'){ if(furniture.has(c+':'+r)&&ELEC_TYPES[furniture.get(c+':'+r).t])furniture.delete(c+':'+r); } else furniture.set(c+':'+r,{t:selectedElec,r:0}); } else if(m==='furniture'){ if(selectedFurn==='eraser')furniture.delete(c+':'+r); else furniture.set(c+':'+r,{t:selectedFurn,r:furnWallSnap?nearestWallRot(c,r):0}); } }
var PEDGE={wall:1,door:1,window:1,rail:1,erase:1,tower:1,terrace:1,beam:1}, PCELL={loft:1,stairs:1,tower:1,terrace:1,sky:1,column:1,furniture:1,electrical:1};
var dragging=false, dragMoved=false, dragKeys={}, justDragged=false;
(function(){ var sv=document.getElementById('svg');
  var downX=0, downY=0;
  sv.addEventListener('pointerdown',function(e){
    justDragged=false; downX=e.clientX; downY=e.clientY;
    if(!viewOnly && mode==='markup' && markupTool==='highlight'){ e.preventDefault(); startHighlightStroke(e); return; }
    if(viewOnly||isoView||mode==='animate')return; var el=e.target.closest&&e.target.closest('.edgehot,.cellhot'); if(!el)return; var isE=el.classList.contains('edgehot'); if((isE&&PEDGE[mode])||(!isE&&PCELL[mode])){ dragging=true; dragMoved=false; dragKeys={}; } });
  sv.addEventListener('pointermove',function(e){
    if(highlightDraft){ moveHighlightStroke(e); return; }
    if(!dragging)return; if(!dragMoved && Math.hypot(e.clientX-downX,e.clientY-downY)<6)return; var el=document.elementFromPoint(e.clientX,e.clientY); el=el&&el.closest?el.closest('.edgehot,.cellhot'):null; if(!el)return; var isE=el.classList.contains('edgehot');
    if(isE){ var key=el.dataset.e; if(dragKeys[key])return; dragKeys[key]=1; if(!dragMoved){dragMoved=true;pushHist();} paintEdge(mode,key); render(); }
    else { var ck=el.dataset.cell, a=ck.split(':'); if(+a[0]<0||+a[0]>=COLS||+a[1]<0||+a[1]>=ROWS)return; if(dragKeys[ck])return; dragKeys[ck]=1; if(!dragMoved){dragMoved=true;pushHist();} paintCell(mode,+a[0],+a[1]); render(); } });
  window.addEventListener('pointercancel',function(){ if(highlightDraft) endHighlightStroke(); dragging=false; });
  window.addEventListener('pointerup',function(){
    if(highlightDraft) endHighlightStroke();
    if(dragging&&dragMoved){ justDragged=true; if(mode==='wall'){ var n=cleanWalls(); if(n) toast('Joined '+n+' wall gap'+(n>1?'s':'')); } } dragging=false; });
})();
// ---- dialogs: Escape cancels, Enter confirms, shortcuts behind them are blocked ----
window.addEventListener('keydown',function(e){
  var m=document.querySelector('.modal.show'); if(!m)return;
  e.stopPropagation();
  var tg=(e.target&&e.target.tagName||'').toLowerCase();
  if(e.key==='Escape'){ e.preventDefault(); var no=m.querySelector('[id$="Cancel"]'); if(no)no.click(); else m.classList.remove('show'); }
  else if(e.key==='Enter'&&tg==='input'){ e.preventDefault(); var ok=m.querySelector('.row button.on'); if(ok)ok.click(); }
  else if(e.key==='Tab'){ var f=[...m.querySelectorAll('input,textarea,select,button')].filter(function(x){return x.offsetParent&&!x.disabled;}); if(!f.length)return;
    var i=f.indexOf(document.activeElement), n=e.shiftKey?(i<=0?f.length-1:i-1):(i<0||i===f.length-1?0:i+1); e.preventDefault(); f[n].focus(); }
},true);
// ---- keyboard shortcuts ----
window.addEventListener('keydown',function(e){ var tg=(e.target&&e.target.tagName||'').toLowerCase(); if(tg==='input'||tg==='textarea'||tg==='select')return;
  if(e.key==='Escape'){ var ero=document.getElementById('elecRoomOverlay'); if(ero&&ero.classList.contains('show')){ closeElecRooms(); return; } document.getElementById('modal').classList.remove('show'); document.getElementById('smodal').classList.remove('show'); var mkmod=document.getElementById('mkmodal'); if(mkmod)mkmod.classList.remove('show'); var renm=document.getElementById('renmodal'); if(renm)renm.classList.remove('show'); if(document.getElementById('cmdpal').classList.contains('show')){closeCmdPal();return;} if(isCompact()){ var _ap=document.querySelector('.app'); if(!_ap.classList.contains('collapsed')||!_ap.classList.contains('insp-closed')){ closeSheets(); return; } } measurePts=[]; markupDraft=[]; markupPendingCell=null; if(fpView){setFpView(false);return;} if(isolateCells){isolateCells=null;render();return;} if(compareGhost||window._compareAPlan){ clearCompare(); return; } if(document.querySelector('.app.max')){ setFocusCanvas(false); return; } if(isoView){isoView=false;syncIsoChrome();render();} else render(); return; }
  if(fpView||window._compareAPlan) return; // first-person has its own keys; split compare pauses editing
  if(viewOnly){ if(e.key==='/'||e.key==='?'){ runAnalyze(); } if((e.key||'').toLowerCase()==='i')setMode('inspect'); if((e.key||'').toLowerCase()==='m')setMode('measure'); return; }
  if((e.ctrlKey||e.metaKey)&&(e.key==='z'||e.key==='Z')){ e.preventDefault(); if(e.shiftKey){ if(redoStack.length){history.push(snap());restore(redoStack.pop());render();} } else { if(history.length){redoStack.push(snap());restore(history.pop());render();} } return; }
  if((e.ctrlKey||e.metaKey)&&(e.key==='y'||e.key==='Y')){ e.preventDefault(); if(redoStack.length){history.push(snap());restore(redoStack.pop());render();} return; }
  if((e.ctrlKey||e.metaKey)&&(e.key==='d'||e.key==='D')&&mode==='select'&&selectedKeys.size){ e.preventDefault(); duplicateSelection(); return; }
  if(e.ctrlKey||e.metaKey)return;
  if(mode==='select'&&selectedKeys.size){ var sm={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]; if(sm){e.preventDefault();moveSelection(sm[0],sm[1]);return;} if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();deleteSelection();return;} if(e.key==='r'||e.key==='R'){e.preventDefault();rotateSelection();return;} }
  var km={w:'wall',d:'door',n:'window',o:'loft',s:'stairs',g:'rail',q:'sky',p:'column',r:'label',e:'erase',k:'walk',f:'furniture',y:'electrical',a:'animate',m:'measure',i:'inspect',b:'markup',c:'copy',z:'size',t:'template',l:'library',x:'select'}; var key=(e.key||'').toLowerCase();
  if(km[key])setMode(km[key]); else if(key==='3')document.getElementById('btniso').click(); else if(key==='u'){ if(history.length){redoStack.push(snap());restore(history.pop());render();} } else if(key==='/'||key==='?'){ runAnalyze(); } });
// ---- mirror a room ----
function mirrorRoom(c,r){ var rooms=computeRooms(); var rm=findRoom(rooms,c,r); if(!rm)return;
  var mc=Math.min.apply(null,rm.cells.map(function(x){return x[0];})), Mc=Math.max.apply(null,rm.cells.map(function(x){return x[0];}));
  var cs={}; rm.cells.forEach(function(x){cs[x[0]+':'+x[1]]=1;}); pushHist();
  var items=[]; furniture.forEach(function(v,k){ var a=k.split(':'),fc=+a[0],fr=+a[1]; if(cs[fc+':'+fr])items.push([fc,fr,v]); });
  items.forEach(function(it){ furniture.delete(it[0]+':'+it[1]); });
  items.forEach(function(it){ var nc=mc+Mc-it[0], nr=it[1], nrot=it[2].r; if(nrot===1)nrot=3; else if(nrot===3)nrot=1; if(cs[nc+':'+nr])furniture.set(nc+':'+nr,{t:it[2].t,r:nrot}); });
  toast('Mirrored room'); }
// ---- note pins ----
function openNote(c,r){ noteCell=c+':'+r; document.getElementById('ninput').value=notes.get(noteCell)||''; document.getElementById('nmodal').classList.add('show'); setTimeout(function(){document.getElementById('ninput').focus();},50); }
function closeNote(){ document.getElementById('nmodal').classList.remove('show'); noteCell=null; }
document.getElementById('nSave').onclick=function(){ if(!noteCell)return; pushHist(); var v=sanitizePlanText(document.getElementById('ninput').value.trim(),500); if(v)notes.set(noteCell,v); else notes.delete(noteCell); closeNote(); render(); };
document.getElementById('nDel').onclick=function(){ if(!noteCell)return; pushHist(); notes.delete(noteCell); closeNote(); render(); };
document.getElementById('nCancel').onclick=closeNote;
// ---- panels: orientation + area ----
function updateOrient(){ var el=document.getElementById('orient'); if(!el)return; var rooms=computeRooms().filter(function(r){return r.label;});
  var h='<div style="font-size:11px;margin-bottom:4px;">Main door faces <b>'+mainFace+'</b></div><table style="width:100%;border-collapse:collapse;font-size:11px"><tr style="text-align:left"><th>Room</th><th>Faces</th></tr>';
  rooms.forEach(function(rm){ h+='<tr><td>'+esc(rm.label)+'</td><td>'+esc(roomFacing(rm))+'</td></tr>'; }); h+='</table>'; el.innerHTML=h; }
function updateArea(){ var el=document.getElementById('area'); if(!el)return; var rooms=computeRooms(); var zt={private:0,public:0,wet:0,service:0,other:0}, bldg=0, porchA=0, yardA=0;
  rooms.forEach(function(rm){ var a=roomAreaSq(rm);
    if(isPorchRoom(rm)){ porchA+=a; return; }
    if(isYardRoom(rm)){ yardA+=a; return; }
    bldg+=a; zt[zoneOf(rm.type)]+=a; });
  function pct(v){ return bldg?Math.round(v/bldg*100):0; }
  var cov=SITE.plotL*SITE.plotW?Math.round(((SITE.bldgL*SITE.bldgW)/(SITE.plotL*SITE.plotW))*100):0;
  el.innerHTML='<div class="acard hero"><div class="k">Building floor</div><div class="v">'+fmtAreaNum(bldg)+'<small>'+areaUnit()+'</small></div><div class="n">'+fmtFtIn(SITE.bldgW)+' × '+fmtFtIn(SITE.bldgL)+' footprint · 3BHK + 1BHK</div></div>'
    +'<div class="acard porch"><div class="k">Porch <span style="color:#7fae5e">(separate)</span></div><div class="v">'+fmtAreaNum(porchA)+'<small>'+areaUnit()+'</small></div><div class="n">Its own space with sliding rail — not part of the compound.</div></div>'
    +'<div class="acard yard"><div class="k">Compound / yard</div><div class="v">'+fmtAreaNum(yardA)+'<small>'+areaUnit()+'</small></div><div class="n">Open plot inside the compound wall, excluding porch.</div></div>'
    +'<div class="subhead">By use (building)</div>'
    +'<div class="prow"><span class="lbl">Private (bedrooms)</span><span class="mono">'+fmtAreaNum(zt.private)+' '+areaUnit()+'</span></div>'
    +'<div class="prow"><span class="lbl">Public (halls, dining)</span><span class="mono">'+fmtAreaNum(zt.public)+' '+areaUnit()+'</span></div>'
    +'<div class="prow"><span class="lbl">Wet (bath, WC, kitchen)</span><span class="mono">'+fmtAreaNum(zt.wet)+' '+areaUnit()+'</span></div>'
    +'<div class="prow"><span class="lbl">Service &amp; circulation</span><span class="mono">'+fmtAreaNum(zt.service)+' '+areaUnit()+' · ~'+pct(zt.service)+'%</span></div>'
    +'<div class="subhead">Plot</div>'
    +'<div class="prow"><span class="lbl">Legal plot</span><span class="mono">'+fmtLen(SITE.plotL)+' × '+fmtLen(SITE.plotW)+' · '+fmtArea(SITE.plotL*SITE.plotW)+'</span></div>'
    +'<div class="prow"><span class="lbl">Ground coverage</span><span class="mono">'+cov+'%</span></div>'; }
// ---- named versions + compare ----
var VPREFIX='fps_named_';
function versionNames(){ var names=[]; try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf(VPREFIX)===0)names.push(k.slice(VPREFIX.length)); } }catch(e){} return names.sort(); }
function parseSnapObj(s){
  var parsed=extractPlanJson(s); if(!parsed.ok) throw new Error(parsed.err);
  var n=normalizePlanObject(parsed.obj); if(!n) throw new Error('not a plan');
  return { walls:new Set(n.w), doors:new Map(n.d), windows:new Map(n.win), lofts:new Set(n.lo), stairs:new Map(n.st), furniture:new Map(n.fn), labels:new Map(n.lab), face:n.face, pn:n.pn };
}
function livePlanObj(){ return { walls:walls, doors:doors, windows:windows, lofts:lofts, stairs:stairs, furniture:furniture, labels:labels, face:mainFace, pn:projectName }; }
function resolveCompareSide(val){ if(val==='__current__'||!val) return { name:'Current', plan:livePlanObj() };
  try{ var s=localStorage.getItem(VPREFIX+val); if(!s)return null; return { name:val, plan:parseSnapObj(s) }; }catch(e){ return null; } }
function setDiff(a,b){ // counts: in a not b = removed from B perspective when A=current B=ghost... we report "vs B": + in current not in B, - in B not in current
  var onlyA=0, onlyB=0; a.forEach(function(k){ if(!b.has(k))onlyA++; }); b.forEach(function(k){ if(!a.has(k))onlyB++; }); return {plus:onlyA, minus:onlyB}; }
function setDiffKeys(a,b){ var plus=[], minus=[]; a.forEach(function(k){ if(!b.has(k))plus.push(k); }); b.forEach(function(k){ if(!a.has(k))minus.push(k); }); return {plus:plus, minus:minus}; }
function mapDiffFurn(a,b){ var moved=0, changed=0, plus=0, minus=0;
  a.forEach(function(v,k){ if(!b.has(k))plus++; else { var o=b.get(k); if(o.t!==v.t||o.r!==v.r)changed++; } });
  b.forEach(function(v,k){ if(!a.has(k))minus++; });
  // approximate moves: same type elsewhere
  return {plus:plus, minus:minus, changed:changed}; }
function buildDiffSummary(A, B, nameA, nameB){
  var w=setDiff(A.walls,B.walls), d=setDiff(new Set(A.doors.keys()), new Set(B.doors.keys())), win=setDiff(new Set(A.windows.keys()), new Set(B.windows.keys()));
  var fn=mapDiffFurn(A.furniture,B.furniture), lab=setDiff(new Set(A.labels.keys()), new Set(B.labels.keys()));
  var loft=setDiff(A.lofts,B.lofts);
  var lines=[];
  function line(label, o){ if(!o.plus&&!o.minus&&!o.changed)return; var s=label+': '; if(o.plus)s+='<span class="add">+'+o.plus+'</span> '; if(o.minus)s+='<span class="del">−'+o.minus+'</span> '; if(o.changed)s+='<span class="chg">~'+o.changed+'</span> '; lines.push(s); }
  lines.push('<div style="margin-bottom:4px"><b>'+esc(nameA)+'</b> vs <b>'+esc(nameB)+'</b></div>');
  if(A.face!==B.face) lines.push('<span class="chg">Door face '+B.face+' → '+A.face+'</span>');
  line('Walls', w); line('Doors', d); line('Windows', win); line('Furniture', fn); line('Labels', lab); line('Loft cells', loft);
  var wd=setDiffKeys(A.walls,B.walls);
  if(!lines.length||lines.length===1) lines.push('<div style="color:#2e7d32">No structural differences.</div>');
  else {
    var marks=[]; wd.plus.slice(0,8).forEach(function(k){ var a=k.split(':'); if(a[0]==='h')marks.push([+a[1], Math.min(+a[2],ROWS-1)]); else marks.push([Math.min(+a[1],COLS-1), +a[2]]); });
    wd.minus.slice(0,8).forEach(function(k){ var a=k.split(':'); if(a[0]==='h')marks.push([+a[1], Math.min(+a[2],ROWS-1)]); else marks.push([Math.min(+a[1],COLS-1), +a[2]]); });
    if(marks.length) analyzeHighlight=marks;
  }
  var box=document.getElementById('diffbox'); if(box){ box.style.display='block'; box.innerHTML=lines.join('<br>'); }
  return lines;
}
function appendGhostOverlay(p, g){
  g.walls.forEach(function(k){ if(walls.has(k))return; var a=k.split(':'),P=pts(a[0],+a[1],+a[2]);
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#8e24aa" stroke-width="5" stroke-linecap="square" opacity="0.35" stroke-dasharray="6 4"/>'); });
  walls.forEach(function(k){ if(g.walls.has(k))return; var a=k.split(':'),P=pts(a[0],+a[1],+a[2]);
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#00c853" stroke-width="2" opacity="0.7" stroke-dasharray="3 3"/>'); });
  g.furniture.forEach(function(v,k){ if(furniture.has(k))return; var a=k.split(':'),c=+a[0],r=+a[1];
    p.push('<rect x="'+(GX+c*CS+6)+'" y="'+(GY+r*CS+6)+'" width="'+(CS-12)+'" height="'+(CS-12)+'" fill="#8e24aa" opacity="0.18" stroke="#8e24aa" stroke-width="1" stroke-dasharray="4 3"/>');
    p.push('<text x="'+(GX+c*CS+CS/2)+'" y="'+(GY+r*CS+CS/2+3)+'" font-size="8" fill="#6a1b9a" text-anchor="middle" font-family="Arial" opacity="0.85">'+(v.t||'?')+'</text>'); });
  furniture.forEach(function(v,k){ if(g.furniture.has(k))return; var a=k.split(':'),c=+a[0],r=+a[1];
    p.push('<rect x="'+(GX+c*CS+4)+'" y="'+(GY+r*CS+4)+'" width="'+(CS-8)+'" height="'+(CS-8)+'" fill="none" stroke="#00c853" stroke-width="1.5" stroke-dasharray="3 2" opacity="0.85"/>'); });
  p.push('<text x="'+(GX+8)+'" y="'+(GY-18)+'" font-size="11" fill="#6a1b9a" font-family="Arial">Ghost: '+esc(compareName||'saved')+' · purple=only saved · green=only current</text>');
}
function renderGhostPane(g){
  var svg=document.getElementById('svgGhost'); if(!svg||!g)return;
  var p=[];
  p.push('<rect x="0" y="0" width="'+OUTW+'" height="'+OUTH+'" fill="#ffffff"/>');
  p.push('<rect x="'+GX+'" y="'+GY+'" width="'+(COLS*CS)+'" height="'+(ROWS*CS)+'" fill="#fafcfc"/>');
  g.lofts.forEach(function(k){ var a=k.split(':'),c=+a[0],r=+a[1]; p.push('<rect x="'+(GX+c*CS)+'" y="'+(GY+r*CS)+'" width="'+CS+'" height="'+CS+'" fill="#efebe9" stroke="#8d6e63" stroke-dasharray="4 3"/>'); });
  g.furniture.forEach(function(v,k){ var a=k.split(':'),c=+a[0],r=+a[1], fn=FDRAW[v.t]; if(!fn)return;
    p.push('<g transform="translate('+(GX+c*CS-4)+' '+(GY+r*CS-4)+') rotate('+(v.r*90)+' 28 28)" opacity="0.95">'+fn()+'</g>'); });
  g.walls.forEach(function(k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]);
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#455a64" stroke-width="6" stroke-linecap="square"/>'); });
  g.windows.forEach(function(type,k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]); p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#3a7bd5" stroke-width="5"/>'); });
  g.doors.forEach(function(v,k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]); p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#c62828" stroke-width="5"/>'); });
  g.labels.forEach(function(txt,k){ var a=k.split(':'),cc=cellCenter(+a[0],+a[1]); p.push('<text x="'+cc[0]+'" y="'+(cc[1]+4)+'" font-size="11" fill="#546e7a" text-anchor="middle" font-family="Arial" font-weight="600">'+esc(txt)+'</text>'); });
  svg.setAttribute('viewBox','0 0 '+OUTW+' '+OUTH); svg.innerHTML=p.join('');
}
function syncCompareUI(){
  var wrap=document.getElementById('compareWrap'); if(wrap)wrap.classList.toggle('split', !!(compareGhost&&compareSplit));
  var la=document.getElementById('paneLabelA'), lb=document.getElementById('paneLabelB');
  if(la){ la.style.display=(compareGhost&&compareSplit)?'block':'none'; la.textContent=compareLabelA||'Current'; }
  if(lb) lb.textContent=compareName||'Saved';
  var bs=document.getElementById('btnSplit'); if(bs)bs.classList.toggle('on', compareSplit);
}
function fillCompareSelects(){
  var names=versionNames(); var a=document.getElementById('cmpA'), b=document.getElementById('cmpB');
  if(!a||!b)return; var savA=a.value, savB=b.value;
  a.innerHTML='<option value="__current__">Current</option>'+names.map(function(n){return '<option value="'+esc(n)+'">'+esc(n)+'</option>';}).join('');
  b.innerHTML=names.map(function(n){return '<option value="'+esc(n)+'">'+esc(n)+'</option>';}).join('')||'<option value="">(save a version first)</option>';
  if([...a.options].some(function(o){return o.value===savA;}))a.value=savA; else a.value='__current__';
  if(savB&&[...b.options].some(function(o){return o.value===savB;}))b.value=savB;
  else if(names.length)b.value=names[names.length-1];
}
function startCompare(optSplit){
  var a=resolveCompareSide(document.getElementById('cmpA').value);
  var b=resolveCompareSide(document.getElementById('cmpB').value);
  if(!a||!b){ toast('Pick two versions to compare'); return; }
  if(a.name===b.name&&a.name!=='Current'){ toast('Pick two different versions'); return; }
  // Ghost always draws B under live canvas when A is current; if A is a saved version, temporarily we still keep editing current but show A label in split left by rendering... 
  // Simpler rule: left/main = always live current editor; if cmpA is a saved version, load it into ghost of A is wrong.
  // Better: main stays editable current. cmpA should usually be Current. If user picks saved vs saved, left=A (read-only ghost pane), right=B, and overlay off — don't mutate current.
  compareSplit=!!optSplit || compareSplit;
  if(a.name==='Current'){
    compareGhost=b.plan; compareName=b.name; compareLabelA='Current';
    buildDiffSummary(a.plan, b.plan, a.name, b.name);
  } else {
    // two saved: force split, left=A right=B, no overlay on live (ghost used for B pane only; left shows A in main? would overwrite edit)
    // Keep current untouched: show both in split using main as A snapshot and ghost as B — temporarily swap main visual via overlay-only mode
    compareSplit=true;
    compareGhost=b.plan; compareName=b.name; compareLabelA=a.name;
    // render A into main by drawing over? Easiest: store snapshot render into svg via temporary restore — BAD.
    // Use ghost pane for B and draw A into main SVG without restore: renderCompareSnapshot into #svg while freezing edits
    compareGhost=b.plan; // B
    window._compareAPlan=a.plan; // A for main snapshot when not current
    buildDiffSummary(a.plan, b.plan, a.name, b.name);
    renderCompareSnapshot(a.plan); // paints main as A
    renderGhostPane(b.plan);
    syncCompareUI(); applyZoom();
    document.getElementById('sec-versions').open=true;
    toast('Split: '+a.name+' | '+b.name+' (editing paused)');
    document.querySelector('.app').classList.add('cmp-frozen');
    return;
  }
  window._compareAPlan=null;
  document.querySelector('.app').classList.remove('cmp-frozen');
  document.getElementById('sec-versions').open=true;
  render(); applyZoom();
  toast(compareSplit?('Split: Current | '+compareName):('Ghost: '+compareName));
}
function renderCompareSnapshot(g){
  var svg=document.getElementById('svg'); if(!svg||!g)return;
  var p=[];
  p.push('<rect x="0" y="0" width="'+OUTW+'" height="'+OUTH+'" fill="#ffffff"/>');
  p.push('<rect x="'+GX+'" y="'+GY+'" width="'+(COLS*CS)+'" height="'+(ROWS*CS)+'" fill="#fafcfc"/>');
  g.furniture.forEach(function(v,k){ var a=k.split(':'),c=+a[0],r=+a[1], fn=FDRAW[v.t]; if(!fn)return;
    p.push('<g transform="translate('+(GX+c*CS-4)+' '+(GY+r*CS-4)+') rotate('+(v.r*90)+' 28 28)">'+fn()+'</g>'); });
  g.walls.forEach(function(k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]);
    p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#263238" stroke-width="6" stroke-linecap="square"/>'); });
  g.windows.forEach(function(type,k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]); p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#3a7bd5" stroke-width="5"/>'); });
  g.doors.forEach(function(v,k){ var a=k.split(':'),P=pts(a[0],+a[1],+a[2]); p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#c62828" stroke-width="5"/>'); });
  g.labels.forEach(function(txt,k){ var a=k.split(':'),cc=cellCenter(+a[0],+a[1]); p.push('<text x="'+cc[0]+'" y="'+(cc[1]+4)+'" font-size="12" fill="#546e7a" text-anchor="middle" font-family="Arial" font-weight="600">'+esc(txt)+'</text>'); });
  p.push('<text x="'+(GX+8)+'" y="'+(GY-18)+'" font-size="11" fill="#546e7a" font-family="Arial">Read-only compare — Clear to edit again</text>');
  svg.setAttribute('viewBox','0 0 '+OUTW+' '+OUTH); svg.innerHTML=p.join('');
  svg.setAttribute('class','mode-edge');
}
function clearCompare(){ compareGhost=null; compareName=''; compareSplit=false; window._compareAPlan=null; analyzeHighlight=null;
  document.querySelector('.app').classList.remove('cmp-frozen');
  var box=document.getElementById('diffbox'); if(box){box.style.display='none'; box.innerHTML='';}
  syncCompareUI(); render(); toast('Compare cleared'); }
function listVersions(){ var el=document.getElementById('versions'); if(!el)return; var names=versionNames();
  fillCompareSelects();
  var h=names.length?'':'<div style="font-size:11px;color:#90a4ae">No saved versions yet. Save two to compare.</div>';
  names.forEach(function(n){ h+='<div style="display:flex;justify-content:space-between;align-items:center;margin:3px 0;font-size:12px;gap:4px"><span style="flex:1;overflow:hidden;text-overflow:ellipsis">'+esc(n)+'</span><span style="white-space:nowrap"><button data-vcmp="'+esc(n)+'">Compare</button> <button data-vload="'+esc(n)+'">Load</button> <button data-vdel="'+esc(n)+'">✕</button></span></div>'; });
  el.innerHTML=h;
  el.querySelectorAll('[data-vload]').forEach(function(b){ b.onclick=function(){ try{ var s=localStorage.getItem(VPREFIX+b.dataset.vload); if(s){ clearCompare(); pushHist(); restore(s); render(); toast('Loaded '+b.dataset.vload);} }catch(e){} }; });
  el.querySelectorAll('[data-vdel]').forEach(function(b){ b.onclick=function(){ try{ localStorage.removeItem(VPREFIX+b.dataset.vdel); }catch(e){} listVersions(); }; });
  el.querySelectorAll('[data-vcmp]').forEach(function(b){ b.onclick=function(){ var selB=document.getElementById('cmpB'); var selA=document.getElementById('cmpA'); if(selA)selA.value='__current__'; if(selB)selB.value=b.dataset.vcmp; startCompare(false); }; }); }
function saveVersion(){ var n=(document.getElementById('vname').value||'').trim(); if(!n){toast('Enter a version name');return;} try{ localStorage.setItem(VPREFIX+n, snap()); toast('Saved '+n); document.getElementById('vname').value=''; listVersions(); }catch(e){ toast('Save failed (browser storage)'); } }
document.getElementById('btnCompare').onclick=function(){ startCompare(false); };
document.getElementById('btnSplit').onclick=function(){ if(!compareGhost){ compareSplit=true; startCompare(true); return; } compareSplit=!compareSplit; if(window._compareAPlan){ syncCompareUI(); renderCompareSnapshot(window._compareAPlan); renderGhostPane(compareGhost); applyZoom(); return; } render(); applyZoom(); toast(compareSplit?'Split view':'Ghost overlay'); };
document.getElementById('btnCmpClear').onclick=clearCompare;
