// R1 – Matrícula em disciplinas, com verificação de pré-requisitos (R6),
// vagas, choque de horário e período definido no calendário (R8).
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import {
  Aviso,
  Botao,
  Cartao,
  Carregando,
  Etiqueta,
  Linha,
  Selecao,
  Texto,
  Vazio,
  estilos,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { confirmar, executarComAlerta, useDados } from '../../hooks/useDados';
import { cancelarMatricula, listarOfertasParaMatricula, matricular } from '../../services/academico';
import { cores, espaco } from '../../theme';
import { descreverHorario, descreverPeriodo } from '../../utils/datas';

export default function MatriculaScreen() {
  const { usuario } = useAuth();
  const [filtro, setFiltro] = useState('todas');
  const [processando, setProcessando] = useState(null);
  const { dados, carregando, atualizando, atualizar, recarregar } = useDados(() =>
    listarOfertasParaMatricula(usuario.id)
  );

  if (carregando || !dados) return <Carregando />;

  const minhas = dados.ofertas.filter((o) => o.matriculado);
  const chTotal = minhas.reduce((soma, o) => soma + o.carga_horaria, 0);
  const ofertas = dados.ofertas.filter((o) => {
    if (filtro === 'minhas') return o.matriculado;
    if (filtro === 'disponiveis') return !o.matriculado && o.verificacao.pode;
    return true;
  });

  async function inscrever(oferta) {
    setProcessando(oferta.id);
    await executarComAlerta(() => matricular(usuario.id, oferta.id), `Matrícula em ${oferta.codigo} realizada.`);
    await recarregar();
    setProcessando(null);
  }

  function cancelar(oferta) {
    confirmar('Cancelar matrícula', `Deseja sair da turma de ${oferta.nome}?`, async () => {
      setProcessando(oferta.id);
      await executarComAlerta(() => cancelarMatricula(usuario.id, oferta.id));
      await recarregar();
      setProcessando(null);
    }, 'Cancelar matrícula');
  }

  const cabecalho = (
    <View style={styles.cabecalho}>
      <Cartao>
        <Texto secundario>Semestre</Texto>
        <Texto negrito estilo={styles.semestre}>
          {dados.semestre}
        </Texto>
        <Texto secundario>
          {dados.periodos.length
            ? `Período de matrícula: ${dados.periodos.map((p) => descreverPeriodo(p.data_inicio, p.data_fim)).join(' · ')}`
            : 'Período de matrícula ainda não definido no calendário.'}
        </Texto>
        <Linha>
          <Etiqueta rotulo={dados.aberto ? 'Matrícula aberta' : 'Matrícula fechada'} tom={dados.aberto ? 'success' : 'danger'} />
          <Etiqueta rotulo={`${minhas.length} disciplina(s) · ${chTotal} h`} tom="info" />
        </Linha>
      </Cartao>
      {!dados.aberto ? (
        <Aviso tom="warning" icone="lock-closed-outline">
          Fora do período de matrícula. Você pode consultar as ofertas, mas não pode se matricular ou cancelar.
        </Aviso>
      ) : null}
      <Selecao
        opcoes={[
          { valor: 'todas', rotulo: `Todas (${dados.ofertas.length})` },
          { valor: 'disponiveis', rotulo: 'Disponíveis' },
          { valor: 'minhas', rotulo: `Minhas (${minhas.length})` },
        ]}
        valor={filtro}
        onChange={setFiltro}
      />
    </View>
  );

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={ofertas}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={cabecalho}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListEmptyComponent={<Vazio icone="search-outline" titulo="Nenhuma oferta neste filtro" />}
      renderItem={({ item }) => (
        <Cartao estilo={item.matriculado && styles.matriculado}>
          <Linha estilo={styles.topo}>
            <View style={estilos.flex}>
              <Texto secundario>
                {item.codigo} · {item.carga_horaria} h · {item.periodo}º período
              </Texto>
              <Texto negrito>{item.nome}</Texto>
            </View>
            {item.matriculado ? <Etiqueta rotulo="Matriculado" tom="success" /> : null}
          </Linha>
          <Linha>
            <Ionicons name="person-outline" size={14} color={cores.textoSecundario} />
            <Texto secundario>{item.professor}</Texto>
          </Linha>
          <Linha>
            <Ionicons name="time-outline" size={14} color={cores.textoSecundario} />
            <Texto secundario>
              {descreverHorario(item)} · {item.sala} · {Math.max(0, item.vagas - item.ocupadas)} de {item.vagas} vagas
            </Texto>
          </Linha>

          {!item.matriculado && item.verificacao.motivos.length > 0 ? (
            <View style={styles.motivos}>
              {item.verificacao.motivos.map((motivo) => (
                <Linha key={motivo} estilo={styles.motivo}>
                  <Ionicons name="close-circle" size={14} color={cores.perigo} />
                  <Texto estilo={styles.motivoTexto}>{motivo}</Texto>
                </Linha>
              ))}
            </View>
          ) : null}

          {item.matriculado ? (
            <Botao
              titulo="Cancelar matrícula"
              variante="perigo"
              compacto
              desabilitado={!dados.aberto}
              carregando={processando === item.id}
              onPress={() => cancelar(item)}
            />
          ) : (
            <Botao
              titulo="Matricular-se"
              icone="add-circle-outline"
              compacto
              desabilitado={!item.verificacao.pode}
              carregando={processando === item.id}
              onPress={() => inscrever(item)}
            />
          )}
        </Cartao>
      )}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
    />
  );
}

const styles = StyleSheet.create({
  cabecalho: { gap: espaco.md, marginBottom: espaco.md },
  semestre: { fontSize: 20 },
  topo: { alignItems: 'flex-start' },
  matriculado: { borderColor: cores.sucesso, borderWidth: 1.5 },
  motivos: { backgroundColor: cores.perigoClaro, borderRadius: 8, padding: espaco.sm, gap: 4 },
  motivo: { alignItems: 'flex-start' },
  motivoTexto: { flex: 1, fontSize: 12, color: cores.perigo, lineHeight: 16 },
});
