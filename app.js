(async () => {
/* poeira luminosa em volta dos botões de turma: verde para a que está em andamento, dourada para a que vai começar */
const poeira = cx => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const cv = cx.querySelector('canvas'), c = cv.getContext('2d'), M = 34, CORES = {viva: ['#5fd0c0', '#c9f2e6'], nova: ['#f4d4a2', '#ffb45e']}; let ps = [], az = [], vendo = false, id = 0, ant = 0;
  const medir = () => { const r = cx.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); cv.width = (r.width + 2 * M) * k; cv.height = (r.height + 2 * M) * k; c.setTransform(k, 0, 0, k, 0, 0); az = [...cx.querySelectorAll('a')].filter(a => CORES[a.className]).map(a => { const q = a.getBoundingClientRect(); return {x: q.left - r.left + M, y: q.top - r.top + M, w: q.width, h: q.height, n: a.className === 'nova' ? 34 : 18, cor: CORES[a.className]}; }); ps = az.flatMap(a => Array.from({length: a.n}, () => nascer({a}, true))); };
  const nascer = (p, meio) => { const a = p.a, t = Math.random() * 2 * (a.w + a.h); [p.x, p.y] = t < a.w ? [a.x + t, a.y] : t < a.w + a.h ? [a.x + a.w, a.y + t - a.w] : t < 2 * a.w + a.h ? [a.x + t - a.w - a.h, a.y + a.h] : [a.x, a.y + t - 2 * a.w - a.h]; p.vx = (Math.random() - .5) * 9; p.vy = -3 - Math.random() * 11; p.r = .5 + Math.random() * 1.3; p.d = 1.8 + Math.random() * 2.6; p.i = meio ? Math.random() * p.d : 0; p.cor = a.cor[+(Math.random() > .6)]; return p; };
  const passo = q => { const dt = Math.min((q - ant) / 1000, .05); ant = q; c.clearRect(0, 0, cv.width, cv.height); for (const p of ps) { p.i += dt; if (p.i > p.d) nascer(p); p.x += (p.vx + Math.sin(q / 700 + p.d * 9) * 5) * dt; p.y += p.vy * dt; c.globalAlpha = Math.sin(Math.PI * p.i / p.d) * .9; c.fillStyle = p.cor; c.shadowColor = p.cor; c.shadowBlur = 6; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } id = vendo ? requestAnimationFrame(passo) : 0; };
  new ResizeObserver(medir).observe(cx); new IntersectionObserver(([v]) => { vendo = v.isIntersecting; if (vendo && !id) { ant = performance.now(); id = requestAnimationFrame(passo); } }).observe(cx); };
const ler = async u => { const r = await fetch(u, {cache: 'no-cache'}); if (!r.ok) throw Error(u); return r.json(); };
let indice, cal, fundos;
try {
  indice = await ler('turmas/indice.json');
  /* o navegador pode guardar uma página antiga por alguns minutos: se houver versão mais nova, abre a nova */
  const url = new URL(location.href), v = +url.searchParams.get('v') || 0;
  if (indice.versao > (window.VERSAO || 0) && v !== indice.versao) { url.searchParams.set('v', indice.versao); location.replace(url); return; }
  if (v) { url.searchParams.delete('v'); history.replaceState(null, '', url); }
  /* uma vez por versão, troca as cópias antigas guardadas dos endereços de cada turma */
  try { if (localStorage.getItem('mba-versao') !== String(window.VERSAO)) Promise.all([location.pathname, ...indice.turmas.map(t => '?turma=' + encodeURIComponent(t.id))].map(u => fetch(u, {cache: 'reload'}))).then(() => localStorage.setItem('mba-versao', window.VERSAO)).catch(() => {}); } catch {}
  const pub = indice.turmas.filter(t => t.publicada), pedida = new URLSearchParams(location.search).get('turma');
  let lembrada; try { lembrada = localStorage.getItem('mba-turma'); } catch {}
  const t = indice.turmas.find(t => t.id === pedida) || pub.find(t => t.id === lembrada) || pub.find(t => t.id === indice.padrao) || pub[0];
  [cal, fundos] = await Promise.all([ler(`turmas/${t.id}/calendario.json`), ler('fundos-zoom/indice.json')]);
  if (pub.length > 1 || !t.publicada) {
    /* situação pela data de hoje: em andamento, por começar ou concluída */
    const h = new Date(), hj = new Date(h.getFullYear(), h.getMonth(), h.getDate()), sit = x => { const i = MBA.data(x.inicio), f = MBA.data(x.termino); return !i ? ['', ''] : hj < i ? ['nova', `Começa em ${x.inicio}`] : f && hj > f ? ['fim', 'Concluída'] : ['viva', 'Em andamento']; };
    const l = [...pub, ...(t.publicada ? [] : [t])], bot = (x, extra) => `<a class="${sit(x)[0]}" href="?turma=${encodeURIComponent(x.id)}&v=${window.VERSAO}" data-turma="${MBA.e(x.id)}" ${x.id === t.id ? 'aria-current="true"' : ''}><strong>${MBA.e(x.nome)}${x.publicada ? '' : ' (rascunho)'}</strong>${extra && sit(x)[1] ? `<span>${sit(x)[1]}</span>` : ''}</a>`;
    document.querySelector('#turmas').innerHTML = `<canvas aria-hidden="true"></canvas><div role="group" aria-label="Escolha a sua turma">${l.map(x => bot(x, true)).join('')}</div>`;
    document.querySelector('#troca').innerHTML = `<span>Você está vendo</span>${l.map(x => bot(x)).join('')}`;
    try { sessionStorage.setItem('mba-botoes', document.querySelector('#turmas').innerHTML); } catch {}
    poeira(document.querySelector('#turmas'));
    /* a troca mantém a seção ou a ementa aberta, e a escolha fica lembrada neste aparelho */
    document.addEventListener('click', ev => { const a = ev.target.closest('[data-turma]'); if (!a) return; try { localStorage.setItem('mba-turma', a.dataset.turma); } catch {} if (location.hash) a.href = '?turma=' + encodeURIComponent(a.dataset.turma) + '&v=' + window.VERSAO + location.hash; });
  }
} catch (x) { document.querySelector('#falha').hidden = false; document.querySelectorAll('[data-vista]').forEach(v => v.hidden = true); return; }
const {trilhas, info, jornada, disciplinas} = cal, {e, MES, data, semAcento, ementaHTML, temEmenta} = MBA;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const curto = s => { const d = data(s); if (!d) return {dia: '··', mes: 'a definir', ano: ''}; return {dia: String(d.getDate()).padStart(2, '0'), mes: MES[d.getMonth()].slice(0, 3), ano: d.getFullYear()}; };
const agora = new Date(), hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
const porId = id => disciplinas.find(d => d.id === id);
const nomeTrilha = d => d.trilha ? trilhas.find(t => t.id === d.trilha).nome : 'Abertura';
const cor = d => `--cor:var(--t${d.trilha})`;
const terminou = d => { const x = data(d.aoVivo); if (!x) return false; x.setHours(22); return x < agora; };
const proxima = disciplinas.filter(d => data(d.aoVivo) && !terminou(d)).sort((a, b) => data(a.aoVivo) - data(b.aoVivo))[0];
const foto = d => `<img src="${e(d.foto || 'assets/marca/docente.svg')}" alt="${e(d.docente)}" loading="lazy">`;
const linkedin = d => d.linkedin ? `<a href="${e(d.linkedin)}" target="_blank" rel="noopener">Ver perfil no LinkedIn</a>` : /^professor a confirmar/i.test(d.docente || '') ? '' : '<span class="doc">LinkedIn não informado</span>';
const datas = d => [
  ['Conteúdo gravado liberado em', d.gravada],
  ['Aula ao vivo', `${d.aoVivo}<br>${d.dia}, ${d.horario}`],
  ['Período de atividades', d.atividades],
  ['Prazo de entrega', d.entrega]
].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');

