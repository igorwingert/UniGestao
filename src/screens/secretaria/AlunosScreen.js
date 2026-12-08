// Busca de alunos para consultar/gerar o histórico escolar (R4).
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { Campo, Carregando, ItemLista, Vazio, estilos } from '../../components/ui';
import { useDados } from '../../hooks/useDados';
import { listarAlunos } from '../../services/auth';
import { espaco } from '../../theme';

export default function AlunosScreen({ navigation }) {
  const [busca, setBusca] = useState('');
  const { dados, carregando } = useDados(() => listarAlunos(busca), [busca]);

  return (
    <View style={estilos.tela}>
      <View style={{ padding: espaco.lg, paddingBottom: 0 }}>
        <Campo value={busca} onChangeText={setBusca} placeholder="Buscar por nome ou RA" autoCorrect={false} />
      </View>
      {carregando || !dados ? (
        <Carregando />
      ) : (
        <FlatList
          contentContainerStyle={estilos.conteudo}
          data={dados}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Vazio icone="search-outline" titulo="Nenhum aluno encontrado" />}
          ItemSeparatorComponent={() => <View style={{ height: espaco.sm }} />}
          renderItem={({ item }) => (
            <ItemLista
              icone="person-outline"
              titulo={item.nome}
              subtitulo={`RA ${item.ra} · ${item.email}`}
              onPress={() => navigation.navigate('Historico', { alunoId: item.id })}
            />
          )}
        />
      )}
    </View>
  );
}
