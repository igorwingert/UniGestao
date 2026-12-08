// Monta o PDF de um documento já emitido pela secretaria (R5).
import { lerSemestres } from '../database/db';
import { listarMatriculasDoAluno, obterHistorico } from './academico';
import {
  gerarECompartilharPdf,
  htmlAtestadoFrequencia,
  htmlDeclaracaoMatricula,
  htmlHistorico,
} from './pdf';
import { rotuloDocumento } from '../utils/constantes';

export async function baixarDocumento(documento) {
  const { atual } = await lerSemestres();
  const historico = await obterHistorico(documento.aluno_id);
  let html;
  if (documento.tipo === 'historico_escolar') {
    html = htmlHistorico(historico, documento.codigo_verificacao);
  } else {
    const matriculas = await listarMatriculasDoAluno(documento.aluno_id, atual);
    html =
      documento.tipo === 'atestado_frequencia'
        ? htmlAtestadoFrequencia(historico.aluno, matriculas, atual, documento)
        : htmlDeclaracaoMatricula(historico.aluno, matriculas, atual, documento);
  }
  await gerarECompartilharPdf(html, rotuloDocumento(documento.tipo));
}
