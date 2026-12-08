// Componentes visuais reutilizados em todas as telas.
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { cores, espaco, raio, tons } from '../theme';
import { infoStatus } from '../utils/constantes';

// Tela com rolagem e "puxar para atualizar".
export function Tela({ children, onAtualizar, atualizando = false, estiloConteudo }) {
  return (
    <ScrollView
      style={estilos.tela}
      contentContainerStyle={[estilos.conteudo, estiloConteudo]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onAtualizar ? <RefreshControl refreshing={atualizando} onRefresh={onAtualizar} /> : undefined
      }>
      {children}
    </ScrollView>
  );
}

export function Carregando() {
  return (
    <View style={estilos.centro}>
      <ActivityIndicator size="large" color={cores.primaria} />
    </View>
  );
}

export function Cartao({ children, onPress, estilo }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [estilos.cartao, pressed && estilos.pressionado, estilo]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[estilos.cartao, estilo]}>{children}</View>;
}

export function Titulo({ children, estilo }) {
  return <Text style={[estilos.titulo, estilo]}>{children}</Text>;
}

export function Subtitulo({ children, estilo }) {
  return <Text style={[estilos.subtitulo, estilo]}>{children}</Text>;
}

export function Texto({ children, estilo, secundario, negrito, numberOfLines }) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[estilos.texto, secundario && estilos.textoSecundario, negrito && estilos.negrito, estilo]}>
      {children}
    </Text>
  );
}

