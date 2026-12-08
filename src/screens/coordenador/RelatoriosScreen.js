// R10 – Relatórios institucionais emitidos pela coordenação (tela + PDF).
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  BarraProgresso,
  Botao,
  Cartao,
  Carregando,
  Etiqueta,
  Indicador,
  Linha,
  Secao,
  Selecao,
  Tela,
  Texto,
} from '../../components/ui';
import { useDados } from '../../hooks/useDados';
import { gerarECompartilharPdf, htmlRelatorio } from '../../services/pdf';
import { gerarRelatorio, listarSemestres } from '../../services/relatorios';
import { MEDIA_APROVACAO } from '../../services/regras';
import { cores, espaco } from '../../theme';
import { infoStatus } from '../../utils/constantes';
import { lerSemestres } from '../../database/db';

function fmt(valor, sufixo = '') {
  return valor === null || valor === undefined ? '—' : `${valor.toFixed(1).replace('.', ',')}${sufixo}`;
}

function Contagem({ titulo, dados }) {
  const itens = Object.entries(dados);
  return (
    <Cartao>
      <Texto negrito>{titulo}</Texto>
      <Linha estilo={styles.contagem}>
        {itens.length === 0 ? <Texto secundario>Nenhum registro.</Texto> : null}
        {itens.map(([chave, total]) => (
          <Etiqueta key={chave} rotulo={`${infoStatus(chave).rotulo}: ${total}`} tom={infoStatus(chave).tom} />
        ))}
      </Linha>
    </Cartao>
  );
}

export default function RelatoriosScreen() {
  const [semestre, setSemestre] = useState(null);
  const [gerando, setGerando] = useState(false);
  const { dados: semestres } = useDados(listarSemestres);

  // Começa pelo semestre em curso.
  useEffect(() => {
    lerSemestres().then((s) => setSemestre((atual) => atual ?? s.atual));
  }, []);

  const { dados: rel, carregando } = useDados(() => (semestre ? gerarRelatorio(semestre) : null), [semestre]);

  if (!semestres || !semestre || carregando || !rel) return <Carregando />;
  const r = rel.resumo;

  async function exportar() {
    setGerando(true);
    await gerarECompartilharPdf(htmlRelatorio(rel), `Relatório ${rel.semestre}`);
    setGerando(false);
  }

  return (
    <Tela>
      <Selecao opcoes={semestres.map((s) => ({ valor: s, rotulo: s }))} valor={semestre} onChange={setSemestre} />

      <Linha>
        <Indicador rotulo="Turmas" valor={r.turmas} icone="easel-outline" />
        <Indicador rotulo="Matrículas" valor={r.matriculas} icone="people-outline" />
        <Indicador rotulo="Alunos" valor={r.alunos} icone="person-outline" />
      </Linha>
      <Linha>
        <Indicador rotulo="Média geral" valor={fmt(r.mediaGeral)} cor={cores.info} />
        <Indicador rotulo="Freq. média" valor={fmt(r.frequenciaMedia, '%')} cor={cores.sucesso} />
        <Indicador
          rotulo={r.taxaAprovacao === null ? 'Aprovação (em curso)' : 'Aprovação'}
          valor={fmt(r.taxaAprovacao, '%')}
          cor={cores.alerta}
        />
      </Linha>
      <Cartao>
        <Linha>
          <Texto negrito estilo={styles.flex}>
            Ocupação de vagas
          </Texto>
          <Texto>{fmt(r.ocupacao, '%')}</Texto>
        </Linha>
        <BarraProgresso valor={r.ocupacao ?? 0} />
      </Cartao>

      <Botao titulo="Exportar relatório em PDF" icone="download-outline" onPress={exportar} carregando={gerando} />

      <Secao titulo="Desempenho por disciplina">
        {rel.porDisciplina.map((d) => (
          <Cartao key={d.id}>
            <Linha>
              <Texto negrito estilo={styles.flex}>
                {d.codigo} · {d.nome}
              </Texto>
              {d.encerrada ? <Etiqueta rotulo="Encerrada" tom="success" /> : <Etiqueta rotulo="Em curso" tom="info" />}
            </Linha>
            <Texto secundario>
              {d.professor} · {d.matriculados}/{d.vagas} alunos
            </Texto>
            <View style={styles.metricas}>
              <View style={styles.metrica}>
                <Texto secundario>Média</Texto>
                <Texto negrito estilo={{ color: d.media !== null && d.media < MEDIA_APROVACAO ? cores.perigo : cores.texto }}>
                  {fmt(d.media)}
                </Texto>
              </View>
              <View style={styles.metrica}>
                <Texto secundario>Frequência</Texto>
                <Texto negrito>{fmt(d.frequencia, '%')}</Texto>
              </View>
              <View style={styles.metrica}>
                <Texto secundario>Aprovação</Texto>
                <Texto negrito>{d.taxaAprovacao === null ? 'em curso' : fmt(d.taxaAprovacao, '%')}</Texto>
              </View>
            </View>
          </Cartao>
        ))}
      </Secao>

      <Secao titulo={`Alunos em risco (${rel.emRisco.length})`}>
        {rel.emRisco.length === 0 ? <Texto secundario>Nenhum aluno em risco neste semestre.</Texto> : null}
        {rel.emRisco.map((m) => (
          <Cartao key={m.id}>
            <Texto negrito>{m.aluno}</Texto>
            <Texto secundario>
              {m.codigo} · média {fmt(m.media)} · freq. {fmt(m.frequencia, '%')}
            </Texto>
            <Linha>
              {m.alertas.includes('nota') ? <Etiqueta rotulo="Nota" tom="warning" /> : null}
              {m.alertas.includes('frequencia') ? <Etiqueta rotulo="Frequência" tom="danger" /> : null}
            </Linha>
          </Cartao>
        ))}
      </Secao>

      <Secao titulo="Processos acadêmicos (geral)">
        <Contagem titulo="TCC por etapa" dados={rel.tcc} />
        <Contagem titulo="Solicitações por status" dados={rel.solicitacoes} />
        <Contagem titulo="Documentos por status" dados={rel.documentos} />
      </Secao>
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contagem: { flexWrap: 'wrap', gap: 6 },
  metricas: { flexDirection: 'row', gap: espaco.sm, marginTop: 4 },
  metrica: { flex: 1, backgroundColor: cores.fundo, borderRadius: 8, padding: espaco.sm },
});
