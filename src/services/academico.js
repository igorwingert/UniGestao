// Disciplinas, pré-requisitos, ofertas, matrículas, desempenho e histórico.
import { consultar, consultarUm, emTransacao, executar, lerSemestres } from '../database/db';
import { agoraISO, hojeISO } from '../utils/datas';
import {
  calcularCR,
  calcularFrequencia,
  calcularMediaParcial,
  encontrarCicloPrerequisito,
  periodoMatriculaAberto,
  verificarMatricula,
} from './regras';

// ---------------------------------------------------------------------------
// Matrículas com notas e frequência calculadas
// ---------------------------------------------------------------------------

export const SQL_MATRICULA_DETALHADA = `
  SELECT m.*, o.semestre, o.dia_semana, o.hora_inicio, o.hora_fim, o.sala, o.encerrada,
         o.professor_id, d.id AS disciplina_id, d.codigo, d.nome, d.carga_horaria, d.periodo,
         p.nome AS professor, u.nome AS aluno, u.ra,
         (SELECT COUNT(*) FROM presencas pr WHERE pr.matricula_id = m.id) AS total_aulas,
         (SELECT COUNT(*) FROM presencas pr WHERE pr.matricula_id = m.id AND pr.presente = 1) AS presencas
  FROM matriculas m
  JOIN ofertas o ON o.id = m.oferta_id
  JOIN disciplinas d ON d.id = o.disciplina_id
  JOIN usuarios p ON p.id = o.professor_id
  JOIN usuarios u ON u.id = m.aluno_id
`;

// Acrescenta média e frequência "vivas" (parciais) ou finais, conforme a turma.
export function enriquecerMatricula(m) {
  const mediaParcial = calcularMediaParcial(m.nota1, m.nota2, m.nota3);
  const frequenciaParcial = calcularFrequencia(m.presencas, m.total_aulas);
  const encerrada = m.encerrada === 1 || m.status !== 'cursando';
  return {
    ...m,
    encerrada,
    media: encerrada ? m.media_final : mediaParcial,
    frequencia: encerrada ? m.frequencia_final : frequenciaParcial,
    faltas: m.total_aulas - m.presencas,
  };
}

export async function listarMatriculasDoAluno(alunoId, semestre) {
  const linhas = await consultar(
    `${SQL_MATRICULA_DETALHADA} WHERE m.aluno_id = ? AND o.semestre = ? ORDER BY o.dia_semana, o.hora_inicio`,
    alunoId,
    semestre
  );
  return linhas.map(enriquecerMatricula);
}

export async function buscarMatricula(matriculaId) {
  const m = await consultarUm(`${SQL_MATRICULA_DETALHADA} WHERE m.id = ?`, matriculaId);
  return m ? enriquecerMatricula(m) : null;
}

export function listarPresencasDaMatricula(matriculaId) {
  return consultar(
    `SELECT a.data, a.conteudo, pr.presente FROM presencas pr
     JOIN aulas a ON a.id = pr.aula_id WHERE pr.matricula_id = ? ORDER BY a.data`,
    matriculaId
  );
}

// ---------------------------------------------------------------------------
// R9 – Desempenho e R4 – Histórico escolar
// ---------------------------------------------------------------------------

export async function obterHistorico(alunoId) {
  const aluno = await consultarUm(
    `SELECT u.id, u.nome, u.ra, u.email, c.nome AS curso FROM usuarios u
     LEFT JOIN cursos c ON c.id = u.curso_id WHERE u.id = ?`,
    alunoId
  );
  const { atual } = await lerSemestres();
  const linhas = (
    await consultar(
      `${SQL_MATRICULA_DETALHADA} WHERE m.aluno_id = ? AND o.semestre <= ? ORDER BY o.semestre, d.codigo`,
      alunoId,
      atual
    )
  ).map(enriquecerMatricula);

  const semestres = [];
  linhas.forEach((m) => {
    let grupo = semestres.find((s) => s.semestre === m.semestre);
    if (!grupo) {
      grupo = { semestre: m.semestre, disciplinas: [] };
      semestres.push(grupo);
    }
    grupo.disciplinas.push(m);
  });
  semestres.forEach((grupo) => {
    grupo.cr = calcularCR(grupo.disciplinas);
  });

  const aprovadas = linhas.filter((m) => m.status === 'aprovado');
  return {
    aluno,
    semestres,
    cr: calcularCR(linhas),
    chAprovada: aprovadas.reduce((soma, m) => soma + m.carga_horaria, 0),
    totalAprovadas: aprovadas.length,
    totalReprovacoes: linhas.filter((m) => m.status.startsWith('reprovado')).length,
    cursando: linhas.filter((m) => m.status === 'cursando'),
  };
}

