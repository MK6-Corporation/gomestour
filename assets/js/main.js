/* Gomes Tur | site de excursões
   Os pacotes ficam em assets/js/pacotes.js (gerado de _build/pacotes.json). */
const PIXEL_ID = 'SEU_PIXEL_ID';        // troque também no <head> do index.html e do obrigado.html
const WHATS = '5531996935670';

const px = (...a) => { if (window.fbq) window.fbq(...a); };
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const curto = c => ({ 'Belo Horizonte': 'BH', 'Conselheiro Lafaiete': 'Lafaiete' }[c] || c);

document.addEventListener('DOMContentLoaded', () => {
  const DADOS = window.GT_DADOS;

  /* Topo muda ao rolar */
  const topo = document.getElementById('topo');
  const aoRolar = () => topo.classList.toggle('rolou', scrollY > 40);
  addEventListener('scroll', aoRolar, { passive: true }); aoRolar();

  /* Copia o ônibus do hero para a rota e para o quiz */
  const modelo = document.getElementById('bus-modelo');
  document.querySelectorAll('[data-bus]').forEach(el => {
    const c = modelo.cloneNode(true);
    c.removeAttribute('id'); c.classList.remove('bus--hero');
    c.querySelector('.bus__fumaca')?.remove();
    el.appendChild(c);
  });

  /* Reveal ao rolar */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
  }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ViewContent quando os pacotes aparecem */
  const ioVC = new IntersectionObserver(es => { if (es[0].isIntersecting) {
    px('track', 'ViewContent', { content_name: 'Férias', content_category: 'Excursão', value: 600, currency: 'BRL' });
    ioVC.disconnect(); } }, { threshold: .2 });
  ioVC.observe(document.getElementById('pacotes'));

  /* Contact em todo clique de WhatsApp */
  document.querySelectorAll('.js-zap').forEach(a => a.addEventListener('click', () => px('track', 'Contact')));

  videos();
  filtros();
  rota();
  quiz(DADOS);
  document.getElementById('ano').textContent = new Date().getFullYear();
});

/* ---------- Vídeos dos destinos: só carregam quando aparecem ---------- */
function videos() {
  const vs = [...document.querySelectorAll('.destino-card__video')];
  if (!vs.length || reduz || navigator.connection?.saveData) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.dataset.ok) { v.querySelectorAll('source').forEach(s => s.src = s.dataset.src); v.load(); v.dataset.ok = 1;
        v.addEventListener('playing', () => v.classList.add('tocando'), { once: true }); }
      v.play().catch(() => {});
    } else v.pause();
  }), { threshold: .35 });
  vs.forEach(v => io.observe(v));
}

/* ---------- Filtro de destinos ---------- */
function filtros() {
  const bts = [...document.querySelectorAll('.filtro')];
  const cards = [...document.querySelectorAll('.cards .card')];
  const aplica = f => {
    bts.forEach(b => b.classList.toggle('ativo', b.dataset.filtro === f));
    cards.forEach(c => {
      const mostra = f === 'todos' || c.dataset.dest === f;
      if (mostra && c.hidden) { c.hidden = false; c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra'); }
      else if (!mostra) c.hidden = true;
    });
    if (f !== 'todos') px('trackCustom', 'FiltroDestino', { destino: f });
  };
  bts.forEach(b => b.addEventListener('click', () => aplica(b.dataset.filtro)));
  document.querySelectorAll('.js-filtrar').forEach(a => a.addEventListener('click', () => aplica(a.dataset.filtro)));
}

/* ---------- Ônibus percorrendo a rota conforme a rolagem ---------- */
function rota() {
  const box = document.getElementById('rota'); if (!box) return;
  const path = document.getElementById('rota-path');
  const feita = document.getElementById('rota-feita');
  const bus = box.querySelector('.rota__bus');
  const pontos = [...box.querySelectorAll('.rota__pontos li')];
  const lista = [...document.querySelectorAll('.rota__lista li')];
  const L = path.getTotalLength();
  feita.style.strokeDasharray = L;
  pontos.forEach(li => {
    const pt = path.getPointAtLength(+li.dataset.p * L);
    li.style.setProperty('--x', pt.x / 10 + '%');
    li.style.setProperty('--y', pt.y / 2.6 + '%');
  });
  let alvo = 0, atual = 0, rodando = false;
  const desenha = p => {
    const esc = box.clientWidth / 1000;
    const a = path.getPointAtLength(p * L);
    const b = path.getPointAtLength(Math.min(L, p * L + 4));
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    const w = bus.offsetWidth, h = w * 100 / 240;
    bus.style.transform = `translate(${a.x * esc - w / 2}px, ${a.y * esc - h * .8}px) rotate(${ang}deg)`;
    feita.style.strokeDashoffset = L * (1 - p);
    [...pontos, ...lista].forEach(li => li.classList.toggle('passou', p >= +li.dataset.p - .01));
  };
  const calcula = () => {
    const r = box.getBoundingClientRect(), vh = innerHeight;
    alvo = Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .7 + r.height)));
    if (!rodando) { rodando = true; requestAnimationFrame(passo); }
  };
  const passo = () => {
    atual += (alvo - atual) * (reduz ? 1 : .12);
    desenha(atual);
    if (Math.abs(alvo - atual) > .001) requestAnimationFrame(passo); else rodando = false;
  };
  addEventListener('scroll', calcula, { passive: true });
  addEventListener('resize', calcula);
  calcula();
}

