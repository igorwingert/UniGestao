// Define qual é o semestre em curso e qual está em período de matrícula.
import { useEffect, useState } from 'react';

import { Aviso, Botao, Campo, Tela } from '../../components/ui';
import { lerSemestres, salvarConfig } from '../../database/db';
import { executarComAlerta } from '../../hooks/useDados';

const FORMATO = /^\d{4}-[12]$/;

export default function ConfigSemestresScreen({ navigation }) {
  const [atual, setAtual] = useState('');
  const [matricula, setMatricula] = useState('');

  useEffect(() => {
    lerSemestres().then((s) => {
      setAtual(s.atual);
      setMatricula(s.matricula);
    });
  }, []);

  async function salvar() {
    const ok = await executarComAlerta(async () => {
      if (!FORMATO.test(atual) || !FORMATO.test(matricula)) {
        throw new Error('Use o formato AAAA-1 ou AAAA-2.');
      }
      if (matricula < atual) throw new Error('O semestre de matrícula não pode ser anterior ao atual.');
      await salvarConfig('semestre_atual', atual);
      await salvarConfig('semestre_matricula', matricula);
    }, 'Semestres atualizados.');
    if (ok) navigation.goBack();
  }

  return (
    <Tela>
      <Aviso>
        O semestre em curso define as turmas com diário de classe e o desempenho do aluno. O semestre de matrícula
        define quais ofertas aparecem para matrícula e para propostas dos professores.
      </Aviso>
      <Campo rotulo="Semestre em curso" value={atual} onChangeText={setAtual} placeholder="2026-2" />
      <Campo rotulo="Semestre de matrícula" value={matricula} onChangeText={setMatricula} placeholder="2027-1" />
      <Botao titulo="Salvar" icone="checkmark" onPress={salvar} />
    </Tela>
  );
}
