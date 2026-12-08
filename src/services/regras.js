// Regras de negócio acadêmicas.
// Este arquivo não importa nada do React Native de propósito: são funções puras,
// fáceis de testar e reaproveitadas pelas telas e pelos relatórios.

export const MEDIA_APROVACAO = 6;
export const FREQUENCIA_MINIMA = 75;

function arredondar(valor, casas = 1) {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

function notasLancadas(notas) {
  return notas.filter((nota) => nota !== null && nota !== undefined && nota !== '');
}

// Média com as notas que já foram lançadas (usada durante o semestre).
export function calcularMediaParcial(nota1, nota2, nota3) {
  const lancadas = notasLancadas([nota1, nota2, nota3]).map(Number);
  if (lancadas.length === 0) return null;
  return arredondar(lancadas.reduce((soma, nota) => soma + nota, 0) / lancadas.length);
}

// Média final: P1, P2 e Trabalho têm o mesmo peso; nota em branco conta como zero.
export function calcularMediaFinal(nota1, nota2, nota3) {
  const notas = [nota1, nota2, nota3].map((nota) =>
    nota === null || nota === undefined || nota === '' ? 0 : Number(nota)
  );
  return arredondar((notas[0] + notas[1] + notas[2]) / 3);
}

// Percentual de presença. Sem aulas lançadas ainda, retorna null.
export function calcularFrequencia(presencas, totalAulas) {
  if (!totalAulas) return null;
  return arredondar((presencas / totalAulas) * 100);
}

// Situação final ao encerrar a turma. Frequência tem prioridade (reprovação por falta).
export function situacaoFinal(media, frequencia) {
  if (frequencia !== null && frequencia !== undefined && frequencia < FREQUENCIA_MINIMA) {
    return 'reprovado_falta';
  }
  return media >= MEDIA_APROVACAO ? 'aprovado' : 'reprovado';
}

// Alerta durante o semestre para o aluno acompanhar o desempenho.
export function alertaDesempenho(mediaParcial, frequencia) {
  const alertas = [];
  if (frequencia !== null && frequencia !== undefined && frequencia < FREQUENCIA_MINIMA) {
    alertas.push('frequencia');
  }
  if (mediaParcial !== null && mediaParcial !== undefined && mediaParcial < MEDIA_APROVACAO) {
    alertas.push('nota');
  }
  return alertas;
}

// Duas turmas conflitam se forem no mesmo dia e os intervalos se sobrepõem.
// Comparar "HH:MM" como texto funciona porque o formato tem tamanho fixo.
export function horariosConflitam(a, b) {
  if (Number(a.dia_semana) !== Number(b.dia_semana)) return false;
  return a.hora_inicio < b.hora_fim && b.hora_inicio < a.hora_fim;
}

/**
 * Verifica se o aluno pode se matricular em uma oferta.
 * @param {object} p
 * @param {object} p.oferta - oferta desejada (precisa de disciplina_id, dia_semana, horários, vagas)
 * @param {Array<{id:number,codigo:string,nome:string}>} p.prerequisitos - pré-requisitos da disciplina
 * @param {Set<number>} p.disciplinasAprovadas - ids de disciplinas já aprovadas pelo aluno
 * @param {Set<number>} p.disciplinasCursando - ids de disciplinas que o aluno está cursando agora
 * @param {Array<object>} p.matriculasNoSemestre - ofertas em que o aluno já está matriculado no semestre
 * @param {number} p.vagasOcupadas
 * @param {boolean} p.periodoAberto - se hoje está dentro do período de matrícula do calendário
 */
export function verificarMatricula({
  oferta,
  prerequisitos,
  disciplinasAprovadas,
  disciplinasCursando = new Set(),
  matriculasNoSemestre,
  vagasOcupadas,
  periodoAberto,
}) {
  const motivos = [];

  if (!periodoAberto) {
    motivos.push('Fora do período de matrícula definido no calendário acadêmico.');
  }

  if (disciplinasAprovadas.has(oferta.disciplina_id)) {
    motivos.push('Você já foi aprovado nesta disciplina.');
  } else if (disciplinasCursando.has(oferta.disciplina_id)) {
    motivos.push('Você está cursando esta disciplina no semestre atual.');
  }

  const pendentes = prerequisitos.filter((pre) => !disciplinasAprovadas.has(pre.id));
  pendentes.forEach((pre) => {
    const cursando = disciplinasCursando.has(pre.id) ? ' (em curso, ainda sem aprovação)' : '';
    motivos.push(`Pré-requisito pendente: ${pre.codigo} – ${pre.nome}${cursando}.`);
  });

  const mesmaDisciplina = matriculasNoSemestre.find(
    (outra) => outra.disciplina_id === oferta.disciplina_id && outra.id !== oferta.id
  );
  if (mesmaDisciplina) {
    motivos.push('Você já está matriculado em outra turma desta disciplina.');
  }

  const conflito = matriculasNoSemestre.find(
    (outra) => outra.id !== oferta.id && horariosConflitam(outra, oferta)
  );
  if (conflito) {
    motivos.push(`Choque de horário com ${conflito.codigo} – ${conflito.nome}.`);
  }

  if (vagasOcupadas >= oferta.vagas) {
    motivos.push('Turma lotada: não há vagas disponíveis.');
  }

  return { pode: motivos.length === 0, motivos, prerequisitosPendentes: pendentes };
}

// Coeficiente de rendimento: média das médias finais ponderada pela carga horária.
// Considera apenas disciplinas concluídas (aprovado/reprovado/reprovado por falta).
export function calcularCR(matriculas) {
  const concluidas = matriculas.filter(
    (m) =>
      ['aprovado', 'reprovado', 'reprovado_falta'].includes(m.status) &&
      m.media_final !== null &&
      m.media_final !== undefined
  );
  const pesoTotal = concluidas.reduce((soma, m) => soma + m.carga_horaria, 0);
  if (pesoTotal === 0) return null;
  const somaPonderada = concluidas.reduce((soma, m) => soma + m.media_final * m.carga_horaria, 0);
  return arredondar(somaPonderada / pesoTotal, 2);
}

// Converte o texto digitado em nota (aceita vírgula). Retorna { valor, erro }.
export function lerNota(texto) {
  const limpo = String(texto ?? '').trim().replace(',', '.');
  if (limpo === '') return { valor: null, erro: null };
  const numero = Number(limpo);
  if (Number.isNaN(numero)) return { valor: null, erro: 'Nota inválida' };
  if (numero < 0 || numero > 10) return { valor: null, erro: 'A nota deve estar entre 0 e 10' };
  return { valor: arredondar(numero, 2), erro: null };
}

/**
 * Impede ciclos de pré-requisito (ex.: A exige B e B exige A).
 * @param {Array<{disciplina_id:number, prerequisito_id:number}>} relacoes - todas as relações atuais
 * @param {number} disciplinaId - disciplina sendo editada
 * @param {number[]} novosPrerequisitos - ids escolhidos para ela
 * @returns {number|null} id do pré-requisito que criaria ciclo, ou null se estiver tudo certo
 */
export function encontrarCicloPrerequisito(relacoes, disciplinaId, novosPrerequisitos) {
  const grafo = new Map();
  relacoes
    .filter((r) => r.disciplina_id !== disciplinaId)
    .forEach((r) => {
      if (!grafo.has(r.disciplina_id)) grafo.set(r.disciplina_id, []);
      grafo.get(r.disciplina_id).push(r.prerequisito_id);
    });
  grafo.set(disciplinaId, [...novosPrerequisitos]);

  // Se, partindo de um pré-requisito, chegamos de volta à disciplina, há ciclo.
  for (const inicio of novosPrerequisitos) {
    const visitados = new Set();
    const pilha = [inicio];
    while (pilha.length) {
      const atual = pilha.pop();
      if (atual === disciplinaId) return inicio;
      if (visitados.has(atual)) continue;
      visitados.add(atual);
      (grafo.get(atual) || []).forEach((proximo) => pilha.push(proximo));
    }
  }
  return null;
}

// Verifica se hoje está dentro de algum evento de matrícula do semestre informado.
export function periodoMatriculaAberto(eventos, semestre, hoje) {
  return eventos.some(
    (evento) =>
      evento.tipo === 'matricula' &&
      evento.semestre === semestre &&
      evento.data_inicio <= hoje &&
      (evento.data_fim || evento.data_inicio) >= hoje
  );
}

// Junta números de uma lista ignorando nulos; devolve a média ou null.
export function mediaDe(valores) {
  const validos = valores.filter((v) => v !== null && v !== undefined);
  if (validos.length === 0) return null;
  return arredondar(validos.reduce((soma, v) => soma + v, 0) / validos.length);
}
