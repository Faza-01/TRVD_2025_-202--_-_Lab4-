// public/script.js (ПОВНА ВЕРСІЯ: СТАРИЙ ДИЗАЙН + НОВЕ API)

// --- Глобальна змінна для товарів (тепер заповнюється з бази) ---
let ADS = []; 

// --- Селектори ---
const menuBtn = document.getElementById('menuBtn');
const menu = document.getElementById('menu');
const content = document.getElementById('content');
const cartCountBadge = document.getElementById('cartCountBadge');
const siteTitle = document.getElementById('siteTitle');

// Встановлюємо рік у футері
const yearElem = document.getElementById('year');
if(yearElem) yearElem.textContent = new Date().getFullYear();

// Управління меню (мобільним)
if(menuBtn) {
    menuBtn.addEventListener('click', () => {
        menu.classList.toggle('active');
        menu.setAttribute('aria-hidden', !menu.classList.contains('active'));
    });
}

// ===================================================
// 1. ЛОГІКА API (ЗАВАНТАЖЕННЯ ДАНИХ)
// ===================================================

async function loadProductsFromAPI() {
    try {
        console.log("🔄 Завантажую товари з сервера...");
        const response = await fetch('/api/products');
        
        if (!response.ok) throw new Error('Помилка сервера');
        
        const data = await response.json();
        
        // Перетворюємо дані з формату MongoDB у формат вашого старого сайту
        ADS = data.map(item => ({
            id: item._id,           // MongoDB ID
            title: item.title,
            desc: item.description, // У базі description, у вас було desc
            price: item.price,
            // Якщо картинки немає, ставимо заглушку
            img: 'https://via.placeholder.com/300x200?text=No+Image', 
            author: item.author ? item.author.username : 'Невідомо'
        }));

        console.log("✅ Товари завантажено:", ADS.length);
        
        // Якщо ми зараз на головній - оновити її
        if (!location.hash || location.hash === '#home') {
            renderHome();
        }
    } catch (err) {
        console.error("❌ Не вдалося отримати товари:", err);
        ADS = []; // Якщо помилка, список порожній
    }
}


// ===================================================
// 2. КОШИК (Зберігаємо логіку localStorage)
// ===================================================
const CART_KEY = 'so_cart_v1';
function loadCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){return [];} }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartBadge(); }

function updateCartBadge(){
  const cart = loadCart();
  if(cartCountBadge) cartCountBadge.textContent = cart.length;
}


// ===================================================
// 3. РОУТЕР (Навігація по сторінках)
// ===================================================
const PAGES = {
  home: renderHome,
  cart: renderCart,
  settings: renderSettings,
  add: renderAdd
};

function router(){
  const hash = location.hash.replace('#','') || 'home';
  
  // Ігноруємо серверні сторінки (Login/Register/Profile)
  if(['login', 'register', 'profile', 'users', 'admin'].includes(hash)) return; 

  // Викликаємо функцію рендеру для поточної сторінки
  const renderFunc = PAGES[hash] || renderHome;
  renderFunc();
  
  // Закриваємо мобільне меню після переходу
  if(menu) menu.classList.remove('active');
}

window.addEventListener('hashchange', router);


// ===================================================
// 4. ОНОВЛЕННЯ ПРОФІЛЮ (Кнопка Вхід/Профіль)
// ===================================================
async function updateProfileLink() {
    const profileLink = document.querySelector('a[href="/login"]'); 
    if (!profileLink) return;

    try {
        // Тут ми використовуємо простий трюк: якщо session існує, сервер пустить на /profile
        // Але оскільки API stateless, ми просто перевіряємо наявність кнопки "Вихід" в HTML
        // (Або залишаємо як є, бо це працює через серверні шаблони Mustache)
    } catch (error) {
        console.error(error);
    }
}


// ===================================================
// 5. РЕНДЕРИНГ СТОРІНОК
// ===================================================

// --- ГОЛОВНА СТОРІНКА ---
function renderHome(){
  if (!content) return;
  
  let html = `<h2>Головна сторінка</h2>`;
  
  if (ADS.length === 0) {
     html += `<p>Товарів поки немає або сервер не відповідає. Спробуйте додати через консоль.</p>`;
  } else {
     html += `<div class="ads" style="display:flex; flex-wrap:wrap; gap:20px; justify-content:center;">`;
     for(const ad of ADS){
        html += adCardHTML(ad);
     }
     html += `</div>`;
  }
  
  content.innerHTML = html;
  
  // Підключаємо кнопки
  content.querySelectorAll('[data-action]').forEach(btn=>{
    btn.addEventListener('click', adActionHandler);
  });
}

