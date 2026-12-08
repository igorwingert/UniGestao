// Formulário para o professor propor uma oferta de disciplina (vai para aprovação – R3).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Botao, Campo, Carregando, Selecao, Tela, Texto } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { lerSemestres } from '../../database/db';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { listarDisciplinas, proporOferta } from '../../services/academico';
import { espaco } from '../../theme';
import { DIAS_SEMANA_CURTO, horaValida, mascararHora } from '../../utils/datas';

export default function NovaOfertaScreen({ navigation }) {
  const { usuario } = useAuth();
  const [disciplinaId, setDisciplinaId] = useState(null);
  const [dia, setDia] = useState(1);
  const [inicio, setInicio] = useState('19:00');
  const [fim, setFim] = useState('20:40');
  const [sala, setSala] = useState('');
  const [vagas, setVagas] = useState('30');
  const [salvando, setSalvando] = useState(false);
  const { dados, carregando } = useDados(async () => {
    const [disciplinas, semestres] = await Promise.all([listarDisciplinas(), lerSemestres()]);
    return { disciplinas, semestre: semestres.matricula };
  });

  if (carregando || !dados) return <Carregando />;

  async function enviar() {
    setSalvando(true);
    const ok = await executarComAlerta(async () => {
      if (!horaValida(inicio) || !horaValida(fim)) throw new Error('Horário inválido (use HH:MM).');
      await proporOferta({
        disciplinaId,
        professorId: usuario.id,
        semestre: dados.semestre,
        diaSemana: dia,
        horaInicio: inicio,
        horaFim: fim,
        sala,
        vagas: Number(vagas),
      });
    }, 'Proposta enviada para aprovação da coordenação.');
    setSalvando(false);
    if (ok) navigation.goBack();
  }

  return (
    <Tela>
      <Texto secundario>Semestre: {dados.semestre}</Texto>
      <Selecao
        rotulo="Disciplina"
        opcoes={dados.disciplinas.map((d) => ({ valor: d.id, rotulo: `${d.codigo} · ${d.nome}` }))}
        valor={disciplinaId}
        onChange={setDisciplinaId}
      />
      <Selecao
        rotulo="Dia da semana"
        opcoes={[1, 2, 3, 4, 5, 6].map((d) => ({ valor: d, rotulo: DIAS_SEMANA_CURTO[d] }))}
        valor={dia}
        onChange={setDia}
      />
      <View style={styles.linha}>
        <Campo
          rotulo="Início"
          value={inicio}
          onChangeText={(t) => setInicio(mascararHora(t))}
          keyboardType="number-pad"
          estilo={styles.flex}
        />
        <Campo
          rotulo="Término"
          value={fim}
          onChangeText={(t) => setFim(mascararHora(t))}
          keyboardType="number-pad"
          estilo={styles.flex}
        />
      </View>
      <View style={styles.linha}>
        <Campo rotulo="Sala" value={sala} onChangeText={setSala} placeholder="Ex.: Lab 2" estilo={styles.flex} />
        <Campo
          rotulo="Vagas"
          value={vagas}
          onChangeText={(t) => setVagas(t.replace(/\D/g, ''))}
          keyboardType="number-pad"
          estilo={styles.flex}
        />
      </View>
      <Botao titulo="Enviar para aprovação" icone="send-outline" onPress={enviar} carregando={salvando} />
    </Tela>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: espaco.sm },
  flex: { flex: 1 },
});
