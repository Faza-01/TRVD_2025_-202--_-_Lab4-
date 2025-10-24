// Імпорт моделі користувача та бібліотеки для хешування
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// --- 1. АВТЕНТИФІКАЦІЯ ---

// 1.1. Показати сторінку реєстрації (GET /register)
exports.getRegister = (req, res) => {
    // Якщо користувач вже увійшов, перенаправляємо на сторінку користувачів
    if (req.session.userId) {
        return res.redirect('/users');
    }
    res.render('register', { errorMessage: null });
};

// 1.2. Обробка форми реєстрації (POST /register)
exports.postRegister = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        // Перевірка, чи не існує вже користувач з такою поштою
        let user = await User.findOne({ email });
        if (user) {
            return res.render('register', { errorMessage: 'Користувач з цією поштою вже існує.' });
        }

        // ХЕШУВАННЯ ПАРОЛЯ
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Створення нового користувача (роль за замовчуванням - 'user')
        user = new User({
            name,
            email,
            password: hashedPassword,
            role: 'user' 
        });

        await user.save();
        res.redirect('/login');

    } catch (err) {
        console.error("Помилка реєстрації:", err);
        res.status(500).send('Помилка сервера при реєстрації.');
    }
};

// 1.3. Показати сторінку входу (GET /login)
exports.getLogin = (req, res) => {
    // Якщо користувач вже увійшов, перенаправляємо на сторінку користувачів
    if (req.session.userId) {
        return res.redirect('/users');
    }
    res.render('login', { errorMessage: null });
};

// 1.4. Обробка входу (POST /login) - ЛОГІКА АВТЕНТИФІКАЦІЇ
exports.postLogin = async (req, res) => {
    const { email, password } = req.body;

    try {
        // 1. Знайти користувача за email
        const user = await User.findOne({ email });
        if (!user) {
            return res.render('login', { errorMessage: 'Невірний Email або пароль.' });
        }

        // 2. Порівняти наданий пароль з хешем у базі даних
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('login', { errorMessage: 'Невірний Email або пароль.' });
        }

        // 3. Якщо автентифікація успішна, зберегти ID користувача в сесію
        req.session.userId = user._id;

        // 4. Перенаправити на захищений маршрут
        res.redirect('/users');

    } catch (err) {
        console.error("Помилка входу:", err);
        res.status(500).send('Помилка сервера при вході.');
    }
};

// 1.5. Вихід (POST /logout) - ЛОГІКА ВИХОДУ З СИСТЕМИ
exports.postLogout = (req, res) => {
    // Знищуємо сесію, щоб "забути" користувача
    req.session.destroy(err => {
        if (err) {
            console.error("Помилка знищення сесії:", err);
        }
        // Після виходу перенаправляємо на сторінку входу
        res.redirect('/login');
    });
};


// --- 2. MIDDLEWARE ДЛЯ ЗАХИСТУ (використовуємо в server.js) ---

// 2.1. Вимагає, щоб користувач був у системі (Автентифікація)
exports.requireLogin = (req, res, next) => {
    if (req.session.userId) {
        next(); 
    } else {
        res.redirect('/login');
    }
};

// 2.2. Вимагає, щоб користувач мав роль 'admin' (Авторизація)
exports.requireAdmin = async (req, res, next) => {
    try {
        // Знаходимо користувача за ID сесії
        const user = await User.findById(req.session.userId);

        // Перевіряємо, чи існує користувач і чи має він роль 'admin'
        if (user && user.role === 'admin') {
            next(); // Якщо так, продовжуємо
        } else {
            // Якщо ні, відмовляємо в доступі (наприклад, 403 Forbidden)
            // Виводимо повідомлення та перенаправляємо назад
            console.warn(`Користувач ID: ${req.session.userId} спробував отримати доступ до адмін-функціоналу.`);
            return res.status(403).send('Доступ заборонено: потрібні права адміністратора.');
        }
    } catch (err) {
        console.error("Помилка авторизації адміністратора:", err);
        res.status(500).send('Помилка сервера при перевірці прав.');
    }
};


// --- 3. ЛОГІКА CRUD (ПОВНА РЕАЛІЗАЦІЯ) ---

// 3.1. Отримати всіх користувачів (GET /users)
exports.getUsers = async (req, res) => {
    try {
        // Знаходимо всіх користувачів
        const users = await User.find();
        
        // Знаходимо поточного користувача для перевірки його ролі
        const currentUser = await User.findById(req.session.userId);

        // Визначаємо, чи є поточний користувач адміністратором
        const isAdmin = currentUser && currentUser.role === 'admin';
        const currentUserName = currentUser ? currentUser.name : 'Гість';

        res.render('users', { 
            title: `Список користувачів (Увійшов: ${currentUserName})`,
            users: users.map(user => user.toObject()),
            isAdmin: isAdmin // Передаємо статус адміністратора в шаблон
        });
    } catch (err) {
        console.error("Помилка завантаження користувачів:", err);
        res.status(500).send('Помилка завантаження користувачів.');
    }
};


// 3.2. Створити користувача (POST /users) - Тільки для адміністратора
exports.createUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        // На адмін-панелі ми можемо створювати користувачів з простим паролем (якщо він є), 
        // але найкраще хешувати його, якщо він наданий.
        let hashedPassword = null;
        if (password) {
            const salt = await bcrypt.genSalt(10);
            hashedPassword = await bcrypt.hash(password, salt);
        }

        const newUser = new User({
            name,
            email,
            // Якщо пароль надано, використовуємо хеш; інакше, залишаємо поле порожнім (або встановлюємо заглушку)
            password: hashedPassword || 'password-not-set', 
            role: 'user' // За замовчуванням створюємо як звичайного користувача
        });

        await newUser.save();
        res.redirect('/users');
    } catch (err) {
        console.error("Помилка створення користувача адміністратором:", err);
        res.status(500).send('Помилка сервера при створенні користувача.');
    }
};

// 3.3. Оновити користувача (POST /users/update/:id) - Тільки для адміністратора
exports.updateUser = async (req, res) => {
    const { id } = req.params;
    const { name, email } = req.body;

    try {
        // Знаходимо користувача за ID та оновлюємо поля
        // new: true поверне оновлений документ
        const updatedUser = await User.findByIdAndUpdate(
            id, 
            { name, email }, 
            { new: true, runValidators: true }
        );

        if (!updatedUser) {
            return res.status(404).send('Користувача не знайдено.');
        }

        res.redirect('/users');
    } catch (err) {
        console.error(`Помилка оновлення користувача ID ${id}:`, err);
        res.status(500).send('Помилка сервера при оновленні користувача.');
    }
};

// 3.4. Видалити користувача (POST /users/delete/:id) - Тільки для адміністратора
exports.deleteUser = async (req, res) => {
    const { id } = req.params;

    try {
        // Знаходимо користувача за ID та видаляємо
        const deletedUser = await User.findByIdAndDelete(id);

        if (!deletedUser) {
            return res.status(404).send('Користувача не знайдено.');
        }

        // Перевірка: якщо адміністратор видаляє сам себе, треба вийти з системи
        if (req.session.userId === id) {
            return req.session.destroy(err => {
                if (err) console.error("Помилка знищення сесії:", err);
                res.redirect('/login');
            });
        }
        
        res.redirect('/users');
    } catch (err) {
        console.error(`Помилка видалення користувача ID ${id}:`, err);
        res.status(500).send('Помилка сервера при видаленні користувача.');
    }
};