export async function totalCargaHorariaCurso() {
  const r = await consultarUm('SELECT SUM(carga_horaria) AS total FROM disciplinas');
  return r?.total || 0;
}

// ---------------------------------------------------------------------------
// R8 – Calendário acadêmico
// ---------------------------------------------------------------------------

export function listarEventos() {
  return consultar('SELECT * FROM eventos ORDER BY data_inicio, titulo');
}

export function listarProximosEventos(limite = 4) {
  const hoje = hojeISO();
  return consultar(
    `SELECT * FROM eventos WHERE COALESCE(data_fim, data_inicio) >= ?
     ORDER BY data_inicio LIMIT ?`,
    hoje,
    limite
  );
}

export async function salvarEvento(evento) {
  const valores = [
    evento.titulo.trim(),
    evento.descricao?.trim() || '',
    evento.tipo,
    evento.data_inicio,
    evento.data_fim || null,
    evento.semestre.trim(),
  ];
  if (evento.id) {
    await executar(
      'UPDATE eventos SET titulo = ?, descricao = ?, tipo = ?, data_inicio = ?, data_fim = ?, semestre = ? WHERE id = ?',
      ...valores,
      evento.id
    );
  } else {
    await executar(
      'INSERT INTO eventos (titulo, descricao, tipo, data_inicio, data_fim, semestre) VALUES (?, ?, ?, ?, ?, ?)',
      ...valores
    );
  }
}

export function excluirEvento(id) {
  return executar('DELETE FROM eventos WHERE id = ?', id);
}

export async function matriculaEstaAberta(semestre) {
  const eventos = await consultar("SELECT * FROM eventos WHERE tipo = 'matricula'");
  return periodoMatriculaAberto(eventos, semestre, hojeISO());
}

export async function periodoDeMatricula(semestre) {
  return consultar(
    "SELECT * FROM eventos WHERE tipo = 'matricula' AND semestre = ? ORDER BY data_inicio",
    semestre
  );
}

// ---------------------------------------------------------------------------
// R6 – Disciplinas e pré-requisitos
// ---------------------------------------------------------------------------

export async function listarDisciplinas() {
  const [disciplinas, relacoes] = await Promise.all([
    consultar('SELECT * FROM disciplinas ORDER BY periodo, codigo'),
    consultar(
      `SELECT pr.disciplina_id, pr.prerequisito_id, d.codigo, d.nome FROM prerequisitos pr
       JOIN disciplinas d ON d.id = pr.prerequisito_id`
    ),
  ]);
  return disciplinas.map((d) => ({
    ...d,
    prerequisitos: relacoes.filter((r) => r.disciplina_id === d.id),
  }));
}

export function listarPrerequisitos(disciplinaId) {
  return consultar(
    `SELECT d.id, d.codigo, d.nome FROM prerequisitos pr
     JOIN disciplinas d ON d.id = pr.prerequisito_id WHERE pr.disciplina_id = ? ORDER BY d.codigo`,
    disciplinaId
  );
}

