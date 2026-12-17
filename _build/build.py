#!/usr/bin/env python3
"""Gera index.html e assets/js/pacotes.js a partir de pacotes.json e imagens.json.
Uso: python3 _build/build.py   (rodar na pasta do site)"""
import json, html, pathlib

B = pathlib.Path(__file__).parent
R = B.parent
D = json.loads((B / 'pacotes.json').read_text())
IMG = json.loads((B / 'imagens.json').read_text())
DEST, PAC = D['destinos'], D['pacotes']
esc = html.escape
brl = lambda n: 'R$ ' + f'{n:,.0f}'.replace(',', '.')

def img(key, alt, cls='', lazy=True, extra=''):
    f = IMG[key]
    return (f'<img src="assets/img/{f["arq"]}" alt="{esc(alt)}" width="{f["w"]}" height="{f["h"]}"'
            f'{" loading=\"lazy\"" if lazy else " fetchpriority=\"high\""}{f" class=\"{cls}\"" if cls else ""}{extra}>')

def a_partir(p):
    pr = p['precos']
    return min(v for k, v in pr.items())

def cidades_curtas(lst):
    curto = {'Belo Horizonte': 'BH', 'Conselheiro Lafaiete': 'Lafaiete'}
    return ', '.join(curto.get(c, c) for c in lst[:-1]) + ' e ' + curto.get(lst[-1], lst[-1])

# ---------- cards ----------
cards = []
for p in PAC:
    d = DEST[p['dest']]
    pr = p['precos']
    linhas = []
    if 'pessoa' in pr:
        linhas.append(f'<li class="precos__unico"><span>Valor por pessoa</span><b>{brl(pr["pessoa"])}</b></li>')
    else:
        linhas.append(f'<li><span>Quarto duplo/casal</span><b>{brl(pr["duplo"])}</b></li>')
        linhas.append(f'<li><span>{esc(p.get("triplo_txt", "Triplo/quádruplo"))}</span><b>{brl(pr["triplo"])}</b></li>')
        if 'crianca' in pr:
            linhas.append(f'<li><span>{esc(p.get("crianca_txt", "Criança"))}</span><b>{brl(pr["crianca"])}</b></li>')
    lineup = ''
    if p.get('lineup'):
        lineup = '<ul class="lineup">' + ''.join(f'<li><small>{a}</small>{esc(b)}</li>' for a, b in p['lineup']) + '</ul>'
    selo = f'<span class="selo">{esc(p["selo"])}</span>' if p.get('selo') else ''
    horario = f'<p class="card__hora">{esc(p["horario"])}</p>' if p.get('horario') else ''
    inclui = ''.join(f'<li>{esc(i)}</li>' for i in p['inclui'])
    cards.append(f'''
      <article class="card reveal{" card--destaque" if p.get("selo") == "Festival de Verão" else ""}" data-dest="{p["dest"]}" style="--cor:{d["cor"]}">
        {selo}
        <div class="card__foto">{img(d["img_card"], f"{d['nome']} - {d['uf']}")}<span class="card__dest">{esc(d["nome"])} <small>{d["uf"]}</small></span></div>
        <div class="card__corpo">
          <div class="card__topo">
            <span class="card__data"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-cal"/></svg>{p["ida"]} a {p["volta"]}</span>
            <span class="card__dias">{p["dias"]} dias</span>
          </div>
          {horario}{lineup}
          <ul class="card__inclui">{inclui}</ul>
          <ul class="precos">{"".join(linhas)}</ul>
          <p class="card__nota">{esc(p["obs"])}</p>
          <p class="card__pag">30% no Pix + até <b>{p["parcelas"]}x sem juros</b></p>
          <p class="card__emb"><b>Embarques:</b> {esc(cidades_curtas(p["embarques"]))}</p>
          <a href="#reserva" class="btn btn--azul js-escolher" data-pacote="{p["id"]}">Reservar esta data</a>
        </div>
      </article>''')

# ---------- filtros ----------
filtros = ['<button type="button" class="filtro ativo" data-filtro="todos">Todos <small>' + str(len(PAC)) + '</small></button>']
for k, d in DEST.items():
    n = sum(1 for p in PAC if p['dest'] == k)
    filtros.append(f'<button type="button" class="filtro" data-filtro="{k}" style="--cor:{d["cor"]}">{esc(d["nome"])} <small>{n}</small></button>')

