// Painel inicial da coordenação e da secretaria (atalhos + pendências).
import { View } from 'react-native';

import { Carregando, Indicador, ItemLista, Linha, Secao, Tela, Texto, Titulo } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { consultarUm, lerSemestres } from '../../database/db';
import { useDados } from '../../hooks/useDados';
import { listarProximosEventos } from '../../services/academico';
import { cores } from '../../theme';
import { PAPEIS, infoEvento } from '../../utils/constantes';
import { descreverPeriodo } from '../../utils/datas';

async function contar(sql, ...parametros) {
  const r = await consultarUm(sql, ...parametros);
  return r?.total ?? 0;
}

export default function GestaoInicioScreen({ navigation }) {
  const { usuario } = useAuth();
  const coordenador = usuario.papel === 'coordenador';
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const semestres = await lerSemestres();
    const [ofertasPendentes, solicitacoesAbertas, documentosPendentes, tccsAtivos, alunos, eventos] = await Promise.all([
      contar("SELECT COUNT(*) AS total FROM ofertas WHERE status = 'pendente'"),
      contar("SELECT COUNT(*) AS total FROM solicitacoes WHERE status IN ('aberta', 'em_analise')"),
      contar("SELECT COUNT(*) AS total FROM documentos WHERE status = 'pendente'"),
      contar("SELECT COUNT(*) AS total FROM tccs WHERE etapa IN ('proposta', 'em_desenvolvimento', 'defesa_agendada')"),
      contar("SELECT COUNT(*) AS total FROM usuarios WHERE papel = 'aluno'"),
      listarProximosEventos(3),
    ]);
    return { semestres, ofertasPendentes, solicitacoesAbertas, documentosPendentes, tccsAtivos, alunos, eventos };
  });

  if (carregando || !dados) return <Carregando />;

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <View>
        <Texto secundario>{PAPEIS[usuario.papel]}</Texto>
        <Titulo>{usuario.nome}</Titulo>
        <Texto secundario>
          Semestre {dados.semestres.atual} · matrícula {dados.semestres.matricula}
        </Texto>
      </View>

      <Linha>
        {coordenador ? (
          <Indicador
            rotulo="Ofertas a aprovar"
            valor={dados.ofertasPendentes}
            icone="albums-outline"
            cor={dados.ofertasPendentes ? cores.alerta : cores.sucesso}
            onPress={() => navigation.navigate('OfertasCoord')}
          />
        ) : (
          <Indicador
            rotulo="Documentos pendentes"
            valor={dados.documentosPendentes}
            icone="newspaper-outline"
            cor={dados.documentosPendentes ? cores.alerta : cores.sucesso}
            onPress={() => navigation.navigate('DocumentosGestao')}
          />
        )}
        <Indicador
          rotulo="Solicitações em aberto"
          valor={dados.solicitacoesAbertas}
          icone="chatbox-ellipses-outline"
          cor={dados.solicitacoesAbertas ? cores.alerta : cores.sucesso}
          onPress={() => navigation.navigate(coordenador ? 'SolicitacoesGestao' : 'SolicitacoesTab')}
        />
      </Linha>
      <Linha>
        <Indicador rotulo="Alunos" valor={dados.alunos} icone="people-outline" onPress={() => navigation.navigate('Alunos')} />
        <Indicador
          rotulo="TCCs em andamento"
          valor={dados.tccsAtivos}
          icone="school-outline"
          cor="#7C3AED"
          onPress={coordenador ? () => navigation.navigate('TccLista') : undefined}
        />
      </Linha>

      <Secao titulo="Gestão">
        {coordenador ? (
          <>
            <ItemLista icone="albums-outline" titulo="Aprovar ofertas de disciplinas" onPress={() => navigation.navigate('OfertasCoord')} />
            <ItemLista icone="git-network-outline" titulo="Disciplinas e pré-requisitos" onPress={() => navigation.navigate('Disciplinas')} />
            <ItemLista icone="bar-chart-outline" titulo="Relatórios institucionais" onPress={() => navigation.navigate('Relatorios')} />
            <ItemLista icone="school-outline" titulo="Processos de TCC" onPress={() => navigation.navigate('TccLista')} />
            <ItemLista icone="chatbox-ellipses-outline" titulo="Solicitações administrativas" onPress={() => navigation.navigate('SolicitacoesGestao')} />
          </>
        ) : (
          <>
            <ItemLista icone="newspaper-outline" titulo="Emitir documentos" onPress={() => navigation.navigate('DocumentosGestao')} />
            <ItemLista icone="chatbox-ellipses-outline" titulo="Solicitações administrativas" onPress={() => navigation.navigate('SolicitacoesTab')} />
          </>
        )}
        <ItemLista icone="people-outline" titulo="Alunos e históricos escolares" onPress={() => navigation.navigate('Alunos')} />
        <ItemLista icone="calendar-outline" titulo="Calendário acadêmico" onPress={() => navigation.navigate('Calendario')} />
      </Secao>

      <Secao titulo="Próximos eventos">
        {dados.eventos.map((e) => {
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
    </Tela>
  );
}