export async function salvarDisciplina({ id, codigo, nome, carga_horaria, periodo, ementa, prerequisitos }) {
  const codigoLimpo = codigo.trim().toUpperCase();
  if (!codigoLimpo || !nome.trim()) throw new Error('Informe código e nome.');
  if (!(carga_horaria > 0)) throw new Error('Carga horária inválida.');
  if (!(periodo > 0)) throw new Error('Período inválido.');

  const repetida = await consultarUm(
    'SELECT id FROM disciplinas WHERE codigo = ? AND id <> ?',
    codigoLimpo,
    id || 0
  );
  if (repetida) throw new Error('Já existe uma disciplina com este código.');

  if (id) {
    const relacoes = await consultar('SELECT disciplina_id, prerequisito_id FROM prerequisitos');
    const ciclo = encontrarCicloPrerequisito(relacoes, id, prerequisitos);
    if (ciclo) {
      const d = await consultarUm('SELECT codigo FROM disciplinas WHERE id = ?', ciclo);
      throw new Error(
        `${d?.codigo} não pode ser pré-requisito: ela depende (direta ou indiretamente) desta disciplina.`
      );
    }
  }

  await emTransacao(async (db) => {
    let disciplinaId = id;
    if (id) {
      await db.runAsync(
        'UPDATE disciplinas SET codigo = ?, nome = ?, carga_horaria = ?, periodo = ?, ementa = ? WHERE id = ?',
        codigoLimpo, nome.trim(), carga_horaria, periodo, ementa.trim(), id
      );
      await db.runAsync('DELETE FROM prerequisitos WHERE disciplina_id = ?', id);
    } else {
      const curso = await db.getFirstAsync('SELECT id FROM cursos ORDER BY id LIMIT 1');
      const r = await db.runAsync(
        'INSERT INTO disciplinas (curso_id, codigo, nome, carga_horaria, periodo, ementa) VALUES (?, ?, ?, ?, ?, ?)',
        curso.id, codigoLimpo, nome.trim(), carga_horaria, periodo, ementa.trim()
      );
      disciplinaId = r.lastInsertRowId;
    }
    for (const pre of prerequisitos) {
      await db.runAsync(
        'INSERT INTO prerequisitos (disciplina_id, prerequisito_id) VALUES (?, ?)',
        disciplinaId,
        pre
      );
    }
  });
}

// ---------------------------------------------------------------------------
// R3 – Ofertas de disciplinas (professor propõe, coordenador aprova)
// ---------------------------------------------------------------------------

const SQL_OFERTA = `
  SELECT o.*, d.codigo, d.nome, d.carga_horaria, d.periodo, p.nome AS professor,
         (SELECT COUNT(*) FROM matriculas m WHERE m.oferta_id = o.id) AS ocupadas
  FROM ofertas o
  JOIN disciplinas d ON d.id = o.disciplina_id
  JOIN usuarios p ON p.id = o.professor_id
`;

export function listarOfertas({ semestre, status, professorId } = {}) {
  const filtros = [];
  const parametros = [];
  if (semestre) {
    filtros.push('o.semestre = ?');
    parametros.push(semestre);
  }
  if (status) {
    filtros.push('o.status = ?');
    parametros.push(status);
  }
  if (professorId) {
    filtros.push('o.professor_id = ?');
    parametros.push(professorId);
  }
  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
  return consultar(
    `${SQL_OFERTA} ${where} ORDER BY o.semestre DESC, o.dia_semana, o.hora_inicio`,
    ...parametros
  );
}

export function buscarOferta(id) {
  return consultarUm(`${SQL_OFERTA} WHERE o.id = ?`, id);
}

export async function proporOferta({ disciplinaId, professorId, semestre, diaSemana, horaInicio, horaFim, sala, vagas }) {
  if (!disciplinaId) throw new Error('Escolha a disciplina.');
  if (horaInicio >= horaFim) throw new Error('O horário de término deve ser depois do início.');
  if (!(vagas > 0)) throw new Error('Informe a quantidade de vagas.');

  // O professor não pode ter duas turmas no mesmo horário.
  const choque = await consultarUm(
    `SELECT d.codigo FROM ofertas o JOIN disciplinas d ON d.id = o.disciplina_id
     WHERE o.professor_id = ? AND o.semestre = ? AND o.dia_semana = ? AND o.status <> 'rejeitada'
       AND o.hora_inicio < ? AND ? < o.hora_fim`,
    professorId,
    semestre,
    diaSemana,
    horaFim,
    horaInicio
  );
  if (choque) throw new Error(`Você já tem a turma ${choque.codigo} neste horário.`);

  await executar(
    `INSERT INTO ofertas (disciplina_id, professor_id, semestre, dia_semana, hora_inicio, hora_fim, sala, vagas, status, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendente', ?)`,
    disciplinaId,
    professorId,
    semestre,
    diaSemana,
    horaInicio,
    horaFim,
    sala.trim(),
    vagas,
    agoraISO()
  );
}

export async function excluirOfertaPendente(id) {
  await executar("DELETE FROM ofertas WHERE id = ? AND status = 'pendente'", id);
}

