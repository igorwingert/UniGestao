// R7 – O professor disponibiliza materiais didáticos (links ou arquivos) para a turma.
import { useState } from 'react';

import { Botao, Campo, Cartao, Carregando, ItemLista, Secao, Selecao, Tela, Texto } from '../../components/ui';
import { confirmar, executarComAlerta, useDados } from '../../hooks/useDados';
import { abrirArquivo, abrirLink, escolherArquivo, salvarNoApp } from '../../services/arquivos';
import { adicionarMaterial, excluirMaterial, listarMateriais } from '../../services/turmas';
import { cores } from '../../theme';
import { formatarDataHora } from '../../utils/datas';

export default function MateriaisScreen({ route }) {
  const { ofertaId } = route.params;
  const [tipo, setTipo] = useState('link');
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [url, setUrl] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const { dados, carregando, recarregar } = useDados(() => listarMateriais(ofertaId), [ofertaId]);

  if (carregando || !dados) return <Carregando />;

  async function publicar() {
    setSalvando(true);
    const ok = await executarComAlerta(async () => {
      let endereco = url;
      if (tipo === 'arquivo') {
        if (!arquivo) throw new Error('Escolha um arquivo.');
        endereco = await salvarNoApp(arquivo.uri, arquivo.nome, 'materiais');
      }
      await adicionarMaterial({ ofertaId, titulo, descricao, tipo, url: endereco, nomeArquivo: arquivo?.nome });
    }, 'Material publicado para a turma.');
    setSalvando(false);
    if (ok) {
      setTitulo('');
      setDescricao('');
      setUrl('');
      setArquivo(null);
      recarregar();
    }
  }

  function remover(material) {
    confirmar('Remover material', `Remover "${material.titulo}"?`, async () => {
      await executarComAlerta(() => excluirMaterial(material));
      recarregar();
    }, 'Remover');
  }

  return (
    <Tela>
      <Cartao>
        <Texto negrito>Publicar material</Texto>
        <Selecao
          opcoes={[
            { valor: 'link', rotulo: 'Link' },
            { valor: 'arquivo', rotulo: 'Arquivo' },
          ]}
          valor={tipo}
          onChange={setTipo}
        />
        <Campo rotulo="Título" value={titulo} onChangeText={setTitulo} />
        <Campo rotulo="Descrição" value={descricao} onChangeText={setDescricao} multiline />
        {tipo === 'link' ? (
          <Campo
            rotulo="Endereço"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            keyboardType="url"
            placeholder="https://"
          />
        ) : arquivo ? (
          <ItemLista icone="document-outline" titulo={arquivo.nome} subtitulo="Toque para trocar" onPress={async () => setArquivo(await escolherArquivo())} />
        ) : (
          <Botao titulo="Escolher arquivo" icone="attach-outline" variante="contorno" onPress={async () => setArquivo(await escolherArquivo())} />
        )}
        <Botao titulo="Publicar" icone="cloud-upload-outline" onPress={publicar} carregando={salvando} />
      </Cartao>

      <Secao titulo={`Publicados (${dados.length})`}>
        {dados.length === 0 ? <Texto secundario>Nenhum material publicado.</Texto> : null}
        {dados.map((m) => (
          <Cartao key={m.id}>
            <ItemLista
              icone={m.tipo === 'link' ? 'link-outline' : 'document-attach-outline'}
              corIcone={m.tipo === 'link' ? cores.info : cores.alerta}
              titulo={m.titulo}
              subtitulo={`${m.descricao ? `${m.descricao} · ` : ''}${formatarDataHora(m.criado_em)}`}
              onPress={() => (m.tipo === 'link' ? abrirLink(m.url) : abrirArquivo(m.url))}
            />
            <Botao titulo="Remover" variante="perigo" compacto icone="trash-outline" onPress={() => remover(m)} />
          </Cartao>
        ))}
      </Secao>
    </Tela>
  );
}