export function Secao({ titulo, acao, onAcao, children }) {
  return (
    <View style={estilos.secao}>
      <View style={estilos.secaoCabecalho}>
        <Text style={estilos.secaoTitulo}>{titulo}</Text>
        {acao ? (
          <Pressable onPress={onAcao} hitSlop={8}>
            <Text style={estilos.secaoAcao}>{acao}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const VARIANTES = {
  primario: { fundo: cores.primaria, texto: '#FFFFFF', borda: cores.primaria },
  secundario: { fundo: cores.primariaClara, texto: cores.primaria, borda: cores.primariaClara },
  contorno: { fundo: 'transparent', texto: cores.primaria, borda: cores.primaria },
  perigo: { fundo: cores.perigoClaro, texto: cores.perigo, borda: cores.perigoClaro },
  sucesso: { fundo: cores.sucesso, texto: '#FFFFFF', borda: cores.sucesso },
};

export function Botao({ titulo, onPress, variante = 'primario', icone, carregando, desabilitado, compacto, estilo }) {
  const v = VARIANTES[variante];
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      style={({ pressed }) => [
        estilos.botao,
        compacto && estilos.botaoCompacto,
        { backgroundColor: v.fundo, borderColor: v.borda },
        pressed && estilos.pressionado,
        inativo && estilos.inativo,
        estilo,
      ]}>
      {carregando ? (
        <ActivityIndicator color={v.texto} />
      ) : (
        <>
          {icone ? <Ionicons name={icone} size={compacto ? 16 : 18} color={v.texto} /> : null}
          <Text style={[estilos.botaoTexto, compacto && estilos.botaoTextoCompacto, { color: v.texto }]}>
            {titulo}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function Campo({ rotulo, erro, ajuda, multiline, estilo, ...props }) {
  return (
    <View style={[estilos.campo, estilo]}>
      {rotulo ? <Text style={estilos.rotulo}>{rotulo}</Text> : null}
      <TextInput
        placeholderTextColor={cores.textoSecundario}
        multiline={multiline}
        style={[estilos.input, multiline && estilos.inputMultilinha, erro && estilos.inputErro]}
        {...props}
      />
      {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
      {!erro && ajuda ? <Text style={estilos.ajuda}>{ajuda}</Text> : null}
    </View>
  );
}

// Grupo de "chips" para escolher uma opção (ou várias, com multipla).
export function Selecao({ rotulo, opcoes, valor, onChange, multipla = false }) {
  const selecionado = (v) => (multipla ? valor.includes(v) : valor === v);
  const alternar = (v) => {
    if (!multipla) return onChange(v);
    onChange(selecionado(v) ? valor.filter((x) => x !== v) : [...valor, v]);
  };
  return (
    <View style={estilos.campo}>
      {rotulo ? <Text style={estilos.rotulo}>{rotulo}</Text> : null}
      <View style={estilos.chips}>
        {opcoes.map((o) => {
          const ativo = selecionado(o.valor);
          return (
            <Pressable
              key={String(o.valor)}
              onPress={() => alternar(o.valor)}
              style={[estilos.chip, ativo && estilos.chipAtivo]}>
              {multipla && ativo ? <Ionicons name="checkmark" size={14} color="#FFF" /> : null}
              <Text style={[estilos.chipTexto, ativo && estilos.chipTextoAtivo]}>{o.rotulo}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Etiqueta({ rotulo, tom = 'neutral' }) {
  const t = tons[tom] || tons.neutral;
  return (
    <View style={[estilos.etiqueta, { backgroundColor: t.fundo }]}>
      <Text style={[estilos.etiquetaTexto, { color: t.texto }]}>{rotulo}</Text>
    </View>
  );
}

export function EtiquetaStatus({ status }) {
  const info = infoStatus(status);
  return <Etiqueta rotulo={info.rotulo} tom={info.tom} />;
}

export function Vazio({ icone = 'file-tray-outline', titulo, mensagem, children }) {
  return (
    <View style={estilos.vazio}>
      <Ionicons name={icone} size={40} color={cores.textoSecundario} />
      <Text style={estilos.vazioTitulo}>{titulo}</Text>
      {mensagem ? <Text style={estilos.vazioMensagem}>{mensagem}</Text> : null}
      {children}
    </View>
  );
}

export function ItemLista({ icone, corIcone = cores.primaria, titulo, subtitulo, direita, onPress, mostrarSeta }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [estilos.item, pressed && onPress && estilos.pressionado]}>
      {icone ? (
        <View style={[estilos.itemIcone, { backgroundColor: `${corIcone}1A` }]}>
          <Ionicons name={icone} size={20} color={corIcone} />
        </View>
      ) : null}
      <View style={estilos.flex}>
        <Text style={estilos.itemTitulo}>{titulo}</Text>
        {subtitulo ? <Text style={estilos.itemSubtitulo}>{subtitulo}</Text> : null}
      </View>
      {direita}
      {mostrarSeta ?? !!onPress ? (
        <Ionicons name="chevron-forward" size={18} color={cores.textoSecundario} />
      ) : null}
    </Pressable>
  );
}

export function BarraProgresso({ valor, cor = cores.primaria, altura = 8 }) {
  const largura = Math.max(0, Math.min(100, valor ?? 0));
  return (
    <View style={[estilos.barraFundo, { height: altura }]}>
      <View style={[estilos.barra, { width: `${largura}%`, backgroundColor: cor, height: altura }]} />
    </View>
  );
}

export function Indicador({ rotulo, valor, icone, cor = cores.primaria, onPress }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={estilos.indicador}>
      {icone ? <Ionicons name={icone} size={18} color={cor} /> : null}
      <Text style={[estilos.indicadorValor, { color: cor }]}>{valor}</Text>
      <Text style={estilos.indicadorRotulo}>{rotulo}</Text>
    </Pressable>
  );
}

export function Linha({ children, estilo }) {
  return <View style={[estilos.linha, estilo]}>{children}</View>;
}

export function Aviso({ tom = 'info', icone = 'information-circle-outline', children }) {
  const t = tons[tom];
  return (
    <View style={[estilos.aviso, { backgroundColor: t.fundo }]}>
      <Ionicons name={icone} size={18} color={t.texto} />
      <Text style={[estilos.avisoTexto, { color: t.texto }]}>{children}</Text>
    </View>
  );
}

export function Separador() {
  return <View style={estilos.separador} />;
}

export const estilos = StyleSheet.create({
  flex: { flex: 1 },
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg, paddingBottom: 48, gap: espaco.md },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.fundo },
  cartao: {
    backgroundColor: cores.cartao,
    borderRadius: raio,
    padding: espaco.lg,
    borderWidth: 1,
    borderColor: cores.borda,
    gap: espaco.sm,
  },
  pressionado: { opacity: 0.7 },
  inativo: { opacity: 0.5 },
  titulo: { fontSize: 22, fontWeight: '700', color: cores.texto },
  subtitulo: { fontSize: 16, fontWeight: '700', color: cores.texto },
  texto: { fontSize: 14, color: cores.texto, lineHeight: 20 },
  textoSecundario: { color: cores.textoSecundario, fontSize: 13 },
  negrito: { fontWeight: '700' },
  secao: { gap: espaco.sm },
  secaoCabecalho: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: espaco.sm },
  secaoTitulo: { fontSize: 13, fontWeight: '700', color: cores.textoSecundario, textTransform: 'uppercase', letterSpacing: 0.6 },
  secaoAcao: { fontSize: 14, fontWeight: '600', color: cores.primaria },
  botao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.sm,
    paddingVertical: 13,
    paddingHorizontal: espaco.lg,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  botaoCompacto: { paddingVertical: 7, paddingHorizontal: espaco.md },
  botaoTexto: { fontSize: 15, fontWeight: '700' },
  botaoTextoCompacto: { fontSize: 13 },
  campo: { gap: 6 },
  rotulo: { fontSize: 13, fontWeight: '600', color: cores.texto },
  input: {
    backgroundColor: cores.cartao,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 10,
    paddingHorizontal: espaco.md,
    paddingVertical: 11,
    fontSize: 15,
    color: cores.texto,
  },
  inputMultilinha: { minHeight: 96, textAlignVertical: 'top' },
  inputErro: { borderColor: cores.perigo },
  erro: { color: cores.perigo, fontSize: 12 },
  ajuda: { color: cores.textoSecundario, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.cartao,
  },
  chipAtivo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  chipTexto: { fontSize: 13, color: cores.texto, fontWeight: '500' },
  chipTextoAtivo: { color: '#FFFFFF' },
  etiqueta: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  etiquetaTexto: { fontSize: 11, fontWeight: '700' },
  vazio: { alignItems: 'center', padding: espaco.xl, gap: espaco.sm },
  vazioTitulo: { fontSize: 16, fontWeight: '700', color: cores.texto, textAlign: 'center' },
  vazioMensagem: { fontSize: 14, color: cores.textoSecundario, textAlign: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    backgroundColor: cores.cartao,
    padding: espaco.md,
    borderRadius: raio,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  itemIcone: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  itemTitulo: { fontSize: 15, fontWeight: '600', color: cores.texto },
  itemSubtitulo: { fontSize: 13, color: cores.textoSecundario, marginTop: 2 },
  barraFundo: { backgroundColor: cores.neutroClaro, borderRadius: 999, overflow: 'hidden', width: '100%' },
  barra: { borderRadius: 999 },
  indicador: {
    flex: 1,
    alignSelf: 'stretch',
    backgroundColor: cores.cartao,
    borderRadius: raio,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espaco.md,
    gap: 2,
  },
  indicadorValor: { fontSize: 20, fontWeight: '800' },
  indicadorRotulo: { fontSize: 12, color: cores.textoSecundario },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  aviso: { flexDirection: 'row', gap: espaco.sm, padding: espaco.md, borderRadius: 10, alignItems: 'flex-start' },
  avisoTexto: { flex: 1, fontSize: 13, lineHeight: 18 },
  separador: { height: 1, backgroundColor: cores.borda, marginVertical: espaco.xs },
});
