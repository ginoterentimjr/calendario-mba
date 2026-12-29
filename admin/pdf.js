/* PDF da ementa na identidade do MBA, gerado no navegador */
window.gerarPDF = (() => {
let recursos;
const b64 = async u => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const carregar = () => recursos ??= (async () => ({r: await b64('lib/Figtree-Regular.ttf'), s: await b64('lib/Figtree-SemiBold.ttf'), p: await b64('lib/Playfair-Italic.ttf'), logo: 'data:image/png;base64,' + await b64('../assets/marca/mba.png')}))().catch(e => { recursos = null; throw e; });
return async (c, d, cal) => {
  const R = await carregar(), doc = new jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true});
  for (const [k, f, e] of [['r', 'Fig', 'normal'], ['s', 'Fig', 'bold'], ['p', 'Play', 'italic']]) { doc.addFileToVFS(k + '.ttf', R[k]); doc.addFont(k + '.ttf', f, e); }
  const t = s => String(s ?? '').replace(/→/g, '»').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/≠/g, '!=').replace(/№/g, 'nº').replace(/[\u2010\u2011]/g, '-');
  const W = 210, M = 22, L = W - 2 * M, FIM = 272; let y;
  const f = (n, e, s, cor) => { doc.setFont(n, e); doc.setFontSize(s); doc.setTextColor(cor); };
  const trilha = d.trilha ? `Trilha ${d.trilha}: ${cal.trilhas.find(x => x.id === d.trilha)?.nome || ''}` : 'Abertura';
  /* capa */
  f('Fig', 'bold', 31, '#fff'); const nome = doc.splitTextToSize(t(d.nome), 122), h = Math.max(74, 47 + nome.length * 12);
  doc.setFillColor('#0f141b'); doc.rect(0, 0, W, h, 'F'); doc.setFillColor('#cda46f'); doc.rect(0, h, W, 1.6, 'F');
  doc.addImage(R.logo, 'PNG', 160, 15, 30, 35.9);
  f('Fig', 'bold', 10, '#ecc58c'); doc.text('MBA em Gestão Estratégica de Valor', M, 24);
  f('Fig', 'bold', 31, '#ffffff'); doc.text(nome, M, 41, {lineHeightFactor: 1.1});
  f('Fig', 'normal', 11, '#d9d3c8'); doc.text(t(trilha), M, h - 10);
  y = h + 14;
  /* ficha */
  const ficha = [['Docente', d.docente || 'A informar'], ['Aula ao vivo', d.aoVivo ? `${d.aoVivo}, ${d.horario || ''}` : 'A definir'], ['Carga horária', c.cargaHoraria]].filter(x => x[1]), lw = L / ficha.length; let alt = 0;
  ficha.forEach(([a, b], i) => { f('Fig', 'normal', 9, '#5f6b75'); doc.text(a, M + i * lw, y); f('Fig', 'bold', 10.5, '#14202b'); const q = doc.splitTextToSize(t(b), lw - 6); doc.text(q, M + i * lw, y + 5.4); alt = Math.max(alt, q.length); });
  y += 8 + alt * 5; doc.setDrawColor('#d9ccb5'); doc.line(M, y, W - M, y); y += 11;
  const cabe = n => { if (y + n > FIM) { doc.addPage(); doc.setFillColor('#cda46f'); doc.rect(0, 0, W, 1.6, 'F'); y = 24; } };
  const texto = (s, x = M, larg = L, tam = 10.8, cor = '#303d48', lh = 5.6) => { f('Fig', 'normal', tam, cor); for (const l of String(s).split(/\n+/)) { for (const q of doc.splitTextToSize(t(l), larg)) { cabe(lh); f('Fig', 'normal', tam, cor); doc.text(q, x, y); y += lh; } y += 1.4; } };
  const titulo = s => { cabe(26); y += 5; f('Play', 'italic', 19, '#7d5428'); doc.text(s, M, y); y += 8.5; };
  if (c.resumo) texto(c.resumo, M, L, 12, '#14202b', 6.4);
  if (c.objetivoGeral) { titulo('Objetivo geral'); texto(c.objetivoGeral); }
  if (c.objetivosEspecificos?.length) { titulo('Objetivos específicos'); for (const i of c.objetivosEspecificos) { cabe(6); doc.setFillColor('#cda46f'); doc.rect(M, y - 1.6, 3, .7, 'F'); texto(i, M + 7, L - 7); } }
  if (c.conteudoProgramatico?.length) { titulo('Conteúdo programático'); c.conteudoProgramatico.forEach((i, n) => { cabe(6); f('Play', 'italic', 12.5, '#7d5428'); doc.text(String(n + 1), M, y + .2); texto(i, M + 9, L - 9); }); }
  if (c.metodologia) { titulo('Metodologia'); texto(c.metodologia); }
  if (c.avaliacao) { titulo('Avaliação'); texto(c.avaliacao); }
  if (c.bibliografia?.length) { titulo('Bibliografia'); for (const i of c.bibliografia) texto(i, M, L, 9.6, '#43505b', 5); }
  const N = doc.getNumberOfPages(); for (let n = 1; n <= N; n++) { doc.setPage(n); doc.setFillColor('#cda46f'); doc.circle(W - M - 4, 284, 5, 'F'); f('Fig', 'bold', 10.5, '#14202b'); doc.text(String(n), W - M - 4, 285.3, {align: 'center'}); f('Fig', 'normal', 8.6, '#5f6b75'); doc.text(t(`Ementa: ${d.nome}`), M, 285); }
  doc.setProperties({title: `Ementa: ${d.nome}`, author: 'MBA em Gestão Estratégica de Valor'});
  return new Uint8Array(doc.output('arraybuffer')); };
})();
