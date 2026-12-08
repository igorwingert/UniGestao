// R12 – Fila de solicitações administrativas para secretaria e coordenação.
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { Cartao, Carregando, EtiquetaStatus, Linha, Selecao, Texto, Vazio, estilos } from '../../components/ui';
import { useDados } from '../../hooks/useDados';
import { listarSolicitacoes } from '../../services/servicos';
import { espaco } from '../../theme';
import { infoStatus, rotuloSolicitacao } from '../../utils/constantes';
import { formatarDataHora } from '../../utils/datas';

const FILTROS = ['pendentes', 'aberta', 'em_analise', 'deferida', 'indeferida'];

export default function SolicitacoesGestaoScreen({ navigation }) {
  const [filtro, setFiltro] = useState('pendentes');
  const { dados, carregando, atualizando, atualizar } = useDados(() => listarSolicitacoes());

  if (carregando || !dados) return <Carregando />;
  const filtrar = (f) =>
    dados.filter((s) => (f === 'pendentes' ? ['aberta', 'em_analise'].includes(s.status) : s.status === f));
  const lista = filtrar(filtro);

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
          <Selecao
            opcoes={FILTROS.map((f) => ({
              valor: f,
              rotulo: `${f === 'pendentes' ? 'Pendentes' : infoStatus(f).rotulo} (${filtrar(f).length})`,
            }))}
            valor={filtro}
            onChange={setFiltro}
          />
        </View>
      }
      ListEmptyComponent={<Vazio icone="checkmark-done-outline" titulo="Nenhuma solicitação neste filtro" />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
      renderItem={({ item }) => (
        <Cartao onPress={() => navigation.navigate('SolicitacaoDetalhe', { id: item.id })}>
          <Linha>
            <Texto secundario estilo={estilos.flex}>
              {rotuloSolicitacao(item.tipo)}
            </Texto>
            <EtiquetaStatus status={item.status} />
          </Linha>
          <Texto negrito>{item.assunto}</Texto>
          <Texto secundario>
            {item.aluno} · RA {item.ra} · {formatarDataHora(item.criado_em)}
          </Texto>
        </Cartao>
      )}
    />
  );
}
