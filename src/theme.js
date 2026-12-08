// Cores e medidas compartilhadas pelas telas.
export const cores = {
  primaria: '#1E3A8A',
  primariaEscura: '#172554',
  primariaClara: '#E8EEFB',
  destaque: '#F59E0B',
  fundo: '#F4F6FA',
  cartao: '#FFFFFF',
  texto: '#111827',
  textoSecundario: '#6B7280',
  borda: '#E5E7EB',
  sucesso: '#16A34A',
  sucessoClaro: '#DCFCE7',
  perigo: '#DC2626',
  perigoClaro: '#FEE2E2',
  alerta: '#B45309',
  alertaClaro: '#FEF3C7',
  info: '#2563EB',
  infoClaro: '#DBEAFE',
  neutro: '#4B5563',
  neutroClaro: '#F3F4F6',
};

export const tons = {
  success: { texto: cores.sucesso, fundo: cores.sucessoClaro },
  danger: { texto: cores.perigo, fundo: cores.perigoClaro },
  warning: { texto: cores.alerta, fundo: cores.alertaClaro },
  info: { texto: cores.info, fundo: cores.infoClaro },
  neutral: { texto: cores.neutro, fundo: cores.neutroClaro },
};

export const espaco = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const raio = 12;
