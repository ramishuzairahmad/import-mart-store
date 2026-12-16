// ============================================================
// Import Mart Store — storefront logic
// Products come from catalog.json (newest first). Cart persists
// in localStorage. Orders go to WhatsApp as a ready message.
// Sections: config/analytics · helpers · countdown · rendering
// · photo sliders · product modal · cart + checkout · search · boot
// ============================================================
(function () {
  'use strict';

  /* ---------- config ---------- */
  var WA_NUMBER = '923015550121';
  var WA_GROUP = 'https://chat.whatsapp.com/HKbPbd7my20LOsFFBkbXb0';

  // Visitor notifications: paste the analytics endpoint URL between the
  // quotes to switch it on (empty = disabled, nothing is sent).
  // Events sent: page_view, product_click. Payload is privacy-light:
  // event type, product id/name (clicks only), timestamp, page URL,
  // referrer, browser language, screen size. No location, no fingerprint.
  var ANALYTICS_ENDPOINT = '';

  function track(event, data) {
    if (!ANALYTICS_ENDPOINT) return;
    try {
      var payload = JSON.stringify({
        event: event,
        product_id: data && data.id != null ? data.id : null,
        product_name: data && data.name ? data.name : null,
        ts: new Date().toISOString(),
        url: location.href,
        referrer: document.referrer || '',
        lang: navigator.language || '',
        screen: screen.width + 'x' + screen.height
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ANALYTICS_ENDPOINT, new Blob([payload], { type: 'application/json' }));
      } else {
        fetch(ANALYTICS_ENDPOINT, { method: 'POST', body: payload, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(function () {});
      }
    } catch (e) { /* analytics must never break the store */ }
  }

  /* ---------- state ---------- */
  var products = [];
  var cart = loadCart();
  var currentFilter = 'all';
  var currentQty = 1;
  var currentProduct = null;
  var recentlyViewed = [];
  var suppressClickUntil = 0; // set after a photo swipe so the card doesn't open

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function money(v) { return 'Rs. ' + Number(v || 0).toLocaleString('en-PK'); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function discountOf(p) {
    return (p.old_price && p.old_price > p.price) ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  }
  function imagesOf(p) {
    if (p.images && p.images.length) return p.images;
    return p.image_file ? [p.image_file] : [];
  }
  function specsOf(p) {
    if (p.specs && p.specs.length) return p.specs;
    var fallback = [];
    if (p.lot_tag) fallback.push(p.lot_tag);
    if (p.category) fallback.push(p.category);
    return fallback;
  }
  function waLink(msg) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg); }
  function orderMessage(items, total, customer) {
    var lines = items.map(function (it) { return '• ' + it.qty + 'x ' + it.name + ' — ' + money(it.price * it.qty); });
    var msg = 'Assalam-o-Alaikum! Mujhe Import Mart se order karna hai:\n' + lines.join('\n') + '\nTotal: ' + money(total);
    if (customer) {
      msg += '\n\nNaam: ' + customer.name +
        '\nMobile: ' + customer.phone +
        '\nSheher: ' + customer.city +
        '\nPata: ' + customer.address;
    }
    return msg;
  }
  function loadCart() {
    try {
      var raw = localStorage.getItem('import_mart_cart_v1');
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem('import_mart_cart_v1', JSON.stringify(cart)); } catch (e) {}
  }

  /* ---------- countdown to midnight (Pakistan time, daily deal) ---------- */
  function nextMidnightPKT() {
    var now = new Date();
    var pktNow = new Date(now.getTime() + (now.getTimezoneOffset() + 300) * 60000);
    var midnight = new Date(pktNow.getFullYear(), pktNow.getMonth(), pktNow.getDate() + 1, 0, 0, 0);
    return new Date(midnight.getTime() - (now.getTimezoneOffset() + 300) * 60000);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tickCountdown() {
    var diff = Math.max(0, nextMidnightPKT().getTime() - Date.now());
    var d = Math.floor(diff / 86400000);
    var h = Math.floor(diff / 3600000) % 24;
    var m = Math.floor(diff / 60000) % 60;
    var s = Math.floor(diff / 1000) % 60;
    var set = function (id, v) { var el = $(id); if (el) el.textContent = pad(v); };
    set('cdD', d); set('cdH', h); set('cdM', m); set('cdS', s);
    var deal = document.querySelectorAll('.deal-chips .chip b');
    if (deal.length === 4) {
      deal[0].textContent = pad(d); deal[1].textContent = pad(h);
      deal[2].textContent = pad(m); deal[3].textContent = pad(s);
    }
  }
  setInterval(tickCountdown, 1000);
  $('cdClose').addEventListener('click', function () { $('countdownBar').style.display = 'none'; });

  /* ---------- photo slider markup ---------- */
  var CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h2l2 12h10l2-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg>';
  function sliderHTML(p, eager) {
    var imgs = imagesOf(p);
    var track = imgs.map(function (src, i) {
      return '<img src="' + esc(src) + '" alt="' + esc(p.name) + '" ' + (eager && i === 0 ? '' : 'loading="lazy" ') + 'draggable="false" />';
    }).join('');
    var dots = imgs.length > 1
      ? '<div class="p-dots">' + imgs.map(function (_, i) {
          return '<button type="button" class="p-dot' + (i === 0 ? ' on' : '') + '" data-slide="' + i + '" aria-label="Photo ' + (i + 1) + '"></button>';
        }).join('') + '</div>'
      : '';
    return '<div class="p-slider" data-count="' + imgs.length + '"><div class="p-track">' + track + '</div></div>' + dots;
  }

  /* ---------- product card ---------- */
  function cardHTML(p, index) {
    var soldOut = !p.in_stock;
    var off = discountOf(p);
    var specs = specsOf(p).slice(0, 2).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    return '<article class="product reveal' + (soldOut ? ' soldout' : '') + '" data-id="' + p.id + '" style="--i:' + (index % 8) + '">' +
      '<div class="p-photo">' + sliderHTML(p, index < 4) +
        (off && !soldOut ? '<span class="p-badge">-' + off + '%</span>' : '') +
        (soldOut ? '<span class="soldout-badge">SOLD OUT</span>' : '') +
      '</div>' +
      '<div class="product-body"><h3>' + esc(p.name) + '</h3>' +
        (specs ? '<ul class="p-specs">' + specs + '</ul>' : '') +
        '<div class="p-price-row"><div class="p-price-col">' +
          (p.old_price && p.old_price > p.price ? '<span class="p-old">' + money(p.old_price) + '</span>' : '') +
          '<span class="p-now">' + money(p.price) + '</span></div>' +
          '<button type="button" class="p-cart-btn" data-add="' + p.id + '" aria-label="Add to cart"' + (soldOut ? ' disabled' : '') + '>' + CART_SVG + '</button>' +
        '</div></div></article>';
  }

  /* ---------- grid + categories + deal ---------- */
  function visibleProducts() {
    if (currentFilter === 'all') return products;
    return products.filter(function (p) { return (p.category || '') === currentFilter; });
  }
  function renderGrid() {
    var list = visibleProducts(); // catalog order = newest first
    $('allGrid').innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<p class="empty-note">Is category mein abhi koi product nahi.</p>';
    $('shopEmpty').style.display = 'none';
    initSliders($('allGrid'));
    bindReveals();
  }
  function renderCategories() {
    var counts = {};
    products.forEach(function (p) { counts[p.category || 'Other'] = (counts[p.category || 'Other'] || 0) + 1; });
    var cats = Object.keys(counts);
    function firstImg(cat) {
      var found = null;
      products.forEach(function (p) { if (!found && (cat === 'all' || p.category === cat)) found = p; });
      return found ? imagesOf(found)[0] : 'assets/hero.jpg';
    }
    var html = '<button class="cat-card' + (currentFilter === 'all' ? ' active' : '') + '" type="button" data-cat="all">' +
      '<span class="ring"><img src="' + esc(firstImg('all')) + '" alt="" /></span><h3>All Products</h3><span>' + products.length + ' products</span></button>';
    html += cats.map(function (c) {
      return '<button class="cat-card' + (currentFilter === c ? ' active' : '') + '" type="button" data-cat="' + esc(c) + '">' +
        '<span class="ring"><img src="' + esc(firstImg(c)) + '" alt="" /></span><h3>' + esc(c) + '</h3><span>' + counts[c] + ' products</span></button>';
    }).join('');
    $('catGrid').innerHTML = html;
    $('catGrid').querySelectorAll('.cat-card').forEach(function (card) {
      card.addEventListener('click', function () {
        currentFilter = card.getAttribute('data-cat');
        renderCategories();
        renderGrid();
        document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }
  function renderDeal() {
    var inStock = products.filter(function (p) { return p.in_stock && p.old_price; });
    if (!inStock.length) { $('dealCard').style.display = 'none'; return; }
    var deal = inStock.slice().sort(function (a, b) { return discountOf(b) - discountOf(a); })[0];
    var save = (deal.old_price || 0) - deal.price;
    $('dealCard').innerHTML =
      '<div class="deal-img"><img src="' + esc(imagesOf(deal)[0]) + '" alt="' + esc(deal.name) + '" /></div>' +
      '<div class="deal-body"><div class="kicker">Limited Time Offer</div>' +
      '<h3>' + esc(deal.name) + '</h3>' +
      '<p>Save ' + money(save) + ' on this bestseller today.</p>' +
      '<div class="deal-price"><span class="now">' + money(deal.price) + '</span><span class="old">' + money(deal.old_price) + '</span></div>' +
      '<div class="deal-chips"><span class="chip"><b>00</b> DAYS</span><span class="chip"><b>00</b> HOURS</span><span class="chip"><b>00</b> MINS</span><span class="chip"><b>00</b> SECS</span></div>' +
      '<button class="btn btn-black" type="button" id="dealBtn">SHOP THE DEAL</button></div>';
    $('dealBtn').addEventListener('click', function () { openProduct(deal.id); });
    tickCountdown();
  }

  /* ---------- photo sliders: auto-swipe + manual swipe ---------- */
  var sliderStates = [];
  var sliderObserver = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var st = en.target._sliderState;
      if (st) st.visible = en.isIntersecting;
    });
  }, { threshold: 0.35 }) : null;

  function initSliders(root) {
    root.querySelectorAll('.p-slider').forEach(function (slider) {
      if (slider._sliderState) return;
      var count = Number(slider.getAttribute('data-count') || 1);
      var track = slider.querySelector('.p-track');
      var dotsWrap = slider.parentElement.querySelector('.p-dots');
      var st = {
        el: slider, track: track, count: count, index: 0,
        visible: false, pausedUntil: 0, lastAdvance: Date.now() + Math.random() * 1800,
        dots: dotsWrap ? Array.prototype.slice.call(dotsWrap.querySelectorAll('.p-dot')) : []
      };
      slider._sliderState = st;
      sliderStates.push(st);
      if (sliderObserver) sliderObserver.observe(slider); else st.visible = true;

      st.go = function (i) {
        st.index = ((i % count) + count) % count;
        track.style.transform = 'translateX(-' + (st.index * 100) + '%)';
        st.dots.forEach(function (d, di) { d.classList.toggle('on', di === st.index); });
      };
      st.dots.forEach(function (dot) {
        dot.addEventListener('click', function (event) {
          event.stopPropagation();
          st.pausedUntil = Date.now() + 7000;
          st.go(Number(dot.getAttribute('data-slide')));
        });
      });

      if (count > 1) {
        var startX = 0, startY = 0, dragging = false, horizontal = false;
        slider.addEventListener('pointerdown', function (event) {
          startX = event.clientX; startY = event.clientY;
          dragging = true; horizontal = false;
        });
        slider.addEventListener('pointermove', function (event) {
          if (!dragging) return;
          var dx = event.clientX - startX, dy = event.clientY - startY;
          if (!horizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) horizontal = true;
          if (horizontal) {
            var base = -st.index * slider.clientWidth;
            track.style.transition = 'none';
            track.style.transform = 'translateX(' + (base + dx) + 'px)';
          }
        });
        function endDrag(event) {
          if (!dragging) return;
          dragging = false;
          track.style.transition = '';
          if (!horizontal) return;
          var dx = event.clientX - startX;
          st.pausedUntil = Date.now() + 7000;
          suppressClickUntil = Date.now() + 350;
          if (dx < -42) st.go(st.index + 1);
          else if (dx > 42) st.go(st.index - 1);
          else st.go(st.index);
        }
        slider.addEventListener('pointerup', endDrag);
        slider.addEventListener('pointercancel', endDrag);
      }
    });
  }
  // one shared ticker: advance on-screen, unpaused sliders every ~3.2s (staggered).
  // Visibility is checked directly so auto-swipe never depends on observer timing.
  setInterval(function () {
    if (document.visibilityState !== 'visible') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var now = Date.now();
    sliderStates = sliderStates.filter(function (st) { return document.contains(st.el); });
    sliderStates.forEach(function (st, i) {
      if (st.count < 2 || now < st.pausedUntil) return;
      var rect = st.el.getBoundingClientRect();
      var onScreen = rect.bottom > 40 && rect.top < window.innerHeight - 40 && rect.width > 0;
      if (!onScreen) { st.lastAdvance = now; return; }
      if (now - st.lastAdvance >= 3200 + (i % 5) * 450) {
        st.lastAdvance = now;
        st.go(st.index + 1);
      }
    });
  }, 500);

  /* ---------- product modal ---------- */
  function openProduct(id) {
    var p = null;
    products.forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;
    currentProduct = p;
    currentQty = 1;
    track('product_click', p);
    recentlyViewed = [p].concat(recentlyViewed.filter(function (x) { return x.id !== p.id; })).slice(0, 4);
    var related = products.filter(function (x) { return x.id !== p.id && x.in_stock; }).slice(0, 4);
    var off = discountOf(p);
    var features = [
      'Working guarantee — har product tested, phir dispatch.',
      '3-day check warranty — product check karke tasalli karein.',
      'Packing video — parcel ki video pehle bheji jati hai.',
      'Original imported lot — ' + (p.lot_tag || 'Imported Lot') + '.',
      'Delivery: Rawalpindi / Islamabad COD Rs 200 • Baqi Pakistan advance Rs 300 • Fateh Jang FREE.'
    ];
    var actions = p.in_stock
      ? '<div class="pm-actions"><button class="btn btn-black" type="button" id="pmAdd">Add to cart</button>' +
        '<a class="btn btn-green" id="pmBuy" href="' + waLink(orderMessage([{ name: p.name, price: p.price, qty: 1 }], p.price)) + '" target="_blank" rel="noopener">Order on WhatsApp</a></div>'
      : '<div class="pm-actions"><button class="btn btn-black" type="button" disabled>Sold Out</button></div>';
    $('productModalCard').innerHTML =
      '<button class="close-x pm-close" type="button" data-close="product" aria-label="Close">×</button>' +
      '<div class="pm-grid"><div class="pm-img">' + sliderHTML(p, true) +
        (off && p.in_stock ? '<span class="p-badge">-' + off + '% OFF</span>' : '') + '</div>' +
      '<div class="pm-body"><a class="crumb" href="#home">Import Mart</a>' +
      '<h2>' + esc(p.name) + '</h2>' +
      '<div class="pm-price"><span class="now">' + money(p.price) + '</span>' +
        (p.old_price && p.old_price > p.price ? '<span class="old">' + money(p.old_price) + '</span><span class="off">Save ' + money(p.old_price - p.price) + '</span>' : '') + '</div>' +
      '<ul class="pm-specs">' + specsOf(p).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
      '<p class="pm-label">Quantity</p>' +
      '<div class="pm-qty"><button type="button" id="pmMinus" aria-label="Decrease quantity">−</button><span id="pmQtyNum">1</span><button type="button" id="pmPlus" aria-label="Increase quantity">+</button></div>' +
      actions +
      '<p class="pm-desc">' + esc(p.name) + ' — ' + esc(p.lot_tag || 'Imported Lot') + ' se. Original imported product, working guarantee ke saath.</p>' +
      '<ul class="pm-features">' + features.map(function (f, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' +
      '</div></div>' +
      (related.length ? '<div class="pm-related"><h3>You may also like</h3><div class="products">' + related.map(cardHTML).join('') + '</div></div>' : '');
    openModal('productModal');
    initSliders($('productModalCard'));
    bindReveals();
    var qtyNum = $('pmQtyNum');
    var buyBtn = $('pmBuy');
    var syncQty = function () {
      qtyNum.textContent = currentQty;
      if (buyBtn) buyBtn.href = waLink(orderMessage([{ name: p.name, price: p.price, qty: currentQty }], p.price * currentQty));
    };
    var minus = $('pmMinus'), plus = $('pmPlus');
    if (minus) minus.addEventListener('click', function () { if (currentQty > 1) { currentQty -= 1; syncQty(); } });
    if (plus) plus.addEventListener('click', function () { currentQty += 1; syncQty(); });
    var addBtn = $('pmAdd');
    if (addBtn) addBtn.addEventListener('click', function () {
      addToCart(p, currentQty);
      closeModal('productModal');
      openCart();
    });
  }
  document.addEventListener('click', function (event) {
    var addBtn = event.target.closest('[data-add]');
    if (addBtn && !addBtn.disabled) {
      event.stopPropagation();
      var p = null;
      products.forEach(function (x) { if (x.id === Number(addBtn.getAttribute('data-add'))) p = x; });
      if (p) { addToCart(p, 1); openCart(); }
      return;
    }
    if (Date.now() < suppressClickUntil) return;
    var card = event.target.closest('.product');
    if (card) { openProduct(Number(card.getAttribute('data-id'))); return; }
    var closer = event.target.closest('[data-close]');
    if (closer) closeModal(closer.getAttribute('data-close') === 'search' ? 'searchModal' : 'productModal');
  });

  /* ---------- cart ---------- */
  function addToCart(p, qty) {
    var found = null;
    cart.forEach(function (item) { if (item.id === p.id) found = item; });
    if (found) found.qty += qty;
    else cart.push({ id: p.id, name: p.name, price: Number(p.price), image: imagesOf(p)[0], qty: qty });
    saveCart();
    renderCart();
    showToast(p.name + ' added to your cart');
  }
  function checkoutCustomer() {
    var name = $('cfName'), phone = $('cfPhone'), city = $('cfCity'), address = $('cfAddress');
    if (!name || !phone || !city || !address) return null;
    return {
      name: name.value.trim(),
      phone: phone.value.trim(),
      city: city.value.trim(),
      address: address.value.trim()
    };
  }
  function syncCheckoutLink() {
    var total = cart.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
    var checkout = $('checkoutBtn');
    if (!cart.length) { checkout.href = 'https://wa.me/' + WA_NUMBER; return; }
    checkout.href = waLink(orderMessage(cart, total, checkoutCustomer()));
  }
  function renderCart() {
    var count = cart.reduce(function (s, it) { return s + it.qty; }, 0);
    var total = cart.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
    ['cartCount', 'cartCountNav'].forEach(function (id) {
      var el = $(id);
      if (el) { el.textContent = count; el.classList.toggle('show', count > 0); }
    });
    $('openCart').setAttribute('aria-label', 'Open shopping cart, ' + count + ' items');
    $('cartTotal').textContent = money(total);
    var checkout = $('checkoutBtn');
    checkout.setAttribute('aria-disabled', cart.length ? 'false' : 'true');
    if (!cart.length) {
      $('cartItems').innerHTML = '<p class="cart-empty">Your cart is empty. Add a product to start your order.</p>';
      checkout.href = 'https://wa.me/' + WA_NUMBER;
      return;
    }
    $('cartItems').innerHTML = cart.map(function (item) {
      return '<div class="cart-item"><img src="' + esc(item.image) + '" alt=""><div><h3>' + esc(item.name) + '</h3><div class="cart-item-price">' + money(item.price * item.qty) + '</div><div class="qty"><button type="button" data-action="minus" data-id="' + item.id + '">−</button><span>' + item.qty + '</span><button type="button" data-action="plus" data-id="' + item.id + '">+</button></div></div><button class="remove-item" type="button" data-action="remove" data-id="' + item.id + '" aria-label="Remove">×</button></div>';
    }).join('');
    syncCheckoutLink();
  }
  function openCart() {
    renderCart();
    $('cartDrawer').classList.add('open');
    $('cartBackdrop').classList.add('open');
    $('cartDrawer').setAttribute('aria-hidden', 'false');
    $('openCart').setAttribute('aria-expanded', 'true');
    document.body.classList.add('locked');
    $('closeCart').focus();
  }
  function closeCart() {
    $('cartDrawer').classList.remove('open');
    $('cartBackdrop').classList.remove('open');
    $('cartDrawer').setAttribute('aria-hidden', 'true');
    $('openCart').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('locked');
  }
  $('openCart').addEventListener('click', openCart);
  var navCart = $('openCartNav');
  if (navCart) navCart.addEventListener('click', openCart);
  $('closeCart').addEventListener('click', closeCart);
  $('cartBackdrop').addEventListener('click', closeCart);
  $('cartItems').addEventListener('click', function (event) {
    var button = event.target.closest('button[data-action]');
    if (!button) return;
    var id = Number(button.getAttribute('data-id'));
    var item = null;
    cart.forEach(function (entry) { if (entry.id === id) item = entry; });
    if (!item) return;
    var action = button.getAttribute('data-action');
    if (action === 'plus') item.qty += 1;
    if (action === 'minus') item.qty -= 1;
    if (action === 'remove' || item.qty < 1) cart = cart.filter(function (entry) { return entry.id !== id; });
    saveCart();
    renderCart();
  });

  /* ---------- checkout form -> WhatsApp order message ---------- */
  ['cfName', 'cfPhone', 'cfCity', 'cfAddress'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('input', function () {
      el.classList.remove('cf-error');
      syncCheckoutLink();
    });
  });
  $('checkoutForm').addEventListener('submit', function (event) { event.preventDefault(); });
  $('checkoutBtn').addEventListener('click', function (event) {
    if (!cart.length) { event.preventDefault(); return; }
    var customer = checkoutCustomer();
    var fields = [['cfName', customer.name], ['cfPhone', customer.phone], ['cfCity', customer.city], ['cfAddress', customer.address]];
    var firstEmpty = null;
    fields.forEach(function (pair) {
      var el = $(pair[0]);
      var empty = !pair[1];
      el.classList.toggle('cf-error', empty);
      if (empty && !firstEmpty) firstEmpty = el;
    });
    if (firstEmpty) {
      event.preventDefault();
      firstEmpty.focus();
      showToast('Order ke liye naam, number, sheher aur pata lazmi hai');
      return;
    }
    syncCheckoutLink();
  });

  /* ---------- modals + search ---------- */
  function openModal(id) {
    $(id).classList.add('open');
    document.body.classList.add('locked');
  }
  function closeModal(id) {
    $(id).classList.remove('open');
    if (!$('cartDrawer').classList.contains('open')) document.body.classList.remove('locked');
  }
  function renderSearch(q) {
    q = (q || '').trim().toLowerCase();
    var box = $('searchResults');
    if (!q) {
      if (!recentlyViewed.length) {
        box.innerHTML = '<p style="color:var(--muted);padding:14px 6px">Product ka naam likhein — masalan watch, earrings, lamp.</p>';
        return;
      }
      box.innerHTML = '<div class="suggest-label" style="margin-top:0">Recently viewed</div>' + recentlyViewed.map(suggestHTML).join('');
      return;
    }
    var hits = products.filter(function (p) {
      return (p.name + ' ' + (p.category || '') + ' ' + (p.lot_tag || '')).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 6);
    box.innerHTML = hits.length
      ? hits.map(suggestHTML).join('')
      : '<p style="color:var(--muted);padding:14px 6px">Kuch nahi mila — doosra naam try karein.</p>';
  }
  function suggestHTML(p) {
    return '<div class="suggest-row" data-id="' + p.id + '"><img src="' + esc(imagesOf(p)[0]) + '" alt="" /><div><h4>' + esc(p.name) + '</h4><div class="price">' + money(p.price) + '</div></div></div>';
  }
  function openSearch() {
    renderSearch('');
    openModal('searchModal');
    setTimeout(function () { $('searchInput').focus(); }, 60);
  }
  $('openSearch').addEventListener('click', openSearch);
  var searchBar = $('openSearchBar');
  if (searchBar) searchBar.addEventListener('click', openSearch);
  $('searchInput').addEventListener('input', function () { renderSearch(this.value); });
  $('searchResults').addEventListener('click', function (event) {
    var row = event.target.closest('.suggest-row');
    if (!row) return;
    closeModal('searchModal');
    openProduct(Number(row.getAttribute('data-id')));
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if ($('cartDrawer').classList.contains('open')) closeCart();
    closeModal('searchModal');
    closeModal('productModal');
  });

  /* ---------- reveal on scroll ---------- */
  var revealObs = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revealObs.unobserve(en.target); } });
  }, { threshold: 0.08 }) : null;
  function bindReveals() {
    document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
      if (revealObs) revealObs.observe(el); else el.classList.add('in');
    });
    // safety net: content must never stay invisible if the observer stalls
    setTimeout(function () {
      document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight) el.classList.add('in');
      });
    }, 2600);
  }

  /* ---------- toast ---------- */
  var toast = $('toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  /* ---------- boot ---------- */
  document.querySelectorAll('a[href="#shop"]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (currentFilter !== 'all') { currentFilter = 'all'; renderCategories(); renderGrid(); }
    });
  });
  track('page_view');
  fetch('catalog.json', { cache: 'no-store' })
    .then(function (res) { if (!res.ok) throw new Error('catalog load failed'); return res.json(); })
    .then(function (data) {
      products = (data || []).filter(function (p) { return p && p.name && p.price; });
      renderCategories();
      renderDeal();
      renderGrid();
      bindReveals();
      tickCountdown();
    })
    .catch(function () {
      $('allGrid').innerHTML = '<p class="empty-note">Products abhi load nahi ho sake — page refresh karein.</p>';
    });
  renderCart();
  bindReveals();
})();
