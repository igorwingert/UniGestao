// R8 – Calendário acadêmico. Todos consultam; coordenação e secretaria editam.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Botao, Cartao, Carregando, Etiqueta, Secao, Selecao, Tela, Texto, Vazio } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { lerSemestres } from '../../database/db';
import { useDados } from '../../hooks/useDados';
import { listarEventos } from '../../services/academico';
import { cores, espaco } from '../../theme';
import { TIPOS_EVENTO, infoEvento } from '../../utils/constantes';
import { MESES, deISO, descreverPeriodo, hojeISO } from '../../utils/datas';

export function podeEditarCalendario(usuario) {
  return ['coordenador', 'secretaria'].includes(usuario?.papel);
}

export default function CalendarioScreen({ navigation }) {
  const { usuario } = useAuth();
  const [filtro, setFiltro] = useState('todos');
  const [mostrarPassados, setMostrarPassados] = useState(false);
  const { dados, carregando, atualizando, atualizar } = useDados(async () => {
    const [eventos, semestres] = await Promise.all([listarEventos(), lerSemestres()]);
    return { eventos, semestres };
  });

  if (carregando || !dados) return <Carregando />;

  const hoje = hojeISO();
  const editavel = podeEditarCalendario(usuario);
  const eventos = dados.eventos.filter(
    (e) =>
      (filtro === 'todos' || e.tipo === filtro) &&
      (mostrarPassados || (e.data_fim || e.data_inicio) >= hoje)
  );

  // Agrupa por mês/ano para exibir em seções.
  const grupos = [];
  eventos.forEach((evento) => {
    const data = deISO(evento.data_inicio);
    const chave = `${MESES[data.getMonth()]} de ${data.getFullYear()}`;
    let grupo = grupos.find((g) => g.chave === chave);
    if (!grupo) {
      grupo = { chave, eventos: [] };
      grupos.push(grupo);
    }
    grupo.eventos.push(evento);
  });

  return (
    <Tela onAtualizar={atualizar} atualizando={atualizando}>
      <Cartao estilo={styles.semestres}>
        <View style={styles.flex}>
          <Texto secundario>Semestre em curso</Texto>
          <Texto negrito>{dados.semestres.atual}</Texto>
        </View>
        <View style={styles.flex}>
          <Texto secundario>Próximo semestre (matrícula)</Texto>
          <Texto negrito>{dados.semestres.matricula}</Texto>
        </View>
      </Cartao>

      {editavel ? (
        <View style={styles.acoes}>
          <Botao
            titulo="Novo evento"
            icone="add"
            compacto
            onPress={() => navigation.navigate('EventoForm', {})}
            estilo={styles.flex}
          />
          <Botao
            titulo="Semestres"
            icone="settings-outline"
            variante="secundario"
            compacto
            onPress={() => navigation.navigate('ConfigSemestres')}
            estilo={styles.flex}
          />
        </View>
      ) : null}

      <Selecao
        opcoes={[{ valor: 'todos', rotulo: 'Todos' }, ...TIPOS_EVENTO.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))]}
        valor={filtro}
        onChange={setFiltro}
      />
      <Botao
        titulo={mostrarPassados ? 'Ocultar eventos passados' : 'Mostrar eventos passados'}
        variante="contorno"
        compacto
        onPress={() => setMostrarPassados(!mostrarPassados)}
      />

      {grupos.length === 0 ? (
        <Vazio icone="calendar-outline" titulo="Nenhum evento" mensagem="Não há eventos para o filtro escolhido." />
      ) : null}

      {grupos.map((grupo) => (
        <Secao key={grupo.chave} titulo={grupo.chave}>
          {grupo.eventos.map((evento) => {
            const tipo = infoEvento(evento.tipo);
            const emAndamento = evento.data_inicio <= hoje && (evento.data_fim || evento.data_inicio) >= hoje;
            const dia = deISO(evento.data_inicio).getDate();
            return (
              <Cartao
                key={evento.id}
                onPress={editavel ? () => navigation.navigate('EventoForm', { evento }) : undefined}
                estilo={styles.evento}>
                <View style={[styles.dia, { backgroundColor: `${tipo.cor}1A` }]}>
                  <Text style={[styles.diaNumero, { color: tipo.cor }]}>{String(dia).padStart(2, '0')}</Text>
                  <Ionicons name={tipo.icone} size={16} color={tipo.cor} />
                </View>
                <View style={styles.flex}>
                  <Texto negrito>{evento.titulo}</Texto>
                  <Texto secundario>{descreverPeriodo(evento.data_inicio, evento.data_fim)}</Texto>
                  {evento.descricao ? <Texto secundario>{evento.descricao}</Texto> : null}
                  <View style={styles.etiquetas}>
                    <Etiqueta rotulo={tipo.rotulo} />
                    <Etiqueta rotulo={`Semestre ${evento.semestre}`} />
                    {emAndamento ? <Etiqueta rotulo="Em andamento" tom="success" /> : null}
                  </View>
                </View>
              </Cartao>
            );
          })}
        </Secao>
      ))}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  semestres: { flexDirection: 'row', gap: espaco.md },
  acoes: { flexDirection: 'row', gap: espaco.sm },
  evento: { flexDirection: 'row', gap: espaco.md, alignItems: 'flex-start' },
  dia: { width: 52, borderRadius: 10, alignItems: 'center', paddingVertical: espaco.sm, gap: 2 },
  diaNumero: { fontSize: 20, fontWeight: '800' },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  texto: { color: cores.texto },
});
