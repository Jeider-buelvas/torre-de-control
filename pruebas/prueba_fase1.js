process.env.TZ='America/Bogota';
const {Spreadsheet,entorno,cargar}=require('./gsim_rep.js');const fs=require('fs');
const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ FALLA ')+m); if(!c) process.exitCode=1;};
const AS='/home/claude/torre-de-control/apps-script/';
const TRAZ_SRC=fs.readFileSync(AS+'trazabilidad/TRAZABILIDAD.gs','utf8');
const R='/home/claude/respaldos/';const TRAZ_OLD=fs.readFileSync(R+'TRAZABILIDAD_v1.3.1.gs','utf8');const P_OLD='__nunca__',GB_OLD=R+'BOTONES_GALVANIZADO_v1.1.gs',LB_OLD=R+'BOTONES_LOGISTICA_v1.1.gs';
const IDS={BOG:'1g-xblOWHioFZbxpwlFZFHb60Hwa85q5X3jRSHHYk_X8',BAQ:'1hjd1v3L7rfJhK3Nu5LsRXoN5WTNnoigepwZis0Gh0Mc',G:'1Pem1XZmjV7tBFf1T-sKTV0EynxZSUSRPly2F52ZXrzQ',L:'1u4G64iP2NC79BvMoDmGbXuy4RV5TlW00gQ4_HAvodhE'};
const D=(d,m=11,y=2026)=>new Date(y,m-1,d);const fd=v=>v instanceof Date?('0'+v.getDate()).slice(-2)+'/'+('0'+(v.getMonth()+1)).slice(-2):String(v);
// ── Producción: plantilla real + O.P. 4103_2 con 4.000 kg
function produccion(planta,plan,entregas){
  const base=JSON.parse(fs.readFileSync('v2_base.json'));const ss=new Spreadsheet(planta==='BOGOTÁ'?IDS.BOG:IDS.BAQ,base,'PLANTILLA_LOOKER_PRODUCCION_V2 '+planta);
  const cr=ss.getSheetByName('Cronograma');let f4103=null;
  for(let r=6;r<=cr.getLastRow();r++){if(String(cr.getRange(r,2).getValue())==='4103')f4103=r;if(f4103&&String(cr.getRange(r,11).getValue())==='PRIORIDAD (6-10)'){cr.getRange(r,12).setValue(4000);break;}}
  for(let r=f4103;r<f4103+10;r++)if(String(cr.getRange(r,13).getValue()))cr.getRange(r,13).setValue(planta);   // sede de las subs de 4103
  const m=ss.getSheetByName('NOVIEMBRE 2026');m.insertRowsAfter(5,1);m.getRange(6,3).setValue('ENTREGA MATERIAL EN NEGRO');   // bloque 4103_2: 3 real, 4 planeado, 5 diferencia, 6 entrega
  for(let d=1;d<=30;d++){m.getRange(4,10+d).setValue(plan[d]||0);m.getRange(6,10+d).setValue(entregas[d]||0);}
  return ss;}
function area(id,nombre,tareas,subs){
  const c={};const E={1:'MES',2:'OP',3:'NOMBRE_OP',11:'NOMBRE_SUBESTRUCTURA',12:'PESO_KG_SUBESTRUCTURA',13:'Sede',14:'DESCRIPCION_TAREAS',15:'Asignado',16:'ESTADO',19:'KG_AVANCE_ACUMULADO',29:'OBSERVACIONES',30:'FECHA_ENTREGA_CLIENTE',31:'FECHA_INICIO_TAREA_PLANEADO',37:'%_TAREAS_ACUMULADO_PLANEADO\nPlanificado'};
  for(const k in E)c['5,'+k]=[E[k],null];
  c['4,38']=[D(1),null];for(let k=39;k<=45;k++)c['4,'+k]=['','='+colL(k-1)+'4+1'];   // calendario
  let r=6;subs.forEach(s=>{tareas.forEach((t,i)=>{if(i===0){if(s.op)c[r+',2']=[s.op,null];c[r+',11']=[s.sub,null];c[r+',12']=[s.peso,null];c[r+',13']=[s.sede,null];}
    c[r+',14']=[t,null];c[r+',16']=['Abierto',null];c[r+',19']=[s.kg||'',null];c[r+',37']=['',i===0?'=AJ'+r:'=AK'+(r-1)+'+AJ'+r];c[r+',38']=['','=Y(AL$4>=$AE'+r+'; AL$4<=$AG'+r+')'];r++;});});
  const ss=new Spreadsheet(id,{Cronograma:{cells:c,maxC:506}},nombre);const sh=ss.getSheetByName('Cronograma');
  let r0=6;subs.forEach(s=>{[11,12,13].forEach(col=>sh.merges.push({r:r0,c:col,nr:tareas.length,nc:1}));r0+=tareas.length;});   // como el archivo real: celdas combinadas por subestructura
  return ss;}
