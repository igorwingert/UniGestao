// R11 – Gestão de um TCC pelo orientador (aceite, pareceres, defesa e nota final).
// A coordenação também pode abrir esta tela para acompanhar (somente leitura).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CartaoEntrega, ResumoTcc } from '../../components/TccComponentes';
import { Botao, Campo, Cartao, Carregando, Secao, Tela, Texto } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { executarComAlerta, useDados } from '../../hooks/useDados';
import {
  agendarDefesa,
  buscarTcc,
  concluirTcc,
  listarEntregas,
  registrarParecer,
  responderPropostaTcc,
} from '../../services/servicos';
import { espaco } from '../../theme';
import { dataBRparaISO, horaValida, mascararData, mascararHora } from '../../utils/datas';

function FormParecer({ entrega, onSalvo }) {
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState(false);
  if (!aberto) {
    return <Botao titulo="Registrar parecer" variante="secundario" compacto icone="chatbox-outline" onPress={() => setAberto(true)} />;
  }
  return (
    <View style={{ gap: espaco.sm }}>
      <Campo value={texto} onChangeText={setTexto} multiline placeholder="Comentários para o aluno" />
      <Botao
        titulo="Salvar parecer"
        compacto
        onPress={async () => {
          if (await executarComAlerta(() => registrarParecer(entrega.id, texto))) onSalvo();
        }}
      />
    </View>
  );
}

export default function TccDetalheScreen({ route }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [observacao, setObservacao] = useState('');
  const [data, setData] = useState('');
  const [hora, setHora] = useState('19:00');
  const [local, setLocal] = useState('');
  const [banca, setBanca] = useState('');
  const [nota, setNota] = useState('');
  const { dados, carregando, recarregar } = useDados(async () => {
    const [tcc, entregas] = await Promise.all([buscarTcc(id), listarEntregas(id)]);
    return { tcc, entregas };
  }, [id]);

  if (carregando || !dados) return <Carregando />;
  const { tcc, entregas } = dados;
  const orientador = tcc.orientador_id === usuario.id;

  async function acao(fn, mensagem) {
    if (await executarComAlerta(fn, mensagem)) {
      setObservacao('');
      recarregar();
    }
  }

  return (
    <Tela>
      <ResumoTcc tcc={tcc} mostrarAluno />

      {orientador && tcc.etapa === 'proposta' ? (
        <Cartao>
          <Texto negrito>Responder proposta</Texto>
          <Campo
            rotulo="Observação (obrigatória para recusar)"
            value={observacao}
            onChangeText={setObservacao}
            multiline
          />
          <View style={styles.linha}>
            <Botao
              titulo="Recusar"
              variante="perigo"
              estilo={styles.flex}
              onPress={() => acao(() => responderPropostaTcc(id, false, observacao), 'Proposta recusada.')}
            />
            <Botao
              titulo="Aceitar orientação"
              variante="sucesso"
              estilo={styles.flex}
              onPress={() => acao(() => responderPropostaTcc(id, true, observacao), 'Orientação aceita.')}
            />
          </View>
        </Cartao>
      ) : null}

      {orientador && ['em_desenvolvimento', 'defesa_agendada'].includes(tcc.etapa) ? (
        <Cartao>
          <Texto negrito>{tcc.etapa === 'defesa_agendada' ? 'Reagendar defesa' : 'Agendar defesa'}</Texto>
          <View style={styles.linha}>
            <Campo
              rotulo="Data"
              placeholder="DD/MM/AAAA"
              value={data}
              onChangeText={(t) => setData(mascararData(t))}
              keyboardType="number-pad"
              estilo={styles.flex}
            />
            <Campo
              rotulo="Hora"
              value={hora}
              onChangeText={(t) => setHora(mascararHora(t))}
              keyboardType="number-pad"
              estilo={styles.flex}
            />
          </View>
          <Campo rotulo="Local" value={local} onChangeText={setLocal} placeholder="Ex.: Auditório do bloco B" />
          <Campo rotulo="Banca" value={banca} onChangeText={setBanca} placeholder="Nomes dos avaliadores" multiline />
          <Botao
            titulo="Salvar agendamento"
            icone="calendar-outline"
            onPress={() =>
              acao(
                () =>
                  agendarDefesa(id, {
                    data: dataBRparaISO(data),
                    hora: horaValida(hora) ? hora : null,
                    local,
                    banca,
                  }),
                'Defesa agendada.'
              )
            }
          />
        </Cartao>
      ) : null}

      {orientador && tcc.etapa === 'defesa_agendada' ? (
        <Cartao>
          <Texto negrito>Resultado da defesa</Texto>
          <Campo rotulo="Nota final (0 a 10)" value={nota} onChangeText={setNota} keyboardType="decimal-pad" />
          <Campo rotulo="Observações da banca" value={observacao} onChangeText={setObservacao} multiline />
          <Botao
            titulo="Concluir TCC"
            variante="sucesso"
            icone="ribbon-outline"
            onPress={() => acao(() => concluirTcc(id, nota, observacao), 'TCC concluído.')}
          />
        </Cartao>
      ) : null}

      <Secao titulo={`Entregas (${entregas.length})`}>
        {entregas.length === 0 ? <Texto secundario>O aluno ainda não enviou entregas.</Texto> : null}
        {entregas.map((e) => (
          <CartaoEntrega
            key={e.id}
            entrega={e}
            acao={orientador && !e.parecer ? <FormParecer entrega={e} onSalvo={recarregar} /> : null}
          />
        ))}
      </Secao>
    </Tela>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: espaco.sm },
  flex: { flex: 1 },
});
