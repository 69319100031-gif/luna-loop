/* LUNA LOOP — script.js */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const fmt = (n) => n.toLocaleString('th-TH') + ' บาท';

  /* ---------- Mobile menu ---------- */
  const header = $('.site-header');
  const toggle = $('#navToggle');
  const nav = $('#siteNav');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
  }
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !header.contains(e.target)) setMenu(false);
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 820) setMenu(false); });

  /* ---------- Header shadow, back-to-top ---------- */
  const toTop = $('#toTop');
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 10);
    toTop.hidden = window.scrollY < 600;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Active menu on scroll ---------- */
  const links = $$('.site-nav a');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- Order builder + promotion ---------- */
  const PROMO_RATE = 0.2; // ชิ้นที่ 2 ลด 20% จากชิ้นที่ราคาต่ำกว่า
  const products = $$('.product').map((el) => ({
    el,
    name: el.dataset.name,
    price: Number(el.dataset.price),
    qty: 0,
    valueEl: $('.qty-value', el),
    minus: $('[data-action="minus"]', el),
  }));

  const orderEmpty = $('#orderEmpty');
  const orderDetail = $('#orderDetail');
  const orderLines = $('#orderLines');
  const discountRow = $('#discountRow');
  const hint = $('#orderHint');
  const MAX_QTY = 10;

  function calc() {
    const units = [];
    products.forEach((p) => { for (let i = 0; i < p.qty; i++) units.push(p.price); });
    units.sort((a, b) => b - a);
    const subtotal = units.reduce((s, n) => s + n, 0);
    let discount = 0;
    // จับคู่ทีละ 2 ชิ้น: ลด 20% จากชิ้นที่ราคาต่ำกว่าของแต่ละคู่
    for (let i = 1; i < units.length; i += 2) discount += units[i] * PROMO_RATE;
    return { count: units.length, subtotal, discount, total: subtotal - discount };
  }

  function render() {
    const r = calc();
    products.forEach((p) => {
      p.valueEl.textContent = p.qty;
      p.minus.disabled = p.qty === 0;
    });

    orderEmpty.hidden = r.count > 0;
    orderDetail.hidden = r.count === 0;
    if (r.count === 0) return;

    orderLines.innerHTML = '';
    products.filter((p) => p.qty > 0).forEach((p) => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><span></span>';
      li.children[0].textContent = p.name + ' × ' + p.qty;
      li.children[1].textContent = fmt(p.price * p.qty);
      orderLines.appendChild(li);
    });

    $('#subtotal').textContent = fmt(r.subtotal);
    $('#discount').textContent = r.discount > 0 ? '−' + fmt(r.discount) : fmt(0);
    $('#total').textContent = fmt(r.total);
    discountRow.hidden = r.discount === 0;
    hint.textContent = r.count % 2 === 1
      ? 'เพิ่มอีก 1 ชิ้น รับส่วนลด 20% จากชิ้นที่ราคาต่ำกว่า'
      : 'ได้รับส่วนลดโปรโมชั่นแล้ว';
  }

  products.forEach((p) => {
    p.el.addEventListener('click', (e) => {
      const btn = e.target.closest('.qty-btn');
      if (!btn) return;
      if (btn.dataset.action === 'plus' && p.qty < MAX_QTY) p.qty++;
      if (btn.dataset.action === 'minus' && p.qty > 0) p.qty--;
      render();
    });
  });

  $('#clearOrder').addEventListener('click', () => {
    products.forEach((p) => { p.qty = 0; });
    render();
  });

  function orderText() {
    const r = calc();
    const lines = ['สั่งซื้อ LUNA LOOP'];
    products.filter((p) => p.qty > 0).forEach((p) => {
      lines.push(`- ${p.name} × ${p.qty} = ${fmt(p.price * p.qty)}`);
    });
    lines.push(`ราคาสินค้า: ${fmt(r.subtotal)}`);
    if (r.discount > 0) lines.push(`ส่วนลดโปรโมชั่น: −${fmt(r.discount)}`);
    lines.push(`ยอดรวม: ${fmt(r.total)}`);
    return lines.join('\n');
  }

  $('#copyOrder').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const text = orderText();
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove();
    }
    const old = btn.textContent;
    btn.textContent = ok ? 'คัดลอกแล้ว' : 'คัดลอกไม่สำเร็จ กรุณาลองอีกครั้ง';
    setTimeout(() => { btn.textContent = old; }, 2000);
  });

  render();

  /* ---------- Footer year ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
