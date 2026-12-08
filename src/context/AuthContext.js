import { createContext, useContext, useEffect, useState } from 'react';

import { getDatabase } from '../database/db';
import * as auth from '../services/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [iniciando, setIniciando] = useState(true);
  const [erroInicial, setErroInicial] = useState(null);

  // Ao abrir o app: prepara o banco e restaura a sessão salva no AsyncStorage.
  useEffect(() => {
    (async () => {
      try {
        await getDatabase();
        setUsuario(await auth.restaurarSessao());
      } catch (erro) {
        console.error(erro);
        setErroInicial(erro.message);
      } finally {
        setIniciando(false);
      }
    })();
  }, []);

  const valor = {
    usuario,
    iniciando,
    erroInicial,
    entrar: async (email, senha) => setUsuario(await auth.entrar(email, senha)),
    cadastrar: async (dados) => setUsuario(await auth.cadastrarAluno(dados)),
    sair: async () => {
      await auth.sair();
      setUsuario(null);
    },
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return contexto;
}
