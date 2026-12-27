/* Floor Plan Studio — sheets. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- layers, scale, schedule, print ----
Object.keys(LY).forEach(function(key){ var el=document.getElementById('ly_'+key); if(el){ el.checked=LY[key]; el.onchange=function(){ if(key==='elecOnly'){ setElecOnly(el.checked); return; } LY[key]=el.checked; if(key==='wire'&&LY.wire) LY.xray=false; if(key==='xray'&&LY.xray) LY.wire=false; var sunctl=document.getElementById('sunctl'); if(sunctl)sunctl.style.display=(LY.sun||LY.shadow)?'flex':'none'; if(key==='slab'||key==='bathslab'||key==='compound'||key==='names'||key==='codes'||key==='chajja'||key==='grill'||key==='sash'||key==='rail'||key==='ssroof'||key==='wire'||key==='xray'||key==='stylefin') syncViewBtns(); render(); }; } });
var sc=document.getElementById('scaleft'); if(sc){ sc.value=ftPerCell; sc.oninput=function(){ var v=parseFloat(sc.value); if(v>=1&&v<=20&&!viewOnly){ ftPerCell=v; render(); saveLS(); } }; sc.onfocus=function(){ if(!viewOnly) pushHist(); }; }
var sh=document.getElementById('sunhour'); if(sh){ sh.value=sunHour; sh.oninput=function(){ sunHour=parseFloat(sh.value)||12; syncSunUI(); if(LY.sun||LY.shadow)render(); }; }
(function initSunFields(){
  var d=new Date(); sunDateStr=d.toISOString().slice(0,10);
  var sd=document.getElementById('sundate'); if(sd){ sd.value=sunDateStr; sd.onchange=function(){ sunDateStr=sd.value; if(LY.sun||LY.shadow)render(); }; }
  var la=document.getElementById('sunlat'); if(la){ la.value=sunLat; la.onchange=function(){ sunLat=parseFloat(la.value)||19.9; if(LY.sun||LY.shadow)render(); }; }
  var lo=document.getElementById('sunlon'); if(lo){ lo.value=sunLon; lo.onchange=function(){ sunLon=parseFloat(lo.value)||79.2; if(LY.sun||LY.shadow)render(); }; }
  var fs=document.getElementById('finishSel'); if(fs){ fs.value=finishVariant; fs.onchange=function(){ applyFinishVariant(fs.value); render(); }; }
  if(typeof refreshRoomKey==='function') refreshRoomKey();
})();
// ---- Door / window schedule with sizes (#9) ----
var DOOR_H_FT=7, WIN_NOM={S:[4,3],A:[4,3],F:[4,3],C:[4,3],V:[2,6]}; // [height, sill] ft, nominal
function openingWidthFt(k, ty){ var w=ftPerCell; if(ty!=null&&winAspect(ty)==='vertical') w=ftPerCell*0.52; return w; }
function roomNameAt(c,r){ var rm=(computeRooms()||[]).filter(function(x){ return x.cells.some(function(q){ return q[0]===c&&q[1]===r; }); })[0]; return rm&&rm.label?rm.label:''; }
function openingRooms(k){ var sc=edgeSideCells(k), a=cellInGrid(sc[0][0],sc[0][1])?roomNameAt(sc[0][0],sc[0][1]):'', b=cellInGrid(sc[1][0],sc[1][1])?roomNameAt(sc[1][0],sc[1][1]):''; return [a,b].filter(Boolean).join(' / ')||'Outside'; }
function scheduleData(){
  var D=[], W=[];
  doors.forEach(function(v,k){ var gate=isCompoundEdge(k); D.push({code:doorCode(v,k), type:gate?('Gate '+(doorGateKind(v,k)||'')).trim():'Door (single leaf)', w:openingWidthFt(k), h:gate?SITE.compoundH||5:DOOR_H_FT, where:openingRooms(k), thk:wallThkIn(k)}); });
  windows.forEach(function(ty,k){ var t=winType(ty), nm=WIN_NOM[t]||WIN_NOM.S; W.push({code:winCode(k), type:winKindName(ty), w:openingWidthFt(k,ty), h:nm[0], sill:nm[1], where:openingRooms(k), grill:winHasGrill(ty), chajja:winHasChajja(ty)}); });
  function byCode(a,b){ return String(a.code).localeCompare(String(b.code),undefined,{numeric:true}); }
  D.sort(byCode); W.sort(byCode);
  // grouped (type + size) counts, like a drawing-sheet schedule
  function group(list, keyf){ var g={}, out=[]; list.forEach(function(x){ var k=keyf(x); if(!g[k]){ g[k]={row:x, n:0, codes:[]}; out.push(g[k]); } g[k].n++; g[k].codes.push(x.code); }); return out; }
  return {doors:D, windows:W,
    doorGroups:group(D,function(x){ return x.type+'|'+x.w+'|'+x.h; }),
    winGroups:group(W,function(x){ return x.type+'|'+x.w+'|'+x.h+'|'+x.sill; })};
}
function scheduleHtml(compact){
  var S=scheduleData(), td='style="border-bottom:1px solid #cfd8dc;padding:2px 4px"', h='';
  h+='<table style="width:100%;border-collapse:collapse;font-size:11px"><tr style="text-align:left"><th>Mark</th><th>Type</th><th>W × H</th><th>Qty</th>'+(compact?'':'<th>Location</th>')+'</tr>';
  S.doorGroups.forEach(function(g){ var r=g.row; h+='<tr><td '+td+'>'+esc(g.codes.join(', '))+'</td><td '+td+'>'+esc(r.type)+'</td><td '+td+'>'+fmtLen(r.w)+' × '+fmtLen(r.h)+'</td><td '+td+'>'+g.n+'</td>'+(compact?'':'<td '+td+'>'+esc(S.doors.filter(function(d){return g.codes.indexOf(d.code)>=0;}).map(function(d){return d.where;}).join('; '))+'</td>')+'</tr>'; });
  S.winGroups.forEach(function(g){ var r=g.row; h+='<tr><td '+td+'>'+esc(g.codes.join(', '))+'</td><td '+td+'>'+esc(r.type)+' · sill '+fmtLen(r.sill)+'</td><td '+td+'>'+fmtLen(r.w)+' × '+fmtLen(r.h)+'</td><td '+td+'>'+g.n+'</td>'+(compact?'':'<td '+td+'>'+esc(S.windows.filter(function(d){return g.codes.indexOf(d.code)>=0;}).map(function(d){return d.where;}).join('; '))+'</td>')+'</tr>'; });
  h+='</table><div style="font-size:10px;color:#78909c;margin-top:4px">Widths are clear openings on the '+fmtLen(ftPerCell)+' grid; heights/sills nominal. '+esc(unitsNote())+'.</div>';
  return h;
}
function scheduleCsv(){
  var S=scheduleData(), L=[['Mark','Category','Type','Width','Height','Sill','Location','Wall thickness'].join(',')];
  function c(v){ v=String(v==null?'':v); if(/^[=+\-@\t\r]/.test(v)) v="'"+v; // spreadsheet formula injection
    return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
  S.doors.forEach(function(d){ L.push([d.code,'Door',d.type,fmtLen(d.w),fmtLen(d.h),'',d.where,fmtIn(d.thk)].map(c).join(',')); });
  S.windows.forEach(function(w){ L.push([w.code,'Window',w.type,fmtLen(w.w),fmtLen(w.h),fmtLen(w.sill),w.where,''].map(c).join(',')); });
  return L.join('\n');
}
function downloadScheduleCsv(){ var blob=new Blob([scheduleCsv()],{type:'text/csv'}), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=(projectName||'plan').replace(/[^\w\-]+/g,'_')+'_door_window_schedule.csv'; a.click(); toast('Schedule CSV downloaded'); }
function updateSchedule(){ var el=document.getElementById('sched'); if(!el)return; el.innerHTML=scheduleHtml(false)+'<div style="margin-top:6px"><button type="button" id="schedCsv">⬇ Schedule CSV</button></div>'; var b=document.getElementById('schedCsv'); if(b) b.onclick=downloadScheduleCsv; }
function updateBOQ(){ var el=document.getElementById('boq'); if(!el)return; var fc={}; furniture.forEach(function(v){ fc[v.t]=(fc[v.t]||0)+1; });
  var NAMES={bed:'Beds',sofa:'Sofas',chair:'Chairs',table:'Tables',dining:'Dining tables',wardrobe:'Wardrobes',dresser:'Dressers',tv:'TV units',counter:'Counter units',stove:'Stoves',sink:'Sinks',fridge:'Fridges',wc:'WCs',basin:'Wash basins',shower:'Showers',tub:'Bathtubs',plant:'Plants',fan:'Ceiling fans',light:'Lights',desk:'Desks',shelf:'Shelves',rug:'Rugs',swing:'Swings',partition:'Partitions',car:'Cars',outlet:'Electrical outlets',ac:'AC units',shaft:'Service shafts',column:'Columns'};
  var wc={S:0,A:0,V:0,F:0,C:0}; windows.forEach(function(t){ var k=winType(t); wc[k]=(wc[k]||0)+1; });
  var h='<table style="width:100%;border-collapse:collapse;font-size:11px"><tr style="text-align:left"><th>Item</th><th>Qty</th></tr>';
  Object.keys(NAMES).forEach(function(k){ if(fc[k])h+='<tr><td>'+NAMES[k]+'</td><td>'+fc[k]+'</td></tr>'; });
  if(typeof ELEC_TYPES!=='undefined') Object.keys(fc).forEach(function(k){ if(ELEC_TYPES[k]) h+='<tr><td>'+(FNAME[k]||k)+'</td><td>'+fc[k]+'</td></tr>'; });
  h+='<tr><td>Doors</td><td>'+doors.size+'</td></tr>';
  if(wc.S) h+='<tr><td>Sliding windows</td><td>'+wc.S+'</td></tr>';
  if(wc.A) h+='<tr><td>Awning windows</td><td>'+wc.A+'</td></tr>';
  if(wc.V) h+='<tr><td>Ventilators</td><td>'+wc.V+'</td></tr>';
  if(wc.F) h+='<tr><td>Fixed windows</td><td>'+wc.F+'</td></tr>';
  if(wc.C) h+='<tr><td>Clerestory (slider + upper)</td><td>'+wc.C+'</td></tr>';
  h+='<tr><td>Staircases</td><td>'+(stairs.size?1:0)+'</td></tr>';
  h+='</table>'; el.innerHTML=h; }
// ---- Print sheet: ISO paper, true scale, title block, scale bar, schedule (#8) ----
function scaleBarSvg(mmPerFt){
  // graphic scale bar in paper mm: 0..5 m (metric) or 0..20 ft
  var metric=isMetric(), seg=metric?1/0.3048:5, n=metric?5:4, unit=metric?'m':'ft', segMm=seg*mmPerFt, w=segMm*n, h=2.4, out='';
  out+='<svg xmlns="http://www.w3.org/2000/svg" width="'+(w+14)+'mm" height="10mm" viewBox="-2 -5 '+(w+14)+' 10" style="display:block">';
  for(var i=0;i<n;i++) out+='<rect x="'+(i*segMm)+'" y="0" width="'+segMm+'" height="'+h+'" fill="'+(i%2?'#fff':'#263238')+'" stroke="#263238" stroke-width="0.2"/>';
  for(i=0;i<=n;i++) out+='<text x="'+(i*segMm)+'" y="-1" font-size="2.2" text-anchor="middle" font-family="Arial">'+(metric?i:i*seg)+'</text>';
  out+='<text x="'+(w+3)+'" y="2.2" font-size="2.4" font-family="Arial">'+unit+'</text></svg>';
  return out;
}
function printPlan(){
  var s=document.getElementById('svg').cloneNode(true); s.querySelectorAll('.edgehot,.cellhot,.doorhit,.winhit,.railhit,.notepin').forEach(function(n){n.remove();});
  s.removeAttribute('style'); s.setAttribute('class','');
  var vb=(s.getAttribute('viewBox')||('0 0 '+OUTW+' '+OUTH)).split(/[\s,]+/).map(Number), vbW=vb[2]||OUTW, vbH=vb[3]||OUTH;
  var sheet=SHEETS[PROJ.sheet]||SHEETS.A3, scale=PROJ.scale||100, margin=10, tbW=78;
  var mmPerFt=MM_PER_FT/scale, planW=vbW/pxPerFt()*mmPerFt, planH=vbH/pxPerFt()*mmPerFt;
  function fits(pw,ph){ return planW<=pw-2*margin-tbW-4 && planH<=ph-2*margin; }
  var land=[sheet[0],sheet[1]], port=[sheet[1],sheet[0]], pg=fits(land[0],land[1])?land:(fits(port[0],port[1])?port:null), nts=false;
  if(!pg){ pg=land; nts=true; var k=Math.min((pg[0]-2*margin-tbW-4)/planW,(pg[1]-2*margin)/planH); planW*=k; planH*=k; mmPerFt*=k; }
  s.setAttribute('width',planW.toFixed(2)+'mm'); s.setAttribute('height',planH.toFixed(2)+'mm');
  var w=window.open('','_blank'); if(!w){ toast('Allow pop-ups to print/PDF'); return; }
  var svgStr=new XMLSerializer().serializeToString(s), title=esc(projectName||'Floor Plan'), date=new Date().toLocaleDateString('en-GB');
  var orient=pg[0]>pg[1]?'landscape':'portrait';
  function row(k,v){ return '<tr><td class="k">'+k+'</td><td>'+v+'</td></tr>'; }
  var tb='<div class="tb">'
    +'<div class="tbh">'+title+'</div>'
    +'<table>'+row('Drawing','Ground floor plan')+row('Drg no.',esc(PROJ.dwg))+row('Rev',esc(PROJ.rev))+row('Scale',nts?'NOT TO SCALE (fitted)':'1:'+scale+' @ '+esc(PROJ.sheet))+row('Date',date)
    +(PROJ.owner?row('Owner',esc(PROJ.owner)):'')+(PROJ.by?row('Drawn',esc(PROJ.by)):'')
    +row('Plot',fmtLen(SITE.plotL)+' × '+fmtLen(SITE.plotW))+row('Building',fmtLen(SITE.bldgL)+' × '+fmtLen(SITE.bldgW))
    +row('Walls',fmtIn(PROJ.wallExt)+' ext · '+fmtIn(PROJ.wallInt)+' int')+row('Stair code',esc(stairCode().name))+'</table>'
    +'<div class="sb">'+(nts?'':scaleBarSvg(mmPerFt))+'</div>'
    +'<div class="nt">NOTES<br>1. '+esc(unitsNote())+'.<br>2. Do not scale; use written dimensions.<br>3. North as shown by arrow.<br>4. Door/window schedule on sheet 2.</div>'
    +'</div>';
  var p1='<section class="pg"><div class="frame"><div class="plan">'+svgStr+'</div>'+tb+'</div></section>';
  var p2='<section class="pg"><div class="frame col"><div class="tbh">'+title+' — Door &amp; window schedule <span style="font-weight:400;font-size:9pt">('+esc(PROJ.dwg)+'-S · '+esc(PROJ.rev)+')</span></div>'+scheduleHtml(false)+'</div></section>';
  var css='@page{size:'+PROJ.sheet+' '+orient+';margin:0}html,body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#263238}'
    +'.pg{width:'+pg[0]+'mm;height:'+pg[1]+'mm;box-sizing:border-box;padding:'+margin+'mm;page-break-after:always;overflow:hidden}'
    +'.frame{width:100%;height:100%;box-sizing:border-box;border:0.5mm solid #263238;display:flex}.frame.col{flex-direction:column;padding:4mm;gap:3mm}'
    +'.plan{flex:1;display:flex;align-items:center;justify-content:center}'
    +'.tb{width:'+tbW+'mm;border-left:0.35mm solid #263238;display:flex;flex-direction:column;font-size:8pt}'
    +'.tbh{font-weight:700;font-size:12pt;padding:3mm;border-bottom:0.25mm solid #263238}.tb table{border-collapse:collapse;width:100%}'
    +'.tb td{border-bottom:0.15mm solid #b0bec5;padding:1.2mm 2mm;vertical-align:top}.tb td.k{color:#607d8b;width:22mm}'
    +'.sb{padding:3mm 2mm}.nt{margin-top:auto;padding:2mm;border-top:0.25mm solid #263238;font-size:7pt;line-height:1.5}'
    +'@media screen{body{background:#9aa}.pg{background:#fff;margin:8mm auto;box-shadow:0 2px 12px rgba(0,0,0,.3)}}';
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+title+' — '+esc(PROJ.dwg)+'</title><style>'+css+'</style></head><body>'+p1+p2+'<scr'+'ipt>window.onload=function(){setTimeout(function(){window.print();},300);}</scr'+'ipt></body></html>');
  w.document.close();
  if(nts) toast('Plan does not fit '+PROJ.sheet+' at 1:'+scale+' — printed fitted (NTS)');
}
var pb=document.getElementById('printbtn'); if(pb)pb.onclick=printPlan;
document.getElementById('btniso').onclick=function(){ isoView=!isoView; if(isoView&&fpView) fpView=false; syncIsoChrome(); var ap=document.getElementById('apal'); if(ap&&!viewOnly) ap.classList.toggle('show', isoView||mode==='animate'); render(); };
var isoh=document.getElementById('isoh'); if(isoh)isoh.oninput=function(){ isoWallH=parseFloat(isoh.value)||0.62; if(isoView)render(); };
function syncViewBtns(){
  var a=document.getElementById('btnSlab'), b=document.getElementById('btnBathSlab'), c=document.getElementById('btnCompound');
  var n=document.getElementById('btnNames'), cd=document.getElementById('btnCodes'), ch=document.getElementById('btnChajja'), gr=document.getElementById('btnGrill'), sa=document.getElementById('btnSash'), ra=document.getElementById('btnRail');
  var wr=document.getElementById('btnWire'), ss=document.getElementById('btnSsRoof'), stf=document.getElementById('btnStyleFin');
  if(a)a.classList.toggle('on', !!LY.slab);
  if(b)b.classList.toggle('on', !!LY.bathslab);
  if(c)c.classList.toggle('on', !!LY.compound);
  if(n)n.classList.toggle('on', !!LY.names);
  if(cd)cd.classList.toggle('on', !!LY.codes);
  if(ch)ch.classList.toggle('on', !!LY.chajja);
  if(gr)gr.classList.toggle('on', !!LY.grill);
  if(sa)sa.classList.toggle('on', LY.sash!==false);
  if(ra)ra.classList.toggle('on', !!LY.rail);
  if(ss)ss.classList.toggle('on', !!LY.ssroof);
  if(stf)stf.classList.toggle('on', !!LY.stylefin);
  if(wr)wr.classList.toggle('on', !!LY.wire);
  var ca=document.getElementById('ly_slab'), cb=document.getElementById('ly_bathslab'), cc=document.getElementById('ly_compound');
  var cn=document.getElementById('ly_names'), ccd=document.getElementById('ly_codes'), cch=document.getElementById('ly_chajja'), cg=document.getElementById('ly_grill'), cs=document.getElementById('ly_sash'), cr=document.getElementById('ly_rail');
  var cw=document.getElementById('ly_wire'), cx=document.getElementById('ly_xray'), css=document.getElementById('ly_ssroof');
  if(ca)ca.checked=!!LY.slab; if(cb)cb.checked=!!LY.bathslab; if(cc)cc.checked=!!LY.compound;
  if(cn)cn.checked=!!LY.names; if(ccd)ccd.checked=!!LY.codes; if(cch)cch.checked=!!LY.chajja; if(cg)cg.checked=!!LY.grill; if(cs)cs.checked=LY.sash!==false; if(cr)cr.checked=!!LY.rail;
  if(cw)cw.checked=!!LY.wire; if(cx)cx.checked=!!LY.xray; if(css)css.checked=!!LY.ssroof;
  var cst=document.getElementById('ly_stylefin'); if(cst)cst.checked=!!LY.stylefin;
}
var _btnWire=document.getElementById('btnWire'); if(_btnWire)_btnWire.onclick=function(){ LY.wire=!LY.wire; if(LY.wire) LY.xray=false; syncViewBtns(); render(); toast(LY.wire?'Wireframe — edges only':'Solid 3D'); };
var _btnSlab=document.getElementById('btnSlab'); if(_btnSlab)_btnSlab.onclick=function(){ LY.slab=!LY.slab; syncViewBtns(); render(); toast(LY.slab?'Roof slab over N/E/W setback · front yard open':'Building slab hidden'); };
var _btnSsRoof=document.getElementById('btnSsRoof'); if(_btnSsRoof)_btnSsRoof.onclick=function(){ LY.ssroof=!LY.ssroof; if(LY.ssroof) LY.slab=true; syncViewBtns(); render(); toast(LY.ssroof?'Modern roof — SS rail on all slab edges':'Default roof — 3 ft parapet, SS at the well'); };
var _btnBathSlab=document.getElementById('btnBathSlab'); if(_btnBathSlab)_btnBathSlab.onclick=function(){ LY.bathslab=!LY.bathslab; syncViewBtns(); render(); toast(LY.bathslab?'Bath mini-slabs on':'Bath mini-slabs hidden'); };
var _btnStyleFin=document.getElementById('btnStyleFin'); if(_btnStyleFin)_btnStyleFin.onclick=function(){ LY.stylefin=!LY.stylefin; syncViewBtns(); render(); toast(LY.stylefin?'Cost-save style: hall accent · kitchen splash · bath wet/dado':'Wall style hidden'); };
var _btnCompound=document.getElementById('btnCompound'); if(_btnCompound)_btnCompound.onclick=function(){ LY.compound=!LY.compound; syncViewBtns(); render(); toast(LY.compound?'Compound wall on':'Compound wall hidden'); };
var _btnNames=document.getElementById('btnNames'); if(_btnNames)_btnNames.onclick=function(){ LY.names=!LY.names; syncViewBtns(); render(); toast(LY.names?'Room names on':'Room names hidden'); };
var _btnCodes=document.getElementById('btnCodes'); if(_btnCodes)_btnCodes.onclick=function(){ LY.codes=!LY.codes; syncViewBtns(); render(); toast(LY.codes?'Door / window codes on':'Codes hidden — building only'); };
var _btnChajja=document.getElementById('btnChajja'); if(_btnChajja)_btnChajja.onclick=function(){ LY.chajja=!LY.chajja; syncViewBtns(); render(); toast(LY.chajja?'Chajjas on':'Chajjas hidden'); };
var _btnGrill=document.getElementById('btnGrill'); if(_btnGrill)_btnGrill.onclick=function(){ LY.grill=!LY.grill; syncViewBtns(); render(); toast(LY.grill?'Window grills on':'Grills hidden'); };
var _btnSash=document.getElementById('btnSash'); if(_btnSash)_btnSash.onclick=function(){ LY.sash=LY.sash===false; syncViewBtns(); render(); toast(LY.sash!==false?'Glass / sash on':'Sash hidden — grills stay'); };
var _btnRail=document.getElementById('btnRail'); if(_btnRail)_btnRail.onclick=function(){ LY.rail=!LY.rail; syncViewBtns(); render(); toast(LY.rail?'Porch railing on':'Porch railing hidden'); };
var _stairPlace=document.getElementById('stairplace');
if(_stairPlace) _stairPlace.querySelectorAll('[data-spl]').forEach(function(b){
  b.onclick=function(){ if(b.getAttribute('data-spl')===stairPlace){ lookStairPlace(stairPlaceSpec()); render(); return; } pushHist(); applyStairPlace(b.getAttribute('data-spl')); };
});
var _stairBar=document.getElementById('stairbar');
if(_stairBar){
  _stairBar.querySelectorAll('[data-sfv]').forEach(function(b){
    b.onclick=function(){ if(b.getAttribute('data-sfv')===stairFrontView){ lookStairFront(); render(); return; } pushHist(); applyStairFrontView(b.getAttribute('data-sfv')); };
  });
  _stairBar.querySelectorAll('[data-sst]').forEach(function(b){
    b.onclick=function(){ setStairStoreys(+b.getAttribute('data-sst')); };
  });
  _stairBar.querySelectorAll('[data-spl]').forEach(function(b){
    b.onclick=function(){ if(b.getAttribute('data-spl')===stairPlace){ lookStairPlace(stairPlaceSpec()); render(); return; } pushHist(); applyStairPlace(b.getAttribute('data-spl')); };
  });
}
document.querySelectorAll('[data-twp]').forEach(function(b){
  b.onclick=function(){ pushHist(); applyTowerDesign(b.getAttribute('data-twp')); };
});
document.querySelectorAll('[data-twb]').forEach(function(b){
  b.onclick=function(){
    towerBrush=b.getAttribute('data-twb')||'shaft';
    syncTowerBtns();
    if(mode!=='tower') setMode('tower');
    else { hint(); render(); }
    toast(towerBrush==='entry'?'Tap a tower edge to open or close the entry':towerBrush==='mumty'?'Tap a cell for the mumty':towerBrush==='erase'?'Tap a tower cell to remove it':'Tap cells to add or remove shaft');
  };
});
var _btnTowerNew=document.getElementById('btnTowerNew');
if(_btnTowerNew) _btnTowerNew.onclick=function(){ pushHist(); addEmptyTower(); setMode('tower'); render(); };
var _btnTowerDel=document.getElementById('btnTowerDel');
if(_btnTowerDel) _btnTowerDel.onclick=function(){ pushHist(); deleteActiveTower(); render(); };
var _btnTowerEdit=document.getElementById('btnTowerEdit');
if(_btnTowerEdit) _btnTowerEdit.onclick=function(){ if(!towers.length){ pushHist(); addEmptyTower(); } setMode('tower'); render(); };
var _btnStairClimb=document.getElementById('btnStairClimb'); if(_btnStairClimb)_btnStairClimb.onclick=function(){ animStairClimb(); };
var _btnStairFloors=document.getElementById('btnStairFloors'); if(_btnStairFloors)_btnStairFloors.onclick=function(){ setStairStoreys(stairStoreys>=3?1:stairStoreys+1); };
syncViewBtns();
syncStairPlaceBtns();
syncStairFrontBtns();
function _clampPitch(v){ return Math.max(0.1, Math.min(1.45, v)); }
var _btnTop=document.getElementById('isoTop'); if(_btnTop)_btnTop.onclick=function(){ isoPitch=1.4; if(isoView)render(); };
var _btnIso=document.getElementById('isoIso'); if(_btnIso)_btnIso.onclick=function(){ resetIsoCam(); if(isoView)render(); };
var _btnRL=document.getElementById('isoRotL'); if(_btnRL)_btnRL.onclick=function(){ isoYaw-=Math.PI/12; if(isoView)render(); };
var _btnRR=document.getElementById('isoRotR'); if(_btnRR)_btnRR.onclick=function(){ isoYaw+=Math.PI/12; if(isoView)render(); };
(function(){ var sv=document.getElementById('svg'); var pointers={}, raf=0, lastTap=0, lastTapX=0, lastTapY=0;
  var pinch0=1, pinchZ=1, pan0={x:0,y:0}, panX0=0, panY0=0;
  var downId=null, downX=0, downY=0, downMoved=false, didReset=false;
  function draw(){ raf=0; if(isoView)render(); }
  function nPtrs(){ return Object.keys(pointers).length; }
  function ptsList(){ var a=[]; for(var id in pointers) a.push(pointers[id]); return a; }
  function mid(a,b){ return {x:(a.x+b.x)/2, y:(a.y+b.y)/2}; }
  function dist(a,b){ return Math.hypot(a.x-b.x, a.y-b.y); }
  sv.addEventListener('pointerdown',function(e){
    if(mode==='markup'&&markupTool==='highlight'&&!viewOnly) return;
    if(!isoView)return;
    pointers[e.pointerId]={x:e.clientX,y:e.clientY};
    isoOrbiting=true;
    var t=document.getElementById('ftip'); if(t)t.style.display='none';
    try{sv.setPointerCapture(e.pointerId);}catch(_){}
    if(nPtrs()===1){ downId=e.pointerId; downX=e.clientX; downY=e.clientY; downMoved=false; }
    if(nPtrs()===2){ var p=ptsList(); pinch0=dist(p[0],p[1])||1; pinchZ=isoZoom||1; pan0=mid(p[0],p[1]); panX0=isoPanX||0; panY0=isoPanY||0; }
    var now=Date.now();
    if(nPtrs()===1 && now-lastTap<320 && Math.hypot(e.clientX-lastTapX,e.clientY-lastTapY)<28){ didReset=true; resetIsoCam(); render(); lastTap=0; return; }
    lastTap=now; lastTapX=e.clientX; lastTapY=e.clientY;
  });
  sv.addEventListener('pointermove',function(e){
    if(!isoView||!pointers[e.pointerId])return;
    var prev=pointers[e.pointerId];
    pointers[e.pointerId]={x:e.clientX,y:e.clientY};
    if(e.pointerId===downId && Math.hypot(e.clientX-downX,e.clientY-downY)>6) downMoved=true;
    if(nPtrs()>=2){
      var p=ptsList(), d=dist(p[0],p[1])||1, m=mid(p[0],p[1]);
      isoZoom=Math.max(0.4, Math.min(4, pinchZ*(d/pinch0)));
      isoPanX=panX0+(m.x-pan0.x); isoPanY=panY0+(m.y-pan0.y);
    } else if(e.shiftKey){
      isoPanX=(isoPanX||0)+(e.clientX-prev.x); isoPanY=(isoPanY||0)+(e.clientY-prev.y);
    } else {
      isoYaw+=(e.clientX-prev.x)*0.01; isoPitch=_clampPitch(isoPitch+(e.clientY-prev.y)*0.006);
    }
    if(!raf)raf=requestAnimationFrame(draw);
  });
  function up(e){
    var wasTap = (e.pointerId===downId && !downMoved && nPtrs()===1 && !didReset);
    delete pointers[e.pointerId]; if(!nPtrs()){ isoOrbiting=false; }
    if(e.pointerId===downId) downId=null;
    if(didReset && !nPtrs()) didReset=false;
    if(wasTap && isoView && !fpView){
      try{ sv.releasePointerCapture(e.pointerId); }catch(_){}
      var els=document.elementsFromPoint?document.elementsFromPoint(e.clientX,e.clientY):[document.elementFromPoint(e.clientX,e.clientY)];
      var hit=null; for(var _i=0;_i<els.length;_i++){ var _h=els[_i]&&els[_i].closest?els[_i].closest('[data-cell]'):null; if(_h){ hit=_h; break; } }
      if(hit&&hit.dataset&&hit.dataset.cell){ var a=hit.dataset.cell.split(':'); var app=document.querySelector('.app'); if(app&&app.classList.contains('insp-closed')) app.classList.remove('insp-closed'); if(typeof doInspectCell==='function'){ doInspectCell(+a[0],+a[1]); render(); } }
    }
  }
  sv.addEventListener('pointerup',up); sv.addEventListener('pointercancel',up);
  sv.addEventListener('wheel',function(e){
    if(!isoView)return; e.preventDefault();
    if(e.shiftKey){ isoPanX=(isoPanX||0)-e.deltaX; isoPanY=(isoPanY||0)-e.deltaY; }
    else isoZoom=Math.max(0.4, Math.min(4, (isoZoom||1)*Math.exp(-e.deltaY*0.0015)));
    if(!raf)raf=requestAnimationFrame(draw);
  },{passive:false});
})();
var pn=document.getElementById('pname'); if(pn){ pn.value=projectName; pn.oninput=function(){ projectName=sanitizePlanText(pn.value,80); saveLS(); }; }
var dxfb=document.getElementById('dxfbtn'); if(dxfb)dxfb.onclick=function(){ exportDXF(); };
var vs=document.getElementById('vsave'); if(vs)vs.onclick=function(){ saveVersion(); };
document.addEventListener('DOMContentLoaded',function(){ listVersions(); }); // defined in shell.js
