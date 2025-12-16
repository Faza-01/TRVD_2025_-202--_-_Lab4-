// public/script.js (ПОВНИЙ ТА КОРЕКТНИЙ КОД)

// --- Дані оголошень (2 штуки) ---
const ADS = [
  {
    id: 'ad_mebel',
    title: 'Продаж меблів',
    desc: "Комплект м'яких меблів у відмінному стані. Використовували менше року. Без плям, колір — світло-сірий.",
    price: 12000,
    img: '598e7662-b727-4a10-8794-dc04a566edc2.jpg'
  },
  {
    id: 'ad_rx590',
    title: 'Відеокарта RX 590',
    desc: 'Відеокарта AMD RX 590 8 ГБ. Для ігор та майнінгу. Працює стабільно.',
    price: 5500,
    img: 'Без назви.jpg'
  }
];

// --- Селектори ---
const menuBtn = document.getElementById('menuBtn');
const menu = document.getElementById('menu');
const content = document.getElementById('content');
const cartCountBadge = document.getElementById('cartCountBadge');
const siteTitle = document.getElementById('siteTitle');
document.getElementById('year').textContent = new Date().getFullYear();

// Управління меню
menuBtn.addEventListener('click', () => {
  menu.classList.toggle('active');
  menu.setAttribute('aria-hidden', !menu.classList.contains('active'));
});

// --- Кошик у localStorage ---
const CART_KEY = 'so_cart_v1';
function loadCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){return [];} }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartBadge(); }
function updateCartBadge(){
  const cart = loadCart();
  cartCountBadge.textContent = cart.length;
}

// --- Генеруємо рандомний номер телефону для кожного оголошення (за сесію) ---
const PHONE_MAP_KEY = 'so_phone_map_v1';
function getPhones(){
  let map = {};
  try{ map = JSON.parse(sessionStorage.getItem(PHONE_MAP_KEY)) || {}; }catch(e){ map = {}; }
  for(const ad of ADS){
    if(!map[ad.id]){
      const rnd = Math.floor(1000000 + Math.random()*8999999);
      map[ad.id] = '+38096' + String(rnd).padStart(7,'0');
    }
  }
  sessionStorage.setItem(PHONE_MAP_KEY, JSON.stringify(map));
  return map;
}
const PHONES = getPhones();

// --- Рендер сторінок (видалено 'profile', 'login', 'register' звідси) ---
const PAGES = {
  home: renderHome,
  cart: renderCart,
  settings: renderSettings,
  add: renderAdd
};

function router(){
  const hash = location.hash.replace('#','') || 'home';
  // Ігноруємо серверні маршрути (login, register, profile, users, admin)
  if(hash === 'login' || hash === 'register' || hash === 'profile' || hash === 'users' || hash === 'admin') return; 

  (PAGES[hash] || renderHome)();
  menu.classList.remove('active');
}
window.addEventListener('hashchange', router);


// ===================================================
// НОВА ЛОГІКА: ДИНАМІЧНА КНОПКА ПРОФІЛЮ 
// ===================================================

// Шукаємо посилання, яке ми виправили в index.html
const PROFILE_LINK = document.querySelector('a[href="/login"]'); 

/**
 * Перевіряє статус автентифікації через сервер і оновлює посилання "Профіль".
 */
async function updateProfileLink() {
    if (!PROFILE_LINK) return;

    try {
        const response = await fetch('/api/auth/status');
        const status = await response.json();
        
        // Видаляємо стару адмін-панель (якщо була додана)
        const existingAdminLink = document.querySelector('a[href="/users"]');
        if (existingAdminLink) existingAdminLink.remove();
        
        if (status.isLoggedIn) {
            PROFILE_LINK.href = '/profile';
            PROFILE_LINK.innerHTML = '👤 Мій Профіль';
            
            // Якщо адміністратор, додаємо посилання на адмін-панель у меню
            if (status.isAdmin) {
                const adminLink = document.createElement('a');
                adminLink.href = '/users';
                adminLink.className = 'nav-link';
                adminLink.textContent = '🛠️ Адмін-панель';
                // Вставляємо після посилання на профіль
                menu.insertBefore(adminLink, PROFILE_LINK.nextSibling);
            }
        } else {
            PROFILE_LINK.href = '/login';
            PROFILE_LINK.innerHTML = '👤 Профіль / Вхід';
        }
    } catch (error) {
        // Якщо сервер недоступний або API видає помилку, залишаємо як є
        console.error("Помилка перевірки статусу автентифікації:", error);
    }
}
// ===================================================
// КІНЕЦЬ НОВОЇ ЛОГІКИ
// ===================================================