/* ---------- abertura ---------- */
if (proxima) {
  const c = curto(proxima.aoVivo), dias = Math.round((data(proxima.aoVivo) - hoje) / 864e5);
  $('#proxima').innerHTML = `<div class="prox"><div class="retrato">${foto(proxima).replace(' loading="lazy"', '')}</div>
    <p class="data">${c.dia} ${c.mes}<small>${proxima.dia}, ${proxima.horario}</small></p>
    <div class="txt"><p class="rot">Próxima aula ao vivo, ${dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`}</p><h2>${e(proxima.nome)}</h2><p>com ${e(proxima.docente)}</p></div>
    <button class="bt tinta" data-abrir="${proxima.id}">Ver detalhes</button></div>`;
}
const semDia = s => (s || '').split(', ')[1] || s || 'A definir';
$('#numeros').innerHTML = [['Disciplinas', info.totalDisciplinas], ['Carga horária', info.totalHoras + 'h'], ['Duração', String(info.duracao || '').replace(/^(\d+) (.*)$/, '$1<small>$2</small>')], ['Trilhas', trilhas.length], ['Início', semDia(info.inicio), 'd'], ['Término', semDia(info.termino), 'd']]
  .map(([a, b, k]) => `<div class="${k || ''}"><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('#qual-turma').textContent = $('#turmas').childElementCount ? cal.nome : '';
const pausas = info.pausas || (info.recesso?.inicio ? [{nome: 'Recesso', ...info.recesso}] : []);
$('#avisos').innerHTML = pausas.map(p => `<p><strong>${e(p.nome)}:</strong> ${p.inicio} a ${p.fim}. Não haverá aulas neste período.</p>`).join('') +
  (info.avisos || []).map(a => `<p><strong>${e(a.titulo)}:</strong> ${e(a.texto)}</p>`).join('') +
  (info.feriados || []).filter(f => f.aulaRemarcada).map(f => `<p><strong>${f.nome} (${f.data}):</strong> aula remarcada para ${f.aulaRemarcada}.</p>`).join('');
$('#jornada-lista').innerHTML = jornada.componentes.map(c => `<li>${e(c.nome)}<b>${c.horas}h</b></li>`).join('');
$('#leque').innerHTML = [22, 4, 1, 25].map(i => fundos[i]).map(f => `<img src="${f.mini}" alt="" loading="lazy">`).join('');

