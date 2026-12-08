// Rótulos e cores dos status usados nas listas e badges.

export const PAPEIS = {
  aluno: 'Aluno',
  professor: 'Professor',
  coordenador: 'Coordenador de curso',
  secretaria: 'Secretaria acadêmica',
};

// tom: success | danger | warning | info | neutral
export const STATUS = {
  // Ofertas
  pendente: { rotulo: 'Pendente', tom: 'warning' },
  aprovada: { rotulo: 'Aprovada', tom: 'success' },
  rejeitada: { rotulo: 'Rejeitada', tom: 'danger' },
  // Matrículas
  matriculado: { rotulo: 'Matriculado', tom: 'info' },
  cursando: { rotulo: 'Cursando', tom: 'info' },
  aprovado: { rotulo: 'Aprovado', tom: 'success' },
  reprovado: { rotulo: 'Reprovado', tom: 'danger' },
  reprovado_falta: { rotulo: 'Reprov. por falta', tom: 'danger' },
  // Documentos
  emitido: { rotulo: 'Emitido', tom: 'success' },
  indeferido: { rotulo: 'Indeferido', tom: 'danger' },
  // Solicitações
  aberta: { rotulo: 'Aberta', tom: 'warning' },
  em_analise: { rotulo: 'Em análise', tom: 'info' },
  deferida: { rotulo: 'Deferida', tom: 'success' },
  indeferida: { rotulo: 'Indeferida', tom: 'danger' },
  // TCC
  proposta: { rotulo: 'Proposta enviada', tom: 'warning' },
  recusada: { rotulo: 'Proposta recusada', tom: 'danger' },
  em_desenvolvimento: { rotulo: 'Em desenvolvimento', tom: 'info' },
  defesa_agendada: { rotulo: 'Defesa agendada', tom: 'warning' },
  concluido: { rotulo: 'Concluído', tom: 'success' },
};

export function infoStatus(status) {
  return STATUS[status] || { rotulo: status, tom: 'neutral' };
}

export const TIPOS_DOCUMENTO = [
  {
    valor: 'declaracao_matricula',
    rotulo: 'Declaração de matrícula',
    descricao: 'Comprova o vínculo e as disciplinas do semestre atual.',
  },
  {
    valor: 'historico_escolar',
    rotulo: 'Histórico escolar oficial',
    descricao: 'Todas as disciplinas cursadas, médias e coeficiente.',
  },
  {
    valor: 'atestado_frequencia',
    rotulo: 'Atestado de frequência',
    descricao: 'Frequência atual em cada disciplina do semestre.',
  },
];

export function rotuloDocumento(tipo) {
  return TIPOS_DOCUMENTO.find((d) => d.valor === tipo)?.rotulo || tipo;
}

export const TIPOS_SOLICITACAO = [
  { valor: 'revisao_nota', rotulo: 'Revisão de nota' },
  { valor: 'justificativa_falta', rotulo: 'Justificativa de falta' },
  { valor: 'aproveitamento', rotulo: 'Aproveitamento de estudos' },
  { valor: 'trancamento', rotulo: 'Trancamento de matrícula' },
  { valor: 'outro', rotulo: 'Outro assunto' },
];

export function rotuloSolicitacao(tipo) {
  return TIPOS_SOLICITACAO.find((s) => s.valor === tipo)?.rotulo || tipo;
}

export const TIPOS_EVENTO = [
  { valor: 'matricula', rotulo: 'Matrícula', cor: '#2563EB', icone: 'create-outline' },
  { valor: 'aulas', rotulo: 'Aulas', cor: '#16A34A', icone: 'school-outline' },
  { valor: 'provas', rotulo: 'Provas', cor: '#DC2626', icone: 'document-text-outline' },
  { valor: 'prazo', rotulo: 'Prazo', cor: '#D97706', icone: 'alarm-outline' },
  { valor: 'feriado', rotulo: 'Feriado/recesso', cor: '#7C3AED', icone: 'sunny-outline' },
  { valor: 'outro', rotulo: 'Outro', cor: '#6B7280', icone: 'ellipse-outline' },
];

export function infoEvento(tipo) {
  return TIPOS_EVENTO.find((e) => e.valor === tipo) || TIPOS_EVENTO[TIPOS_EVENTO.length - 1];
}

export const ETAPAS_TCC = ['proposta', 'em_desenvolvimento', 'defesa_agendada', 'concluido'];