window.addEventListener('load', () => { 
    updateCartBadge(); 
    updateProfileLink(); // ВИКЛИК НОВОЇ ФУНКЦІЇ
    router(); 
});


// --- Рендер головної з оголошеннями ---
function renderHome(){
  let html = `<h2>Головна сторінка</h2>
    <div class="ads">`;
  for(const ad of ADS){
    html += adCardHTML(ad);
  }
  html += `</div>`;
  content.innerHTML = html;
  // делегуємо кліки по кнопках додати/видалити
  content.querySelectorAll('[data-action]').forEach(btn=>{
    btn.addEventListener('click', adActionHandler);
  });
}

// --- HTML для однієї карточки оголошення ---
function adCardHTML(ad){
  const phone = PHONES[ad.id];
  const inCart = loadCart().some(i => i.id === ad.id);
  const btnHtml = inCart 
    ? `<button class="btn" disabled style="background:gray;">В кошику</button>`
    : `<button class="btn" data-action="add-to-cart" data-id="${ad.id}">Додати в кошик</button>`;
  
  return `
    <article class="ad" id="${ad.id}">
      <img src="${ad.img}" alt="${ad.title}">
      <div class="ad-body">
        <h3>${ad.title}</h3>
        <p>${escapeHtml(ad.desc)}</p>
        <div class="meta">Виклав <strong>Влад</strong> • телефон: ${phone}</div>
        <div class="price">Ціна: <span class="price-val">${ad.price}</span> грн</div>
        <div class="actions">
          ${btnHtml}
          <button class="small-btn" data-action="view" data-id="${ad.id}">Переглянути</button>
        </div>
      </div>
    </article>
  `;
}

// Перегляд одного оголошення (модальний простий -- вбудована секція)
function renderAdDetail(ad){
  const inCart = loadCart().some(i=>i.id===ad.id);
  const btnHtml = inCart 
    ? `<button class="btn" disabled style="background:gray;">В кошику</button>`
    : `<button class="btn" data-action="add-to-cart" data-id="${ad.id}">Додати в кошик</button>`;
  
  content.innerHTML = `
    <button class="small-btn" onclick="router();">← Назад</button>
    <div style="margin-top:12px">
      <div class="ad" style="align-items:flex-start;">
        <img src="${ad.img}" alt="${ad.title}" style="width:320px;height:220px;object-fit:cover;">
        <div class="ad-body">
          <h3>${ad.title}</h3>
          <p>${escapeHtml(ad.desc)}</p>
          <div class="meta">Виклав <strong>Влад</strong> • телефон: ${PHONES[ad.id]}</div>
          <div class="price">Ціна: <strong>${ad.price} грн</strong></div>
          <div style="margin-top:10px">
            ${btnHtml}
          </div>
        </div>
      </div>
    </div>
  `;
  // підключимо кнопку
  content.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click', adActionHandler));
}

// Обробник дій на оголошеннях
function adActionHandler(e){
  const btn = e.currentTarget;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  
  if(action === 'add-to-cart'){
    const cart = loadCart();
    const isNew = cart.every(i => i.id !== id);
    if(isNew) {
      const ad = ADS.find(a=>a.id===id);
      if(ad){
        cart.push({ id: ad.id, title: ad.title, price: ad.price, img: ad.img });
        saveCart(cart);
        renderHome(); 
      }
    }
  } else if(action === 'view'){
    const ad = ADS.find(a=>a.id===id);
    if(ad) renderAdDetail(ad);
  }
}

// --- Рендер кошика ---
function renderCart(){
  const cart = loadCart();
  let html = `<h2>Кошик</h2>`;
  if(cart.length === 0){
    html += `<p>Ваш кошик порожній.</p>`;
  } else {
    html += `<div class="cart-list">`;
    for(const item of cart){
      html += `
        <div class="cart-item" data-id="${item.id}">
          <img src="${item.img}" alt="${escapeHtml(item.title)}">
          <div class="info">
            <h4>${escapeHtml(item.title)}</h4>
            <p>Ціна: ${item.price} грн</p>
          </div>
          <div>
            <button class="small-btn" data-action="remove-cart" data-id="${item.id}">Видалити</button>
          </div>
        </div>
      `;
    }
    html += `</div>`;
    const total = cart.reduce((s,i)=>s+i.price,0);
    html += `<div class="cart-totals"><strong>Загалом: ${total} грн</strong></div>`;
  }
  content.innerHTML = html;
  // підключити видалення
  content.querySelectorAll('[data-action="remove-cart"]').forEach(b=>{
    b.addEventListener('click', (e)=>{
      const id = e.currentTarget.dataset.id;
      const cart = loadCart().filter(i=>i.id!==id);
      saveCart(cart);
      renderCart();
      // Після видалення з кошика, оновити головну, якщо на ній є товар
      if(location.hash.replace('#','') === 'home') renderHome();
    });
  });
}

