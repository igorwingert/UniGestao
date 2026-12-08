// R11 – Lista de TCCs: o professor vê seus orientandos; a coordenação acompanha todos.
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { Cartao, Carregando, Etiqueta, EtiquetaStatus, Linha, Selecao, Texto, Vazio, estilos } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useDados } from '../../hooks/useDados';
import { listarTccs } from '../../services/servicos';
import { espaco } from '../../theme';
import { ETAPAS_TCC, infoStatus } from '../../utils/constantes';

export default function TccListaScreen({ navigation }) {
  const { usuario } = useAuth();
  const ehCoordenacao = usuario.papel === 'coordenador';
  const [etapa, setEtapa] = useState('todas');
  const { dados, carregando, atualizando, atualizar } = useDados(() =>
    listarTccs(ehCoordenacao ? {} : { orientadorId: usuario.id })
  );

  if (carregando || !dados) return <Carregando />;
  const lista = dados.filter((t) => etapa === 'todas' || t.etapa === etapa);
  const opcoes = [
    { valor: 'todas', rotulo: `Todos (${dados.length})` },
    ...[...ETAPAS_TCC, 'recusada'].map((e) => ({
      valor: e,
      rotulo: `${infoStatus(e).rotulo} (${dados.filter((t) => t.etapa === e).length})`,
    })),
  ];

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={lista}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <View style={{ marginBottom: espaco.md }}>
          <Selecao opcoes={opcoes} valor={etapa} onChange={setEtapa} />
        </View>
      }
      ListEmptyComponent={<Vazio icone="school-outline" titulo="Nenhum TCC nesta etapa" />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
      renderItem={({ item }) => (
        <Cartao onPress={() => navigation.navigate('TccDetalhe', { id: item.id })}>
          <Linha>
            <Texto secundario estilo={estilos.flex}>
              {item.aluno} · RA {item.ra}
            </Texto>
            <EtiquetaStatus status={item.etapa} />
          </Linha>
          <Texto negrito>{item.titulo}</Texto>
          <Linha>
            {ehCoordenacao ? <Texto secundario estilo={estilos.flex}>Orientador: {item.orientador}</Texto> : null}
            <Etiqueta rotulo={`${item.entregas} entrega(s)`} />
            {item.sem_parecer > 0 ? <Etiqueta rotulo={`${item.sem_parecer} sem parecer`} tom="warning" /> : null}
          </Linha>
        </Cartao>
      )}
    />
  );
}
