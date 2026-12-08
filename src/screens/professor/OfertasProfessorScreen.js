// R3 (lado do professor) – propõe ofertas para o próximo semestre e acompanha a aprovação.
import { FlatList, View } from 'react-native';

import { Aviso, Botao, Cartao, Carregando, EtiquetaStatus, Linha, Texto, Vazio, estilos } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { lerSemestres } from '../../database/db';
import { confirmar, executarComAlerta, useDados } from '../../hooks/useDados';
import { excluirOfertaPendente, listarOfertas } from '../../services/academico';
import { espaco } from '../../theme';
import { descreverHorario } from '../../utils/datas';

export default function OfertasProfessorScreen({ navigation }) {
  const { usuario } = useAuth();
  const { dados, carregando, atualizando, atualizar, recarregar } = useDados(async () => {
    const { matricula } = await lerSemestres();
    return { semestre: matricula, ofertas: await listarOfertas({ semestre: matricula, professorId: usuario.id }) };
  });

  if (carregando || !dados) return <Carregando />;

  function remover(oferta) {
    confirmar('Retirar proposta', `Retirar a proposta de ${oferta.codigo}?`, async () => {
      await executarComAlerta(() => excluirOfertaPendente(oferta.id));
      recarregar();
    }, 'Retirar');
  }

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={dados.ofertas}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <View style={{ gap: espaco.md, marginBottom: espaco.md }}>
          <Aviso>
            Proponha as turmas que você vai ministrar em {dados.semestre}. Elas só aparecem para matrícula após a
            aprovação da coordenação.
          </Aviso>
          <Botao titulo="Propor nova oferta" icone="add" onPress={() => navigation.navigate('NovaOferta')} />
        </View>
      }
      ListEmptyComponent={<Vazio icone="albums-outline" titulo={`Nenhuma oferta para ${dados.semestre}`} />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
      renderItem={({ item }) => (
        <Cartao>
          <Linha>
            <Texto secundario estilo={estilos.flex}>
              {item.codigo} · {descreverHorario(item)} · {item.sala || 'sala a definir'}
            </Texto>
            <EtiquetaStatus status={item.status} />
          </Linha>
          <Texto negrito>{item.nome}</Texto>
          <Texto secundario>
            {item.ocupadas} matriculado(s) de {item.vagas} vagas
          </Texto>
          {item.observacao && item.status !== 'pendente' ? (
            <Texto secundario>Coordenação: {item.observacao}</Texto>
          ) : null}
          {item.status === 'pendente' ? (
            <Botao titulo="Retirar proposta" variante="perigo" compacto onPress={() => remover(item)} />
          ) : null}
        </Cartao>
      )}
    />
  );
}