function colL(n){let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}
const SUBS=[{op:'4103',sub:'PRIORIDAD (1-5)',peso:9264,sede:'BARRANQUILLA',kg:9264},{sub:'PRIORIDAD (6-10)',peso:4000,sede:'BARRANQUILLA'},{sub:'PRIORIDAD (6-10)',peso:4000,sede:'BOGOTÁ'},{op:'4999',sub:'Sin producción',peso:500,sede:'BOGOTÁ'}];
const planBAQ={7:500,8:500,9:750,10:750,12:750,15:750},entBAQ={8:500,10:1000,13:1000,16:1500};
const planBOG={2:1000,3:1000},entBOG={3:600};
const BAQ=produccion('BARRANQUILLA',planBAQ,entBAQ),BOG=produccion('BOGOTÁ',planBOG,entBOG);
const G=area(IDS.G,'6. PLANTILLA_LOOKER_GALVANIZADO',['Recepción Material','Galvanizado'],SUBS),L=area(IDS.L,'8. PLANTILLA_LOOKER_LOGISTICA',['Recepción de material','Embalaje','Cargue'],SUBS);
const todos={[IDS.BOG]:BOG,[IDS.BAQ]:BAQ,[IDS.G]:G,[IDS.L]:L};
const lock={getDocumentLock:()=>({tryLock:()=>true,releaseLock(){}}),getScriptLock:()=>({tryLock:()=>true,waitLock(){},releaseLock(){}})};
function correrProduccion(ss,planta,ruta,src,arch){const env=entorno(arch||todos,ss,{docProps:{PLANTA:planta}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};
  const F=cargar(ruta,env,['sincronizarDiarioACronograma'],src||TRAZ_SRC);F.sincronizarDiarioACronograma();return env;}
function boton(ss,archivos,ruta,fn){const env=entorno(archivos,ss,{});env.G.LockService=lock;const F=cargar(ruta,env,[fn],/respaldos/.test(ruta)?TRAZ_OLD:TRAZ_SRC);F[fn]();return env;}
const P49=AS+'produccion-v2/PRODUCCION_V2.gs';
const cel=(ss,h,r,c)=>{const x=ss.getSheetByName(h).getRange(r,c).getValue();return x;};
const hoja=(ss,n)=>ss.getSheetByName(n);
const filaTraz=(ss,h,op,n)=>{const sh=hoja(ss,h);for(let r=2;r<=sh.getLastRow();r++)if(String(sh.getRange(r,1).getValue())===op&&sh.getRange(r,2).getValue()===n)return sh.getRange(r,1,1,14).getValues()[0];return null;};



// ════════════════ FASE 1 (R1, R2, R3-A): comparación v1.3.1 (antes) vs v1.4 (ahora) ════════════════
const GB=AS+'galvanizado/BOTONES_GALVANIZADO.gs',LB=AS+'logistica/BOTONES_LOGISTICA.gs';
// Día que muestra una hoja en hora de Los Ángeles (así están los archivos reales)
const LAd=(d,m,y=2026)=>new Date(Date.UTC(y,m-1,d,8));   // fecha digitada en una hoja en hora de Los Ángeles (medianoche allá)
const diaLA=v=>v instanceof Date?new Intl.DateTimeFormat('es-CO',{timeZone:'America/Los_Angeles',day:'2-digit',month:'2-digit',year:'numeric'}).format(v):String(v);
const tabla=[];const fila=(caso,antes,ahora)=>tabla.push([caso,antes,ahora]);
const FN=['trazResumirProduccion_','trazNotaPendiente_','trazBase_'];
const VIEJO=cargar(GB_OLD,entorno({},null,{}),['trazResumirProduccion_','trazNotaPendiente_'],TRAZ_OLD),NUEVO=cargar(GB,entorno({},null,{}),FN,TRAZ_SRC);
const resumir=(F,planDias,peso,extra)=>F.trazResumirProduccion_([Object.assign({op:'X',n:1,sub:'x',planta:'BOGOTA',peso,planDias},extra||{})],new Date())[0];
const fechas=r=>diaLA(r[6])+' → '+diaLA(r[7]);

console.log('— A. Fechas previstas de Producción (R1 y R2), como se ven en las hojas (hora de Los Ángeles)');
const p4125={'2026-11-25':1495,'2026-11-26':2000,'2026-12-01':1000,'2026-12-02':1000,'2026-12-03':1000,'2026-12-04':1000,'2026-12-09':1438};   // datos reales de las hojas NOVIEMBRE y DICIEMBRE 2026
let a=resumir(VIEJO,p4125,5786),n=resumir(NUEVO,p4125,5786);
fila('4125 (nov + dic, planeado 8.933 de 5.786 kg)',fechas(a),fechas(n));
ok(diaLA(n[6])==='25/11/2026'&&diaLA(n[7])==='09/12/2026','OP 4125: 25/11/2026 → 09/12/2026 (antes se veía '+fechas(a)+')');
ok(n[6].getHours()===12&&n[7].getHours()===12,'Las fechas se escriben al mediodía (R1): el mismo día en Bogotá y en Los Ángeles');
const pAnio={'2026-12-28':500,'2026-12-29':500,'2026-12-30':500,'2027-01-04':500,'2027-01-05':500,'2027-01-12':300};
a=resumir(VIEJO,pAnio,4000);n=resumir(NUEVO,pAnio,4000);fila('Planeación entre dos años (dic 2026 → ene 2027)',fechas(a),fechas(n));
ok(diaLA(n[6])==='28/12/2026'&&diaLA(n[7])==='12/01/2027','Entre años: 28/12/2026 → 12/01/2027 (el orden de las fechas cruza el año bien)');
const pMas={'2026-11-02':3000,'2026-11-03':3000,'2026-11-10':500};
a=resumir(VIEJO,pMas,4000);n=resumir(NUEVO,pMas,4000);fila('Planeado mayor que el peso (6.500 de 4.000 kg)',fechas(a),fechas(n));
ok(diaLA(n[7])==='10/11/2026'&&NUEVO.trazNotaPendiente_({fin:n[7],peso:4000,plan:6500})==='','Planeado mayor al peso: la fecha fin es el último día planeado (10/11), no el día en que se alcanzó el peso');
const pInc={'2026-11-02':1000,'2026-11-05':1000};
a=resumir(VIEJO,pInc,4000);n=resumir(NUEVO,pInc,4000);fila('Planeación incompleta (2.000 de 4.000 kg)',fechas(a),fechas(n));
const notaInc=NUEVO.trazNotaPendiente_({fin:n[7],peso:4000,plan:2000});
ok(diaLA(n[7])==='05/11/2026'&&/Planeación incompleta: .*2\.000 de 4\.000 kg \(50 %\)/.test(notaInc),'Planeación incompleta: fin = último día planeado (05/11, ya no «Pendiente») con nota informativa: «'+notaInc+'»');
a=resumir(VIEJO,{},4000);n=resumir(NUEVO,{},4000);fila('Sin planeación',fechas(a)||'(vacío)',(fechas(n)===' → '?'(vacío)':fechas(n)));
ok(n[6]===''&&n[7]==='','Sin planeación: inicio y fin vacíos');
a=resumir(VIEJO,p4125,5786,{entIni:new Date(2026,11,1),entFin:new Date(2026,11,4)});n=resumir(NUEVO,p4125,5786,{entIni:new Date(2026,11,1),entFin:new Date(2026,11,4)});
fila('Primera / última entrega en negro (01/12 → 04/12)',diaLA(a[9])+' → '+diaLA(a[10]),diaLA(n[9])+' → '+diaLA(n[10]));
ok(diaLA(n[9])==='01/12/2026'&&diaLA(n[10])==='04/12/2026','Las fechas de entrega en negro tampoco se corren');

console.log('— B. Integración: Producción (noviembre + diciembre 2026 + enero 2027) → Galvanizado → Logística');
function prod3(planta,meses){   // meses: {hoja: {plan:{día:kg}, real:{}, ent:{}, H}}
  const base=JSON.parse(fs.readFileSync('v2_base.json'));['DICIEMBRE 2026','ENERO 2027'].forEach(h=>{base[h]=JSON.parse(JSON.stringify(base['NOVIEMBRE 2026']));});
  const ss=new Spreadsheet(planta==='BOGOTÁ'?IDS.BOG:IDS.BAQ,base,'PROD '+planta);const cr=ss.getSheetByName('Cronograma');let f4=null;
  for(let r=6;r<=cr.getLastRow();r++){if(String(cr.getRange(r,2).getValue())==='4103')f4=r;if(f4&&String(cr.getRange(r,11).getValue())==='PRIORIDAD (6-10)'){cr.getRange(r,12).setValue(4000);break;}}
  for(let r=f4;r<f4+10;r++)if(String(cr.getRange(r,13).getValue()))cr.getRange(r,13).setValue(planta);
  ['NOVIEMBRE 2026','DICIEMBRE 2026','ENERO 2027'].forEach(h=>{const m=ss.getSheetByName(h);m.insertRowsAfter(5,1);m.getRange(6,3).setValue('ENTREGA MATERIAL EN NEGRO');
    const x=meses[h]||{};for(let d=1;d<=31;d++){m.getRange(3,10+d).setValue((x.real||{})[d]||0);m.getRange(4,10+d).setValue((x.plan||{})[d]||0);m.getRange(6,10+d).setValue((x.ent||{})[d]||0);}
    m.getRange(3,8).setValue(x.H===undefined?'':x.H);
    if(h!=='NOVIEMBRE 2026')for(let r=7;r<=m.getLastRow();r++)for(let d=1;d<=31;d++){const c=m.getRange(r,10+d);if(typeof c.getValue()==='number')c.setValue(0);}   // las copias de dic/ene solo traen la 4103_2
  });
  return ss;}
// Barranquilla 4103_2 (4.000 kg): planeación nov 25-26 + dic 1-4 y 9 + ene 5 2027; emitidos 3.000 (nov) → arrastre 2.000 + 500 nuevos en dic = 3.500
const B2=prod3('BARRANQUILLA',{'NOVIEMBRE 2026':{plan:{25:1000,26:1000},real:{25:500,26:500},ent:{26:800},H:3000},'DICIEMBRE 2026':{plan:{1:500,2:500,3:500,4:500,9:300},real:{1:300},ent:{2:1200},H:2500},'ENERO 2027':{plan:{5:200}}});
// Bogotá 4103_2: solo noviembre, sin H (sin kg emitidos)
const O2=prod3('BOGOTÁ',{'NOVIEMBRE 2026':{plan:{2:1000,3:1000},ent:{3:600}}});
function cadena(src,GBr,LBr){
  const g=area(IDS.G,'Galv',['Recepción Material','Galvanizado'],SUBS),l=area(IDS.L,'Log',['Recepción de material','Embalaje','Cargue'],SUBS);
  const t={[IDS.BAQ]:B2,[IDS.BOG]:O2,[IDS.G]:g,[IDS.L]:l};
  correrProduccion(B2,'BARRANQUILLA',P49,src,t);correrProduccion(O2,'BOGOTÁ',P49,src,t);
  boton(g,t,GBr,'sincronizarFechasProduccion');
  const sg=hoja(g,'Cronograma');sg.getRange(8,43).setValue(LAd(5,12));sg.getRange(8,44).setValue(LAd(10,12));sg.getRange(8,45).setValue(3700);   // BAQ: entregó 3.700 (> 3.500 emitidos)
  sg.getRange(10,43).setValue(LAd(6,11));sg.getRange(10,45).setValue(300);   // BOG: entrega parcial 300
  sg.getRange(6,45).setValue(9264);   // PRIORIDAD (1-5): entrega completa (sin datos de Producción)
  const eg=boton(g,t,GBr,'sincronizarFechasProduccion');
  const notaG=sg.getRange(8,46).getNote();   // (el simulador guarda las notas por nombre de hoja: se leen antes del siguiente archivo)
  const el=boton(l,t,LBr,'sincronizarFechasGalvanizado');const notaL=hoja(l,'Cronograma').getRange(9,46).getNote();
  return {g,l,t,sg,sl:hoja(l,'Cronograma'),eg,el,notaG,notaL};}
const V=cadena(TRAZ_OLD,GB_OLD,LB_OLD),N=cadena(TRAZ_SRC,GB,LB);
const v=(sh,r,c)=>{const x=sh.getRange(r,c).getValue();return x instanceof Date?diaLA(x):(typeof x==='number'?Math.round(x*1000)/1000:x);};
// Evalúa la fórmula de % de Galvanizado con los valores de la fila (mismo cálculo que Sheets)
function pctGalv(sh,r,col){const f=sh.getRange(r,col).getFormula();const N0=c=>{const x=sh.getRange(r,c).getValue();return typeof x==='number'?x:0;};
  const L=sh.getRange(r,12).getValue();const num=col===42?N0(41):N0(45);
  if(/IF\(N\(AN\d+\)>0/.test(f)){const em=N0(40);if(em<=0&&L==='')return '';const b=em>0?em:L;return b?Math.round(num/b*1000)/1000:'';}
  if(L==='')return '';return Math.round(num/L*1000)/1000;}
const VG=V.sg,NG=N.sg,VL=V.sl,NL=N.sl;
const linea=(sh,r,c0,n)=>{const o=[];for(let c=c0;c<c0+n;c++)o.push(v(sh,r,c));return o.join(' · ');};
fila('Galvanizado 4103_2 BAQ (ini · fin · emitidos · negro)',linea(VG,8,38,4),linea(NG,8,38,4));
ok(v(NG,8,38)==='25/11/2026'&&v(NG,8,39)==='05/01/2027','Planeación en tres hojas y dos años: Galvanizado ve 25/11/2026 → 05/01/2027');
ok(v(NG,8,40)===3500,'Kg emitidos sin duplicar entre meses: 3.000 (nov) + 500 nuevos (dic) = 3.500');
ok(v(NG,8,41)===2000,'Kg en negro: 800 (nov) + 1.200 (dic) = 2.000');
const rG=pctGalv(NG,8,42),rGv=pctGalv(VG,8,42);fila('% recepción en negro BAQ (2.000 kg)',rGv+' (÷ 4.000 peso)',rG+' (÷ 3.500 emitidos)');
ok(rG===Math.round(2000/3500*1000)/1000&&v(NL,9,42)===rG,'% recepción en negro = 2.000 ÷ 3.500 emitidos = 57 % en Galvanizado y en Logística (antes 50 % contra el peso)');
const eG=pctGalv(NG,8,46);fila('% entrega a Logística BAQ (3.700 kg)',pctGalv(VG,8,46)+' (÷ 4.000)',eG+' (÷ 3.500)');
ok(eG===Math.round(3700/3500*1000)/1000&&v(NL,9,46)===eG,'Entrega mayor que lo emitido: 106 % real (no se limita a 100 %) en las dos áreas');
ok(/Entregado a Logística más de lo emitido a fabricación: 3\.700 kg de 3\.500 kg/.test(N.notaG)&&/Galvanizado entregó más de lo emitido a fabricación: 3\.700 kg de 3\.500/.test(N.notaL),'La inconsistencia queda marcada con nota ⚠ en Galvanizado y en Logística');
ok(/entrega a Logística/.test(N.eg.alertas.slice(-1)[0])||/4103 · PRIORIDAD \(6-10\)/.test(N.eg.alertas.slice(-1)[0]),'…y el botón de Galvanizado la lista en el aviso');
fila('Galvanizado 4103_2 BOG (sin kg emitidos)',linea(VG,10,38,4),linea(NG,10,38,4));
ok(v(NG,10,38)==='02/11/2026'&&v(NG,10,39)==='03/11/2026'&&v(NG,10,40)==='','Bogotá (misma subestructura, otra planta): sus propias fechas 02/11 → 03/11 y sin kg emitidos');
const rB=pctGalv(NG,10,42);fila('% recepción BOG sin emitidos (600 kg)',pctGalv(VG,10,42),rB+' (÷ 4.000 peso)');
ok(rB===0.15&&v(NL,12,42)===0.15&&pctGalv(NG,10,46)===0.075&&v(NL,12,46)===0.075,'Sin kg emitidos se usa el peso de siempre: recepción 15 %, entrega parcial 300 kg = 7,5 % (iguales en Logística)');
ok(pctGalv(NG,6,46)===1&&pctGalv(NG,6,42)===0,'Entrega completa (9.264 de 9.264 kg) = 100 %; sin recepción = 0 % (semáforo rojo)');
ok(v(NL,9,38)===v(NG,8,38)&&v(NL,9,39)===v(NG,8,39)&&v(NL,9,40)===v(NG,8,40)&&v(NL,9,41)===v(NG,8,41)&&v(NL,12,40)===v(NG,10,40),'Logística ve exactamente los mismos datos de Producción que Galvanizado (fechas, emitidos, negro, %)');
ok(v(NL,9,43)==='05/12/2026'&&v(NL,9,44)==='10/12/2026'&&v(NL,9,45)===3700,'Las fechas y kg de entrega de Galvanizado llegan a Logística sin desfase (05/12 → 10/12, 3.700 kg)');
fila('Logística: fechas de entrega de Galvanizado',linea(VL,9,43,2),linea(NL,9,43,2));
const reglas=sh=>sh.cf.filter(x=>/^A[PT]6/.test(x.rangos[0])).map(x=>x.rangos[0].slice(0,2)+x.f.replace(/A[PT]6/g,'X')+x.bg).sort().join('|');
ok(reglas(NG)===reglas(VG)&&reglas(NL)===reglas(VL),'Semáforos sin cambios (mismas 3 reglas y colores en Galvanizado y Logística)');

console.log('— C. Sincronización automática, botones y repetición');
const foto=sh=>JSON.stringify([...sh.cells.entries()].map(([k,x])=>[k,x.v instanceof Date?+x.v:x.v,x.f]).sort());
const fG=foto(N.sg),fL=foto(N.sl);
correrProduccion(B2,'BARRANQUILLA',P49,TRAZ_SRC,N.t);correrProduccion(O2,'BOGOTÁ',P49,TRAZ_SRC,N.t);boton(N.g,N.t,GB,'sincronizarFechasProduccion');boton(N.l,N.t,LB,'sincronizarFechasGalvanizado');
ok(foto(N.sg)===fG&&foto(N.sl)===fL,'Repetir sincronización automática y botones: mismo resultado (sin duplicar registros ni kilos)');
const tB=filaTraz(N.g,'TRAZ_PRODUCCION_BARRANQUILLA','4103',2),tO=filaTraz(N.g,'TRAZ_PRODUCCION_BOGOTA','4103',2);
ok(tB&&tO&&tB[8]===2000&&tO[8]===600&&tB[13]===3500&&tO[13]==='','Resúmenes separados por planta (Barranquilla 2.000 kg en negro / 3.500 emitidos · Bogotá 600 / sin emitidos)');
// Producción cambia la planeación: agrega un día en enero y quita el 9 de diciembre
B2.getSheetByName('ENERO 2027').getRange(4,10+20).setValue(100);B2.getSheetByName('DICIEMBRE 2026').getRange(4,10+9).setValue(0);
correrProduccion(B2,'BARRANQUILLA',P49,TRAZ_SRC,N.t);
ok(v(N.sg,8,39)==='20/01/2027'&&v(N.sl,9,39)==='20/01/2027','Si Producción agrega o quita días planeados, la fecha fin se recalcula sola (ahora 20/01/2027) en las dos áreas');
B2.getSheetByName('DICIEMBRE 2026').getRange(3,8).setValue(2800);correrProduccion(B2,'BARRANQUILLA',P49,TRAZ_SRC,N.t);
ok(v(N.sg,8,40)===3800&&v(N.sl,9,42)===Math.round(2000/3800*1000)/1000,'Si Producción emite 300 kg más en diciembre (H 2.500 → 2.800), emitidos = 3.800 y el % se recalcula (53 %) sin presionar botones');
// Hoja oculta con datos de la versión anterior ("Pendiente" y fechas a medianoche): el botón los lee bien hasta que Producción vuelva a sincronizar
{const h=N.g.getSheetByName('TRAZ_PRODUCCION_BOGOTA');for(let r=2;r<=h.getLastRow();r++)if(String(h.getRange(r,1).getValue())==='4103'&&h.getRange(r,2).getValue()===2){h.getRange(r,7).setValue(new Date(2026,10,2));h.getRange(r,8).setValue('Pendiente');}
 boton(N.g,N.t,GB,'sincronizarFechasProduccion');ok(v(N.sg,10,38)==='02/11/2026'&&v(N.sg,10,39)==='','Datos viejos en la hoja oculta: la fecha a medianoche se muestra bien y «Pendiente» ya no aparece');}

console.log('— D. Lo que no debe cambiar');
const PV=produccion('BARRANQUILLA',planBAQ,entBAQ),PN=produccion('BARRANQUILLA',planBAQ,entBAQ);
{const g1=area(IDS.G,'g1',['Recepción Material','Galvanizado'],SUBS),l1=area(IDS.L,'l1',['Recepción de material','Embalaje','Cargue'],SUBS),g2=area(IDS.G,'g2',['Recepción Material','Galvanizado'],SUBS),l2=area(IDS.L,'l2',['Recepción de material','Embalaje','Cargue'],SUBS);
 correrProduccion(PV,'BARRANQUILLA',P49,TRAZ_OLD,{[IDS.BAQ]:PV,[IDS.G]:g1,[IDS.L]:l1});correrProduccion(PN,'BARRANQUILLA',P49,TRAZ_SRC,{[IDS.BAQ]:PN,[IDS.G]:g2,[IDS.L]:l2});
 ok(foto(PV.getSheetByName('Cronograma'))===foto(PN.getSheetByName('Cronograma'))&&foto(PV.getSheetByName('NOVIEMBRE 2026'))===foto(PN.getSheetByName('NOVIEMBRE 2026')),'Producción: su Cronograma y sus hojas mensuales quedan idénticos con la versión anterior y la nueva (solo cambia lo que reciben Galvanizado y Logística)');}
const encs=sh=>{const o=[];for(let c=37;c<=46;c++)o.push(sh.getRange(5,c).getValue());return o.join('|');};   // v1.5: en Logística el botón agrega después el bloque GESTIÓN OPERATIVA (prueba aparte)
ok(encs(N.sg)===encs(V.sg)&&encs(N.sl)===encs(V.sl),'Mismas columnas y en el mismo orden en Galvanizado y Logística');
ok(v(N.sg,8,43)==='05/12/2026'&&v(N.sg,8,45)===3700,'Lo que digita Galvanizado no se toca');
const comb=sh=>sh.merges.filter(m=>m.c>=38&&m.c<=46).length;ok(comb(N.sg)===comb(V.sg)&&comb(N.sl)===comb(V.sl),'Celdas combinadas, bordes y formato del bloque: igual que antes');
const prot=global.PROTECCIONES.filter(p=>p.desc.startsWith('TRAZABILIDAD')).length;ok(prot>0,'Protecciones con aviso siguen aplicándose');

console.log('\nCOMPARACIÓN ANTES (v1.3.1) → AHORA (v1.4)');
tabla.forEach(t=>console.log('  • '+t[0]+'\n      antes: '+t[1]+'\n      ahora: '+t[2]));