// Картка товару (HTML)
function adCardHTML(ad){
  const inCart = loadCart().some(i => i.id === ad.id);
  const btnHtml = inCart 
    ? `<button class="btn" disabled style="background:gray; cursor:default;">В кошику</button>`
    : `<button class="btn" style="background:#007bff; color:white;" data-action="add-to-cart" data-id="${ad.id}">Додати в кошик</button>`;
  
  return `
    <article class="ad" id="${ad.id}" style="border:1px solid #ddd; padding:15px; width:300px; border-radius:8px; background:var(--card-bg, white);">
      <img src="${ad.img}" alt="${ad.title}" style="width:100%; height:200px; object-fit:cover; border-radius:4px;">
      <div class="ad-body" style="margin-top:10px;">
        <h3 style="margin:0;">${ad.title}</h3>
        <p style="color:gray; font-size:0.9em; height:40px; overflow:hidden;">${escapeHtml(ad.desc)}</p>
        <div class="meta" style="font-size:0.8em; margin-bottom:5px;">Продавець: <strong>${ad.author}</strong></div>
        <div class="price" style="font-size:1.2em; font-weight:bold; color:green; margin-bottom:10px;">${ad.price} грн</div>
        <div class="actions" style="display:flex; gap:10px;">
          ${btnHtml}
          <button class="small-btn" data-action="view" data-id="${ad.id}" style="padding:5px 10px;">Переглянути</button>
        </div>
      </div>
    </article>
  `;
}

// Обробник кнопок (Додати в кошик / Переглянути)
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
        // Оновлюємо кнопку
        btn.textContent = "В кошику";
        btn.style.background = "gray";
        btn.disabled = true;
      }
    }
  } else if(action === 'view'){
    const ad = ADS.find(a=>a.id===id);
    if(ad) renderAdDetail(ad);
  }
}

// Детальний перегляд
function renderAdDetail(ad){
  const inCart = loadCart().some(i=>i.id===ad.id);
  const btnHtml = inCart 
    ? `<button class="btn" disabled style="background:gray;">В кошику</button>`
    : `<button class="btn" style="background:#007bff; color:white;" data-action="add-to-cart" data-id="${ad.id}">Додати в кошик</button>`;
  
  content.innerHTML = `
    <button class="small-btn" onclick="router();">← Назад</button>
    <div style="margin-top:20px; display:flex; gap:20px; flex-wrap:wrap;">
        <img src="${ad.img}" alt="${ad.title}" style="max-width:400px; width:100%; border-radius:8px;">
        <div class="ad-body" style="max-width:500px;">
          <h2>${ad.title}</h2>
          <p style="font-size:1.1em; line-height:1.6;">${escapeHtml(ad.desc)}</p>
          <div class="meta" style="margin-top:15px; color:#555;">Продавець: <strong>${ad.author}</strong></div>
          <div class="price" style="font-size:2em; color:green; margin:15px 0;"><strong>${ad.price} грн</strong></div>
          <div>${btnHtml}</div>
        </div>
    </div>
  `;
  content.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click', adActionHandler));
}

// --- КОШИК ---
function renderCart(){
  const cart = loadCart();
  let html = `<h2>🛒 Кошик</h2>`;
  
  if(cart.length === 0){
    html += `<p>Ваш кошик порожній.</p>
             <a href="#home" onclick="location.hash='home'" style="color:#007bff;">Перейти до покупок</a>`;
  } else {
    html += `<div class="cart-list" style="margin-top:20px;">`;
    for(const item of cart){
      html += `
        <div class="cart-item" style="border-bottom:1px solid #eee; padding:10px; display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:10px;">
             <img src="${item.img}" style="width:50px; height:50px; object-fit:cover; border-radius:4px;">
             <div>
                <h4 style="margin:0;">${escapeHtml(item.title)}</h4>
                <span style="color:green;">${item.price} грн</span>
             </div>
          </div>
          <button class="small-btn" data-action="remove-cart" data-id="${item.id}" style="background:#dc3545; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">Видалити</button>
        </div>
      `;
    }
    html += `</div>`;
    const total = cart.reduce((s,i)=>s+i.price,0);
    html += `<div class="cart-totals" style="margin-top:20px; font-size:1.2em; text-align:right;">
             <strong>Загалом: ${total} грн</strong>
             <br><button class="btn" style="background:green; color:white; margin-top:10px;">Оформити замовлення</button>
             </div>`;
  }
  content.innerHTML = html;
  
  content.querySelectorAll('[data-action="remove-cart"]').forEach(b=>{
    b.addEventListener('click', (e)=>{
      const id = e.currentTarget.dataset.id;
      const newCart = loadCart().filter(i=>i.id!==id);
      saveCart(newCart);
      renderCart();
    });
  });
}

