import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aviso, Botao, Campo } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco } from '../../theme';

// Contas de demonstração (todas com a senha 123456).
const CONTAS_DEMO = [
  { papel: 'Aluno', email: 'aluno@unigestao.edu.br', icone: 'person-outline' },
  { papel: 'Professor', email: 'professor@unigestao.edu.br', icone: 'easel-outline' },
  { papel: 'Coordenador', email: 'coordenador@unigestao.edu.br', icone: 'briefcase-outline' },
  { papel: 'Secretaria', email: 'secretaria@unigestao.edu.br', icone: 'business-outline' },
];

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { entrar, cadastrar, erroInicial } = useAuth();
  const [modo, setModo] = useState('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(emailInformado = email, senhaInformada = senha) {
    setErro('');
    setEnviando(true);
    try {
      if (modo === 'login') {
        await entrar(emailInformado, senhaInformada);
      } else {
        await cadastrar({ nome, email, senha });
      }
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  function trocarModo() {
    setModo(modo === 'login' ? 'cadastro' : 'login');
    setErro('');
  }

  return (
    <KeyboardAvoidingView style={styles.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.conteudo, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]}>
        <View style={styles.marca}>
          <View style={styles.logo}>
            <Ionicons name="school" size={34} color="#FFFFFF" />
          </View>
          <Text style={styles.nomeApp}>UniGestão</Text>
          <Text style={styles.slogan}>Sistema de Gestão Acadêmica Universitária</Text>
        </View>

        <View style={styles.formulario}>
          <Text style={styles.tituloForm}>{modo === 'login' ? 'Entrar' : 'Criar conta de aluno'}</Text>
          {erroInicial ? <Aviso tom="danger">Erro ao abrir o banco: {erroInicial}</Aviso> : null}
          {modo === 'cadastro' ? (
            <Campo rotulo="Nome completo" value={nome} onChangeText={setNome} autoCapitalize="words" />
          ) : null}
          <Campo
            rotulo="E-mail institucional"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Campo
            rotulo="Senha"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            onSubmitEditing={() => enviar()}
            ajuda={modo === 'cadastro' ? 'Mínimo de 6 caracteres.' : undefined}
          />
          {erro ? <Aviso tom="danger" icone="alert-circle-outline">{erro}</Aviso> : null}
          <Botao titulo={modo === 'login' ? 'Entrar' : 'Cadastrar'} onPress={() => enviar()} carregando={enviando} />
          <Pressable onPress={trocarModo} style={styles.trocar}>
            <Text style={styles.trocarTexto}>
              {modo === 'login' ? 'Sou aluno novo — criar conta' : 'Já tenho conta — entrar'}
            </Text>
          </Pressable>
        </View>

        {modo === 'login' ? (
          <View style={styles.demo}>
            <Text style={styles.demoTitulo}>Acesso rápido (demonstração · senha 123456)</Text>
            <View style={styles.demoGrade}>
              {CONTAS_DEMO.map((conta) => (
                <Pressable
                  key={conta.email}
                  disabled={enviando}
                  style={({ pressed }) => [styles.demoBotao, pressed && { opacity: 0.7 }]}
                  onPress={() => {
                    setEmail(conta.email);
                    setSenha('123456');
                    enviar(conta.email, '123456');
                  }}>
                  <Ionicons name={conta.icone} size={20} color={cores.primaria} />
                  <Text style={styles.demoPapel}>{conta.papel}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.primaria },
  conteudo: { paddingHorizontal: espaco.xl, gap: espaco.xl },
  marca: { alignItems: 'center', gap: 6 },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: cores.destaque,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  nomeApp: { fontSize: 30, fontWeight: '800', color: '#FFFFFF' },
  slogan: { fontSize: 14, color: '#C7D2FE', textAlign: 'center' },
  formulario: { backgroundColor: cores.cartao, borderRadius: 16, padding: espaco.xl, gap: espaco.md },
  tituloForm: { fontSize: 20, fontWeight: '700', color: cores.texto },
  trocar: { alignItems: 'center', paddingVertical: 4 },
  trocarTexto: { color: cores.primaria, fontWeight: '600' },
  demo: { gap: espaco.sm },
  demoTitulo: { color: '#C7D2FE', fontSize: 13, textAlign: 'center' },
  demoGrade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm, justifyContent: 'center' },
  demoBotao: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: espaco.md,
  },
  demoPapel: { fontWeight: '700', color: cores.primaria },
});
