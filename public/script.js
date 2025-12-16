// public/script.js (ФІНАЛ: СІТКА ПО 3 В РЯД)

let ADS = []; 

// --- Селектори ---
const menuBtn = document.getElementById('menuBtn');
const menu = document.getElementById('menu');
const content = document.getElementById('content');
const cartCountBadge = document.getElementById('cartCountBadge');
const siteTitle = document.getElementById('siteTitle');

const yearElem = document.getElementById('year');
if(yearElem) yearElem.textContent = new Date().getFullYear();

if(menuBtn) {
    menuBtn.addEventListener('click', () => {
        menu.classList.toggle('active');
        menu.setAttribute('aria-hidden', !menu.classList.contains('active'));
    });
}

// 1. ЗАВАНТАЖЕННЯ ДАНИХ
async function loadProductsFromAPI() {
    try {
        console.log("🔄 Завантажую товари з сервера...");
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Помилка сервера');
        const data = await response.json();
        
        ADS = data.map(item => ({
            id: item._id,
            title: item.title,
            desc: item.description, 
            price: item.price,
            img: 'https://placehold.co/600x400/png?text=Товар', 
            author: item.author ? item.author.username : 'Невідомо'
        }));

        console.log("✅ Товари завантажено:", ADS.length);
        if (!location.hash || location.hash === '#home') renderHome();
    } catch (err) {
        console.error("❌ Не вдалося отримати товари:", err);
        ADS = []; 
    }
}

// 2. КОШИК
const CART_KEY = 'so_cart_v1';
function loadCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){return [];} }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartBadge(); }

function updateCartBadge(){
  const cart = loadCart();
  if(cartCountBadge) cartCountBadge.textContent = cart.length;
}

// 3. РОУТЕР
const PAGES = { home: renderHome, cart: renderCart, settings: renderSettings, add: renderAdd };

function router(){
  const hash = location.hash.replace('#','') || 'home';
  if(['login', 'register', 'profile', 'users', 'admin'].includes(hash)) return; 
  (PAGES[hash] || renderHome)();
  if(menu) menu.classList.remove('active');
}
window.addEventListener('hashchange', router);

// 4. ВІДОБРАЖЕННЯ (РЕНДЕРИНГ)

function renderHome(){
  if (!content) return;
  
  let html = `<h2>Головна сторінка</h2>`;
  
  if (ADS.length === 0) {
     html += `<p>Товарів поки немає. Спробуйте додати!</p>`;
  } else {
     // 🔥 ТУТ ЗМІНИ: Grid замість Flexbox 🔥
     // grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)) --> Це магія, яка робить 3 в ряд
     html += `<div class="ads" style="
        display: grid; 
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); 
        gap: 20px; 
        padding-bottom: 50px;
     ">`;
     
     for(const ad of ADS){
        html += adCardHTML(ad);
     }
     html += `</div>`;
  }
  
  content.innerHTML = html;
  content.querySelectorAll('[data-action]').forEach(btn=>btn.addEventListener('click', adActionHandler));
}

function adCardHTML(ad){
  const inCart = loadCart().some(i => i.id === ad.id);
  const btnHtml = inCart 
    ? `<button class="btn" disabled style="background:gray; cursor:default; width:100%;">В кошику</button>`
    : `<button class="btn" style="background:#007bff; color:white; width:100%;" data-action="add-to-cart" data-id="${ad.id}">Додати в кошик</button>`;
  
  // 🔥 ТУТ ЗМІНИ: width: 100% замість 300px, щоб заповнити клітинку сітки 🔥
  return `
    <article class="ad" id="${ad.id}" style="
        display: flex; 
        flex-direction: column; 
        width: 100%; 
        border: 1px solid #ddd; 
        border-radius: 8px; 
        background: var(--card-bg, white);
        overflow: hidden;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    ">
      <div style="width: 100%; height: 200px; background: #f0f0f0;">
        <img src="${ad.img}" alt="${ad.title}" style="width:100%; height:100%; object-fit: cover; display: block;">
      </div>
      <div class="ad-body" style="padding: 15px; display: flex; flex-direction: column; flex-grow: 1;">
        <h3 style="margin-top: 0; font-size: 1.2em;">${ad.title}</h3>
        <p style="color: #666; font-size: 0.9em; flex-grow: 1; margin: 10px 0;">${escapeHtml(ad.desc)}</p>
        <div style="margin-top: auto;">
            <div class="meta" style="font-size: 0.8em; color: #888; margin-bottom: 5px;">Продавець: <strong>${ad.author}</strong></div>
            <div class="price" style="font-size: 1.4em; font-weight: bold; color: green; margin-bottom: 10px;">${ad.price} грн</div>
            <div class="actions" style="display: flex; gap: 10px;">
                ${btnHtml}
                <button class="small-btn" data-action="view" data-id="${ad.id}" style="padding: 8px 15px;">Огляд</button>
            </div>
        </div>
      </div>
    </article>
  `;
}

