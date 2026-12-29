/* Onde os dados ficam guardados: o próprio repositório do site no GitHub.
   Cada gravação vira uma versão, com autor e data, e pode ser desfeita. */
(() => {
const REPO = 'ginoterentimjr/calendario-mba', RAMO = 'main', API = `https://api.github.com/repos/${REPO}/`;
const enc = new TextEncoder();
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
const ERRO = {401: 'O acesso não foi aceito. A chave pode ter expirado ou estar incompleta.', 403: 'Esta chave não tem permissão para gravar neste repositório.', 404: 'Repositório não encontrado com esta chave. Confira se ela inclui o calendario-mba.'};

class GitHub {
  constructor(chave) { this.chave = chave; this.demo = false; }
  async api(c, o = {}) {
    let r; try { r = await fetch(c.startsWith('http') ? c : API + c, {...o, cache: 'no-store', headers: {Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: 'Bearer ' + this.chave, 'X-GitHub-Api-Version': '2022-11-28', ...(o.body ? {'Content-Type': 'application/json'} : {})}}); }
    catch { throw Error('Sem conexão com o GitHub. Verifique a internet e tente de novo.'); }
    if (!r.ok) { const x = Error(ERRO[r.status] || `O GitHub respondeu com o erro ${r.status}. Tente novamente.`); x.status = r.status; throw x; }
    return o.raw ? r.text() : r.json(); }
  async entrar() { const u = await this.api('https://api.github.com/user').catch(x => { if (x.status === 401) throw x; return null; }); const r = await this.api('').catch(x => { throw x; }); if (r.permissions && !r.permissions.push) throw Error(ERRO[403]); this.quem = u?.name || u?.login || 'Administrador'; }
  async ler(caminho, ref = RAMO) { return JSON.parse(await this.api(`contents/${caminho}?ref=${ref}`, {raw: true})); }
  /* arquivos: [{caminho, bytes}] · mudar(ler) devolve {caminho: objeto} com os JSON atualizados.
     O JSON é relido a cada tentativa: duas pessoas editando ao mesmo tempo não apagam o trabalho uma da outra. */
  async gravar(mensagem, mudar, arquivos = []) {
    const blobs = []; for (const a of arquivos) blobs.push({path: a.caminho, mode: '100644', type: 'blob', sha: (await this.api('git/blobs', {method: 'POST', body: JSON.stringify({content: b64(a.bytes), encoding: 'base64'})})).sha});
    for (let n = 0; ; n++) {
      const topo = (await this.api('git/ref/heads/' + RAMO)).object.sha, base = (await this.api('git/commits/' + topo)).tree.sha;
      const js = await mudar(c => this.ler(c, topo));
      const tree = [...blobs, ...Object.entries(js).map(([path, o]) => ({path, mode: '100644', type: 'blob', content: JSON.stringify(o, null, 1)}))];
      const t = await this.api('git/trees', {method: 'POST', body: JSON.stringify({base_tree: base, tree})});
      const c = await this.api('git/commits', {method: 'POST', body: JSON.stringify({message: mensagem, tree: t.sha, parents: [topo]})});
      try { await this.api('git/refs/heads/' + RAMO, {method: 'PATCH', body: JSON.stringify({sha: c.sha, force: false})}); return js; }
      catch (x) { if (![409, 422].includes(x.status) || n > 3) throw x; } } }
  async historico(caminho) { return (await this.api(`commits?path=${caminho}&per_page=40`)).map(c => ({id: c.sha, texto: c.commit.message.split('\n')[0], quem: c.commit.author.name, quando: new Date(c.commit.author.date)})); }
  url(c) { return '../' + c; }
}
/* Demonstração: tudo funciona, mas nada sai do navegador */
class Demo {
  constructor() { this.demo = true; this.quem = 'Demonstração'; this.j = new Map(); this.b = new Map(); this.h = []; }
  async entrar() {}
  async ler(c, ref) { if (ref) { const v = this.h.find(x => x.id === ref)?.antes?.get(c); if (v) return JSON.parse(v); } if (this.j.has(c)) return JSON.parse(this.j.get(c)); const r = await fetch('../' + c, {cache: 'no-cache'}); if (!r.ok) throw Error('Não foi possível ler ' + c); const t = await r.text(); this.j.set(c, t); return JSON.parse(t); }
  async gravar(m, mudar, arq = []) { const js = await mudar(c => this.ler(c)); for (const [c, o] of Object.entries(js)) this.j.set(c, JSON.stringify(o)); for (const a of arq) this.b.set(a.caminho, URL.createObjectURL(new Blob([a.bytes], {type: a.tipo || ''}))); this.h.unshift({id: 'd' + this.h.length, texto: m, quem: this.quem, quando: new Date(), cam: Object.keys(js), antes: new Map(this.j)}); return js; }
  async historico(c) { return this.h.filter(x => x.cam.includes(c)); }
  url(c) { return this.b.get(c) || '../' + c; }
}
window.Repositorio = {GitHub, Demo, REPO, novaChave: `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Painel do calendário do MBA')}&description=${encodeURIComponent('Gravar datas e ementas no calendario-mba')}&target_name=ginoterentimjr&expires_in=365&contents=write`};
})();
