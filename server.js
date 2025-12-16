// server.js (ПОВНА ВЕРСІЯ ДЛЯ LAB 3 + LAB 4)

const express = require('express');
const mustacheExpress = require('mustache-express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');

// КОНТРОЛЕРИ
const userController = require('./controllers/userController');
// ПІДКЛЮЧЕННЯ КОНТРОЛЕРА API (LAB 4)
// Переконайтеся, що файл ./controllers/apiController.js існує!
const apiController = require('./controllers/apiController'); 

const app = express();
const port = 3000;
const MONGODB_URI = 'mongodb://localhost:27017/lab3_db'; 

// --- 1. ПІДКЛЮЧЕННЯ ДО MONGODB ---
mongoose.connect(MONGODB_URI)
.then(() => console.log('✅ Підключено до MongoDB успішно!'))
.catch(err => {
    console.error('❌ Помилка підключення до MongoDB:', err);
    console.log('Переконайтеся, що MongoDB запущено!');
});

// --- 2. НАЛАШТУВАННЯ VIEW ENGINE (MUSTACHE) ---
// Вимикаємо автоматичний layout, щоб уникнути помилок "Unopened section"
app.engine('mustache', mustacheExpress(
    __dirname + '/views', 
    '.mustache'
)); 

app.set('view engine', 'mustache');
app.set('views', __dirname + '/views');
// app.set('layout', 'layout'); // ВИМКНЕНО: Використовуємо {{> header}} і {{> footer}}

// --- 3. НАЛАШТУВАННЯ СЕСІЙ (Для сайту) ---
app.use(session({
    secret: 'secret_key_lab3', 
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGODB_URI }),
    cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 день
}));

// --- 4. МІДЛВАРИ ---
// ВАЖЛИВО ДЛЯ API: Дозволяє серверу розуміти JSON!
app.use(express.json()); 
// Для звичайних HTML форм
app.use(bodyParser.urlencoded({ extended: true }));
// Статичні файли (CSS, JS, картинки)
app.use(express.static('public')); 

// --- 5. ГЛОБАЛЬНІ ЗМІННІ ДЛЯ ШАБЛОНІВ ---
app.use((req, res, next) => {
    res.locals.isAuthenticated = !!req.session.userId;
    res.locals.isAdmin = req.session.isAdmin || false; 
    next();
});

// ===================================================
// МАРШРУТИ САЙТУ (HTML / LAB 3)
// ===================================================
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html'); 
});

app.get('/register', userController.getRegister);
app.post('/register', userController.postRegister);
app.get('/login', userController.getLogin);
app.post('/login', userController.postLogin);
app.post('/logout', userController.postLogout); 

app.get('/profile', userController.requireLogin, userController.getProfile); 
app.get('/users', userController.requireLogin, userController.getUsers); 
app.post('/users/add', userController.requireAdmin, userController.createUser); 
app.post('/users/update/:id', userController.requireAdmin, userController.updateUser); 
app.post('/users/delete/:id', userController.requireAdmin, userController.deleteUser); 


// ===================================================
// 🔌 МАРШРУТИ REST API (LAB 4)
// ===================================================

// Отримання токена (Логін через API)
app.post('/api/auth/login', apiController.apiLogin);

// Публічні маршрути (Перегляд товарів)
app.get('/api/products', apiController.getAllProducts);
app.get('/api/products/:id', apiController.getProductById);

// Захищені маршрути (Потрібен Bearer Token)
app.post('/api/products', apiController.verifyToken, apiController.createProduct);
app.put('/api/products/:id', apiController.verifyToken, apiController.updateProduct);
app.delete('/api/products/:id', apiController.verifyToken, apiController.deleteProduct);


// Запуск сервера
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});