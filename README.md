# UniGestão — Sistema de Gestão Acadêmica Universitária

Aplicativo mobile desenvolvido em **React Native com Expo** como **Projeto Final** da disciplina de
**Desenvolvimento de Aplicações para Dispositivos Móveis** (UTFPR – Câmpus Santa Helena).

Tema escolhido: **Tema 4 – Sistema de Gestão Acadêmica Universitária**.

O UniGestão centraliza os principais processos acadêmicos de uma universidade em um único aplicativo,
atendendo quatro perfis de usuário: **aluno**, **professor**, **coordenador de curso** e **secretaria acadêmica**
(administrador). Cada perfil entra no app e vê uma navegação própria, apenas com as funções que lhe cabem.

---

## Como executar

```bash
npm install
npx expo start
```

Abra o **Expo Go** no celular e leia o QR Code exibido no terminal. Todos os módulos usados fazem parte do
Expo Go, então **não é necessário gerar APK nem development build**.

Na primeira execução o app cria o banco SQLite e o preenche com **dados de demonstração** (cursos,
disciplinas, turmas, notas, aulas, calendário, solicitações e TCCs). As datas são calculadas a partir do dia
em que o app é aberto, então o período de matrícula está sempre aberto para a apresentação.

### Contas de demonstração

Todas usam a senha **123456**. A tela de login também tem botões de acesso rápido.

| Perfil | E-mail |
| --- | --- |
| Aluno | `aluno@unigestao.edu.br` (Ana Beatriz Souza) |
| Professor | `professor@unigestao.edu.br` (Profa. Fernanda Ribeiro) |
| Professor orientador de TCC | `andre@unigestao.edu.br` (Prof. André Santos) |
| Coordenador | `coordenador@unigestao.edu.br` (Profa. Patrícia Nogueira) |
| Secretaria | `secretaria@unigestao.edu.br` (Roberto Silva) |

Também é possível criar uma conta de aluno nova pela tela de login. Em **Perfil → Restaurar dados de
demonstração** o banco volta ao estado inicial.

---

## Requisitos funcionais atendidos

| # | Requisito | Onde está no app | Como funciona |
| --- | --- | --- | --- |
| 1 | Alunos devem realizar matrícula em disciplinas | Aluno → aba **Matrícula** | Lista as ofertas aprovadas do próximo semestre. A matrícula só é aceita se o período estiver aberto no calendário, houver vaga, os pré-requisitos estiverem cumpridos, não houver choque de horário e o aluno não estiver cursando ou já aprovado na disciplina. Cada impedimento é mostrado no cartão da oferta. Também permite cancelar a matrícula dentro do período. |
| 2 | Professores devem lançar notas e frequências | Professor → **Minhas turmas** → turma → **Lançar notas** / **Frequência** | Notas de P1, P2 e trabalho com média calculada na hora. Chamada por aula (data, conteúdo e presença de cada aluno). **Consolidar turma** calcula média e frequência finais e define aprovado, reprovado ou reprovado por falta. |
| 3 | Coordenadores devem aprovar ofertas de disciplinas | Professor → aba **Ofertas** (propõe) · Coordenador → aba **Ofertas** (aprova) | O professor propõe turma (disciplina, dia, horário, sala, vagas), com bloqueio de choque com outra turma dele. A coordenação aprova ou rejeita com justificativa e é avisada de conflitos de horário com turmas já aprovadas. Só ofertas aprovadas aparecem na matrícula. |
| 4 | O sistema deve gerar históricos escolares | Aluno → **Serviços → Histórico escolar** · Secretaria/Coordenação → **Alunos** | Histórico por semestre com médias, frequência, situação, CR por semestre e geral, e integralização da carga horária. Exporta **PDF** (expo-print) e compartilha. |
| 5 | Alunos devem solicitar documentos acadêmicos | Aluno → **Serviços → Documentos** · Secretaria → aba **Documentos** | Declaração de matrícula, histórico oficial e atestado de frequência. A secretaria emite (gerando código de verificação) ou indefere com motivo, e o aluno baixa o PDF emitido. |
| 6 | O sistema deve gerenciar pré-requisitos entre disciplinas | Coordenador → aba **Disciplinas** | Cadastro e edição de disciplinas e dos seus pré-requisitos, com **bloqueio de ciclos** (ex.: A exige B e B exige A). Os pré-requisitos são verificados automaticamente na matrícula (requisito 1). |
| 7 | Professores devem disponibilizar materiais didáticos | Professor → turma → **Materiais** · Aluno → **Desempenho** → disciplina | Publicação de links ou arquivos (expo-document-picker). Os arquivos são copiados para a pasta do app (expo-file-system). O aluno abre os links no navegador ou abre/compartilha os arquivos. |
| 8 | O sistema deve controlar calendários acadêmicos | Todos → **Calendário** · Coordenação e secretaria editam | Eventos por tipo (matrícula, aulas, provas, prazos, feriados), agrupados por mês e com filtro. Os eventos de **matrícula controlam de fato quando a matrícula está aberta**. A coordenação também define o semestre em curso e o de matrícula. |
| 9 | Alunos devem acompanhar seu desempenho acadêmico | Aluno → aba **Desempenho** e **Início** | Notas, média parcial, frequência com barra de progresso e faltas por disciplina, alertas de risco (nota ou frequência abaixo do mínimo), CR geral e gráfico da evolução do CR por semestre. |
| 10 | Coordenadores devem emitir relatórios institucionais | Coordenador → aba **Relatórios** | Por semestre: turmas, matrículas, alunos, ocupação de vagas, média geral, frequência média, taxa de aprovação, desempenho por disciplina, alunos em risco e totais de TCC, solicitações e documentos. Exporta **PDF**. |
| 11 | O sistema deve controlar processos de TCC | Aluno → **Serviços → TCC** · Professor → aba **TCC** · Coordenador → **Processos de TCC** | Fluxo completo: proposta ao orientador → aceite/recusa → entregas com arquivo e parecer do orientador → agendamento da defesa (data, hora, local, banca) → nota final e conclusão. A coordenação acompanha todos os TCCs por etapa. |
| 12 | O sistema deve gerenciar solicitações administrativas | Aluno → **Serviços → Solicitações** · Secretaria/Coordenação → **Solicitações** | Revisão de nota, justificativa de falta, aproveitamento, trancamento etc., com **anexo pela câmera, galeria ou arquivo**. A gestão registra andamentos (em análise, deferida, indeferida) e o aluno acompanha uma linha do tempo, podendo complementar com mensagens. |

