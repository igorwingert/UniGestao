import { StyleSheet, View } from 'react-native';

import { Aviso, Cartao, Carregando, ItemLista, Linha, Indicador, Secao, Tela, Texto, Titulo } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { lerSemestres } from '../../database/db';
import { useDados } from '../../hooks/useDados';
import { listarMatriculasDoAluno, listarProximosEventos, matriculaEstaAberta, obterHistorico, periodoDeMatricula } from '../../services/academico';
import { alertaDesempenho, mediaDe } from '../../services/regras';
import { cores } from '../../theme';
import { infoEvento } from '../../utils/constantes';
import { DIAS_SEMANA, descreverPeriodo, formatarData, hojeISO } from '../../utils/datas';

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function AlunoInicioScreen({ navigation }) {
  const { usuario } = useAuth();
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const semestres = await lerSemestres();
    const [matriculas, historico, eventos, aberta, periodos] = await Promise.all([
      listarMatriculasDoAluno(usuario.id, semestres.atual),
      obterHistorico(usuario.id),
      listarProximosEventos(3),
      matriculaEstaAberta(semestres.matricula),
      periodoDeMatricula(semestres.matricula),
    ]);
    return { semestres, matriculas, historico, eventos, aberta, periodos };
  });

  if (carregando || !dados) return <Carregando />;

  const { matriculas, historico, eventos, semestres, aberta, periodos } = dados;
  const hoje = new Date().getDay();
  const aulasHoje = matriculas.filter((m) => m.dia_semana === hoje);
  const emRisco = matriculas.filter((m) => alertaDesempenho(m.media, m.frequencia).length > 0);
  const periodoAtual = periodos.find((p) => p.data_inicio <= hojeISO() && (p.data_fim || p.data_inicio) >= hojeISO());
  const primeiroNome = usuario.nome.split(' ')[0];

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <View>
        <Texto secundario>{saudacao()},</Texto>
        <Titulo>{primeiroNome}</Titulo>
        <Texto secundario>
          {usuario.curso} · RA {usuario.ra}
        </Texto>
      </View>

      <Linha>
        <Indicador rotulo="Coeficiente (CR)" valor={historico.cr?.toFixed(2).replace('.', ',') ?? '—'} icone="ribbon-outline" />
        <Indicador
          rotulo={`Disciplinas ${semestres.atual}`}
          valor={matriculas.length}
          icone="book-outline"
          onPress={() => navigation.navigate('Desempenho')}
        />
        <Indicador
          rotulo="Freq. média"
          valor={`${mediaDe(matriculas.map((m) => m.frequencia))?.toFixed(0) ?? '—'}%`}
          icone="checkmark-done-outline"
          cor={cores.sucesso}
        />
      </Linha>

      {aberta ? (
        <Cartao onPress={() => navigation.navigate('Matricula')} estilo={styles.destaque}>
          <Texto negrito estilo={styles.destaqueTexto}>
            Matrícula {semestres.matricula} aberta
          </Texto>
          <Texto estilo={styles.destaqueTexto}>
            {periodoAtual ? `Até ${formatarData(periodoAtual.data_fim || periodoAtual.data_inicio)}. ` : ''}
            Toque para escolher suas disciplinas.
          </Texto>
        </Cartao>
      ) : null}

      {emRisco.length > 0 ? (
        <Aviso tom="warning" icone="warning-outline">
          Atenção em {emRisco.map((m) => m.codigo).join(', ')}: nota ou frequência abaixo do mínimo.
        </Aviso>
      ) : null}

      <Secao titulo={`Aulas de hoje · ${DIAS_SEMANA[hoje]}`}>
        {aulasHoje.length === 0 ? (
          <Texto secundario>Nenhuma aula hoje.</Texto>
        ) : (
          aulasHoje.map((m) => (
            <ItemLista
              key={m.id}
              icone="time-outline"
              titulo={`${m.hora_inicio} · ${m.nome}`}
              subtitulo={`${m.sala} · ${m.professor}`}
              onPress={() => navigation.navigate('DisciplinaAluno', { matriculaId: m.id })}
            />
          ))
        )}
      </Secao>

      <Secao titulo="Próximos eventos" acao="Calendário" onAcao={() => navigation.navigate('Calendario')}>
        {eventos.map((e) => {
          const tipo = infoEvento(e.tipo);
          return (
            <ItemLista
              key={e.id}
              icone={tipo.icone}
              corIcone={tipo.cor}
              titulo={e.titulo}
              subtitulo={`${descreverPeriodo(e.data_inicio, e.data_fim)} · ${e.semestre}`}
            />
          );
        })}
      </Secao>

      <Secao titulo="Acesso rápido">
        <ItemLista icone="document-text-outline" titulo="Histórico escolar" onPress={() => navigation.navigate('Historico')} />
        <ItemLista icone="newspaper-outline" titulo="Documentos acadêmicos" onPress={() => navigation.navigate('Documentos')} />
        <ItemLista icone="chatbox-ellipses-outline" titulo="Solicitações à secretaria" onPress={() => navigation.navigate('Solicitacoes')} />
        <ItemLista icone="school-outline" titulo="Meu TCC" onPress={() => navigation.navigate('TccAluno')} />
      </Secao>
    </Tela>
  );
}

const styles = StyleSheet.create({
  destaque: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  destaqueTexto: { color: '#FFFFFF' },
});
