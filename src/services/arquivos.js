// Escolha, cópia e abertura de arquivos (materiais, anexos e entregas de TCC).
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

// Abre o seletor de arquivos do sistema. Retorna { uri, nome } ou null.
export async function escolherArquivo() {
  const resultado = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
  if (resultado.canceled || !resultado.assets?.length) return null;
  const { uri, name } = resultado.assets[0];
  return { uri, nome: name };
}

// Abre a câmera ou a galeria (ex.: fotografar um atestado). Retorna { uri, nome } ou null.
export async function escolherImagem(origem) {
  const permissao =
    origem === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permissao.granted) {
    Alert.alert(
      'Permissão necessária',
      origem === 'camera'
        ? 'Permita o acesso à câmera nas configurações do aparelho.'
        : 'Permita o acesso à galeria nas configurações do aparelho.'
    );
    return null;
  }

  const opcoes = { mediaTypes: ['images'], quality: 0.7 };
  const resultado =
    origem === 'camera'
      ? await ImagePicker.launchCameraAsync(opcoes)
      : await ImagePicker.launchImageLibraryAsync(opcoes);

  if (resultado.canceled || !resultado.assets?.length) return null;
  return { uri: resultado.assets[0].uri, nome: `foto-${Date.now()}.jpg` };
}

// Pergunta de onde vem o anexo e chama onEscolha com { uri, nome }.
export function perguntarOrigemAnexo(onEscolha) {
  Alert.alert('Adicionar anexo', 'Escolha a origem do arquivo:', [
    { text: 'Câmera', onPress: async () => onEscolha(await escolherImagem('camera')) },
    { text: 'Galeria', onPress: async () => onEscolha(await escolherImagem('galeria')) },
    { text: 'Arquivo', onPress: async () => onEscolha(await escolherArquivo()) },
  ], { cancelable: true });
}

// Copia o arquivo para a pasta permanente do app (o cache pode ser limpo pelo sistema).
export async function salvarNoApp(uri, nomeOriginal, pasta) {
  const diretorio = new Directory(Paths.document, pasta);
  diretorio.create({ intermediates: true, idempotent: true });
  const nomeSeguro = (nomeOriginal || 'arquivo').replace(/[^\w.-]+/g, '_');
  const destino = new File(diretorio, `${Date.now()}-${nomeSeguro}`);
  await new File(uri).copy(destino);
  return destino.uri;
}

export function apagarArquivo(uri) {
  if (!uri) return;
  try {
    const arquivo = new File(uri);
    if (arquivo.exists) arquivo.delete();
  } catch (erro) {
    console.warn('Não foi possível apagar o arquivo:', erro);
  }
}

// Abre um arquivo local pelo menu de compartilhamento do sistema (permite abrir em outro app).
export async function abrirArquivo(uri) {
  try {
    const arquivo = new File(uri);
    if (!arquivo.exists) {
      Alert.alert('Arquivo indisponível', 'O arquivo não foi encontrado neste aparelho.');
      return;
    }
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('Indisponível', 'Este aparelho não permite abrir o arquivo.');
      return;
    }
    await Sharing.shareAsync(uri);
  } catch (erro) {
    Alert.alert('Erro', `Não foi possível abrir o arquivo: ${erro.message}`);
  }
}

export async function abrirLink(url) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Erro', 'Não foi possível abrir o link.');
  }
}
