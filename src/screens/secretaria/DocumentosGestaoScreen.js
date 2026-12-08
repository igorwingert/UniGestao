// R5 – A secretaria emite (ou indefere) os documentos pedidos pelos alunos.
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Botao, Campo, Cartao, Carregando, EtiquetaStatus, Linha, Selecao, Texto, Vazio, estilos } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { baixarDocumento } from '../../services/documentosPdf';
import { emitirDocumento, indeferirDocumento, listarDocumentos } from '../../services/servicos';
import { espaco } from '../../theme';
import { rotuloDocumento } from '../../utils/constantes';
import { formatarDataHora } from '../../utils/datas';

function CartaoDocumento({ doc, onAtualizado }) {
  const { usuario } = useAuth();
  const [motivo, setMotivo] = useState('');
  const [indeferindo, setIndeferindo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function executar(acao, mensagem) {
    setOcupado(true);
    const ok = await executarComAlerta(acao, mensagem);
    setOcupado(false);
    if (ok) onAtualizado();
  }

  return (
    <Cartao>
      <Linha>
        <Texto negrito estilo={estilos.flex}>
          {rotuloDocumento(doc.tipo)}
        </Texto>
        <EtiquetaStatus status={doc.status} />
      </Linha>
      <Texto>
        {doc.aluno} · RA {doc.ra}
      </Texto>
      <Texto secundario>
        Pedido em {formatarDataHora(doc.criado_em)}
        {doc.finalidade ? ` · ${doc.finalidade}` : ''}
      </Texto>

      {doc.status === 'pendente' && !indeferindo ? (
        <View style={styles.botoes}>
          <Botao titulo="Indeferir" variante="perigo" compacto estilo={estilos.flex} onPress={() => setIndeferindo(true)} />
          <Botao
            titulo="Emitir"
            variante="sucesso"
            icone="checkmark"
            compacto
            estilo={estilos.flex}
            carregando={ocupado}
            onPress={() => executar(() => emitirDocumento(doc.id, usuario.id), 'Documento emitido. O aluno já pode baixá-lo.')}
          />
        </View>
      ) : null}

      {indeferindo ? (
        <>
          <Campo value={motivo} onChangeText={setMotivo} placeholder="Motivo do indeferimento" multiline />
          <View style={styles.botoes}>
            <Botao titulo="Voltar" variante="secundario" compacto estilo={estilos.flex} onPress={() => setIndeferindo(false)} />
            <Botao
              titulo="Confirmar"
              variante="perigo"
              compacto
              estilo={estilos.flex}
              carregando={ocupado}
              onPress={() => executar(() => indeferirDocumento(doc.id, usuario.id, motivo))}
            />
          </View>
        </>
      ) : null}

      {doc.status === 'emitido' ? (
        <>
          <Texto secundario>
            Emitido por {doc.emitido_por_nome} em {formatarDataHora(doc.atualizado_em)} · {doc.codigo_verificacao}
          </Texto>
          <Botao titulo="Ver PDF" icone="document-outline" variante="secundario" compacto onPress={() => baixarDocumento(doc)} />
        </>
      ) : null}
      {doc.status === 'indeferido' ? <Texto secundario>Motivo: {doc.observacao}</Texto> : null}
    </Cartao>
  );
}

export default function DocumentosGestaoScreen() {
  const [filtro, setFiltro] = useState('pendente');
  const { dados, carregando, atualizando, atualizar, recarregar } = useDados(() => listarDocumentos());

  if (carregando || !dados) return <Carregando />;
  const lista = dados.filter((d) => filtro === 'todos' || d.status === filtro);
  const contar = (s) => dados.filter((d) => d.status === s).length;

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={lista}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <View style={{ marginBottom: espaco.md }}>
          <Selecao
            opcoes={[
              { valor: 'pendente', rotulo: `Pendentes (${contar('pendente')})` },
              { valor: 'emitido', rotulo: `Emitidos (${contar('emitido')})` },
              { valor: 'indeferido', rotulo: `Indeferidos (${contar('indeferido')})` },
              { valor: 'todos', rotulo: 'Todos' },
            ]}
            valor={filtro}
            onChange={setFiltro}
          />
        </View>
      }
      ListEmptyComponent={<Vazio icone="checkmark-done-outline" titulo="Nenhum documento neste filtro" />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
      renderItem={({ item }) => <CartaoDocumento doc={item} onAtualizado={recarregar} />}
    />
  );
}

const styles = StyleSheet.create({
  botoes: { flexDirection: 'row', gap: espaco.sm },
});
