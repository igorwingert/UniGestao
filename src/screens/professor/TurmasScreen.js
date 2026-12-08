import { FlatList, View } from 'react-native';

import { Cartao, Carregando, Etiqueta, Linha, Texto, Vazio, estilos } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { lerSemestres } from '../../database/db';
import { useDados } from '../../hooks/useDados';
import { listarTurmasDoProfessor } from '../../services/turmas';
import { espaco } from '../../theme';
import { descreverHorario } from '../../utils/datas';

export default function TurmasScreen({ navigation }) {
  const { usuario } = useAuth();
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const { atual } = await lerSemestres();
    return { semestre: atual, turmas: await listarTurmasDoProfessor(usuario.id, atual) };
  });

  if (carregando || !dados) return <Carregando />;

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={dados.turmas}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <Texto secundario estilo={{ marginBottom: espaco.sm }}>
          Olá, {usuario.nome}. Turmas do semestre {dados.semestre}:
        </Texto>
      }
      ListEmptyComponent={<Vazio icone="easel-outline" titulo="Nenhuma turma neste semestre" />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
      renderItem={({ item }) => (
        <Cartao onPress={() => navigation.navigate('Turma', { ofertaId: item.id })}>
          <Linha>
            <Texto secundario estilo={estilos.flex}>
              {item.codigo} · {descreverHorario(item)} · {item.sala}
            </Texto>
            {item.encerrada ? <Etiqueta rotulo="Encerrada" tom="success" /> : <Etiqueta rotulo="Em andamento" tom="info" />}
          </Linha>
          <Texto negrito>{item.nome}</Texto>
          <Texto secundario>
            {item.alunos} aluno(s) · {item.aulas} aula(s) registrada(s)
          </Texto>
        </Cartao>
      )}
    />
  );
}
