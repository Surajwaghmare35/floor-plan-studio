/* Floor Plan Studio — tools-boot. Classic script: shares the global scope with the other src/*.js files (load order matters, see index.html). */
// ---- AutoLISP export ----
function exportAutoLISP(){
  // Same layer standard, units and geometry as the DXF export (#7)
  var L=[]; function w(s){L.push(s);}
  var name=(projectName||'FloorPlan').replace(/[^\w\- ]+/g,'_');
  function P(p){ return '(list '+p[0].toFixed(3)+' '+p[1].toFixed(3)+')'; }
  function q(str){ return '"'+cadAscii(str).replace(/["\\]/g,'')+'"'; }
  var tagH=isMetric()?120:0.35, tH=isMetric()?200:0.6;
  w('; Floor Plan Studio -> AutoCAD AutoLISP');
  w('; Project: '+name+' | '+unitsNote()+' | INSUNITS '+cadInsUnits());
  w('(defun c:FPS-DRAW (/ oldcmd oldos)');
  w('  (setq oldcmd (getvar "CMDECHO") oldos (getvar "OSMODE")) (setvar "CMDECHO" 0) (setvar "OSMODE" 0) (setvar "INSUNITS" '+cadInsUnits()+')');
  CAD_LAYERS.forEach(function(l){ w('  (command "_.-LAYER" "_M" '+q(l[0])+' "_C" "'+l[1]+'" '+q(l[0])+' "")'); });
  function setL(n){ w('  (setvar "CLAYER" '+q(n)+')'); }
  setL('A-WALL');
  walls.forEach(function(k){ if(doors.has(k)||windows.has(k))return; var e=cadEdge(k), ht=wallThkIn(k)/12*cadScale()/2, nx=e[2]==='h'?0:1, ny=e[2]==='h'?1:0, A=e[0], B=e[1];
    w('  (command "_.PLINE" '+P([A[0]+nx*ht,A[1]+ny*ht])+' '+P([B[0]+nx*ht,B[1]+ny*ht])+' '+P([B[0]-nx*ht,B[1]-ny*ht])+' '+P([A[0]-nx*ht,A[1]-ny*ht])+' "_C")'); });
  setL('A-DOOR');
  doors.forEach(function(v,k){ var a=k.split(':'), gm=geom(a[0],+a[1],+a[2],v.s), H=cadPt(gm.Hh[0],gm.Hh[1]), Tc=cadPt(gm.Tc[0],gm.Tc[1]), To=cadPt(gm.To[0],gm.To[1]);
    w('  (command "_.LINE" '+P(H)+' '+P(To)+' "")');
    w('  (command "_.ARC" "_C" '+P(H)+' '+P(Tc)+' '+P(To)+')'); });
  setL('A-GLAZ');
  windows.forEach(function(ty,k){ var e=cadEdge(k); w('  (command "_.LINE" '+P(e[0])+' '+P(e[1])+' "")'); });
  setL('A-ANNO-TEXT');
  doors.forEach(function(v,k){ var e=cadEdge(k); w('  (command "_.TEXT" "_J" "_MC" '+P([(e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2])+' '+tagH+' 0 '+q(doorCode(v,k))+')'); });
  labels.forEach(function(txt,k){ var a=k.split(':'), cc=cellCenter(+a[0],+a[1]); w('  (command "_.TEXT" "_J" "_MC" '+P(cadPt(cc[0],cc[1]))+' '+tH+' 0 '+q(txt)+')'); });
  w('  (setvar "OSMODE" oldos) (setvar "CMDECHO" oldcmd) (princ "\\nFPS-DRAW done.") (princ))');
  w('(princ "\\nType FPS-DRAW to place this plan.") (princ)');
  var blob=new Blob([L.join('\n')],{type:'text/plain'}); var a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name.replace(/\s+/g,'_')+'.lsp'; a.click();
  toast('AutoLISP exported — load in AutoCAD, run FPS-DRAW');
}
var lspb=document.getElementById('lspbtn'); if(lspb)lspb.onclick=exportAutoLISP;
// ---- Project settings dialog (#10) ----
function openProj(){
  if(viewOnly){ toast('View-only plan'); return; }
  var s=PROJ.site||SITE_DEFAULT, $=function(id){ return document.getElementById(id); };
  $('pj_name').value=projectName||''; $('pj_owner').value=PROJ.owner; $('pj_by').value=PROJ.by; $('pj_dwg').value=PROJ.dwg; $('pj_rev').value=PROJ.rev;
  $('pj_units').value=PROJ.units; $('pj_code').value=PROJ.code; $('pj_wext').value=PROJ.wallExt; $('pj_wint').value=PROJ.wallInt; $('pj_wtrue').checked=PROJ.wallTrue;
  $('pj_sheet').value=PROJ.sheet; $('pj_scale').value=String(PROJ.scale);
  $('pj_plotL').value=fmtFtInImperial(s.plotL); $('pj_plotW').value=fmtFtInImperial(s.plotW); $('pj_bldgL').value=fmtFtInImperial(s.bldgL); $('pj_bldgW').value=fmtFtInImperial(s.bldgW);
  $('pj_setback').value=fmtFtInImperial(s.setback)||'0'; $('pj_bcols').value=s.bCols; $('pj_brows').value=s.bRows; $('pj_fitmsg').textContent='';
  $('pjmodal').classList.add('show'); setTimeout(function(){ $('pj_name').focus(); },0);
}
function closeProj(){ document.getElementById('pjmodal').classList.remove('show'); }
function _pjFt(id, def){ var v=document.getElementById(id).value, u=PROJ.units; PROJ.units='ftin'; var f=parseFtIn(v); PROJ.units=u; return f!=null?f:def; }
function saveProj(){
  var $=function(id){ return document.getElementById(id); }, s0=PROJ.site||SITE_DEFAULT;
  pushHist();
  var n={units:$('pj_units').value, code:$('pj_code').value, wallExt:$('pj_wext').value, wallInt:$('pj_wint').value, wallTrue:$('pj_wtrue').checked,
    sheet:$('pj_sheet').value, scale:$('pj_scale').value, dwg:$('pj_dwg').value, owner:$('pj_owner').value, by:$('pj_by').value, rev:$('pj_rev').value,
    site:{plotL:_pjFt('pj_plotL',s0.plotL), plotW:_pjFt('pj_plotW',s0.plotW), bldgL:_pjFt('pj_bldgL',s0.bldgL), bldgW:_pjFt('pj_bldgW',s0.bldgW),
      setback:_pjFt('pj_setback',s0.setback), bCols:+$('pj_bcols').value||s0.bCols, bRows:+$('pj_brows').value||s0.bRows}};
  applyProj(n);
  var nm=sanitizePlanText($('pj_name').value,80); if(nm){ projectName=nm; var pe=document.getElementById('pname'); if(pe) pe.value=nm; }
  closeProj(); invalidateRooms(); saveLS(); render(); if(typeof runAnalyze==='function') try{ runAnalyze(); }catch(e){}
  toast('Project settings applied');
}
(function initProj(){
  var $=function(id){ return document.getElementById(id); }; if(!$('pjmodal')) return;
  $('pjCancel').onclick=closeProj; $('pjSave').onclick=saveProj;
  $('pjReset').onclick=function(){ var d=defaultProj(); ['units','code','sheet'].forEach(function(k){ $('pj_'+k).value=d[k]; }); $('pj_wext').value=d.wallExt; $('pj_wint').value=d.wallInt; $('pj_wtrue').checked=true; $('pj_scale').value=String(d.scale); };
  $('pj_fit').onclick=function(){ var w=_pjFt('pj_bldgW',SITE.bldgW), l=_pjFt('pj_bldgL',SITE.bldgL), c=Math.max(1,Math.min(COLS-1,Math.round(w/ftPerCell))), r=Math.max(1,Math.min(ROWS-1,Math.round(l/ftPerCell)));
    $('pj_bcols').value=c; $('pj_brows').value=r; $('pj_fitmsg').textContent='→ '+c+'×'+r+' cells = '+fmtFtInImperial(c*ftPerCell)+' × '+fmtFtInImperial(r*ftPerCell)+(Math.abs(c*ftPerCell-w)>0.01||Math.abs(r*ftPerCell-l)>0.01?' (nearest whole cells)':''); };
  $('pjmodal').addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.stopPropagation(); closeProj(); } if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){ e.preventDefault(); saveProj(); } });
  var b=$('projbtn'); if(b) b.onclick=openProj;
})();

