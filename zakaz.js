{
  const S = window.SHOP, $ = s => document.querySelector(s), form = $('#zakaz'), q = new URLSearchParams(location.search);
  // Проверка оплаты на своём компьютере: zakaz.html?test=1, учебный терминал Т-Банка, деньги не списываются
  const local = ['localhost', '127.0.0.1'].includes(location.hostname), test = local && q.has('test');
  const key = test ? 'TinkoffBankTest' : S.tbankTerminalKey, canPay = test || !!(S.oplataVklyuchena && key && S.adresZayavok);   // без адреса заявок продавец не узнал бы, куда везти оплаченный заказ

  $('#dost').innerHTML = S.dostavka.map((d, i) => `<label class="opt"><input type="radio" name="dostavka" value="${d.id}" ${i ? '' : 'checked'}><span>${d.name}</span></label>`).join('');
  const org = () => form.kto.value === 'org', dost = () => S.dostavka.find(d => d.id === form.dostavka.value);
  const pay = () => canPay && !org();
  const upd = () => {
    $('#org').hidden = !org(); const d = dost(); $('#adr').hidden = !d.adres; $('#adr span').textContent = d.adres;
    $('#send').textContent = pay() ? `Перейти к оплате, ${Cart.rub(Cart.total())}` : org() ? 'Запросить счёт' : 'Оставить заявку';
    $('#note').textContent = pay() ? 'Откроется страница Т-Банка. Доставка в сумму не входит, её стоимость назовём отдельно.' : 'Оплаты сейчас нет. Мы позвоним, подтвердим наличие, срок и стоимость доставки.';
  };
  if (q.has('org')) form.kto.value = 'org';
  form.onchange = upd;

  const items = () => { const n = Cart.count(); Cart.draw($('#items')); $('#total').textContent = Cart.rub(Cart.total()); $('#none').hidden = n > 0; $('#work').hidden = !n; upd(); };
  document.addEventListener('korzina', () => { if ($('#done').hidden) items(); }); items();

  // Проверка полей
  const rules = {
    imya: v => v.trim().length > 1 || 'Напишите, как к вам обращаться',
    tel: v => v.replace(/\D/g, '').length >= 11 || 'Нужен телефон с кодом, 11 цифр',
    pochta: v => /^\S+@\S+\.\S{2,}$/.test(v.trim()) || 'Проверьте адрес почты',
    adres: v => !dost().adres || v.trim().length > 5 || 'Напишите адрес доставки',
    orgname: v => !org() || v.trim().length > 2 || 'Напишите название организации',
    inn: v => !org() || /^(\d{10}|\d{12})$/.test(v.trim()) || 'В ИНН 10 или 12 цифр'
  };
  const check = n => { const el = form[n], r = rules[n](el.value), box = el.closest('.f'); let m = box.querySelector('small'); box.classList.toggle('bad', r !== true); el.setAttribute('aria-invalid', r !== true);
    if (r === true) { m?.remove(); el.removeAttribute('aria-describedby'); } else { m ||= box.appendChild(document.createElement('small')); m.id = 'e-'+n; m.textContent = r; el.setAttribute('aria-describedby', m.id); } return r === true; };
  Object.keys(rules).forEach(n => { form[n].onblur = () => { if (form[n].value) check(n); }; form[n].oninput = () => { if (form[n].closest('.f').classList.contains('bad')) check(n); }; });

  const nomer = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}${p(d.getMonth()+1)}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
  const text = no => { const d = dost(), f = form; return [`Заказ ${no}`, '', ...Cart.all().map(t => `${t.name}, ${t.n} шт., ${Cart.rub(t.sum)}`), ...(Cart.sale() ? [`Скидка за комплект: ${Cart.rub(Cart.sale())}, уже учтена`] : []), `Итого без доставки: ${Cart.rub(Cart.total())}`, '',
    ...(org() ? [`Организация: ${f.orgname.value.trim()}, ИНН ${f.inn.value.trim()}`, 'Нужен счёт'] : []), `Имя: ${f.imya.value.trim()}`, `Телефон: ${f.tel.value.trim()}`, `Почта: ${f.pochta.value.trim()}`, `Доставка: ${d.name}${d.adres ? ', '+f.adres.value.trim() : ''}`,
    ...(f.komment.value.trim() ? [`Комментарий: ${f.komment.value.trim()}`] : [])].join('\n').replace(/\u00a0/g, ' '); };

  const loadPay = () => new Promise((ok, no) => { if (window.pay) return ok(); const s = document.createElement('script'); s.src = 'https://securepay.tinkoff.ru/html/payForm/js/tinkoff_v2.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const goPay = async no => {
    await loadPay(); const kop = n => Math.round(n*100), f = form;
    const receipt = { Email: f.pochta.value.trim(), Phone: '+'+f.tel.value.replace(/\D/g, '').replace(/^8/, '7'), Taxation: S.chek.Taxation, Items: Cart.all().map(t => ({ Name: t.name.slice(0, 64), Price: kop(t.cena), Quantity: t.n, Amount: kop(t.sum), Tax: S.chek.Tax, PaymentMethod: 'full_prepayment', PaymentObject: 'commodity' })) };
    const b = document.createElement('form'); b.className = 'payform-tinkoff'; b.name = 'payform-tinkoff'; b.hidden = true;
    const v = { terminalkey: key, frame: 'false', language: 'ru', amount: Cart.total(), order: no, description: `Заказ ${no}: ${Cart.all().map(t => `${t.name}, ${t.n} шт.`).join('; ')}`.slice(0, 140), name: f.imya.value.trim(), email: receipt.Email, phone: receipt.Phone, ...(test ? {} : { receipt: JSON.stringify(receipt) }) };
    for (const k in v) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v[k]; b.append(i); }
    document.body.append(b); window.pay(b);
    await new Promise((_, no) => { const t = setTimeout(() => no(new Error('bank')), 9000); addEventListener('pagehide', () => clearTimeout(t), { once: true }); });   // банк не открыл страницу
  };

  // Готовая заявка: текст уходит письмом, копированием или по телефону
  const ready = (no, sent) => {
    const t = text(no); $('#order').hidden = true; $('#done').hidden = false; $('#txt').textContent = t;
    $('#done h2').textContent = sent ? 'Заявка отправлена' : 'Осталось отправить';
    $('#how').textContent = sent ? `Номер ${no}. Позвоним, подтвердим наличие и стоимость доставки.` : 'Заявка собрана, но сама она ещё не ушла. Нажмите «Отправить письмом»: откроется ваша почта с готовым текстом. Или скопируйте текст и пришлите его сами.';
    $('#acts').hidden = sent; $('#mail').href = `mailto:${S.pochta}?subject=${encodeURIComponent('Заказ '+no)}&body=${encodeURIComponent(t)}`;
    $('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(t); b.textContent = 'Скопировано'; } catch { getSelection().selectAllChildren($('#txt')); b.textContent = 'Выделили текст, скопируйте'; } };
    if (sent) Cart.clear(); $('#done').focus(); scrollTo(0, 0);
  };
  form.onsubmit = async e => {
    e.preventDefault(); const bad = Object.keys(rules).filter(n => !check(n)); const soglasen = form.soglasie.checked; $('#sogl-e').hidden = soglasen; form.soglasie.setAttribute('aria-invalid', !soglasen);
    if (bad.length || !soglasen) { (bad.length ? form[bad[0]] : form.soglasie).focus(); return; }
    const no = nomer(), b = $('#send'), err = $('#err'); err.hidden = true; b.disabled = true;
    try {
      if (S.adresZayavok) { const r = await fetch(S.adresZayavok, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ nomer: no, zakaz: text(no) }) }); if (!r.ok) throw new Error('zayavka'); }
      if (pay()) await goPay(no); else ready(no, !!S.adresZayavok);
    } catch { if (pay()) { err.textContent = `Страница оплаты не открылась. Деньги не списаны. Попробуйте ещё раз или позвоните: ${S.telefon}.`; err.hidden = false; } else ready(no, false); }
    b.disabled = false;
  };
}
