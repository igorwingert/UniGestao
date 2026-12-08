// Painel da turma: atalhos para notas, frequência e materiais, e resumo dos alunos.
import { useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso, Cartao, Carregando, Indicador, ItemLista, Linha, Secao, Tela, Texto } from '../../components/ui';
import { useDados } from '../../hooks/useDados';
import { buscarOferta } from '../../services/academico';
import { alertaDesempenho, mediaDe } from '../../services/regras';
import { listarAlunosDaTurma, listarMateriais } from '../../services/turmas';
import { cores } from '../../theme';
import { descreverHorario } from '../../utils/datas';

function formatar(v) {
  return v === null || v === undefined ? '—' : v.toFixed(1).replace('.', ',');
}

export default function TurmaScreen({ navigation, route }) {
  const { ofertaId } = route.params;
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const [oferta, alunos, materiais] = await Promise.all([
      buscarOferta(ofertaId),
      listarAlunosDaTurma(ofertaId),
      listarMateriais(ofertaId),
    ]);
    return { oferta, alunos, materiais };
  }, [ofertaId]);

  useLayoutEffect(() => {
    if (dados?.oferta) navigation.setOptions({ title: dados.oferta.codigo });
  }, [navigation, dados]);

  if (carregando || !dados) return <Carregando />;
  const { oferta, alunos, materiais } = dados;
  const emRisco = alunos.filter((a) => a.status === 'cursando' && alertaDesempenho(a.media, a.frequencia).length);

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <Cartao>
        <Texto negrito estilo={styles.titulo}>
          {oferta.nome}
        </Texto>
        <Texto secundario>
          {descreverHorario(oferta)} · {oferta.sala} · semestre {oferta.semestre}
        </Texto>
      </Cartao>

      <Linha>
        <Indicador rotulo="Alunos" valor={alunos.length} icone="people-outline" />
        <Indicador rotulo="Média da turma" valor={formatar(mediaDe(alunos.map((a) => a.media)))} icone="stats-chart-outline" />
        <Indicador
          rotulo="Freq. média"
          valor={`${mediaDe(alunos.map((a) => a.frequencia))?.toFixed(0) ?? '—'}%`}
          icone="checkmark-done-outline"
          cor={cores.sucesso}
        />
      </Linha>

      {oferta.encerrada ? (
        <Aviso tom="success" icone="lock-closed-outline">
          Turma encerrada: médias e situações finais já foram consolidadas.
        </Aviso>
      ) : null}

      <Secao titulo="Diário de classe">
        <ItemLista
          icone="create-outline"
          titulo="Lançar notas"
          subtitulo="P1, P2, trabalho e consolidação da turma"
          onPress={() => navigation.navigate('Notas', { ofertaId })}
        />
        <ItemLista
          icone="checkbox-outline"
          corIcone={cores.sucesso}
          titulo="Frequência"
          subtitulo="Registrar aulas e fazer a chamada"
          onPress={() => navigation.navigate('Frequencia', { ofertaId })}
        />
        <ItemLista
          icone="folder-open-outline"
          corIcone={cores.alerta}
          titulo="Materiais didáticos"
          subtitulo={`${materiais.length} publicado(s)`}
          onPress={() => navigation.navigate('Materiais', { ofertaId })}
        />
      </Secao>

      <Secao titulo={`Alunos (${alunos.length})`}>
        {emRisco.length ? (
          <Aviso tom="warning" icone="warning-outline">
            {emRisco.length} aluno(s) com nota ou frequência abaixo do mínimo.
          </Aviso>
        ) : null}
        <Cartao>
          {alunos.map((a, i) => {
            const alerta = a.status === 'cursando' && alertaDesempenho(a.media, a.frequencia).length > 0;
            return (
              <View key={a.id} style={[styles.aluno, i > 0 && styles.divisor]}>
                <View style={styles.flex}>
                  <Texto negrito>{a.aluno}</Texto>
                  <Texto secundario>RA {a.ra}</Texto>
                </View>
                <View style={styles.numeros}>
                  <Texto negrito estilo={alerta ? { color: cores.perigo } : undefined}>{formatar(a.media)}</Texto>
                  <Texto secundario>{a.frequencia === null ? '—' : `${a.frequencia.toFixed(0)}%`}</Texto>
                </View>
              </View>
            );
          })}
        </Cartao>
      </Secao>
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titulo: { fontSize: 17 },
  aluno: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  divisor: { borderTopWidth: 1, borderTopColor: cores.borda },
  numeros: { alignItems: 'flex-end' },
});
