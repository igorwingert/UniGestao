// Cadastro/edição de eventos do calendário acadêmico (R8).
import { useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Botao, Campo, Selecao, Tela } from '../../components/ui';
import { confirmar, executarComAlerta } from '../../hooks/useDados';
import { excluirEvento, salvarEvento } from '../../services/academico';
import { espaco } from '../../theme';
import { TIPOS_EVENTO } from '../../utils/constantes';
import { dataBRparaISO, formatarData, mascararData } from '../../utils/datas';

// Evento "vazio" para o cadastro novo: assim nunca lemos propriedades de undefined.
const EVENTO_NOVO = { id: null, titulo: '', descricao: '', tipo: 'prazo', data_inicio: null, data_fim: null, semestre: '' };

export default function EventoFormScreen({ navigation, route }) {
  const editando = Boolean(route.params?.evento);
  const evento = route.params?.evento ?? EVENTO_NOVO;
  const [titulo, setTitulo] = useState(evento.titulo);
  const [descricao, setDescricao] = useState(evento.descricao);
  const [tipo, setTipo] = useState(evento.tipo);
  const [inicio, setInicio] = useState(evento.data_inicio ? formatarData(evento.data_inicio) : '');
  const [fim, setFim] = useState(evento.data_fim ? formatarData(evento.data_fim) : '');
  const [semestre, setSemestre] = useState(evento.semestre);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editando ? 'Editar evento' : 'Novo evento' });
  }, [navigation, editando]);

  async function salvar() {
    const dataInicio = dataBRparaISO(inicio);
    const dataFim = fim ? dataBRparaISO(fim) : null;
    const novosErros = {};
    if (!titulo.trim()) novosErros.titulo = 'Informe o título.';
    if (!dataInicio) novosErros.inicio = 'Data inválida (use DD/MM/AAAA).';
    if (fim && !dataFim) novosErros.fim = 'Data inválida (use DD/MM/AAAA).';
    if (dataInicio && dataFim && dataFim < dataInicio) novosErros.fim = 'O fim deve ser depois do início.';
    if (!/^\d{4}-[12]$/.test(semestre.trim())) novosErros.semestre = 'Use o formato AAAA-1 ou AAAA-2.';
    setErros(novosErros);
    if (Object.keys(novosErros).length) return;

    setSalvando(true);
    const ok = await executarComAlerta(() =>
      salvarEvento({ id: evento.id, titulo, descricao, tipo, data_inicio: dataInicio, data_fim: dataFim, semestre })
    );
    setSalvando(false);
    if (ok) navigation.goBack();
  }

  function remover() {
    confirmar('Excluir evento', `Excluir "${evento.titulo}" do calendário?`, async () => {
      if (await executarComAlerta(() => excluirEvento(evento.id))) navigation.goBack();
    }, 'Excluir');
  }

  return (
    <Tela>
      <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} erro={erros.titulo} />
      <Selecao
        rotulo="Tipo"
        opcoes={TIPOS_EVENTO.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))}
        valor={tipo}
        onChange={setTipo}
      />
      <View style={styles.linha}>
        <Campo
          rotulo="Início"
          placeholder="DD/MM/AAAA"
          value={inicio}
          onChangeText={(t) => setInicio(mascararData(t))}
          keyboardType="number-pad"
          erro={erros.inicio}
          estilo={styles.flex}
        />
        <Campo
          rotulo="Fim (opcional)"
          placeholder="DD/MM/AAAA"
          value={fim}
          onChangeText={(t) => setFim(mascararData(t))}
          keyboardType="number-pad"
          erro={erros.fim}
          estilo={styles.flex}
        />
      </View>
      <Campo
        rotulo="Semestre"
        placeholder="2027-1"
        value={semestre}
        onChangeText={setSemestre}
        erro={erros.semestre}
        ajuda={tipo === 'matricula' ? 'Eventos de matrícula liberam a matrícula neste semestre durante o período.' : undefined}
      />
      <Campo rotulo="Descrição" value={descricao} onChangeText={setDescricao} multiline />
      <Botao titulo="Salvar" icone="checkmark" onPress={salvar} carregando={salvando} />
      {editando ? <Botao titulo="Excluir evento" icone="trash-outline" variante="perigo" onPress={remover} /> : null}
    </Tela>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: espaco.sm },
  flex: { flex: 1 },
});
