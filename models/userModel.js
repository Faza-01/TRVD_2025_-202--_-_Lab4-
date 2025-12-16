// models/userModel.js (Виправлений код)

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // <--- ПОТРІБНО ДЛЯ БЕЗПЕКИ

// Визначення схеми користувача
const userSchema = new mongoose.Schema({
    username: { // Використовуємо 'username' замість 'name' для входу
        type: String,
        required: true,
        unique: true, 
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true, 
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['user', 'admin'], 
        default: 'user'
    }
}, {
    timestamps: true 
});

// --- Middleware: Хешування пароля перед збереженням (КРИТИЧНО) ---
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) {
        return next();
    }
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (err) {
        next(err);
    }
});

// --- Метод для перевірки пароля (КРИТИЧНО) ---
userSchema.methods.comparePassword = function(candidatePassword) {
    // Порівнюємо наданий пароль з хешем, збереженим у базі
    return bcrypt.compare(candidatePassword, this.password);
};

// Експортуємо модель
const User = mongoose.model('User', userSchema);
module.exports = User;