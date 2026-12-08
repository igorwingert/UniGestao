// R12 – Abertura de solicitação, com anexo opcional (câmera, galeria ou arquivo).
import { useState } from 'react';

import { Aviso, Botao, Campo, Cartao, ItemLista, Selecao, Tela } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { executarComAlerta } from '../../hooks/useDados';
import { perguntarOrigemAnexo, salvarNoApp } from '../../services/arquivos';
import { abrirSolicitacao } from '../../services/servicos';
import { TIPOS_SOLICITACAO } from '../../utils/constantes';

const DICAS = {
  justificativa_falta: 'Anexe o atestado médico ou documento comprobatório (pode fotografar com a câmera).',
  aproveitamento: 'Anexe o histórico e a ementa da disciplina cursada em outra instituição.',
  revisao_nota: 'Informe a disciplina, a avaliação e o motivo do pedido de revisão.',
  trancamento: 'Informe a(s) disciplina(s) e o motivo do trancamento.',
};

export default function NovaSolicitacaoScreen({ navigation }) {
  const { usuario } = useAuth();
  const [tipo, setTipo] = useState('revisao_nota');
  const [assunto, setAssunto] = useState('');
  const [descricao, setDescricao] = useState('');
  const [anexo, setAnexo] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setEnviando(true);
    const ok = await executarComAlerta(async () => {
      // Copia o anexo para a pasta do app antes de gravar no banco.
      const anexoUri = anexo ? await salvarNoApp(anexo.uri, anexo.nome, 'anexos') : null;
      await abrirSolicitacao({ alunoId: usuario.id, tipo, assunto, descricao, anexoUri, anexoNome: anexo?.nome });
    }, 'Solicitação enviada. Acompanhe o andamento pela lista.');
    setEnviando(false);
    if (ok) navigation.goBack();
  }

  return (
    <Tela>
      <Selecao
        rotulo="Tipo de solicitação"
        opcoes={TIPOS_SOLICITACAO.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))}
        valor={tipo}
        onChange={setTipo}
      />
      {DICAS[tipo] ? <Aviso>{DICAS[tipo]}</Aviso> : null}
      <Campo rotulo="Assunto" value={assunto} onChangeText={setAssunto} placeholder="Resumo do pedido" />
      <Campo rotulo="Descrição" value={descricao} onChangeText={setDescricao} multiline placeholder="Explique o que você precisa" />

      {anexo ? (
        <Cartao>
          <ItemLista
            icone="attach-outline"
            titulo={anexo.nome}
            subtitulo="Anexo selecionado"
            direita={<Botao titulo="Remover" variante="perigo" compacto onPress={() => setAnexo(null)} />}
            mostrarSeta={false}
          />
        </Cartao>
      ) : (
        <Botao
          titulo="Adicionar anexo"
          icone="attach-outline"
          variante="contorno"
          onPress={() => perguntarOrigemAnexo((escolhido) => escolhido && setAnexo(escolhido))}
        />
      )}

      <Botao titulo="Enviar solicitação" icone="send-outline" onPress={enviar} carregando={enviando} />
    </Tela>
  );
}
