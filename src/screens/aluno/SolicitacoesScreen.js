// R12 – Lista de solicitações administrativas do aluno.
import { FlatList, View } from 'react-native';

import { Botao, Cartao, Carregando, EtiquetaStatus, Linha, Texto, Vazio, estilos } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useDados } from '../../hooks/useDados';
import { listarSolicitacoesDoAluno } from '../../services/servicos';
import { espaco } from '../../theme';
import { rotuloSolicitacao } from '../../utils/constantes';
import { formatarDataHora } from '../../utils/datas';

export default function SolicitacoesScreen({ navigation }) {
  const { usuario } = useAuth();
  const { dados, carregando, atualizando, atualizar } = useDados(() => listarSolicitacoesDoAluno(usuario.id));

  if (carregando || !dados) return <Carregando />;

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={dados}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <Botao
          titulo="Nova solicitação"
          icone="add"
          onPress={() => navigation.navigate('NovaSolicitacao')}
          estilo={{ marginBottom: espaco.md }}
        />
      }
      ListEmptyComponent={
        <Vazio
          icone="chatbox-ellipses-outline"
          titulo="Nenhuma solicitação"
          mensagem="Use solicitações para pedir revisão de nota, trancamento, justificativa de falta e outros assuntos."
        />
      }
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
          <Texto secundario>Atualizada em {formatarDataHora(item.atualizado_em)}</Texto>
        </Cartao>
      )}
    />
  );
}
