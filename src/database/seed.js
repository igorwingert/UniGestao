// Dados de demonstração. As datas são calculadas a partir de "hoje",
// assim o período de matrícula, as aulas e os prazos sempre fazem sentido na apresentação.
import { gerarHashSenha } from '../services/senha';
import { calcularMediaFinal, situacaoFinal } from '../services/regras';
import { agoraISO, deISO, hojeISO, paraISO, somarDias } from '../utils/datas';

const SENHA_PADRAO = '123456';
const SEMESTRE_ATUAL = '2026-2';
const SEMESTRE_MATRICULA = '2027-1';

// Gerador pseudoaleatório com semente fixa: os dados saem sempre iguais.
function criarAleatorio(semente) {
  let estado = semente;
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const USUARIOS = [
  { chave: 'ana', nome: 'Ana Beatriz Souza', email: 'aluno@unigestao.edu.br', papel: 'aluno', ra: 'a2500001' },
  { chave: 'lucas', nome: 'Lucas Ferreira', email: 'lucas@unigestao.edu.br', papel: 'aluno', ra: 'a2300012' },
  { chave: 'mariana', nome: 'Mariana Costa', email: 'mariana@unigestao.edu.br', papel: 'aluno', ra: 'a2500002' },
  { chave: 'pedro', nome: 'Pedro Henrique Lima', email: 'pedro@unigestao.edu.br', papel: 'aluno', ra: 'a2500003' },
  { chave: 'julia', nome: 'Júlia Martins', email: 'julia@unigestao.edu.br', papel: 'aluno', ra: 'a2500004' },
  { chave: 'rafael', nome: 'Rafael Oliveira', email: 'rafael@unigestao.edu.br', papel: 'aluno', ra: 'a2500005' },
  { chave: 'fernanda', nome: 'Profa. Fernanda Ribeiro', email: 'professor@unigestao.edu.br', papel: 'professor' },
  { chave: 'andre', nome: 'Prof. André Santos', email: 'andre@unigestao.edu.br', papel: 'professor' },
  { chave: 'carlos', nome: 'Prof. Carlos Mendes', email: 'carlos@unigestao.edu.br', papel: 'professor' },
  { chave: 'patricia', nome: 'Profa. Patrícia Nogueira', email: 'coordenador@unigestao.edu.br', papel: 'coordenador' },
  { chave: 'roberto', nome: 'Roberto Silva', email: 'secretaria@unigestao.edu.br', papel: 'secretaria' },
];

const DISCIPLINAS = [
  { codigo: 'CC101', nome: 'Algoritmos e Lógica de Programação', ch: 90, periodo: 1, pre: [],
    ementa: 'Lógica, algoritmos, estruturas de controle, vetores e funções.' },
  { codigo: 'CC102', nome: 'Matemática Discreta', ch: 60, periodo: 1, pre: [],
    ementa: 'Lógica proposicional, conjuntos, relações, indução e combinatória.' },
  { codigo: 'CC103', nome: 'Cálculo I', ch: 90, periodo: 1, pre: [],
    ementa: 'Limites, derivadas e aplicações, integrais simples.' },
  { codigo: 'CC201', nome: 'Estruturas de Dados', ch: 90, periodo: 2, pre: ['CC101'],
    ementa: 'Listas, pilhas, filas, árvores, tabelas hash e análise de complexidade.' },
  { codigo: 'CC202', nome: 'Programação Orientada a Objetos', ch: 60, periodo: 2, pre: ['CC101'],
    ementa: 'Classes, herança, polimorfismo, interfaces e tratamento de exceções.' },
  { codigo: 'CC203', nome: 'Cálculo II', ch: 60, periodo: 2, pre: ['CC103'],
    ementa: 'Técnicas de integração, séries e funções de várias variáveis.' },
  { codigo: 'CC301', nome: 'Banco de Dados', ch: 60, periodo: 3, pre: ['CC201'],
    ementa: 'Modelo relacional, SQL, normalização e transações.' },
  { codigo: 'CC302', nome: 'Engenharia de Software', ch: 60, periodo: 3, pre: ['CC202'],
    ementa: 'Processos de software, requisitos, UML, testes e qualidade.' },
  { codigo: 'CC303', nome: 'Redes de Computadores', ch: 60, periodo: 3, pre: [],
    ementa: 'Modelo TCP/IP, camadas de enlace, rede e transporte.' },
  { codigo: 'CC401', nome: 'Desenvolvimento de Aplicações Móveis', ch: 60, periodo: 4, pre: ['CC202', 'CC301'],
    ementa: 'React Native, navegação, persistência local, APIs e recursos do dispositivo.' },
  { codigo: 'CC402', nome: 'Sistemas Operacionais', ch: 60, periodo: 4, pre: ['CC201'],
    ementa: 'Processos, escalonamento, memória, sistemas de arquivos.' },
  { codigo: 'CC403', nome: 'Compiladores', ch: 60, periodo: 4, pre: ['CC201', 'CC102'],
    ementa: 'Análise léxica, sintática e semântica; geração de código.' },
  { codigo: 'CC501', nome: 'Inteligência Artificial', ch: 60, periodo: 5, pre: ['CC201', 'CC102'],
    ementa: 'Busca, representação de conhecimento e aprendizado de máquina.' },
  { codigo: 'CC601', nome: 'Trabalho de Conclusão de Curso 1', ch: 30, periodo: 6, pre: ['CC302'],
    ementa: 'Elaboração da proposta e do projeto de TCC.' },
];

// [código, professor, semestre, dia, início, fim, sala, vagas, status, alunos]
const OFERTAS = [
  ['CC101', 'fernanda', '2025-2', 1, '19:00', '20:40', 'B-101', 40, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael']],
  ['CC102', 'carlos', '2025-2', 2, '19:00', '20:40', 'B-102', 40, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael']],
  ['CC103', 'carlos', '2025-2', 3, '19:00', '20:40', 'B-103', 40, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael']],
  ['CC201', 'fernanda', '2026-1', 1, '19:00', '20:40', 'B-201', 40, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael', 'lucas']],
  ['CC202', 'andre', '2026-1', 2, '19:00', '20:40', 'B-202', 40, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael', 'lucas']],
  ['CC103', 'carlos', '2026-1', 3, '19:00', '20:40', 'B-103', 40, 'aprovada', ['ana']],
  ['CC302', 'andre', '2026-1', 4, '19:00', '20:40', 'B-204', 40, 'aprovada', ['lucas']],
  // Semestre atual (cursando)
  ['CC301', 'fernanda', SEMESTRE_ATUAL, 1, '19:00', '20:40', 'Lab 3', 35, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael', 'lucas']],
  ['CC302', 'andre', SEMESTRE_ATUAL, 2, '19:00', '20:40', 'B-204', 40, 'aprovada', ['ana', 'mariana', 'pedro', 'julia', 'rafael']],
  ['CC203', 'carlos', SEMESTRE_ATUAL, 3, '19:00', '20:40', 'B-103', 40, 'aprovada', ['ana', 'mariana', 'julia']],
  ['CC303', 'carlos', SEMESTRE_ATUAL, 4, '19:00', '20:40', 'Lab 1', 30, 'aprovada', ['ana', 'pedro', 'rafael', 'lucas']],
  // Próximo semestre (período de matrícula)
  ['CC402', 'fernanda', SEMESTRE_MATRICULA, 1, '19:00', '20:40', 'B-201', 30, 'aprovada', ['lucas']],
  ['CC501', 'andre', SEMESTRE_MATRICULA, 2, '19:00', '20:40', 'Lab 2', 3, 'aprovada', ['mariana', 'pedro', 'julia']],
  ['CC401', 'fernanda', SEMESTRE_MATRICULA, 3, '19:00', '20:40', 'Lab 3', 30, 'aprovada', []],
  ['CC601', 'andre', SEMESTRE_MATRICULA, 4, '19:00', '20:40', 'B-204', 20, 'aprovada', ['lucas']],
  ['CC303', 'carlos', SEMESTRE_MATRICULA, 5, '19:00', '20:40', 'Lab 1', 30, 'aprovada', []],
  ['CC403', 'andre', SEMESTRE_MATRICULA, 1, '20:50', '22:30', 'B-202', 30, 'pendente', []],
  ['CC203', 'carlos', SEMESTRE_MATRICULA, 1, '19:30', '21:10', 'B-103', 40, 'pendente', []],
];

// Resultados fixos da aluna principal (o resto é sorteado).
const HISTORICO_ANA = {
  'CC101@2025-2': [8.5, 9.0, 8.0, 95],
  'CC102@2025-2': [7.0, 6.5, 7.5, 90],
  'CC103@2025-2': [4.0, 3.5, 5.0, 85],
  'CC201@2026-1': [7.5, 8.0, 8.0, 92],
  'CC202@2026-1': [9.0, 9.5, 8.5, 100],
  'CC103@2026-1': [6.0, 7.0, 6.5, 88],
};

// Data da aula mais recente (antes de hoje) que caiu no dia da semana da oferta.
function datasDeAulas(diaSemana, quantidade) {
  const hoje = deISO(hojeISO());
  const data = new Date(hoje);
  data.setDate(data.getDate() - 1);
  while (data.getDay() !== diaSemana) {
    data.setDate(data.getDate() - 1);
  }
  const datas = [];
  for (let i = 0; i < quantidade; i += 1) {
    datas.unshift(paraISO(data));
    data.setDate(data.getDate() - 7);
  }
  return datas;
}

export async function popularBanco(db) {
  const sorteio = criarAleatorio(2026);
  const nota = (base, variacao) =>
    Math.max(0, Math.min(10, Math.round((base + (sorteio() * 2 - 1) * variacao) * 2) / 2));
  const agora = agoraISO();
  const hoje = hojeISO();
  const senhaHash = await gerarHashSenha(SENHA_PADRAO);

  await db.withTransactionAsync(async () => {
    await db.runAsync("INSERT INTO config (chave, valor) VALUES ('semestre_atual', ?)", SEMESTRE_ATUAL);
    await db.runAsync("INSERT INTO config (chave, valor) VALUES ('semestre_matricula', ?)", SEMESTRE_MATRICULA);

    const curso = await db.runAsync(
      "INSERT INTO cursos (codigo, nome) VALUES ('BCC', 'Bacharelado em Ciência da Computação')"
    );
    const cursoId = curso.lastInsertRowId;

    // Usuários
    const usuarios = {};
    for (const u of USUARIOS) {
      const r = await db.runAsync(
        'INSERT INTO usuarios (nome, email, senha_hash, papel, ra, curso_id, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)',
        u.nome, u.email, senhaHash, u.papel, u.ra ?? null, cursoId, agora
      );
      usuarios[u.chave] = r.lastInsertRowId;
    }

    // Disciplinas e pré-requisitos
    const disciplinas = {};
    for (const d of DISCIPLINAS) {
      const r = await db.runAsync(
        'INSERT INTO disciplinas (curso_id, codigo, nome, carga_horaria, periodo, ementa) VALUES (?, ?, ?, ?, ?, ?)',
        cursoId, d.codigo, d.nome, d.ch, d.periodo, d.ementa
      );
      disciplinas[d.codigo] = r.lastInsertRowId;
    }
    for (const d of DISCIPLINAS) {
      for (const pre of d.pre) {
        await db.runAsync(
          'INSERT INTO prerequisitos (disciplina_id, prerequisito_id) VALUES (?, ?)',
          disciplinas[d.codigo], disciplinas[pre]
        );
      }
    }

    // Ofertas, matrículas, aulas e presenças
    for (const [codigo, prof, semestre, dia, inicio, fim, sala, vagas, status, alunos] of OFERTAS) {
      const atual = semestre === SEMESTRE_ATUAL;
      const passado = semestre < SEMESTRE_ATUAL;
      const observacao = status === 'pendente' ? '' : 'Oferta aprovada pela coordenação.';
      const oferta = await db.runAsync(
        `INSERT INTO ofertas (disciplina_id, professor_id, semestre, dia_semana, hora_inicio, hora_fim,
           sala, vagas, status, observacao, encerrada, criado_em)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        disciplinas[codigo], usuarios[prof], semestre, dia, inicio, fim, sala, vagas, status,
        observacao, passado ? 1 : 0, agora
      );
      const ofertaId = oferta.lastInsertRowId;

      const matriculas = [];
      for (const aluno of alunos) {
        let n1 = null;
        let n2 = null;
        let n3 = null;
        let media = null;
        let freq = null;
        let situacao = 'cursando';

        if (passado) {
          const fixo = aluno === 'ana' ? HISTORICO_ANA[`${codigo}@${semestre}`] : null;
          if (fixo) {
            [n1, n2, n3, freq] = fixo;
          } else {
            const base = aluno === 'rafael' ? 5.8 : 7.2;
            n1 = nota(base, 2);
            n2 = nota(base, 2);
            n3 = nota(base + 0.5, 1.5);
            freq = Math.round(78 + sorteio() * 22);
          }
          media = calcularMediaFinal(n1, n2, n3);
          situacao = situacaoFinal(media, freq);
        } else if (atual) {
          const base = aluno === 'ana' ? 7.8 : aluno === 'rafael' ? 5.2 : 7;
          n1 = nota(base, 2);
          // Nas turmas de BD e ES a P2 já foi lançada.
          n2 = ['CC301', 'CC302'].includes(codigo) ? nota(base, 2) : null;
        }

        const r = await db.runAsync(
          `INSERT INTO matriculas (aluno_id, oferta_id, status, nota1, nota2, nota3, media_final, frequencia_final, criado_em)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          usuarios[aluno], ofertaId, situacao, n1, n2, n3, media, freq, agora
        );
        matriculas.push({ id: r.lastInsertRowId, aluno });
      }

      // Diário de classe do semestre atual: 10 aulas já ministradas.
      if (atual) {
        const conteudos = [
          'Apresentação da disciplina e plano de ensino',
          'Conceitos fundamentais',
          'Aula expositiva e exercícios',
          'Atividade prática em laboratório',
          'Estudo de caso',
          'Revisão para a P1',
          'Avaliação P1',
          'Correção da P1 e novos conteúdos',
          'Aula prática orientada',
          'Desenvolvimento do trabalho final',
        ];
        const datas = datasDeAulas(dia, conteudos.length);
        for (let i = 0; i < datas.length; i += 1) {
          const aula = await db.runAsync(
            'INSERT INTO aulas (oferta_id, data, conteudo) VALUES (?, ?, ?)',
            ofertaId, datas[i], conteudos[i]
          );
          for (const m of matriculas) {
            const chancePresenca = m.aluno === 'rafael' ? 0.6 : m.aluno === 'ana' ? 0.95 : 0.88;
            await db.runAsync(
              'INSERT INTO presencas (aula_id, matricula_id, presente) VALUES (?, ?, ?)',
              aula.lastInsertRowId, m.id, sorteio() < chancePresenca ? 1 : 0
            );
          }
        }

        await db.runAsync(
          `INSERT INTO materiais (oferta_id, titulo, descricao, tipo, url, criado_em) VALUES (?, ?, ?, 'link', ?, ?)`,
          ofertaId, 'Plano de ensino e bibliografia', 'Cronograma, critérios de avaliação e livros de referência.',
          'https://www.utfpr.edu.br', agora
        );
        if (codigo === 'CC301') {
          await db.runAsync(
            `INSERT INTO materiais (oferta_id, titulo, descricao, tipo, url, criado_em) VALUES (?, ?, ?, 'link', ?, ?)`,
            ofertaId, 'Documentação do SQLite', 'Referência da linguagem SQL usada nas aulas práticas.',
            'https://www.sqlite.org/lang.html', agora
          );
        }
      }
    }

    // Calendário acadêmico (relativo a hoje)
    const anoAtual = Number(hoje.slice(0, 4));
    const eventos = [
      ['Início das aulas', 'Início do semestre letivo.', 'aulas', somarDias(hoje, -95), null, SEMESTRE_ATUAL],
      ['Semana de provas finais', 'Aplicação das avaliações P2 e exames.', 'provas', somarDias(hoje, 4), somarDias(hoje, 8), SEMESTRE_ATUAL],
      ['Prazo final para lançamento de notas', 'Professores devem consolidar as turmas.', 'prazo', somarDias(hoje, 12), null, SEMESTRE_ATUAL],
      ['Encerramento do semestre', 'Último dia letivo.', 'aulas', somarDias(hoje, 13), null, SEMESTRE_ATUAL],
      ['Entrega da versão final do TCC', 'Envio do texto final ao orientador pelo app.', 'prazo', somarDias(hoje, 18), null, SEMESTRE_ATUAL],
      ['Recesso de fim de ano', 'Sem atividades acadêmicas.', 'feriado', `${anoAtual}-12-24`, `${anoAtual + 1}-01-01`, SEMESTRE_ATUAL],
      ['Período de matrícula', 'Matrícula em disciplinas pelo aplicativo.', 'matricula', somarDias(hoje, -2), somarDias(hoje, 12), SEMESTRE_MATRICULA],
      ['Ajuste de matrícula', 'Inclusão e exclusão de disciplinas.', 'matricula', somarDias(hoje, 75), somarDias(hoje, 79), SEMESTRE_MATRICULA],
      ['Início das aulas', 'Início do semestre letivo.', 'aulas', somarDias(hoje, 75), null, SEMESTRE_MATRICULA],
    ];
    for (const [titulo, descricao, tipo, inicio, fim, semestre] of eventos) {
      await db.runAsync(
        'INSERT INTO eventos (titulo, descricao, tipo, data_inicio, data_fim, semestre) VALUES (?, ?, ?, ?, ?, ?)',
        titulo, descricao, tipo, inicio, fim, semestre
      );
    }

    // Documentos
    const ontem = new Date(Date.now() - 86400000).toISOString();
    await db.runAsync(
      `INSERT INTO documentos (aluno_id, tipo, finalidade, status, codigo_verificacao, emitido_por, criado_em, atualizado_em)
       VALUES (?, 'declaracao_matricula', 'Estágio', 'emitido', 'A1B2-C3D4-E5F6', ?, ?, ?)`,
      usuarios.ana, usuarios.roberto, ontem, ontem
    );
    await db.runAsync(
      `INSERT INTO documentos (aluno_id, tipo, finalidade, status, criado_em, atualizado_em)
       VALUES (?, 'atestado_frequencia', 'Comprovação para bolsa', 'pendente', ?, ?)`,
      usuarios.ana, agora, agora
    );
    await db.runAsync(
      `INSERT INTO documentos (aluno_id, tipo, finalidade, status, criado_em, atualizado_em)
       VALUES (?, 'historico_escolar', 'Processo seletivo de intercâmbio', 'pendente', ?, ?)`,
      usuarios.pedro, agora, agora
    );

    // Solicitações administrativas
    const sol1 = await db.runAsync(
      `INSERT INTO solicitacoes (aluno_id, tipo, assunto, descricao, status, criado_em, atualizado_em)
       VALUES (?, 'revisao_nota', 'Revisão da P1 de Cálculo II', ?, 'em_analise', ?, ?)`,
      usuarios.ana, 'Gostaria de solicitar a revisão da questão 3 da P1, pois acredito que a resolução está correta.',
      ontem, agora
    );
    await db.runAsync(
      `INSERT INTO solicitacao_andamentos (solicitacao_id, autor_id, status, mensagem, criado_em) VALUES (?, ?, 'aberta', 'Solicitação registrada.', ?)`,
      sol1.lastInsertRowId, usuarios.ana, ontem
    );
    await db.runAsync(
      `INSERT INTO solicitacao_andamentos (solicitacao_id, autor_id, status, mensagem, criado_em) VALUES (?, ?, 'em_analise', 'Encaminhada ao professor da disciplina.', ?)`,
      sol1.lastInsertRowId, usuarios.patricia, agora
    );
    const sol2 = await db.runAsync(
      `INSERT INTO solicitacoes (aluno_id, tipo, assunto, descricao, status, criado_em, atualizado_em)
       VALUES (?, 'trancamento', 'Trancamento de Redes de Computadores', ?, 'aberta', ?, ?)`,
      usuarios.pedro, 'Solicito o trancamento da disciplina por conflito com o horário de trabalho.', agora, agora
    );
    await db.runAsync(
      `INSERT INTO solicitacao_andamentos (solicitacao_id, autor_id, status, mensagem, criado_em) VALUES (?, ?, 'aberta', 'Solicitação registrada.', ?)`,
      sol2.lastInsertRowId, usuarios.pedro, agora
    );

    // TCCs
    const tcc = await db.runAsync(
      `INSERT INTO tccs (aluno_id, orientador_id, titulo, resumo, etapa, criado_em, atualizado_em)
       VALUES (?, ?, ?, ?, 'em_desenvolvimento', ?, ?)`,
      usuarios.lucas, usuarios.andre,
      'Avaliação de desempenho de VPNs em redes acadêmicas',
      'Comparação de throughput, latência e segurança entre OpenVPN e WireGuard em ambiente controlado.',
      agora, agora
    );
    await db.runAsync(
      `INSERT INTO tcc_entregas (tcc_id, titulo, descricao, parecer, parecer_em, criado_em) VALUES (?, ?, ?, ?, ?, ?)`,
      tcc.lastInsertRowId, 'Capítulo 1 – Introdução', 'Primeira versão da introdução e objetivos.',
      'Bom início. Deixe os objetivos específicos mensuráveis.', ontem, ontem
    );
    await db.runAsync(
      `INSERT INTO tcc_entregas (tcc_id, titulo, descricao, criado_em) VALUES (?, ?, ?, ?)`,
      tcc.lastInsertRowId, 'Capítulo 2 – Fundamentação teórica', 'Revisão de literatura sobre VPNs.', agora
    );
    await db.runAsync(
      `INSERT INTO tccs (aluno_id, orientador_id, titulo, resumo, etapa, criado_em, atualizado_em)
       VALUES (?, ?, ?, ?, 'proposta', ?, ?)`,
      usuarios.mariana, usuarios.andre,
      'Classificação de imagens de peixes com redes neurais',
      'Uso de visão computacional para identificar espécies de peixes da região.',
      agora, agora
    );
  });
}