// --- Налаштування (зміна теми) ---
function renderSettings(){
  content.innerHTML = `
    <h2>Налаштування сайту</h2>
    <p>Виберіть колір теми:</p>
    <div class="color-options">
      <div class="color-swatch" title="Червоний" style="background:#e74c3c" data-color="#e74c3c"></div>
      <div class="color-swatch" title="Синій" style="background:#007bff" data-color="#007bff"></div>
      <div class="color-swatch" title="Білий (фон)" style="background:#ffffff; border:1px solid #ddd" data-color="#ffffff"></div>
      <div class="color-swatch" title="Чорний" style="background:#111111" data-color="#000000"></div>
      <div class="color-swatch" title="Блакитний" style="background:#00bcd4" data-color="#00bcd4"></div>
    </div>
  `;
  // підключити сватчі
  content.querySelectorAll('.color-swatch').forEach(el=>{
    el.addEventListener('click', ()=> {
      const color = el.dataset.color;
      applyTheme(color);
      // зберегти вибір
      try{ localStorage.setItem('so_theme_color', color); }catch(e){}
    });
  });
  // застосувати збережену тему
  const saved = localStorage.getItem('so_theme_color');
  if(saved) applyTheme(saved);
}

// Застосувати тему 
function applyTheme(mainColor){
  const root = document.documentElement;
  root.style.setProperty('--main-color', mainColor);
  if(mainColor === '#ffffff' || mainColor.toLowerCase() === 'white'){
    root.style.setProperty('--bg-color', '#ffffff');
    root.style.setProperty('--text-color', '#000000');
    root.style.setProperty('--card-bg', '#ffffff');
    document.querySelector('.top-bar').style.background = '#ffffff';
    document.querySelector('.top-bar').style.color = '#000000';
    root.style.setProperty('--main-color', '#000000');
  } else if(mainColor === '#000000'){
    root.style.setProperty('--bg-color', '#111111');
    root.style.setProperty('--text-color', '#f5f5f5');
    root.style.setProperty('--card-bg', '#1b1b1b');
    document.querySelector('.top-bar').style.background = mainColor;
    document.querySelector('.top-bar').style.color = '#ffffff';
  } else {
    root.style.setProperty('--bg-color', '#f9f9f9');
    root.style.setProperty('--text-color', '#222222');
    root.style.setProperty('--card-bg', '#ffffff');
    document.querySelector('.top-bar').style.background = mainColor;
    document.querySelector('.top-bar').style.color = '#ffffff';
  }
  document.getElementById('siteTitle').style.color = getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim();
}

// --- Сторінка додати (простий шаблон) ---
function renderAdd(){
  content.innerHTML = `
    <h2>Опублікувати товар</h2>
    <form id="addForm">
      <label>Назва товару:</label>
      <input name="title" required placeholder="Наприклад: Ноутбук">
      <label>Опис:</label>
      <textarea name="desc" required placeholder="Опис товару..."></textarea>
      <label>Ціна (грн):</label>
      <input name="price" type="number" min="0" required>
      <label>Фото (URL):</label>
      <input name="imgFile" type="file" id="imgUpload" style="display:none;">
      <button type="button" class="btn" onclick="document.getElementById('imgUpload').click();" style="width:100%; margin-bottom:10px;">
        🖼️ Додати фото
      </button>
      
      <button class="btn" type="submit">Опублікувати</button>
    </form>
  `;
  document.getElementById('addForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const newAd = {
      id: 'ad_' + Date.now(),
      title: fd.get('title'),
      desc: fd.get('desc'),
      price: Number(fd.get('price')) || 0,
      img: 'https://picsum.photos/seed/' + Math.floor(Math.random()*9999) + '/800/600'
    };
    ADS.unshift(newAd);
    const map = JSON.parse(sessionStorage.getItem('so_phone_map_v1') || '{}');
    map[newAd.id] = '+38096' + String(Math.floor(1000000 + Math.random()*8999999));
    sessionStorage.setItem('so_phone_map_v1', JSON.stringify(map));
    location.hash = '#home';
    renderHome();
    alert('Оголошення опубліковано (локально).');
  });
}

// --- Утиліти ---
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c]) ); }

// Ініціалізація: застосувати збережену тему якщо є
const savedTheme = localStorage.getItem('so_theme_color');
if(savedTheme) applyTheme(savedTheme);

// Перший рендер маршруту
router();