// ---- #2 Flythrough: animate first-person camera along recorded walk ----
var flyRAF=null;
function stopFlythrough(){ if(flyRAF){ cancelAnimationFrame(flyRAF); flyRAF=null; } }
function playFlythrough(){
  if(!trail||trail.length<2){ toast('Record a walk first: Walk tool → drop figure → move'); return; }
  stopFlythrough(); setFpView(true);
  var pts=trail.map(function(t){ return [t[0]+0.5, t[1]+0.5]; });
  var perSeg=850/(walkSpeed||1), t0=performance.now();
  function frame(now){
    var el=now-t0, idx=Math.floor(el/perSeg);
    if(idx>=pts.length-1){ var last=pts[pts.length-1]; fpX=last[0]; fpY=last[1]; render(); flyRAF=null; toast('Flythrough done'); return; }
    var f=(el%perSeg)/perSeg, a=pts[idx], b=pts[idx+1];
    fpX=a[0]+(b[0]-a[0])*f; fpY=a[1]+(b[1]-a[1])*f;
    var dx=b[0]-a[0], dy=b[1]-a[1]; if(dx||dy) fpYaw=Math.atan2(dy,dx);
    render(); flyRAF=requestAnimationFrame(frame);
  }
  flyRAF=requestAnimationFrame(frame);
}
var _btnFly=document.getElementById('btnFly'); if(_btnFly)_btnFly.onclick=function(){ if(flyRAF)stopFlythrough(); else playFlythrough(); };

// ---- #3a OBJ export (Wavefront, opens in Blender / any 3D viewer) ----
function exportOBJ(){
  var f=ftPerCell, HT=SLAB_FT; // 7 + 0.5 loft + 3 = 10.5 ft
  var V=[], F=[]; function v(x,y,z){ V.push('v '+x.toFixed(3)+' '+z.toFixed(3)+' '+(-y).toFixed(3)); return V.length; }
  walls.forEach(function(k){ if(doors.has(k))return; var a=k.split(':'),t=a[0],c=+a[1],r=+a[2],x0,y0,x1,y1;
    if(t==='h'){x0=c*f;y0=r*f;x1=(c+1)*f;y1=r*f;} else {x0=c*f;y0=r*f;x1=c*f;y1=(r+1)*f;}
    var b1=v(x0,y0,0),b2=v(x1,y1,0),b3=v(x1,y1,HT),b4=v(x0,y0,HT); F.push('f '+b1+' '+b2+' '+b3+' '+b4); });
  var W=COLS*f, D=ROWS*f; var g1=v(0,0,0),g2=v(W,0,0),g3=v(W,D,0),g4=v(0,D,0); F.push('f '+g1+' '+g2+' '+g3+' '+g4);
  var obj='# Floor Plan Studio — '+(projectName||'plan')+'\n# 1 unit = 1 ft, Y is up\n'+V.join('\n')+'\n'+F.join('\n')+'\n';
  var blob=new Blob([obj],{type:'text/plain'}); var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=(projectName||'floor_plan').replace(/\s+/g,'_')+'.obj'; a.click(); toast('OBJ exported (open in Blender / any 3D app)'); }
var objb=document.getElementById('objbtn'); if(objb)objb.onclick=exportOBJ;

