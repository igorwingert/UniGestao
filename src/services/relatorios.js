// R10 – Relatórios institucionais da coordenação.
import { consultar } from '../database/db';
import { SQL_MATRICULA_DETALHADA, enriquecerMatricula } from './academico';
import { FREQUENCIA_MINIMA, MEDIA_APROVACAO, alertaDesempenho, mediaDe } from './regras';

export async function listarSemestres() {
  const linhas = await consultar("SELECT DISTINCT semestre FROM ofertas WHERE status = 'aprovada' ORDER BY semestre DESC");
  return linhas.map((l) => l.semestre);
}

function contarPor(linhas, campo) {
  return linhas.reduce((mapa, linha) => {
    mapa[linha[campo]] = (mapa[linha[campo]] || 0) + 1;
    return mapa;
  }, {});
}

function percentual(parte, todo) {
  return todo ? Math.round((parte / todo) * 1000) / 10 : null;
}

export async function gerarRelatorio(semestre) {
  const [ofertas, matriculasBrutas, tccs, solicitacoes, documentos] = await Promise.all([
    consultar(
      `SELECT o.*, d.codigo, d.nome, p.nome AS professor FROM ofertas o
       JOIN disciplinas d ON d.id = o.disciplina_id JOIN usuarios p ON p.id = o.professor_id
       WHERE o.semestre = ? AND o.status = 'aprovada' ORDER BY d.codigo`,
      semestre
    ),
    consultar(`${SQL_MATRICULA_DETALHADA} WHERE o.semestre = ? AND o.status = 'aprovada'`, semestre),
    consultar('SELECT etapa FROM tccs'),
    consultar('SELECT status FROM solicitacoes'),
    consultar('SELECT status FROM documentos'),
  ]);
  const matriculas = matriculasBrutas.map(enriquecerMatricula);

  const concluidas = matriculas.filter((m) => m.status !== 'cursando');
  const aprovados = concluidas.filter((m) => m.status === 'aprovado');

  const porDisciplina = ofertas.map((o) => {
    const daTurma = matriculas.filter((m) => m.oferta_id === o.id);
    const concl = daTurma.filter((m) => m.status !== 'cursando');
    const aprov = concl.filter((m) => m.status === 'aprovado');
    return {
      id: o.id,
      codigo: o.codigo,
      nome: o.nome,
      professor: o.professor,
      vagas: o.vagas,
      matriculados: daTurma.length,
      encerrada: o.encerrada === 1,
      media: mediaDe(daTurma.map((m) => m.media)),
      frequencia: mediaDe(daTurma.map((m) => m.frequencia)),
      aprovados: aprov.length,
      reprovados: concl.length - aprov.length,
      taxaAprovacao: percentual(aprov.length, concl.length),
    };
  });

  // Alunos em risco: só faz sentido em turmas ainda abertas.
  const emRisco = matriculas
    .filter((m) => m.status === 'cursando')
    .map((m) => ({ ...m, alertas: alertaDesempenho(m.media, m.frequencia) }))
    .filter((m) => m.alertas.length > 0)
    .sort((a, b) => a.aluno.localeCompare(b.aluno));

  return {
    semestre,
    geradoEm: new Date().toISOString(),
    criterios: { media: MEDIA_APROVACAO, frequencia: FREQUENCIA_MINIMA },
    resumo: {
      turmas: ofertas.length,
      matriculas: matriculas.length,
      alunos: new Set(matriculas.map((m) => m.aluno_id)).size,
      mediaGeral: mediaDe(matriculas.map((m) => m.media)),
      frequenciaMedia: mediaDe(matriculas.map((m) => m.frequencia)),
      concluidas: concluidas.length,
      taxaAprovacao: percentual(aprovados.length, concluidas.length),
      ocupacao: percentual(
        matriculas.length,
        ofertas.reduce((soma, o) => soma + o.vagas, 0)
      ),
    },
    porDisciplina,
    emRisco,
    tcc: contarPor(tccs, 'etapa'),
    solicitacoes: contarPor(solicitacoes, 'status'),
    documentos: contarPor(documentos, 'status'),
  };
}
