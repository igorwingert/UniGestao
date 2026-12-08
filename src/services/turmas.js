// Área do professor: turmas, notas, frequência (R2) e materiais didáticos (R7).
import { consultar, consultarUm, emTransacao, executar } from '../database/db';
import { agoraISO } from '../utils/datas';
import { SQL_MATRICULA_DETALHADA, enriquecerMatricula } from './academico';
import { calcularFrequencia, calcularMediaFinal, situacaoFinal } from './regras';
import { apagarArquivo } from './arquivos';

export function listarTurmasDoProfessor(professorId, semestre) {
  return consultar(
    `SELECT o.*, d.codigo, d.nome, d.carga_horaria,
            (SELECT COUNT(*) FROM matriculas m WHERE m.oferta_id = o.id) AS alunos,
            (SELECT COUNT(*) FROM aulas a WHERE a.oferta_id = o.id) AS aulas
     FROM ofertas o JOIN disciplinas d ON d.id = o.disciplina_id
     WHERE o.professor_id = ? AND o.semestre = ? AND o.status = 'aprovada'
     ORDER BY o.dia_semana, o.hora_inicio`,
    professorId,
    semestre
  );
}

export async function listarAlunosDaTurma(ofertaId) {
  const linhas = await consultar(`${SQL_MATRICULA_DETALHADA} WHERE m.oferta_id = ? ORDER BY u.nome`, ofertaId);
  return linhas.map(enriquecerMatricula);
}

// ---------- Notas ----------

export async function salvarNotas(notas) {
  await emTransacao(async (db) => {
    for (const n of notas) {
      await db.runAsync(
        "UPDATE matriculas SET nota1 = ?, nota2 = ?, nota3 = ? WHERE id = ? AND status = 'cursando'",
        n.nota1,
        n.nota2,
        n.nota3,
        n.id
      );
    }
  });
}

// Fecha a turma: calcula média e frequência finais e define aprovado/reprovado.
export async function consolidarTurma(ofertaId) {
  const alunos = await listarAlunosDaTurma(ofertaId);
  await emTransacao(async (db) => {
    for (const m of alunos) {
      const media = calcularMediaFinal(m.nota1, m.nota2, m.nota3);
      const frequencia = calcularFrequencia(m.presencas, m.total_aulas) ?? 100;
      await db.runAsync(
        'UPDATE matriculas SET media_final = ?, frequencia_final = ?, status = ? WHERE id = ?',
        media,
        frequencia,
        situacaoFinal(media, frequencia),
        m.id
      );
    }
    await db.runAsync('UPDATE ofertas SET encerrada = 1 WHERE id = ?', ofertaId);
  });
}

// ---------- Frequência ----------

export function listarAulas(ofertaId) {
  return consultar(
    `SELECT a.*,
            (SELECT COUNT(*) FROM presencas p WHERE p.aula_id = a.id AND p.presente = 1) AS presentes,
            (SELECT COUNT(*) FROM presencas p WHERE p.aula_id = a.id) AS total
     FROM aulas a WHERE a.oferta_id = ? ORDER BY a.data DESC, a.id DESC`,
    ofertaId
  );
}

export function buscarAula(aulaId) {
  return consultarUm('SELECT * FROM aulas WHERE id = ?', aulaId);
}

// Lista de chamada: todos os alunos da turma, com a presença já marcada (se houver).
export function listarChamada(aulaId, ofertaId) {
  return consultar(
    `SELECT m.id AS matricula_id, u.nome, u.ra, COALESCE(p.presente, 1) AS presente
     FROM matriculas m
     JOIN usuarios u ON u.id = m.aluno_id
     LEFT JOIN presencas p ON p.matricula_id = m.id AND p.aula_id = ?
     WHERE m.oferta_id = ? ORDER BY u.nome`,
    aulaId ?? 0,
    ofertaId
  );
}

// Cria (ou atualiza) a aula e grava a presença de cada aluno.
export async function salvarChamada({ aulaId, ofertaId, data, conteudo, presencas }) {
  if (!data) throw new Error('Informe a data da aula.');
  const repetida = await consultarUm(
    'SELECT id FROM aulas WHERE oferta_id = ? AND data = ? AND id <> ?',
    ofertaId,
    data,
    aulaId ?? 0
  );
  if (repetida) throw new Error('Já existe uma aula registrada nesta data.');

  await emTransacao(async (db) => {
    let id = aulaId;
    if (id) {
      await db.runAsync('UPDATE aulas SET data = ?, conteudo = ? WHERE id = ?', data, conteudo.trim(), id);
    } else {
      const r = await db.runAsync(
        'INSERT INTO aulas (oferta_id, data, conteudo) VALUES (?, ?, ?)',
        ofertaId,
        data,
        conteudo.trim()
      );
      id = r.lastInsertRowId;
    }
    for (const p of presencas) {
      await db.runAsync(
        `INSERT INTO presencas (aula_id, matricula_id, presente) VALUES (?, ?, ?)
         ON CONFLICT(aula_id, matricula_id) DO UPDATE SET presente = excluded.presente`,
        id,
        p.matricula_id,
        p.presente ? 1 : 0
      );
    }
  });
}

export function excluirAula(aulaId) {
  return executar('DELETE FROM aulas WHERE id = ?', aulaId);
}

// ---------- R7 – Materiais didáticos ----------

export function listarMateriais(ofertaId) {
  return consultar('SELECT * FROM materiais WHERE oferta_id = ? ORDER BY criado_em DESC', ofertaId);
}

export async function adicionarMaterial({ ofertaId, titulo, descricao, tipo, url, nomeArquivo }) {
  if (!titulo.trim()) throw new Error('Informe o título do material.');
  if (!url) throw new Error(tipo === 'link' ? 'Informe o link.' : 'Escolha um arquivo.');
  let endereco = url.trim();
  if (tipo === 'link' && !/^https?:\/\//i.test(endereco)) {
    endereco = `https://${endereco}`;
  }
  await executar(
    'INSERT INTO materiais (oferta_id, titulo, descricao, tipo, url, nome_arquivo, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ofertaId,
    titulo.trim(),
    descricao.trim(),
    tipo,
    endereco,
    nomeArquivo ?? null,
    agoraISO()
  );
}

export async function excluirMaterial(material) {
  await executar('DELETE FROM materiais WHERE id = ?', material.id);
  if (material.tipo === 'arquivo') {
    apagarArquivo(material.url);
  }
}
