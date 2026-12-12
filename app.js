const $ = (selector) => document.querySelector(selector);

// السلة: بنحفظ لكل منتج بياناته وكميته
let cart = {};
try { cart = JSON.parse(localStorage.getItem('techstore')) || {}; } catch (e) {}
function save() {
  try { localStorage.setItem('techstore', JSON.stringify(cart)); } catch (e) {}
  render();
}

function render() {
  const all = Object.entries(cart);
  $('#count').textContent = all.reduce((sum, [, p]) => sum + p.qty, 0);
  const list = $('#items');
  if (!list) return;
  list.innerHTML = '';
  all.forEach(([id, p]) => {
    const li = document.createElement('li');
    li.innerHTML = '<img alt=""><span></span><button>+</button><b></b><button>−</button>';
    li.querySelector('img').src = p.img;
    li.querySelector('span').textContent = p.name + ' — ' + p.price.toLocaleString('en') + ' ج.م';
    li.querySelector('b').textContent = p.qty;
    const [plus, minus] = li.querySelectorAll('button');
    plus.onclick = () => { p.qty++; save(); };
    minus.onclick = () => { if (--p.qty === 0) delete cart[id]; save(); };
    list.append(li);
  });
  if (!all.length) list.innerHTML = '<li>السلة فاضية</li>';
  $('#total').textContent = all.reduce((sum, [, p]) => sum + p.qty * p.price, 0).toLocaleString('en');
  $('#checkout').hidden = !all.length;
  $('#summary').hidden = true;
}

// المفضلة
let favs = [];
try { favs = JSON.parse(localStorage.getItem('techstore-favs')) || []; } catch (e) {}

function addToCart(p) {
  cart[p.id] = cart[p.id] || { name: p.name, price: p.price, img: p.img, qty: 0 };
  cart[p.id].qty++;
  save();
}

// أزرار السلة والمفضلة لأي منتج
function connect(box, p) {
  const add = box.querySelector('.add');
  const fav = box.querySelector('.fav');
  const paint = () => {
    const on = favs.includes(p.id);
    fav.textContent = on ? '♥' : '♡';
    fav.classList.toggle('on', on);
  };
  add.onclick = () => {
    addToCart(p);
    add.textContent = 'تمت الإضافة ✓';
    setTimeout(() => (add.textContent = 'أضف للسلة'), 1000);
  };
  fav.onclick = () => {
    favs = favs.includes(p.id) ? favs.filter((id) => id !== p.id) : [...favs, p.id];
    try { localStorage.setItem('techstore-favs', JSON.stringify(favs)); } catch (e) {}
    paint();
    if ($('#favorites')) showFavorites();
  };
  paint();
}

function makeCard(p) {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `
    <button class="fav" aria-label="المفضلة"></button>
    <a href="product.html?id=${p.id}"><img src="${p.img}" alt="${p.name}" loading="lazy"><h3>${p.name}</h3></a>
    <p class="price">${p.price.toLocaleString('en')} ج.م</p>
    <button class="add">أضف للسلة</button>`;
  connect(card, p);
  return card;
}

// صفحة المنتجات: بحث وأقسام وسعر وترتيب
const grid = $('#products');
if (grid) {
  const params = new URLSearchParams(location.search);
  const search = $('#search');
  let filter = params.get('cat') || 'all';
  search.value = params.get('q') || '';
  const clean = (t) => t.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').trim();

  function show() {
    const min = Number($('#min').value) || 0;
    const max = Number($('#max').value) || Infinity;
    const result = PRODUCTS.filter((p) =>
      (filter === 'all' || p.cat === filter) &&
      clean(p.name).includes(clean(search.value)) &&
      p.price >= min && p.price <= max);
    const order = $('#sort').value;
    if (order) result.sort((a, b) => (order === 'asc' ? a.price - b.price : b.price - a.price));
    grid.replaceChildren(...result.map(makeCard));
    $('#empty').hidden = result.length > 0;
    document.querySelectorAll('[data-filter]').forEach((button) =>
      button.classList.toggle('active', button.dataset.filter === filter));
  }

  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.onclick = () => { filter = button.dataset.filter; show(); };
  });
  search.oninput = show;
  $('#min').oninput = show;
  $('#max').oninput = show;
  $('#sort').onchange = show;
  show();
}

// صفحة المنتج
const view = $('#product');
if (view) {
  const id = new URLSearchParams(location.search).get('id');
  const p = PRODUCTS.find((item) => item.id === id) || PRODUCTS[0];
  const names = { phone: 'موبايلات', computer: 'لابتوب وكمبيوتر', audio: 'سماعات', camera: 'كاميرات', tv: 'شاشات', home: 'أجهزة منزلية' };
  view.innerHTML = `
    <img src="${p.img}" alt="${p.name}">
    <div>
      <h1>${p.name}</h1>
      <p class="price">${p.price.toLocaleString('en')} ج.م</p>
      <p>${p.desc || 'منتج من قسم ' + names[p.cat] + ' في TechStore. (وصف تجريبي)'}</p>
      <p>القسم: <a href="products.html?cat=${p.cat}">${names[p.cat]}</a></p>
      <p>كود المنتج: TS-${p.id}</p>
      <button class="add">أضف للسلة</button>
      <button class="fav" aria-label="المفضلة"></button>
    </div>`;
  connect(view, p);
  document.title = p.name + ' | TechStore';
  $('#related').replaceChildren(...PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4).map(makeCard));
}

function showFavorites() {
  const list = PRODUCTS.filter((p) => favs.includes(p.id));
  $('#favorites').replaceChildren(...list.map(makeCard));
  $('#empty').hidden = list.length > 0;
}
if ($('#favorites')) showFavorites();

if ($('#clear')) $('#clear').onclick = () => { cart = {}; save(); };

if ($('#checkout')) {
  const form = $('#checkout');
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const items = Object.values(cart).map((p) => p.name + ' × ' + p.qty);
    $('#details').textContent = [...items, 'الإجمالي: ' + $('#total').textContent + ' ج.م',
      data.get('name') + ' - ' + data.get('phone'), data.get('address'), data.get('pay')].join('\n');
    form.hidden = true;
    $('#summary').hidden = false;
  };
  $('#edit').onclick = () => { $('#summary').hidden = true; form.hidden = false; };
  $('#confirm').onclick = () => {
    cart = {};
    save();
    form.reset();
    $('#summary').hidden = true;
    $('#done').hidden = false;
  };
}

if ($('#login')) {
  $('#login').onsubmit = (e) => {
    e.preventDefault(); // تجريبي: مفيش بيانات بتتحفظ
    location.href = 'products.html';
  };
}

const slides = document.querySelectorAll('.slide');
if (slides.length) {
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove('active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('active');
  }, 4000);
}

render();

// الوضع الفاتح والغامق
let light = false;
try { light = localStorage.getItem('techstore-light') === '1'; } catch (e) {}
function applyTheme() {
  document.body.classList.toggle('light', light);
  $('#theme').textContent = light ? '🌙' : '☀️';
}
$('#theme').onclick = () => {
  light = !light;
  try { localStorage.setItem('techstore-light', light ? '1' : '0'); } catch (e) {}
  applyTheme();
};
applyTheme();
