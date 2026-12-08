// R11 – TCC do aluno: proposta, acompanhamento das etapas e envio de entregas.
import { useState } from 'react';

import { CartaoEntrega, ResumoTcc } from '../../components/TccComponentes';
import { Aviso, Botao, Campo, Cartao, Carregando, ItemLista, Secao, Selecao, Tela, Texto } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { escolherArquivo, salvarNoApp } from '../../services/arquivos';
import { listarProfessores } from '../../services/auth';
import { buscarTccDoAluno, enviarEntregaTcc, enviarPropostaTcc, listarEntregas } from '../../services/servicos';

function FormularioProposta({ professores, onEnviada, recusada }) {
  const { usuario } = useAuth();
  const [orientador, setOrientador] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [resumo, setResumo] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setEnviando(true);
    const ok = await executarComAlerta(
      () => enviarPropostaTcc({ alunoId: usuario.id, orientadorId: orientador, titulo, resumo }),
      'Proposta enviada ao orientador.'
    );
    setEnviando(false);
    if (ok) onEnviada();
  }

  return (
    <>
      {recusada ? (
        <Aviso tom="danger" icone="close-circle-outline">
          Sua proposta anterior foi recusada: {recusada.observacao || 'sem observação'}. Envie uma nova proposta.
        </Aviso>
      ) : (
        <Aviso>Você ainda não tem TCC cadastrado. Envie sua proposta para um professor orientador.</Aviso>
      )}
      <Cartao>
        <Texto negrito>Proposta de TCC</Texto>
        <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} />
        <Campo rotulo="Resumo / objetivos" value={resumo} onChangeText={setResumo} multiline />
        <Selecao
          rotulo="Orientador"
          opcoes={professores.map((p) => ({ valor: p.id, rotulo: p.nome }))}
          valor={orientador}
          onChange={setOrientador}
        />
        <Botao titulo="Enviar proposta" icone="send-outline" onPress={enviar} carregando={enviando} />
      </Cartao>
    </>
  );
}

function FormularioEntrega({ tccId, onEnviada }) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setEnviando(true);
    const ok = await executarComAlerta(async () => {
      const uri = arquivo ? await salvarNoApp(arquivo.uri, arquivo.nome, 'tcc') : null;
      await enviarEntregaTcc({ tccId, titulo, descricao, arquivoUri: uri, arquivoNome: arquivo?.nome });
    }, 'Entrega enviada ao orientador.');
    setEnviando(false);
    if (ok) {
      setTitulo('');
      setDescricao('');
      setArquivo(null);
      onEnviada();
    }
  }

  return (
    <Cartao>
      <Texto negrito>Nova entrega</Texto>
      <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} placeholder="Ex.: Capítulo 3 – Metodologia" />
      <Campo rotulo="Comentário" value={descricao} onChangeText={setDescricao} multiline />
      {arquivo ? (
        <ItemLista
          icone="document-attach-outline"
          titulo={arquivo.nome}
          subtitulo="Toque para remover"
          onPress={() => setArquivo(null)}
          mostrarSeta={false}
        />
      ) : (
        <Botao
          titulo="Anexar arquivo (PDF, DOCX…)"
          icone="attach-outline"
          variante="contorno"
          compacto
          onPress={async () => setArquivo(await escolherArquivo())}
        />
      )}
      <Botao titulo="Enviar entrega" icone="cloud-upload-outline" onPress={enviar} carregando={enviando} />
    </Cartao>
  );
}

export default function TccAlunoScreen() {
  const { usuario } = useAuth();
  const { dados, carregando, atualizando, atualizar, recarregar } = useDados(async () => {
    const [tcc, professores] = await Promise.all([buscarTccDoAluno(usuario.id), listarProfessores()]);
    const entregas = tcc ? await listarEntregas(tcc.id) : [];
    return { tcc, professores, entregas };
  });

  if (carregando || !dados) return <Carregando />;
  const { tcc, professores, entregas } = dados;

  if (!tcc || tcc.etapa === 'recusada') {
    return (
      <Tela>
        <FormularioProposta professores={professores} recusada={tcc} onEnviada={recarregar} />
      </Tela>
    );
  }

  const podeEntregar = ['em_desenvolvimento', 'defesa_agendada'].includes(tcc.etapa);

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <ResumoTcc tcc={tcc} />
      {tcc.etapa === 'proposta' ? (
        <Aviso tom="warning" icone="hourglass-outline">
          Aguardando o aceite do orientador.
        </Aviso>
      ) : null}
      {podeEntregar ? <FormularioEntrega tccId={tcc.id} onEnviada={recarregar} /> : null}
      <Secao titulo={`Entregas (${entregas.length})`}>
        {entregas.length === 0 ? <Texto secundario>Nenhuma entrega enviada.</Texto> : null}
        {entregas.map((e) => (
          <CartaoEntrega key={e.id} entrega={e} />
        ))}
      </Secao>
    </Tela>
  );
}
