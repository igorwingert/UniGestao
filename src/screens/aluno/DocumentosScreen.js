// R5 – O aluno solicita documentos acadêmicos e baixa os já emitidos.
import { useState } from 'react';

import { Aviso, Botao, Campo, Cartao, Carregando, EtiquetaStatus, Linha, Secao, Selecao, Tela, Texto, Vazio } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { baixarDocumento } from '../../services/documentosPdf';
import { listarDocumentosDoAluno, solicitarDocumento } from '../../services/servicos';
import { TIPOS_DOCUMENTO, rotuloDocumento } from '../../utils/constantes';
import { formatarDataHora } from '../../utils/datas';

export default function DocumentosScreen() {
  const { usuario } = useAuth();
  const [tipo, setTipo] = useState(TIPOS_DOCUMENTO[0].valor);
  const [finalidade, setFinalidade] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [baixando, setBaixando] = useState(null);
  const { dados, carregando, atualizando, atualizar, recarregar } = useDados(() => listarDocumentosDoAluno(usuario.id));

  if (carregando || !dados) return <Carregando />;

  async function pedir() {
    setEnviando(true);
    const ok = await executarComAlerta(
      () => solicitarDocumento(usuario.id, tipo, finalidade),
      'Pedido enviado à secretaria. Você será avisado aqui quando o documento for emitido.'
    );
    setEnviando(false);
    if (ok) {
      setFinalidade('');
      recarregar();
    }
  }

  async function baixar(doc) {
    setBaixando(doc.id);
    await baixarDocumento(doc);
    setBaixando(null);
  }

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <Cartao>
        <Texto negrito>Novo pedido</Texto>
        <Selecao
          opcoes={TIPOS_DOCUMENTO.map((d) => ({ valor: d.valor, rotulo: d.rotulo }))}
          valor={tipo}
          onChange={setTipo}
        />
        <Texto secundario>{TIPOS_DOCUMENTO.find((d) => d.valor === tipo)?.descricao}</Texto>
        <Campo
          rotulo="Finalidade (opcional)"
          placeholder="Ex.: estágio, bolsa, transporte"
          value={finalidade}
          onChangeText={setFinalidade}
        />
        <Botao titulo="Solicitar documento" icone="send-outline" onPress={pedir} carregando={enviando} />
      </Cartao>

      <Secao titulo="Meus pedidos">
        {dados.length === 0 ? <Vazio icone="newspaper-outline" titulo="Nenhum documento solicitado" /> : null}
        {dados.map((doc) => (
          <Cartao key={doc.id}>
            <Linha>
              <Texto negrito estilo={{ flex: 1 }}>
                {rotuloDocumento(doc.tipo)}
              </Texto>
              <EtiquetaStatus status={doc.status} />
            </Linha>
            <Texto secundario>
              Pedido em {formatarDataHora(doc.criado_em)}
              {doc.finalidade ? ` · ${doc.finalidade}` : ''}
            </Texto>
            {doc.status === 'emitido' ? (
              <>
                <Texto secundario>
                  Emitido em {formatarDataHora(doc.atualizado_em)} · código {doc.codigo_verificacao}
                </Texto>
                <Botao
                  titulo="Baixar PDF"
                  icone="download-outline"
                  variante="secundario"
                  compacto
                  carregando={baixando === doc.id}
                  onPress={() => baixar(doc)}
                />
              </>
            ) : null}
            {doc.status === 'indeferido' ? <Aviso tom="danger">{doc.observacao}</Aviso> : null}
          </Cartao>
        ))}
      </Secao>
    </Tela>
  );
}
