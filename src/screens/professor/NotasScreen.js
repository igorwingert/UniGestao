// R2 – O professor lança as notas (P1, P2 e trabalho) e consolida a turma.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Aviso, Botao, Cartao, Carregando, EtiquetaStatus, Linha, Tela, Texto } from '../../components/ui';
import { confirmar, executarComAlerta, useDados } from '../../hooks/useDados';
import { buscarOferta } from '../../services/academico';
import { calcularMediaParcial, lerNota } from '../../services/regras';
import { consolidarTurma, listarAlunosDaTurma, salvarNotas } from '../../services/turmas';
import { cores, espaco } from '../../theme';

const CAMPOS = [
  ['nota1', 'P1'],
  ['nota2', 'P2'],
  ['nota3', 'Trab.'],
];

function paraTexto(nota) {
  return nota === null || nota === undefined ? '' : String(nota).replace('.', ',');
}

export default function NotasScreen({ navigation, route }) {
  const { ofertaId } = route.params;
  const { dados, carregando, recarregar, versao } = useDados(async () => {
    const [oferta, alunos] = await Promise.all([buscarOferta(ofertaId), listarAlunosDaTurma(ofertaId)]);
    return { oferta, alunos };
  }, [ofertaId]);

  if (carregando || !dados) return <Carregando />;
  // A key faz o editor recomeçar com as notas do banco sempre que os dados são recarregados.
  return <EditorNotas key={versao} dados={dados} ofertaId={ofertaId} navigation={navigation} recarregar={recarregar} />;
}

// Estado editável inicial: as notas do banco convertidas para texto.
function notasIniciais(alunos) {
  const inicial = {};
  alunos.forEach((a) => {
    inicial[a.id] = { nota1: paraTexto(a.nota1), nota2: paraTexto(a.nota2), nota3: paraTexto(a.nota3) };
  });
  return inicial;
}

function EditorNotas({ dados, ofertaId, navigation, recarregar }) {
  const { oferta, alunos } = dados;
  const [edicao, setEdicao] = useState(() => notasIniciais(alunos));
  const [salvando, setSalvando] = useState(false);
  const bloqueada = oferta.encerrada === 1;

  function alterar(id, campo, texto) {
    setEdicao((atual) => ({ ...atual, [id]: { ...atual[id], [campo]: texto.replace(/[^\d.,]/g, '') } }));
  }

  // Valida tudo antes de gravar; retorna a lista pronta ou lança erro.
  function montarNotas() {
    return alunos.map((a) => {
      const linha = { id: a.id };
      CAMPOS.forEach(([campo, rotulo]) => {
        const { valor, erro } = lerNota(edicao[a.id]?.[campo]);
        if (erro) throw new Error(`${a.aluno} – ${rotulo}: ${erro}`);
        linha[campo] = valor;
      });
      return linha;
    });
  }

  async function salvar(mostrarMensagem = true) {
    setSalvando(true);
    const ok = await executarComAlerta(
      () => salvarNotas(montarNotas()),
      mostrarMensagem ? 'Notas salvas.' : undefined
    );
    setSalvando(false);
    if (ok) recarregar();
    return ok;
  }

  function consolidar() {
    const incompletos = alunos.filter((a) =>
      CAMPOS.some(([campo]) => !String(edicao[a.id]?.[campo] ?? '').trim())
    ).length;
    confirmar(
      'Consolidar turma',
      `${incompletos ? `${incompletos} aluno(s) têm notas em branco, que contarão como zero. ` : ''}` +
        'As médias finais e situações (aprovado/reprovado) serão calculadas e a turma será encerrada. Continuar?',
      async () => {
        if (!(await salvar(false))) return;
        if (await executarComAlerta(() => consolidarTurma(ofertaId), 'Turma consolidada.')) {
          navigation.goBack();
        }
      },
      'Consolidar'
    );
  }

  return (
    <Tela>
      <Texto negrito>
        {oferta.codigo} · {oferta.nome}
      </Texto>
      {bloqueada ? (
        <Aviso tom="success" icone="lock-closed-outline">
          Turma encerrada. As notas não podem mais ser alteradas.
        </Aviso>
      ) : (
        <Aviso>Use vírgula ou ponto (ex.: 7,5). Deixe em branco o que ainda não foi avaliado.</Aviso>
      )}

      {alunos.map((a) => {
        const valores = edicao[a.id] || {};
        const parcial = calcularMediaParcial(
          ...CAMPOS.map(([campo]) => lerNota(valores[campo]).valor)
        );
        return (
          <Cartao key={a.id}>
            <Linha>
              <View style={styles.flex}>
                <Texto negrito>{a.aluno}</Texto>
                <Texto secundario>
                  RA {a.ra} · freq. {a.frequencia === null ? '—' : `${a.frequencia.toFixed(0)}%`}
                </Texto>
              </View>
              {bloqueada ? <EtiquetaStatus status={a.status} /> : null}
            </Linha>
            <Linha estilo={styles.notas}>
              {CAMPOS.map(([campo, rotulo]) => (
                <View key={campo} style={styles.campoNota}>
                  <Text style={styles.rotuloNota}>{rotulo}</Text>
                  <TextInput
                    style={[styles.inputNota, bloqueada && styles.inputBloqueado]}
                    value={valores[campo] ?? ''}
                    onChangeText={(t) => alterar(a.id, campo, t)}
                    keyboardType="decimal-pad"
                    editable={!bloqueada}
                    maxLength={5}
                    placeholder="—"
                    placeholderTextColor={cores.textoSecundario}
                  />
                </View>
              ))}
              <View style={styles.campoNota}>
                <Text style={styles.rotuloNota}>{bloqueada ? 'Final' : 'Média'}</Text>
                <Text style={styles.media}>
                  {bloqueada ? paraTexto(a.media_final) || '—' : parcial === null ? '—' : paraTexto(parcial)}
                </Text>
              </View>
            </Linha>
          </Cartao>
        );
      })}

      {!bloqueada && alunos.length ? (
        <>
          <Botao titulo="Salvar notas" icone="save-outline" onPress={() => salvar()} carregando={salvando} />
          <Botao titulo="Consolidar e encerrar turma" icone="lock-closed-outline" variante="contorno" onPress={consolidar} />
        </>
      ) : null}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  notas: { gap: espaco.sm },
  campoNota: { flex: 1, gap: 4, alignItems: 'center' },
  rotuloNota: { fontSize: 11, color: cores.textoSecundario, fontWeight: '600' },
  inputNota: {
    width: '100%',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: '700',
    color: cores.texto,
    backgroundColor: cores.fundo,
  },
  inputBloqueado: { opacity: 0.6 },
  media: { fontSize: 18, fontWeight: '800', color: cores.primaria, paddingVertical: 8 },
});