// ---- #3c Standalone shareable 3D viewer (self-contained HTML) ----
function exportViewer(){
  var DATA=snap().replace(/</g,'\\u003c'); var NAME=esc(projectName||'Floor Plan');
  var S1='<scr', S2='ipt>', SE='</scr'+'ipt>';
  var h='';
  h+='<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
  h+='<title>'+NAME+' — 3D</title><style>html,body{margin:0;height:100%;background:#1e1e1e;font-family:Segoe UI,Arial,sans-serif;color:#ccc;overflow:hidden}';
  h+='#bar{position:fixed;top:0;left:0;right:0;height:40px;display:flex;align-items:center;gap:10px;padding:0 12px;background:#2b2b2b;z-index:2}';
  h+='#bar b{color:#fff}#bar button{background:#3a3d41;color:#e4e4e4;border:1px solid #555;border-radius:4px;padding:5px 9px;cursor:pointer}';
  h+='svg{width:100vw;height:100vh;display:block;touch-action:none;cursor:grab}#hint{position:fixed;bottom:10px;left:12px;font-size:12px;color:#9d9d9d}</style></head>';
  h+='<body><div id="bar"><b>'+NAME+'</b><span>3D viewer</span><button id="top">Top</button><button id="iso">Iso</button><label style="font-size:12px">Walls <input id="wh" type="range" min="0.3" max="1.4" step="0.05" value="0.62"></label></div>';
  h+='<svg id="v" viewBox="0 0 920 640" xmlns="http://www.w3.org/2000/svg"></svg><div id="hint">Drag to orbit · pinch/scroll wheel not needed · buttons to reset view</div>';
  h+=S1+S2+'\n';
  h+='var DATA='+DATA+';\nvar COLS='+COLS+',ROWS='+ROWS+',FT='+ftPerCell+';\n';
  h+='var walls=new Set(DATA.w),doors=new Map(DATA.d),furniture=new Map(DATA.fn||[]),labels=new Map(DATA.lab||[]);\n';
  h+='var windows=(function(w){w=w||[];return (w.length&&typeof w[0]==="string")?new Map(w.map(function(k){return [k,"S"];})):new Map(w);})(DATA.win);\n';
  h+='var isoYaw=Math.PI/4,isoPitch=Math.PI/6,wallH=0.62,ISO={S:30,ox:0,oy:0};\n';
  h+='var TYPECOL={wet:"#c5e6e2",kitchen:"#f3d0a4",sleep:"#e8d5c6",living:"#cfd9ec",stair:"#d8d6e0",other:"#eef0f2"};\n';
  h+='var ISOFC={bed:"#bcd6db",sofa:"#b7ccd1",chair:"#cde0e4",wardrobe:"#cde0e4",dresser:"#cde0e4",table:"#e3cfa8",dining:"#e3cfa8",counter:"#e6d5b8",stove:"#f2f2f2",sink:"#eef4f6",fridge:"#dfe8ea",wc:"#fff",basin:"#fff",shower:"#eef4f6",tv:"#37474f",plant:"#c8e6c9"};\n';
  h+='function kV(c,r){return "v:"+c+":"+r}function kH(c,r){return "h:"+c+":"+r}\n';
  h+='function rtype(l){l=(l||"").toLowerCase();if(/wc|bath|toilet|wash/.test(l))return "wet";if(/kitchen|\\bkit\\b/.test(l))return "kitchen";if(/bed|\\br[123]\\b/.test(l))return "sleep";if(/hall|living|dining|porch|lobby|foyer/.test(l))return "living";if(/stair|ladder/.test(l))return "stair";return "other"}\n';
  h+='function rooms(){var seen={},out=[];function wl(c,r,dc,dr){var e=dc===1?kV(c+1,r):dc===-1?kV(c,r):dr===1?kH(c,r+1):kH(c,r);return walls.has(e)}for(var c=0;c<COLS;c++)for(var r=0;r<ROWS;r++){var k=c+":"+r;if(seen[k])continue;var st=[[c,r]],ce=[];seen[k]=1;while(st.length){var cur=st.pop();ce.push(cur);var cc=cur[0],rr=cur[1];[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nc=cc+d[0],nr=rr+d[1];if(nc<0||nc>=COLS||nr<0||nr>=ROWS)return;if(wl(cc,rr,d[0],d[1]))return;var nk=nc+":"+nr;if(seen[nk])return;seen[nk]=1;st.push([nc,nr])})}var lab="";ce.forEach(function(cl){var lk=cl[0]+":"+cl[1];if(labels.has(lk)&&!lab)lab=labels.get(lk)});var sx=0,sy=0;ce.forEach(function(cl){sx+=cl[0];sy+=cl[1]});out.push({cells:ce,label:lab,type:rtype(lab),cx:sx/ce.length,cy:sy/ce.length})}return out}\n';
  h+='function proj(x,y,z){var dx=x-COLS/2,dy=y-ROWS/2,cw=Math.cos(isoYaw),sw=Math.sin(isoYaw);var ux=dx*cw-dy*sw,vy=dx*sw+dy*cw;return [ux,vy*Math.sin(isoPitch)-(z||0)*Math.cos(isoPitch)]}\n';
  h+='function depth(x,y,z){var dx=x-COLS/2,dy=y-ROWS/2,vy=dx*Math.sin(isoYaw)+dy*Math.cos(isoYaw);return vy*Math.cos(isoPitch)+(z||0)*Math.sin(isoPitch)}\n';
  h+='function iso(x,y,z){var q=proj(x,y,z);return [ISO.ox+q[0]*ISO.S,ISO.oy+q[1]*ISO.S]}\n';
  h+='function fit(H){var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;for(var x=0;x<=COLS;x++)for(var y=0;y<=ROWS;y++)[0,H].forEach(function(z){var q=proj(x,y,z);if(q[0]<mnx)mnx=q[0];if(q[0]>mxx)mxx=q[0];if(q[1]<mny)mny=q[1];if(q[1]>mxy)mxy=q[1]});var S=Math.min((920-108)/((mxx-mnx)||1),(640-108)/((mxy-mny)||1));ISO.S=S;ISO.ox=(920-(mnx+mxx)*S)/2;ISO.oy=(640-(mny+mxy)*S)/2}\n';
  h+='function pol(pts,fill,st,sw,op){return "<polygon points=\\""+pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" ")+"\\" fill=\\""+fill+"\\" stroke=\\""+(st||"#8a959b")+"\\" stroke-width=\\""+(sw||1)+"\\" opacity=\\""+(op==null?1:op)+"\\"/>"}\n';
  h+='function dk(hex,f){var x=hex.replace("#","");function c(v){v=Math.round(v*f);return ("0"+v.toString(16)).slice(-2)}return "#"+c(parseInt(x.substr(0,2),16))+c(parseInt(x.substr(2,2),16))+c(parseInt(x.substr(4,2),16))}\n';
  h+='function esc(s){return String(s).replace(/[&<>]/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[m]})}\n';
  h+='function draw(){var H=wallH,p=[],RM=rooms(),cc={};RM.forEach(function(rm){var col=TYPECOL[rm.type]||TYPECOL.other;rm.cells.forEach(function(cl){cc[cl[0]+":"+cl[1]]=col})});fit(H);p.push("<rect x=0 y=0 width=920 height=640 fill=#1e1e1e/>");';
  h+='for(var r=0;r<ROWS;r++)for(var c=0;c<COLS;c++){p.push(pol([iso(c,r,0),iso(c+1,r,0),iso(c+1,r+1,0),iso(c,r+1,0)],cc[c+":"+r]||"#eceef0","#e0e4e7",0.5))}';
  h+='var stand=[];walls.forEach(function(k){if(doors.has(k))return;var a=k.split(":"),t=a[0],c=+a[1],r=+a[2],x0,y0,x1,y1;if(t==="h"){x0=c;y0=r;x1=c+1;y1=r}else{x0=c;y0=r;x1=c;y1=r+1}stand.push({d:depth((x0+x1)/2,(y0+y1)/2,H/2),kind:"w",t:t,k:k,x0:x0,y0:y0,x1:x1,y1:y1})});';
  h+='furniture.forEach(function(vv,k){if(String(vv.t||"").indexOf("e_")===0)return;var a=k.split(":");stand.push({d:depth(+a[0]+0.5,+a[1]+0.5,0.15),kind:"f",ty:vv.t,c:+a[0],r:+a[1]})});stand.sort(function(A,B){return A.d-B.d});';
  h+='stand.forEach(function(s){if(s.kind==="w"){var b0=iso(s.x0,s.y0,0),b1=iso(s.x1,s.y1,0),t1=iso(s.x1,s.y1,H),t0=iso(s.x0,s.y0,H);if(windows.has(s.k)){p.push(pol([b0,b1,t1,t0],windows.get(s.k)==="S"?"#bfe0ef":"#bfe6df","#4a90c2",1))}else{p.push(pol([b0,b1,t1,t0],s.t==="v"?"#c9d0d4":"#bcc4c9","#8a959b",1))}}else{var fh=0.3,col=ISOFC[s.ty]||"#cde0e4",c=s.c,r=s.r;var s1=[iso(c+0.15,r+0.85,0),iso(c+0.85,r+0.85,0),iso(c+0.85,r+0.85,fh),iso(c+0.15,r+0.85,fh)];var s2=[iso(c+0.85,r+0.15,0),iso(c+0.85,r+0.85,0),iso(c+0.85,r+0.85,fh),iso(c+0.85,r+0.15,fh)];var tp=[iso(c+0.15,r+0.15,fh),iso(c+0.85,r+0.15,fh),iso(c+0.85,r+0.85,fh),iso(c+0.15,r+0.85,fh)];p.push(pol(s1,dk(col,0.82),"#7a868c",0.5));p.push(pol(s2,dk(col,0.7),"#7a868c",0.5));p.push(pol(tp,col,"#7a868c",0.5))}});';
  h+='RM.forEach(function(rm){if(!rm.label)return;var q=iso(rm.cx+0.5,rm.cy+0.5,H+0.15);p.push("<text x="+q[0].toFixed(1)+" y="+q[1].toFixed(1)+" font-size=11 fill=#eee text-anchor=middle font-family=Arial font-weight=700>"+esc(rm.label)+"</text>")});';
  h+='document.getElementById("v").innerHTML=p.join("")}\n';
  h+='var od=false,px=0,py=0,raf=0;var sv=document.getElementById("v");function req(){raf=0;draw()}';
  h+='sv.addEventListener("pointerdown",function(e){od=true;px=e.clientX;py=e.clientY;sv.style.cursor="grabbing";try{sv.setPointerCapture(e.pointerId)}catch(_){}});';
  h+='sv.addEventListener("pointermove",function(e){if(!od)return;var dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;isoYaw+=dx*0.01;isoPitch=Math.max(0.1,Math.min(1.45,isoPitch+dy*0.006));if(!raf)raf=requestAnimationFrame(req)});';
  h+='window.addEventListener("pointerup",function(){od=false;sv.style.cursor="grab"});';
  h+='document.getElementById("top").onclick=function(){isoPitch=1.4;draw()};document.getElementById("iso").onclick=function(){isoYaw=Math.PI/4;isoPitch=Math.PI/6;draw()};';
  h+='document.getElementById("wh").oninput=function(){wallH=parseFloat(this.value)||0.62;draw()};draw();';
  h+='\n'+SE+'</body></html>';
  var blob=new Blob([h],{type:'text/html'}); var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=(projectName||'floor_plan').replace(/\s+/g,'_')+'_3D_viewer.html'; a.click(); toast('Standalone 3D viewer exported — share the HTML'); }
