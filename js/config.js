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

// Dados reais, lidos de visionari.com.br/lojas em 04/12/2026
export const WHATS = '5511999921878'; // CONFIRMAR: é o mesmo número para as duas lojas?
export const LOJAS = [
  {
    id: 'cj', marca: 'Visionari', curto: 'Cidade Jardim', local: 'Shopping Cidade Jardim',
    desc: 'Curadoria de eyewear independente.',
    endereco: 'Av. Magalhães de Castro, 12.000 — Cidade Jardim', cep: 'São Paulo/SP — CEP 05676-900',
    foto: 'img/marca/loja-visionari.webp',
    mapa: 'https://www.google.com/maps/dir/?api=1&destination=Shopping%20Cidade%20Jardim%2C%20Av.%20Magalh%C3%A3es%20de%20Castro%2C%2012000%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2005676-900',
  },
  {
    id: 'ig', marca: 'Illesteva', curto: 'Iguatemi', local: 'Shopping Iguatemi São Paulo',
    desc: 'Experiência dedicada à marca.',
    endereco: 'Av. Brig. Faria Lima, 2.232 — Piso térreo — Jardim Paulistano', cep: 'São Paulo/SP — CEP 01489-900',
    foto: 'img/marca/loja-illesteva.webp',
    mapa: 'https://www.google.com/maps/dir/?api=1&destination=Shopping%20Iguatemi%20S%C3%A3o%20Paulo%2C%20Av.%20Brigadeiro%20Faria%20Lima%2C%202232%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2001489-900',
  },
];
export const HORARIO = [['Segunda a sábado', '10h às 22h'], ['Domingos e feriados', '12h às 20h']];
export const CANAIS = [
  { id: 'cj', curto: 'Cidade Jardim', frase: 'no Cidade Jardim' },
  { id: 'ig', curto: 'Iguatemi', frase: 'no Iguatemi' },
  { id: 'on', curto: 'On-line', frase: 'on-line' },
];
export const POUCAS = 2; // até quantas unidades vira "últimas unidades"

export const brl = (v) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
export const whats = (texto) => `https://wa.me/${WHATS}?text=${encodeURIComponent(texto)}`;
