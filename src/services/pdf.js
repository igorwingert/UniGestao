// Geração de documentos em PDF (histórico, declarações e relatórios) com expo-print.
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';

import { infoStatus, rotuloDocumento } from '../utils/constantes';
import { descreverHorario, formatarData, formatarDataHora } from '../utils/datas';

const NOME_INSTITUICAO = 'Universidade UniGestão';

function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function numero(valor, casas = 1) {
  return valor === null || valor === undefined ? '—' : Number(valor).toFixed(casas).replace('.', ',');
}

function pagina(titulo, corpo, rodape = '') {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: Helvetica, Arial, sans-serif; color: #111827; margin: 32px; font-size: 12px; }
    header { border-bottom: 3px solid #1E3A8A; padding-bottom: 10px; margin-bottom: 18px; }
    header .inst { font-size: 11px; color: #6B7280; letter-spacing: 1px; text-transform: uppercase; }
    h1 { font-size: 20px; margin: 4px 0 0; color: #1E3A8A; }
    h2 { font-size: 14px; margin: 20px 0 8px; color: #1E3A8A; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th { background: #E8EEFB; color: #1E3A8A; text-align: left; font-size: 11px; }
    th, td { padding: 6px 8px; border-bottom: 1px solid #E5E7EB; }
    td.n, th.n { text-align: right; }
    .dados { display: flex; flex-wrap: wrap; gap: 6px 24px; }
    .dados div { min-width: 40%; }
    .rotulo { color: #6B7280; font-size: 10px; text-transform: uppercase; }
    .caixa { display: inline-block; border: 1px solid #E5E7EB; border-radius: 8px; padding: 8px 12px; margin: 0 8px 8px 0; }
    .caixa b { display: block; font-size: 16px; color: #1E3A8A; }
    .texto { font-size: 13px; line-height: 1.7; text-align: justify; }
    footer { margin-top: 32px; padding-top: 10px; border-top: 1px solid #E5E7EB; font-size: 10px; color: #6B7280; }
  </style></head><body>
  <header><div class="inst">${esc(NOME_INSTITUICAO)}</div><h1>${esc(titulo)}</h1></header>
  ${corpo}
  <footer>Documento gerado pelo aplicativo UniGestão em ${esc(formatarDataHora(new Date().toISOString()))}. ${rodape}</footer>
  </body></html>`;
}

function blocoAluno(aluno) {
  return `<div class="dados">
    <div><div class="rotulo">Aluno</div>${esc(aluno.nome)}</div>
    <div><div class="rotulo">Registro acadêmico</div>${esc(aluno.ra)}</div>
    <div><div class="rotulo">Curso</div>${esc(aluno.curso)}</div>
    <div><div class="rotulo">E-mail</div>${esc(aluno.email)}</div>
  </div>`;
}

export function htmlHistorico(historico, codigoVerificacao) {
  const semestres = historico.semestres
    .map(
      (s) => `<h2>Semestre ${esc(s.semestre)}</h2>
      <table><tr><th>Código</th><th>Disciplina</th><th class="n">CH</th><th class="n">Média</th><th class="n">Freq. %</th><th>Situação</th></tr>
      ${s.disciplinas
        .map(
          (d) => `<tr><td>${esc(d.codigo)}</td><td>${esc(d.nome)}</td><td class="n">${d.carga_horaria}</td>
          <td class="n">${numero(d.media)}</td><td class="n">${numero(d.frequencia, 0)}</td>
          <td>${esc(infoStatus(d.status).rotulo)}</td></tr>`
        )
        .join('')}
      </table>`
    )
    .join('');

  const corpo = `${blocoAluno(historico.aluno)}
    <h2>Resumo</h2>
    <div class="caixa"><span class="rotulo">Coeficiente de rendimento</span><b>${numero(historico.cr, 2)}</b></div>
    <div class="caixa"><span class="rotulo">CH aprovada</span><b>${historico.chAprovada} h</b></div>
    <div class="caixa"><span class="rotulo">Disciplinas aprovadas</span><b>${historico.totalAprovadas}</b></div>
    <div class="caixa"><span class="rotulo">Reprovações</span><b>${historico.totalReprovacoes}</b></div>
    ${semestres || '<p>Nenhuma disciplina cursada.</p>'}`;

  return pagina(
    codigoVerificacao ? 'Histórico Escolar' : 'Histórico Escolar (consulta)',
    corpo,
    codigoVerificacao
      ? `Código de verificação: <b>${esc(codigoVerificacao)}</b>.`
      : 'Documento sem validade oficial — para fins de consulta.'
  );
}

export function htmlDeclaracaoMatricula(aluno, matriculas, semestre, documento) {
  const linhas = matriculas
    .map(
      (m) => `<tr><td>${esc(m.codigo)}</td><td>${esc(m.nome)}</td><td>${esc(descreverHorario(m))}</td><td class="n">${m.carga_horaria}</td></tr>`
    )
    .join('');
  const corpo = `<p class="texto">Declaramos, para os devidos fins${
    documento.finalidade ? ` (${esc(documento.finalidade)})` : ''
  }, que <b>${esc(aluno.nome)}</b>, registro acadêmico <b>${esc(aluno.ra)}</b>, está regularmente
    matriculado(a) no curso de <b>${esc(aluno.curso)}</b> desta instituição no semestre letivo
    <b>${esc(semestre)}</b>, cursando as disciplinas relacionadas abaixo.</p>
    <table><tr><th>Código</th><th>Disciplina</th><th>Horário</th><th class="n">CH</th></tr>${
      linhas || '<tr><td colspan="4">Nenhuma disciplina no semestre.</td></tr>'
    }</table>
    <p class="texto" style="margin-top:24px">Emitido em ${esc(formatarData(documento.atualizado_em))}.</p>`;
  return pagina(rotuloDocumento('declaracao_matricula'), corpo, `Código de verificação: <b>${esc(documento.codigo_verificacao)}</b>.`);
}

export function htmlAtestadoFrequencia(aluno, matriculas, semestre, documento) {
  const linhas = matriculas
    .map(
      (m) => `<tr><td>${esc(m.codigo)}</td><td>${esc(m.nome)}</td><td class="n">${m.total_aulas}</td>
      <td class="n">${m.presencas}</td><td class="n">${numero(m.frequencia)}%</td></tr>`
    )
    .join('');
  const corpo = `<p class="texto">Atestamos que <b>${esc(aluno.nome)}</b>, registro acadêmico <b>${esc(aluno.ra)}</b>,
    aluno(a) do curso de <b>${esc(aluno.curso)}</b>, apresenta no semestre <b>${esc(semestre)}</b> a
    frequência registrada abaixo${documento.finalidade ? `, para fins de ${esc(documento.finalidade)}` : ''}.</p>
    <table><tr><th>Código</th><th>Disciplina</th><th class="n">Aulas</th><th class="n">Presenças</th><th class="n">Frequência</th></tr>${linhas}</table>`;
  return pagina(rotuloDocumento('atestado_frequencia'), corpo, `Código de verificação: <b>${esc(documento.codigo_verificacao)}</b>.`);
}

export function htmlRelatorio(rel) {
  const r = rel.resumo;
  const disciplinas = rel.porDisciplina
    .map(
      (d) => `<tr><td>${esc(d.codigo)}</td><td>${esc(d.nome)}</td><td>${esc(d.professor)}</td>
      <td class="n">${d.matriculados}/${d.vagas}</td><td class="n">${numero(d.media)}</td>
      <td class="n">${numero(d.frequencia)}</td><td class="n">${d.taxaAprovacao === null ? 'em curso' : `${numero(d.taxaAprovacao)}%`}</td></tr>`
    )
    .join('');
  const risco = rel.emRisco
    .map(
      (m) => `<tr><td>${esc(m.aluno)}</td><td>${esc(m.ra)}</td><td>${esc(m.codigo)}</td>
      <td class="n">${numero(m.media)}</td><td class="n">${numero(m.frequencia)}</td>
      <td>${m.alertas.map((a) => (a === 'frequencia' ? 'Frequência' : 'Nota')).join(' e ')}</td></tr>`
    )
    .join('');
  const contagem = (obj) =>
    Object.entries(obj)
      .map(([chave, total]) => `${esc(infoStatus(chave).rotulo)}: <b>${total}</b>`)
      .join(' · ') || 'Nenhum registro';

  const corpo = `<p>Semestre <b>${esc(rel.semestre)}</b> · critérios: média ≥ ${rel.criterios.media} e frequência ≥ ${rel.criterios.frequencia}%.</p>
    <div class="caixa"><span class="rotulo">Turmas</span><b>${r.turmas}</b></div>
    <div class="caixa"><span class="rotulo">Matrículas</span><b>${r.matriculas}</b></div>
    <div class="caixa"><span class="rotulo">Alunos</span><b>${r.alunos}</b></div>
    <div class="caixa"><span class="rotulo">Ocupação de vagas</span><b>${numero(r.ocupacao)}%</b></div>
    <div class="caixa"><span class="rotulo">Média geral</span><b>${numero(r.mediaGeral)}</b></div>
    <div class="caixa"><span class="rotulo">Frequência média</span><b>${numero(r.frequenciaMedia)}%</b></div>
    <div class="caixa"><span class="rotulo">Aprovação</span><b>${r.taxaAprovacao === null ? 'em curso' : `${numero(r.taxaAprovacao)}%`}</b></div>
    <h2>Desempenho por disciplina</h2>
    <table><tr><th>Código</th><th>Disciplina</th><th>Professor</th><th class="n">Matr./vagas</th><th class="n">Média</th><th class="n">Freq. %</th><th class="n">Aprovação</th></tr>${disciplinas}</table>
    <h2>Alunos em situação de risco (${rel.emRisco.length})</h2>
    ${
      risco
        ? `<table><tr><th>Aluno</th><th>RA</th><th>Disciplina</th><th class="n">Média</th><th class="n">Freq. %</th><th>Alerta</th></tr>${risco}</table>`
        : '<p>Nenhum aluno em risco neste semestre.</p>'
    }
    <h2>Processos acadêmicos (geral)</h2>
    <p>TCC — ${contagem(rel.tcc)}</p>
    <p>Solicitações — ${contagem(rel.solicitacoes)}</p>
    <p>Documentos — ${contagem(rel.documentos)}</p>`;
  return pagina('Relatório Institucional', corpo);
}

// Nome de arquivo seguro: "Histórico de Ana" -> "Historico_de_Ana"
function nomeDeArquivo(titulo) {
  const base = titulo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${base || 'documento'}.pdf`;
}

// Gera o PDF a partir do HTML e abre o menu de compartilhamento (salvar, enviar etc.).
// O expo-print grava numa pasta que o Expo Go não deixa compartilhar, então pedimos o PDF
// em base64 e gravamos nós mesmos no cache do app antes de compartilhar.
export async function gerarECompartilharPdf(html, titulo) {
  try {
    if (Platform.OS === 'web') {
      await Print.printAsync({ html });
      return;
    }
    const { base64 } = await Print.printToFileAsync({ html, base64: true });
    const pasta = new Directory(Paths.cache, 'pdfs');
    pasta.create({ intermediates: true, idempotent: true });
    const arquivo = new File(pasta, nomeDeArquivo(titulo));
    if (arquivo.exists) arquivo.delete();
    arquivo.create();
    await arquivo.write(base64, { encoding: 'base64' });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(arquivo.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: titulo });
    } else {
      await Print.printAsync({ uri: arquivo.uri });
    }
  } catch (erro) {
    Alert.alert('Erro ao gerar PDF', erro.message);
  }
}