/* ---------- lista e mês ---------- */
let trilhaSel = -1, modo = 'lista', ref = (proxima && data(proxima.aoVivo)) || data(info.inicioCurto) || hoje;
let mes = new Date(ref.getFullYear(), ref.getMonth(), 1);
$('#filtros').innerHTML = trilhas.map(t => { const g = disciplinas.filter(d => d.trilha === t.id), f = g.filter(terminou).length;
  return `<button data-t="${t.id}" aria-pressed="false" style="--cor:var(--t${t.id})"><i>${String(t.id).padStart(2, '0')}</i><strong>${e(t.nome)}</strong><span>${e(t.descricao || '')}</span><small>${g.length} disciplinas${f === g.length && f ? ', concluída' : f ? `, ${f} realizadas` : ''}</small><u style="width:${g.length ? f / g.length * 100 : 0}%"></u></button>`; }).join('');
const filtradas = () => { const q = semAcento($('#busca').value.trim());
  return disciplinas.filter(d => (trilhaSel < 0 || d.trilha === trilhaSel) && (!q || semAcento(`${d.nome} ${nomeTrilha(d)} ${d.docente}`).includes(q))); };
/* Pionira: a disciplina já liberada abre a própria trilha; as próximas convidam a explorar */
const CONVITE = 'Acesse a Pionira e conheça gratuitamente a plataforma do MBA!';
const liberada = d => { const x = data(d.gravada) || data(d.aoVivo); return !!(x && x <= hoje && (d.pionira || cal.pionira)); };
const pionira = (d, grande) => { const ok = liberada(d), u = ok ? d.pionira || cal.pionira : 'https://pionira.tec.br/', rot = ok ? (grande ? 'Abrir a trilha na Pionira' : 'Abrir na Pionira') : (grande ? CONVITE : 'Explorar a Pionira');
  return `<a class="pio ${ok ? 'aberta' : ''} ${grande ? 'grande' : ''}" href="${e(u)}" target="_blank" rel="noopener" title="${ok ? `Abrir a trilha de ${e(d.nome)} na Pionira` : CONVITE}"><img src="assets/marca/pionira.png" alt="" width="34" height="34"><span>${rot}</span></a>`; };
const linha = d => { const c = curto(d.aoVivo), ehProx = d === proxima;
  return `<div class="disc ${terminou(d) ? 'feita' : ''} ${ehProx ? 'prox-aula' : ''}" data-abrir="${d.id}" style="${cor(d)}">
  <div class="dt"><b>${c.dia}</b><span>${c.mes} ${c.ano}</span></div>
  <div class="quem">${foto(d)}<div><h4><button data-abrir="${d.id}">${d.numero ? d.numero + '. ' : ''}${e(d.nome)}</button></h4><span class="doc">${e(d.docente)}</span>
  ${ehProx ? '<br><span class="selo">Próxima aula ao vivo</span>' : ''}${d.remarcada ? '<br><span class="selo">Remarcada</span>' : ''}</div></div>
  <dl class="pares">${[['Gravada', d.gravada], ['Atividades', d.atividades], ['Entrega', d.entrega]].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('') || `<div><dt>${d.dia}</dt><dd>${d.horario}</dd></div>`}</dl>
  <div class="fim">${temEmenta(d) ? `<a class="ver" href="#ementa-${d.id}">Ver ementa</a>` : '<span class="sem">Ementa ainda não publicada</span>'}${pionira(d)}</div></div>`; };
const vista = {
  lista(l) { return [{id: 0, nome: 'Abertura'}, ...trilhas].map(t => { const g = l.filter(d => d.trilha === t.id); if (!g.length) return '';
    return `<section class="grupo" style="--cor:var(--t${t.id})"><header><h3>${t.id ? `Trilha ${t.id}: ` : ''}${e(t.nome)}</h3>${t.id ? `<span>${g.length} ${g.length > 1 ? 'disciplinas' : 'disciplina'}</span>` : ''}</header>${g.map(linha).join('')}</section>`; }).join(''); },
  mes(l) {
    const a = mes.getFullYear(), m = mes.getMonth(), ult = new Date(a, m + 1, 0).getDate(), ini = mes.getDay();
    const evs = l.flatMap(d => [['gravada', 'Conteúdo gravado', d.gravada], ['v', 'Aula ao vivo', d.aoVivo], ['ent', 'Prazo de entrega', d.entrega]].filter(x => data(x[2])).map(([k, r, s]) => ({k, r, d, q: data(s)})))
      .filter(x => x.q.getFullYear() === a && x.q.getMonth() === m).sort((x, y) => x.q - y.q);
    let cel = '';
    for (let i = 0; i < Math.ceil((ini + ult) / 7) * 7; i++) { const n = i - ini + 1; if (n < 1 || n > ult) { cel += '<div class="cel fora"></div>'; continue; }
      const q = new Date(a, m, n), do_ = evs.filter(x => +x.q === +q), pausa = pausas.find(p => q >= data(p.inicio) && q <= data(p.fim)), rec = !!pausa, fer = (info.feriados || []).find(f => +data(f.data) === +q);
      const ev0 = do_.find(x => x.k === 'v') || do_[0];
      cel += `<div class="cel ${do_.length ? 'tem' : ''} ${rec ? 'rec' : ''} ${+q === +hoje ? 'hoje' : ''}" ${ev0 ? `style="${cor(ev0.d)}"` : ''}><span>${n}</span>${rec && (n === 1 || +q === +data(pausa.inicio)) ? `<small>${e(pausa.nome)}</small>` : ''}${fer ? `<small>${fer.nome}</small>` : ''}${do_.map(x => `<button class="ev ${x.k}" data-abrir="${x.d.id}" style="${cor(x.d)}"><i>${x.r}</i>${e(x.d.nome)}</button>`).join('')}</div>`; }
    const lim0 = data(info.inicioCurto) || new Date(2020, 0), lim1 = data(info.terminoCurto) || new Date(2040, 0);
    return `<div class="mes-cab"><h3>${MES[m]} de ${a}</h3><button data-mes="-1" ${mes <= lim0 ? 'disabled' : ''}>Anterior</button><button data-mes="1" ${new Date(a, m + 1, 1) > lim1 ? 'disabled' : ''}>Próximo</button></div>
    <div class="grade">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(x => `<b>${x}</b>`).join('')}${cel}</div>
    <ul class="agenda">${evs.map(x => `<li><button data-abrir="${x.d.id}" style="${cor(x.d)}"><b>${String(x.q.getDate()).padStart(2, '0')}</b><div>${e(x.d.nome)}<span>${x.r}</span></div></button></li>`).join('') || '<li class="vazio">Nenhuma atividade neste mês com os filtros selecionados.</li>'}</ul>`; }
};
const desenhar = () => { const l = filtradas();
  $('#filtro-ativo').innerHTML = trilhaSel > 0 ? `<button>Mostrando a Trilha ${trilhaSel}. Ver todas</button>` : '';
  $('#lista').innerHTML = l.length ? vista[modo](l) : '<p class="vazio">Nenhuma disciplina encontrada com os filtros selecionados.</p>'; };
