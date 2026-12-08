import { ItemLista, Secao, Tela } from '../../components/ui';
import { cores } from '../../theme';

export default function ServicosScreen({ navigation }) {
  return (
    <Tela>
      <Secao titulo="Vida acadêmica">
        <ItemLista
          icone="document-text-outline"
          titulo="Histórico escolar"
          subtitulo="Disciplinas cursadas, médias e CR — exportar em PDF"
          onPress={() => navigation.navigate('Historico')}
        />
        <ItemLista
          icone="calendar-outline"
          corIcone={cores.sucesso}
          titulo="Calendário acadêmico"
          subtitulo="Matrícula, provas, prazos e feriados"
          onPress={() => navigation.navigate('Calendario')}
        />
        <ItemLista
          icone="school-outline"
          corIcone="#7C3AED"
          titulo="Trabalho de Conclusão de Curso"
          subtitulo="Proposta, orientação, entregas e defesa"
          onPress={() => navigation.navigate('TccAluno')}
        />
      </Secao>
      <Secao titulo="Secretaria">
        <ItemLista
          icone="newspaper-outline"
          corIcone={cores.info}
          titulo="Documentos acadêmicos"
          subtitulo="Declaração de matrícula, histórico oficial, atestado"
          onPress={() => navigation.navigate('Documentos')}
        />
        <ItemLista
          icone="chatbox-ellipses-outline"
          corIcone={cores.alerta}
          titulo="Solicitações administrativas"
          subtitulo="Revisão de nota, trancamento, justificativa de falta…"
          onPress={() => navigation.navigate('Solicitacoes')}
        />
      </Secao>
    </Tela>
  );
}
