// Peças de interface do TCC compartilhadas entre aluno, orientador e coordenação.
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { cores, espaco } from '../theme';
import { ETAPAS_TCC, infoStatus } from '../utils/constantes';
import { formatarData, formatarDataHora } from '../utils/datas';
import { abrirArquivo } from '../services/arquivos';
import { Botao, Cartao, EtiquetaStatus, Linha, Texto } from './ui';

export function EtapasTcc({ etapa }) {
  if (etapa === 'recusada') return null;
  const atual = ETAPAS_TCC.indexOf(etapa);
  return (
    <View style={styles.etapas}>
      {ETAPAS_TCC.map((e, i) => {
        const feita = i < atual || etapa === 'concluido';
        const corrente = i === atual && etapa !== 'concluido';
        return (
          <View key={e} style={styles.etapa}>
            <View
              style={[
                styles.bolinha,
                feita && { backgroundColor: cores.sucesso, borderColor: cores.sucesso },
                corrente && { borderColor: cores.primaria, backgroundColor: cores.primariaClara },
              ]}>
              {feita ? <Ionicons name="checkmark" size={14} color="#FFF" /> : <Text style={styles.numero}>{i + 1}</Text>}
            </View>
            <Text style={[styles.rotuloEtapa, corrente && styles.rotuloAtual]} numberOfLines={2}>
              {infoStatus(e).rotulo}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function ResumoTcc({ tcc, mostrarAluno }) {
  return (
    <Cartao>
      <Linha estilo={{ alignItems: 'flex-start' }}>
        <Texto negrito estilo={{ flex: 1, fontSize: 16 }}>
          {tcc.titulo}
        </Texto>
        <EtiquetaStatus status={tcc.etapa} />
      </Linha>
      {mostrarAluno ? (
        <Texto secundario>
          Aluno: {tcc.aluno} · RA {tcc.ra}
        </Texto>
      ) : null}
      <Texto secundario>Orientador: {tcc.orientador}</Texto>
      <Texto>{tcc.resumo}</Texto>
      <EtapasTcc etapa={tcc.etapa} />
      {tcc.data_defesa ? (
        <View style={styles.defesa}>
          <Texto negrito>Defesa</Texto>
          <Texto secundario>
            {formatarData(tcc.data_defesa)} às {tcc.hora_defesa} · {tcc.local_defesa}
          </Texto>
          <Texto secundario>Banca: {tcc.banca}</Texto>
        </View>
      ) : null}
      {tcc.nota_final !== null && tcc.nota_final !== undefined ? (
        <Texto negrito>Nota final: {tcc.nota_final.toFixed(1).replace('.', ',')}</Texto>
      ) : null}
      {tcc.observacao ? <Texto secundario>Observação do orientador: {tcc.observacao}</Texto> : null}
    </Cartao>
  );
}

export function CartaoEntrega({ entrega, acao }) {
  return (
    <Cartao>
      <Texto negrito>{entrega.titulo}</Texto>
      <Texto secundario>Enviada em {formatarDataHora(entrega.criado_em)}</Texto>
      {entrega.descricao ? <Texto>{entrega.descricao}</Texto> : null}
      {entrega.arquivo_uri ? (
        <Botao
          titulo={entrega.arquivo_nome || 'Abrir arquivo'}
          icone="document-attach-outline"
          variante="secundario"
          compacto
          onPress={() => abrirArquivo(entrega.arquivo_uri)}
        />
      ) : null}
      {entrega.parecer ? (
        <View style={styles.parecer}>
          <Texto negrito>Parecer do orientador</Texto>
          <Texto>{entrega.parecer}</Texto>
          <Texto secundario>{formatarDataHora(entrega.parecer_em)}</Texto>
        </View>
      ) : (
        <Texto secundario>Aguardando parecer do orientador.</Texto>
      )}
      {acao}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  etapas: { flexDirection: 'row', marginTop: espaco.sm },
  etapa: { flex: 1, alignItems: 'center', gap: 4 },
  bolinha: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.cartao,
  },
  numero: { fontSize: 12, fontWeight: '700', color: cores.textoSecundario },
  rotuloEtapa: { fontSize: 10, textAlign: 'center', color: cores.textoSecundario },
  rotuloAtual: { color: cores.primaria, fontWeight: '700' },
  defesa: { backgroundColor: cores.alertaClaro, borderRadius: 8, padding: espaco.sm, gap: 2 },
  parecer: { backgroundColor: cores.primariaClara, borderRadius: 8, padding: espaco.sm, gap: 2 },
});