var vwb=document.getElementById('viewerbtn'); if(vwb)vwb.onclick=exportViewer;

// ---- sheet notes ----
function generateSheetNotes(){
  var A=analyzePlan(); var rooms=computeRooms().filter(function(r){return r.label;});
  var lines=[];
  lines.push('SHEET NOTES — '+(projectName||'Floor Plan'));
  lines.push('Date: '+new Date().toLocaleDateString()+' · Door faces '+mainFace+' · Scale 1 cell = '+ftPerCell+' ft');
  lines.push('');
  lines.push('1. GENERAL');
  lines.push('   - Verify all dimensions on site before construction.');
  lines.push('   - Dimensions shown as L×B where set (Size tool); otherwise estimated from grid.');
  lines.push('');
  lines.push('2. AREAS');
  lines.push('   - Building floor area: '+fmtAreaNum(A.total||0)+' '+areaUnit()+'');
  lines.push('   - Porch (separate, not in compound): '+fmtAreaNum(A.porchA||0)+' '+areaUnit()+'');
  lines.push('   - Compound / yard: '+fmtAreaNum(A.yardA||0)+' '+areaUnit()+'');
  rooms.slice(0,12).forEach(function(rm){ var di=roomDimInfo(rm); lines.push('   - '+rm.label+': '+(di.dimStr||'dims TBD')+' · ≈ '+fmtAreaNum(di.area)+' '+areaUnit()+''); });
  lines.push('');
  lines.push('3. OPENINGS');
  lines.push('   - Doors: '+doors.size+' · Windows: '+windows.size+' (S=sliding, A=awning, V=ventilator, F=fixed, C=clerestory)');
  lines.push('   - Provide insect screens on external openings as required.');
  lines.push('');
  lines.push('4. ANALYSIS FLAGS');
  if(A.issues&&A.issues.length){ A.issues.slice(0,8).forEach(function(is,i){ lines.push('   - ['+(is.sev||'info')+'] '+(is.msg||is.title||JSON.stringify(is)).slice(0,120)); }); }
  else lines.push('   - No major issues from last analysis. Run Analyze for full scorecard.');
  lines.push('');
  lines.push('5. FINISH / VARIANT: '+finishVariant);
  var el=document.getElementById('sheetNotes'); if(el){ el.style.display='block'; el.textContent=lines.join('\n'); }
  var det=document.getElementById('sec-export'); if(det)det.open=true;
  toast('Sheet notes generated');
  return lines.join('\n');
}
document.getElementById('btnSheetNotes').onclick=generateSheetNotes;

