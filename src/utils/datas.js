// Funções de data usadas no app inteiro.
// No banco as datas ficam como texto ISO ("AAAA-MM-DD"), que ordena certo no SQLite.

export const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DIAS_SEMANA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function pad(numero) {
  return String(numero).padStart(2, '0');
}

// Converte um Date para "AAAA-MM-DD" usando o fuso do aparelho (e não UTC).
export function paraISO(data) {
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

// Converte "AAAA-MM-DD" para Date ao meio-dia (evita pular de dia por causa de fuso).
export function deISO(iso) {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12);
}

export function hojeISO() {
  return paraISO(new Date());
}

export function agoraISO() {
  return new Date().toISOString();
}

export function somarDias(iso, dias) {
  const data = deISO(iso);
  data.setDate(data.getDate() + dias);
  return paraISO(data);
}

export function diferencaEmDias(isoInicio, isoFim) {
  return Math.round((deISO(isoFim) - deISO(isoInicio)) / 86400000);
}

// "2026-12-03" -> "03/12/2026"
export function formatarData(iso) {
  if (!iso) return '—';
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

// Data e hora de um ISO completo (criado_em etc.).
export function formatarDataHora(isoCompleto) {
  if (!isoCompleto) return '—';
  const data = new Date(isoCompleto);
  return `${pad(data.getDate())}/${pad(data.getMonth() + 1)}/${data.getFullYear()} ${pad(
    data.getHours()
  )}:${pad(data.getMinutes())}`;
}

// "03/12/2026" -> "2026-12-03" (ou null se a data for inválida).
export function dataBRparaISO(texto) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((texto || '').trim());
  if (!match) return null;
  const [, dia, mes, ano] = match.map(Number);
  const data = new Date(ano, mes - 1, dia, 12);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return null;
  }
  return paraISO(data);
}

// Máscara simples para o campo de data: só números e barras automáticas.
export function mascararData(texto) {
  const digitos = texto.replace(/\D/g, '').slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

export function mascararHora(texto) {
  const digitos = texto.replace(/\D/g, '').slice(0, 4);
  if (digitos.length <= 2) return digitos;
  return `${digitos.slice(0, 2)}:${digitos.slice(2)}`;
}

export function horaValida(texto) {
  const match = /^(\d{2}):(\d{2})$/.exec(texto || '');
  if (!match) return false;
  return Number(match[1]) < 24 && Number(match[2]) < 60;
}

export function descreverHorario(oferta) {
  if (!oferta) return '';
  return `${DIAS_SEMANA_CURTO[oferta.dia_semana]} ${oferta.hora_inicio}–${oferta.hora_fim}`;
}

export function descreverPeriodo(inicio, fim) {
  if (!fim || fim === inicio) return formatarData(inicio);
  return `${formatarData(inicio)} a ${formatarData(fim)}`;
}