# ---------- destinos ----------
destinos = []
for k, d in DEST.items():
    ps = [p for p in PAC if p['dest'] == k]
    menor = min(a_partir(p) for p in ps)
    datas = ' · '.join(f'{p["ida"]}' for p in ps)
    destinos.append(f'''
      <article class="destino-card reveal" style="--cor:{d["cor"]}">
        {img(d["img"], f"{d['nome']} - {d['uf']}")}
        <video class="destino-card__video" muted loop playsinline preload="none" poster="assets/img/{IMG[d["img"]]["arq"]}" aria-hidden="true">
          <source data-src="assets/video/{d["video"]}.webm" type="video/webm"><source data-src="assets/video/{d["video"]}.mp4" type="video/mp4">
        </video>
        <div class="destino-card__txt">
          <span class="destino-card__tag">{esc(d["tag"])}</span>
          <h3>{esc(d["nome"])} <small>{d["uf"]}</small></h3>
          <p>{esc(d["frase"])}</p>
          <p class="destino-card__info"><b>{len(ps)} {"saída" if len(ps) == 1 else "saídas"}</b>: {datas}</p>
          <p class="destino-card__preco">a partir de <b>{brl(menor)}</b></p>
          <a href="#pacotes" class="btn btn--sol btn--sm js-filtrar" data-filtro="{k}">Ver datas</a>
        </div>
      </article>''')

# ---------- quiz: opções de destino ----------
q_dest = []
for k, d in DEST.items():
    ps = [p for p in PAC if p['dest'] == k]
    menor = min(a_partir(p) for p in ps)
    q_dest.append(f'<label class="op op--foto"><input type="radio" name="destino" value="{k}" required>'
                  f'<span>{img(d["img_card"], "")}<b>{esc(d["nome"])}</b><small>{len(ps)} datas · a partir de {brl(menor)}</small></span></label>')

menor_geral = min(a_partir(p) for p in PAC)
galeria = ''.join(
    f'<figure class="g{i+1} reveal">{img(k, IMG[k]["alt"])}<figcaption>{esc(IMG[k]["legenda"])}</figcaption></figure>'
    for i, k in enumerate(IMG['_galeria']))

tpl = (B / 'index.tpl.html').read_text()
out = (tpl.replace('{{CARDS}}', ''.join(cards))
          .replace('{{FILTROS}}', '\n'.join(filtros))
          .replace('{{DESTINOS}}', ''.join(destinos))
          .replace('{{QUIZ_DESTINOS}}', '\n'.join(q_dest))
          .replace('{{GALERIA}}', galeria)
          .replace('{{MENOR}}', brl(menor_geral).replace('R$ ', ''))
          .replace('{{N_PACOTES}}', str(len(PAC)))
          .replace('{{ESTRADA}}', (B / 'estrada.html').read_text())
          .replace('{{ICONES}}', (B / 'icons.html').read_text())
          .replace('{{HERO_1}}', img('hero1', '', lazy=False))
          .replace('{{HERO_2}}', img('hero2', ''))
          .replace('{{HERO_3}}', img('hero3', '')))
for k in IMG:
    if not k.startswith('_'):
        out = out.replace('{{IMG:' + k + '}}', 'assets/img/' + IMG[k]['arq'])
assert '{{' not in out, out[out.index('{{'):out.index('{{') + 40]
(R / 'index.html').write_text(out)

js = {'destinos': {k: {'nome': d['nome'], 'uf': d['uf']} for k, d in DEST.items()},
      'pacotes': [{k: p[k] for k in ('id', 'dest', 'ida', 'volta', 'dias', 'precos', 'obs', 'parcelas', 'embarques') if k in p}
                  | {'triplo_txt': p.get('triplo_txt', 'Triplo/quádruplo'), 'selo': p.get('selo', '')} for p in PAC]}
(R / 'assets/js/pacotes.js').write_text('/* gerado por _build/build.py a partir de _build/pacotes.json: edite lá */\nwindow.GT_DADOS = '
                                        + json.dumps(js, ensure_ascii=False, indent=1) + ';\n')
print('ok:', len(PAC), 'pacotes')
