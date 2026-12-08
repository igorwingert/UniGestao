// R2 – Lista de aulas registradas (diário) com o resumo de presenças.
import { FlatList, View } from 'react-native';

import { Aviso, Botao, Cartao, Carregando, Linha, Texto, Vazio, estilos } from '../../components/ui';
import { useDados } from '../../hooks/useDados';
import { buscarOferta } from '../../services/academico';
import { listarAulas } from '../../services/turmas';
import { espaco } from '../../theme';
import { DIAS_SEMANA_CURTO, deISO, formatarData } from '../../utils/datas';

export default function FrequenciaScreen({ navigation, route }) {
  const { ofertaId } = route.params;
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const [oferta, aulas] = await Promise.all([buscarOferta(ofertaId), listarAulas(ofertaId)]);
    return { oferta, aulas };
  }, [ofertaId]);

  if (carregando || !dados) return <Carregando />;
  const bloqueada = dados.oferta.encerrada === 1;

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={dados.aulas}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <View style={{ gap: espaco.md, marginBottom: espaco.md }}>
          {bloqueada ? (
            <Aviso tom="success" icone="lock-closed-outline">
              Turma encerrada: frequência consolidada.
            </Aviso>
          ) : (
            <Botao
              titulo="Registrar aula e fazer chamada"
              icone="add"
              onPress={() => navigation.navigate('Chamada', { ofertaId })}
            />
          )}
          <Texto secundario>{dados.aulas.length} aula(s) registrada(s)</Texto>
        </View>
      }
      ListEmptyComponent={<Vazio icone="calendar-outline" titulo="Nenhuma aula registrada" />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.sm }} />}
      renderItem={({ item }) => (
        <Cartao onPress={bloqueada ? undefined : () => navigation.navigate('Chamada', { ofertaId, aulaId: item.id })}>
          <Linha>
            <Texto negrito estilo={estilos.flex}>
              {DIAS_SEMANA_CURTO[deISO(item.data).getDay()]}, {formatarData(item.data)}
            </Texto>
            <Texto secundario>
              {item.presentes}/{item.total} presentes
            </Texto>
          </Linha>
          {item.conteudo ? <Texto secundario>{item.conteudo}</Texto> : null}
        </Cartao>
      )}
    />
  );
}
