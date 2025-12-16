// controllers/userController.js
const User = require('../models/userModel');
const bcrypt = require('bcryptjs'); // Потрібен тут для update/create

// ===================================================
// 1. MIDDLEWARE (Охоронці маршрутів)
// ===================================================

// Перевіряє, чи користувач увійшов
exports.requireLogin = (req, res, next) => {
    if (req.session && req.session.userId) {
        return next();
    }
    // Інакше перенаправляємо на сторінку входу
    res.redirect('/login');
};

// Перевіряє, чи користувач є адміністратором
exports.requireAdmin = async (req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    
    try {
        const user = await User.findById(req.session.userId);
        
        if (user && user.role === 'admin') {
            req.user = user; 
            return next();
        }

        res.status(403).render('error', { 
            message: 'Доступ заборонено. Потрібні права адміністратора.',
            status: 403,
            isLoggedIn: !!req.session.userId 
        });
    } catch (err) {
        console.error("RequireAdmin Error:", err);
        res.status(500).render('error', { message: 'Помилка сервера', isLoggedIn: !!req.session.userId });
    }
};

// ===================================================
// 2. АВТЕНТИФІКАЦІЯ
// ===================================================

// GET /register
exports.getRegister = (req, res) => {
    if (req.session.userId) return res.redirect('/profile'); 
    res.render('register');
};

// POST /register
exports.postRegister = async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const userCount = await User.countDocuments();
        // ПЕРШИЙ КОРИСТУВАЧ АВТОМАТИЧНО СТАЄ АДМІНОМ
        const role = userCount === 0 ? 'admin' : 'user';

        const newUser = new User({ username, email, password, role });
        await newUser.save();

        req.session.userId = newUser._id;
        req.session.userRole = newUser.role;

        // ЗМІНЕНО: Перенаправляємо на сторінку профілю
        res.redirect('/profile'); 
    } catch (err) {
        let errorMessage = 'Помилка реєстрації. Спробуйте пізніше.';
        if (err.code === 11000) {
            errorMessage = 'Користувач з таким логіном або email вже існує.';
        }
        console.error("Registration Error:", err);
        res.render('register', { error: errorMessage, username, email });
    }
};

// GET /login
exports.getLogin = (req, res) => {
    if (req.session.userId) return res.redirect('/profile');
    res.render('login');
};

// POST /login
exports.postLogin = async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ username });
        
        if (!user) {
            return res.render('login', { error: 'Невірний логін або пароль.' });
        }

        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return res.render('login', { error: 'Невірний логін або пароль.' });
        }

        req.session.userId = user._id;
        req.session.userRole = user.role; 

        // ЗМІНЕНО: Перенаправляємо на сторінку профілю
        res.redirect('/profile');

    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).render('login', { error: 'Помилка сервера під час входу.' });
    }
};

// POST /logout
exports.postLogout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error('Logout Error:', err);
            return res.status(500).render('error', { message: 'Помилка виходу' });
        }
        // Перенаправляємо на головну сторінку клієнтського сайту
        res.redirect('/');
    });
};


// ===================================================
// 3. ПЕРСОНАЛЬНИЙ ПРОФІЛЬ (НОВА ФУНКЦІЯ)
// ===================================================

// GET /profile - Показати особистий профіль
exports.getProfile = async (req, res) => {
    try {
        // Знаходимо користувача, включаючи хешований пароль для демонстрації
        const user = await User.findById(req.session.userId);
        
        if (!user) {
            req.session.destroy(() => res.redirect('/login'));
            return;
        }

        const data = {
            username: user.username,
            email: user.email,
            role: user.role,
            isAdmin: user.role === 'admin',
            
            // ПЕРЕДАЄМО ХЕШОВАНИЙ ПАРОЛЬ В ЯКОСТІ ЗАГЛУШКИ
            // (Щоб клієнтський JS міг його відобразити при натисканні)
            hashedPasswordPlaceholder: user.password 
        };
        
        // Рендеримо новий шаблон 'profile.mustache'
        res.render('profile', { 
            title: 'Мій Профіль',
            ...data,
        });

    } catch (err) {
        console.error("Get Profile Error:", err);
        res.status(500).render('error', { message: 'Помилка завантаження профілю.' });
    }
};


// ===================================================
// 4. CRUD (ДОСТУПНО ТІЛЬКИ ADMIN)
// ===================================================

// GET /users - Показати всіх користувачів
exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').lean(); 
        const isAdmin = req.session.userRole === 'admin';
        const currentUserId = req.session.userId.toString();
        
        // Додаємо допоміжні поля для шаблонізатора Mustache
        const processedUsers = users.map(user => ({
            ...user,
            isCurrent: user._id.toString() === currentUserId,
            isAdminRole: user.role === 'admin',
            isUserRole: user.role === 'user'
        }));

        res.render('users', { 
            users: processedUsers, 
            isAdmin
        });

    } catch (err) {
        console.error("Get Users Error:", err);
        res.status(500).render('error', { message: 'Помилка завантаження списку користувачів.' });
    }
};

// POST /users - Створення нового користувача (Admin only)
exports.createUser = async (req, res) => {
    const { username, email, password, role } = req.body;
    try {
        const newUser = new User({ username, email, password, role: role || 'user' });
        await newUser.save();
        res.redirect('/users');
    } catch (err) {
        let errorMessage = 'Помилка створення користувача.';
        if (err.code === 11000) {
            errorMessage = 'Користувач з таким логіном/email вже існує.';
        }
        console.error("Create User Error:", err);
        res.render('error', { message: errorMessage });
    }
};

// POST /users/update/:id - Оновлення користувача (Admin only)
exports.updateUser = async (req, res) => {
    const { id } = req.params;
    const { email, role, password } = req.body;
    
    // Перевірка на самозміну ролі
    if (req.session.userId && id === req.session.userId.toString() && role && role !== req.session.userRole) {
        return res.render('error', { message: 'Ви не можете змінити власну роль.', status: 403 });
    }

    try {
        const updateData = { email, role };

        if (password) {
            // Якщо пароль є, його треба хешувати вручну
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
        res.redirect('/users');

    } catch (err) {
        console.error("Update User Error:", err);
        res.render('error', { message: 'Помилка оновлення користувача.' });
    }
};

// POST /users/delete/:id - Видалення користувача (Admin only)
exports.deleteUser = async (req, res) => {
    const { id } = req.params;

    // Запобігти самовидаленню
    if (id === req.session.userId.toString()) {
        return res.render('error', { message: 'Ви не можете видалити власний обліковий запис через CRUD.', status: 403 });
    }

    try {
        const result = await User.findByIdAndDelete(id);
        if (!result) {
            return res.render('error', { message: 'Користувача не знайдено.' });
        }
        res.redirect('/users');
    } catch (err) {
        console.error("Delete User Error:", err);
        res.render('error', { message: 'Помилка видалення користувача.' });
    }
};