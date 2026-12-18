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


  /* Visitor hisaab (muft Abacus counter): roz ke counters, PKT date ke saath.
     page_view = kul views, unique = roz ek dafa per device,
     product_click = kul product open (+ per product), order_intent = order form se WhatsApp bheja. */
  var COUNTER_NS = 'importmart-94b960f841ea';
  function pktDate() {
    try { return new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Karachi', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date()).replace(/-/g,''); }
    catch (e) { var d=new Date(); return ''+d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2); }
  }
  function hitCounter(key) {
    try { fetch('https://abacus.jasoncameron.dev/hit/' + COUNTER_NS + '/' + key, {keepalive:true}).catch(function(){}); } catch (e) {}
  }
  function countEvent(event, data) {
    var day = pktDate();
    if (event === 'page_view') {
      hitCounter('views-' + day);
      try {
        var k = 'visitor-counted-' + day;
        if (!localStorage.getItem(k)) { localStorage.setItem(k, '1'); hitCounter('unique-' + day); }
      } catch (e) { hitCounter('unique-' + day); }
    } else if (event === 'product_click') {
      hitCounter('products-' + day);
      if (data && data.id != null) hitCounter('p' + data.id + '-' + day);
    } else if (event === 'order_intent') {
      hitCounter('orders-' + day);
    } else if (event === 'whatsapp_group_click') {
      hitCounter('group-' + day);
    }
  }

  function track(event, data) {
    countEvent(event, data);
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
      waStrip: 'Join WhatsApp Group',
      happyStrip: '⭐ More Than 8000+ Happy Customers',
      introMain: 'Imported Products — Market Se Aadhi Qeemat Par!',
      introSub: '3-Day Check Warranty • Packing Video • COD All Over Pakistan',
      trustFlash: '⭐ Since 2020 • More Than 7,000 Happy Customers ⭐',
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
      productWord: 'product', subUnder: 'under Rs 1,000', subLow: 'price low to high',
      subHigh: 'price high to low', subDiscount: 'biggest discount first', subSaved: 'saved items',
      feat1: 'Working guarantee — every product tested before dispatch.',
      feat2: '3-day check warranty — check it and relax.',
      feat3: 'Packing video — sent before dispatch.',
      feat4: 'Original imported lot',
      feat5: 'COD All Over Pakistan • Delivery Rs 250 • Fateh Jang FREE.',
      productDetail: 'Product Detail', whyLove: 'Why You Will Love It',
      detailHint: 'Tap to view full detail', detailHideHint: 'Tap to hide detail',
      specifications: 'Specifications',
      navSaved: 'Saved', sortUnder: 'Under Rs 1,000', sortLow: 'Price: Low to High',
      sortHigh: 'Price: High to Low', sortDiscount: 'Biggest Discount', sortNewest: 'Newest First',
      share: 'Share', linkCopied: 'Link copied', saveItem: 'Save item', savedItem: 'Saved',
      savedToast: 'Saved to your list', removedToast: 'Removed from saved',
      savedTitle: 'Saved Items', savedEmpty: 'No saved items yet. Tap the heart on any product to save it here.',
      orderSaved: 'Order saved items on WhatsApp',
      faqTitle: 'Questions & Answers',
      faq1q: 'How does Cash on Delivery (COD) work?',
      faq1a: 'Order on WhatsApp, we send your parcel, and you pay cash when it reaches you. COD is available all over Pakistan.',
      faq2q: 'What are the delivery charges?',
      faq2a: 'Delivery is Rs 250 all over Pakistan. Fateh Jang delivery is FREE.',
      faq3q: 'What is the 3-day check warranty?',
      faq3a: 'Check your product within 3 days. Every product is tested before dispatch and comes with a working guarantee.',
      faq4q: 'Can I take away / pick up myself?',
      faq4a: 'Yes, takeaway is available. Come yourself, check the parcel, pay cash and take it home. Ask location and timing on WhatsApp.',
      faq5q: 'Will I get a packing video?',
      faq5a: 'Yes. We send a packing video on WhatsApp before dispatch, so you can see your parcel being packed.',
      faq6q: 'How do I order?',
      faq6a: 'Tap Order Now, write your name, mobile number, city and full address, then tap Order on WhatsApp. Your order opens ready in WhatsApp.',
      notifyMe: 'Notify Me on WhatsApp',
      popularSearches: 'Popular searches', recentSearches: 'Recent searches',
      codProduct: 'Product', codDelivery: 'Delivery', codPay: 'Pay', codOnDelivery: 'on delivery'
    },
    ur: {
      navHome: 'ہوم', navProducts: 'مصنوعات', navCategories: 'زمرے',
      navContact: 'رابطہ', navCart: 'ٹوکری',
      waStrip: 'واٹس ایپ گروپ جوائن کریں',
      happyStrip: '⭐ 8000 سے زیادہ خوش گاہک',
      introMain: 'درآمدی مصنوعات — مارکیٹ سے آدھی قیمت پر!',
      introSub: '3 دن چیک وارنٹی • پیکنگ ویڈیو • پورے پاکستان میں COD',
      trustFlash: '⭐ 2020 سے • 7,000 سے زائد خوش گاہک ⭐',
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
      productWord: 'مصنوعات', subUnder: '1,000 روپے سے کم', subLow: 'قیمت کم سے زیادہ',
      subHigh: 'قیمت زیادہ سے کم', subDiscount: 'سب سے بڑی رعایت پہلے', subSaved: 'محفوظ مصنوعات',
      feat1: 'ورکنگ گارنٹی — ہر مصنوعات بھیجنے سے پہلے ٹیسٹ شدہ۔',
      feat2: '3 دن چیک وارنٹی — چیک کریں اور مطمئن رہیں۔',
      feat3: 'پیکنگ ویڈیو — بھیجنے سے پہلے بھیجی جاتی ہے۔',
      feat4: 'اصل درآمدی لاٹ',
      feat5: 'پورے پاکستان میں COD • ڈیلیوری 250 روپے • فتح جنگ مفت۔',
      productDetail: 'پروڈکٹ کی تفصیل', whyLove: 'آپ کو کیوں پسند آئے گی',
      detailHint: 'مکمل تفصیل دیکھنے کے لیے دبائیں', detailHideHint: 'تفصیل چھپانے کے لیے دبائیں',
      specifications: 'خصوصیات',
      navSaved: 'محفوظ', sortUnder: '1,000 روپے سے کم', sortLow: 'قیمت: کم سے زیادہ',
      sortHigh: 'قیمت: زیادہ سے کم', sortDiscount: 'سب سے بڑی رعایت', sortNewest: 'نئی پہلے',
      share: 'شیئر کریں', linkCopied: 'لنک کاپی ہو گیا', saveItem: 'محفوظ کریں', savedItem: 'محفوظ ہے',
      savedToast: 'آپ کی فہرست میں محفوظ ہو گیا', removedToast: 'محفوظ فہرست سے ہٹا دیا گیا',
      savedTitle: 'محفوظ مصنوعات', savedEmpty: 'ابھی کوئی محفوظ مصنوعات نہیں۔ کسی بھی مصنوعات پر دل دبا کر یہاں محفوظ کریں۔',
      orderSaved: 'محفوظ مصنوعات واٹس ایپ پر آرڈر کریں',
      faqTitle: 'سوالات و جوابات',
      faq1q: 'کیش آن ڈیلیوری (COD) کیسے کام کرتی ہے؟',
      faq1a: 'واٹس ایپ پر آرڈر کریں، ہم پارسل بھیجیں گے، اور پارسل ملنے پر آپ نقد ادائیگی کریں گے۔ پورے پاکستان میں COD دستیاب ہے۔',
      faq2q: 'ڈیلیوری چارجز کتنے ہیں؟',
      faq2a: 'پورے پاکستان میں ڈیلیوری 250 روپے ہے۔ فتح جنگ ڈیلیوری مفت ہے۔',
      faq3q: '3 دن چیک وارنٹی کیا ہے؟',
      faq3a: 'اپنی مصنوعات 3 دن کے اندر چیک کریں۔ ہر مصنوعات بھیجنے سے پہلے ٹیسٹ شدہ ہوتی ہے اور ورکنگ گارنٹی کے ساتھ آتی ہے۔',
      faq4q: 'کیا میں خود آ کر لے سکتا ہوں؟',
      faq4a: 'جی ہاں، ٹیک اوے دستیاب ہے۔ خود آئیں، پارسل چیک کریں، نقد ادائیگی کریں اور لے جائیں۔ لوکیشن اور وقت واٹس ایپ پر پوچھیں۔',
      faq5q: 'کیا مجھے پیکنگ ویڈیو ملے گی؟',
      faq5a: 'جی ہاں۔ بھیجنے سے پہلے ہم واٹس ایپ پر پیکنگ ویڈیو بھیجتے ہیں تاکہ آپ اپنا پارسل پیک ہوتا دیکھ سکیں۔',
      faq6q: 'آرڈر کیسے کروں؟',
      faq6a: 'ابھی آرڈر کریں دبائیں، اپنا نام، موبائل نمبر، شہر اور مکمل پتہ لکھیں، پھر واٹس ایپ پر آرڈر کریں دبائیں۔ آپ کا آرڈر واٹس ایپ میں تیار کھل جائے گا۔',
      notifyMe: 'واٹس ایپ پر اطلاع دیں',
      popularSearches: 'مقبول تلاشیں', recentSearches: 'حالیہ تلاشیں',
      codProduct: 'مصنوعات', codDelivery: 'ڈیلیوری', codPay: 'ادا کریں', codOnDelivery: 'ڈیلیوری پر'
    }
  };
  var lang = 'en';
  try {
    var savedLang = localStorage.getItem('import_mart_lang');
    if (savedLang === 'ur' || savedLang === 'en') lang = savedLang;
  } catch (e) {}
  function t(key) { return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key; }

  /* category display names — internal category values stay English for filtering */
  var CATEGORY_UR = {
    'Beauty & Care': 'خوبصورتی و نگہداشت',
    'Health & Care': 'صحت و نگہداشت',
    'Electronics': 'الیکٹرانکس',
    'Home & Living': 'گھر کی اشیا',
    'Fashion': 'فیشن',
    'Tools': 'اوزار',
    'Kids': 'بچوں کی اشیا',
    'Watches': 'گھڑیاں',
    'Kitchen': 'باورچی خانہ',
    'Other': 'دیگر'
  };
  function catLabel(c) { return lang === 'ur' ? (CATEGORY_UR[c] || c) : c; }

  /* ---------- state ---------- */
  var products = [];
  var cart = loadCart();
  var currentFilter = 'all';
  var currentQty = 1;
  var currentProduct = null;
  var recentlyViewed = [];
  var sortMode = 'newest';
  var under1000 = false;
  var showSaved = false;
  var wishlist = loadIds('import_mart_wishlist_v1');
  var recentIds = loadIds('import_mart_recent_v1');
  var recentSearches = loadList('import_mart_recent_searches_v1');
  function loadIds(key) {
    try { var a = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(a) ? a.map(Number).filter(Boolean) : []; } catch (e) { return []; }
  }
  function loadList(key) {
    try { var a = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x; }) : []; } catch (e) { return []; }
  }
  function saveList(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  var DELIVERY_RS = 250;
  function codLine(subtotal) {
    return t('codProduct') + ' ' + money(subtotal) + ' + ' + t('codDelivery') + ' ' + money(DELIVERY_RS) +
      ' = ' + t('codPay') + ' ' + money(subtotal + DELIVERY_RS) + ' ' + t('codOnDelivery');
  }
  // Attractive price banner inside the product modal (product price only —
  // delivery charges are mentioned outside the product, never inside it).
  function priceBannerHTML(p) {
    if (!p.old_price || p.old_price <= p.price) return '';
    var oldNum = Number(p.old_price).toLocaleString('en-PK');
    var newNum = Number(p.price).toLocaleString('en-PK');
    var inner = (lang === 'ur')
      ? 'دوسری ویب سائٹس: <b>' + oldNum + ' روپے</b> — امپورٹ مارٹ: صرف <b>' + newNum + ' روپے!</b>'
      : 'Other websites: <b>' + money(p.old_price) + '</b> — Import Mart: only <b>' + money(p.price) + '!</b>';
    return '<p class="pm-price-banner">' + inner + '</p>';
  }
  // Complete product detail for the "Product Detail" tab in the modal:
  // full description, specifications table, highlights — all in one place.
  // Catalog fields: full_description(_ur), detailed_specs(_ur) rows of
  // label:value (string "Label: Value", {label, value} or [label, value]);
  // falls back to short description / existing specs until merged.
  function fullDescHTML(p) {
    var full = localField(p, 'full_description') || localField(p, 'description');
    if (!full) return '';
    return String(full).split(/\n+/).map(function (para) { return para.trim(); })
      .filter(Boolean)
      .map(function (para) { return '<p class="pm-full-p">' + esc(para) + '</p>'; }).join('');
  }
  function specRowsOf(p) {
    var rows = localList(p, 'detailed_specs');
    if (!rows.length) rows = specsOf(p);
    var out = [];
    rows.forEach(function (r) {
      var label = '', value = '';
      if (typeof r === 'string') {
        var m = r.match(/^([^:：]{1,60})[:：]\s*(.+)$/);
        if (m) { label = m[1].trim(); value = m[2].trim(); } else value = r.trim();
      } else if (Array.isArray(r)) {
        label = String(r[0] || '').trim(); value = String(r[1] || '').trim();
      } else if (r && typeof r === 'object') {
        label = String(r.label || r.name || r.key || r.title || '').trim();
        value = String(r.value || r.detail || r.text || '').trim();
      }
      if (label || value) out.push({ label: label, value: value });
    });
    return out;
  }
  function specsTableHTML(p) {
    var rows = specRowsOf(p);
    if (!rows.length) return '';
    return '<h3 class="pm-section-title pm-detail-title">' + esc(t('specifications')) + '</h3>' +
      '<div class="pm-spec-wrap"><table class="pm-spec-table"><tbody>' +
      rows.map(function (r) {
        return r.label
          ? '<tr><th scope="row">' + esc(r.label) + '</th><td>' + esc(r.value) + '</td></tr>'
          : '<tr><td colspan="2">' + esc(r.value) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function detailPanelHTML(p) {
    var descHTML = fullDescHTML(p);
    var highlights = localList(p, 'highlights');
    var inner = descHTML + specsTableHTML(p) +
      (highlights.length
        ? '<h3 class="pm-section-title pm-detail-title">' + esc(t('whyLove')) + '</h3>' +
          '<ul class="pm-highlights pm-detail-highlights">' +
          highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>'
        : '');
    if (!inner) return '';
    return '<div class="pm-detail">' +
      '<button type="button" class="pm-detail-btn" id="pmDetailBtn" aria-expanded="false" aria-controls="pmDetailPanel">' +
      '<span class="pm-detail-btn-text"><span class="pm-detail-btn-label">' + esc(t('productDetail')) + '</span>' +
      '<span class="pm-detail-btn-hint" id="pmDetailHint">' + esc(t('detailHint')) + '</span></span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<div class="pm-detail-panel" id="pmDetailPanel"><div class="pm-detail-in">' +
      '<div class="pm-full">' + inner + '</div></div></div></div>';
  }
  function productLink(p) { return 'https://import-mart-store.onrender.com/?product=' + p.id; }
  function shareHref(p) {
    return 'https://wa.me/?text=' + encodeURIComponent(p.name + ' — ' + money(p.price) + ' | Import Mart\n' + productLink(p));
  }
  function isSaved(id) { return wishlist.indexOf(id) !== -1; }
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
    if (p.category) fallback.push(catLabel(p.category));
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
      renderSort();
      renderGrid();
      renderRecentRail();
    }
    renderSavedCounts();
    renderSearchChips();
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
  var HEART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20.7C6.4 17 3 13.6 3 9.9 3 7.2 5 5 7.6 5c1.7 0 3.4 1 4.4 2.4C13 6 14.7 5 16.4 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7.1-9 10.8Z"/></svg>';
  var SHARE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="m8.4 10.8 6.7-4M8.4 13.2l6.7 4"/></svg>';
  function overlayButtons(p) {
    var saved = isSaved(p.id);
    return '<div class="p-overlay">' +
      '<button type="button" class="p-icon-btn p-heart' + (saved ? ' on' : '') + '" data-save="' + p.id + '" aria-label="' + esc(t('saveItem')) + '" aria-pressed="' + saved + '">' + HEART_SVG + '</button>' +
      '<a class="p-icon-btn p-share" data-share="' + p.id + '" href="' + esc(shareHref(p)) + '" target="_blank" rel="noopener" aria-label="' + esc(t('share')) + '">' + SHARE_SVG + '</a></div>';
  }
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
        overlayButtons(p) +
      '</div>' +
      '<div class="product-body"><h3>' + esc(p.name) + '</h3>' +
        (tagline ? '<p class="p-tagline">' + esc(tagline) + '</p>' : '') +
        (keySpec ? '<p class="p-key-spec">' + esc(keySpec) + '</p>' : '') +
        '<div class="p-price-row"><div class="p-price-col">' +
          (p.old_price && p.old_price > p.price ? '<span class="p-old">' + money(p.old_price) + '</span>' : '') +
          '<span class="p-now">' + money(p.price) + '</span></div>' +
          '<button type="button" class="p-cart-btn" data-add="' + p.id + '" aria-label="' + esc(t('addToCart')) + '"' + (soldOut ? ' disabled' : '') + '>' + CART_SVG + '</button>' +
        '</div>' +
        (soldOut
          ? '<a class="p-order-btn p-notify-btn" data-notify="' + p.id + '" href="' + esc(waLink('Assalam-o-Alaikum! Ye product dobara aaye to mujhe bata dein: ' + p.name + ' (' + productLink(p) + ')')) + '" target="_blank" rel="noopener">' + esc(t('notifyMe')) + '</a>'
          : '<button type="button" class="p-order-btn" data-order="' + p.id + '">' + esc(t('orderNow')) + '</button>') +
      '</div></article>';
  }

  /* ---------- grid + category chips ---------- */
  function visibleProducts() {
    var list = products.slice();
    if (showSaved) list = list.filter(function (p) { return isSaved(p.id); });
    if (currentFilter !== 'all') list = list.filter(function (p) { return (p.category || '') === currentFilter; });
    if (under1000) list = list.filter(function (p) { return p.price < 1000; });
    if (sortMode === 'low') list.sort(function (a, b) { return a.price - b.price; });
    else if (sortMode === 'high') list.sort(function (a, b) { return b.price - a.price; });
    else if (sortMode === 'discount') list.sort(function (a, b) { return discountOf(b) - discountOf(a); });
    return list;
  }
  function renderSort() {
    var row = $('sortRow');
    if (!row) return;
    var chips = [
      ['newest', t('sortNewest')], ['under', t('sortUnder')],
      ['low', t('sortLow')], ['high', t('sortHigh')], ['discount', t('sortDiscount')]
    ];
    row.innerHTML = chips.map(function (c) {
      var active = c[0] === 'under' ? under1000 : (sortMode === c[0] && !(c[0] === 'newest' && under1000));
      return '<button type="button" class="sort-chip' + (active ? ' active' : '') + '" data-sort="' + c[0] + '" aria-pressed="' + active + '">' + esc(c[1]) + '</button>';
    }).join('');
    row.querySelectorAll('[data-sort]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var mode = chip.getAttribute('data-sort');
        if (mode === 'under') under1000 = !under1000;
        else if (mode === 'newest') { sortMode = 'newest'; under1000 = false; }
        else sortMode = (sortMode === mode) ? 'newest' : mode;
        renderSort();
        renderGrid();
      });
    });
  }
  function renderSavedCounts() {
    ['savedCount', 'savedCountNav'].forEach(function (id) {
      var el = $(id);
      if (el) { el.textContent = wishlist.length; el.classList.toggle('show', wishlist.length > 0); }
    });
    var bar = $('savedBar');
    if (bar) {
      var hasSavedInStock = products.some(function (p) { return isSaved(p.id) && p.in_stock; });
      bar.style.display = (showSaved && hasSavedInStock) ? '' : 'none';
      var btn = $('orderSavedBtn');
      if (btn) btn.textContent = t('orderSaved');
    }
    var head = $('shopHeadTitle');
    if (head) head.innerHTML = showSaved
      ? esc(t('savedTitle'))
      : esc(t('allProducts')) + ' <span class="grad">' + esc(t('productsWord')) + '</span>';
  }
  function toggleSaved(id) {
    var idx = wishlist.indexOf(id);
    if (idx === -1) { wishlist.push(id); showToast(t('savedToast')); }
    else { wishlist.splice(idx, 1); showToast(t('removedToast')); }
    saveList('import_mart_wishlist_v1', wishlist);
    document.querySelectorAll('[data-save="' + id + '"]').forEach(function (btn) {
      var on = isSaved(id);
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderSavedCounts();
    if (showSaved) renderGrid();
  }
  function setSavedView(on) {
    showSaved = on;
    document.querySelectorAll('.bottom-nav .on').forEach(function (x) { x.classList.remove('on'); });
    var nav = $('openSavedNav');
    if (nav && on) nav.classList.add('on');
    renderSavedCounts();
    renderGrid();
    document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
  }
  function renderRecentRail() {
    var rail = $('recentRail'), track = $('recentTrack');
    if (!rail || !track) return;
    var items = recentIds.map(productById).filter(Boolean).slice(0, 10);
    rail.style.display = items.length ? '' : 'none';
    if (!items.length) { track.innerHTML = ''; return; }
    $('recentTitle').textContent = t('recentlyViewed');
    track.innerHTML = items.map(function (p) {
      return '<button type="button" class="recent-card" data-recent="' + p.id + '">' +
        '<img src="' + esc(imagesOf(p)[0]) + '" alt="" loading="lazy" decoding="async" />' +
        '<span class="recent-name">' + esc(p.name) + '</span>' +
        '<span class="recent-price">' + money(p.price) + '</span></button>';
    }).join('');
    track.querySelectorAll('[data-recent]').forEach(function (btn) {
      btn.addEventListener('click', function () { openProduct(Number(btn.getAttribute('data-recent'))); });
    });
  }
  function shopSubtitle(count) {
    var parts = [];
    if (showSaved) parts.push(t('subSaved'));
    if (under1000) parts.push(t('subUnder'));
    if (currentFilter !== 'all') parts.push(catLabel(currentFilter));
    if (sortMode === 'low') parts.push(t('subLow'));
    else if (sortMode === 'high') parts.push(t('subHigh'));
    else if (sortMode === 'discount') parts.push(t('subDiscount'));
    else if (!under1000 && !showSaved) parts.push(t('newestFirst'));
    var word = count === 1 ? t('productWord') : t('navProducts').toLowerCase();
    return count + ' ' + word + (parts.length ? ' • ' + parts.join(' • ') : '');
  }
  function renderGrid() {
    var list = visibleProducts(); // catalog order = newest first
    $('allGrid').innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<p class="empty-note">' + esc(showSaved ? t('savedEmpty') : t('noProducts')) + '</p>';
    renderSavedCounts();
    $('shopEmpty').style.display = 'none';
    $('shopCount').textContent = shopSubtitle(list.length);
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
        esc(catLabel(c)) + ' <span class="n">(' + counts[c] + ')</span></button>';
    }).join('');
    $('catGrid').innerHTML = html;
    $('catGrid').querySelectorAll('.cat-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        showSaved = false;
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
    recentIds = [p.id].concat(recentIds.filter(function (x) { return x !== p.id; })).slice(0, 10);
    saveList('import_mart_recent_v1', recentIds);
    renderRecentRail();
    try { history.replaceState(null, '', location.pathname + '?product=' + p.id); } catch (e) {}
    var related = products.filter(function (x) { return x.id !== p.id && x.in_stock; }).slice(0, 4);
    var off = discountOf(p);
    // No delivery-charge line inside the product (owner's word 17 Dec):
    // delivery is mentioned once outside — cart, FAQ, takeaway.
    var features = [t('feat1'), t('feat2'), t('feat3'),
      t('feat4') + ' — ' + (p.lot_tag || 'Imported Lot') + '.'];
    var actions = p.in_stock
      ? '<div class="pm-actions">' +
        '<button class="btn btn-green" type="button" id="pmOrder">' + esc(t('orderNow')) + '</button>' +
        '<button class="btn btn-black" type="button" id="pmAdd">' + esc(t('addToCart')) + '</button></div>'
      : '<div class="pm-actions"><a class="btn btn-green" data-notify="' + p.id + '" href="' + esc(waLink('Assalam-o-Alaikum! Ye product dobara aaye to mujhe bata dein: ' + p.name + ' (' + productLink(p) + ')')) + '" target="_blank" rel="noopener">' + esc(t('notifyMe')) + '</a></div>';
    var tagline = localField(p, 'tagline');
    // All detail (full description, specifications, highlights) lives in
    // ONE Product Detail tab directly under the price banner.
    var detailHTML = detailPanelHTML(p);
    $('productModalCard').innerHTML =
      '<button class="close-x pm-close" type="button" data-close="product" aria-label="Close">×</button>' +
      '<div class="pm-grid"><div class="pm-img">' + sliderHTML(p, true) +
        (off && p.in_stock ? '<span class="p-badge">-' + off + '% OFF</span>' : '') + '</div>' +
      '<div class="pm-body"><a class="crumb" href="#shop" data-close="product">Import Mart</a>' +
      '<h2>' + esc(p.name) + '</h2>' +
      (tagline ? '<p class="pm-tagline">' + esc(tagline) + '</p>' : '') +
      '<div class="pm-price"><span class="now">' + money(p.price) + '</span>' +
        (p.old_price && p.old_price > p.price ? '<span class="old">' + money(p.old_price) + '</span><span class="off">' + esc(t('save')) + ' ' + money(p.old_price - p.price) + '</span>' : '') + '</div>' +
      priceBannerHTML(p) +
      detailHTML +
      '<div class="pm-share-row">' +
        '<button type="button" class="pm-mini-btn p-heart' + (isSaved(p.id) ? ' on' : '') + '" data-save="' + p.id + '" aria-pressed="' + isSaved(p.id) + '">' + HEART_SVG + '<span>' + esc(t('saveItem')) + '</span></button>' +
        '<a class="pm-mini-btn" data-share="' + p.id + '" href="' + esc(shareHref(p)) + '" target="_blank" rel="noopener">' + SHARE_SVG + '<span>' + esc(t('share')) + '</span></a></div>' +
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
    function syncQty() {
      qtyNum.textContent = currentQty;
    }
    if (minus) minus.addEventListener('click', function () { if (currentQty > 1) { currentQty -= 1; syncQty(); } });
    if (plus) plus.addEventListener('click', function () { currentQty += 1; syncQty(); });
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
    // "Product Detail" tab — starts collapsed on every product open
    // (the modal body is rebuilt each time), tap expands/collapses.
    var detailBtn = $('pmDetailBtn');
    if (detailBtn) detailBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      var panel = $('pmDetailPanel');
      var open = panel.classList.toggle('open');
      detailBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var hint = $('pmDetailHint');
      if (hint) hint.textContent = open ? t('detailHideHint') : t('detailHint');
      if (open) {
        // Bring the tab to the top of the modal so the detail is in view.
        setTimeout(function () {
          detailBtn.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    });
  }

  /* one delegated click handler for cards + modal close.
     Order/Add buttons first, then swipe suppression, then card open. */
  document.addEventListener('click', function (event) {
    var saveBtn = event.target.closest('[data-save]');
    if (saveBtn) {
      event.stopPropagation();
      toggleSaved(Number(saveBtn.getAttribute('data-save')));
      return;
    }
    var shareBtn = event.target.closest('[data-share]');
    if (shareBtn) {
      event.stopPropagation();
      var sp = productById(Number(shareBtn.getAttribute('data-share')));
      if (sp && navigator.share) {
        event.preventDefault();
        navigator.share({ title: sp.name + ' — Import Mart', text: sp.name + ' — ' + money(sp.price), url: productLink(sp) }).catch(function () {});
      } else if (sp && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(productLink(sp)).then(function () { showToast(t('linkCopied')); }).catch(function () {});
      }
      track('share_click', sp || {});
      return;
    }
    if (event.target.closest('[data-notify]')) { event.stopPropagation(); return; }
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
    var codEl = $('cartCodLine');
    if (codEl) codEl.textContent = cart.length ? codLine(cartTotal()) : '';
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
  function closeModal(id) {
    $(id).classList.remove('open');
    if (id === 'productModal') {
      try {
        if (new URLSearchParams(location.search).has('product')) history.replaceState(null, '', location.pathname);
      } catch (e) {}
    }
    syncLock();
  }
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
  var POPULAR_SEARCHES = [
    { q: 'trimmer', en: 'Trimmer', ur: 'ٹرمر' },
    { q: 'watch', en: 'Watch', ur: 'گھڑی' },
    { q: '__under1000', en: 'Under 1000', ur: '1000 سے کم' },
    { q: 'laptop', en: 'Laptop', ur: 'لیپ ٹاپ' },
    { q: 'spray', en: 'Spray', ur: 'اسپرے' }
  ];
  function renderSearchChips() {
    var box = $('searchChips');
    if (!box) return;
    var html = '<div class="suggest-label">' + esc(t('popularSearches')) + '</div><div class="search-chip-row">' +
      POPULAR_SEARCHES.map(function (c) {
        return '<button type="button" class="search-chip" data-search-chip="' + esc(c.q) + '">' + esc(lang === 'ur' ? c.ur : c.en) + '</button>';
      }).join('') + '</div>';
    if (recentSearches.length) {
      html += '<div class="suggest-label">' + esc(t('recentSearches')) + '</div><div class="search-chip-row">' +
        recentSearches.slice(0, 6).map(function (q) {
          return '<button type="button" class="search-chip recent" data-search-chip="' + esc(q) + '">' + esc(q) + '</button>';
        }).join('') + '</div>';
    }
    box.innerHTML = html;
    box.querySelectorAll('[data-search-chip]').forEach(function (chip) {
      chip.addEventListener('click', function () { runSearchChip(chip.getAttribute('data-search-chip')); });
    });
  }
  function rememberSearch(q) {
    q = (q || '').trim();
    if (!q || q === '__under1000') return;
    recentSearches = [q].concat(recentSearches.filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); })).slice(0, 6);
    saveList('import_mart_recent_searches_v1', recentSearches);
    renderSearchChips();
  }
  function runSearchChip(q) {
    if (q === '__under1000') {
      under1000 = true;
      showSaved = false;
      renderSort();
      renderGrid();
      closeModal('searchModal');
      document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    $('searchInput').value = q;
    rememberSearch(q);
    renderSearch(q);
  }
  function openSearch() {
    renderSearchChips();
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
  $('searchInput').addEventListener('keydown', function (event) {
    if (event.key === 'Enter') rememberSearch(this.value);
  });
  $('searchResults').addEventListener('click', function (event) {
    var row = event.target.closest('.suggest-row');
    if (!row) return;
    rememberSearch($('searchInput').value);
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
  ['openSavedNav', 'openSavedTop'].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener('click', function (event) { event.preventDefault(); setSavedView(true); });
  });
  var orderSavedBtn = $('orderSavedBtn');
  if (orderSavedBtn) orderSavedBtn.addEventListener('click', function () {
    products.forEach(function (p) { if (isSaved(p.id) && p.in_stock) addToCart(p, 1, true); });
    openCart();
  });
  document.querySelectorAll('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.parentElement;
      var open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var panel = item.querySelector('.faq-a');
      if (panel) panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    });
  });
  /* bottom nav active state follows the tap */
  ['navHome', 'navCats'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('click', function () {
      document.querySelectorAll('.bottom-nav .on').forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
      if (id === 'navHome' && showSaved) { showSaved = false; renderSavedCounts(); renderGrid(); }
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
      renderSort();
      renderGrid();
      renderRecentRail();
      renderSavedCounts();
      try {
        var deepId = Number(new URLSearchParams(location.search).get('product'));
        if (deepId && productById(deepId)) openProduct(deepId);
      } catch (e) {}
    })
    .catch(function () {
      $('allGrid').innerHTML = '<p class="empty-note">' + esc(t('loadFail')) + '</p>';
    });
  renderCart();
})();
