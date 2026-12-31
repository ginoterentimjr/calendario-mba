# Calendário do MBA em Gestão Estratégica de Valor

Site público (`index.html`) e painel administrativo (`admin/`).

- `turmas/indice.json`: turmas, qual abre primeiro e quais estão visíveis.
- `turmas/<turma>/calendario.json`: trilhas, disciplinas, datas, docentes e ementas da turma.
- `turmas/<turma>/ementas/`: arquivos enviados pelo painel. Os da Turma 1 importados estão em `ementas/`.
- `nucleo.js`: regra de datas, agenda e página da ementa, usada pelo site e pelo painel.
- `admin/leitor.js`: lê PDF, DOCX e PPTX e distribui o texto nos campos, sem acrescentar conteúdo.
- `fundos-zoom/`: fundos e respectivo índice.

As datas da Turma 1 estão protegidas (`info.datasProtegidas`). Não alterar sem autorização do Gino. Em 30/12/2026, por ordem dele, Valor Agregado e Fluxo de Valor trocaram de data, e Cadeia de Valor e Valor Agregado mudaram de docente.
- `api/public/*.json`: consulta no formato da API antiga do Manus (área do aluno e Pionira). O painel regrava estes arquivos a cada alteração da Turma 1.


## Ao mudar estilo ou script

Aumente juntos: `VERSAO` e os `?v=` em `index.html`, e `versao` em `turmas/indice.json`. É isso que faz o navegador de quem já visitou trocar a página antiga pela nova.

## Depoimentos

As falas ficam em `index.html`, na seção `sec-depoimentos`, e os vídeos em `assets/depoimentos`. Use só falas literais, com nome e fonte, de alunos que falaram em público ou autorizaram o uso. O sinal (…) marca um corte. Os vídeos `*-autorizado.mp4` são as versões que Samuel, Rúbia e Mirla autorizaram por escrito em 30/12/2026: não troque por outra edição sem novo ok. O vídeo do Helbert é o trecho da live pública.