### Regras acadêmicas usadas

- Média final = (P1 + P2 + Trabalho) / 3. Nota em branco conta como zero ao consolidar.
- Aprovação: média ≥ **6,0** e frequência ≥ **75%**. Com frequência menor o aluno fica **reprovado por falta**.
- CR (coeficiente de rendimento) = média das médias finais ponderada pela carga horária.

Essas regras ficam em `src/services/regras.js`, um arquivo sem dependências do React Native.

---

## Tecnologias e conteúdos da disciplina aplicados

| Conteúdo | Uso no projeto |
| --- | --- |
| Componentes, Flexbox e StyleSheet | Componentes próprios em `src/components/ui.js` (Cartão, Botão, Campo, Seleção, Etiqueta, Indicador…) |
| Gerenciamento de estado | `useState`, `useEffect`, Context API (`AuthContext`) e o hook `useDados` (recarrega ao focar a tela) |
| Listas de performance | `FlatList` (matrícula, ofertas, solicitações, documentos, TCCs, alunos) e `SectionList` (disciplinas por período) |
| Navegação | React Navigation: pilha principal (native-stack) e **abas diferentes para cada perfil** (bottom-tabs) |
| Persistência local – AsyncStorage | Sessão do usuário logado |
| Persistência local – SQLite | Banco relacional completo (16 tabelas, chaves estrangeiras, índices e transações) com `expo-sqlite` |
| Hardware – câmera | Fotografar documentos e anexá-los às solicitações (`expo-image-picker`) |
| Arquivos | `expo-document-picker` e `expo-file-system` (materiais, anexos e entregas de TCC) |
| Geração de PDF | `expo-print` + `expo-sharing` (histórico, declarações, atestado e relatórios) |
| Segurança | Senhas guardadas como hash SHA-256 (`expo-crypto`), nunca em texto puro |

---

## Estrutura do projeto

```text
src/
├── components/     # Componentes visuais reutilizáveis (ui.js, TccComponentes.js)
├── context/        # AuthContext: usuário logado, login, cadastro e logout
├── database/       # db.js (schema SQLite e funções de acesso) e seed.js (dados de demonstração)
├── hooks/          # useDados: carregamento ao focar a tela, alertas e confirmações
├── navigation/     # AppNavigator: pilha + abas por perfil
├── screens/
│   ├── auth/         # Login e cadastro
│   ├── aluno/        # Início, matrícula, desempenho, serviços, documentos, solicitações, TCC
│   ├── professor/    # Turmas, notas, chamada, materiais, ofertas
│   ├── coordenador/  # Painel, aprovação de ofertas, disciplinas, relatórios
│   ├── secretaria/   # Documentos, solicitações, alunos
│   └── comum/        # Calendário, histórico, perfil, TCC (detalhe e lista), solicitação (detalhe)
├── services/       # Regras de negócio e consultas (academico, turmas, servicos, relatorios, pdf, arquivos, auth)
├── utils/          # Datas e constantes (rótulos e cores de status)
└── theme.js        # Cores e espaçamentos
```

### Modelo de dados (SQLite)

`usuarios`, `cursos`, `disciplinas`, `prerequisitos`, `ofertas`, `matriculas`, `aulas`, `presencas`,
`materiais`, `eventos`, `documentos`, `solicitacoes`, `solicitacao_andamentos`, `tccs`, `tcc_entregas` e
`config` (semestre em curso e semestre de matrícula).

---

## Roteiro sugerido para a apresentação

1. **Aluno**: em Matrícula, ver que *Sistemas Operacionais* está liberada, *Desenvolvimento Mobile* bloqueada por
   pré-requisito (Banco de Dados ainda em curso) e *Inteligência Artificial* lotada. Matricular-se em SO.
   Ver Desempenho, gerar o PDF do histórico, pedir um documento e abrir uma solicitação com foto.
2. **Coordenador**: aprovar as ofertas pendentes (o app avisa o choque de horário) e ver os relatórios.
   Voltar ao aluno e ver a nova oferta com **choque de horário** apontado.
3. **Professor (Fernanda)**: em Banco de Dados, lançar a nota do trabalho (a P1 e a P2 já estão lançadas),
   fazer uma chamada, publicar um material e **consolidar a turma**. Voltar ao aluno: Desenvolvimento Mobile passa a ser liberado.
4. **Professor (André)**: aceitar a proposta de TCC pendente, dar parecer numa entrega e agendar a defesa.
5. **Secretaria**: emitir os documentos pendentes e responder as solicitações.
