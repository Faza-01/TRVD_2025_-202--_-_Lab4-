const Product = require('../models/productModel');
const User = require('../models/userModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const SECRET_KEY = 'super_secret_jwt_key_lab4'; // В реальності це має бути в .env

// --- АВТОРИЗАЦІЯ (JWT) ---

// 1. Отримання токена (Логін для API)
exports.apiLogin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ username });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Невірний логін або пароль' });
        }
        
        // Генеруємо токен
        const token = jwt.sign(
            { userId: user._id, role: user.role }, 
            SECRET_KEY, 
            { expiresIn: '1h' }
        );
        
        res.json({ token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// 2. Middleware для перевірки токена
exports.verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    // Формат: "Bearer <token>"
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Токен відсутній' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ message: 'Недійсний токен' });
        req.user = user;
        next();
    });
};

// --- CRUD ОПЕРАЦІЇ ДЛЯ ТОВАРІВ ---

// GET /api/products (Всі товари)
exports.getAllProducts = async (req, res) => {
    try {
        const products = await Product.find().populate('author', 'username');
        res.status(200).json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/products/:id (Один товар)
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Товар не знайдено' });
        res.status(200).json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST /api/products (Створити товар) - Захищено токеном
exports.createProduct = async (req, res) => {
    try {
        const { title, description, price } = req.body;
        
        // Валідація (як вимагає завдання)
        if (!title || !price) {
            return res.status(400).json({ message: 'Назва та ціна обов\'язкові' });
        }

        const newProduct = new Product({
            title,
            description,
            price,
            author: req.user.userId // Беремо з токена
        });

        await newProduct.save();
        res.status(201).json(newProduct); // 201 Created
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// PUT /api/products/:id (Оновити товар) - Захищено
exports.updateProduct = async (req, res) => {
    try {
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true } // Повернути оновлений документ
        );
        if (!updatedProduct) return res.status(404).json({ message: 'Товар не знайдено' });
        res.json(updatedProduct);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/products/:id (Видалити товар) - Захищено
exports.deleteProduct = async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(req.params.id);
        if (!deletedProduct) return res.status(404).json({ message: 'Товар не знайдено' });
        res.status(204).send(); // 204 No Content
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};