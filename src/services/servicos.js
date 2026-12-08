// Serviços acadêmicos: documentos (R5), solicitações administrativas (R12) e TCC (R11).
import { consultar, consultarUm, emTransacao, executar } from '../database/db';
import { agoraISO } from '../utils/datas';
import { lerNota } from './regras';
import { gerarCodigoVerificacao } from './senha';

// ---------------------------------------------------------------------------
// R5 – Documentos acadêmicos
// ---------------------------------------------------------------------------

const SQL_DOCUMENTO = `
  SELECT doc.*, u.nome AS aluno, u.ra, e.nome AS emitido_por_nome
  FROM documentos doc
  JOIN usuarios u ON u.id = doc.aluno_id
  LEFT JOIN usuarios e ON e.id = doc.emitido_por
`;

export function listarDocumentosDoAluno(alunoId) {
  return consultar(`${SQL_DOCUMENTO} WHERE doc.aluno_id = ? ORDER BY doc.criado_em DESC`, alunoId);
}

export function listarDocumentos(status) {
  return status
    ? consultar(`${SQL_DOCUMENTO} WHERE doc.status = ? ORDER BY doc.criado_em`, status)
    : consultar(`${SQL_DOCUMENTO} ORDER BY doc.criado_em DESC`);
}

export async function solicitarDocumento(alunoId, tipo, finalidade) {
  const aberto = await consultarUm(
    "SELECT id FROM documentos WHERE aluno_id = ? AND tipo = ? AND status = 'pendente'",
    alunoId,
    tipo
  );
  if (aberto) throw new Error('Você já tem um pedido deste documento aguardando a secretaria.');
  const agora = agoraISO();
  await executar(
    'INSERT INTO documentos (aluno_id, tipo, finalidade, status, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?)',
    alunoId,
    tipo,
    finalidade.trim(),
    'pendente',
    agora,
    agora
  );
}

export async function emitirDocumento(documentoId, responsavelId) {
  const codigo = await gerarCodigoVerificacao(documentoId);
  await executar(
    "UPDATE documentos SET status = 'emitido', codigo_verificacao = ?, emitido_por = ?, atualizado_em = ? WHERE id = ?",
    codigo,
    responsavelId,
    agoraISO(),
    documentoId
  );
}

export async function indeferirDocumento(documentoId, responsavelId, motivo) {
  if (!motivo.trim()) throw new Error('Informe o motivo do indeferimento.');
  await executar(
    "UPDATE documentos SET status = 'indeferido', observacao = ?, emitido_por = ?, atualizado_em = ? WHERE id = ?",
    motivo.trim(),
    responsavelId,
    agoraISO(),
    documentoId
  );
}

// ---------------------------------------------------------------------------
// R12 – Solicitações administrativas
// ---------------------------------------------------------------------------

const SQL_SOLICITACAO = `
  SELECT s.*, u.nome AS aluno, u.ra
  FROM solicitacoes s JOIN usuarios u ON u.id = s.aluno_id
`;

export function listarSolicitacoesDoAluno(alunoId) {
  return consultar(`${SQL_SOLICITACAO} WHERE s.aluno_id = ? ORDER BY s.atualizado_em DESC`, alunoId);
}

export function listarSolicitacoes(status) {
  return status
    ? consultar(`${SQL_SOLICITACAO} WHERE s.status = ? ORDER BY s.criado_em`, status)
    : consultar(`${SQL_SOLICITACAO} ORDER BY s.atualizado_em DESC`);
}

export async function buscarSolicitacao(id) {
  const [solicitacao, andamentos] = await Promise.all([
    consultarUm(`${SQL_SOLICITACAO} WHERE s.id = ?`, id),
    consultar(
      `SELECT a.*, u.nome AS autor, u.papel FROM solicitacao_andamentos a
       JOIN usuarios u ON u.id = a.autor_id WHERE a.solicitacao_id = ? ORDER BY a.criado_em, a.id`,
      id
    ),
  ]);
  return solicitacao ? { ...solicitacao, andamentos } : null;
}

export async function abrirSolicitacao({ alunoId, tipo, assunto, descricao, anexoUri, anexoNome }) {
  if (!assunto.trim()) throw new Error('Informe o assunto.');
  if (descricao.trim().length < 10) throw new Error('Descreva o pedido com mais detalhes.');
  const agora = agoraISO();
  await emTransacao(async (db) => {
    const r = await db.runAsync(
      `INSERT INTO solicitacoes (aluno_id, tipo, assunto, descricao, status, anexo_uri, anexo_nome, criado_em, atualizado_em)
       VALUES (?, ?, ?, ?, 'aberta', ?, ?, ?, ?)`,
      alunoId, tipo, assunto.trim(), descricao.trim(), anexoUri ?? null, anexoNome ?? null, agora, agora
    );
    await db.runAsync(
      "INSERT INTO solicitacao_andamentos (solicitacao_id, autor_id, status, mensagem, criado_em) VALUES (?, ?, 'aberta', 'Solicitação registrada.', ?)",
      r.lastInsertRowId, alunoId, agora
    );
  });
}

// Registra um andamento: muda o status e/ou deixa uma mensagem.
export async function registrarAndamento({ solicitacaoId, autorId, status, mensagem }) {
  if (['deferida', 'indeferida'].includes(status) && !mensagem.trim()) {
    throw new Error('Escreva uma resposta para o aluno ao concluir a solicitação.');
  }
  const agora = agoraISO();
  await emTransacao(async (db) => {
    await db.runAsync(
      'INSERT INTO solicitacao_andamentos (solicitacao_id, autor_id, status, mensagem, criado_em) VALUES (?, ?, ?, ?, ?)',
      solicitacaoId, autorId, status, mensagem.trim(), agora
    );
    await db.runAsync(
      'UPDATE solicitacoes SET status = ?, atualizado_em = ? WHERE id = ?',
      status, agora, solicitacaoId
    );
  });
}

