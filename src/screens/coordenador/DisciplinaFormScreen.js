// R6 – Cadastro/edição de disciplina e definição dos pré-requisitos (com bloqueio de ciclos).
import { useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso, Botao, Campo, Carregando, Selecao, Tela } from '../../components/ui';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { listarDisciplinas, salvarDisciplina } from '../../services/academico';
import { espaco } from '../../theme';

export default function DisciplinaFormScreen({ navigation, route }) {
  const disciplina = route.params?.disciplina;
  const [codigo, setCodigo] = useState(disciplina?.codigo ?? '');
  const [nome, setNome] = useState(disciplina?.nome ?? '');
  const [ch, setCh] = useState(String(disciplina?.carga_horaria ?? '60'));
  const [periodo, setPeriodo] = useState(String(disciplina?.periodo ?? '1'));
  const [ementa, setEmenta] = useState(disciplina?.ementa ?? '');
  const [prerequisitos, setPrerequisitos] = useState(
    disciplina?.prerequisitos.map((p) => p.prerequisito_id) ?? []
  );
  const [salvando, setSalvando] = useState(false);
  const { dados, carregando } = useDados(listarDisciplinas);

  useLayoutEffect(() => {
    navigation.setOptions({ title: disciplina ? disciplina.codigo : 'Nova disciplina' });
  }, [navigation, disciplina]);

  if (carregando || !dados) return <Carregando />;
  const candidatas = dados.filter((d) => d.id !== disciplina?.id);

  async function salvar() {
    setSalvando(true);
    const ok = await executarComAlerta(
      () =>
        salvarDisciplina({
          id: disciplina?.id,
          codigo,
          nome,
          carga_horaria: Number(ch),
          periodo: Number(periodo),
          ementa,
          prerequisitos,
        }),
      'Disciplina salva.'
    );
    setSalvando(false);
    if (ok) navigation.goBack();
  }

  return (
    <Tela>
      <View style={styles.linha}>
        <Campo rotulo="Código" value={codigo} onChangeText={setCodigo} autoCapitalize="characters" estilo={styles.flex} />
        <Campo rotulo="CH (h)" value={ch} onChangeText={(t) => setCh(t.replace(/\D/g, ''))} keyboardType="number-pad" estilo={styles.flex} />
        <Campo rotulo="Período" value={periodo} onChangeText={(t) => setPeriodo(t.replace(/\D/g, ''))} keyboardType="number-pad" estilo={styles.flex} />
      </View>
      <Campo rotulo="Nome" value={nome} onChangeText={setNome} />
      <Campo rotulo="Ementa" value={ementa} onChangeText={setEmenta} multiline />
      <Aviso>
        Pré-requisitos são verificados automaticamente na matrícula: o aluno só pode se matricular se já tiver sido aprovado
        em todos eles.
      </Aviso>
      <Selecao
        rotulo={`Pré-requisitos (${prerequisitos.length})`}
        multipla
        opcoes={candidatas.map((d) => ({ valor: d.id, rotulo: d.codigo }))}
        valor={prerequisitos}
        onChange={setPrerequisitos}
      />
      <Botao titulo="Salvar" icone="checkmark" onPress={salvar} carregando={salvando} />
    </Tela>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: espaco.sm },
  flex: { flex: 1 },
});
