import * as SQLite from 'expo-sqlite';

import { popularBanco } from './seed';

// Abre o banco uma única vez e reaproveita a mesma conexão no app inteiro.
let bancoPromise = null;

const TABELAS = [
  'presencas',
  'aulas',
  'materiais',
  'matriculas',
  'ofertas',
  'prerequisitos',
  'disciplinas',
  'documentos',
  'solicitacao_andamentos',
  'solicitacoes',
  'tcc_entregas',
  'tccs',
  'eventos',
  'usuarios',
  'cursos',
  'config',
];

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS config (
    chave TEXT PRIMARY KEY NOT NULL,
    valor TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cursos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL,
    nome TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    papel TEXT NOT NULL CHECK (papel IN ('aluno', 'professor', 'coordenador', 'secretaria')),
    ra TEXT,
    curso_id INTEGER REFERENCES cursos(id),
    criado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS disciplinas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    curso_id INTEGER NOT NULL REFERENCES cursos(id),
    codigo TEXT NOT NULL UNIQUE,
    nome TEXT NOT NULL,
    carga_horaria INTEGER NOT NULL,
    periodo INTEGER NOT NULL,
    ementa TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS prerequisitos (
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
    prerequisito_id INTEGER NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
    PRIMARY KEY (disciplina_id, prerequisito_id)
  );

  CREATE TABLE IF NOT EXISTS ofertas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    professor_id INTEGER NOT NULL REFERENCES usuarios(id),
    semestre TEXT NOT NULL,
    dia_semana INTEGER NOT NULL,
    hora_inicio TEXT NOT NULL,
    hora_fim TEXT NOT NULL,
    sala TEXT NOT NULL DEFAULT '',
    vagas INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendente',
    observacao TEXT NOT NULL DEFAULT '',
    encerrada INTEGER NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS matriculas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id INTEGER NOT NULL REFERENCES usuarios(id),
    oferta_id INTEGER NOT NULL REFERENCES ofertas(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'cursando',
    nota1 REAL,
    nota2 REAL,
    nota3 REAL,
    media_final REAL,
    frequencia_final REAL,
    criado_em TEXT NOT NULL,
    UNIQUE (aluno_id, oferta_id)
  );

  CREATE TABLE IF NOT EXISTS aulas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    oferta_id INTEGER NOT NULL REFERENCES ofertas(id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    conteudo TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS presencas (
    aula_id INTEGER NOT NULL REFERENCES aulas(id) ON DELETE CASCADE,
    matricula_id INTEGER NOT NULL REFERENCES matriculas(id) ON DELETE CASCADE,
    presente INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (aula_id, matricula_id)
  );

  CREATE TABLE IF NOT EXISTS materiais (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    oferta_id INTEGER NOT NULL REFERENCES ofertas(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    tipo TEXT NOT NULL CHECK (tipo IN ('link', 'arquivo')),
    url TEXT NOT NULL,
    nome_arquivo TEXT,
    criado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    tipo TEXT NOT NULL,
    data_inicio TEXT NOT NULL,
    data_fim TEXT,
    semestre TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS documentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id INTEGER NOT NULL REFERENCES usuarios(id),
    tipo TEXT NOT NULL,
    finalidade TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pendente',
    observacao TEXT NOT NULL DEFAULT '',
    codigo_verificacao TEXT,
    emitido_por INTEGER REFERENCES usuarios(id),
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS solicitacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id INTEGER NOT NULL REFERENCES usuarios(id),
    tipo TEXT NOT NULL,
    assunto TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'aberta',
    anexo_uri TEXT,
    anexo_nome TEXT,
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS solicitacao_andamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    solicitacao_id INTEGER NOT NULL REFERENCES solicitacoes(id) ON DELETE CASCADE,
    autor_id INTEGER NOT NULL REFERENCES usuarios(id),
    status TEXT NOT NULL,
    mensagem TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tccs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id INTEGER NOT NULL REFERENCES usuarios(id),
    orientador_id INTEGER NOT NULL REFERENCES usuarios(id),
    titulo TEXT NOT NULL,
    resumo TEXT NOT NULL DEFAULT '',
    etapa TEXT NOT NULL DEFAULT 'proposta',
    data_defesa TEXT,
    hora_defesa TEXT,
    local_defesa TEXT,
    banca TEXT,
    nota_final REAL,
    observacao TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tcc_entregas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tcc_id INTEGER NOT NULL REFERENCES tccs(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    arquivo_uri TEXT,
    arquivo_nome TEXT,
    parecer TEXT,
    parecer_em TEXT,
    criado_em TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_matriculas_aluno ON matriculas (aluno_id);
  CREATE INDEX IF NOT EXISTS idx_matriculas_oferta ON matriculas (oferta_id);
  CREATE INDEX IF NOT EXISTS idx_ofertas_semestre ON ofertas (semestre);
  CREATE INDEX IF NOT EXISTS idx_aulas_oferta ON aulas (oferta_id);
`;

export function getDatabase() {
  if (!bancoPromise) {
    bancoPromise = abrirBanco();
  }
  return bancoPromise;
}

async function abrirBanco() {
  const db = await SQLite.openDatabaseAsync('unigestao.db');
  await db.execAsync(SCHEMA);

  // Primeira execução: cria os dados de demonstração.
  const usuarios = await db.getFirstAsync('SELECT COUNT(*) AS total FROM usuarios');
  if (!usuarios || usuarios.total === 0) {
    await popularBanco(db);
  }
  return db;
}

// Apaga tudo e recria os dados de exemplo (útil para apresentar o trabalho).
export async function restaurarDadosDemonstracao() {
  const db = await getDatabase();
  await db.execAsync('PRAGMA foreign_keys = OFF;');
  for (const tabela of TABELAS) {
    await db.execAsync(`DELETE FROM ${tabela};`);
  }
  await db.execAsync("DELETE FROM sqlite_sequence; PRAGMA foreign_keys = ON;");
  await popularBanco(db);
}

// Atalhos para as consultas mais comuns.
export async function consultar(sql, ...parametros) {
  const db = await getDatabase();
  return db.getAllAsync(sql, ...parametros);
}

export async function consultarUm(sql, ...parametros) {
  const db = await getDatabase();
  return db.getFirstAsync(sql, ...parametros);
}

export async function executar(sql, ...parametros) {
  const db = await getDatabase();
  return db.runAsync(sql, ...parametros);
}

// Executa várias operações como uma transação (tudo ou nada).
export async function emTransacao(tarefa) {
  const db = await getDatabase();
  await db.withTransactionAsync(() => tarefa(db));
}

export async function lerConfig(chave, padrao = null) {
  const linha = await consultarUm('SELECT valor FROM config WHERE chave = ?', chave);
  return linha ? linha.valor : padrao;
}

export async function salvarConfig(chave, valor) {
  await executar(
    'INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor',
    chave,
    String(valor)
  );
}

export async function lerSemestres() {
  const [atual, matricula] = await Promise.all([
    lerConfig('semestre_atual', '2026-2'),
    lerConfig('semestre_matricula', '2027-1'),
  ]);
  return { atual, matricula };
}
