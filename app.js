// ============================================================
// Import Mart Store — storefront logic
// Products come from catalog.json (newest first). Cart persists
// in localStorage. Orders go to WhatsApp as a ready message.
// Language: easy English default, Urdu (اردو) toggle in header,
// choice saved in localStorage. Product names/specs stay as-is.
// Sections: config/analytics · i18n · helpers · rendering
// · photo sliders · product modal · cart + checkout · search · boot
// ============================================================
(function () {
  'use strict';

  /* ---------- config ---------- */
  var WA_NUMBER = '923015550121';
  var WA_GROUP = 'https://chat.whatsapp.com/HKbPbd7my20LOsFFBkbXb0';

  // Visitor/order notifications: paste the analytics endpoint URL
  // between the quotes to switch it on (empty = disabled, nothing
  // is sent). Events: page_view, product_click, whatsapp_group_click,
  // takeaway_click, order_intent
  // (order_intent carries items, total, name, phone, city, address
  // so the owner can generate the order). A page may also set
  // window.IMPORT_MART_ANALYTICS_ENDPOINT to override at runtime.
  var ANALYTICS_ENDPOINT = '';

  function track(event, data) {
    var endpoint = (typeof window !== 'undefined' && window.IMPORT_MART_ANALYTICS_ENDPOINT) || ANALYTICS_ENDPOINT;
    if (!endpoint) return;
    try {
      var body = {
        event: event,
        product_id: data && data.id != null ? data.id : null,
        product_name: data && data.name ? data.name : null,
        ts: new Date().toISOString(),
        url: location.href,
        referrer: document.referrer || '',
        lang: navigator.language || '',
        screen: screen.width + 'x' + screen.height
      };
      if (data && data.extra) {
        for (var k in data.extra) body[k] = data.extra[k];
      }
      var payload = JSON.stringify(body);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
      } else {
        fetch(endpoint, { method: 'POST', body: payload, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(function () {});
      }
    } catch (e) { /* analytics must never break the store */ }
  }

  /* ---------- language: easy English default + Urdu toggle ---------- */
  var STRINGS = {
    en: {
      navHome: 'Home', navProducts: 'Products', navCategories: 'Categories',
      navContact: 'Contact', navCart: 'Cart',
      waStrip: 'Join our WhatsApp Group — more exclusive discounts than website!',
      introMain: 'Imported Products — Market Se Aadhi Qeemat Par!',
      introSub: '3-Day Check Warranty • Packing Video • COD All Over Pakistan',
      takeStrip: 'Takeaway Also Available — Khud Aayein, Parcel Check Kar Ke Le Jayein!',
      takeDesc: 'Order on WhatsApp first, then come yourself, check the parcel, pay cash and take it home. For location and timing, tap the button below.',
      takeBtn: 'WhatsApp Par Location Lein',
      allProducts: 'All', productsWord: 'Products',
      noProducts: 'No products in this category yet.',
      trust1t: 'COD All Over Pakistan', trust1s: 'Pay cash when parcel arrives',
      trust2t: '3-Day Check Warranty', trust2s: 'Check the product, then relax',
      trust3t: 'Working Guarantee', trust3s: 'Every product tested first',
      trust4t: 'Packing Video', trust4s: 'Video sent before dispatch',
      joinGroup: 'Join our WhatsApp group',
      joinGroupSub: 'New lots, prices and deals first — direct on WhatsApp.',
      joinGroupBtn: 'Join WhatsApp Group', orderDirect: 'Or order direct:',
      yourCart: 'Your Cart', orderTotal: 'Order total',
      deliveryNote: 'COD All Over Pakistan • Delivery Rs 250 • Fateh Jang FREE',
      orderDetails: 'Order Details',
      phName: 'Your Name *', phPhone: 'Mobile Number *', phCity: 'City *', phAddress: 'Full Address *',
      cfHint: 'Tap the button below — your order will open ready in WhatsApp.',
      orderWhatsApp: 'Order on WhatsApp', searchPh: 'Search products...',
      orderNow: 'Order Now', addToCart: 'Add to Cart', soldOut: 'SOLD OUT',
      quantity: 'Quantity', save: 'Save', youMayLike: 'You may also like',
      cartEmpty: 'Your cart is empty. Add a product to start your order.',
      continueShopping: 'Continue Shopping',
      added: 'added to your cart',
      fillForm: 'Please write your name, mobile number, city and address',
      searchHint: 'Write a product name — for example watch, earrings, lamp.',
      recentlyViewed: 'Recently viewed',
      noResults: 'Nothing found — try another name.',
      loadFail: 'Products could not load — please refresh the page.',
      allChip: 'All Products', newestFirst: 'newest first',
      feat1: 'Working guarantee — every product tested before dispatch.',
      feat2: '3-day check warranty — check it and relax.',
      feat3: 'Packing video — sent before dispatch.',
      feat4: 'Original imported lot',
      feat5: 'COD All Over Pakistan • Delivery Rs 250 • Fateh Jang FREE.',
      productDetail: 'Product Detail', whyLove: 'Why You Will Love It'
    },
    ur: {
      navHome: 'ہوم', navProducts: 'مصنوعات', navCategories: 'زمرے',
      navContact: 'رابطہ', navCart: 'ٹوکری',
      waStrip: 'ہمارا واٹس ایپ گروپ جوائن کریں — ویب سائٹ سے زیادہ خصوصی رعایت پائیں!',
      introMain: 'درآمدی مصنوعات — مارکیٹ سے آدھی قیمت پر!',
      introSub: '3 دن چیک وارنٹی • پیکنگ ویڈیو • پورے پاکستان میں COD',
      takeStrip: 'ٹیک اوے بھی دستیاب ہے — خود آئیں، پارسل چیک کر کے لے جائیں!',
      takeDesc: 'پہلے واٹس ایپ پر آرڈر کریں، پھر خود آئیں، پارسل چیک کریں، نقد ادائیگی کریں اور لے جائیں۔ لوکیشن اور وقت کے لیے نیچے والا بٹن دبائیں۔',
      takeBtn: 'واٹس ایپ پر لوکیشن لیں',
      allProducts: 'تمام', productsWord: 'مصنوعات',
      noProducts: 'اس زمرے میں ابھی کوئی مصنوعات نہیں۔',
      trust1t: 'پورے پاکستان میں COD', trust1s: 'پارسل ملنے پر نقد ادائیگی کریں',
      trust2t: '3 دن چیک وارنٹی', trust2s: 'مصنوعات چیک کریں، پھر مطمئن رہیں',
      trust3t: 'ورکنگ گارنٹی', trust3s: 'ہر مصنوعات پہلے ٹیسٹ شدہ',
      trust4t: 'پیکنگ ویڈیو', trust4s: 'بھیجنے سے پہلے ویڈیو ملے گی',
      joinGroup: 'ہمارا واٹس ایپ گروپ جوائن کریں',
      joinGroupSub: 'نئی لاٹ، قیمتیں اور آفرز سب سے پہلے — سیدھا واٹس ایپ پر۔',
      joinGroupBtn: 'واٹس ایپ گروپ جوائن کریں', orderDirect: 'یا سیدھا آرڈر کریں:',
      yourCart: 'آپ کی ٹوکری', orderTotal: 'آرڈر کی کل رقم',
      deliveryNote: 'پورے پاکستان میں COD • ڈیلیوری 250 روپے • فتح جنگ مفت',
      orderDetails: 'آرڈر کی تفصیل',
      phName: 'آپ کا نام *', phPhone: 'موبائل نمبر *', phCity: 'شہر *', phAddress: 'مکمل پتہ *',
      cfHint: 'نیچے والا بٹن دبائیں — آپ کا آرڈر واٹس ایپ میں تیار کھل جائے گا۔',
      orderWhatsApp: 'واٹس ایپ پر آرڈر کریں', searchPh: 'مصنوعات تلاش کریں...',
      orderNow: 'ابھی آرڈر کریں', addToCart: 'ٹوکری میں ڈالیں', soldOut: 'ختم ہو گیا',
      quantity: 'تعداد', save: 'بچت', youMayLike: 'یہ بھی پسند آ سکتا ہے',
      cartEmpty: 'آپ کی ٹوکری خالی ہے۔ آرڈر شروع کرنے کے لیے کوئی مصنوعات شامل کریں۔',
      continueShopping: 'خریداری جاری رکھیں',
      added: 'ٹوکری میں شامل ہو گیا',
      fillForm: 'براہ کرم اپنا نام، موبائل نمبر، شہر اور پتہ لکھیں',
      searchHint: 'مصنوعات کا نام لکھیں — مثلاً گھڑی، بالیاں، لیمپ۔',
      recentlyViewed: 'حال ہی میں دیکھا گیا',
      noResults: 'کچھ نہیں ملا — دوسرا نام آزمائیں۔',
      loadFail: 'مصنوعات لوڈ نہیں ہو سکیں — براہ کرم صفحہ ریفریش کریں۔',
      allChip: 'تمام مصنوعات', newestFirst: 'نئی پہلے',
      feat1: 'ورکنگ گارنٹی — ہر مصنوعات بھیجنے سے پہلے ٹیسٹ شدہ۔',
      feat2: '3 دن چیک وارنٹی — چیک کریں اور مطمئن رہیں۔',
      feat3: 'پیکنگ ویڈیو — بھیجنے سے پہلے بھیجی جاتی ہے۔',
      feat4: 'اصل درآمدی لاٹ',
      feat5: 'پورے پاکستان میں COD • ڈیلیوری 250 روپے • فتح جنگ مفت۔',
      productDetail: 'مصنوعات کی تفصیل', whyLove: 'آپ کو کیوں پسند آئے گی'
    }
  };
  var lang = 'en';
  try {
    var savedLang = localStorage.getItem('import_mart_lang');
    if (savedLang === 'ur' || savedLang === 'en') lang = savedLang;
  } catch (e) {}
  function t(key) { return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key; }

  /* ---------- state ---------- */
  var products = [];
  var cart = loadCart();
  var currentFilter = 'all';
  var currentQty = 1;
  var currentProduct = null;
  var recentlyViewed = [];
  var suppressClickUntil = 0; // set after a real photo swipe so the card doesn't open

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function money(v) { return 'Rs. ' + Number(v || 0).toLocaleString('en-PK'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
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
  function localField(p, base) {
    if (lang === 'ur' && p[base + '_ur']) return p[base + '_ur'];
    return p[base] || '';
  }
  function localList(p, base) {
    if (lang === 'ur' && p[base + '_ur'] && p[base + '_ur'].length) return p[base + '_ur'];
    return p[base] || [];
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
  function productById(id) {
    var found = null;
    products.forEach(function (x) { if (x.id === id) found = x; });
    return found;
  }
  // broken/missing photo must never look like a dead button
  document.addEventListener('error', function (event) {
    var el = event.target;
    if (el && el.tagName === 'IMG') el.style.visibility = 'hidden';
  }, true);

  /* ---------- language apply ---------- */
  function applyLang(next, rerender) {
    lang = (next === 'ur') ? 'ur' : 'en';
    try { localStorage.setItem('import_mart_lang', lang); } catch (e) {}
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ur') ? 'rtl' : 'ltr';
    var enBtn = $('langEn'), urBtn = $('langUr');
    if (enBtn) { enBtn.classList.toggle('on', lang === 'en'); enBtn.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false'); }
    if (urBtn) { urBtn.classList.toggle('on', lang === 'ur'); urBtn.setAttribute('aria-pressed', lang === 'ur' ? 'true' : 'false'); }
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    if (rerender && products.length) {
      renderCategories();
      renderGrid();
    }
    renderCart();
    if ($('searchModal').classList.contains('open')) renderSearch($('searchInput').value);
    if (rerender && currentProduct && $('productModal').classList.contains('open')) {
      var savedQty = currentQty;
      openProduct(currentProduct.id);
      currentQty = savedQty;
      if ($('pmQtyNum')) $('pmQtyNum').textContent = currentQty;
    }
  }
  $('langEn').addEventListener('click', function () { applyLang('en', true); });
  $('langUr').addEventListener('click', function () { applyLang('ur', true); });

  /* ---------- photo slider markup ---------- */
  var CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h2l2 12h10l2-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg>';
  var BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  function sliderHTML(p, eager) {
    var imgs = imagesOf(p);
    var track = imgs.map(function (src, i) {
      if (i === 0 && eager) {
        return '<img src="' + esc(src) + '" alt="' + esc(p.name) + '" decoding="async" fetchpriority="high" draggable="false" />';
      }
      // photos load only when the card nears the screen (see the
      // observers below) so first paint stays light on mobile data
      return '<img src="' + BLANK_IMG + '" data-src="' + esc(src) + '" data-defer="' + (i === 0 ? 'first' : 'extra') +
        '" alt="' + esc(p.name) + '" decoding="async" draggable="false" />';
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
    var tagline = localField(p, 'tagline');
    var keySpec = specsOf(p)[0] || '';
    return '<article class="product' + (soldOut ? ' soldout' : '') + '" data-id="' + p.id + '" style="--i:' + (index % 8) + '">' +
      '<div class="p-photo">' + sliderHTML(p, index < 4) +
        (off && !soldOut ? '<span class="p-badge">-' + off + '%</span>' : '') +
        (soldOut ? '<span class="soldout-badge">' + esc(t('soldOut')) + '</span>' : '') +
      '</div>' +
      '<div class="product-body"><h3>' + esc(p.name) + '</h3>' +
        (tagline ? '<p class="p-tagline">' + esc(tagline) + '</p>' : '') +
        (keySpec ? '<p class="p-key-spec">' + esc(keySpec) + '</p>' : '') +
        '<div class="p-price-row"><div class="p-price-col">' +
          (p.old_price && p.old_price > p.price ? '<span class="p-old">' + money(p.old_price) + '</span>' : '') +
          '<span class="p-now">' + money(p.price) + '</span></div>' +
          '<button type="button" class="p-cart-btn" data-add="' + p.id + '" aria-label="' + esc(t('addToCart')) + '"' + (soldOut ? ' disabled' : '') + '>' + CART_SVG + '</button>' +
        '</div>' +
        '<button type="button" class="p-order-btn" data-order="' + p.id + '"' + (soldOut ? ' disabled' : '') + '>' + esc(soldOut ? t('soldOut') : t('orderNow')) + '</button>' +
      '</div></article>';
  }

  /* ---------- grid + category chips ---------- */
  function visibleProducts() {
    if (currentFilter === 'all') return products;
    return products.filter(function (p) { return (p.category || '') === currentFilter; });
  }
  function renderGrid() {
    var list = visibleProducts(); // catalog order = newest first
    $('allGrid').innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<p class="empty-note">' + esc(t('noProducts')) + '</p>';
    $('shopEmpty').style.display = 'none';
    $('shopCount').textContent = list.length + ' ' + t('navProducts').toLowerCase() + ' • ' + t('newestFirst');
    initSliders($('allGrid'));
  }
  function renderCategories() {
    var counts = {};
    products.forEach(function (p) { counts[p.category || 'Other'] = (counts[p.category || 'Other'] || 0) + 1; });
    var cats = Object.keys(counts);
    var html = '<button class="cat-chip' + (currentFilter === 'all' ? ' active' : '') + '" type="button" data-cat="all">' +
      esc(t('allChip')) + ' <span class="n">(' + products.length + ')</span></button>';
    html += cats.map(function (c) {
      return '<button class="cat-chip' + (currentFilter === c ? ' active' : '') + '" type="button" data-cat="' + esc(c) + '">' +
        esc(c) + ' <span class="n">(' + counts[c] + ')</span></button>';
    }).join('');
    $('catGrid').innerHTML = html;
    $('catGrid').querySelectorAll('.cat-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        currentFilter = chip.getAttribute('data-cat');
        renderCategories();
        renderGrid();
        document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  /* ---------- photo sliders: auto-swipe + manual swipe ---------- */
  var sliderStates = [];
  var visibleSliders = new Set();
  var scrollingUntil = 0;
  window.addEventListener('scroll', function () { scrollingUntil = Date.now() + 220; }, { passive: true });
  window.addEventListener('touchstart', function () { scrollingUntil = Date.now() + 350; }, { passive: true });
  function loadDeferredImages(scope, onlyFirst) {
    scope.querySelectorAll('img[data-src]').forEach(function (img) {
      if (onlyFirst && img.getAttribute('data-defer') !== 'first') return;
      img.src = img.getAttribute('data-src');
      img.removeAttribute('data-src');
    });
  }
  // near the screen: load the card's first photo ahead of the scroll
  var nearObserver = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) loadDeferredImages(entry.target.parentElement || entry.target, true);
    });
  }, { rootMargin: '450px 0px' }) : null;
  // truly on screen: auto-swipe + badge animation + extra photos
  var viewObserver = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var st = entry.target._sliderState;
      if (!st) return;
      var card = entry.target.closest('.product');
      if (entry.isIntersecting) {
        visibleSliders.add(st);
        loadDeferredImages(entry.target.parentElement || entry.target);
        if (card) card.classList.add('inview');
      } else {
        visibleSliders.delete(st);
        if (card) card.classList.remove('inview');
      }
    });
  }, { threshold: 0.15 }) : null;
  function initSliders(root) {
    root.querySelectorAll('.p-slider').forEach(function (slider) {
      if (slider._sliderState) return;
      var count = Number(slider.getAttribute('data-count') || 1);
      var track = slider.querySelector('.p-track');
      var dotsWrap = slider.parentElement.querySelector('.p-dots');
      var st = {
        el: slider, track: track, count: count, index: 0,
        pausedUntil: 0, lastAdvance: Date.now() + Math.random() * 1800,
        stagger: (sliderStates.length % 5) * 500,
        dots: dotsWrap ? Array.prototype.slice.call(dotsWrap.querySelectorAll('.p-dot')) : []
      };
      slider._sliderState = st;
      sliderStates.push(st);
      if (nearObserver && viewObserver) { nearObserver.observe(slider); viewObserver.observe(slider); }
      else { loadDeferredImages(slider.parentElement || slider); visibleSliders.add(st); }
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
        var startX = 0, startY = 0, dragging = false, horizontal = false, dragW = 0;
        slider.addEventListener('pointerdown', function (event) {
          startX = event.clientX; startY = event.clientY;
          dragging = true; horizontal = false;
          dragW = slider.clientWidth;
          loadDeferredImages(slider.parentElement || slider);
          try { slider.setPointerCapture(event.pointerId); } catch (e) {}
        }, { passive: true });
        slider.addEventListener('pointermove', function (event) {
          if (!dragging) return;
          var dx = event.clientX - startX, dy = event.clientY - startY;
          if (!horizontal && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) horizontal = true;
          if (horizontal) {
            var base = -st.index * dragW;
            track.style.transition = 'none';
            track.style.transform = 'translateX(' + (base + dx) + 'px)';
          }
        });
        function endDrag(event) {
          if (!dragging) return;
          dragging = false;
          track.style.transition = '';
          if (!horizontal) return; // plain tap: let the click open the product
          var dx = event.clientX - startX;
          st.pausedUntil = Date.now() + 7000;
          if (Math.abs(dx) > 24) suppressClickUntil = Date.now() + 350;
          if (dx < -42) st.go(st.index + 1);
          else if (dx > 42) st.go(st.index - 1);
          else st.go(st.index);
        }
        slider.addEventListener('pointerup', endDrag, { passive: true });
        slider.addEventListener('pointercancel', endDrag, { passive: true });
      }
    });
  }
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(function () {
    if (document.visibilityState !== 'visible' || reducedMotion.matches) return;
    var now = Date.now();
    if (now < scrollingUntil) return; // never fight the customer's scroll
    if (document.body.classList.contains('locked')) return; // modal/drawer open
    visibleSliders.forEach(function (st) {
      if (st.count < 2 || now < st.pausedUntil) return;
      if (!document.contains(st.el)) { visibleSliders.delete(st); return; }
      if (now - st.lastAdvance >= 3400 + st.stagger) {
        var nextImg = st.track.children[(st.index + 1) % st.count];
        if (nextImg && nextImg.hasAttribute('data-src')) {
          loadDeferredImages(st.el.parentElement || st.el);
          st.lastAdvance = now - 2600; // slide shortly after it loads
          return;
        }
        st.lastAdvance = now;
        st.go(st.index + 1);
      }
    });
  }, 600);

  /* ---------- product detail (modal) ---------- */
  function openProduct(id) {
    var p = productById(id);
    if (!p) return;
    currentProduct = p;
    currentQty = 1;
    track('product_click', p);
    recentlyViewed = [p].concat(recentlyViewed.filter(function (x) { return x.id !== p.id; })).slice(0, 4);
    var related = products.filter(function (x) { return x.id !== p.id && x.in_stock; }).slice(0, 4);
    var off = discountOf(p);
    var features = [t('feat1'), t('feat2'), t('feat3'),
      t('feat4') + ' — ' + (p.lot_tag || 'Imported Lot') + '.', t('feat5')];
    var actions = p.in_stock
      ? '<div class="pm-actions">' +
        '<button class="btn btn-green" type="button" id="pmOrder">' + esc(t('orderNow')) + '</button>' +
        '<button class="btn btn-black" type="button" id="pmAdd">' + esc(t('addToCart')) + '</button></div>'
      : '<div class="pm-actions"><button class="btn btn-black" type="button" disabled>' + esc(t('soldOut')) + '</button></div>';
    var tagline = localField(p, 'tagline');
    var description = localField(p, 'description');
    var highlights = localList(p, 'highlights');
    $('productModalCard').innerHTML =
      '<button class="close-x pm-close" type="button" data-close="product" aria-label="Close">×</button>' +
      '<div class="pm-grid"><div class="pm-img">' + sliderHTML(p, true) +
        (off && p.in_stock ? '<span class="p-badge">-' + off + '% OFF</span>' : '') + '</div>' +
      '<div class="pm-body"><a class="crumb" href="#shop" data-close="product">Import Mart</a>' +
      '<h2>' + esc(p.name) + '</h2>' +
      (tagline ? '<p class="pm-tagline">' + esc(tagline) + '</p>' : '') +
      '<div class="pm-price"><span class="now">' + money(p.price) + '</span>' +
        (p.old_price && p.old_price > p.price ? '<span class="old">' + money(p.old_price) + '</span><span class="off">' + esc(t('save')) + ' ' + money(p.old_price - p.price) + '</span>' : '') + '</div>' +
      (description ? '<h3 class="pm-section-title">' + esc(t('productDetail')) + '</h3><p class="pm-desc">' + esc(description) + '</p>' : '') +
      (highlights.length ? '<h3 class="pm-section-title">' + esc(t('whyLove')) + '</h3><ul class="pm-highlights">' + highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' : '') +
      '<ul class="pm-specs">' + specsOf(p).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
      '<ul class="pm-features">' + features.map(function (f, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="pm-label">' + esc(t('quantity')) + '</p>' +
      '<div class="pm-qty"><button type="button" id="pmMinus" aria-label="Decrease quantity">−</button><span id="pmQtyNum">1</span><button type="button" id="pmPlus" aria-label="Increase quantity">+</button></div>' +
      actions +
      '</div></div>' +
      (related.length ? '<div class="pm-related"><h3>' + esc(t('youMayLike')) + '</h3><div class="products">' + related.map(cardHTML).join('') + '</div></div>' : '');
    openModal('productModal');
    $('productModalCard').scrollTop = 0;
    initSliders($('productModalCard'));
    loadDeferredImages($('productModalCard'));
    var qtyNum = $('pmQtyNum');
    var minus = $('pmMinus'), plus = $('pmPlus');
    if (minus) minus.addEventListener('click', function () { if (currentQty > 1) { currentQty -= 1; qtyNum.textContent = currentQty; } });
    if (plus) plus.addEventListener('click', function () { currentQty += 1; qtyNum.textContent = currentQty; });
    var orderBtn = $('pmOrder');
    if (orderBtn) orderBtn.addEventListener('click', function () {
      addToCart(p, currentQty, true);
      closeModal('productModal');
      openCart();
    });
    var addBtn = $('pmAdd');
    if (addBtn) addBtn.addEventListener('click', function () {
      addToCart(p, currentQty);
      closeModal('productModal');
    });
  }

  /* one delegated click handler for cards + modal close.
     Order/Add buttons first, then swipe suppression, then card open. */
  document.addEventListener('click', function (event) {
    var orderBtn = event.target.closest('[data-order]');
    if (orderBtn && !orderBtn.disabled) {
      event.stopPropagation();
      var op = productById(Number(orderBtn.getAttribute('data-order')));
      if (op) { addToCart(op, 1, true); closeModal('productModal'); openCart(); }
      return;
    }
    var addBtn = event.target.closest('[data-add]');
    if (addBtn && !addBtn.disabled) {
      event.stopPropagation();
      var ap = productById(Number(addBtn.getAttribute('data-add')));
      if (ap) { addToCart(ap, 1, true); closeModal('productModal'); openCart(); }
      return;
    }
    var contBtn = event.target.closest('[data-continue]');
    if (contBtn) {
      closeCart();
      document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    var closer = event.target.closest('[data-close]');
    if (closer) {
      closeModal(closer.getAttribute('data-close') === 'search' ? 'searchModal' : 'productModal');
      return;
    }
    if (Date.now() < suppressClickUntil) return;
    var card = event.target.closest('.product');
    if (card) openProduct(Number(card.getAttribute('data-id')));
  });

  /* ---------- cart + checkout ---------- */
  function addToCart(p, qty, quiet) {
    var found = null;
    cart.forEach(function (item) { if (item.id === p.id) found = item; });
    if (found) found.qty += qty;
    else cart.push({ id: p.id, name: p.name, price: Number(p.price), image: imagesOf(p)[0], qty: qty });
    saveCart();
    renderCart();
    if (!quiet) showToast(p.name + ' ' + t('added'));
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
  function cartTotal() { return cart.reduce(function (s, it) { return s + it.price * it.qty; }, 0); }
  function syncCheckoutLink() {
    var checkout = $('checkoutBtn');
    if (!cart.length) { checkout.href = 'https://wa.me/' + WA_NUMBER; return; }
    checkout.href = waLink(orderMessage(cart, cartTotal(), checkoutCustomer()));
  }
  function renderCart() {
    var count = cart.reduce(function (s, it) { return s + it.qty; }, 0);
    ['cartCount', 'cartCountNav'].forEach(function (id) {
      var el = $(id);
      if (el) { el.textContent = count; el.classList.toggle('show', count > 0); }
    });
    $('openCart').setAttribute('aria-label', 'Open shopping cart, ' + count + ' items');
    $('cartTotal').textContent = money(cartTotal());
    if (!cart.length) {
      $('cartItems').innerHTML = '<div class="cart-empty"><p>' + esc(t('cartEmpty')) + '</p>' +
        '<button type="button" class="btn btn-black" data-continue="1">' + esc(t('continueShopping')) + '</button></div>';
      $('drawerFoot').style.display = 'none';
      $('checkoutBtn').href = 'https://wa.me/' + WA_NUMBER;
      return;
    }
    $('drawerFoot').style.display = '';
    $('cartItems').innerHTML = cart.map(function (item) {
      return '<div class="cart-item"><img src="' + esc(item.image) + '" alt="" loading="lazy" decoding="async"><div><h3>' + esc(item.name) + '</h3>' +
        '<div class="cart-item-price">' + money(item.price * item.qty) + '</div>' +
        '<div class="qty"><button type="button" data-action="minus" data-id="' + item.id + '" aria-label="Minus">−</button><span>' + item.qty + '</span>' +
        '<button type="button" data-action="plus" data-id="' + item.id + '" aria-label="Plus">+</button></div></div>' +
        '<button class="remove-item" type="button" data-action="remove" data-id="' + item.id + '" aria-label="Remove">×</button></div>';
    }).join('');
    syncCheckoutLink();
  }
  function syncLock() {
    var anyOpen = $('cartDrawer').classList.contains('open') ||
      $('searchModal').classList.contains('open') ||
      $('productModal').classList.contains('open');
    document.body.classList.toggle('locked', anyOpen);
  }
  function openCart() {
    renderCart();
    $('cartDrawer').classList.add('open');
    $('cartBackdrop').classList.add('open');
    $('cartDrawer').setAttribute('aria-hidden', 'false');
    $('openCart').setAttribute('aria-expanded', 'true');
    syncLock();
  }
  function closeCart() {
    $('cartDrawer').classList.remove('open');
    $('cartBackdrop').classList.remove('open');
    $('cartDrawer').setAttribute('aria-hidden', 'true');
    $('openCart').setAttribute('aria-expanded', 'false');
    syncLock();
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

  /* checkout form -> ready WhatsApp order + order_intent beacon */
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
    if (!cart.length) { event.preventDefault(); showToast(t('cartEmpty')); return; }
    var customer = checkoutCustomer();
    var phoneDigits = customer.phone.replace(/\D/g, '');
    var fields = [
      ['cfName', customer.name],
      ['cfPhone', phoneDigits.length >= 10 ? customer.phone : ''],
      ['cfCity', customer.city],
      ['cfAddress', customer.address]
    ];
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
      showToast(t('fillForm'));
      return;
    }
    syncCheckoutLink();
    track('order_intent', {
      extra: {
        items: cart.map(function (it) {
          return { id: it.id, name: it.name, price: it.price, qty: it.qty };
        }),
        total: cartTotal(),
        customer: customer
      }
    });
  });

  /* ---------- modals + search ---------- */
  function openModal(id) { $(id).classList.add('open'); syncLock(); }
  function closeModal(id) { $(id).classList.remove('open'); syncLock(); }
  function renderSearch(q) {
    q = (q || '').trim().toLowerCase();
    var box = $('searchResults');
    if (!q) {
      if (!recentlyViewed.length) {
        box.innerHTML = '<p style="color:var(--muted);padding:14px 6px">' + esc(t('searchHint')) + '</p>';
        return;
      }
      box.innerHTML = '<div class="suggest-label" style="margin-top:0">' + esc(t('recentlyViewed')) + '</div>' + recentlyViewed.map(suggestHTML).join('');
      return;
    }
    var hits = products.filter(function (p) {
      return (p._haystack || '').indexOf(q) !== -1;
    }).slice(0, 8);
    box.innerHTML = hits.length
      ? hits.map(suggestHTML).join('')
      : '<p style="color:var(--muted);padding:14px 6px">' + esc(t('noResults')) + '</p>';
  }
  function suggestHTML(p) {
    return '<button type="button" class="suggest-row" data-id="' + p.id + '"><img src="' + esc(imagesOf(p)[0]) + '" alt="" loading="lazy" decoding="async" /><span><h4>' + esc(p.name) + '</h4><span class="price">' + money(p.price) + '</span></span></button>';
  }
  function openSearch() {
    renderSearch($('searchInput').value);
    openModal('searchModal');
    setTimeout(function () { $('searchInput').focus(); }, 80);
  }
  $('openSearch').addEventListener('click', openSearch);
  var searchTimer;
  $('searchInput').addEventListener('input', function () {
    var value = this.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { renderSearch(value); }, 120);
  });
  $('searchResults').addEventListener('click', function (event) {
    var row = event.target.closest('.suggest-row');
    if (!row) return;
    closeModal('searchModal');
    openProduct(Number(row.getAttribute('data-id')));
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    closeCart();
    closeModal('searchModal');
    closeModal('productModal');
  });

  /* ---------- WhatsApp group strip + trust items: everything tappable works ---------- */
  $('waStrip').addEventListener('click', function () {
    track('whatsapp_group_click', {});
  });
  /* takeaway strip: tap expands/collapses the description panel */
  $('takeStrip').addEventListener('click', function () {
    var panel = $('takePanel');
    var open = panel.classList.toggle('open');
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    track('takeaway_click', {});
  });
  var TRUST_MSG = {
    delivery: 'Assalam-o-Alaikum! Mujhe delivery charges aur time ke baare mein maloomat chahiye.',
    warranty: 'Assalam-o-Alaikum! Mujhe 3-day check warranty ke baare mein maloomat chahiye.',
    guarantee: 'Assalam-o-Alaikum! Mujhe working guarantee ke baare mein maloomat chahiye.',
    video: 'Assalam-o-Alaikum! Mujhe packing video ke baare mein maloomat chahiye.'
  };
  document.querySelectorAll('[data-trust]').forEach(function (el) {
    el.addEventListener('click', function () {
      window.open(waLink(TRUST_MSG[el.getAttribute('data-trust')] || 'Assalam-o-Alaikum!'), '_blank', 'noopener');
    });
  });
  /* bottom nav active state follows the tap */
  ['navHome', 'navCats'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('click', function () {
      document.querySelectorAll('.bottom-nav .on').forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
    });
  });

  /* ---------- toast ---------- */
  var toast = $('toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2400);
  }

  /* ---------- boot ---------- */
  document.querySelectorAll('a[href="#shop"]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (currentFilter !== 'all') { currentFilter = 'all'; renderCategories(); renderGrid(); }
    });
  });
  applyLang(lang, false);
  track('page_view');
  fetch('catalog.json', { cache: 'no-store' })
    .then(function (res) { if (!res.ok) throw new Error('catalog load failed'); return res.json(); })
    .then(function (data) {
      products = (data || []).filter(function (p) { return p && p.name && p.price; });
      products.forEach(function (p) {
        p._haystack = [p.name, p.category || '', p.lot_tag || '', p.tagline || '', p.tagline_ur || '',
          p.description || '', p.description_ur || '', (p.specs || []).join(' '),
          (p.highlights || []).join(' '), (p.highlights_ur || []).join(' ')].join(' ').toLowerCase();
      });
      renderCategories();
      renderGrid();
    })
    .catch(function () {
      $('allGrid').innerHTML = '<p class="empty-note">' + esc(t('loadFail')) + '</p>';
    });
  renderCart();
})();
