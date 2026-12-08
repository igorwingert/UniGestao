// R9 – O aluno acompanha notas, médias e frequência das disciplinas do semestre.
import { StyleSheet, Text, View } from 'react-native';

import {
  BarraProgresso,
  Botao,
  Cartao,
  Carregando,
  EtiquetaStatus,
  Etiqueta,
  Indicador,
  Linha,
  Secao,
  Tela,
  Texto,
  Vazio,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { lerSemestres } from '../../database/db';
import { useDados } from '../../hooks/useDados';
import { listarMatriculasDoAluno, obterHistorico } from '../../services/academico';
import { FREQUENCIA_MINIMA, MEDIA_APROVACAO, alertaDesempenho } from '../../services/regras';
import { cores, espaco } from '../../theme';

function formatar(valor) {
  return valor === null || valor === undefined ? '—' : valor.toFixed(1).replace('.', ',');
}

function corDaMedia(media) {
  if (media === null || media === undefined) return cores.textoSecundario;
  return media >= MEDIA_APROVACAO ? cores.sucesso : cores.perigo;
}

export default function DesempenhoScreen({ navigation }) {
  const { usuario } = useAuth();
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const { atual } = await lerSemestres();
    const [matriculas, historico] = await Promise.all([
      listarMatriculasDoAluno(usuario.id, atual),
      obterHistorico(usuario.id),
    ]);
    return { semestre: atual, matriculas, historico };
  });

  if (carregando || !dados) return <Carregando />;
  const { matriculas, historico } = dados;
  const semestresComCR = historico.semestres.filter((s) => s.cr !== null);

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <Linha>
        <Indicador rotulo="CR geral" valor={historico.cr?.toFixed(2).replace('.', ',') ?? '—'} icone="ribbon-outline" />
        <Indicador rotulo="CH aprovada" valor={`${historico.chAprovada} h`} icone="hourglass-outline" cor={cores.sucesso} />
        <Indicador rotulo="Aprovações" valor={historico.totalAprovadas} icone="checkmark-circle-outline" cor={cores.info} />
      </Linha>

      {semestresComCR.length > 0 ? (
        <Cartao>
          <Texto negrito>Evolução do CR por semestre</Texto>
          <View style={styles.grafico}>
            {semestresComCR.map((s) => (
              <View key={s.semestre} style={styles.colunaGrafico}>
                <Text style={styles.valorGrafico}>{s.cr.toFixed(1)}</Text>
                <View style={styles.trilho}>
                  <View
                    style={[styles.barraGrafico, { height: `${s.cr * 10}%`, backgroundColor: corDaMedia(s.cr) }]}
                  />
                </View>
                <Text style={styles.rotuloGrafico}>{s.semestre}</Text>
              </View>
            ))}
          </View>
        </Cartao>
      ) : null}

      <Secao titulo={`Semestre ${dados.semestre}`} acao="Histórico" onAcao={() => navigation.navigate('Historico')}>
        {matriculas.length === 0 ? (
          <Vazio icone="book-outline" titulo="Sem disciplinas neste semestre" />
        ) : null}
        {matriculas.map((m) => {
          const alertas = alertaDesempenho(m.media, m.frequencia);
          return (
            <Cartao key={m.id} onPress={() => navigation.navigate('DisciplinaAluno', { matriculaId: m.id })}>
              <Linha estilo={styles.topo}>
                <View style={styles.flex}>
                  <Texto secundario>{m.codigo}</Texto>
                  <Texto negrito>{m.nome}</Texto>
                </View>
                <EtiquetaStatus status={m.status} />
              </Linha>
              <Linha estilo={styles.notas}>
                {[
                  ['P1', m.nota1],
                  ['P2', m.nota2],
                  ['Trab.', m.nota3],
                ].map(([rotulo, nota]) => (
                  <View key={rotulo} style={styles.nota}>
                    <Text style={styles.notaRotulo}>{rotulo}</Text>
                    <Text style={styles.notaValor}>{formatar(nota)}</Text>
                  </View>
                ))}
                <View style={[styles.nota, styles.notaMedia]}>
                  <Text style={styles.notaRotulo}>{m.encerrada ? 'Final' : 'Parcial'}</Text>
                  <Text style={[styles.notaValor, { color: corDaMedia(m.media) }]}>{formatar(m.media)}</Text>
                </View>
              </Linha>
              <Linha>
                <Texto secundario estilo={styles.flex}>
                  Frequência {m.frequencia === null ? '—' : `${m.frequencia.toFixed(0)}%`} · {m.faltas} falta(s) em{' '}
                  {m.total_aulas} aula(s)
                </Texto>
              </Linha>
              <BarraProgresso
                valor={m.frequencia ?? 0}
                cor={m.frequencia !== null && m.frequencia < FREQUENCIA_MINIMA ? cores.perigo : cores.sucesso}
              />
              {alertas.length ? (
                <Linha>
                  {alertas.includes('nota') ? <Etiqueta rotulo={`Média abaixo de ${MEDIA_APROVACAO}`} tom="warning" /> : null}
                  {alertas.includes('frequencia') ? (
                    <Etiqueta rotulo={`Frequência abaixo de ${FREQUENCIA_MINIMA}%`} tom="danger" />
                  ) : null}
                </Linha>
              ) : null}
            </Cartao>
          );
        })}
      </Secao>

      <Texto secundario>
        Critérios: aprovação com média final ≥ {MEDIA_APROVACAO} (P1, P2 e trabalho com pesos iguais) e frequência ≥{' '}
        {FREQUENCIA_MINIMA}%.
      </Texto>
      <Botao titulo="Ver histórico completo" variante="secundario" icone="document-text-outline" onPress={() => navigation.navigate('Historico')} />
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topo: { alignItems: 'flex-start' },
  notas: { gap: espaco.sm },
  nota: { flex: 1, backgroundColor: cores.fundo, borderRadius: 8, paddingVertical: 6, alignItems: 'center' },
  notaMedia: { backgroundColor: cores.primariaClara },
  notaRotulo: { fontSize: 11, color: cores.textoSecundario },
  notaValor: { fontSize: 17, fontWeight: '800', color: cores.texto },
  grafico: { flexDirection: 'row', alignItems: 'flex-end', gap: espaco.md, height: 150, marginTop: espaco.sm },
  colunaGrafico: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  trilho: { flex: 1, width: 28, justifyContent: 'flex-end', backgroundColor: cores.fundo, borderRadius: 6, overflow: 'hidden' },
  barraGrafico: { width: '100%', borderRadius: 6 },
  valorGrafico: { fontSize: 12, fontWeight: '700', color: cores.texto },
  rotuloGrafico: { fontSize: 11, color: cores.textoSecundario },
});