// ---- global rename ----
function previewRename(){
  var from=(document.getElementById('renFrom').value||'').trim();
  var exact=document.getElementById('renExact').checked;
  var box=document.getElementById('renPrev'); if(!box)return;
  if(!from){ box.textContent='Type a find string to preview…'; return; }
  var hits=[];
  labels.forEach(function(txt,k){ var ok=exact?txt===from:String(txt).toLowerCase().indexOf(from.toLowerCase())>=0; if(ok) hits.push('Label @ '+k+': “'+txt+'”'); });
  notes.forEach(function(txt,k){ var ok=exact?txt===from:String(txt).toLowerCase().indexOf(from.toLowerCase())>=0; if(ok) hits.push('Note @ '+k+': “'+txt+'”'); });
  box.textContent=hits.length? (hits.length+' match(es):\n'+hits.slice(0,40).join('\n')) : 'No matches';
}
function applyRenameClean(){
  var from=(document.getElementById('renFrom').value||'').trim();
  var to=sanitizePlanText(document.getElementById('renTo').value,80); // allow empty after sanitize
  var exact=document.getElementById('renExact').checked;
  if(!from){ toast('Enter find text'); return; }
  pushHist(); var n=0;
  var re=exact?null:new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');
  var nextLab=new Map();
  labels.forEach(function(txt,k){
    var nt=txt;
    if(exact){ if(txt===from){ nt=to; n++; } }
    else if(re.test(txt)){ nt=txt.replace(re,to); n++; re.lastIndex=0; }
    nextLab.set(k,nt);
  });
  labels=nextLab;
  var nextNotes=new Map();
  notes.forEach(function(txt,k){
    var nt=txt;
    if(exact){ if(txt===from){ nt=to; n++; } }
    else { re.lastIndex=0; if(re.test(txt)){ nt=txt.replace(re,to); n++; re.lastIndex=0; } }
    nextNotes.set(k,nt);
  });
  notes=nextNotes;
  document.getElementById('renmodal').classList.remove('show');
  render(); toast('Renamed '+n+' item(s)');
}
document.getElementById('btnRenameGlobal').onclick=function(){ document.getElementById('renmodal').classList.add('show'); previewRename(); setTimeout(function(){document.getElementById('renFrom').focus();},40); };
document.getElementById('renCancel').onclick=function(){ document.getElementById('renmodal').classList.remove('show'); };
document.getElementById('renApply').onclick=applyRenameClean;
document.getElementById('renFrom').oninput=previewRename;
document.getElementById('renExact').onchange=previewRename;