export async function avaliarOferta(id, aprovada, observacao) {
  if (!aprovada && !observacao.trim()) {
    throw new Error('Informe o motivo da rejeição para o professor.');
  }
  await executar(
    'UPDATE ofertas SET status = ?, observacao = ? WHERE id = ?',
    aprovada ? 'aprovada' : 'rejeitada',
    observacao.trim() || 'Oferta aprovada pela coordenação.',
    id
  );
}

// ---------------------------------------------------------------------------
// R1 – Matrícula em disciplinas (com R6 – pré-requisitos)
// ---------------------------------------------------------------------------

async function contextoMatricula(alunoId, semestre) {
  const [ofertas, relacoes, historico, minhas, aberto] = await Promise.all([
    listarOfertas({ semestre, status: 'aprovada' }),
    consultar(
      `SELECT pr.disciplina_id, d.id, d.codigo, d.nome FROM prerequisitos pr
       JOIN disciplinas d ON d.id = pr.prerequisito_id`
    ),
    consultar(
      `SELECT o.disciplina_id, m.status FROM matriculas m JOIN ofertas o ON o.id = m.oferta_id
       WHERE m.aluno_id = ? AND o.semestre < ?`,
      alunoId,
      semestre
    ),
    consultar(
      `SELECT o.*, d.codigo, d.nome FROM matriculas m
       JOIN ofertas o ON o.id = m.oferta_id JOIN disciplinas d ON d.id = o.disciplina_id
       WHERE m.aluno_id = ? AND o.semestre = ?`,
      alunoId,
      semestre
    ),
    matriculaEstaAberta(semestre),
  ]);

  return {
    ofertas,
    relacoes,
    aprovadas: new Set(historico.filter((h) => h.status === 'aprovado').map((h) => h.disciplina_id)),
    cursando: new Set(historico.filter((h) => h.status === 'cursando').map((h) => h.disciplina_id)),
    minhas,
    aberto,
  };
}

function avaliarOfertaParaAluno(oferta, ctx) {
  const matriculado = ctx.minhas.some((m) => m.id === oferta.id);
  const verificacao = verificarMatricula({
    oferta,
    prerequisitos: ctx.relacoes.filter((r) => r.disciplina_id === oferta.disciplina_id),
    disciplinasAprovadas: ctx.aprovadas,
    disciplinasCursando: ctx.cursando,
    matriculasNoSemestre: ctx.minhas,
    vagasOcupadas: oferta.ocupadas,
    periodoAberto: ctx.aberto,
  });
  return { ...oferta, matriculado, verificacao };
}

export async function listarOfertasParaMatricula(alunoId) {
  const { matricula: semestre } = await lerSemestres();
  const ctx = await contextoMatricula(alunoId, semestre);
  const periodos = await periodoDeMatricula(semestre);
  return {
    semestre,
    aberto: ctx.aberto,
    periodos,
    ofertas: ctx.ofertas.map((o) => avaliarOfertaParaAluno(o, ctx)),
  };
}

export async function matricular(alunoId, ofertaId) {
  const { matricula: semestre } = await lerSemestres();
  // Revalida no momento de gravar (vagas podem ter acabado enquanto a tela estava aberta).
  const ctx = await contextoMatricula(alunoId, semestre);
  const oferta = ctx.ofertas.find((o) => o.id === ofertaId);
  if (!oferta) throw new Error('Oferta não encontrada ou não aprovada.');
  const { verificacao, matriculado } = avaliarOfertaParaAluno(oferta, ctx);
  if (matriculado) throw new Error('Você já está matriculado nesta turma.');
  if (!verificacao.pode) throw new Error(verificacao.motivos.join('\n'));

  await executar(
    "INSERT INTO matriculas (aluno_id, oferta_id, status, criado_em) VALUES (?, ?, 'cursando', ?)",
    alunoId,
    ofertaId,
    agoraISO()
  );
}

export async function cancelarMatricula(alunoId, ofertaId) {
  const { matricula: semestre } = await lerSemestres();
  if (!(await matriculaEstaAberta(semestre))) {
    throw new Error('O período de matrícula está fechado. Abra uma solicitação na secretaria.');
  }
  await executar('DELETE FROM matriculas WHERE aluno_id = ? AND oferta_id = ?', alunoId, ofertaId);
}
