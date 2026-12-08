// R4 – Geração do histórico escolar (consulta na tela e exportação em PDF).
// Usado pelo aluno (o próprio histórico) e pela secretaria/coordenação (qualquer aluno).
import { useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarraProgresso, Botao, Cartao, Carregando, EtiquetaStatus, Indicador, Linha, Secao, Tela, Texto, Vazio } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useDados } from '../../hooks/useDados';
import { obterHistorico, totalCargaHorariaCurso } from '../../services/academico';
import { gerarECompartilharPdf, htmlHistorico } from '../../services/pdf';
import { cores, espaco } from '../../theme';

function formatar(valor, casas = 1) {
  return valor === null || valor === undefined ? '—' : valor.toFixed(casas).replace('.', ',');
}

export default function HistoricoScreen({ navigation, route }) {
  const { usuario } = useAuth();
  const alunoId = route.params?.alunoId ?? usuario.id;
  const [gerando, setGerando] = useState(false);
  const { dados, carregando } = useDados(async () => {
    const [historico, chCurso] = await Promise.all([obterHistorico(alunoId), totalCargaHorariaCurso()]);
    return { historico, chCurso };
  }, [alunoId]);

  useLayoutEffect(() => {
    if (route.params?.alunoId && dados) navigation.setOptions({ title: dados.historico.aluno.nome });
  }, [navigation, route.params, dados]);

  if (carregando || !dados) return <Carregando />;
  const { historico, chCurso } = dados;
  const progresso = chCurso ? (historico.chAprovada / chCurso) * 100 : 0;

  async function exportar() {
    setGerando(true);
    await gerarECompartilharPdf(htmlHistorico(historico), `Histórico de ${historico.aluno.nome}`);
    setGerando(false);
  }

  return (
    <Tela>
      <Cartao>
        <Texto negrito>{historico.aluno.nome}</Texto>
        <Texto secundario>
          RA {historico.aluno.ra} · {historico.aluno.curso}
        </Texto>
        <Texto secundario>
          Integralização: {historico.chAprovada} de {chCurso} h ({progresso.toFixed(0)}%)
        </Texto>
        <BarraProgresso valor={progresso} />
      </Cartao>

      <Linha>
        <Indicador rotulo="CR" valor={formatar(historico.cr, 2)} />
        <Indicador rotulo="Aprovadas" valor={historico.totalAprovadas} cor={cores.sucesso} />
        <Indicador rotulo="Reprovações" valor={historico.totalReprovacoes} cor={cores.perigo} />
      </Linha>

      <Botao titulo="Exportar PDF" icone="download-outline" onPress={exportar} carregando={gerando} />

      {historico.semestres.length === 0 ? <Vazio titulo="Nenhuma disciplina cursada ainda" /> : null}

      {historico.semestres
        .slice()
        .reverse()
        .map((s) => (
          <Secao key={s.semestre} titulo={`${s.semestre}${s.cr !== null ? ` · CR ${formatar(s.cr, 2)}` : ''}`}>
            <Cartao>
              {s.disciplinas.map((d, indice) => (
                <View key={d.id} style={[styles.linha, indice > 0 && styles.divisor]}>
                  <View style={styles.flex}>
                    <Texto negrito numberOfLines={2}>
                      {d.codigo} · {d.nome}
                    </Texto>
                    <Texto secundario>
                      {d.carga_horaria} h · média {formatar(d.media)} · freq.{' '}
                      {d.frequencia === null ? '—' : `${d.frequencia.toFixed(0)}%`}
                    </Texto>
                  </View>
                  <EtiquetaStatus status={d.status} />
                </View>
              ))}
            </Cartao>
          </Secao>
        ))}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: espaco.sm },
  divisor: { borderTopWidth: 1, borderTopColor: cores.borda },
});
