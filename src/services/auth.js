import AsyncStorage from '@react-native-async-storage/async-storage';

import { consultar, consultarUm, executar } from '../database/db';
import { gerarHashSenha } from './senha';

const CHAVE_SESSAO = '@unigestao:sessao';

const CAMPOS_USUARIO = `u.id, u.nome, u.email, u.papel, u.ra, u.curso_id, c.nome AS curso`;

export async function buscarUsuario(id) {
  return consultarUm(
    `SELECT ${CAMPOS_USUARIO} FROM usuarios u LEFT JOIN cursos c ON c.id = u.curso_id WHERE u.id = ?`,
    id
  );
}

// Autentica pelo e-mail e senha. Lança erro com mensagem amigável se falhar.
export async function entrar(email, senha) {
  const emailLimpo = email.trim().toLowerCase();
  if (!emailLimpo || !senha) {
    throw new Error('Informe e-mail e senha.');
  }
  const hash = await gerarHashSenha(senha);
  const usuario = await consultarUm(
    `SELECT ${CAMPOS_USUARIO}, u.senha_hash FROM usuarios u
     LEFT JOIN cursos c ON c.id = u.curso_id WHERE lower(u.email) = ?`,
    emailLimpo
  );
  if (!usuario || usuario.senha_hash !== hash) {
    throw new Error('E-mail ou senha incorretos.');
  }
  delete usuario.senha_hash;
  await AsyncStorage.setItem(CHAVE_SESSAO, String(usuario.id));
  return usuario;
}

export async function cadastrarAluno({ nome, email, senha }) {
  const emailLimpo = email.trim().toLowerCase();
  if (nome.trim().length < 3) throw new Error('Informe o nome completo.');
  if (!/^\S+@\S+\.\S+$/.test(emailLimpo)) throw new Error('E-mail inválido.');
  if (senha.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');

  const existente = await consultarUm('SELECT id FROM usuarios WHERE lower(email) = ?', emailLimpo);
  if (existente) throw new Error('Já existe uma conta com este e-mail.');

  const curso = await consultarUm('SELECT id FROM cursos ORDER BY id LIMIT 1');
  const total = await consultarUm("SELECT COUNT(*) AS n FROM usuarios WHERE papel = 'aluno'");
  const ra = `a26${String(9000 + total.n).padStart(5, '0')}`;
  const hash = await gerarHashSenha(senha);
  const r = await executar(
    `INSERT INTO usuarios (nome, email, senha_hash, papel, ra, curso_id, criado_em)
     VALUES (?, ?, ?, 'aluno', ?, ?, ?)`,
    nome.trim(),
    emailLimpo,
    hash,
    ra,
    curso?.id ?? null,
    new Date().toISOString()
  );
  await AsyncStorage.setItem(CHAVE_SESSAO, String(r.lastInsertRowId));
  return buscarUsuario(r.lastInsertRowId);
}

export async function alterarSenha(usuarioId, senhaAtual, novaSenha) {
  if (novaSenha.length < 6) throw new Error('A nova senha precisa ter pelo menos 6 caracteres.');
  const usuario = await consultarUm('SELECT senha_hash FROM usuarios WHERE id = ?', usuarioId);
  if (usuario?.senha_hash !== (await gerarHashSenha(senhaAtual))) {
    throw new Error('Senha atual incorreta.');
  }
  await executar('UPDATE usuarios SET senha_hash = ? WHERE id = ?', await gerarHashSenha(novaSenha), usuarioId);
}

export async function restaurarSessao() {
  const id = await AsyncStorage.getItem(CHAVE_SESSAO);
  if (!id) return null;
  return buscarUsuario(Number(id));
}

export async function sair() {
  await AsyncStorage.removeItem(CHAVE_SESSAO);
}

export function listarProfessores() {
  return consultar(
    "SELECT id, nome, email FROM usuarios WHERE papel IN ('professor', 'coordenador') ORDER BY nome"
  );
}

export function listarAlunos(busca = '') {
  const termo = `%${busca.trim().toLowerCase()}%`;
  return consultar(
    `SELECT id, nome, email, ra FROM usuarios
     WHERE papel = 'aluno' AND (lower(nome) LIKE ? OR lower(ra) LIKE ?)
     ORDER BY nome`,
    termo,
    termo
  );
}
