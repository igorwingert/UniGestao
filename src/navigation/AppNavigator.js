// Navegação: pilha principal + abas diferentes para cada perfil de usuário.
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { Carregando } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { cores } from '../theme';

import LoginScreen from '../screens/auth/LoginScreen';
// Comuns
import CalendarioScreen from '../screens/comum/CalendarioScreen';
import ConfigSemestresScreen from '../screens/comum/ConfigSemestresScreen';
import EventoFormScreen from '../screens/comum/EventoFormScreen';
import HistoricoScreen from '../screens/comum/HistoricoScreen';
import PerfilScreen from '../screens/comum/PerfilScreen';
import SolicitacaoDetalheScreen from '../screens/comum/SolicitacaoDetalheScreen';
import TccDetalheScreen from '../screens/comum/TccDetalheScreen';
import TccListaScreen from '../screens/comum/TccListaScreen';
// Aluno
import AlunoInicioScreen from '../screens/aluno/AlunoInicioScreen';
import DesempenhoScreen from '../screens/aluno/DesempenhoScreen';
import DisciplinaAlunoScreen from '../screens/aluno/DisciplinaAlunoScreen';
import DocumentosScreen from '../screens/aluno/DocumentosScreen';
import MatriculaScreen from '../screens/aluno/MatriculaScreen';
import NovaSolicitacaoScreen from '../screens/aluno/NovaSolicitacaoScreen';
import ServicosScreen from '../screens/aluno/ServicosScreen';
import SolicitacoesScreen from '../screens/aluno/SolicitacoesScreen';
import TccAlunoScreen from '../screens/aluno/TccAlunoScreen';
// Professor
import ChamadaScreen from '../screens/professor/ChamadaScreen';
import FrequenciaScreen from '../screens/professor/FrequenciaScreen';
import MateriaisScreen from '../screens/professor/MateriaisScreen';
import NotasScreen from '../screens/professor/NotasScreen';
import NovaOfertaScreen from '../screens/professor/NovaOfertaScreen';
import OfertasProfessorScreen from '../screens/professor/OfertasProfessorScreen';
import TurmaScreen from '../screens/professor/TurmaScreen';
import TurmasScreen from '../screens/professor/TurmasScreen';
// Coordenação
import AprovarOfertasScreen from '../screens/coordenador/AprovarOfertasScreen';
import DisciplinaFormScreen from '../screens/coordenador/DisciplinaFormScreen';
import DisciplinasScreen from '../screens/coordenador/DisciplinasScreen';
import GestaoInicioScreen from '../screens/coordenador/GestaoInicioScreen';
import RelatoriosScreen from '../screens/coordenador/RelatoriosScreen';
// Secretaria
import AlunosScreen from '../screens/secretaria/AlunosScreen';
import DocumentosGestaoScreen from '../screens/secretaria/DocumentosGestaoScreen';
import SolicitacoesGestaoScreen from '../screens/secretaria/SolicitacoesGestaoScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tema = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: cores.primaria,
    background: cores.fundo,
    card: cores.cartao,
    text: cores.texto,
    border: cores.borda,
  },
};

const opcoesCabecalho = {
  headerStyle: { backgroundColor: cores.primaria },
  headerTintColor: '#FFFFFF',
  headerTitleStyle: { fontWeight: '700' },
  headerShadowVisible: false,
};

// [nome da rota, componente, título, ícone]
const ABAS = {
  aluno: [
    ['Inicio', AlunoInicioScreen, 'Início', 'home'],
    ['Matricula', MatriculaScreen, 'Matrícula', 'create'],
    ['Desempenho', DesempenhoScreen, 'Desempenho', 'stats-chart'],
    ['Servicos', ServicosScreen, 'Serviços', 'grid'],
    ['Perfil', PerfilScreen, 'Perfil', 'person'],
  ],
  professor: [
    ['Turmas', TurmasScreen, 'Minhas turmas', 'easel'],
    ['Ofertas', OfertasProfessorScreen, 'Ofertas', 'albums'],
    ['Orientacoes', TccListaScreen, 'Orientações de TCC', 'school'],
    ['CalendarioTab', CalendarioScreen, 'Calendário', 'calendar'],
    ['Perfil', PerfilScreen, 'Perfil', 'person'],
  ],
  coordenador: [
    ['Inicio', GestaoInicioScreen, 'Coordenação', 'home'],
    ['OfertasCoord', AprovarOfertasScreen, 'Aprovar ofertas', 'albums'],
    ['Disciplinas', DisciplinasScreen, 'Disciplinas', 'git-network'],
    ['Relatorios', RelatoriosScreen, 'Relatórios', 'bar-chart'],
    ['Perfil', PerfilScreen, 'Perfil', 'person'],
  ],
  secretaria: [
    ['Inicio', GestaoInicioScreen, 'Secretaria', 'home'],
    ['DocumentosGestao', DocumentosGestaoScreen, 'Documentos', 'newspaper'],
    ['SolicitacoesTab', SolicitacoesGestaoScreen, 'Solicitações', 'chatbox-ellipses'],
    ['CalendarioTab', CalendarioScreen, 'Calendário', 'calendar'],
    ['Perfil', PerfilScreen, 'Perfil', 'person'],
  ],
};

