import * as Crypto from 'expo-crypto';

// A senha nunca é guardada em texto puro: salvamos só o hash SHA-256 com um "sal" fixo do app.
const SAL = 'unigestao::';

export function gerarHashSenha(senha) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, SAL + senha);
}

// Código curto para validar documentos emitidos (ex.: "A3F9-12BC").
export async function gerarCodigoVerificacao(base) {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${base}-${Date.now()}-${Math.random()}`
  );
  return `${hash.slice(0, 4)}-${hash.slice(4, 8)}-${hash.slice(8, 12)}`.toUpperCase();
}
