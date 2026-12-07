// ============================================================
// ÚNICO LUGAR onde mora o nome da marca própria.
// O nome final não está decidido (Ozi? Zee? outro). Troque AQUI
// e o site inteiro acompanha: textos, títulos, logotipo desenhado,
// animação de partículas e mensagens de WhatsApp.
// ============================================================
export const MARCA = {
  nome: 'Ozi',                       // <- trocar aqui (ex.: 'Zee')
  nomeAntigo: 'Visionari Light',     // como a linha se chama hoje no site
  assinatura: 'reading glasses',
  frase: 'Óculos de leitura para uma vida mais leve.',
  fraseSolar: 'Óculos para uma vida mais leve, solar e real.',
  personalidade: ['leve', 'criativa', 'autêntica', 'solar', 'boêmia', 'contemporânea'],
};

// Paleta dos brand books enviados pelo cliente
export const PALETA = {
  sol: '#FFE600', terracota: '#D4643F', oliva: '#5A6B3E',
  indigo: '#2E4E7E', areia: '#F4E9DD', vinho: '#6B1E32', tinta: '#2A1A12',
};

// Um ponto de venda só: o quiosque no Shopping Cidade Jardim (a loja do Iguatemi fecha em 28/02).
// Endereço do shopping lido de visionari.com.br/lojas em 04/12/2026.
// A foto usada já mostra o quiosque do Cidade Jardim. CONFIRMAR: piso e horário do quiosque.
export const WHATS = '5511999921878'; // CONFIRMAR: continua sendo este o número
export const LOJAS = [
  {
    id: 'cj', marca: 'Quiosque Visionari', curto: 'quiosque', local: 'Shopping Cidade Jardim',
    desc: 'Toda a curadoria num endereço só: Illesteva e a linha da casa.',
    endereco: 'Av. Magalhães de Castro, 12.000 — Cidade Jardim', cep: 'São Paulo/SP — CEP 05676-900',
    foto: 'img/marca/loja-visionari.webp',
    mapa: 'https://www.google.com/maps/dir/?api=1&destination=Shopping%20Cidade%20Jardim%2C%20Av.%20Magalh%C3%A3es%20de%20Castro%2C%2012000%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2005676-900',
  },
];
export const HORARIO = [['Segunda a sábado', '10h às 22h'], ['Domingos e feriados', '12h às 20h']];
export const CANAIS = [
  { id: 'cj', curto: 'Quiosque', frase: 'no quiosque' },
  { id: 'ig', curto: 'Acervo', frase: 'no acervo' }, // chave antiga mantida; peças fora do quiosque, levadas sob pedido (CONFIRMAR)
  { id: 'on', curto: 'On-line', frase: 'on-line' },
];
export const POUCAS = 2; // até quantas unidades vira "últimas unidades"

export const brl = (v) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
export const whats = (texto) => `https://wa.me/${WHATS}?text=${encodeURIComponent(texto)}`;
