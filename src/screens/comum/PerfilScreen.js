import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Botao, Campo, Cartao, ItemLista, Secao, Tela, Texto } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { restaurarDadosDemonstracao } from '../../database/db';
import { confirmar, executarComAlerta } from '../../hooks/useDados';
import { alterarSenha } from '../../services/auth';
import { cores, espaco } from '../../theme';
import { PAPEIS } from '../../utils/constantes';

function iniciais(nome) {
  return nome
    .replace(/^(Prof\.|Profa\.)\s*/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export default function PerfilScreen({ navigation }) {
  const { usuario, sair } = useAuth();
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');

  async function salvarSenha() {
    const ok = await executarComAlerta(
      () => alterarSenha(usuario.id, senhaAtual, novaSenha),
      'Senha alterada com sucesso.'
    );
    if (ok) {
      setTrocandoSenha(false);
      setSenhaAtual('');
      setNovaSenha('');
    }
  }

  function restaurar() {
    confirmar(
      'Restaurar dados de demonstração',
      'Todos os dados serão apagados e recriados com os exemplos iniciais. Você precisará entrar novamente.',
      async () => {
        if (await executarComAlerta(restaurarDadosDemonstracao)) await sair();
      },
      'Restaurar'
    );
  }

  return (
    <Tela>
      <Cartao estilo={styles.cabecalho}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexto}>{iniciais(usuario.nome)}</Text>
        </View>
        <Texto negrito estilo={styles.nome}>{usuario.nome}</Texto>
        <Texto secundario>{PAPEIS[usuario.papel]}</Texto>
      </Cartao>

      <Secao titulo="Dados">
        <ItemLista icone="mail-outline" titulo="E-mail" subtitulo={usuario.email} />
        {usuario.ra ? <ItemLista icone="id-card-outline" titulo="Registro acadêmico" subtitulo={usuario.ra} /> : null}
        {usuario.curso ? <ItemLista icone="school-outline" titulo="Curso" subtitulo={usuario.curso} /> : null}
      </Secao>

      <Secao titulo="Conta">
        {usuario.papel === 'aluno' || usuario.papel === 'professor' ? (
          <ItemLista
            icone="calendar-outline"
            titulo="Calendário acadêmico"
            onPress={() => navigation.navigate('Calendario')}
          />
        ) : null}
        <ItemLista
          icone="key-outline"
          titulo="Alterar senha"
          onPress={() => setTrocandoSenha(!trocandoSenha)}
          direita={<Ionicons name={trocandoSenha ? 'chevron-up' : 'chevron-down'} size={18} color={cores.textoSecundario} />}
          mostrarSeta={false}
        />
        {trocandoSenha ? (
          <Cartao>
            <Campo rotulo="Senha atual" value={senhaAtual} onChangeText={setSenhaAtual} secureTextEntry />
            <Campo rotulo="Nova senha" value={novaSenha} onChangeText={setNovaSenha} secureTextEntry />
            <Botao titulo="Salvar nova senha" onPress={salvarSenha} />
          </Cartao>
        ) : null}
        <ItemLista icone="refresh-outline" corIcone={cores.alerta} titulo="Restaurar dados de demonstração" onPress={restaurar} />
      </Secao>

      <Botao titulo="Sair" icone="log-out-outline" variante="perigo" onPress={sair} />
    </Tela>
  );
}

const styles = StyleSheet.create({
  cabecalho: { alignItems: 'center', paddingVertical: espaco.xl },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { color: '#FFFFFF', fontSize: 26, fontWeight: '800' },
  nome: { fontSize: 18, textAlign: 'center' },
});
