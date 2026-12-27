{
  const $ = id => document.getElementById(id), S = window.SHOP, reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.querySelectorAll('[data-when]').forEach(e => { e.hidden = (e.dataset.when === 'pay') !== !!(S.oplataVklyuchena && S.tbankTerminalKey && S.adresZayavok); });

  // Каталог
  $('goods').innerHTML = Object.entries(S.tovary).map(([id, t]) => `<li><div class="pic">${t.zakaz ? '<span class="tag">Предзаказ</span>' : ''}${Cart.old(id) ? `<span class="tag off">Скидка ${Cart.rub(Cart.old(id)-t.cena)}</span>` : ''}<img src="${t.img}" alt="" loading="lazy"></div><h3>${t.name}</h3><p>${t.txt}</p><div class="pay"><strong>${Cart.priceHtml(t.cena, Cart.old(id))}</strong><button class="btn" type="button" data-add="${id}" aria-label="В корзину: ${t.name}">В корзину</button></div></li>`).join('');

  // Первый экран: цена и лес
  const les = $('les-on'), price = () => S.tovary.nabor.cena + (les.checked ? S.tovary.les.cena : 0);
  const off = Cart.old('vmeste') - S.tovary.vmeste.cena, sale = Cart.old('vmeste') > 0;
  if (sale) $('les-price').innerHTML = `ещё ${Cart.priceHtml(S.tovary.les.cena - off, S.tovary.les.cena)}, вместе дешевле на ${Cart.rub(off)}`;
  const showPrice = () => { const on = les.checked && sale; $('hero-price').innerHTML = on ? Cart.priceHtml(S.tovary.vmeste.cena, Cart.old('vmeste')) : Cart.rub(price()); $('hero-sale').hidden = !on; $('hero-sale').textContent = on ? `Скидка ${Cart.rub(off)} за два набора сразу` : ''; };
  $('hero-add').onclick = () => { Cart.add(les.checked ? 'vmeste' : 'nabor'); $('cart').showModal(); };

  // Вращение домика: 24 кадра без украшений и 24 с лесом
  const N = 24, cv = $('spin').querySelector('canvas'), g = cv.getContext('2d'), range = $('spin').querySelector('input');
  const sets = { p: [], d: [] }; let cur = 0, mix = 0, goal = 0, raf = 0;
  const src = (k, i) => `img/360/${k}${String(i).padStart(2, '0')}.webp`;
  const get = (k, i) => { const a = sets[k]; if (!a[i]) { const im = a[i] = new Image(); im.onload = draw; im.src = src(k, i); } return a[i]; };
  const near = (k, i) => { for (let d = 0; d <= N/2; d++) for (const j of [i+d, i-d]) { const im = sets[k][(j+N)%N]; if (im?.complete && im.naturalWidth) return im; } };
  function draw() {
    g.clearRect(0, 0, cv.width, cv.height);
    for (const [k, a] of [['p', 1-mix], ['d', mix]]) { if (a <= 0) continue; get(k, cur); const im = near(k, cur); if (!im) continue; g.globalAlpha = k === 'p' && mix < 1 ? 1 : a; g.drawImage(im, 0, 0, cv.width, cv.height); }
    g.globalAlpha = 1;
  }
  const step = () => { const d = goal-mix; mix = Math.abs(d) < .03 ? goal : mix+d*.18; draw(); raf = mix === goal ? 0 : requestAnimationFrame(step); };
  const turn = i => { cur = ((i%N)+N)%N; range.value = cur; draw(); };
  const loadAll = k => { let i = 0; const next = () => { if (i < N) { const im = get(k, (cur+i++)%N); im.complete ? next() : im.addEventListener('load', next, { once: true }); } }; next(); next(); };
  range.oninput = () => { loadAll(les.checked ? 'd' : 'p'); turn(+range.value); };
  let x0 = null, c0 = 0;
  cv.onpointerdown = e => { x0 = e.clientX; c0 = cur; cv.setPointerCapture(e.pointerId); loadAll(les.checked ? 'd' : 'p'); };
  cv.onpointermove = e => { if (x0 !== null) turn(c0 + Math.round((e.clientX-x0)/(cv.clientWidth/N*1.1))); };
  cv.onpointerup = cv.onpointercancel = () => { x0 = null; };
  les.onchange = () => { showPrice(); goal = les.checked ? 1 : 0; const k = les.checked ? 'd' : 'p', im = get(k, cur), go = () => { if (reduced) { mix = goal; draw(); } else if (!raf) raf = requestAnimationFrame(step); }; im.complete ? go() : im.addEventListener('load', go, { once: true }); loadAll(k); };
  showPrice(); draw(); addEventListener('load', () => setTimeout(() => loadAll('p'), 300));
  if (les.checked) les.onchange();

  // Рисунки на перфопанели
  $('bundle').innerHTML = [...Array(17)].map((_, i) => { const f = i%2, x = 2+i*11.3, a = f ? 6.5 : 11.5, b = f ? 11.5 : 6.5, y = [0,3,1,4,2][i%5], c = ['#f1dcab','#e6ca90','#edd5a2'][i%3];
    return `<path d="M${x} ${y+2}h${a}L${x+(a+b)/2} ${y+205}h${-b}Z" fill="${c}" stroke="#b18d4f" stroke-width=".8"/><path d="M${x+a/2} ${y+(f ? 2 : 37)}L${x+a/2} ${y+(f ? 170 : 205)}" stroke="#94713a" stroke-width="1"/>`; }).join('');
  $('glue').innerHTML = [...Array(10)].map((_, i) => `<rect x="${1+i*12.8}" y="${(i%3)*1.5}" width="7.4" height="100" rx="1.5" fill="#fff8e4"/><rect x="${2.6+i*12.8}" y="${(i%3)*1.5+3}" width="1.8" height="94" fill="#fff"/>`).join('');
  $('saw').innerHTML = `<path d="M4 40H160V62${[...Array(39)].map((_, i) => `L${158-i*4} 58L${156-i*4} 62`).join('')}Z" fill="#fff4da"/><path d="M4 40H160V45H4Z" fill="#cbb27c"/>
    <path d="M150 30Q152 24 162 24H262Q300 20 308 44Q312 62 296 68Q282 72 270 60Q252 54 232 62Q214 70 196 62Q176 72 156 68Q148 64 150 30Z" fill="#e6d1ad"/><path d="M176 36H262Q284 34 292 46" fill="none" stroke="#27221c" stroke-width="7" stroke-linecap="round"/><circle cx="164" cy="50" r="4.5" fill="#27221c"/>`;
}
