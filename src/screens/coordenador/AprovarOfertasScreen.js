// R3 – A coordenação aprova ou rejeita as ofertas de disciplinas propostas pelos professores.
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso, Botao, Campo, Cartao, Carregando, EtiquetaStatus, Linha, Selecao, Texto, Vazio, estilos } from '../../components/ui';
import { lerSemestres } from '../../database/db';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import { avaliarOferta, listarOfertas } from '../../services/academico';
import { horariosConflitam } from '../../services/regras';
import { espaco } from '../../theme';
import { descreverHorario } from '../../utils/datas';

function CartaoOferta({ oferta, conflitos, onAvaliada }) {
  const [observacao, setObservacao] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function avaliar(aprovada) {
    setSalvando(true);
    const ok = await executarComAlerta(
      () => avaliarOferta(oferta.id, aprovada, observacao),
      aprovada ? 'Oferta aprovada e liberada para matrícula.' : 'Oferta rejeitada.'
    );
    setSalvando(false);
    if (ok) onAvaliada();
  }

  return (
    <Cartao>
      <Linha>
        <Texto secundario estilo={estilos.flex}>
          {oferta.codigo} · {oferta.periodo}º período · {oferta.carga_horaria} h
        </Texto>
        <EtiquetaStatus status={oferta.status} />
      </Linha>
      <Texto negrito>{oferta.nome}</Texto>
      <Texto secundario>
        {oferta.professor} · {descreverHorario(oferta)} · {oferta.sala || 'sala a definir'} · {oferta.vagas} vagas
      </Texto>
      {conflitos.length ? (
        <Aviso tom="warning" icone="warning-outline">
          Mesmo horário de {conflitos.map((c) => c.codigo).join(', ')} (já aprovada). Alunos não poderão cursar as duas.
        </Aviso>
      ) : null}
      {oferta.status === 'pendente' ? (
        <>
          <Campo value={observacao} onChangeText={setObservacao} placeholder="Observação (obrigatória ao rejeitar)" />
          <View style={styles.botoes}>
            <Botao titulo="Rejeitar" variante="perigo" compacto estilo={estilos.flex} onPress={() => avaliar(false)} desabilitado={salvando} />
            <Botao titulo="Aprovar" variante="sucesso" compacto estilo={estilos.flex} onPress={() => avaliar(true)} carregando={salvando} />
          </View>
        </>
      ) : (
        <Texto secundario>Parecer: {oferta.observacao}</Texto>
      )}
    </Cartao>
  );
}

export default function AprovarOfertasScreen() {
  const [filtro, setFiltro] = useState('pendente');
  const { dados, carregando, atualizando, atualizar, recarregar } = useDados(async () => {
    const { matricula } = await lerSemestres();
    return { semestre: matricula, ofertas: await listarOfertas({ semestre: matricula }) };
  });

  if (carregando || !dados) return <Carregando />;
  const aprovadas = dados.ofertas.filter((o) => o.status === 'aprovada');
  const lista = dados.ofertas.filter((o) => o.status === filtro);
  const contar = (s) => dados.ofertas.filter((o) => o.status === s).length;

  return (
    <FlatList
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      data={lista}
      keyExtractor={(item) => String(item.id)}
      onRefresh={atualizar}
      refreshing={atualizando}
      ListHeaderComponent={
        <View style={{ gap: espaco.md, marginBottom: espaco.md }}>
          <Texto secundario>Ofertas para o semestre {dados.semestre}</Texto>
          <Selecao
            opcoes={[
              { valor: 'pendente', rotulo: `Pendentes (${contar('pendente')})` },
              { valor: 'aprovada', rotulo: `Aprovadas (${contar('aprovada')})` },
              { valor: 'rejeitada', rotulo: `Rejeitadas (${contar('rejeitada')})` },
            ]}
            valor={filtro}
            onChange={setFiltro}
          />
        </View>
      }
      ListEmptyComponent={<Vazio icone="checkmark-done-outline" titulo="Nada por aqui" mensagem="Nenhuma oferta neste status." />}
      ItemSeparatorComponent={() => <View style={{ height: espaco.md }} />}
      renderItem={({ item }) => (
        <CartaoOferta
          oferta={item}
          conflitos={aprovadas.filter((a) => a.id !== item.id && horariosConflitam(a, item))}
          onAvaliada={recarregar}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  botoes: { flexDirection: 'row', gap: espaco.sm },
});