// --- НАЛАШТУВАННЯ (ТЕМА) ---
function renderSettings(){
  content.innerHTML = `
    <h2>Налаштування сайту</h2>
    <p>Виберіть колір теми:</p>
    <div class="color-options" style="display:flex; gap:10px; margin-top:10px;">
      <div class="color-swatch" style="width:40px; height:40px; background:#e74c3c; cursor:pointer; border-radius:50%;" data-color="#e74c3c"></div>
      <div class="color-swatch" style="width:40px; height:40px; background:#007bff; cursor:pointer; border-radius:50%;" data-color="#007bff"></div>
      <div class="color-swatch" style="width:40px; height:40px; background:#ffffff; border:1px solid #ddd; cursor:pointer; border-radius:50%;" data-color="#ffffff"></div>
      <div class="color-swatch" style="width:40px; height:40px; background:#222; cursor:pointer; border-radius:50%;" data-color="#000000"></div>
    </div>
  `;
  
  content.querySelectorAll('.color-swatch').forEach(el=>{
    el.addEventListener('click', ()=> {
      const color = el.dataset.color;
      applyTheme(color);
      localStorage.setItem('so_theme_color', color);
    });
  });
}

function applyTheme(mainColor){
  const root = document.documentElement;
  // Логіка зміни змінних CSS (спрощена)
  if(mainColor === '#ffffff'){
      document.body.style.background = '#f4f4f9';
      document.body.style.color = '#333';
  } else if(mainColor === '#000000'){
      document.body.style.background = '#222';
      document.body.style.color = '#fff';
  } else {
      document.body.style.background = '#f4f4f9';
      // Можна змінювати колір кнопок і хедера
      document.querySelectorAll('.btn, header').forEach(el => {
          el.style.background = mainColor;
          if(el.tagName === 'HEADER') el.style.color = 'white';
      });
  }
}

// --- ДОДАТИ ТОВАР (Візуальна частина) ---
function renderAdd(){
  content.innerHTML = `
    <h2>Опублікувати товар</h2>
    <div style="background:white; padding:20px; border-radius:8px; border:1px solid #ddd; max-width:500px;">
        <p style="color:#666; font-size:0.9em; margin-bottom:15px;">
            ⚠️ Увага: Для публікації ви маєте бути авторизовані через API. 
            <br>Для Лабораторної №4 краще додавати товари через Консоль або Postman.
        </p>
        <form id="addForm">
        <label style="display:block; margin-bottom:5px;">Назва товару:</label>
        <input name="title" required style="width:100%; padding:8px; margin-bottom:10px;">
        
        <label style="display:block; margin-bottom:5px;">Опис:</label>
        <textarea name="description" required style="width:100%; padding:8px; margin-bottom:10px;"></textarea>
        
        <label style="display:block; margin-bottom:5px;">Ціна (грн):</label>
        <input name="price" type="number" min="0" required style="width:100%; padding:8px; margin-bottom:10px;">
        
        <button class="btn" type="submit" style="width:100%; background:#28a745; color:white; padding:10px; border:none; cursor:pointer;">Опублікувати</button>
        </form>
    </div>
  `;
  
  document.getElementById('addForm').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
        title: fd.get('title'),
        description: fd.get('description'),
        price: Number(fd.get('price'))
    };
    
    // Тут ми намагаємося відправити дані на сервер
    // Примітка: Це спрацює тільки якщо у вас є токен. 
    // Для простоти, ми просто показуємо alert.
    alert('Спроба відправки... (Якщо не спрацює - використовуйте консоль)');
    
    try {
        // Спроба відправити (без токена може не пройти, якщо API захищено)
        const res = await fetch('/api/products', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(data)
        });
        if(res.ok){
            alert('Товар успішно додано!');
            location.hash = '#home';
            loadProductsFromAPI(); // Оновити список
        } else {
            alert('Помилка: ' + res.status + ' (Потрібна авторизація API)');
        }
    } catch(err) {
        console.error(err);
    }
  });
}

// --- Утиліти ---
function escapeHtml(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// --- ІНІЦІАЛІЗАЦІЯ ---
window.addEventListener('load', () => { 
    // 1. Застосувати тему
    const savedTheme = localStorage.getItem('so_theme_color');
    if(savedTheme) applyTheme(savedTheme);
    
    // 2. Оновити бейдж кошика
    updateCartBadge();
    
    // 3. Завантажити товари з БАЗИ ДАНИХ!
    loadProductsFromAPI();
    
    // 4. Запустити роутер
    router(); 
});