// R6 – Disciplinas da matriz curricular e seus pré-requisitos.
import { SectionList, StyleSheet, Text, View } from 'react-native';

import { Botao, Cartao, Carregando, Etiqueta, Linha, Texto, estilos } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useDados } from '../../hooks/useDados';
import { listarDisciplinas } from '../../services/academico';
import { cores, espaco } from '../../theme';

export default function DisciplinasScreen({ navigation }) {
  const { usuario } = useAuth();
  const editavel = usuario.papel === 'coordenador';
  const { dados, carregando, atualizando, atualizar } = useDados(listarDisciplinas);

  if (carregando || !dados) return <Carregando />;

  // Agrupa as disciplinas por período para a SectionList.
  const secoes = [];
  dados.forEach((d) => {
    let secao = secoes.find((s) => s.periodo === d.periodo);
    if (!secao) {
      secao = { periodo: d.periodo, title: `${d.periodo}º período`, data: [] };
      secoes.push(secao);
    }
    secao.data.push(d);
  });

  return (
    <SectionList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      sections={secoes}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        editavel ? (
          <Botao titulo="Nova disciplina" icone="add" onPress={() => navigation.navigate('DisciplinaForm', {})} />
        ) : null
      }
      renderSectionHeader={({ section }) => <Text style={styles.secao}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: espaco.sm }} />}
      renderItem={({ item }) => (
        <Cartao onPress={editavel ? () => navigation.navigate('DisciplinaForm', { disciplina: item }) : undefined}>
          <Texto secundario>
            {item.codigo} · {item.carga_horaria} h
          </Texto>
          <Texto negrito>{item.nome}</Texto>
          <Linha estilo={styles.pre}>
            {item.prerequisitos.length === 0 ? (
              <Etiqueta rotulo="Sem pré-requisitos" />
            ) : (
              item.prerequisitos.map((p) => <Etiqueta key={p.prerequisito_id} rotulo={`Requer ${p.codigo}`} tom="info" />)
            )}
          </Linha>
        </Cartao>
      )}
    />
  );
}

const styles = StyleSheet.create({
  secao: {
    fontSize: 13,
    fontWeight: '700',
    color: cores.textoSecundario,
    textTransform: 'uppercase',
    marginTop: espaco.md,
    marginBottom: espaco.sm,
  },
  pre: { flexWrap: 'wrap', gap: 6 },
});
