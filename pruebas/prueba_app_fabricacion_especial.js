// Prueba · App «Producción diaria» con FABRICACIÓN ESPECIAL (Playwright). Antes (v4.17, respaldo) vs ahora.
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const DIR = '/home/claude/torre-de-control/web/torre_de_control_v2', VIEJA = '/home/claude/respaldos/especial/web/app.html';
const CHART = '/tmp/chartjs/package/dist/chart.umd.js';
let ok = 0, mal = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✔ ' + m); } else { mal++; console.log('  ✘ ' + m); } };
const f = (d, m, y) => ('0' + d).slice(-2) + '/' + ('0' + m).slice(-2) + '/' + y;
function datos(conEsp) {
  const P = [];
  const add = (op, n, dias, plan, real, ext, esp) => dias.forEach((d, i) => P.push({ fecha: f(d, 12, 2026), op, subId: op + '_' + n, sub: 'Sub ' + n, proyecto: 'Proyecto ' + op, cliente: 'C', comercial: 'Ana', linea: 'LINEA', real: real[i], plan, planta: 'BOGOTÁ',
    ext: ext ? ext[i] : 0, esp: conEsp ? (esp ? esp[i] : 0) : undefined }));
  add('4600', 1, [1, 2, 3], 1000, [1000, 1000, 2000], [500, 500, 1000], [0, 500, 1000]);   // 10.000 kg: 4.000 interna + 2.000 externa + 1.500 especial
  add('4601', 1, [2, 3], 500, [0, 0], null, [2000, 1000]);                                 // toda como fabricación especial
  add('4602', 1, [1, 4], 800, [800, 900], null, null);                                     // toda adentro
  const T = [['4600', 'Sub 1', 10000], ['4601', 'Sub 1', 3000], ['4602', 'Sub 1', 2000]].map(([op, s, kg]) => ({ op, area: 'PRODUCCION', subEstructura: s, pesoKgSub: kg, tarea: 'Kg Fabricados', sede: 'BOGOTÁ' }));
  return { P, T };
}
(async () => {
  const b = await chromium.launch(), errs = [];
  const abrir = async (archivo, conExt) => {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    p.on('pageerror', e => errs.push(path.basename(archivo) + ': ' + e.message));
    await p.clock.setFixedTime(new Date('2026-12-05T12:00:00-05:00'));
    await p.route('**/*', r => { const u = r.request().url();
      if (u.includes('chart.umd')) return r.fulfill({ path: CHART, contentType: 'application/javascript' });
      if (u.startsWith('file://')) return r.continue();
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
    const html = fs.readFileSync(archivo, 'utf8');
    const tmp = path.join(DIR, '_prueba_' + path.basename(archivo)); fs.writeFileSync(tmp, html);
    await p.goto('file://' + tmp); await p.waitForTimeout(800);
    const { P, T } = datos(conExt);
    await p.evaluate(([P, T]) => { state.produccion = P; state.tareas = T; state.tareasTodas = T; state.ops = []; currentOP = 'all'; currentSub = 'all';
      try { document.getElementById('loadingOverlay').style.display = 'none'; } catch (e) {}
      showPage('produccion', document.querySelector('.nav-item')); prodMesesSel = ['2026-12']; renderProduccion(); }, [P, T]);
    fs.unlinkSync(tmp);
    return p;
  };
  const leer = p => p.evaluate(() => {
    const t = i => (document.getElementById(i) || {}).textContent;
    const ch = charts.chartProdDiaria;
    return { real: t('prodKgReal'), realDesc: t('prodKgRealDesc'), plan: t('prodKgPlan'), cumpl: t('prodCumpl'), prom: t('prodProm'), proy: t('prodProy'),
      int: t('prodKgInt'), ext: t('prodKgExt'), pct: t('prodPctExt'), pend: t('prodKgPend'), esp: t('prodKgEsp'), pctEsp: t('prodPctEsp'),
      ds: ch.data.datasets.map(d => ({ l: d.label, st: d.stack, d: d.data.slice(0, 5) })), apilado: !!(ch.options.scales.x.stacked && ch.options.scales.y.stacked),
      th: [...document.querySelectorAll('#page-produccion thead th')].map(x => x.textContent),
      filas: [...document.querySelectorAll('#prodTablaBody tr')].map(tr => [...tr.children].map(td => td.textContent)),
      top: document.getElementById('prodTopOps').textContent };
  });
  console.log('Sin fabricación especial: igual que antes');
  const v = await leer(await abrir(VIEJA, false)), n0 = await leer(await abrir(path.join(DIR, 'app.html'), false));
  chk(['real', 'plan', 'cumpl', 'prom', 'proy', 'int', 'ext', 'pct', 'pend'].every(k => v[k] === n0[k]), 'mismos indicadores (kg, plan, cumplimiento, promedio, proyección, interna, externa, pendiente): ' + n0.real + ' · ' + n0.cumpl);
  chk(['Interna', 'Externa', 'Planeado'].every(l => JSON.stringify(v.ds.find(d => d.l === l).d) === JSON.stringify(n0.ds.find(d => d.l === l).d)), 'mismas barras por día');
  chk(v.filas.length === n0.filas.length && v.filas.every((f, i) => { const g = n0.filas[i].slice(); g.splice(7, 1); return JSON.stringify(f) === JSON.stringify(g); }), 'misma tabla (más la columna Especial)');
  chk(n0.esp === '—' && n0.pctEsp === '0%', 'sin datos especiales: KPI especial vacío');
  console.log('\nCon fabricación especial');
  const n = await leer(await abrir(path.join(DIR, 'app.html'), true));
  chk(/5[.,]700 kg/.test(n.int) && /2[.,]000 kg/.test(n.ext) && /4[.,]500 kg/.test(n.esp), 'interna ' + n.int + ' · externa ' + n.ext + ' · especial ' + n.esp);
  chk(/12[.,]200 kg/.test(n.real) && /interna \+ externa \+ especial/.test(n.realDesc), 'KG Fabricados del mes = interna + externa + especial: ' + n.real);
  chk(n.pctEsp === '36.9%' && n.pct === '16.4%', 'participación especial ' + n.pctEsp + ' · externa ' + n.pct);
  chk(/2[.,]800 kg/.test(n.pend), 'pendientes: (10.000 − 7.500) + (3.000 − 3.000) + (2.000 − 1.700) = ' + n.pend);
  const dsE = n.ds.find(d => d.l === 'Fabricación especial');
  chk(n.apilado && dsE && dsE.st === 'real' && n.ds.find(d => d.l === 'Planeado').st === 'plan', 'barras apiladas: interna + externa + especial (planeado aparte)');
  chk(JSON.stringify(dsE.d.slice(0, 4)) === JSON.stringify([0, 2500, 2000, 0]), 'barra especial por día: ' + dsE.d.slice(0, 4).join(', '));
  const color = await (await b.contexts()[b.contexts().length - 1].pages()[0]).evaluate(() => charts.chartProdDiaria.data.datasets.find(d => d.label === 'Fabricación especial').backgroundColor);
  chk(color === '#b57edc', 'color propio (morado claro ' + color + ')');
  chk(n.th.includes('Especial mes') && n.th.includes('Externa mes') && n.th.includes('Interna mes'), 'tabla: Interna mes · Externa mes · Especial mes');
  const f00 = n.filas.find(r => r[0] === '4600'), f01 = n.filas.find(r => r[0] === '4601');
  chk(f00 && /4[.,]000/.test(f00[5]) && /2[.,]000/.test(f00[6]) && /1[.,]500/.test(f00[7]) && /7[.,]500/.test(f00[10]) && /75%/.test(f00[12]), 'ejemplo del pedido (4600): 4.000 · 2.000 · 1.500 → acumulado 7.500, avance 75 %');
  chk(f01 && f01[5] === '0' && /3[.,]000/.test(f01[7]) && /100%/.test(f01[12]), 'O.P toda especial: avance 100 %');
  chk(/OP 4600/.test(n.top), 'O.P con más kilos usa el total fabricado');
  // filtros y paginador siguen funcionando
  const pg = b.contexts()[b.contexts().length - 1].pages()[0];
  const filtr = await pg.evaluate(() => { currentOP = '4601'; renderProduccion(); const r = document.getElementById('prodKgEsp').textContent, nf = document.querySelectorAll('#prodTablaBody tr').length; currentOP = 'all'; renderProduccion(); return [r, nf]; });
  chk(/3[.,]000 kg/.test(filtr[0]) && filtr[1] === 1, 'filtro de O.P (4601): especial ' + filtr[0] + ', 1 fila');
  const multi = await pg.evaluate(() => { state.produccion.push(Object.assign({}, state.produccion[0], { fecha: '05/11/2026', real: 0, plan: 0, ext: 0, esp: 900 })); prodMesesSel = ['2026-11', '2026-12']; renderProduccion(); return document.getElementById('prodKgEsp').textContent; });
  chk(/5[.,]400 kg/.test(multi), 'varios meses (nov + dic): especial ' + multi);
  const emb = await pg.evaluate(() => typeof embudoRealPorPlanta === 'function');
  chk(fs.readFileSync(path.join(DIR, 'embudo.js'), 'utf8').includes('cN(r.ext)+cN(r.esp)') && fs.readFileSync(path.join(DIR, 'historico.js'), 'utf8').includes('cN(r.ext)+cN(r.esp)'), 'Embudo (capacidad por planta) e Histórico suman la fabricación especial');
  chk(!errs.length, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
})();
