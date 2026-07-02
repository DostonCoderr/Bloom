/* =========================================================
   REDLINE — shared front-end behavior
   ========================================================= */

/* ---------- Cart (localStorage) ---------- */
const Cart = {
  KEY: 'redline_cart',
  get(){ try{ return JSON.parse(localStorage.getItem(this.KEY)) || []; }catch(e){ return []; } },
  save(items){ localStorage.setItem(this.KEY, JSON.stringify(items)); this.updateBadge(); this.renderDrawer(); if(typeof renderCartPage === 'function') renderCartPage(); },
  add(id, qty = 1){
    const items = this.get();
    const found = items.find(i => i.id === id);
    if(found){ found.qty += qty; } else { items.push({ id, qty }); }
    this.save(items);
  },
  remove(id){ this.save(this.get().filter(i => i.id !== id)); },
  setQty(id, qty){
    const items = this.get();
    const found = items.find(i => i.id === id);
    if(found){ found.qty = Math.max(1, qty); }
    this.save(items);
  },
  count(){ return this.get().reduce((s,i)=>s+i.qty,0); },
  total(){
    return this.get().reduce((s,i)=>{
      const p = (typeof REDLINE_PRODUCTS !== 'undefined') ? REDLINE_PRODUCTS.find(p=>p.id===i.id) : null;
      return s + (p ? p.price * i.qty : 0);
    },0);
  },
  updateBadge(){
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      const c = this.count();
      el.textContent = c;
      el.style.display = c > 0 ? 'flex' : 'none';
    });
  },

  /* ---- drawer ---- */
  buildDrawer(){
    if(document.getElementById('cart-drawer')) return;
    const overlay = document.createElement('div');
    overlay.id = 'cart-overlay';
    overlay.className = 'cart-overlay';
    const drawer = document.createElement('aside');
    drawer.id = 'cart-drawer';
    drawer.className = 'cart-drawer';
    drawer.innerHTML = `
      <div class="cart-drawer-head">
        <span class="font-display text-2xl">Корзина</span>
        <button id="cart-drawer-close" aria-label="Закрыть">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/></svg>
        </button>
      </div>
      <div id="cart-drawer-body" class="cart-drawer-body"></div>
      <div id="cart-drawer-foot" class="cart-drawer-foot"></div>
    `;
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);
    overlay.addEventListener('click', () => Cart.closeDrawer());
    document.getElementById('cart-drawer-close').addEventListener('click', () => Cart.closeDrawer());
  },
  openDrawer(){
    this.buildDrawer();
    this.renderDrawer();
    document.getElementById('cart-overlay').classList.add('show');
    document.getElementById('cart-drawer').classList.add('open');
    document.body.style.overflow = 'hidden';
  },
  closeDrawer(){
    const overlay = document.getElementById('cart-overlay');
    const drawer = document.getElementById('cart-drawer');
    if(overlay) overlay.classList.remove('show');
    if(drawer) drawer.classList.remove('open');
    document.body.style.overflow = '';
  },
  renderDrawer(){
    const body = document.getElementById('cart-drawer-body');
    const foot = document.getElementById('cart-drawer-foot');
    if(!body || !foot || typeof REDLINE_PRODUCTS === 'undefined') return;
    const items = this.get();
    if(items.length === 0){
      body.innerHTML = `
        <div class="cart-empty">
          <p class="font-display text-xl mb-3">Корзина пуста</p>
          <p class="text-paper/50 text-sm mb-6">Загляните в каталог — там всё самое дерзкое.</p>
          <a href="shop.html" class="btn btn-solid">В каталог</a>
        </div>`;
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = items.map(i => {
      const p = REDLINE_PRODUCTS.find(p => p.id === i.id);
      if(!p) return '';
      return `
        <div class="cart-drawer-item" data-line="${p.id}">
          <a href="product.html?id=${p.id}" class="cart-drawer-item-img"><img src="${p.img}" alt="${p.name}"></a>
          <div class="cart-drawer-item-info">
            <a href="product.html?id=${p.id}" class="font-display text-base leading-tight block mb-1">${p.name}</a>
            <div class="font-mono text-[10px] uppercase tracking-widest2 text-paper/40 mb-2">${p.line}</div>
            <div class="flex items-center justify-between">
              <div class="flex items-center border border-line">
                <button class="cart-qty-btn" data-qty-minus="${p.id}">−</button>
                <span class="w-7 text-center font-mono text-xs">${i.qty}</span>
                <button class="cart-qty-btn" data-qty-plus="${p.id}">+</button>
              </div>
              <span class="font-mono text-sm text-redbright">${formatSum(p.price * i.qty)}</span>
            </div>
          </div>
          <button class="cart-drawer-item-remove" data-remove="${p.id}" aria-label="Удалить">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/></svg>
          </button>
        </div>`;
    }).join('');
    foot.innerHTML = `
      <div class="flex items-center justify-between mb-5 font-mono text-xs uppercase tracking-widest2 text-paper/50">
        <span>Итого</span>
        <span class="text-paper text-base normal-case tracking-normal font-display">${formatSum(this.total())}</span>
      </div>
      <a href="cart.html" class="btn btn-light w-full mb-3 justify-center">Открыть корзину</a>
      <a href="cart.html#checkout" class="btn btn-solid w-full justify-center">Оформить заказ</a>
    `;
  }
};
document.addEventListener('DOMContentLoaded', () => { Cart.updateBadge(); Cart.buildDrawer(); Cart.renderDrawer(); });

