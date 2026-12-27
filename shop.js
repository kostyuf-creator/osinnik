/* Корзина: общая для всех страниц, хранится в браузере покупателя */
{
  const S = window.SHOP, KEY = 'domik-korzina';
  const rub = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽';
  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY)) || {}, o = {}; for (const k in c) if (S.tovary[k] && c[k] > 0) o[k] = Math.min(99, Math.floor(c[k])); return o; } catch { return {}; } };
  // Комплект: сколько стоят его части по отдельности. 0, если скидки нет
  const old = id => { const t = S.tovary[id], s = (t.sostav || []).reduce((a, k) => a + S.tovary[k].cena, 0); return s > t.cena ? s : 0; };
  const pack = c => { for (const id in S.tovary) { const p = S.tovary[id].sostav; if (!p || !old(id)) continue; const n = Math.min(...p.map(k => c[k] || 0), 99 - (c[id] || 0)); if (n > 0) { p.forEach(k => { c[k] -= n; if (!c[k]) delete c[k]; }); c[id] = (c[id] || 0) + n; } } return c; };
  let mem = pack(read());
  const save = () => { pack(mem); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} document.dispatchEvent(new Event('korzina')); };
  const Cart = window.Cart = {
    rub, old, sale: () => Cart.all().reduce((a, t) => a + (t.bylo ? t.bylo - t.sum : 0), 0),
    priceHtml: (cena, bylo) => bylo ? `<span class="now"><s><span class="sr">По отдельности </span>${rub(bylo)}</s> ${rub(cena)}</span>` : rub(cena),
    all: () => Object.entries(mem).map(([id, n]) => ({ id, n, ...S.tovary[id], sum: n * S.tovary[id].cena, bylo: n * old(id) })),
    count: () => Object.values(mem).reduce((a, b) => a + b, 0),
    total: () => Cart.all().reduce((a, t) => a + t.sum, 0),
    set(id, n) { if (n > 0) mem[id] = Math.min(99, n); else delete mem[id]; save(); },
    add(id, n = 1) { Cart.set(id, (mem[id] || 0) + n); },
    clear() { mem = {}; save(); },
    // список товаров с кнопками «меньше / больше»
    draw(box) {
      box.innerHTML = Cart.all().map(t => `<li data-id="${t.id}"><img src="${t.img}" alt="" width="84" height="84"><div><b>${t.name}</b>${t.zakaz ? '<small>предзаказ</small>' : ''}<div class="qty"><button type="button" data-d="-1" aria-label="Меньше: ${t.name}">−</button><output>${t.n}</output><button type="button" data-d="1" aria-label="Больше: ${t.name}">+</button></div></div><span>${Cart.priceHtml(t.sum, t.bylo)}</span></li>`).join('');
      const s = box.parentElement.querySelector('.sale'); if (s) { s.hidden = !Cart.sale(); s.querySelector('i').textContent = '−' + rub(Cart.sale()); }
      box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.closest('li').dataset.id, d = +b.dataset.d; Cart.add(id, d); box.querySelector(`[data-id="${id}"] [data-d="${d}"]`)?.focus(); };
    }
  };
  addEventListener('storage', e => { if (e.key === KEY) { mem = pack(read()); document.dispatchEvent(new Event('korzina')); } });

  // Боковая корзина
  const dlg = document.getElementById('cart');
  const upd = () => {
    document.querySelectorAll('[data-count]').forEach(e => { const n = Cart.count(); e.textContent = n; e.hidden = !n; });
    if (!dlg) return;
    const n = Cart.count(); Cart.draw(dlg.querySelector('ul')); dlg.querySelector('.empty').hidden = n > 0; dlg.querySelector('.sum').hidden = !n; dlg.querySelector('.sum b').textContent = rub(Cart.total());
  };
  document.addEventListener('korzina', upd); upd();
  document.querySelectorAll('[data-price]').forEach(e => { e.textContent = rub(S.tovary[e.dataset.price].cena); });
  if (dlg) {
    document.querySelectorAll('[data-cart]').forEach(b => b.onclick = () => dlg.showModal());
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
    document.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (!b) return; Cart.add(b.dataset.add); dlg.showModal(); });
  }
}