// ---------------------------------------------------------------------------
// R11 – Processos de TCC
// ---------------------------------------------------------------------------

const SQL_TCC = `
  SELECT t.*, a.nome AS aluno, a.ra, o.nome AS orientador,
         (SELECT COUNT(*) FROM tcc_entregas e WHERE e.tcc_id = t.id) AS entregas,
         (SELECT COUNT(*) FROM tcc_entregas e WHERE e.tcc_id = t.id AND e.parecer IS NULL) AS sem_parecer
  FROM tccs t
  JOIN usuarios a ON a.id = t.aluno_id
  JOIN usuarios o ON o.id = t.orientador_id
`;

// O TCC "vigente" do aluno é o mais recente que não foi recusado.
export function buscarTccDoAluno(alunoId) {
  return consultarUm(
    `${SQL_TCC} WHERE t.aluno_id = ? ORDER BY (t.etapa = 'recusada'), t.criado_em DESC LIMIT 1`,
    alunoId
  );
}

export function buscarTcc(id) {
  return consultarUm(`${SQL_TCC} WHERE t.id = ?`, id);
}

export function listarTccs({ orientadorId, etapa } = {}) {
  const filtros = [];
  const parametros = [];
  if (orientadorId) {
    filtros.push('t.orientador_id = ?');
    parametros.push(orientadorId);
  }
  if (etapa) {
    filtros.push('t.etapa = ?');
    parametros.push(etapa);
  }
  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
  return consultar(`${SQL_TCC} ${where} ORDER BY t.atualizado_em DESC`, ...parametros);
}

export function listarEntregas(tccId) {
  return consultar('SELECT * FROM tcc_entregas WHERE tcc_id = ? ORDER BY criado_em DESC', tccId);
}

export async function enviarPropostaTcc({ alunoId, orientadorId, titulo, resumo }) {
  if (!orientadorId) throw new Error('Escolha um orientador.');
  if (titulo.trim().length < 10) throw new Error('Informe um título com pelo menos 10 caracteres.');
  if (resumo.trim().length < 30) throw new Error('O resumo precisa ter pelo menos 30 caracteres.');
  const ativo = await consultarUm(
    "SELECT id FROM tccs WHERE aluno_id = ? AND etapa NOT IN ('recusada')",
    alunoId
  );
  if (ativo) throw new Error('Você já tem um TCC em andamento.');
  const agora = agoraISO();
  await executar(
    `INSERT INTO tccs (aluno_id, orientador_id, titulo, resumo, etapa, criado_em, atualizado_em)
     VALUES (?, ?, ?, ?, 'proposta', ?, ?)`,
    alunoId, orientadorId, titulo.trim(), resumo.trim(), agora, agora
  );
}

export async function responderPropostaTcc(tccId, aceita, observacao) {
  if (!aceita && !observacao.trim()) throw new Error('Explique ao aluno o motivo da recusa.');
  await executar(
    'UPDATE tccs SET etapa = ?, observacao = ?, atualizado_em = ? WHERE id = ?',
    aceita ? 'em_desenvolvimento' : 'recusada',
    observacao.trim(),
    agoraISO(),
    tccId
  );
}

export async function enviarEntregaTcc({ tccId, titulo, descricao, arquivoUri, arquivoNome }) {
  if (!titulo.trim()) throw new Error('Informe o título da entrega.');
  await executar(
    'INSERT INTO tcc_entregas (tcc_id, titulo, descricao, arquivo_uri, arquivo_nome, criado_em) VALUES (?, ?, ?, ?, ?, ?)',
    tccId, titulo.trim(), descricao.trim(), arquivoUri ?? null, arquivoNome ?? null, agoraISO()
  );
  await executar('UPDATE tccs SET atualizado_em = ? WHERE id = ?', agoraISO(), tccId);
}

export async function registrarParecer(entregaId, parecer) {
  if (!parecer.trim()) throw new Error('Escreva o parecer.');
  await executar(
    'UPDATE tcc_entregas SET parecer = ?, parecer_em = ? WHERE id = ?',
    parecer.trim(),
    agoraISO(),
    entregaId
  );
}

export async function agendarDefesa(tccId, { data, hora, local, banca }) {
  if (!data) throw new Error('Informe uma data válida.');
  if (!hora) throw new Error('Informe um horário válido.');
  if (!local.trim()) throw new Error('Informe o local da defesa.');
  if (!banca.trim()) throw new Error('Informe os membros da banca.');
  await executar(
    "UPDATE tccs SET etapa = 'defesa_agendada', data_defesa = ?, hora_defesa = ?, local_defesa = ?, banca = ?, atualizado_em = ? WHERE id = ?",
    data, hora, local.trim(), banca.trim(), agoraISO(), tccId
  );
}

export async function concluirTcc(tccId, notaTexto, observacao) {
  const { valor, erro } = lerNota(notaTexto);
  if (erro || valor === null) throw new Error(erro || 'Informe a nota final.');
  await executar(
    "UPDATE tccs SET etapa = 'concluido', nota_final = ?, observacao = ?, atualizado_em = ? WHERE id = ?",
    valor, observacao.trim(), agoraISO(), tccId
  );
}
