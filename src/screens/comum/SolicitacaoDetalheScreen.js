// R12 – Detalhe de uma solicitação: andamento (linha do tempo) e resposta da gestão.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Botao, Campo, Cartao, Carregando, EtiquetaStatus, ItemLista, Linha, Secao, Selecao, Tela, Texto } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { abrirArquivo } from '../../services/arquivos';
import { buscarSolicitacao, registrarAndamento } from '../../services/servicos';
import { cores, espaco } from '../../theme';
import { PAPEIS, infoStatus, rotuloSolicitacao } from '../../utils/constantes';
import { formatarDataHora } from '../../utils/datas';

const STATUS_GESTAO = ['em_analise', 'deferida', 'indeferida'];

export default function SolicitacaoDetalheScreen({ route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const gestao = ['secretaria', 'coordenador'].includes(usuario.papel);
  const [status, setStatus] = useState('em_analise');
  const [mensagem, setMensagem] = useState('');
  const [salvando, setSalvando] = useState(false);
  const { dados: s, carregando, recarregar } = useDados(() => buscarSolicitacao(id), [id]);

  if (carregando || !s) return <Carregando />;
  const concluida = ['deferida', 'indeferida'].includes(s.status);

  async function responder(statusEscolhido = status) {
    setSalvando(true);
    const ok = await executarComAlerta(() =>
      registrarAndamento({ solicitacaoId: id, autorId: usuario.id, status: statusEscolhido, mensagem })
    );
    setSalvando(false);
    if (ok) {
      setMensagem('');
      recarregar();
    }
  }

  return (
    <Tela>
      <Cartao>
        <Linha>
          <Texto secundario estilo={styles.flex}>
            {rotuloSolicitacao(s.tipo)}
          </Texto>
          <EtiquetaStatus status={s.status} />
        </Linha>
        <Texto negrito estilo={styles.assunto}>{s.assunto}</Texto>
        {gestao ? (
          <Texto secundario>
            {s.aluno} · RA {s.ra}
          </Texto>
        ) : null}
        <Texto>{s.descricao}</Texto>
        <Texto secundario>Aberta em {formatarDataHora(s.criado_em)}</Texto>
      </Cartao>

      {s.anexo_uri ? (
        <ItemLista icone="attach-outline" titulo={s.anexo_nome || 'Anexo'} subtitulo="Toque para abrir" onPress={() => abrirArquivo(s.anexo_uri)} />
      ) : null}

      <Secao titulo="Andamento">
        <Cartao>
          {s.andamentos.map((a, indice) => {
            const info = infoStatus(a.status);
            return (
              <View key={a.id} style={styles.passo}>
                <View style={styles.marcador}>
                  <Ionicons name="ellipse" size={12} color={cores.primaria} />
                  {indice < s.andamentos.length - 1 ? <View style={styles.trilho} /> : null}
                </View>
                <View style={styles.flex}>
                  <Texto negrito>{info.rotulo}</Texto>
                  {a.mensagem ? <Texto>{a.mensagem}</Texto> : null}
                  <Texto secundario>
                    {a.autor} ({PAPEIS[a.papel]}) · {formatarDataHora(a.criado_em)}
                  </Texto>
                </View>
              </View>
            );
          })}
        </Cartao>
      </Secao>

      {gestao && !concluida ? (
        <Secao titulo="Responder">
          <Cartao>
            <Selecao
              opcoes={STATUS_GESTAO.map((v) => ({ valor: v, rotulo: infoStatus(v).rotulo }))}
              valor={status}
              onChange={setStatus}
            />
            <Campo
              rotulo="Mensagem ao aluno"
              value={mensagem}
              onChangeText={setMensagem}
              multiline
              placeholder={status === 'em_analise' ? 'Ex.: encaminhado ao professor' : 'Resposta final'}
            />
            <Botao titulo="Registrar andamento" icone="checkmark" onPress={() => responder()} carregando={salvando} />
          </Cartao>
        </Secao>
      ) : null}

      {!gestao && !concluida ? (
        <Secao titulo="Complementar informação">
          <Cartao>
            <Campo value={mensagem} onChangeText={setMensagem} multiline placeholder="Escreva uma mensagem para a secretaria" />
            <Botao
              titulo="Enviar mensagem"
              variante="secundario"
              icone="chatbubble-outline"
              desabilitado={!mensagem.trim()}
              carregando={salvando}
              onPress={() => responder(s.status)}
            />
          </Cartao>
        </Secao>
      ) : null}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  assunto: { fontSize: 17 },
  passo: { flexDirection: 'row', gap: espaco.md },
  marcador: { alignItems: 'center', paddingTop: 4, width: 14 },
  trilho: { width: 2, flex: 1, backgroundColor: cores.borda, marginVertical: 2, minHeight: 24 },
});