// ---- command palette ----
var CMD_ITEMS=[
  {id:'wall', title:'Tool: Wall', run:function(){setMode('wall');}},
  {id:'door', title:'Tool: Door', run:function(){setMode('door');}},
  {id:'window', title:'Tool: Window', run:function(){setMode('window');}},
  {id:'window-s', title:'Place Sliding window (S)', run:function(){ winPlaceType='S'; setMode('window'); toast('Sliding — tap a wall'); }},
  {id:'window-sv', title:'Place Vertical sliding window (tall / narrow)', run:function(){ winPlaceType='SV'; setMode('window'); toast('Vertical slider — tap a wall'); }},
  {id:'window-a', title:'Place Awning window (A)', run:function(){ winPlaceType='A'; setMode('window'); toast('Awning — tap a wall'); }},
  {id:'window-v', title:'Place Ventilator (V)', run:function(){ winPlaceType='V'; setMode('window'); toast('Ventilator — tap a wall'); }},
  {id:'window-f', title:'Place Fixed window (F)', run:function(){ winPlaceType='F'; setMode('window'); toast('Fixed — tap a wall'); }},
  {id:'window-c', title:'Place Clerestory only (C) — upper hopper, no slider', run:function(){ winPlaceType='C'; setMode('window'); toast('Clerestory only — tap a wall'); }},
  {id:'window-sc', title:'Place Sliding + Clerestory (both)', run:function(){ winPlaceType='SC'; setMode('window'); toast('Slider + clerestory — tap a wall'); }},
  {id:'column-tool', title:'Tool: Engineering column', run:function(){setMode('column');}},
  {id:'beam-tool', title:'Tool: Slab beam 9″×12″ (hidden / 7″ drop)', run:function(){setMode('beam');}},
  {id:'beam-hall', title:'Beam: mid 3BHK hall (short span)', run:function(){ var b=document.getElementById('btnHallBeam'); if(b)b.click(); }},
  {id:'markup-hi', title:'Markup: Highlighter (mouse drag)', run:function(){ markupTool='highlight'; setMode('markup'); document.querySelectorAll('[data-mktool]').forEach(function(x){x.classList.toggle('on',x.dataset.mktool==='highlight');}); }},
  {id:'rail-tool', title:'Tool: Rail / parapet override', run:function(){setMode('rail');}},
  {id:'sky-tool', title:'Tool: Open to sky (slab opening)', run:function(){setMode('sky');}},
  {id:'slab-cover', title:'Tool: Cover a well / sky cell with slab', run:function(){setMode('sky'); toast('Tap a stair well or open cell to cover it with slab');}},
  {id:'tall-boundary', title:'Wall: full-height wall on the plot line', run:function(){setMode('wall'); toast('Tap a plot-edge line twice: compound → full height');}},
  {id:'tower-tool', title:'Tool: Stair tower (paint / edit)', run:function(){setMode('tower');}},
  {id:'terrace-tool', title:'Tool: Terrace head / setback platform', run:function(){setMode('terrace');}},
  {id:'terrace-auto', title:'Terrace: create editable head from stairs', run:function(){pushHist();if(applyAutoTerracePlan())render();}},
  {id:'terrace-half', title:'Terrace: half backside (tower on plot line, below on porch end)', run:function(){ terraceBrush='halfBack'; setMode('terrace'); toast('Tap the stair backside or porch-end wall'); }},
  {id:'tower-se', title:'Tower design: SE corner', run:function(){pushHist(); applyTowerDesign('se');}},
  {id:'tower-shaft', title:'Tower design: slim shaft', run:function(){pushHist(); applyTowerDesign('shaft');}},
  {id:'tower-porch', title:'Tower design: porch', run:function(){pushHist(); applyTowerDesign('porch');}},
  {id:'tower-sw', title:'Tower design: SW / 3BHK side', run:function(){pushHist(); applyTowerDesign('sw');}},
  {id:'measure', title:'Tool: Measure', run:function(){setMode('measure');}},
  {id:'inspect', title:'Tool: Inspect', run:function(){setMode('inspect');}},
  {id:'markup', title:'Tool: Markup', run:function(){setMode('markup');}},
  {id:'size', title:'Tool: Size / dimensions', run:function(){setMode('size');}},
  {id:'animate', title:'Tool: Animate', run:function(){setMode('animate');}},
  {id:'furniture', title:'Tool: Furniture', run:function(){setMode('furniture');}},
  {id:'electrical', title:'Tool: Electrical points', run:function(){setMode('electrical');}},
  {id:'elec-only', title:'View: Only electrical (2D)', run:function(){setElecOnly(!LY.elecOnly);}},
  {id:'elec-typical', title:'Place typical electrical layout', run:function(){ pushHist(); seedElecLayout(true); saveLS(); render(); toast('Typical electrical layout'); }},
  {id:'elec-anim', title:'Animate electrical fixtures', run:function(){ toggleElecAnim(); }},
  {id:'elec-png', title:'Export electrical PNG', run:function(){ exportElecPng(); }},
  {id:'elec-rooms', title:'Electrical canvases by room', run:function(){ openElecRooms(); }},
  {id:'elec-pdf', title:'Export electrical PDF (by room)', run:function(){ exportElecPdf(); }},
  {id:'analyze', title:'Run Analyze', run:function(){runAnalyze();}},
  {id:'iso', title:'Toggle 3D view', run:function(){document.getElementById('btniso').click();}},
  {id:'fp', title:'First-person walk', run:function(){ if(_btnFp)_btnFp.click(); }},
  {id:'stair-g1', title:'Stairs: show G+1 stack', run:function(){ setStairStoreys(2); }},
  {id:'stair-g2', title:'Stairs: show G+2 stack', run:function(){ setStairStoreys(3); }},
  {id:'stair-climb', title:'Stairs: play climb', run:function(){ animStairClimb(); }},
  {id:'solar', title:'Toggle solar study', run:function(){ LY.sun=!LY.sun; var el=document.getElementById('ly_sun'); if(el)el.checked=LY.sun; render(); }},
  {id:'shadow', title:'Toggle sun shadows', run:function(){ LY.shadow=!LY.shadow; var el=document.getElementById('ly_shadow'); if(el)el.checked=LY.shadow; render(); }},
  {id:'finish-warm', title:'Finish: Warm wood', run:function(){applyFinishVariant('warm');render();}},
  {id:'finish-cool', title:'Finish: Cool slate', run:function(){applyFinishVariant('cool');render();}},
  {id:'finish-clay', title:'Finish: Clay / earth', run:function(){applyFinishVariant('clay');render();}},
  {id:'finish-night', title:'Finish: Night mood', run:function(){applyFinishVariant('night');render();}},
  {id:'finish-default', title:'Finish: Modern', run:function(){applyFinishVariant('default');render();}},
  {id:'lsp', title:'Export AutoLISP (.lsp)', run:function(){exportAutoLISP();}},
  {id:'obj', title:'Export OBJ (3D mesh)', run:function(){exportOBJ();}},
  {id:'viewer', title:'Share 3D viewer (HTML)', run:function(){exportViewer();}},
  {id:'bim', title:'Export BIM JSON (Phase 1 model)', run:function(){exportBimJson();}},
  {id:'bim-refresh', title:'Refresh BIM snapshot', run:function(){ var o=refreshFpsBim(); toast(o?('BIM: '+o.stats.count+' objects'):'BIM unavailable'); }},
  {id:'compound', title:'Toggle compound wall', run:function(){ LY.compound=!LY.compound; syncViewBtns(); render(); }},
  {id:'wire', title:'Toggle 3D wireframe', run:function(){ LY.wire=!LY.wire; if(LY.wire) LY.xray=false; syncViewBtns(); render(); }},
  {id:'xray', title:'Toggle 3D x-ray walls', run:function(){ LY.xray=!LY.xray; if(LY.xray) LY.wire=false; syncViewBtns(); render(); }},
  {id:'slab', title:'Toggle building slab (3D)', run:function(){ LY.slab=!LY.slab; syncViewBtns(); render(); }},
  {id:'ssroof', title:'Toggle modern SS roof rail', run:function(){ LY.ssroof=!LY.ssroof; if(LY.ssroof) LY.slab=true; syncViewBtns(); render(); }},
  {id:'bathslab', title:'Toggle bath mini-slab (3D)', run:function(){ LY.bathslab=!LY.bathslab; syncViewBtns(); render(); }},
  {id:'stylefin', title:'Toggle cost-save wall style (3D)', run:function(){ LY.stylefin=!LY.stylefin; syncViewBtns(); render(); }},
  {id:'bathloft', title:'Toggle bath loft split', run:function(){ LY.bathloft=!LY.bathloft; var cb=document.getElementById('ly_bathloft'); if(cb)cb.checked=!!LY.bathloft; render(); }},
  {id:'names', title:'Toggle room names', run:function(){ LY.names=!LY.names; syncViewBtns(); render(); }},
  {id:'codes', title:'Toggle door / window codes (3D)', run:function(){ LY.codes=!LY.codes; syncViewBtns(); render(); }},
  {id:'chajja', title:'Toggle chajjas (sliding windows)', run:function(){ LY.chajja=!LY.chajja; syncViewBtns(); render(); }},
  {id:'grill', title:'Toggle window grills', run:function(){ LY.grill=!LY.grill; syncViewBtns(); render(); }},
  {id:'sash', title:'Toggle sliding glass / sash', run:function(){ LY.sash=LY.sash===false; syncViewBtns(); render(); }},
  {id:'rail', title:'Toggle porch railing', run:function(){ LY.rail=!LY.rail; syncViewBtns(); render(); }},
  {id:'stair-open', title:'Stair front: Open (no wall)', run:function(){ pushHist(); applyStairFrontView('open'); }},
  {id:'stair-wall', title:'Stair front: Solid wall', run:function(){ pushHist(); applyStairFrontView('wall'); }},
  {id:'stair-clere', title:'Stair front: Wall + high light', run:function(){ pushHist(); applyStairFrontView('clere'); }},
  {id:'stair-vent', title:'Stair front: Wall + ventilator', run:function(){ pushHist(); applyStairFrontView('vent'); }},
  {id:'stair-awn', title:'Stair front: Wall + awning', run:function(){ pushHist(); applyStairFrontView('awn'); }},
  {id:'stair-half', title:'Stair front: Half wall + rail', run:function(){ pushHist(); applyStairFrontView('half'); }},
  {id:'stair-jali', title:'Stair front: Jali screen', run:function(){ pushHist(); applyStairFrontView('jali'); }},
  {id:'anim-rail', title:'Animate porch sliding rail', run:function(){ animRails(); }},
  {id:'fly', title:'Flythrough (recorded walk)', run:function(){ if(flyRAF)stopFlythrough(); else playFlythrough(); }},
  {id:'dxf', title:'Export DXF', run:function(){exportDXF();}},
  {id:'walk3d', title:'3D walkthrough: walk inside (WebGL)', run:function(){openWalk3D('walk');}},
  {id:'orbit3d', title:'3D walkthrough: orbit the model (WebGL)', run:function(){openWalk3D('orbit');}},
  {id:'project', title:'Project settings (units, code, walls, site, sheet)', run:function(){openProj();}},
  {id:'units', title:'Toggle units ft-in / mm', run:function(){ pushHist(); PROJ.units=PROJ.units==='ftin'?'mm':'ftin'; saveLS(); render(); toast('Units: '+PROJ.units); }},
  {id:'notes', title:'Generate sheet notes', run:function(){generateSheetNotes();}},
  {id:'rename', title:'Global rename…', run:function(){document.getElementById('btnRenameGlobal').click();}},
  {id:'share', title:'Copy share link', run:function(){doCopyShare(false);}},
  {id:'sharev', title:'Copy view-only link', run:function(){doCopyShare(true);}},
  {id:'png', title:'Save PNG', run:function(){document.getElementById('png').click();}},
  {id:'join-walls', title:'Join collinear wall gaps', run:function(){ var b=document.getElementById('btnJoinWalls'); if(b)b.click(); }},
  {id:'furn-typical', title:'Place typical furniture', run:function(){ var b=document.getElementById('btnFurnTypical'); if(b)b.click(); }},
  {id:'edgedims', title:'Toggle edge lengths', run:function(){ LY.edgedims=!LY.edgedims; var el=document.getElementById('ly_edgedims'); if(el)el.checked=!!LY.edgedims; render(); }},
  {id:'open-json', title:'Open plan JSON…', run:function(){ var b=document.getElementById('btnOpenJson'); if(b)b.click(); }},
  {id:'recover', title:'Restore last good plan', run:function(){ restoreLastGood(); }},
  {id:'preshare', title:'Restore my plan from before a shared link', run:function(){ restorePreShare(); }},
  {id:'sched-csv', title:'Export schedules CSV', run:function(){ exportSchedCsv(); }},
  {id:'reset-3d', title:'Reset 3D camera', run:function(){ resetIsoCam(); if(isoView)render(); }},
  {id:'undo', title:'Undo', run:function(){document.getElementById('undo').click();}},
  {id:'fit', title:'Fit zoom', run:function(){fitZoom();}},
  {id:'select', title:'Tool: Select furniture', run:function(){setMode('select');}},
  {id:'dup', title:'Duplicate selection', run:function(){ duplicateSelection(); }}
];
var cmdIdx=0;
function openCmdPal(){ document.getElementById('cmdpal').classList.add('show'); document.getElementById('cmdq').value=''; renderCmdList(''); setTimeout(function(){document.getElementById('cmdq').focus();},30); }
function closeCmdPal(){ document.getElementById('cmdpal').classList.remove('show'); }
var VIEW_CMDS=/^(measure|inspect|animate|analyze|iso|fp|walk3d|orbit3d|fit|reset-3d|units|fly|stair-climb|stair-g1|stair-g2|solar|shadow|finish-.*|compound|wire|xray|slab|bathslab|stylefin|bathloft|names|codes|chajja|grill|sash|rail|edgedims|anim-rail|elec-only|elec-anim|elec-png|elec-rooms|elec-pdf|lsp|obj|viewer|bim|bim-refresh|dxf|png|sched-csv|share|sharev)$/;
function filteredCmds(q){ q=(q||'').toLowerCase().trim(); var all=viewOnly?CMD_ITEMS.filter(function(c){return VIEW_CMDS.test(c.id);}):CMD_ITEMS; if(!q)return all.slice(); return all.filter(function(c){return c.title.toLowerCase().indexOf(q)>=0||c.id.indexOf(q)>=0;}); }
function renderCmdList(q){
  var items=filteredCmds(q); cmdIdx=0;
  var el=document.getElementById('cmdlist');
  el.innerHTML=items.map(function(c,i){ return '<div class="item'+(i===0?' on':'')+'" data-ci="'+i+'">'+esc(c.title)+'<small>'+esc(c.id)+'</small></div>'; }).join('')||'<div class="item">No matches</div>';
  el.querySelectorAll('[data-ci]').forEach(function(n){ n.onclick=function(){ var it=items[+n.dataset.ci]; closeCmdPal(); if(it)it.run(); }; });
  el._items=items;
}
document.getElementById('btnCmdPal').onclick=openCmdPal;
var _btnCmdTop=document.getElementById('btnCmdPalTop'); if(_btnCmdTop)_btnCmdTop.onclick=openCmdPal;
document.getElementById('cmdq').oninput=function(){ renderCmdList(this.value); };
document.getElementById('cmdq').onkeydown=function(e){
  var items=document.getElementById('cmdlist')._items||[];
  if(e.key==='Escape'){ e.preventDefault(); closeCmdPal(); }
  else if(e.key==='ArrowDown'){ e.preventDefault(); cmdIdx=Math.min(items.length-1,cmdIdx+1); document.querySelectorAll('#cmdlist .item').forEach(function(n,i){n.classList.toggle('on',i===cmdIdx);}); }
  else if(e.key==='ArrowUp'){ e.preventDefault(); cmdIdx=Math.max(0,cmdIdx-1); document.querySelectorAll('#cmdlist .item').forEach(function(n,i){n.classList.toggle('on',i===cmdIdx);}); }
  else if(e.key==='Enter'){ e.preventDefault(); var it=items[cmdIdx]; closeCmdPal(); if(it)it.run(); }
};
document.getElementById('cmdpal').addEventListener('click',function(e){ if(e.target.id==='cmdpal')closeCmdPal(); });
window.addEventListener('keydown',function(e){
  var tg=(e.target&&e.target.tagName||'').toLowerCase();
  if((e.metaKey||e.ctrlKey)&& (e.key==='k'||e.key==='K')){ e.preventDefault(); openCmdPal(); return; }
  if(e.key==='Escape'&&document.getElementById('cmdpal').classList.contains('show')){ closeCmdPal(); }
});

