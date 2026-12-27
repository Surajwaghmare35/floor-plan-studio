/* Floor Plan Studio — viewer-share. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- viewer controls: zoom / hide panel / fullscreen ----
var zoom=1, BASEW=640;
function isFillCanvas(){
  return !!isoView || !!(document.querySelector('.app')&&document.querySelector('.app').classList.contains('max'));
}
function applyZoom(){
  var pr=document.querySelector('.panel-right');
  var s=document.getElementById('svg');
  var g=document.getElementById('svgGhost');
  var zl=document.getElementById('zlabel');
  if(!pr||!s) return;
  if(isFillCanvas()){
    pr.classList.add('fill-canvas');
    void pr.offsetHeight;
    s.style.maxWidth='none'; s.style.width='100%'; s.style.height='100%';
    if(g){ g.style.maxWidth='none'; g.style.width='100%'; g.style.height='100%'; }
    if(zl) zl.textContent=isoView?'3D':'Fit';
    return;
  }
  pr.classList.remove('fill-canvas');
  var w=(compareGhost&&compareSplit)? Math.max(280, (pr.clientWidth-48)/2) : (BASEW*zoom);
  s.style.maxWidth='none'; s.style.width=w.toFixed(0)+'px'; s.style.height='auto';
  if(g){ g.style.maxWidth='none'; g.style.width=w.toFixed(0)+'px'; g.style.height='auto'; }
  if(zl) zl.textContent=Math.round(zoom*100)+'%';
}
function fitZoom(){
  if(isoView){ resetIsoCam(); applyZoom(); if(typeof render==='function') render(); return; }
  var pr=document.querySelector('.panel-right'); if(!pr) return;
  var pad=24, availW=Math.max(80, pr.clientWidth-pad), availH=Math.max(80, pr.clientHeight-pad);
  var aspect=OUTH/OUTW, w=Math.min(availW, availH/aspect);
  if(w>60){ zoom=w/BASEW; applyZoom(); }
}
function setFocusCanvas(on){
  var app=document.querySelector('.app'); if(!app) return;
  var want=on==null?!app.classList.contains('max'):!!on;
  app.classList.toggle('max', want);
  app.classList.toggle('collapsed', want);
  app.classList.toggle('insp-closed', want);
  var bm=document.getElementById('btnmax');
  if(bm){ bm.classList.toggle('on', want); bm.title=want?'Exit focus':'Focus canvas — fill the window'; }
  var root=document.documentElement;
  if(want){
    var req=root.requestFullscreen||root.webkitRequestFullscreen;
    if(req) try{ req.call(root); }catch(e){}
  } else if(document.fullscreenElement && document.exitFullscreen){
    document.exitFullscreen().catch(function(){});
  }
  applyZoom();
  layoutCanvasChrome();
  if(isoView && typeof render==='function') requestAnimationFrame(function(){ render(); });
  else fitZoom();
}
document.getElementById('zin').onclick=function(){ zoom=Math.min(4,zoom*1.2); applyZoom(); };
document.getElementById('zout').onclick=function(){ zoom=Math.max(0.35,zoom/1.2); applyZoom(); };
document.getElementById('zfit').onclick=fitZoom;
document.getElementById('btnpanel').onclick=function(){ document.querySelector('.app').classList.toggle('collapsed'); };
document.getElementById('btnmax').onclick=function(){ setFocusCanvas(); };
document.addEventListener('fullscreenchange', function(){
  var app=document.querySelector('.app');
  if(!document.fullscreenElement && app && app.classList.contains('max')){
    /* keep in-app focus even if the browser fullscreen prompt is denied */
  }
  if(typeof layoutCanvasChrome==='function') layoutCanvasChrome();
  if(isoView && typeof render==='function') render();
});
document.querySelector('.panel-right').addEventListener('wheel',function(e){ if(isoView)return; if(e.ctrlKey){ e.preventDefault(); zoom=Math.max(0.35,Math.min(4, zoom*(e.deltaY<0?1.1:0.9))); applyZoom(); } },{passive:false});
var FNAME={bed:'Bed',sofa:'Sofa',chair:'Chair',table:'Table',dining:'Dining table',wardrobe:'Wardrobe',dresser:'Dresser',tv:'TV unit',counter:'Kitchen counter',stove:'Stove',sink:'Sink',fridge:'Fridge',wc:'WC / Toilet',basin:'Wash basin',shower:'Shower',tub:'Bathtub',plant:'Plant',fan:'Ceiling fan',light:'Ceiling light',desk:'Desk',shelf:'Bookshelf',rug:'Rug',swing:'Porch swing',partition:'Partition',car:'Car',outlet:'Electrical outlet',ac:'AC indoor unit',shaft:'Service shaft',column:'Engineering column'};
// ===== Electrical layout (points as furniture-typed symbols, own mode/layer/schedule) =====
var ELEC_TYPES={e_light:1,e_wlight:1,e_fan:1,e_sock6:1,e_sock16:1,e_switch:1,e_ac:1,e_geyser:1,e_exhaust:1,e_smoke:1,e_db:1,e_inv:1,e_cctv:1,e_bell:1,e_tv:1,e_data:1,e_glight:1,e_tube:1,e_board:1};
var ELEC_FT={e_light:9.5,e_wlight:7.2,e_fan:9.5,e_sock6:1.5,e_sock16:1.5,e_switch:4,e_ac:7.5,e_geyser:4,e_exhaust:8.8,e_smoke:9.2,e_db:5.5,e_inv:2,e_cctv:7.8,e_bell:4.5,e_tv:3.5,e_data:3.5,e_glight:8.5,e_tube:8.5,e_board:4};
function elecTag(t){ return {e_light:'L',e_wlight:'W',e_fan:'F',e_sock6:'6',e_sock16:'16',e_switch:'S',e_ac:'AC',e_geyser:'GY',e_exhaust:'EX',e_smoke:'SD',e_db:'DB',e_inv:'IN',e_cctv:'C',e_bell:'B',e_tv:'TV',e_data:'D',e_glight:'G',e_tube:'T',e_board:'SB'}[t]||'?'; }
function itemTipText(t){ var name=(typeof FNAME!=='undefined'&&FNAME[t])?FNAME[t]:(t||'Item'); if(ELEC_TYPES[t]&&ELEC_FT[t]!=null) return name+' · ~'+ELEC_FT[t]+'′ high'; return name; }
function escAttr(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function elecAnimClass(t){
  if(t==='e_fan'||t==='fan') return 'elec-spin';
  if(t==='e_exhaust') return 'elec-spin-fast';
  if(t==='e_light'||t==='e_wlight'||t==='e_glight'||t==='e_tube'||t==='light') return 'elec-glow';
  if(t==='e_ac') return 'elec-ac';
  if(t==='e_geyser') return 'elec-heat';
  if(t==='e_cctv') return 'elec-pan';
  if(t==='e_bell') return 'elec-wiggle';
  if(t==='e_smoke') return 'elec-blink';
  if(t==='e_tv') return 'elec-flicker';
  if(t==='e_switch'||t==='e_board'||t==='e_db') return 'elec-led';
  if(t==='e_sock6'||t==='e_sock16'||t==='e_data'||t==='e_inv') return 'elec-idle';
  return '';
}
function elecAnimClass3d(t){
  var c=elecAnimClass(t);
  if(c==='elec-spin'||c==='elec-spin-fast') return '';
  if(c==='elec-pan') return 'elec-3d-pan';
  if(c==='elec-wiggle') return 'elec-3d-wiggle';
  if(c==='elec-ac') return 'elec-3d-ac';
  return c;
}
(function(){ var EC='#c62828'; function TT(t,x,y,s){return '<text x="'+x+'" y="'+y+'" font-size="'+(s||8)+'" fill="'+EC+'" text-anchor="middle" font-family="Arial" font-weight="bold">'+t+'</text>';}
  var G={
   e_light:function(){return '<circle cx="28" cy="28" r="10" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/><line x1="21" y1="21" x2="35" y2="35" stroke="'+EC+'" stroke-width="1.4"/><line x1="35" y1="21" x2="21" y2="35" stroke="'+EC+'" stroke-width="1.4"/>';},
   e_wlight:function(){return '<path d="M18 33 A10 10 0 0 1 38 33 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/><line x1="22" y1="28" x2="34" y2="28" stroke="'+EC+'" stroke-width="1.2"/><line x1="28" y1="23" x2="28" y2="33" stroke="'+EC+'" stroke-width="1.2"/>';},
   e_fan:function(){return '<circle cx="28" cy="28" r="2.6" fill="'+EC+'"/><g fill="none" stroke="'+EC+'" stroke-width="1.5">'+[0,90,180,270].map(function(a){return '<path d="M28 28 C 33 22 38 24 34 30" transform="rotate('+a+' 28 28)"/>';}).join('')+'</g>';},
   e_sock6:function(){return '<path d="M18 30 A10 10 0 0 1 38 30" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/><line x1="18" y1="30" x2="38" y2="30" stroke="'+EC+'" stroke-width="1.4"/>'+TT('6',28,42,8);},
   e_sock16:function(){return '<path d="M17 30 A11 11 0 0 1 39 30" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/><line x1="17" y1="30" x2="39" y2="30" stroke="'+EC+'" stroke-width="1.4"/>'+TT('16',28,42,8);},
   e_switch:function(){return '<circle cx="23" cy="33" r="2.8" fill="'+EC+'"/><line x1="23" y1="33" x2="34" y2="22" stroke="'+EC+'" stroke-width="1.7"/>'+TT('S',36,40,8);},
   e_ac:function(){return _r(14,22,28,12,2,'#fff',EC)+TT('AC',28,31,8);},
   e_geyser:function(){return '<circle cx="28" cy="27" r="10" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/>'+TT('WH',28,30,7);},
   e_exhaust:function(){return _r(16,17,22,22,2,'#fff',EC)+'<line x1="19" y1="20" x2="35" y2="36" stroke="'+EC+'" stroke-width="1.1"/><line x1="35" y1="20" x2="19" y2="36" stroke="'+EC+'" stroke-width="1.1"/><line x1="39" y1="28" x2="47" y2="28" stroke="'+EC+'" stroke-width="1.4"/><path d="M44 25 L47 28 L44 31" fill="none" stroke="'+EC+'" stroke-width="1.4"/>';},
   e_smoke:function(){return '<circle cx="28" cy="28" r="10" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/>'+TT('SD',28,31,7);},
   e_db:function(){return _r(16,16,24,24,1,'#fff',EC)+'<line x1="16" y1="24" x2="40" y2="24" stroke="'+EC+'" stroke-width="1"/>'+TT('DB',28,36,7);},
   e_inv:function(){return _r(13,20,30,16,1,'#fff',EC)+TT('INV',28,31,7);},
   e_cctv:function(){return _r(17,25,16,7,1,'#fff',EC)+'<path d="M33 26 L43 22 L43 35 L33 31 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.2"/>';},
   e_bell:function(){return '<path d="M20 34 Q20 21 28 21 Q36 21 36 34 Z" fill="#fff" stroke="'+EC+'" stroke-width="1.4"/><line x1="18" y1="34" x2="38" y2="34" stroke="'+EC+'" stroke-width="1.4"/>'+TT('B',28,46,7);},
   e_tv:function(){return _r(14,20,28,16,2,'#fff',EC)+TT('TV',28,31,8);},
   e_data:function(){return _r(16,18,24,20,2,'#fff',EC)+TT('LAN',28,31,7);},
   e_glight:function(){return '<circle cx="28" cy="24" r="8" fill="#fff" stroke="'+EC+'" stroke-width="1.6"/><line x1="28" y1="32" x2="28" y2="44" stroke="'+EC+'" stroke-width="1.5"/>'+TT('G',28,27,7);},
   e_tube:function(){return _r(10,24,36,8,2,'#fff',EC)+TT('TL',28,42,7);},
   e_board:function(){return _r(14,16,28,24,1,'#fff',EC)+'<line x1="23" y1="16" x2="23" y2="40" stroke="'+EC+'" stroke-width="1"/><line x1="33" y1="16" x2="33" y2="40" stroke="'+EC+'" stroke-width="1"/>'+TT('SB',28,48,7);}
  };
  Object.assign(FDRAW,G);
  Object.assign(FNAME,{e_light:'Ceiling light pt',e_wlight:'Wall light pt',e_fan:'Fan point',e_sock6:'6A socket',e_sock16:'16A socket',e_switch:'Switch',e_ac:'AC point',e_geyser:'Geyser point',e_exhaust:'Exhaust fan',e_smoke:'Smoke detector',e_db:'Distribution board',e_inv:'Inverter / UPS',e_cctv:'CCTV point',e_bell:'Doorbell',e_tv:'TV / media point',e_data:'Data / LAN',e_glight:'Gate / yard light',e_tube:'Tube light',e_board:'Switchboard'});
})();
document.querySelectorAll('[data-elec]').forEach(function(b){ b.onclick=function(){ selectedElec=b.dataset.elec; document.querySelectorAll('[data-elec]').forEach(function(x){ x.classList.toggle('on',x.dataset.elec===selectedElec); }); }; });
var _elecPrev={furniture:true,areas:true,dims:true,walk:true};
function syncElecOnlyBtns(){
  var a=document.getElementById('btnElecOnly'), b=document.getElementById('btnElecView'), c=document.getElementById('ly_elecOnly');
  if(a)a.classList.toggle('on', !!LY.elecOnly);
  if(b)b.classList.toggle('on', !!LY.elecOnly);
  if(c)c.checked=!!LY.elecOnly;
  var e=document.getElementById('ly_elec'); if(e)e.checked=!!LY.elec;
  var f=document.getElementById('ly_furniture'); if(f)f.checked=!!LY.furniture;
  var ar=document.getElementById('ly_areas'); if(ar)ar.checked=!!LY.areas;
  var d=document.getElementById('ly_dims'); if(d)d.checked=!!LY.dims;
}
function setElecOnly(on, quiet){
  if(on && !LY.elecOnly){ _elecPrev={furniture:LY.furniture,areas:LY.areas,dims:LY.dims,walk:LY.walk}; }
  LY.elecOnly=!!on;
  if(LY.elecOnly){ LY.elec=true; LY.furniture=false; LY.areas=false; LY.dims=false; LY.walk=false; LY.colors=false; LY.zones=false; }
  else { LY.furniture=_elecPrev.furniture!==false; LY.areas=_elecPrev.areas!==false; LY.dims=_elecPrev.dims!==false; LY.walk=_elecPrev.walk!==false; }
  syncElecOnlyBtns(); render(); if(!quiet) toast(LY.elecOnly?'Only electrical — 2D plan':'Full plan view');
}
function updateElecSchedule(){ var el=document.getElementById('elecsched'); if(!el)return;
  var W={e_light:60,e_wlight:60,e_fan:75,e_sock6:200,e_sock16:1500,e_ac:1800,e_geyser:2000,e_exhaust:40,e_smoke:5,e_cctv:15,e_bell:10,e_tv:80,e_data:10,e_glight:60,e_tube:40,e_switch:0,e_db:0,e_inv:0,e_board:0};
  var cnt={},load=0,total=0; furniture.forEach(function(v){ if(!ELEC_TYPES[v.t])return; cnt[v.t]=(cnt[v.t]||0)+1; load+=(W[v.t]||0); total++; });
  if(!total){ el.innerHTML='<div style="font-size:11px;color:#90a4ae">No electrical points yet — use ⚡ Electrical, or Typical layout.</div>'; return; }
  var h='<table style="width:100%;border-collapse:collapse;font-size:11px"><tr style="text-align:left"><th>Point</th><th>Qty</th><th>W</th></tr>';
  Object.keys(cnt).forEach(function(k){ h+='<tr><td>'+(FNAME[k]||k)+'</td><td>'+cnt[k]+'</td><td>'+((W[k]||0)*cnt[k])+'</td></tr>'; });
  var demand=load*0.6, mainA=Math.max(5,Math.ceil((demand/230)/5)*5);
  var lp=(cnt.e_light||0)+(cnt.e_wlight||0)+(cnt.e_fan||0)+(cnt.e_tube||0)+(cnt.e_glight||0), pp=(cnt.e_sock6||0)+(cnt.e_sock16||0);
  var lc=Math.max(lp?1:0,Math.ceil(lp/10)), pc=Math.max(pp?1:0,Math.ceil(pp/6));
  h+='</table><div style="font-size:11px;margin-top:6px;line-height:1.7"><b>Points:</b> '+total+'<br><b>Connected load:</b> '+(load/1000).toFixed(2)+' kW<br><b>Est. demand (×0.6):</b> '+(demand/1000).toFixed(2)+' kW<br><b>Suggested main:</b> ~'+mainA+' A, 230 V 1-φ<br><b>Circuits:</b> ~'+lc+' lighting + '+pc+' power<br><span style="color:#90a4ae">Indicative only — confirm with a licensed electrician (IS 732 / 3043). Edits save with the plan.</span></div>';
  el.innerHTML=h; }
function buildElecLegend(){ var el=document.getElementById('eleclegend'); if(!el)return; var order=['e_light','e_wlight','e_tube','e_fan','e_sock6','e_sock16','e_switch','e_board','e_ac','e_geyser','e_exhaust','e_smoke','e_db','e_inv','e_cctv','e_bell','e_tv','e_data','e_glight'];
  var h='<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">'; order.forEach(function(t){ if(!FDRAW[t])return; h+='<div style="display:flex;align-items:center;gap:6px;font-size:11px"><svg width="26" height="26" viewBox="0 0 56 56" style="background:#fff;border-radius:4px;flex:none">'+FDRAW[t]()+'</svg>'+(FNAME[t]||t)+'</div>'; }); h+='</div>'; el.innerHTML=h; }
buildElecLegend();
function seedElecLayout(force){
  var has=false; furniture.forEach(function(v){ if(ELEC_TYPES[v.t]) has=true; });
  if(has && !force) return false;
  if(force){ var drop=[]; furniture.forEach(function(v,k){ if(ELEC_TYPES[v.t]) drop.push(k); }); drop.forEach(function(k){ furniture.delete(k); }); }
  function taken(c,r){ var k=c+':'+r; return furniture.has(k); }
  function place(c,r,t){ if(c<0||r<0||c>=COLS||r>=ROWS)return false; if(taken(c,r))return false; furniture.set(c+':'+r,{t:t,r:0}); return true; }
  function near(c,r,t){ var d=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2],[-2,0],[0,-2]]; for(var i=0;i<d.length;i++){ if(place(c+d[i][0],r+d[i][1],t)) return true; } return false; }
  function byLabel(name){ var rooms=computeRooms(); for(var i=0;i<rooms.length;i++){ if((rooms[i].label||'')===name) return rooms[i]; } return null; }
  function pick(rm, edge){
    if(!rm||!rm.cells||!rm.cells.length) return null;
    var cx=rm.cx, cy=rm.cy, cells=rm.cells.slice();
    cells.sort(function(a,b){ var da=Math.hypot(a[0]-cx,a[1]-cy), db=Math.hypot(b[0]-cx,b[1]-cy); return edge? (db-da):(da-db); });
    for(var i=0;i<cells.length;i++){ if(!taken(cells[i][0],cells[i][1])) return cells[i]; }
    return null;
  }
  function put(rm, t, edge){ var cl=pick(rm, edge); if(cl) place(cl[0],cl[1],t); }
  var rooms=computeRooms();
  rooms.forEach(function(rm){
    var L=(rm.label||''), skip=/^(Compound|Front yard|Main Gate)$/i.test(L);
    if(skip) return;
    var wet=/bath|wc|toilet/i.test(L), bed=/R\d|Bed/i.test(L);
    put(rm,'e_light', false);
    if(/porch/i.test(L)){ put(rm,'e_wlight', true); put(rm,'e_sock6', true); put(rm,'e_bell', true); put(rm,'e_cctv', true); return; }
    if(/stair/i.test(L)){ put(rm,'e_switch', true); return; }
    if(/pass/i.test(L)){ put(rm,'e_switch', true); put(rm,'e_board', true); return; }
    if(wet){ put(rm,'e_exhaust', true); if(/bath/i.test(L)) put(rm,'e_geyser', true); put(rm,'e_sock6', true); put(rm,'e_board', true); return; }
    if(bed){ put(rm,'e_fan', false); put(rm,'e_ac', true); put(rm,'e_sock6', true); put(rm,'e_sock16', true); put(rm,'e_switch', true); put(rm,'e_data', true); return; }
    if(/kit/i.test(L)){ put(rm,'e_exhaust', true); put(rm,'e_sock16', true); put(rm,'e_sock6', true); put(rm,'e_board', true); put(rm,'e_tube', false); return; }
    if(/dining/i.test(L)){ put(rm,'e_fan', false); put(rm,'e_sock6', true); put(rm,'e_board', true); return; }
    if(/hall/i.test(L)){ put(rm,'e_fan', false); put(rm,'e_sock6', true); put(rm,'e_tv', true); put(rm,'e_ac', true); put(rm,'e_smoke', false); put(rm,'e_board', true); }
  });
  var pass=byLabel('3BHK Pass')||byLabel('3BHK Kit'); put(pass,'e_db', true);
  var st=byLabel('Stairs'); put(st,'e_inv', true);
  near(6,25,'e_glight'); near(5,25,'e_cctv'); near(1,20,'e_glight'); near(12,20,'e_glight'); near(7,18,'e_glight');
  return true;
}
var _btnElecTyp=document.getElementById('btnElecTypical'); if(_btnElecTyp)_btnElecTyp.onclick=function(){ pushHist(); seedElecLayout(true); saveLS(); render(); toast('Typical electrical layout placed — edit any point'); };
var _btnElecOnly=document.getElementById('btnElecOnly'); if(_btnElecOnly)_btnElecOnly.onclick=function(){ setElecOnly(!LY.elecOnly); };
var _btnElecView=document.getElementById('btnElecView'); if(_btnElecView)_btnElecView.onclick=function(){ setElecOnly(!LY.elecOnly); };
function syncElecAnimBtns(){
  var on=document.querySelector('.app').classList.contains('elec-live');
  var a=document.getElementById('btnElecAnim'); if(a)a.classList.toggle('on', on);
  document.querySelectorAll('[data-anim="elec"]').forEach(function(b){ b.classList.toggle('on', on); });
}
function toggleElecAnim(force){
  var app=document.querySelector('.app');
  var on=(force==null)?!app.classList.contains('elec-live'):!!force;
  app.classList.toggle('elec-live', on);
  syncElecAnimBtns();
  toast(on?'Electrical fixtures running — fans, lights, exhaust':'Electrical animation off');
}
function stopElecAnim(quiet){
  var app=document.querySelector('.app');
  if(!app||!app.classList.contains('elec-live')) return;
  app.classList.remove('elec-live');
  syncElecAnimBtns();
  if(!quiet) toast('Electrical animation off');
}
var _btnElecAnim=document.getElementById('btnElecAnim'); if(_btnElecAnim)_btnElecAnim.onclick=function(){ toggleElecAnim(); };
var _btnElecPng=document.getElementById('btnElecPng'); if(_btnElecPng)_btnElecPng.onclick=exportElecPng;
function edgeTouchesCellSet(t,c,r,set){ if(t==='h') return !!(set[c+':'+r]||(r>0&&set[c+':'+(r-1)])); return !!(set[c+':'+r]||(c>0&&set[(c-1)+':'+r])); }
function roomElecCount(rm){ var set={}, n=0; if(!rm||!rm.cells)return 0; rm.cells.forEach(function(cl){ set[cl[0]+':'+cl[1]]=1; }); furniture.forEach(function(v,k){ if(ELEC_TYPES[v.t]&&set[k]) n++; }); return n; }
function roomElecCounts(rm){ var set={}, cnt={}; if(!rm||!rm.cells)return cnt; rm.cells.forEach(function(cl){ set[cl[0]+':'+cl[1]]=1; }); furniture.forEach(function(v,k){ if(ELEC_TYPES[v.t]&&set[k]) cnt[v.t]=(cnt[v.t]||0)+1; }); return cnt; }
function listElecRooms(){
  var rooms=computeRooms().filter(function(rm){
    var n=roomElecCount(rm);
    if(n) return true;
    if(!rm.label) return false;
    if(typeof isYardRoom==='function'&&isYardRoom(rm)) return false;
    return true;
  });
  rooms.sort(function(a,b){
    var na=roomElecCount(a), nb=roomElecCount(b);
    if(na&&!nb) return -1; if(nb&&!na) return 1;
    return (a.label||'Room').localeCompare(b.label||'Room');
  });
  return rooms;
}
function buildElecRoomSvg(rm){
  var set={}; rm.cells.forEach(function(cl){ set[cl[0]+':'+cl[1]]=1; });
  var minC=1e9,minR=1e9,maxC=-1,maxR=-1;
  rm.cells.forEach(function(cl){ minC=Math.min(minC,cl[0]); minR=Math.min(minR,cl[1]); maxC=Math.max(maxC,cl[0]); maxR=Math.max(maxR,cl[1]); });
  var pad=0.75, x=GX+(minC-pad)*CS, y=GY+(minR-pad)*CS-20, w=(maxC-minC+1+pad*2)*CS, h=(maxR-minR+1+pad*2)*CS+28;
  var p=[];
  p.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#ffffff"/>');
  rm.cells.forEach(function(cl){ p.push('<rect x="'+(GX+cl[0]*CS)+'" y="'+(GY+cl[1]*CS)+'" width="'+CS+'" height="'+CS+'" fill="#f4f7f8" stroke="#e6ecef" stroke-width="0.7"/>'); });
  walls.forEach(function(k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(!edgeTouchesCellSet(t,c,r,set))return; var P=pts(t,c,r); p.push('<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[1][0]+'" y2="'+P[1][1]+'" stroke="#263238" stroke-width="5" stroke-linecap="square"/>'); });
  windows.forEach(function(type,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(!edgeTouchesCellSet(t,c,r,set))return; var P=pts(t,c,r),A=P[0],B=P[1], col=winTint(type), gl=winType(type)==='A'?'#e0f2f1':winType(type)==='V'?'#fff3e0':'#eaf3fb', mx=(A[0]+B[0])/2, my=(A[1]+B[1])/2;
    p.push('<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="#fafcfc" stroke-width="8"/>');
    if(t==='h') p.push('<rect x="'+A[0]+'" y="'+(A[1]-3)+'" width="'+CS+'" height="6" fill="'+gl+'" stroke="'+col+'" stroke-width="1.4"/>');
    else p.push('<rect x="'+(A[0]-3)+'" y="'+A[1]+'" width="6" height="'+CS+'" fill="'+gl+'" stroke="'+col+'" stroke-width="1.4"/>');
    planBadge(p,mx,my,(typeof winCode==='function'?winCode(k):'W'),col);
  });
  doors.forEach(function(v,k){ var a=k.split(':'),t=a[0],c=+a[1],r=+a[2]; if(!edgeTouchesCellSet(t,c,r,set))return; var g=geom(t,c,r,v.s);
    p.push('<line x1="'+g.A[0]+'" y1="'+g.A[1]+'" x2="'+g.B[0]+'" y2="'+g.B[1]+'" stroke="#fafcfc" stroke-width="9"/>');
    p.push('<path d="'+arcD(g.Hh,g.Tc,g.To,g.L)+'" fill="none" stroke="#90a4ae" stroke-width="1.4"/>');
    p.push('<line x1="'+g.Hh[0]+'" y1="'+g.Hh[1]+'" x2="'+g.To[0]+'" y2="'+g.To[1]+'" stroke="#37474f" stroke-width="3"/>');
    var mx=(g.A[0]+g.B[0])/2, my=(g.A[1]+g.B[1])/2;
    planBadge(p,mx,my,doorCode(v,k),'#455a64');
  });
  var items=[];
  furniture.forEach(function(v,k){ if(!ELEC_TYPES[v.t]||!set[k])return; items.push(v.t); var a=k.split(':'),c=+a[0],r=+a[1], fn=FDRAW[v.t]; if(!fn)return;
    var sc=CS/56*1.42, cx=GX+c*CS+CS/2, cy=GY+r*CS+CS/2;
    p.push('<g transform="translate('+cx+' '+cy+') scale('+sc.toFixed(3)+') rotate('+(v.r*90)+') translate(-28 -28)">'+fn()+'</g>');
  });
  p.push('<text x="'+(x+w/2)+'" y="'+(y+14)+'" font-size="12" fill="#c62828" text-anchor="middle" font-family="Arial" font-weight="700">'+esc(rm.label||'Room')+'</text>');
  var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+x.toFixed(1)+' '+y.toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+'">'+p.join('')+'</svg>';
  return {svg:svg, items:items, label:rm.label||'Room', rm:rm};
}
function elecCountLines(cnt){
  var keys=Object.keys(cnt); if(!keys.length) return 'No points yet — tap Typical layout or place them';
  return keys.map(function(k){ return (cnt[k])+'× '+(FNAME[k]||k); }).join(' · ');
}
function closeElecRooms(){ var el=document.getElementById('elecRoomOverlay'); if(el)el.classList.remove('show'); }
function openElecRooms(){
  var grid=document.getElementById('erGrid'), overlay=document.getElementById('elecRoomOverlay');
  if(!grid||!overlay) return;
  var rooms=listElecRooms();
  if(!rooms.length){ toast('Label rooms first, then place electrical points'); return; }
  grid.innerHTML=rooms.map(function(rm,i){
    var sheet=buildElecRoomSvg(rm), n=sheet.items.length, cnt=roomElecCounts(rm);
    return '<button type="button" class="er-card'+(n?'':' empty')+'" data-eroom="'+i+'"><div class="er-title">'+esc(sheet.label)+' · '+n+' pt'+(n===1?'':'s')+'</div>'+sheet.svg+'<div class="er-meta">'+esc(elecCountLines(cnt))+'</div></button>';
  }).join('');
  overlay.classList.add('show');
  grid.querySelectorAll('[data-eroom]').forEach(function(b){ b.onclick=function(){
    var rm=rooms[+b.dataset.eroom]; if(!rm)return;
    isolateCells=rm.cells.slice(); inspectSel={kind:'room',cells:rm.cells.slice(),label:rm.label||'(unnamed)',type:rm.type,win:rm.win};
    isoView=false; if(typeof syncIsoChrome==='function') syncIsoChrome();
    setElecOnly(true, true); closeElecRooms(); toast('Isolated '+(rm.label||'room')+' — electrical only');
  }; });
}
function exportElecPdf(){
  var rooms=listElecRooms();
  if(!rooms.length){ toast('No labelled rooms to export'); return; }
  var w=window.open('','_blank'); if(!w){ toast('Allow pop-ups to export PDF'); return; }
  var date=new Date().toLocaleDateString(), title=esc(projectName||'Home');
  var union={cells:[], label:'Full electrical plan'};
  rooms.forEach(function(rm){ rm.cells.forEach(function(cl){ union.cells.push(cl); }); });
  var cover=buildElecRoomSvg(union);
  var total=0, all={}; furniture.forEach(function(v){ if(!ELEC_TYPES[v.t])return; all[v.t]=(all[v.t]||0)+1; total++; });
  function schedTable(cnt){
    var keys=Object.keys(cnt); if(!keys.length) return '<p style="font-size:12px;color:#607d8b">No electrical points in this room.</p>';
    var h='<table><tr><th>Point</th><th>Qty</th></tr>';
    keys.forEach(function(k){ h+='<tr><td>'+esc(FNAME[k]||k)+'</td><td>'+cnt[k]+'</td></tr>'; });
    return h+'</table>';
  }
  var pages=[];
  pages.push('<section class="page"><div class="head"><h1>ELECTRICAL LAYOUT</h1><div class="meta">'+title+' · '+date+' · 1 cell = '+ftPerCell+' ft · door faces '+mainFace+'</div><div class="meta">Schematic points for construction discussion — confirm with a licensed electrician (IS 732 / 3043).</div></div>'+cover.svg+'<h2>Whole-house schedule · '+total+' points</h2>'+schedTable(all)+'<p class="meta">Heights (indicative): lights/fans at ceiling · switches ~4′ · sockets ~1.5′ · AC ~7.5′ · DB ~5.5′.</p></section>');
  rooms.forEach(function(rm){
    var sheet=buildElecRoomSvg(rm), cnt=roomElecCounts(rm), n=sheet.items.length;
    var di=(typeof roomDimInfo==='function')?roomDimInfo(rm):null;
    var dim=di&&di.dimStr?di.dimStr:'';
    pages.push('<section class="page"><div class="head"><h1>'+esc(sheet.label)+'</h1><div class="meta">'+title+' · '+n+' electrical point'+(n===1?'':'s')+(dim?' · '+esc(dim):'')+'</div></div>'+sheet.svg+'<h2>Room schedule</h2>'+schedTable(cnt)+'</section>');
  });
  w.document.write('<!doctype html><html><head><title>'+title+' — Electrical PDF</title><style>'
    +'@page{size:A4 landscape;margin:10mm}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#263238;background:#fff}'
    +'.page{page-break-after:always;break-after:page;padding:4px 2px 12px} .page:last-child{page-break-after:auto;break-after:auto}'
    +'h1{font-size:18px;margin:0 0 4px;color:#c62828}h2{font-size:13px;margin:10px 0 6px}'
    +'.meta{font-size:11px;color:#546e7a;line-height:1.45}.head{margin-bottom:8px}'
    +'svg{width:100%;height:auto;max-height:62vh;border:1px solid #eceff1;background:#fff}'
    +'table{border-collapse:collapse;font-size:11px;margin-top:4px}th,td{border:1px solid #cfd8dc;padding:4px 8px;text-align:left}th{background:#fafafa}'
    +'</style></head><body>'+pages.join('')+'<scr'+'ipt>window.onload=function(){setTimeout(function(){window.print();},280);}</scr'+'ipt></body></html>');
  w.document.close();
  toast('Print dialog — choose Save as PDF');
}
var _btnElecRooms=document.getElementById('btnElecRooms'); if(_btnElecRooms)_btnElecRooms.onclick=openElecRooms;
var _btnElecPdf=document.getElementById('btnElecPdf'); if(_btnElecPdf)_btnElecPdf.onclick=exportElecPdf;
var _pdfElec=document.getElementById('pdfElec'); if(_pdfElec)_pdfElec.onclick=exportElecPdf;
var _pdfElec2=document.getElementById('pdfElec2'); if(_pdfElec2)_pdfElec2.onclick=exportElecPdf;
var _erPdf=document.getElementById('erPdf'); if(_erPdf)_erPdf.onclick=exportElecPdf;
var _erClose=document.getElementById('erClose'); if(_erClose)_erClose.onclick=closeElecRooms;
var _erOv=document.getElementById('elecRoomOverlay'); if(_erOv)_erOv.addEventListener('click',function(e){ if(e.target===_erOv) closeElecRooms(); });
function svgLoc(evt){ var s=document.getElementById('svg'); var ctm=s.getScreenCTM(); if(!ctm)return null; var pt=s.createSVGPoint(); pt.x=evt.clientX; pt.y=evt.clientY; return pt.matrixTransform(ctm.inverse()); }
function placeTip(tip, evt, text){
  if(!text){ tip.style.display='none'; return; }
  tip.textContent=text; tip.style.display='block';
  var x=evt.clientX+14, y=evt.clientY+16, tw=tip.offsetWidth||180, th=tip.offsetHeight||28;
  if(x+tw+10>window.innerWidth) x=evt.clientX-tw-12;
  if(y+th+10>window.innerHeight) y=evt.clientY-th-12;
  if(x<8)x=8; if(y<8)y=8;
  tip.style.left=x+'px'; tip.style.top=y+'px';
}
function tipAt(evt){
  var tip=document.getElementById('ftip'); if(!tip)return;
  if(isoOrbiting){ tip.style.display='none'; return; }
  var hit=evt.target&&evt.target.closest&&evt.target.closest('[data-etip]');
  if(hit){ placeTip(tip, evt, hit.getAttribute('data-etip')); return; }
  if(isoView||fpView){ tip.style.display='none'; return; }
  var loc=svgLoc(evt); if(!loc){ tip.style.display='none'; return; }
  var c=Math.floor((loc.x-GX)/CS), r=Math.floor((loc.y-GY)/CS);
  var it=furniture.get(c+':'+r), nt=notes.get(c+':'+r);
  if(it){ placeTip(tip, evt, itemTipText(it.t)+(nt?' · 📌 '+nt:'')); return; }
  if(nt){ placeTip(tip, evt, '📌 '+nt); return; }
  tip.style.display='none';
}
(function(){ var s=document.getElementById('svg'); function hide(){ var t=document.getElementById('ftip'); if(t)t.style.display='none'; }
  // pointer events (#15): hover tips for mouse + pen; touch has no hover
  s.addEventListener('pointermove',function(e){ if(e.pointerType==='touch')return; tipAt(e); }); s.addEventListener('pointerleave',hide); s.addEventListener('pointerdown',function(e){ if(e.pointerType==='touch') hide(); }); })();
// measured wall length labels (#2): single click is swallowed, double-click edits
window.addEventListener('click',function(e){ var g=e.target&&e.target.closest&&e.target.closest('.dimhot'); if(g){ e.stopPropagation(); e.preventDefault(); } },true);
window.addEventListener('dblclick',function(e){ var g=e.target&&e.target.closest&&e.target.closest('.dimhot'); if(g){ e.stopPropagation(); e.preventDefault(); editRunLength(g.getAttribute('data-run')); } },true);
// 2D pinch-zoom on touch (#15) — 3D already has its own
(function pinch2D(){
  var pr=document.querySelector('.panel-right'); if(!pr)return; var P=new Map(), d0=0, z0=1;
  function dist(){ var a=[...P.values()]; return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1; }
  pr.addEventListener('pointerdown',function(e){ if(e.pointerType!=='touch'||isoView)return; P.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(P.size===2){ d0=dist(); z0=zoom; } },true);
  pr.addEventListener('pointermove',function(e){ if(!P.has(e.pointerId))return; P.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(P.size===2&&!isoView){ zoom=Math.max(0.35,Math.min(4,z0*dist()/d0)); applyZoom(); } },true);
  function up(e){ P.delete(e.pointerId); } pr.addEventListener('pointerup',up,true); pr.addEventListener('pointercancel',up,true);
})();
// ---- static share links (S3-friendly, no backend) ----
var SHARE_MAX=14000; // keep under common browser URL limits
function b64utf8Encode(str){
  var bytes=new TextEncoder().encode(str), bin='';
  for(var i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function b64utf8Decode(b64){
  b64=b64.replace(/-/g,'+').replace(/_/g,'/'); while(b64.length%4) b64+='=';
  var bin=atob(b64), bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function qparams(){ return new URLSearchParams(location.search); }
function hashparams(){
  var h=(location.hash||'').replace(/^#/,''), o={};
  if(!h)return o;
  function dec(s){ try{ return decodeURIComponent(s); }catch(e){ return s; } }
  if(h.indexOf('=')===-1 && h.indexOf('&')===-1){ o.p=h; return o; }
  h.split('&').forEach(function(pair){ var i=pair.indexOf('='); if(i<0)o[dec(pair)]='1'; else o[dec(pair.slice(0,i))]=dec(pair.slice(i+1)); });
  return o;
}
function setViewOnly(on, reason){
  viewOnly=!!on;
  document.querySelector('.app').classList.toggle('viewonly', viewOnly);
  var t=document.getElementById('sharebannerTxt');
  if(t)t.textContent=reason||(viewOnly?'Read-only shared plan — zoom / layers / analyze OK':'');
  var sb=document.getElementById('sbmode'); if(sb&&viewOnly)sb.textContent='View only';
}
// ---- compressed share links (#13): #z=<deflate-raw base64url>; #p= still accepted ----
var SHARE_SOFT=2000; // chat apps / email clients often cut links beyond ~2k
function bytesToB64u(bytes){ var bin='', i, CH=0x8000; for(i=0;i<bytes.length;i+=CH) bin+=String.fromCharCode.apply(null, bytes.subarray(i,i+CH)); return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function b64uToBytes(b64){ b64=b64.replace(/-/g,'+').replace(/_/g,'/'); while(b64.length%4) b64+='='; var bin=atob(b64), out=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i); return out; }
function canDeflate(){ return typeof CompressionStream==='function' && typeof DecompressionStream==='function'; }
async function deflateText(str){ var cs=new CompressionStream('deflate-raw'); var buf=await new Response(new Blob([new TextEncoder().encode(str)]).stream().pipeThrough(cs)).arrayBuffer(); return new Uint8Array(buf); }
async function inflateText(bytes){ var ds=new DecompressionStream('deflate-raw'); return await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text(); }
async function buildShareUrlAsync(asView){
  if(!canDeflate()) return buildShareUrl(asView);
  var payload=bytesToB64u(await deflateText(snap()));
  var url=new URL(location.href); url.search=''; if(asView) url.searchParams.set('mode','view');
  url.hash='z='+payload;
  return { url:url.toString(), len:url.toString().length, payloadLen:payload.length, compressed:true };
}
function buildShareUrl(asView){
  var payload=b64utf8Encode(snap());
  var url=new URL(location.href);
  url.search='';
  if(asView) url.searchParams.set('mode','view');
  else url.searchParams.delete('mode');
  url.searchParams.delete('planUrl');
  url.hash='p='+payload;
  return { url:url.toString(), len:url.toString().length, payloadLen:payload.length };
}
function copyText(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
  return new Promise(function(resolve,reject){ var ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); resolve(); }catch(e){ reject(e); } finally{ document.body.removeChild(ta); } });
}
function showShareResult(info, label){
  var hint=document.getElementById('shareHint');
  if(info.len>SHARE_SOFT && info.len<=SHARE_MAX && hint){ hint.style.display='block'; hint.textContent=(label||'Share link')+' copied ('+info.len+' chars'+(info.compressed?', compressed':'')+'). Over ~2,000 chars some chat apps cut links — for WhatsApp/email prefer Download JSON + ?planUrl='; return; }
  if(info.len>SHARE_MAX){
    if(hint){ hint.style.display='block'; hint.innerHTML='Link is long ('+info.len+' chars) — some apps may truncate it. Prefer <b>Download JSON</b> + host it, then share <code>?planUrl=...</code> &amp; <code>mode=view</code>.'; }
    toast('Link very long — may break in chat apps');
  } else if(hint){ hint.style.display='block'; hint.textContent=(label||'Share link')+' copied ('+info.len+' chars). Host this HTML on S3, then send the link.'; }
}
function doCopyShare(asView){
  var p=buildShareUrlAsync(asView), label=asView?'View-only link':'Editable share link';
  function fail(u){ var hint=document.getElementById('shareHint'); if(hint){ hint.style.display='block'; hint.textContent=u; } toast('Copy failed — link shown below'); }
  // Safari keeps the user gesture only if the clipboard write starts synchronously
  if(navigator.clipboard&&navigator.clipboard.write&&typeof ClipboardItem==='function'){
    var item=new ClipboardItem({'text/plain':p.then(function(i){ return new Blob([i.url],{type:'text/plain'}); })});
    navigator.clipboard.write([item]).then(function(){ return p; }).then(function(info){ showShareResult(info,label); toast(label+' copied'); })
      .catch(function(){ p.then(function(info){ copyText(info.url).then(function(){ showShareResult(info,label); toast(label+' copied'); }).catch(function(){ fail(info.url); }); }); });
    return;
  }
  p.then(function(info){ copyText(info.url).then(function(){ showShareResult(info,label); toast(label+' copied'); }).catch(function(){ fail(info.url); }); });
}
function downloadPlanJson(){
  var blob=new Blob([snap()],{type:'application/json'}); var a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=(projectName||'floor_plan').replace(/\s+/g,'_')+'.json'; a.click(); toast('JSON downloaded');
}
// The visitor's own saved plan is copied here before a shared plan can replace it.
function keepOwnPlan(){ try{ var s=localStorage.getItem(LSKEY); if(s){ localStorage.setItem(LSKEY+'_preshare', s); return true; } }catch(e){} return false; }
function restorePreShare(){
  var s=null; try{ s=localStorage.getItem(LSKEY+'_preshare'); }catch(e){}
  if(!s){ toast('No earlier plan saved in this browser'); return; }
  if(viewOnly){ toast('Open an editable copy first'); return; }
  if(loadPlanFromText(s)){ render(); saveLS(); toast('Restored your plan from before the shared link'); }
}
// drop share parameters so a reload keeps the visitor's edits instead of re-applying the link
function stripShareUrl(){
  try{ var u=new URL(location.href); ['mode','planUrl','plan','p','z'].forEach(function(k){ u.searchParams.delete(k); }); u.hash=''; window.history.replaceState(null,'', u.pathname+u.search); }catch(e){}
}
function applySharedPlan(jsonStr, opts){
  opts=opts||{};
  function bad(msg){ fromShare=false; toast(msg||'Invalid plan data'); return false; }
  var parsed=extractPlanJson(jsonStr);
  if(!parsed.ok) return bad(parsed.err==='BIM JSON, not a plan'?'That is BIM JSON, not a plan file':'');
  var n, before=snap(), kept=false;
  try{
    n=normalizePlanObject(parsed.obj);
    if(!n) return bad();
    if(!opts.viewOnly){ kept=keepOwnPlan(); pushHist(); }
    applyNormalizedPlan(n);
  }catch(e){ console.warn(e); try{ restore(before); }catch(e2){} return bad(); }
  if(opts.viewOnly){ fromShare=true; setViewOnly(true, 'Read-only shared plan — zoom / layers / analyze / export OK'); }
  else { fromShare=false; setViewOnly(false); stripShareUrl(); saveLS(); }
  syncFace(); setMode(viewOnly?'inspect':'door'); render(); applyZoom();
  toast(opts.viewOnly?'Opened shared plan (view only)':kept?'Opened shared plan — Undo brings back your own plan':'Opened shared plan');
  return true;
}
function openEditableCopy(){
  keepOwnPlan();
  fromShare=false; setViewOnly(false);
  stripShareUrl();
  saveLS(); setMode('door'); render(); toast('Editable copy — saves in this browser now');
}
async function loadPlanFromUrl(url, view){
  if(!url){ toast('Enter a plan JSON URL'); return; }
  try{
    var res=await fetch(url,{credentials:'omit'});
    if(!res.ok) throw new Error('HTTP '+res.status);
    var text=await res.text();
    var j=text.trim();
    if(j.charAt(0)!=='{'){ try{ j=JSON.stringify(JSON.parse(j)); }catch(e){} }
    // allow raw snap or {wrapped}
    applySharedPlan(j, {viewOnly:view});
  }catch(e){ fromShare=false; toast('Could not load URL (CORS or network)'); console.warn(e); }
}
function bootFromShare(){
  var qp=qparams(), hp=hashparams();
  var mode=(qp.get('mode')||hp.mode||'').toLowerCase();
  var planUrl=qp.get('planUrl')||qp.get('plan')||hp.planUrl||'';
  var packed=qp.get('p')||hp.p||'';
  if(planUrl){
    fromShare=true; // no saving until the remote plan has arrived (or failed)
    var urlView = mode!=='edit'; // default view-only for remote JSON
    loadPlanFromUrl(planUrl, urlView);
    return true;
  }
  var zpacked=qp.get('z')||hp.z||'';
  if(zpacked){
    var zView = mode==='view'||mode==='readonly'||mode==='ro';
    fromShare=true;
    Promise.resolve().then(function(){ return inflateText(b64uToBytes(zpacked)); }).then(function(json){ applySharedPlan(json,{viewOnly:zView}); })
      .catch(function(e){ fromShare=false; toast('Share link data corrupt'); console.warn(e); });
    return true;
  }
  if(packed){
    try{
      var json=b64utf8Decode(packed);
      var packedView = mode==='view'||mode==='readonly'||mode==='ro';
      applySharedPlan(json, {viewOnly:packedView});
      return true;
    }catch(e){ toast('Share link data corrupt'); console.warn(e); }
  }
  if(mode==='view'||mode==='readonly'||mode==='ro'){ setViewOnly(true, 'View-only mode'); return false; }
  return false;
}
['btnShareLink','btnShareLink2','btnShareAgain'].forEach(function(id){ var el=document.getElementById(id); if(el)el.onclick=function(){ doCopyShare(false); }; });
['btnShareView','btnShareView2'].forEach(function(id){ var el=document.getElementById(id); if(el)el.onclick=function(){ doCopyShare(true); }; });
document.getElementById('btnExportJson').onclick=downloadPlanJson;
function importJsonText(text){
  if(!text){ toast('Empty file'); return; }
  if(loadPlanFromText(text)){ saveLS(); render(); toast('Plan loaded from JSON'); }
}
function importJsonFile(file){
  if(!file) return;
  var r=new FileReader();
  r.onload=function(){ importJsonText(r.result); };
  r.onerror=function(){ toast('Could not read file'); };
  r.readAsText(file);
}
function exportSchedCsv(){
  var rows=[['Kind','ID','Type','Edge','Detail']];
  doors.forEach(function(v,k){ var a=k.split(':'),t=a[0]; var sw=(t==='h')?((v.s===0||v.s===2)?'swings down':'swings up'):((v.s===0||v.s===2)?'swings right':'swings left');
    rows.push(['Door',doorCode(v,k),isCompoundEdge(k)?'Gate':'Door',(t==='h'?'H':'V')+' '+a[1]+','+a[2],sw]); });
  windows.forEach(function(ty,k){ var a=k.split(':'); rows.push(['Window',winCode(k),winKindName(ty),(a[0]==='h'?'H':'V')+' '+a[1]+','+a[2],'window']); });
  furniture.forEach(function(v,k){ if(typeof ELEC_TYPES==='undefined'||!ELEC_TYPES[v.t]) return; rows.push(['Electrical',k,FNAME[v.t]||v.t,k,'']); });
  function csvEsc(s){ s=String(s==null?'':s); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }
  var csv=rows.map(function(r){ return r.map(csvEsc).join(','); }).join('\n');
  var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download=(projectName||'floor_plan').replace(/\s+/g,'_')+'_schedules.csv'; a.click(); toast('Schedules CSV saved');
}
var _jf=document.getElementById('jsonFile'), _boj=document.getElementById('btnOpenJson');
if(_boj&&_jf){ _boj.onclick=function(){ _jf.click(); }; _jf.onchange=function(){ importJsonFile(_jf.files&&_jf.files[0]); _jf.value=''; }; }
var _brl=document.getElementById('btnRecoverLast'); if(_brl)_brl.onclick=restoreLastGood;
var _bsc=document.getElementById('btnSchedCsv'); if(_bsc)_bsc.onclick=exportSchedCsv;
var _bjw=document.getElementById('btnJoinWalls'); if(_bjw)_bjw.onclick=function(){ pushHist(); var n=cleanWalls(); saveLS(); render(); toast(n?('Joined '+n+' wall gap'+(n>1?'s':'')):'No 1-cell gaps to join'); };
var _bft=document.getElementById('btnFurnTypical'); if(_bft)_bft.onclick=function(){ pushHist(); var n=seedFurnLayout(true); saveLS(); render(); toast(n?('Typical furniture: '+n+' items'):'No rooms to furnish'); };
document.addEventListener('dragover',function(e){ if(e.dataTransfer&&e.dataTransfer.types&&[].indexOf.call(e.dataTransfer.types,'Files')>=0) e.preventDefault(); });
document.addEventListener('drop',function(e){
  var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]; if(!f) return;
  var name=(f.name||'').toLowerCase(); if(!/\.json$/.test(name)&&f.type!=='application/json') return;
  e.preventDefault(); importJsonFile(f);
});
document.getElementById('btnEditCopy').onclick=openEditableCopy;
document.getElementById('btnLoadUrl').onclick=function(){ var v=(document.getElementById('planUrlIn').value||'').trim(); var qp=qparams(); loadPlanFromUrl(v, (qp.get('mode')||'view')!=='edit'); };

