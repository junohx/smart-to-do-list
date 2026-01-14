const API_URL = 'http://localhost:5000/api/auth';

// Check if we're on login or register page
const isLoginPage = window.location.pathname.includes('login');
const isRegisterPage = window.location.pathname.includes('register');

document.addEventListener('DOMContentLoaded', () => {
    if (isLoginPage) {
        setupLogin();
    } else if (isRegisterPage) {
        setupRegister();
    }
});

function setupLogin() {
    const form = document.getElementById('loginForm');
    form.addEventListener('submit', handleLogin);
}

function setupRegister() {
    const form = document.getElementById('registerForm');
    form.addEventListener('submit', handleRegister);
    
    // Validate password match
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirmPassword');
    
    confirmPassword.addEventListener('input', () => {
        if (password.value !== confirmPassword.value) {
            confirmPassword.setCustomValidity('Passwords do not match');
        } else {
            confirmPassword.setCustomValidity('');
        }
    });
}

async function handleLogin(e) {
    e.preventDefault();
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.classList.add('hidden');
    
    const formData = new FormData(e.target);
    const credentials = {
        username: formData.get('username'),
        password: formData.get('password')
    };
    
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(credentials)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            window.location.href = '/';
        } else {
            showError(errorDiv, data.error || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        showError(errorDiv, 'Connection error. Please try again.');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.classList.add('hidden');
    
    const formData = new FormData(e.target);
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');
    
    if (password !== confirmPassword) {
        showError(errorDiv, 'Passwords do not match');
        return;
    }
    
    const credentials = {
        username: formData.get('username'),
        password: password
    };
    
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(credentials)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            window.location.href = '/';
        } else {
            showError(errorDiv, data.error || 'Registration failed');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showError(errorDiv, 'Connection error. Please try again.');
    }
}

function showError(errorDiv, message) {
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}