/* drawer item interactions (qty +/-, remove) */
document.addEventListener('click', (e) => {
  const minus = e.target.closest('[data-qty-minus]');
  const plus = e.target.closest('[data-qty-plus]');
  const rm = e.target.closest('[data-remove]');
  if(minus){
    const id = minus.getAttribute('data-qty-minus');
    const item = Cart.get().find(i => i.id === id);
    if(item){ item.qty <= 1 ? Cart.remove(id) : Cart.setQty(id, item.qty - 1); }
  }
  if(plus){
    const id = plus.getAttribute('data-qty-plus');
    const item = Cart.get().find(i => i.id === id);
    if(item) Cart.setQty(id, item.qty + 1);
  }
  if(rm){
    Cart.remove(rm.getAttribute('data-remove'));
  }
});

/* open drawer from any header cart icon */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-cart-open]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      Cart.openDrawer();
    });
  });
});
document.addEventListener('keydown', (e) => { if(e.key === 'Escape') Cart.closeDrawer(); });

/* ---------- Toast ---------- */
function showToast(msg){
  let toast = document.getElementById('toast');
  if(!toast){
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span class="w-1.5 h-1.5 rounded-full" style="background:var(--red)"></span><span>${msg}</span>`;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ---------- Quick add binding (delegated) ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add-to-cart]');
  if(!btn) return;
  const id = btn.getAttribute('data-add-to-cart');
  Cart.add(id, 1);
  const p = (typeof REDLINE_PRODUCTS !== 'undefined') ? REDLINE_PRODUCTS.find(p=>p.id===id) : null;
  showToast(`${p ? p.name : 'Товар'} добавлен в корзину`);
  Cart.openDrawer();
});

/* ---------- Custom cursor ---------- */
(function initCursor(){
  if(window.matchMedia('(hover:none)').matches) return;
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  document.body.appendChild(dot);
  document.body.appendChild(ring);
  let rx=0, ry=0, dx=0, dy=0;
  window.addEventListener('mousemove', e => {
    dx = e.clientX; dy = e.clientY;
    dot.style.left = dx+'px'; dot.style.top = dy+'px';
  });
  function loop(){
    rx += (dx-rx)*0.16; ry += (dy-ry)*0.16;
    ring.style.left = rx+'px'; ring.style.top = ry+'px';
    requestAnimationFrame(loop);
  }
  loop();
  document.querySelectorAll('a, button, [data-cursor-grow]').forEach(el => {
    el.addEventListener('mouseenter', () => { ring.style.width='64px'; ring.style.height='64px'; ring.style.borderColor='var(--red)'; });
    el.addEventListener('mouseleave', () => { ring.style.width='38px'; ring.style.height='38px'; ring.style.borderColor='var(--red-bright)'; });
  });
})();

/* ---------- Mobile nav ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('nav-toggle');
  const closeBtn = document.getElementById('mobile-nav-close');
  const nav = document.getElementById('mobile-nav');
  if(toggle && nav){
    toggle.addEventListener('click', () => nav.classList.add('open'));
  }
  if(closeBtn && nav){
    closeBtn.addEventListener('click', () => nav.classList.remove('open'));
  }
  document.querySelectorAll('#mobile-nav a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

  /* header shrink on scroll */
  const header = document.getElementById('site-header');
  if(header){
    window.addEventListener('scroll', () => {
      header.classList.toggle('py-3', window.scrollY > 40);
      header.classList.toggle('py-6', window.scrollY <= 40);
      header.classList.toggle('bg-black/90', window.scrollY > 40);
      header.classList.toggle('backdrop-blur', window.scrollY > 40);
    });
  }
});

/* ---------- GSAP reveals ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if(typeof gsap === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.utils.toArray('.reveal').forEach((el, i) => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
      delay: (i % 4) * 0.06
    });
  });

  gsap.utils.toArray('.reveal-line').forEach((el) => {
    gsap.fromTo(el, { scaleX: 0 }, {
      scaleX: 1, duration: 1.2, ease: 'power3.inOut', transformOrigin: 'left',
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });

  /* ---------- Redline signature spine ---------- */
  const path = document.getElementById('redline-path');
  const spine = document.getElementById('redline-wrap');
  const svg = document.getElementById('redline-svg');
  if(path && spine && svg){
    function sizeSpine(){
      const h = document.body.scrollHeight;
      spine.style.height = h + 'px';
      svg.setAttribute('height', h);
      svg.setAttribute('viewBox', `0 0 2 ${h}`);
      path.setAttribute('d', `M1,0 L1,${h}`);
    }
    sizeSpine();
    window.addEventListener('resize', sizeSpine);
    window.addEventListener('load', sizeSpine);
    setTimeout(sizeSpine, 800); /* after fonts/images settle */
    setTimeout(sizeSpine, 2000);

    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    path.style.strokeDashoffset = length;
    ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate(self){
        path.style.strokeDashoffset = length - (length * self.progress);
      }
    });
    document.querySelectorAll('.redline-node').forEach(node => {
      gsap.to(node, {
        opacity: 1, duration: .6,
        scrollTrigger: { trigger: node, start: 'top 75%' }
      });
    });
  }

  /* Parallax on hero glow blobs */
  gsap.utils.toArray('.parallax-slow').forEach(el => {
    gsap.to(el, {
      yPercent: 20, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
});

/* ---------- Anime.js hero letter stagger ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if(typeof anime === 'undefined') return;
  const chars = document.querySelectorAll('.anime-char');
  if(chars.length){
    anime({
      targets: '.anime-char',
      translateY: [ '110%', '0%' ],
      rotate: [ 6, 0 ],
      opacity: [0,1],
      easing: 'easeOutExpo',
      duration: 1400,
      delay: anime.stagger(28, {start: 250})
    });
  }
  const dividers = document.querySelectorAll('.anime-underline');
  if(dividers.length){
    anime({
      targets: '.anime-underline',
      scaleX: [0,1],
      easing: 'easeInOutExpo',
      duration: 1200,
      delay: anime.stagger(120, {start: 900})
    });
  }
});

/* ---------- Accordion ---------- */
document.addEventListener('click', (e) => {
  const head = e.target.closest('[data-acc-head]');
  if(!head) return;
  const item = head.closest('.acc-item');
  const wasOpen = item.classList.contains('open');
  item.parentElement.querySelectorAll('.acc-item').forEach(i => i.classList.remove('open'));
  if(!wasOpen) item.classList.add('open');
});

/* ---------- Split hero title into chars helper ---------- */
function splitChars(selector){
  document.querySelectorAll(selector).forEach(el => {
    const text = el.textContent;
    el.innerHTML = '';
    [...text].forEach(ch => {
      const span = document.createElement('span');
      span.className = 'anime-char inline-block';
      span.style.display = ch === ' ' ? 'inline-block' : 'inline-block';
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      el.appendChild(span);
    });
  });
}
splitChars('[data-split]');