// Rótulo curto exibido embaixo do ícone na barra de abas.
const ROTULO_ABA = {
  Desempenho: 'Notas',
  'Minhas turmas': 'Turmas',
  'Orientações de TCC': 'TCC',
  'Aprovar ofertas': 'Ofertas',
  Coordenação: 'Início',
  Secretaria: 'Início',
};

function AbasDoPerfil() {
  const { usuario } = useAuth();
  const abas = ABAS[usuario.papel];
  return (
    <Tab.Navigator
      screenOptions={{
        ...opcoesCabecalho,
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.textoSecundario,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      {abas.map(([nome, componente, titulo, icone]) => (
        <Tab.Screen
          key={nome}
          name={nome}
          component={componente}
          options={{
            title: titulo,
            tabBarLabel: ROTULO_ABA[titulo] ?? titulo,
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? icone : `${icone}-outline`} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { usuario, iniciando } = useAuth();

  if (iniciando) return <Carregando />;

  return (
    <NavigationContainer theme={tema}>
      <Stack.Navigator screenOptions={{ ...opcoesCabecalho, headerBackButtonDisplayMode: 'minimal' }}>
        {!usuario ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={AbasDoPerfil} options={{ headerShown: false }} />
            {/* Telas abertas por cima das abas */}
            <Stack.Screen name="Calendario" component={CalendarioScreen} options={{ title: 'Calendário acadêmico' }} />
            <Stack.Screen name="EventoForm" component={EventoFormScreen} options={{ title: 'Evento' }} />
            <Stack.Screen name="ConfigSemestres" component={ConfigSemestresScreen} options={{ title: 'Semestres' }} />
            <Stack.Screen name="Historico" component={HistoricoScreen} options={{ title: 'Histórico escolar' }} />
            <Stack.Screen name="Documentos" component={DocumentosScreen} options={{ title: 'Documentos' }} />
            <Stack.Screen name="Solicitacoes" component={SolicitacoesScreen} options={{ title: 'Solicitações' }} />
            <Stack.Screen name="NovaSolicitacao" component={NovaSolicitacaoScreen} options={{ title: 'Nova solicitação' }} />
            <Stack.Screen name="SolicitacaoDetalhe" component={SolicitacaoDetalheScreen} options={{ title: 'Solicitação' }} />
            <Stack.Screen name="TccAluno" component={TccAlunoScreen} options={{ title: 'Meu TCC' }} />
            <Stack.Screen name="DisciplinaAluno" component={DisciplinaAlunoScreen} options={{ title: 'Disciplina' }} />
            <Stack.Screen name="Turma" component={TurmaScreen} options={{ title: 'Turma' }} />
            <Stack.Screen name="Notas" component={NotasScreen} options={{ title: 'Lançar notas' }} />
            <Stack.Screen name="Frequencia" component={FrequenciaScreen} options={{ title: 'Frequência' }} />
            <Stack.Screen name="Chamada" component={ChamadaScreen} options={{ title: 'Chamada' }} />
            <Stack.Screen name="Materiais" component={MateriaisScreen} options={{ title: 'Materiais didáticos' }} />
            <Stack.Screen name="NovaOferta" component={NovaOfertaScreen} options={{ title: 'Propor oferta' }} />
            <Stack.Screen name="TccLista" component={TccListaScreen} options={{ title: 'Processos de TCC' }} />
            <Stack.Screen name="TccDetalhe" component={TccDetalheScreen} options={{ title: 'TCC' }} />
            <Stack.Screen name="DisciplinaForm" component={DisciplinaFormScreen} options={{ title: 'Disciplina' }} />
            <Stack.Screen name="SolicitacoesGestao" component={SolicitacoesGestaoScreen} options={{ title: 'Solicitações' }} />
            <Stack.Screen name="Alunos" component={AlunosScreen} options={{ title: 'Alunos' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