document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(document.getElementById('renmodal').classList.contains('show')){ document.getElementById('renmodal').classList.remove('show'); }
},true);

// ---- a11y (#14): name icon-only buttons, incl. ones built at runtime ----
(function a11yNames(){
  function nameIt(b){ if(b.hasAttribute('aria-label'))return; var t=(b.textContent||'').trim(); var tip=b.querySelector('.tip'); 
    if(tip) b.setAttribute('aria-label',tip.textContent.split(' · ')[0].trim()); else if(!t||t.length<=2){ var ti=b.getAttribute('title'); if(ti) b.setAttribute('aria-label',ti); } }
  function scan(root){ (root.querySelectorAll?root.querySelectorAll('button'):[]).forEach(nameIt); }
  scan(document);
  try{ new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(n){ if(n.nodeType===1){ if(n.tagName==='BUTTON') nameIt(n); scan(n); } }); }); }).observe(document.body,{childList:true,subtree:true}); }catch(e){}
})();
// boot: always load this browser's own plan first, then lay any shared plan on top of it
loadPreset();
loadLS();
bootFromShare();
// pasting a share link into an open tab only changes the hash — open it without needing a reload
window.addEventListener('hashchange', function(){ var hp=hashparams(); if(hp.z||hp.p||hp.planUrl) bootFromShare(); });
if(isCompact()){ document.querySelector('.app').classList.add('collapsed','insp-closed'); }
syncFace(); setMode(viewOnly?'inspect':'door'); if(viewOnly){ document.getElementById('pad').classList.remove('show'); }
chromeReady=true;
document.querySelectorAll('.inspector details').forEach(function(d){ d.open=true; });
syncIsoChrome();
hint(); if(typeof refreshRoomKey==='function') refreshRoomKey(); render(); applyZoom(); refreshLibList(); refreshViewList();
if(isCompact()) requestAnimationFrame(function(){ fitZoom(); });
(function(){
  var mq=window.matchMedia('(max-width:900px)');
  function onC(e){ var app=document.querySelector('.app'); if(e.matches){ app.classList.add('collapsed','insp-closed'); requestAnimationFrame(fitZoom); } }
  if(mq.addEventListener) mq.addEventListener('change', onC);
  else if(mq.addListener) mq.addListener(onC);
})();
window.addEventListener('orientationchange', function(){ setTimeout(function(){ if(isCompact()) fitZoom(); }, 280); });
refreshFpsBim();
var bimbtn=document.getElementById('bimjsonbtn'); if(bimbtn)bimbtn.onclick=exportBimJson;
if(viewOnly){ var h=document.getElementById('hint'); if(h)h.textContent='VIEW ONLY — inspect, measure, zoom, layers, analyze, export. Use “Open editable copy” to edit.'; }
// enrich electrical palette: show each real symbol above its label (rich + clear)
(function(){ try{ document.querySelectorAll('#epal [data-elec]').forEach(function(b){ var t=b.dataset.elec; var raw=(b.textContent||'').replace(/^[^A-Za-z0-9]+/,'').trim(); var label=(typeof FNAME!=='undefined'&&FNAME[t])?FNAME[t]:(raw||t);
  if(t==='eraser'){ b.innerHTML='<span style="font-size:20px;line-height:30px">🧽</span><span>Erase</span>'; return; }
  var glyph=(typeof FDRAW!=='undefined'&&typeof FDRAW[t]==='function')?('<svg viewBox="0 0 56 56" width="32" height="32">'+FDRAW[t]()+'</svg>'):'<span style="font-size:18px;line-height:32px">⚡</span>';
  b.innerHTML=glyph+'<span>'+esc(label)+'</span>'; }); }catch(e){} })();
window.addEventListener('beforeunload', function(){ try{ if(!viewOnly&&!fromShare) saveLS(); }catch(e){} });