function adActionHandler(e){
  const btn = e.currentTarget;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  
  if(action === 'add-to-cart'){
    const cart = loadCart();
    if(cart.every(i => i.id !== id)) {
      const ad = ADS.find(a=>a.id===id);
      if(ad){
        cart.push({ id: ad.id, title: ad.title, price: ad.price, img: ad.img });
        saveCart(cart);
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

function renderAdDetail(ad){
  const inCart = loadCart().some(i=>i.id===ad.id);
  const btnHtml = inCart 
    ? `<button class="btn" disabled style="background:gray;">В кошику</button>`
    : `<button class="btn" style="background:#007bff; color:white;" data-action="add-to-cart" data-id="${ad.id}">Додати в кошик</button>`;
  
  content.innerHTML = `
    <button class="small-btn" onclick="router();" style="margin-bottom: 20px;">← Назад</button>
    <div style="display:flex; gap:30px; flex-wrap:wrap; background: white; padding: 20px; border-radius: 8px;">
        <img src="${ad.img}" alt="${ad.title}" style="max-width:400px; width:100%; border-radius:8px; object-fit: cover;">
        <div class="ad-body" style="max-width:500px;">
          <h2 style="margin-top: 0;">${ad.title}</h2>
          <p style="font-size:1.1em; line-height:1.6; color: #444;">${escapeHtml(ad.desc)}</p>
          <div class="meta" style="margin-top:15px; color:#555;">Продавець: <strong>${ad.author}</strong></div>
          <div class="price" style="font-size:2em; color:green; margin:15px 0;"><strong>${ad.price} грн</strong></div>
          <div>${btnHtml}</div>
        </div>
    </div>
  `;
  content.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click', adActionHandler));
}

function renderCart(){
  const cart = loadCart();
  let html = `<h2>🛒 Кошик</h2>`;
  if(cart.length === 0){
    html += `<p>Ваш кошик порожній. <a href="#home" onclick="location.hash='home'" style="color:#007bff; text-decoration: underline;">Перейти до покупок</a></p>`;
  } else {
    html += `<div class="cart-list" style="margin-top:20px;">`;
    for(const item of cart){
      html += `
        <div class="cart-item" style="border-bottom:1px solid #eee; padding:15px; display:flex; justify-content:space-between; align-items:center; background: white; margin-bottom: 10px; border-radius: 5px;">
          <div style="display:flex; align-items:center; gap:15px;">
             <img src="${item.img}" style="width:60px; height:60px; object-fit:cover; border-radius:4px;">
             <div>
                <h4 style="margin:0;">${escapeHtml(item.title)}</h4>
                <span style="color:green; font-weight: bold;">${item.price} грн</span>
             </div>
          </div>
          <button class="small-btn" data-action="remove-cart" data-id="${item.id}" style="background:#dc3545; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer;">Видалити</button>
        </div>
      `;
    }
    html += `</div>`;
    const total = cart.reduce((s,i)=>s+i.price,0);
    html += `<div class="cart-totals" style="margin-top:20px; font-size:1.2em; text-align:right;">
             <strong>Загалом: ${total} грн</strong>
             <br><button class="btn" style="background:green; color:white; margin-top:10px; padding: 10px 20px;">Оформити замовлення</button>
             </div>`;
  }
  content.innerHTML = html;
  content.querySelectorAll('[data-action="remove-cart"]').forEach(b=>{
    b.addEventListener('click', (e)=>{
      saveCart(loadCart().filter(i=>i.id!==e.target.dataset.id));
      renderCart();
    });
  });
}

function renderSettings(){
  content.innerHTML = `
    <h2>Налаштування сайту</h2>
    <div style="background: white; padding: 20px; border-radius: 8px;">
        <p>Виберіть колір теми:</p>
        <div class="color-options" style="display:flex; gap:15px; margin-top:10px;">
        <div class="color-swatch" style="width:50px; height:50px; background:#e74c3c; cursor:pointer; border-radius:50%; border: 2px solid #ddd;" data-color="#e74c3c"></div>
        <div class="color-swatch" style="width:50px; height:50px; background:#007bff; cursor:pointer; border-radius:50%; border: 2px solid #ddd;" data-color="#007bff"></div>
        <div class="color-swatch" style="width:50px; height:50px; background:#ffffff; border:1px solid #999; cursor:pointer; border-radius:50%;" data-color="#ffffff"></div>
        <div class="color-swatch" style="width:50px; height:50px; background:#222; cursor:pointer; border-radius:50%; border: 2px solid #ddd;" data-color="#000000"></div>
        </div>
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
  if(mainColor === '#ffffff'){
      document.body.style.background = '#f4f4f9';
      document.body.style.color = '#333';
  } else if(mainColor === '#000000'){
      document.body.style.background = '#222';
      document.body.style.color = '#fff';
  } else {
      document.body.style.background = '#f4f4f9';
      document.querySelectorAll('.btn, header').forEach(el => {
          if(!el.disabled) el.style.background = mainColor;
          if(el.tagName === 'HEADER') el.style.color = 'white';
      });
  }
}

function renderAdd(){
  content.innerHTML = `
    <h2>Опублікувати товар</h2>
    <div style="background:white; padding:20px; border-radius:8px; border:1px solid #ddd; max-width:500px; margin: auto;">
        <form id="addForm">
            <label style="display:block; margin-bottom:5px;">Назва товару:</label>
            <input name="title" required style="width:100%; padding:10px; margin-bottom:15px; border: 1px solid #ccc;">
            <label style="display:block; margin-bottom:5px;">Опис:</label>
            <textarea name="description" required style="width:100%; padding:10px; margin-bottom:15px; border: 1px solid #ccc;"></textarea>
            <label style="display:block; margin-bottom:5px;">Ціна (грн):</label>
            <input name="price" type="number" min="0" required style="width:100%; padding:10px; margin-bottom:20px; border: 1px solid #ccc;">
            <button class="btn" type="submit" style="width:100%; background:#28a745; color:white; padding:12px; border:none; cursor:pointer;">Опублікувати</button>
        </form>
    </div>
  `;
  document.getElementById('addForm').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const token = localStorage.getItem('jwt_token');
    if (!token) {
        alert('⚠️ Ви не авторизовані в API! Будь ласка, натисніть "Вихід" і увійдіть знову.');
        return;
    }
    const fd = new FormData(e.target);
    const data = {
        title: fd.get('title'),
        description: fd.get('description'),
        price: Number(fd.get('price'))
    };
    try {
        const res = await fetch('/api/products', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(data)
        });
        if(res.ok){
            alert('✅ Товар успішно опубліковано!');
            location.hash = '#home';
            loadProductsFromAPI(); 
        } else {
            const errData = await res.json();
            alert('❌ Помилка: ' + (errData.message || res.statusText));
        }
    } catch(err) {
        console.error(err);
        alert('Помилка з\'єднання з сервером');
    }
  });
}

function escapeHtml(text) { return text ? text.replace(/[&<>"']/g, "") : ""; }

window.addEventListener('load', () => { 
    const savedTheme = localStorage.getItem('so_theme_color');
    if(savedTheme) applyTheme(savedTheme);
    updateCartBadge();
    loadProductsFromAPI();
    router(); 
    
    // АВТО-ВИХІД, ЯКЩО НЕМАЄ ТОКЕНА
    const logoutForm = document.querySelector('form[action="/logout"]');
    const token = localStorage.getItem('jwt_token');
    if (logoutForm && !token) {
        alert("Оновлення безпеки. Будь ласка, увійдіть знову.");
        logoutForm.submit();
    }
});