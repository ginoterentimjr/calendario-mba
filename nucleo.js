/* Regras compartilhadas pelo site e pelo painel: datas, calendário, agenda e página da ementa. */
(() => {
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DIA = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const data = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ''); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; };
const p2 = n => String(n).padStart(2, '0');
const br = d => `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
const curta = d => br(d).slice(0, 5);
const mais = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const iso = s => { const d = data(s); return d ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` : ''; };
const deIso = s => s ? s.split('-').reverse().join('/') : '';
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* Datas de uma disciplina a partir da aula ao vivo, na cadência do MBA:
   gravada uma semana antes, atividades nos cinco dias seguintes, entrega no quinto dia. */
const derivar = (vivo, base) => ({gravada: br(mais(base || vivo, -7)), aoVivo: br(vivo), dia: DIA[vivo.getDay()], atividades: `${curta(mais(vivo, 1))} a ${curta(mais(vivo, 5))}`, entrega: br(mais(vivo, 5))});
/* Gera o calendário completo. cfg: {primeira, intervalo, recessos:[{inicio,fim}], feriados:[{data,nome}], gravadaDaPrimeira} */
function gerarDatas(n, cfg) {
  const fer = new Map((cfg.feriados || []).filter(f => data(f.data)).map(f => [f.data, f.nome])), rec = (cfg.recessos || []).map(r => [data(r.inicio), data(r.fim)]).filter(r => r[0] && r[1]);
  const parado = d => rec.some(([a, b]) => d >= a && d <= b), out = []; let base = data(cfg.primeira);
  for (let i = 0; i < n; i++) {
    if (i) base = mais(base, +cfg.intervalo || 14);
    let g = 0; while ((parado(base) || parado(mais(base, -7))) && g++ < 60) base = mais(base, 7);
    let vivo = base, nome = ''; while (fer.has(br(vivo))) { nome = nome || `${fer.get(br(vivo))} (${curta(vivo)})`; vivo = mais(vivo, 1); }
    const r = {...derivar(vivo, base), remarcada: !!nome, obs: nome ? `Aula remarcada devido ao feriado: ${nome}` : null};
    if (!i && cfg.gravadaDaPrimeira) r.gravada = cfg.gravadaDaPrimeira;
    out.push(r); }
  return out; }

/* Arquivo de agenda (.ics). Brasília está em UTC-3 o ano todo. */
function ics(lista, turma) {
  const q = s => String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n'), enc = new TextEncoder();
  const dobra = l => { let r = '', n = 0; for (const c of l) { const k = enc.encode(c).length; if (n + k > 73) { r += '\r\n '; n = 1; } r += c; n += k; } return r; };
  const z = (d, h) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), h + 3)).toISOString().replace(/[-:]|\.\d+/g, ''), dd = d => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Gino Terentim//MBA GEV//PT','CALSCALE:GREGORIAN','X-WR-CALNAME:MBA Gestão Estratégica de Valor, ' + q(turma.nome)], st = 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  for (const d of lista) { const ds = q(`Docente: ${(d.docente || 'A informar').trim()}${d.entrega ? `\nPrazo de entrega: ${d.entrega}` : ''}${d.obs ? `\n${d.obs}` : ''}`), h = (d.horario || '').match(/\d+(?=h)/g) || [19, 22], v = data(d.aoVivo);
    if (v) L.push('BEGIN:VEVENT', `UID:aula-${turma.id}-${d.id}@mba.ginoterentim.com`, st, 'SUMMARY:MBA · Aula ao vivo: ' + q(d.nome), 'DESCRIPTION:' + ds, 'DTSTART:' + z(v, +h[0]), 'DTEND:' + z(v, +h[1]), 'END:VEVENT');
    for (const [k, r, s] of [['gravada', 'Conteúdo gravado liberado', d.gravada], ['entrega', 'Prazo de entrega', d.entrega]]) { const x = data(s); if (x) L.push('BEGIN:VEVENT', `UID:${k}-${turma.id}-${d.id}@mba.ginoterentim.com`, st, `SUMMARY:MBA · ${r}: ` + q(d.nome), 'DESCRIPTION:' + ds, 'DTSTART;VALUE=DATE:' + dd(x), 'DTEND;VALUE=DATE:' + dd(mais(x, 1)), 'TRANSP:TRANSPARENT', 'END:VEVENT'); } }
  return [...L, 'END:VCALENDAR'].map(dobra).join('\r\n') + '\r\n'; }

