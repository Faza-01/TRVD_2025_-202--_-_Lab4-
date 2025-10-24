const mongoose = require('mongoose');

// Схема визначає структуру документа в базі даних MongoDB
const UserSchema = new mongoose.Schema({
    // Поля з Lab 2 (ваші дані, наприклад, Ім'я та Вік)
    name: {
        type: String,
        required: true,
        trim: true
    },
    age: {
        type: Number,
        required: false,
        min: 0
    },

    // НОВІ ПОЛЯ ДЛЯ АВТЕНТИФІКАЦІЇ (ЛАБ №3)
    email: {
        type: String,
        required: true,
        unique: true, // Унікальність електронної пошти
        trim: true,
        lowercase: true 
    },
    password: {
        type: String,
        required: true // Тут буде зберігатися хеш пароля
    },
    // Поле для авторизації (RBAC: Role-Based Access Control)
    role: {
        type: String,
        enum: ['user', 'admin'], 
        default: 'user' 
    },
}, {
    timestamps: true // Автоматично додає createdAt та updatedAt
});

// Створюємо та експортуємо модель Mongoose
const User = mongoose.model('User', UserSchema);

module.exports = User;