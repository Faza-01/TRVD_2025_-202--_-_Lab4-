// Основні модулі Express та Mustache
const express = require('express');
const mustacheExpress = require('mustache-express');
const bodyParser = require('body-parser');

// НОВІ МОДУЛІ ДЛЯ ЛАБ №3
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const app = express();
const port = 3000;

// --- 1. ПІДКЛЮЧЕННЯ ДО MONGODB ---
// URI для підключення. Якщо ви не використовуєте Atlas, залиште localhost:27017
const MONGODB_URI = 'mongodb://localhost:27017/lab3_db'; 

mongoose.connect(MONGODB_URI)
.then(() => console.log('✅ Підключено до MongoDB успішно!'))
.catch(err => {
    console.error('❌ Помилка підключення до MongoDB:', err);
    console.log('Переконайтеся, що ваш MongoDB Server запущено! (http://localhost:27017)');
});


// --- 2. НАЛАШТУВАННЯ VIEW ENGINE (MUSTACHE) ---
app.engine('mustache', mustacheExpress());
app.set('view engine', 'mustache');
// Важливо: встановлюємо шлях до папки views
app.set('views', __dirname + '/views'); 

// --- 3. НАЛАШТУВАННЯ СЕСІЙ ---
app.use(session({
    // Секретний ключ для підписання cookie сесії. Замініть на свій унікальний рядок!
    secret: 'SuperSecretKeyForSession-TRVD', 
    resave: false, 
    saveUninitialized: false, 
    store: MongoStore.create({ // Зберігання сесій у MongoDB
        mongoUrl: MONGODB_URI,
        collectionName: 'sessions', // Назва колекції для зберігання сесій
        ttl: 14 * 24 * 60 * 60, // Час життя сесії: 14 днів
    }),
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24, // Час життя cookie: 1 день
        httpOnly: true // Захист від XSS
    }
}));


// --- 4. НАЛАШТУВАННЯ MIDDLEWARE ---
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());


// --- 5. МАРШРУТИЗАЦІЯ ---
const userController = require('./controllers/userController'); 

// Домашня сторінка - перенаправляємо на сторінку входу!
app.get('/', (req, res) => {
    res.redirect('/login'); 
});

// ===================================================
// МАРШРУТИ АВТЕНТИФІКАЦІЇ (ВИПРАВЛЕНІ)
// ===================================================
app.get('/register', userController.getRegister);
app.post('/register', userController.postRegister);
app.get('/login', userController.getLogin);
app.post('/login', userController.postLogin);
app.post('/logout', userController.postLogout); 


// ===================================================
// МАРШРУТИ CRUD (ЗАХИЩЕНІ ОХОРОНЦЕМ requireAdmin)
// ===================================================
// GET /users: Вимагає лише входу (requireLogin)
app.get('/users', userController.requireLogin, userController.getUsers); 

// POST /users, UPDATE, DELETE: Вимагає прав адміністратора (requireAdmin)
app.post('/users', userController.requireAdmin, userController.createUser); 
app.post('/users/update/:id', userController.requireAdmin, userController.updateUser); 
app.post('/users/delete/:id', userController.requireAdmin, userController.deleteUser); 


// --- 6. ЗАПУСК СЕРВЕРА ---
app.listen(port, () => {
    console.log(`🚀 Сервер запущено на http://localhost:${port}`);
});