$('#busca').addEventListener('input', desenhar);
$('#filtros').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const n = +b.dataset.t; trilhaSel = n === trilhaSel ? -1 : n;
  $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.t === trilhaSel));
  if (modo === 'mes' && trilhaSel > 0) { const g = disciplinas.filter(d => d.trilha === trilhaSel), q = data((g.find(d => !terminou(d)) || g[0]).aoVivo); if (q) mes = new Date(q.getFullYear(), q.getMonth(), 1); }
  desenhar(); if (trilhaSel > 0) $('#disciplinas').scrollIntoView(); });
$('#filtro-ativo').addEventListener('click', ev => { if (ev.target.closest('button')) { trilhaSel = -1; $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', false)); desenhar(); } });
for (const m of ['lista', 'mes']) $('#modo-' + m).addEventListener('click', () => { modo = m; for (const k of ['lista', 'mes']) $('#modo-' + k).setAttribute('aria-pressed', k === m); desenhar(); });
desenhar();

const baixarIcs = (l, nome) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([MBA.ics(l, cal)], {type: 'text/calendar;charset=utf-8'})); a.download = nome + '.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
$('#agenda-toda').addEventListener('click', () => baixarIcs(disciplinas, 'mba-calendario-' + cal.id));

/* ---------- aulas especiais: quem vem, quem já veio e os nomes ainda em segredo ---------- */
const esp = cal.especiais || [], SIT = {proxima: 'Próxima aula especial', confirmada: 'Presença confirmada', realizada: 'Aula realizada'};
if (esp.length) { const segredo = esp.every(x => x.situacao === 'surpresa');
  $('#especiais').classList.toggle('segredo', segredo);
  $('#esp-titulo').innerHTML = segredo ? 'Grandes nomes, <em>ainda em segredo</em>' : 'Aulas especiais com <em>grandes nomes</em>';
  $('#esp-texto').textContent = segredo ? 'Convidados especiais vão se juntar à jornada desta turma. Cada cartão guarda um nome, que será revelado no momento certo.' : 'Autores e pensadores que são referência no mundo conversam ao vivo com a turma.';
  $('#especiais').innerHTML = esp.map(x => x.situacao === 'surpresa' ? `<article class="surpresa"><i aria-hidden="true">?</i><div><p>Convidado especial</p><h3>A revelar</h3></div></article>`
    : `<article class="${x.situacao}"><img src="${e(x.foto)}" alt="${e(x.nome)}" loading="lazy"><div><p>${SIT[x.situacao]}</p><h3>${e(x.nome)}</h3><span>${e(x.apresentacao)}</span>${x.tema ? `<q>${e(x.tema)}</q>` : ''}<b>${e(x.quando)}</b>${x.pionira ? `<a class="pio aberta" href="${e(x.pionira)}" target="_blank" rel="noopener"><img src="assets/marca/pionira.png" alt="" width="34" height="34"><span>Rever na Pionira</span></a>` : ''}</div></article>`).join('');
} else $('#sec-especiais').hidden = true;

/* ---------- depoimentos ---------- */
(() => { const t = document.querySelector('#dep-trilho'), f = [...t.children], b = document.querySelector('.dep-setas [data-dep="0"]'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let i = 0, vendo = false, sobre = false, parado = calmo;
  const marcar = () => f.forEach((x, k) => x.classList.toggle('ativo', k === i));
  const ir = n => { i = (n + f.length) % f.length; marcar(); t.scrollTo({left: f[i].offsetLeft - f[0].offsetLeft, behavior: calmo ? 'auto' : 'smooth'}); };
  const parar = p => { parado = p; b.textContent = p ? 'Continuar' : 'Pausar'; b.setAttribute('aria-pressed', p); };
  document.querySelectorAll('[data-dep]').forEach(x => x.addEventListener('click', () => { const p = +x.dataset.dep; if (!p) return parar(!parado); parar(true); ir(i + p); }));
  const dv = document.querySelector('#dep-video'), v = dv.querySelector('video'), limpar = () => { v.pause(); v.removeAttribute('src'); v.load(); v.hidden = false; dv.querySelector('iframe')?.remove(); };
  document.querySelectorAll('[data-video]').forEach(x => x.addEventListener('click', () => { parar(true); limpar(); v.src = x.dataset.video; dv.showModal(); v.play().catch(() => {}); }));
  /* trechos da live: tocam direto do YouTube, do começo ao fim da fala */
  document.querySelectorAll('[data-yt]').forEach(x => x.addEventListener('click', () => { parar(true); limpar(); const [ini, fim] = x.dataset.yt.split('-'), q = document.createElement('iframe'); q.src = `https://www.youtube-nocookie.com/embed/YQS3Y0IxwFU?autoplay=1&rel=0&start=${ini}&end=${fim}`; q.title = x.getAttribute('aria-label'); q.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; q.allowFullscreen = true; q.referrerPolicy = 'strict-origin-when-cross-origin'; v.hidden = true; dv.append(q); dv.showModal(); }));
  dv.addEventListener('click', ev => { if (ev.target === dv || ev.target.closest('[data-fechar-video]')) dv.close(); }); dv.addEventListener('close', () => { if (!dv.open) limpar(); });
  let espera; t.addEventListener('scroll', () => { clearTimeout(espera); espera = setTimeout(() => { if (t.scrollLeft + t.clientWidth >= t.scrollWidth - 4 && i >= f.length - 2) return; const x = t.scrollLeft + f[0].offsetLeft; i = f.reduce((m, y, k) => Math.abs(y.offsetLeft - x) < Math.abs(f[m].offsetLeft - x) ? k : m, 0); marcar(); }, 140); });
  t.addEventListener('pointerdown', () => parar(true)); t.addEventListener('keydown', () => parar(true));
  t.addEventListener('mouseenter', () => sobre = true); t.addEventListener('mouseleave', () => sobre = false);
  new IntersectionObserver(([v]) => vendo = v.isIntersecting, {threshold: .4}).observe(t);
  setInterval(() => { if (vendo && !sobre && !parado && !document.hidden) ir(i + 1); }, 7000); marcar(); })();

/* ---------- docentes ---------- */
const nomes = d => (d.docente || '').split(/,\s*com participação de\s+|\s+e\s+/).map(x => x.trim()).filter(x => x && x !== 'A informar' && !/a confirmar$/i.test(x));
const gente = new Map(); for (const d of disciplinas) for (const n of nomes(d)) { if (!gente.has(n)) gente.set(n, {nome: n, foto: disciplinas.find(x => x.foto && (x.docente || '').trim() === n) || disciplinas.find(x => x.foto && nomes(x)[0] === n) || {docente: n}, l: []}); gente.get(n).l.push(d); }
$('#docentes').innerHTML = [...gente.values()].map(g => `<article>${foto(g.foto)}<div><h3>${e(g.nome)}</h3>${g.l.map(d => `<button data-abrir="${d.id}">${e(d.nome)}</button>`).join('')}</div></article>`).join('');
$$('[data-passo]').forEach(b => b.addEventListener('click', () => $('#docentes').scrollBy({left: b.dataset.passo * 636, behavior: 'smooth'})));

/* ---------- detalhe da disciplina ---------- */
const abrir = id => { const d = porId(id), dl = $('#detalhe'); dl.style.cssText = cor(d);
  dl.innerHTML = `<div class="dlg-topo"><h2 id="detalhe-nome">${e(d.nome)}</h2><p>${d.trilha ? `Disciplina ${d.numero}, Trilha ${d.trilha}: ${e(nomeTrilha(d))}` : 'Abertura'}</p><button class="fechar" data-fechar aria-label="Fechar">×</button></div>
  <div class="dlg">${d.obs ? `<p class="aviso">${e(d.obs)}</p>` : ''}<dl class="datas">${datas(d)}</dl>
  <div class="quem">${foto(d)}<div><h3>${e(d.docente)}</h3>${linkedin(d)}</div></div>
  ${pionira(d, true)}
  <strong>Jornada de Valor (10h)</strong><div class="barrinha">${jornada.componentes.map(c => `<span title="${e(c.nome)}">${c.horas}h</span>`).join('')}</div>
  <p class="acoes">${temEmenta(d) ? `<a class="bt tinta" href="#ementa-${d.id}">Ver ementa completa</a>` : ''}<button class="bt linha" data-ics="${d.id}">Adicionar à agenda</button></p>
  ${temEmenta(d) ? '' : '<p class="nota">A ementa desta disciplina ainda não foi publicada.</p>'}</div>`;
  if (!dl.open) dl.showModal(); dl.scrollTop = 0; };
document.addEventListener('click', ev => { const t = ev.target;
  if (t.closest('[data-fechar]') || t.tagName === 'DIALOG') return t.closest('dialog').close();
  const ic = t.closest('[data-ics]'); if (ic) { const d = porId(+ic.dataset.ics); return baixarIcs([d], 'mba-' + MBA.slug(d.nome)); }
  const m = t.closest('[data-mes]'); if (m) { mes = new Date(mes.getFullYear(), mes.getMonth() + +m.dataset.mes, 1); return desenhar(); }
  const r = t.closest('[data-rolar]'); if (r) { ev.preventDefault(); return $('#' + r.dataset.rolar).scrollIntoView(); }
  if (t.closest('a')) { const dl = t.closest('dialog'); if (dl && t.closest('a').hash) dl.close(); return; }
  const a = t.closest('[data-abrir]'); if (a) return abrir(+a.dataset.abrir);
  const f = t.closest('[data-fundo]'); if (f) ampliar(+f.dataset.fundo); });

/* ---------- fundos ---------- */
const cols = [...new Set(fundos.map(f => f.col))]; let colSel = '';
const baixar = f => `<span class="baixar"><a href="${f.png}" download>Baixar PNG (${String(f.mb).replace('.', ',')} MB)</a><a href="${f.jpg}" download>Baixar JPG leve</a></span>`;
$('#filtros-fundos').innerHTML = ['', ...cols].map(c => `<button data-c="${c}" aria-pressed="${!c}">${c || 'Todos'} (${c ? fundos.filter(f => f.col === c).length : fundos.length})</button>`).join('');
const pintar = () => $('#fundos').innerHTML = fundos.map((f, i) => colSel && f.col !== colSel ? '' : `<div><button data-fundo="${i}" aria-label="Ampliar: ${e(f.nome)}"><img src="${f.mini}" alt="${e(f.alt)}" loading="lazy" width="800" height="450"></button><h3>${e(f.nome)}</h3>${baixar(f)}</div>`).join('');
pintar();
$('#filtros-fundos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; colSel = b.dataset.c; $$('#filtros-fundos button').forEach(x => x.setAttribute('aria-pressed', x === b)); pintar(); });
const ampliar = i => { const f = fundos[i], dl = $('#ampliada'); dl.innerHTML = `<button class="fechar" data-fechar aria-label="Fechar">×</button><img src="${f.jpg}" alt="${e(f.alt)}" width="${f.w}" height="${f.h}" style="width:100%;height:auto" onerror="this.onerror=null;this.src='${f.mini}'"><div class="pe"><h3>${e(f.nome)}</h3>${baixar(f)}</div>`; dl.showModal(); };

/* ---------- ementa ---------- */
const ementa = d => { const c = d.ementa, k = disciplinas.indexOf(d), an = disciplinas[k - 1], pr = disciplinas[k + 1];
  $('#ementa').style.cssText = cor(d);
  $('#ementa').innerHTML = `<header class="faixa em-topo"><div><a class="voltar" href="#calendario">Voltar ao calendário</a><h1>${e(d.nome)}</h1><p class="tr">${d.trilha ? `Disciplina ${d.numero}, ${e(nomeTrilha(d))}` : 'Abertura'}</p></div>${foto(d)}</header>
  <div class="faixa creme em-corpo"><div class="em-texto">${c && temEmenta(d) ? ementaHTML(c)
    : temEmenta(d) ? '<h2>Ementa disponível</h2><p>A ementa desta disciplina está disponível para download no arquivo original.</p>' : '<h2>Ementa não disponível</h2><p>A ementa desta disciplina ainda não foi publicada.</p>'}</div>
  <aside class="ficha"><div><h3>${e(d.docente)}</h3>${linkedin(d)}<dl class="datas">${c?.cargaHoraria ? `<div><dt>Carga horária</dt><dd>${e(c.cargaHoraria)}</dd></div>` : ''}${datas(d)}</dl>
  ${temEmenta(d) && d.pdf ? `<a class="bt tinta" href="${d.pdf}" download>Baixar ementa em PDF</a>` : ''}${temEmenta(d) && d.original ? `<a class="bt linha" href="${d.original}" download>Baixar arquivo original</a>` : ''}${pionira(d, true)}</div></aside>
  <nav class="vizinhas" aria-label="Outras disciplinas">${an ? `<a href="#ementa-${an.id}">Anterior: ${e(an.nome)}</a>` : ''}${pr ? `<a href="#ementa-${pr.id}">Próxima: ${e(pr.nome)}</a>` : ''}</nav></div>`; };

/* ---------- plano de estudos ---------- */
const PERG = [
  ['objetivo', 'Qual é o seu principal objetivo ao fazer este MBA?', [['carreira','Acelerar minha carreira e conquistar promoções'],['transicao','Fazer uma transição de carreira'],['empreender','Empreender ou criar meu próprio negócio'],['conhecimento','Aprofundar conhecimentos em gestão de valor'],['networking','Expandir minha rede de contatos profissionais']]],
  ['experiencia', 'Qual é o seu nível de experiência profissional?', [['junior','Até 3 anos de experiência'],['pleno','De 3 a 7 anos de experiência'],['senior','De 7 a 15 anos de experiência'],['executivo','Mais de 15 anos de experiência']]],
  ['area', 'Em qual área você atua ou pretende atuar?', [['financas','Finanças e Controladoria'],['marketing','Marketing e Vendas'],['operacoes','Operações e Processos'],['rh','Recursos Humanos e Gestão de Pessoas'],['ti','Tecnologia e Inovação'],['estrategia','Estratégia e Consultoria'],['outro','Outra área']]],
  ['disponibilidade', 'Quantas horas por semana você pode dedicar aos estudos?', [['5','Até 5 horas por semana'],['10','De 5 a 10 horas por semana'],['15','De 10 a 15 horas por semana'],['20','Mais de 15 horas por semana']]],
  ['estilo', 'Qual é o seu estilo de aprendizado preferido?', [['visual','Visual: prefiro vídeos e diagramas'],['leitura','Leitura: prefiro textos e artigos'],['pratico','Prático: prefiro exercícios e projetos'],['social','Social: prefiro discussões em grupo']]],
  ['desafio', 'Qual é o seu maior desafio atual no trabalho?'],
  ['expectativa', 'O que você espera aprender de mais importante neste MBA?']
];
/* ids das disciplinas mais próximas de cada resposta */
const OBJ = {carreira:[[1,3],[2,18,22]], transicao:[[1,5],[34,2,37]], empreender:[[2,1],[11,8,12]], conhecimento:[[1,3],[22,5,18]], networking:[[4,5],[15,27,4]]};
const AREA = {financas:[[1,3],[5,3,6]], marketing:[[2,1],[13,14,16]], operacoes:[[3,1],[20,19,24]], rh:[[5,4],[38,36,37]], ti:[[3,2],[21,12,17]], estrategia:[[1,3],[22,19,2]], outro:[[1,2],[2,11,22]]};
const EXP = {junior:'Priorize a base conceitual: anote os termos novos de cada disciplina e peça exemplos nas aulas ao vivo.', pleno:'Relacione cada conceito a um projeto recente seu e registre o que você faria de outra forma.', senior:'Use as atividades para testar os instrumentos em decisões reais da sua rotina, com a equipe quando possível.', executivo:'Concentre a leitura no que muda decisões de portfólio e governança, e contribua com casos nas discussões.'};
const ESTILO = {visual:['Assista à aula gravada com pausas e desenhe um mapa de uma página por disciplina.','Transforme cada instrumento em um diagrama seu, com um exemplo preenchido.'], leitura:['Comece pela bibliografia indicada na ementa e só depois assista à aula gravada.','Escreva um resumo de dez linhas ao final de cada disciplina.'], pratico:['Escolha um problema real no início da disciplina e aplique o instrumento a ele durante o período de atividades.','Refaça o exercício com outros dados antes da entrega.'], social:['Combine com um colega uma conversa curta entre a aula ao vivo e a entrega.','Explique o conceito da quinzena a alguém que não faz o MBA.']};
let passo = 0, resp = {};
try { const s = JSON.parse(localStorage.getItem('mba-plano') || 'null'); if (s) { resp = s.resp || {}; passo = Math.min(s.passo | 0, PERG.length); } } catch {}
const guardar = () => { try { localStorage.setItem('mba-plano', JSON.stringify({resp, passo})); } catch {} };
const rot = (k, v) => PERG.find(p => p[0] === k)[2].find(o => o[0] === v)[1];
const pergunta = () => { const [k, q, op] = PERG[passo];
  $('#plano').innerHTML = `<form id="pf"><p>Pergunta ${passo + 1} de ${PERG.length}</p><div class="prog"><i style="width:${passo / PERG.length * 100}%"></i></div>
  <fieldset><legend>${q}</legend>${op ? op.map(([v, r]) => `<label class="op"><input type="radio" name="r" value="${v}" ${resp[k] === v ? 'checked' : ''}>${r}</label>`).join('') : `<textarea id="plano-${k}" name="r" aria-label="${q}" placeholder="Digite sua resposta">${e(resp[k])}</textarea>`}</fieldset>
  <div class="vai"><button type="button" class="bt linha" id="pv" ${passo ? '' : 'disabled'}>Voltar</button><button class="bt tinta" id="pn" ${resp[k]?.trim() ? '' : 'disabled'}>${passo === PERG.length - 1 ? 'Montar meu plano' : 'Continuar'}</button></div></form>`;
  $('#pf').addEventListener('input', ev => { resp[k] = ev.target.value; $('#pn').disabled = !resp[k].trim(); guardar(); });
  $('#pf').addEventListener('submit', ev => { ev.preventDefault(); if (!resp[k]?.trim()) return; passo++; guardar(); plano(true); });
  $('#pv').addEventListener('click', () => { passo--; guardar(); plano(true); }); };
const resultado = () => { const o = OBJ[resp.objetivo], a = AREA[resp.area], h = +resp.disponibilidade;
  const tri = [...new Set([a[0][0], o[0][0], a[0][1], o[0][1]])].slice(0, 2).map(i => trilhas.find(t => (t.ref || t.id) === i));
  const chave = [...new Set([...a[1], ...o[1], 2, 22, 11])].map(porId).filter(Boolean).slice(0, 5)
    .sort((x, y) => data(x.aoVivo) - data(y.aoVivo));
  const p = proxima, extra = h * 2 - 10;
  $('#plano').innerHTML = `<div class="pl"><h2>Seu plano de estudos está pronto</h2><p>Montado com as suas respostas e as datas oficiais do calendário.</p><p class="acoes nao-imprime" style="margin:22px 0 34px"><button class="bt tinta" id="salvar">Salvar ou imprimir</button><button class="bt linha" id="refazer">Refazer</button></p>
  <section><h2>Seu perfil</h2><p>Objetivo: ${rot('objetivo', resp.objetivo).toLowerCase()}. Atuação: ${rot('area', resp.area)}. Experiência: ${rot('experiencia', resp.experiencia).toLowerCase()}.</p><p>${EXP[resp.experiencia]}</p></section>
  <section><h2>Trilhas prioritárias</h2><ul>${tri.map(t => `<li><strong>Trilha ${t.id}: ${e(t.nome)}</strong><br>${disciplinas.filter(d => d.trilha === t.id).length} disciplinas, de ${disciplinas.find(d => d.trilha === t.id).aoVivo} a ${disciplinas.filter(d => d.trilha === t.id).at(-1).aoVivo}.</li>`).join('')}</ul></section>
  <section><h2>Como distribuir as horas</h2><p>Cada disciplina soma 10 horas em um ciclo de duas semanas. ${extra > 0 ? `Com a sua disponibilidade, sobram até ${extra} horas por ciclo para aprofundamento e revisão.` : 'A sua disponibilidade cobre o ciclo com exatidão, por isso reserve os horários com antecedência.'}</p><ul class="hs" style="margin-top:18px">${jornada.componentes.map(c => `<li><b>${c.horas}h</b>${e(c.nome)}</li>`).join('')}</ul></section>
  <section><h2>Dicas de aproveitamento</h2><ul>${ESTILO[resp.estilo].map(x => `<li>${x}</li>`).join('')}</ul></section>
  <section><h2>Cinco disciplinas-chave para você</h2><ul>${chave.map(d => `<li><strong>${temEmenta(d) ? `<a href="#ementa-${d.id}">${e(d.nome)}</a>` : e(d.nome)}</strong>, ${e(d.docente)}<br>Aula ao vivo em ${d.aoVivo}${terminou(d) ? ', já realizada: revise a gravação e o material' : ''}</li>`).join('')}</ul></section>
  ${p ? `<section><h2>Seu próximo ciclo: ${e(p.nome)}</h2><ul>${p.gravada ? `<li><strong>A partir de ${p.gravada}:</strong> aula gravada e leitura da ementa.</li>` : ''}<li><strong>${p.aoVivo}, ${p.horario}:</strong> aula ao vivo com ${e(p.docente)}.</li>${p.atividades ? `<li><strong>${p.atividades}:</strong> quizzes, práticas e trabalho em grupo.</li>` : ''}${p.entrega ? `<li><strong>${p.entrega}:</strong> prazo de entrega.</li>` : ''}</ul></section>` : ''}
  <section><h2>O que você quer resolver</h2><p>Seu desafio: <q>${e(resp.desafio.trim())}</q></p><p>Sua expectativa: <q>${e(resp.expectativa.trim())}</q></p><p>Mantenha as duas frases à vista. Ao final de cada disciplina, escreva uma linha sobre como o conteúdo contribui para elas.</p></section>
  <section><h2>Rede de contatos</h2><p>Escolha dois colegas de áreas diferentes da sua a cada trilha e troque com eles a aplicação prática de cada tema.</p></section>
  <section><h2>Próximos passos</h2><ul><li>Adicione o <a href="#calendario">calendário completo</a> à sua agenda.</li>${p ? `<li>Leia a ementa de ${temEmenta(p) ? `<a href="#ementa-${p.id}">${e(p.nome)}</a>` : e(p.nome)}.</li>` : ''}<li>Reserve na semana os horários fixos de leitura e prática.</li></ul></section></div>`;
  $('#salvar').addEventListener('click', () => window.print()); $('#refazer').addEventListener('click', () => { passo = 0; resp = {}; guardar(); plano(true); }); };
const plano = subir => { passo >= PERG.length ? resultado() : pergunta(); if (subir && $('#plano').getBoundingClientRect().top < 0) $('#plano').scrollIntoView(); };

/* ---------- navegação ---------- */
const TIT = {calendario:'Calendário do MBA','fundos-zoom':'Fundos para Zoom do MBA','plano-de-estudos':'Plano de estudos do MBA'};
let atual;
const rota = () => { const h = location.hash.slice(1), m = /^ementa-(\d+)$/.exec(h), d = m && porId(+m[1]);
  const v = d ? 'ementa' : ['fundos-zoom', 'plano-de-estudos'].includes(h) ? h : 'calendario';
  if (d) ementa(d); if (v === 'plano-de-estudos' && atual !== v) plano();
  $$('[data-vista]').forEach(x => x.hidden = x.dataset.vista !== v);
  document.title = d ? `Ementa: ${d.nome}` : TIT[v];
  $$('#links a:not(.bt)').forEach(a => a.hash === '#' + (d ? 'calendario' : h || 'calendario') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#links').classList.remove('on'); $('#menu').setAttribute('aria-expanded', false);
  if (['jornada', 'docentes', 'disciplinas', 'especiais', 'depoimentos'].includes(h)) $(h === 'disciplinas' ? '#disciplinas' : '#sec-' + h).scrollIntoView(); else if (h !== 'conteudo' && atual !== undefined) scrollTo({top: 0, behavior: 'instant'});
  atual = v; claro(); troca(); };
const claro = () => { const v = $('[data-vista]:not([hidden])'), c = v?.querySelector('section,header'); $('.barra').classList.toggle('clara', !!c && c.getBoundingClientRect().bottom < 110 || (v?.dataset.vista === 'fundos-zoom' && scrollY > 60)); };
const troca = () => { const v = $('[data-vista]:not([hidden])')?.dataset.vista, topo = $('#turmas').getBoundingClientRect(); $('#troca').hidden = !$('#troca').childElementCount || !(v === 'ementa' || (v === 'calendario' && topo.bottom < 90)); };
addEventListener('scroll', () => { claro(); troca(); }, {passive: true});
addEventListener('hashchange', rota); rota();
$('#menu').addEventListener('click', () => { const on = $('#links').classList.toggle('on'); $('#menu').setAttribute('aria-expanded', on); });
})();