/* ---------- Quiz de pré-qualificação ---------- */
function quiz(DADOS) {
  const form = document.getElementById('quiz'); if (!form) return;
  const todas = [...form.querySelectorAll('.etapa')];
  const btnProx = document.getElementById('q-prox');
  const btnVoltar = document.getElementById('q-voltar');
  const btnEnviar = document.getElementById('q-enviar');
  const erro = form.querySelector('.form__erro');
  const feito = form.querySelector('.quiz__feito');
  const bus = form.querySelector('.quiz__bus');
  const boxSaidas = document.getElementById('q-saidas');
  const boxEmb = document.getElementById('q-embarques');
  const tel = form.elements.telefone;
  let i = 0, iniciou = false;

  const pacote = () => DADOS.pacotes.find(p => p.id === form.elements.saida?.value);
  const temQuarto = () => { const p = pacote(); return !p || !('pessoa' in p.precos); };
  const etapas = () => todas.filter(e => e.dataset.etapa !== 'quarto' || temQuarto());

  // UTMs e fbclid
  const qs = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach(k => {
    const v = qs.get(k) || sessionStorage.getItem('gt_' + k);
    if (v) { sessionStorage.setItem('gt_' + k, v); form.elements[k].value = v; }
  });

  form.addEventListener('input', () => { if (!iniciou) { iniciou = true; px('track', 'InitiateCheckout', { currency: 'BRL', value: 600 }); } });

  /* Datas do destino escolhido */
  function montaSaidas() {
    const dest = form.elements.destino.value;
    const atual = form.elements.saida?.value;
    boxSaidas.innerHTML = DADOS.pacotes.filter(p => p.dest === dest).map(p => {
      const menor = Math.min(...Object.values(p.precos));
      return `<label class="op"><input type="radio" name="saida" value="${p.id}" ${p.id === atual ? 'checked' : ''} required>
        <span><b>${p.ida} a ${p.volta}</b><small>${p.selo ? p.selo + ' · ' : ''}${p.dias} dias · a partir de ${brl(menor)}</small></span></label>`;
    }).join('');
    ligaRadios(boxSaidas);
  }
  /* Cidades de embarque da data escolhida */
  function montaEmbarques() {
    const p = pacote(); if (!p) return;
    const atual = form.elements.embarque?.value;
    boxEmb.innerHTML = p.embarques.map(c =>
      `<label class="op"><input type="radio" name="embarque" value="${c}" ${c === atual ? 'checked' : ''} required><span>${curto(c)}</span></label>`).join('');
    document.getElementById('q-triplo').textContent = p.triplo_txt;
    ligaRadios(boxEmb);
  }
  function ligaRadios(raiz) {
    raiz.querySelectorAll('input[type=radio]').forEach(r => r.addEventListener('change', () => {
      if (r.name === 'destino') { montaSaidas(); }
      if (r.name === 'saida') { montaEmbarques(); if (!temQuarto()) form.querySelectorAll('input[name=quarto]').forEach(q => q.checked = false); }
      setTimeout(() => { if (etapas()[i]?.contains(r)) avancar(); }, 280);
    }));
  }
  ligaRadios(form.querySelector('[data-etapa=destino]'));
  ligaRadios(form.querySelector('[data-etapa=quarto]'));
  ligaRadios(form.querySelector('[data-etapa=momento]'));

  /* "Reservar esta data" nos cards já marca destino e data */
  document.querySelectorAll('.js-escolher').forEach(b => b.addEventListener('click', () => {
    const p = DADOS.pacotes.find(x => x.id === b.dataset.pacote); if (!p) return;
    form.querySelector(`input[name=destino][value="${p.dest}"]`).checked = true;
    montaSaidas();
    form.querySelector(`input[name=saida][value="${p.id}"]`).checked = true;
    montaEmbarques();
    if (!iniciou) form.dispatchEvent(new Event('input'));
    ir(etapas().findIndex(e => e.dataset.etapa === 'grupo'));
  }));

  // Contadores
  form.querySelectorAll('.cnt button').forEach(b => b.addEventListener('click', () => {
    const inp = b.parentElement.querySelector('input');
    inp.value = Math.min(+inp.max, Math.max(+inp.min, +inp.value + +b.dataset.d));
    form.querySelector('.campo--idades').hidden = +form.elements.criancas.value === 0;
    form.dispatchEvent(new Event('input'));
  }));

  // Máscara de telefone
  tel.addEventListener('input', () => {
    const d = tel.value.replace(/\D/g, '').slice(0, 11);
    tel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  });

  function valida() {
    const et = etapas()[i];
    let msg = '';
    if (et.dataset.etapa === 'contato') {
      if (form.elements.nome.value.trim().length < 2) msg = 'Digite seu nome.';
      else if (tel.value.replace(/\D/g, '').length < 10) msg = 'Digite um WhatsApp com DDD.';
      else if (!form.elements.lgpd.checked) msg = 'Marque a autorização para continuar.';
    } else {
      const req = et.querySelector('[required]');
      if (req && req.type === 'radio' && !form.elements[req.name]?.value) msg = 'Escolha uma opção para continuar.';
    }
    erro.hidden = !msg; erro.textContent = msg;
    if (msg) { form.classList.remove('tremer'); void form.offsetWidth; form.classList.add('tremer'); }
    return !msg;
  }

  function ir(n) {
    const lista = etapas(), total = lista.length;
    const volta = n < i;
    todas.forEach(e => e.classList.remove('ativa', 'volta'));
    i = Math.max(0, Math.min(total - 1, n));
    lista[i].classList.add('ativa'); lista[i].classList.toggle('volta', volta);
    document.getElementById('q-n').textContent = i + 1;
    document.getElementById('q-t').textContent = total;
    btnVoltar.hidden = i === 0;
    btnProx.hidden = i === total - 1;
    btnEnviar.hidden = i !== total - 1;
    erro.hidden = true;
    const p = i / (total - 1);
    feito.style.width = p * 100 + '%';
    bus.style.left = `calc(${p} * (100% - 34px - 84px))`;
    form.classList.add('andando'); setTimeout(() => form.classList.remove('andando'), 750);
    if (lista[i].dataset.etapa === 'contato') resumo();
    if (iniciou) px('trackCustom', 'QuizEtapa', { etapa: i + 1, nome: lista[i].dataset.etapa });
  }
  function avancar() { if (valida()) ir(i + 1); }
  btnProx.addEventListener('click', avancar);
  btnVoltar.addEventListener('click', () => ir(i - 1));

  function calc() {
    const f = form.elements, p = pacote(); if (!p) return null;
    const ad = +f.adultos.value, cr = +f.criancas.value, pr = p.precos;
    const unit = 'pessoa' in pr ? pr.pessoa : pr[f.quarto.value || 'duplo'];
    const crOk = 'crianca' in pr;
    const total = ad * unit + (crOk ? cr * pr.crianca : 0);
    return { p, ad, cr, unit, crOk, total, dest: DADOS.destinos[p.dest] };
  }
  function resumo() {
    const f = form.elements, c = calc(); if (!c) return;
    const linhas = [['Destino', `${c.dest.nome} - ${c.dest.uf}`], ['Saída', `${c.p.ida} a ${c.p.volta}`],
      ['Pessoas', `${c.ad} adulto(s)` + (c.cr ? ` + ${c.cr} criança(s)` : '')]];
    if (temQuarto()) linhas.push(['Quarto', f.quarto.value === 'triplo' ? c.p.triplo_txt : 'Duplo/casal']);
    linhas.push(['Embarque', f.embarque.value]);
    const obsCr = c.cr && !c.crOk ? ' Valor das crianças não incluso: sob consulta.' : c.crOk ? ' Crianças abaixo da faixa indicada: valor sob consulta.' : '';
    document.getElementById('q-resumo').innerHTML =
      `<dl>${linhas.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
       <div class="resumo__total"><span>Estimativa total</span><strong data-total>${brl(0)}</strong></div>
       <p class="resumo__obs">Sinal de 30%: ${brl(c.total * .3)} no Pix, restante em até ${c.p.parcelas}x sem juros. ${c.p.obs}${obsCr} Valores sujeitos a disponibilidade.</p>`;
    contaAte(document.querySelector('[data-total]'), c.total);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!valida()) return;
    const f = form.elements, c = calc();
    const msg = [
      `Olá, Ademilson! Quero reservar a excursão para *${c.dest.nome}* ☀️`,
      ``,
      `*Nome:* ${f.nome.value.trim()}`,
      `*WhatsApp:* ${tel.value}`,
      `*Saída:* ${c.p.ida} a ${c.p.volta}${c.p.selo ? ' (' + c.p.selo + ')' : ''}`,
      `*Pessoas:* ${c.ad} adulto(s)${c.cr ? ` e ${c.cr} criança(s)${f.idades.value ? ` (${f.idades.value})` : ''}` : ''}`,
      temQuarto() ? `*Quarto:* ${f.quarto.value === 'triplo' ? c.p.triplo_txt : 'Duplo/casal'}` : null,
      `*Embarque:* ${f.embarque.value}`,
      `*Quando quero fechar:* ${f.momento.value}`,
      `*Estimativa do site:* ${brl(c.total)}${c.cr && !c.crOk ? ' (sem as crianças)' : ''}`,
      ``,
      `Pode confirmar a disponibilidade?`
    ].filter(l => l !== null).join('\n');
    sessionStorage.setItem('gt_lead', JSON.stringify({ msg, valor: c.total, saida: `${c.dest.nome} ${c.p.ida}`, momento: f.momento.value }));
    location.href = 'obrigado.html';
  });

  ir(0);
}

function contaAte(el, fim) {
  if (reduz) { el.textContent = brl(fim); return; }
  const t0 = performance.now(), dur = 900;
  const f = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = brl(Math.round(fim * e)); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
