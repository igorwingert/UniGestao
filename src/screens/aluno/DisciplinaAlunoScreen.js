// Detalhe de uma disciplina para o aluno: notas, diário de presença e materiais (R7, R9).
import { Ionicons } from '@expo/vector-icons';
import { useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Cartao, Carregando, EtiquetaStatus, ItemLista, Linha, Secao, Tela, Texto, Vazio } from '../../components/ui';
import { useDados } from '../../hooks/useDados';
import { buscarMatricula, listarPresencasDaMatricula } from '../../services/academico';
import { abrirArquivo, abrirLink } from '../../services/arquivos';
import { listarMateriais } from '../../services/turmas';
import { cores, espaco } from '../../theme';
import { descreverHorario, formatarData } from '../../utils/datas';

function formatar(valor) {
  return valor === null || valor === undefined ? '—' : valor.toFixed(1).replace('.', ',');
}

export default function DisciplinaAlunoScreen({ navigation, route }) {
  const { matriculaId } = route.params;
  const { dados, carregando } = useDados(async () => {
    const matricula = await buscarMatricula(matriculaId);
    const [presencas, materiais] = await Promise.all([
      listarPresencasDaMatricula(matriculaId),
      listarMateriais(matricula.oferta_id),
    ]);
    return { matricula, presencas, materiais };
  }, [matriculaId]);

  useLayoutEffect(() => {
    if (dados?.matricula) navigation.setOptions({ title: dados.matricula.codigo });
  }, [navigation, dados]);

  if (carregando || !dados) return <Carregando />;
  const { matricula: m, presencas, materiais } = dados;

  return (
    <Tela>
      <Cartao>
        <Texto negrito estilo={styles.titulo}>{m.nome}</Texto>
        <Texto secundario>
          {m.professor} · {descreverHorario(m)} · {m.sala}
        </Texto>
        <EtiquetaStatus status={m.status} />
      </Cartao>

      <Secao titulo="Notas">
        <Cartao>
          {[
            ['Prova 1', m.nota1],
            ['Prova 2', m.nota2],
            ['Trabalho', m.nota3],
            [m.encerrada ? 'Média final' : 'Média parcial', m.media],
          ].map(([rotulo, valor]) => (
            <Linha key={rotulo} estilo={styles.linhaNota}>
              <Texto estilo={styles.flex}>{rotulo}</Texto>
              <Texto negrito>{formatar(valor)}</Texto>
            </Linha>
          ))}
        </Cartao>
      </Secao>

      <Secao titulo={`Materiais didáticos (${materiais.length})`}>
        {materiais.length === 0 ? <Texto secundario>O professor ainda não publicou materiais.</Texto> : null}
        {materiais.map((mat) => (
          <ItemLista
            key={mat.id}
            icone={mat.tipo === 'link' ? 'link-outline' : 'document-attach-outline'}
            titulo={mat.titulo}
            subtitulo={mat.descricao || mat.nome_arquivo || mat.url}
            onPress={() => (mat.tipo === 'link' ? abrirLink(mat.url) : abrirArquivo(mat.url))}
          />
        ))}
      </Secao>

      <Secao titulo={`Frequência · ${m.frequencia === null ? '—' : `${m.frequencia.toFixed(0)}%`}`}>
        {presencas.length === 0 ? <Vazio icone="calendar-outline" titulo="Nenhuma aula registrada ainda" /> : null}
        {presencas.length > 0 ? (
          <Cartao>
            {presencas.map((p) => (
              <View key={p.data} style={styles.aula}>
                <Ionicons
                  name={p.presente ? 'checkmark-circle' : 'close-circle'}
                  size={18}
                  color={p.presente ? cores.sucesso : cores.perigo}
                />
                <Texto estilo={styles.data}>{formatarData(p.data)}</Texto>
                <Texto secundario estilo={styles.flex} numberOfLines={1}>
                  {p.conteudo}
                </Texto>
              </View>
            ))}
          </Cartao>
        ) : null}
      </Secao>
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titulo: { fontSize: 17 },
  linhaNota: { paddingVertical: 4 },
  aula: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: 4 },
  data: { width: 88 },
});
