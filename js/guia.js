// Guia "qual é o meu grau?": teste de leitura na tela. É orientação, não exame.
import { $, $$ } from './ui.js';
import { MARCA, whats } from './config.js';

// Altura da letra (em pontos tipográficos, 1 pt = 0,3528 mm) de cada linha e o
// grau sugerido quando ela é a MENOR lida com conforto a ~40 cm.
// CONFIRMAR: tabela de demonstração, no padrão dos cartões de teste de óculos
// de leitura. Precisa ser validada por um profissional antes de ir ao ar.
const LINHAS = [
  { pt: 16, grau: '+3,00', frase: 'A luz da manhã entra devagar pela janela.' },
  { pt: 14, grau: '+2,50', frase: 'Um bom livro pede silêncio e uma xícara de café.' },
  { pt: 12, grau: '+2,00', frase: 'O cardápio do restaurante tinha letras miúdas demais.' },
  { pt: 10, grau: '+1,50', frase: 'Na bula do remédio, cada palavra parece menor que a anterior.' },
  { pt: 8, grau: '+1,00', frase: 'As mensagens no celular ficam nítidas quando a letra é assim pequena.' },
  { pt: 6, grau: null, frase: 'Quem lê esta linha com conforto talvez ainda não precise de óculos de leitura.' },
];
const MM_CARTAO = 53.98; // lado mais curto de um cartão padrão ISO/IEC 7810 ID-1
let alturaCartao = 200; try { alturaCartao = Math.min(330, +localStorage.getItem('visionari-demo-cartao') || 200); } catch { /* padrão */ }

const ref = $('#cartao-ref'), escala = $('#g-escala');
const aplicar = () => { ref.style.setProperty('--h', alturaCartao + 'px'); };
escala.value = alturaCartao; aplicar();
escala.addEventListener('input', () => { alturaCartao = +escala.value; aplicar(); });

function linhas() {
  const pxPorMm = alturaCartao / MM_CARTAO;
  $('#g-linhas').innerHTML = LINHAS.map((l, i) => `<li><button type="button" data-i="${i}" style="font-size:${(l.pt * 0.3528 * pxPorMm).toFixed(1)}px"><b>${String.fromCharCode(65 + i)}</b><span>${l.frase}</span></button></li>`).join('');
}
function ir(n) {
  if (n === 2) { try { localStorage.setItem('visionari-demo-cartao', alturaCartao); } catch { /* segue */ } linhas(); }
  $$('.passo').forEach((p) => (p.hidden = +p.dataset.passo !== n));
  $$('.passos i').forEach((i, k) => i.classList.toggle('on', k < n));
  $('.guia').scrollIntoView({ block: 'start' });
}
function resultado(grau, texto) {
  $('#g-grau').textContent = grau; $('#g-texto').textContent = texto;
  const numerico = /^\+/.test(grau);
  $('#g-ver').hidden = !numerico;
  $('#g-zap').href = whats(numerico ? `Olá! Fiz o teste de leitura no site e a orientação foi começar pelo grau ${grau}. Gostaria de experimentar os óculos ${MARCA.nome} no quiosque.` : `Olá! Fiz o teste de leitura no site e gostaria de experimentar os óculos ${MARCA.nome} na loja.`);
  ir(3);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) ir(+b.dataset.ir); });
$('#g-linhas').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const l = LINHAS[+b.dataset.i];
  if (!l.grau) resultado('Sem grau', 'Você leu a menor linha com conforto: talvez ainda não precise de óculos de leitura. Se sente cansaço ao ler, vale conversar com um oftalmologista.');
  else resultado(l.grau, `Comece experimentando ${l.grau}. No quiosque, prove também o grau logo acima e o logo abaixo: o certo é o que deixa a leitura confortável a 40 cm, sem esforço.`);
});
$('#g-nenhuma').addEventListener('click', () => resultado('+3,50', 'Comece experimentando +3,50, o maior grau da linha. Como nenhuma linha ficou confortável, vale marcar uma consulta: pode ser que você precise de óculos feitos sob medida.'));
