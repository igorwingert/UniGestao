// R2 – Chamada de uma aula: data, conteúdo e presença de cada aluno.
import { useLayoutEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Botao, Campo, Cartao, Carregando, Linha, Tela, Texto } from '../../components/ui';
import { confirmar, executarComAlerta, useDados } from '../../hooks/useDados';
import { buscarAula, excluirAula, listarChamada, salvarChamada } from '../../services/turmas';
import { cores, espaco } from '../../theme';
import { dataBRparaISO, formatarData, hojeISO, mascararData } from '../../utils/datas';

export default function ChamadaScreen({ navigation, route }) {
  const { ofertaId, aulaId } = route.params;
  const { dados, carregando, versao } = useDados(async () => {
    const [aula, chamada] = await Promise.all([aulaId ? buscarAula(aulaId) : null, listarChamada(aulaId, ofertaId)]);
    return { aula, chamada };
  }, [aulaId, ofertaId]);

  useLayoutEffect(() => {
    navigation.setOptions({ title: aulaId ? 'Editar chamada' : 'Nova chamada' });
  }, [navigation, aulaId]);

  if (carregando || !dados) return <Carregando />;
  return <FormularioChamada key={versao} dados={dados} ofertaId={ofertaId} aulaId={aulaId} navigation={navigation} />;
}

function FormularioChamada({ dados, ofertaId, aulaId, navigation }) {
  const [data, setData] = useState(formatarData(dados.aula?.data ?? hojeISO()));
  const [conteudo, setConteudo] = useState(dados.aula?.conteudo ?? '');
  const [presencas, setPresencas] = useState(() =>
    dados.chamada.map((c) => ({ ...c, presente: c.presente === 1 }))
  );
  const [salvando, setSalvando] = useState(false);
  const presentes = presencas.filter((p) => p.presente).length;

  function alternar(matriculaId) {
    setPresencas((lista) => lista.map((p) => (p.matricula_id === matriculaId ? { ...p, presente: !p.presente } : p)));
  }

  function marcarTodos(valor) {
    setPresencas((lista) => lista.map((p) => ({ ...p, presente: valor })));
  }

  async function salvar() {
    setSalvando(true);
    const ok = await executarComAlerta(() =>
      salvarChamada({ aulaId, ofertaId, data: dataBRparaISO(data), conteudo, presencas })
    );
    setSalvando(false);
    if (ok) navigation.goBack();
  }

  function remover() {
    confirmar('Excluir aula', 'A aula e as presenças registradas serão apagadas.', async () => {
      if (await executarComAlerta(() => excluirAula(aulaId))) navigation.goBack();
    }, 'Excluir');
  }

  return (
    <Tela>
      <Campo
        rotulo="Data da aula"
        value={data}
        onChangeText={(t) => setData(mascararData(t))}
        keyboardType="number-pad"
        placeholder="DD/MM/AAAA"
        erro={data.length === 10 && !dataBRparaISO(data) ? 'Data inválida' : undefined}
      />
      <Campo rotulo="Conteúdo ministrado" value={conteudo} onChangeText={setConteudo} placeholder="Ex.: Normalização – 3FN" />

      <Linha>
        <Texto negrito estilo={styles.flex}>
          {presentes} de {presencas.length} presentes
        </Texto>
        <Botao titulo="Todos" compacto variante="secundario" onPress={() => marcarTodos(true)} />
        <Botao titulo="Nenhum" compacto variante="secundario" onPress={() => marcarTodos(false)} />
      </Linha>

      <Cartao>
        {presencas.map((p, i) => (
          <View key={p.matricula_id} style={[styles.aluno, i > 0 && styles.divisor]}>
            <View style={styles.flex}>
              <Texto negrito>{p.nome}</Texto>
              <Texto secundario estilo={{ color: p.presente ? cores.sucesso : cores.perigo }}>
                {p.presente ? 'Presente' : 'Falta'}
              </Texto>
            </View>
            <Switch
              value={p.presente}
              onValueChange={() => alternar(p.matricula_id)}
              trackColor={{ true: cores.sucesso, false: cores.perigoClaro }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </Cartao>

      <Botao titulo="Salvar chamada" icone="save-outline" onPress={salvar} carregando={salvando} />
      {aulaId ? <Botao titulo="Excluir aula" icone="trash-outline" variante="perigo" onPress={remover} /> : null}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  aluno: { flexDirection: 'row', alignItems: 'center', paddingVertical: espaco.sm },
  divisor: { borderTopWidth: 1, borderTopColor: cores.borda },
});
