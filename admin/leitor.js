/* Lê o arquivo do professor (PDF, DOCX, PPTX) e distribui o texto nos campos da ementa.
   Só usa o que está no arquivo: campo que o professor não escreveu fica vazio para revisão. */
(() => {
const limpa = s => s.replace(/\0{2,}/g, '•').replace(/\0([^\0()]{1,70})\0/g, ' ($1)').replace(/\0(?=[^()]{1,90}\))/g, '(').replace(/\0/g, ' ').replace(/ \(\s*/g, ' (').replace(/[\u200b\u200c\u200d\ufeff\u00ad]/g, '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
const chave = s => limpa(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^[\s\d.ivx)•●\-–]*(?=[a-z])/i, m => /\d|[•●\-–]/.test(m) ? '' : m).replace(/\(.*?\)/g, '').replace(/[:.]+$/, '').trim();
/* título de seção -> campo */
const SEC = [
  [/^(ementa( resumida)?|resumo( da disciplina)?|descricao( da disciplina)?|apresentacao)$/, 'resumo'],
  [/^ementa analitica$/, 'analitica'],
  [/^objetiv[oa]s? ger(al|ais)$/, 'geral'],
  [/^(objetivos especificos|objetivos( de aprendizagem)?|resultados de aprendizagem)$/, 'especificos'],
  [/^(conteudos? programaticos?|topicos abordados|topicos|programa|conteudo( da disciplina)?|abordagens e topicos)$/, 'conteudo'],
  [/^estrutura$/, 'conteudo'],
  [/^(metodologia( de ensino)?( e estrategias.*)?|estrategias? (de ensino|metodologicas?))$/, 'metodologia'],
  [/^(avaliacao( da aprendizagem)?|criterios de avaliacao|sistema de avaliacao|formas? de avaliacao)$/, 'avaliacao'],
  [/^(bibliografia( basica| complementar| recomendada)?|referencias( bibliograficas)?|referencial teorico|bibliografia e sugestoes de leitura|referencias seminais e fundamentais|artigos cientificos e normas|leituras? (recomendadas?|sugeridas?))$/, 'bibliografia'],
  [/^carga horaria( total)?( de \d+ ?(h|horas))?$/, 'carga'],
  [/^(artigos sugeridos.*|questoes( para discussao| para debate)?|questao para debate|tema central|competencias desenvolvidas|eixo formativo|atividades previas|pos aula|aula ao vivo|estrutura sugerida|pre-?requisitos|cronograma|plano de aula)$/, 'outros']
];
const titulo = (l, nivel) => { const inline = /^([^:]{3,45}):\s+(\S.*)$/.exec(limpa(l)); 
  if (limpa(l).length < 75) { const k = chave(l); for (const [r, c] of SEC) if (r.test(k)) return {campo: c, resto: ''}; }
  if (inline) { const k = chave(inline[1]); for (const [r, c] of SEC) if (r.test(k) && c !== 'outros') return {campo: c, resto: inline[2]}; }
  return null; };
const CAB = /^(mba( em)?\b.*|trilha\b.*|curso\s*:.*|disciplina\s*:.*|ementa da disciplina.*|ementa de disciplina.*|ementa e plano.*|ementa\s*·.*|prof(\.|a\.|essora?)?\b.*|docente\b.*|p[áa]gina \d+.*|\d{1,3})$/i;
const INTRO = /^(ao (final|t[ée]rmino)|espera-se que|ap[óo]s (a|esta) disciplina).*(capaz|capazes|poder[áa]|dever[áa])/i;

async function docx(buf) {
  const h = (await mammoth.convertToHtml({arrayBuffer: buf}, {styleMap: [], includeDefaultStyleMap: true})).value;
  const d = new DOMParser().parseFromString(h, 'text/html'), out = [];
  const anda = n => { for (const x of n.children) {
    if (/^(UL|OL)$/.test(x.tagName)) { for (const li of x.children) { const c = li.cloneNode(true); c.querySelectorAll('ul,ol').forEach(s => s.remove()); const t = limpa(c.textContent); if (t) out.push({t, item: true}); li.querySelectorAll(':scope > ul,:scope > ol').forEach(s => anda({children: [s]})); } }
    else if (x.tagName === 'TABLE') for (const tr of x.rows) { const c = [...tr.cells].map(z => limpa(z.textContent)).filter(Boolean); if (c.length === 1) anda(tr.cells.length === 1 ? tr.cells[0] : {children: [...tr.cells]}); else if (c.length) out.push({t: c.join(' | '), celulas: c, item: true}); }
    else if (/^(TD|TH|DIV)$/.test(x.tagName) && x.children.length) anda(x);
    else { x.querySelectorAll('br').forEach(b => b.replaceWith('\n')); for (const t of x.textContent.split('\n').map(limpa)) if (t) out.push({t, item: /^[•●◦▪\-–]\s/.test(t), h: /^H\d/.test(x.tagName)}); }
  } };
  anda(d.body); return out; }
async function pptx(buf) {
  const z = await JSZip.loadAsync(buf), out = [];
  const fs = Object.keys(z.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
  for (const f of fs) { const x = new DOMParser().parseFromString(await z.file(f).async('string'), 'text/xml');
    for (const p of x.getElementsByTagName('a:p')) { const t = limpa([...p.getElementsByTagName('a:t')].map(n => n.textContent).join('')); if (t) out.push({t}); } }
  return out; }
async function pdf(buf) {
  const base = new URL('lib/', document.baseURI), lib = await import(new URL('pdf.min.mjs', base)); lib.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', base).href;
  const d = await lib.getDocument({data: new Uint8Array(buf)}).promise, linhas = [];
  for (let n = 1; n <= d.numPages; n++) { const pg = await d.getPage(n), H = pg.view[3], {items} = await pg.getTextContent(); const ls = [];
    for (const i of items) { if (!i.str.trim() && !i.hasEOL) continue; const y = i.transform[5], x = i.transform[4], s = Math.abs(i.transform[3]) || i.height; let l = ls.find(l => Math.abs(l.y - y) < Math.max(2.5, s * .35)); if (!l) ls.push(l = {y, p: n, H, s, i: []}); if (i.str.trim()) { l.i.push({x, w: i.width, t: i.str}); l.s = Math.max(l.s, s); } }
    for (const l of ls.filter(l => l.i.length).sort((a, b) => b.y - a.y)) { l.i.sort((a, b) => a.x - b.x); let t = '', f = null; for (const q of l.i) { t += (f !== null && q.x - f > l.s * .16 && !/\s$/.test(t) && !/^\s/.test(q.t) ? ' ' : '') + q.t; f = q.x + q.w; } l.t = limpa(t); l.x = l.i[0].x; l.fim = f; if (l.t) linhas.push(l); } }
  if (linhas.reduce((a, l) => a + l.t.length, 0) < 60) return [];
  /* cabeçalhos e rodapés repetidos em várias páginas */
  const rep = {}; for (const l of linhas) if (l.y > l.H * .92 || l.y < l.H * .08) { const k = l.t.replace(/\d+/g, '#'); (rep[k] ??= new Set()).add(l.p); }
  const corpo = linhas.filter(l => { const m = l.y > l.H * .92 || l.y < l.H * .08; return !(m && ((rep[l.t.replace(/\d+/g, '#')]?.size > 1) || /^\d{1,3}$/.test(l.t) || /\d+\s*(de|\/)\s*\d+$/.test(l.t))); });
  const dir = Math.max(...corpo.map(l => l.fim)); const out = []; let ant = null;
  const MARCA = /^([•●◦▪■○]|[-–]\s|\d{1,2}[.)]?\s+(?=[A-ZÀ-Ú])|\d{1,2}\.\d{1,2}\.?\s|(m[óo]dulo|unidade|parte)\s+[\divx]+)/i;
  for (const l of corpo) { const u = out.at(-1), mar = MARCA.test(l.t), tit = titulo(l.t);
    const salto = ant && l.p === ant.p ? ant.y - l.y : 0;
    const cont = u && ant && !mar && !tit && !u.tit && salto < l.s * 1.95 && Math.abs(l.s - ant.s) < 1.2 && (ant.fim > dir * .8 || /^[a-zà-ú(]/.test(l.t)) ;
    if (/^[•●◦▪■○]$/.test(l.t)) { out.push({t: '', item: true, espera: true}); ant = l; continue; }
    if (u?.espera) { u.t = l.t; u.espera = false; }
    else if (cont) u.t += (/[a-zà-ú]-$/.test(u.t) ? '' : ' ') + l.t;
    else out.push({t: l.t, item: mar, tit: !!tit});
    ant = l; }
  return out.filter(o => o.t); }

const marcador = s => s.replace(/^([•●◦▪■○]|[-–]\s)\s*/, '').trim();
const ponto = s => marcador(s).replace(/[;,]$/, '').trim();
function organizar(linhas) {
  const b = {resumo: [], analitica: [], geral: [], especificos: [], conteudo: [], metodologia: [], avaliacao: [], bibliografia: [], carga: [], outros: [], topo: []}; let at = 'topo';
  for (const l of linhas) { const t = titulo(l.t);
    if (at === 'conteudo' && t?.campo === 'carga' && !/\d/.test(l.t)) continue;
    if (t?.campo === 'carga') { const n = /(\d+ ?(h\b|horas).*)/i.exec(l.t); if (n) { b.carga.push({t: n[1]}); at = 'outros'; continue; } }
    /* item de lista curto com nome de seção continua sendo item */
    if (t && !(l.celulas)) { if (t.campo === 'outros' && at === 'conteudo' && /^aula/i.test(l.t)) { b.conteudo.push(l); continue; } at = t.campo; if (t.resto) b[at].push({t: t.resto}); continue; }
    if (at === 'topo' || at === 'resumo') { if (CAB.test(l.t)) { b.topo.push(l); continue; } }
    b[at].push(l); }
  const txt = a => a.map(l => ponto(l.t).replace(/([^.;:!?])$/, '$1')).join(' ').replace(/\s+/g, ' ').trim();
  const paragrafos = a => a.map(l => l.item ? ponto(l.t) + '.' : l.t).join(' ').replace(/\.\./g, '.').replace(/\s+/g, ' ').trim();
  const semNum = t => t.replace(/^\d{1,2}[.)]?\s+(?=\D)/, '');
  const lista = (a, dividir) => { const r = [];
    for (const l of a) { if (INTRO.test(l.t) && /[:]$|capa(z|zes) de$/.test(l.t)) continue;
      let t = l.t.replace(/^(ao (final|t[ée]rmino)[^,]*,\s*)?(o|os|a|as)[^;.]{0,40}?(capa(z|zes) de|aprender[áa] a)\s*/i, m => dividir ? '' : m);
      const partes = dividir && (t.match(/;/g) || []).length > 1 ? t.split(/;\s*(?:e\s+)?/) : t.split(/\s+(?=[•●◦▪]\s*\S|\d\.\d{1,2}\.\s)/);
      for (const q of partes) { const s = semNum(ponto(q)); if (s.length > 3) r.push(s[0].toUpperCase() + s.slice(1)); } }
    return r; };
  /* "1 Título curto" seguido de parágrafo longo vira um tópico só */
  const juntar = a => { const r = []; for (let i = 0; i < a.length; i++) { const l = a[i], n = a[i + 1]; if (/^\d{1,2}[.)]?\s+\D{3,95}$/.test(l.t) && !/[.:;]$/.test(l.t) && n && n.t.length > 95 && !/^\d/.test(n.t)) { r.push({t: l.t + ': ' + n.t}); i++; } else r.push(l); } return r; };
  /* tabelas de tópicos: "Abordagem | Descrição | Autor" */
  const celulas = a => { const cab = a.findIndex(l => l.celulas && /descri/i.test(l.t)); return a.filter((l, i) => i !== cab).map(l => l.celulas ? {t: l.celulas.length > 1 ? `${l.celulas[0]}: ${l.celulas[1]}` : l.t} : l); };
  let resumo = paragrafos([...b.resumo]) || paragrafos(b.analitica);
  if (!resumo) resumo = paragrafos(b.topo.filter(l => !CAB.test(l.t) && l.t.length > 60));
  let geral = b.geral, esp = b.especificos;
  if (geral.length && !esp.length) { const k = geral.findIndex(l => INTRO.test(l.t) || /capaz(es)? de:?$/.test(l.t)); if (k >= 0) { esp = geral.slice(k + 1); geral = [{t: geral[k].t.replace(/\s*(ao final|ao t[ée]rmino)[^.]*:?$/i, '')}, ...[]]; geral = [...b.geral.slice(0, k), ...geral]; } }
  const carga = (b.carga.filter(l => !l.celulas).map(l => l.t).join(' ').match(/\d+\s*(h\b|horas)[^.•]*/i) || linhas.map(l => /carga hor[áa]ria[^\d]{0,20}(\d+\s*(?:h\b|horas).*)/i.exec(l.t)?.[1] || /\((\d+\s*h)\)\s*$/i.exec(/^valor|\bementa/i.test(l.t) ? l.t : '')?.[1]).filter(Boolean))[0] || '';
  return {resumo, objetivoGeral: txt(geral), objetivosEspecificos: lista(esp, true), conteudoProgramatico: lista(juntar(celulas(b.conteudo))), metodologia: paragrafos(b.metodologia), avaliacao: paragrafos(b.avaliacao), bibliografia: lista(b.bibliografia).filter(t => t.length > 14 && !/^(b[áa]sica|complementar)$/i.test(t)), cargaHoraria: carga.replace(/^(\d+)\s*h$/i, '$1 horas').trim().slice(0, 120)}; }

window.Leitor = {
  tipos: '.pdf,.docx,.pptx',
  async ler(arquivo) {
    const buf = await arquivo.arrayBuffer(), a = new Uint8Array(buf.slice(0, 4)), ini = String.fromCharCode(...a); let linhas;
    if (ini === '%PDF') linhas = await pdf(buf.slice(0));
    else if (ini.startsWith('PK')) { const z = await JSZip.loadAsync(buf); if (z.file('word/document.xml')) linhas = await docx(buf); else if (Object.keys(z.files).some(n => n.startsWith('ppt/slides/'))) linhas = await pptx(buf); }
    if (!linhas) throw Error('Formato não reconhecido. Envie o arquivo em PDF, DOCX ou PPTX. Arquivos .doc ou .ppt antigos precisam ser salvos no formato atual.');
    if (!linhas.length) throw Error('O arquivo parece ser uma imagem digitalizada, sem texto para ler. Peça ao professor o arquivo original ou preencha os campos manualmente.');
    return {conteudo: organizar(linhas), texto: linhas.map(l => l.t).join('\n')}; }
};
})();