/* Corpo da ementa: usado na página pública e na prévia do painel */
const sec = (t, h) => h ? `<section><h2>${t}</h2>${h}</section>` : '';
const itens = (l, tag, c) => l?.length ? `<${tag} class="${c || ''}">${l.map(x => `<li><span>${e(x)}</span></li>`).join('')}</${tag}>` : '';
const par = s => s ? String(s).split(/\n+/).map(x => `<p>${e(x)}</p>`).join('') : '';
const ementaHTML = c => `${c.resumo ? `<div class="resumo">${par(c.resumo)}</div>` : ''}${sec('Objetivo geral', par(c.objetivoGeral))}${sec('Objetivos específicos', itens(c.objetivosEspecificos, 'ul'))}${sec('Conteúdo programático', itens(c.conteudoProgramatico, 'ol'))}${sec('Metodologia', par(c.metodologia))}${sec('Avaliação', par(c.avaliacao))}${sec('Bibliografia', itens(c.bibliografia, 'ul', 'biblio'))}`;
const temEmenta = d => d.status === 'aprovada' && !!(d.ementa || d.original);
/* Consulta usada pela área do aluno e pela Pionira, no mesmo formato da API antiga (/api/public/*). Sempre a Turma 1. */
const apiPublica = c => {
  const nomeT = new Map(c.trilhas.map(t => [t.id, t.nome]));
  const ds = c.disciplinas.map(d => ({id: d.id, numero: d.numero, nome: d.nome, trilhaId: d.trilha, trilhaNome: d.trilha === 0 ? 'Abertura' : nomeT.get(d.trilha) || 'Desconhecida', descricao: d.descricao || null,
    datas: {aulaGravada: d.gravada || '', aulaAoVivo: d.aoVivo || '', diaSemana: d.dia || '', horario: d.horario || '19h00-22h00', periodoAtividades: d.atividades || '', prazoEntrega: d.entrega || ''},
    isFeriado: !!d.remarcada, observacao: d.obs || null, docente: {nome: d.docente || 'A informar', temFoto: !!d.foto, linkedin: d.linkedin || null},
    ementa: d.status && d.status !== 'pendente' ? {status: d.status, nomeArquivo: (d.original || d.pdf || '').split('/').pop() || null, tipoArquivo: null, uploadPor: null, uploadData: null, observacao: null, conteudoEstruturado: d.ementa ? {disciplina: d.nome, trilha: d.trilha === 0 ? 'Abertura' : nomeT.get(d.trilha), docente: d.docente || '', ...d.ementa} : null, temArquivo: !!(d.original || d.pdf)} : null}));
  const i = c.info, com = f => ds.filter(f).length, conf = d => d.docente.nome !== 'A informar', aprov = d => d.ementa?.status === 'aprovada';
  const info = {nomeCurso: 'MBA em Gestão Estratégica de Valor', cargaHoraria: i.totalHoras + 'h', duracao: i.duracao, totalDisciplinas: i.totalDisciplinas, totalTrilhas: c.trilhas.length, dataInicio: i.inicio, dataTermino: i.termino, dataInicioCurto: i.inicioCurto, dataTerminoCurto: i.terminoCurto, formato: i.formato, recesso: i.recesso, feriados: i.feriados};
  const ts = c.trilhas.map(t => ({id: t.id, numero: t.numero ?? t.id, nome: t.nome, descricao: t.descricao || '', cor: t.cor || {1: '#FF5500', 2: '#4ECDC4', 3: '#45B7D1', 4: '#96CEB4', 5: '#DDA0DD'}[t.id] || '#C4A35A', disciplinas: ds.filter(d => d.trilhaId === t.id)}));
  const doc = new Map(); for (const d of ds) { const n = d.docente.nome; if (!doc.has(n)) doc.set(n, {...d.docente, disciplinas: []}); doc.get(n).disciplinas.push({id: d.id, nome: d.nome, trilhaNome: d.trilhaNome, dataAulaAoVivo: d.datas.aulaAoVivo}); }
  const docentes = [...doc.values()].sort((a, b) => a.nome === 'A informar' ? 1 : b.nome === 'A informar' ? -1 : a.nome.localeCompare(b.nome, 'pt-BR'));
  const ementas = ds.filter(d => d.ementa).map(d => ({disciplinaId: d.id, disciplinaNome: d.nome, trilhaId: d.trilhaId, trilhaNome: d.trilhaNome, docente: d.docente.nome, ...d.ementa}));
  const r = {sucesso: true}, p = 'api/public/';
  return {
    [p + 'cronograma.json']: {...r, dados: {infoGeral: info, jornadaValor: c.jornada, abertura: ds.filter(d => d.trilhaId === 0), trilhas: ts, resumo: {totalDisciplinas: ds.length, totalComEmenta: com(d => d.ementa), totalEmentasAprovadas: com(aprov), totalComDocente: com(conf), totalComFoto: com(d => d.docente.temFoto)}}},
    [p + 'disciplinas.json']: {...r, total: ds.length, dados: ds},
    [p + 'trilhas.json']: {...r, total: ts.length, dados: ts.map(t => ({...t, totalDisciplinas: t.disciplinas.length, totalEmentasAprovadas: t.disciplinas.filter(aprov).length, totalComDocente: t.disciplinas.filter(conf).length}))},
    [p + 'ementas.json']: {...r, total: ementas.length, dados: ementas},
    [p + 'docentes.json']: {...r, total: docentes.length, totalConfirmados: docentes.filter(d => d.nome !== 'A informar').length, totalPendentes: doc.get('A informar')?.disciplinas.length || 0, dados: docentes},
    [p + 'info.json']: {...r, dados: {...info, jornadaValor: c.jornada}}};
};
window.MBA = {apiPublica, e, MES, DIA, data, br, curta, mais, iso, deIso, slug, semAcento, derivar, gerarDatas, ics, ementaHTML, temEmenta};
})();
