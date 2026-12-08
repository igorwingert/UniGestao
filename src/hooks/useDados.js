import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Carrega dados sempre que a tela ganha foco (ex.: ao voltar de um formulário).
 * @param {() => Promise<any>} carregar - função que busca os dados
 * @param {Array} dependencias - valores que, se mudarem, fazem recarregar
 */
export function useDados(carregar, dependencias = []) {
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  // Aumenta a cada carga concluída; serve de "key" para formulários que partem dos dados.
  const [versao, setVersao] = useState(0);
  const chaveDependencias = JSON.stringify(dependencias);
  const carregarRef = useRef(carregar);

  // Guarda sempre a versão mais nova da função (roda antes do efeito de foco abaixo).
  useEffect(() => {
    carregarRef.current = carregar;
  });

  const buscar = useCallback(async () => {
    try {
      const resultado = await carregarRef.current();
      setDados(resultado);
      setVersao((v) => v + 1);
    } catch (erro) {
      console.error(erro);
      Alert.alert('Erro ao carregar', erro.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      buscar();
      // chaveDependencias não é usada no corpo, mas faz recarregar quando os parâmetros mudam.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buscar, chaveDependencias])
  );

  const atualizar = useCallback(async () => {
    setAtualizando(true);
    await buscar();
    setAtualizando(false);
  }, [buscar]);

  return { dados, carregando, atualizando, atualizar, recarregar: buscar, versao };
}

// Executa uma ação mostrando o erro num alerta. Retorna true se deu certo.
export async function executarComAlerta(acao, mensagemSucesso) {
  try {
    await acao();
    if (mensagemSucesso) Alert.alert('Pronto', mensagemSucesso);
    return true;
  } catch (erro) {
    Alert.alert('Atenção', erro.message);
    return false;
  }
}

// Pede confirmação antes de uma ação destrutiva.
export function confirmar(titulo, mensagem, onConfirmar, textoBotao = 'Confirmar') {
  Alert.alert(titulo, mensagem, [
    { text: 'Cancelar', style: 'cancel' },
    { text: textoBotao, style: 'destructive', onPress: onConfirmar },
  ]);
}
