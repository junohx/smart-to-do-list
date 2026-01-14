const API_URL = 'http://localhost:5000/api';
const AUTH_URL = `${API_URL}/auth`;
const TASKS_URL = `${API_URL}/tasks`;

let currentFilter = 'all';
let tasks = [];
let currentUser = null;

// DOM Elements
const taskForm = document.getElementById('taskForm');
const tasksList = document.getElementById('tasksList');
const filterButtons = document.querySelectorAll('.filter-btn');
const logoutBtn = document.getElementById('logoutBtn');
const usernameDisplay = document.getElementById('usernameDisplay');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});

async function checkAuth() {
    try {
        const response = await fetch(`${AUTH_URL}/status`, {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.authenticated) {
            currentUser = data.username;
            usernameDisplay.textContent = `Welcome, ${currentUser}`;
            loadTasks();
            setupEventListeners();
        } else {
            window.location.href = '/login';
        }
    } catch (error) {
        console.error('Auth check error:', error);
        window.location.href = '/login';
    }
}

async function logout() {
    try {
        await fetch(`${AUTH_URL}/logout`, {
            method: 'POST',
            credentials: 'include'
        });
        window.location.href = '/login';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = '/login';
    }
}

function setupEventListeners() {
    taskForm.addEventListener('submit', handleAddTask);
    logoutBtn.addEventListener('click', logout);
    
    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterButtons.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.filter;
            renderTasks();
        });
    });
}

async function loadTasks() {
    try {
        const response = await fetch(TASKS_URL, {
            credentials: 'include'
        });
        
        if (response.status === 401) {
            window.location.href = '/login';
            return;
        }
        
        tasks = await response.json();
        renderTasks();
    } catch (error) {
        console.error('Error loading tasks:', error);
        tasksList.innerHTML = '<p class="empty-message">Error loading tasks. Make sure the server is running.</p>';
    }
}

async function handleAddTask(e) {
    e.preventDefault();
    
    const formData = new FormData(taskForm);
    const taskData = {
        title: formData.get('title'),
        description: formData.get('description'),
        due_date: formData.get('dueDate'),
        priority: formData.get('priority')
    };
    
    try {
        const response = await fetch(TASKS_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(taskData)
        });
        
        if (response.ok) {
            const newTask = await response.json();
            tasks.push(newTask);
            renderTasks();
            taskForm.reset();
        } else {
            alert('Error adding task');
        }
    } catch (error) {
        console.error('Error adding task:', error);
        alert('Error adding task. Make sure the server is running.');
    }
}

async function toggleTaskComplete(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    try {
        const response = await fetch(`${TASKS_URL}/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ completed: !task.completed })
        });
        
        if (response.ok) {
            task.completed = !task.completed;
            renderTasks();
        } else {
            alert('Error updating task');
        }
    } catch (error) {
        console.error('Error updating task:', error);
        alert('Error updating task');
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch(`${TASKS_URL}/${taskId}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (response.ok) {
            tasks = tasks.filter(t => t.id !== taskId);
            renderTasks();
        } else {
            alert('Error deleting task');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        alert('Error deleting task');
    }
}

function renderTasks() {
    let filteredTasks = tasks;
    
    if (currentFilter === 'active') {
        filteredTasks = tasks.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(t => t.completed);
    }
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '<p class="empty-message">No tasks found. Add a new task to get started!</p>';
        return;
    }
    
    tasksList.innerHTML = filteredTasks.map(task => createTaskHTML(task)).join('');
    
    // Attach event listeners
    filteredTasks.forEach(task => {
        const checkbox = document.getElementById(`checkbox-${task.id}`);
        const deleteBtn = document.getElementById(`delete-${task.id}`);
        
        if (checkbox) {
            checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
        }
        
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => deleteTask(task.id));
        }
    });
}

function createTaskHTML(task) {
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && !task.completed;
    const dueDateFormatted = task.due_date 
        ? new Date(task.due_date).toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        })
        : '';
    
    return `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-header">
                <input 
                    type="checkbox" 
                    id="checkbox-${task.id}" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                >
                <div class="task-content">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
                    <div class="task-meta">
                        ${task.priority ? `<span class="task-priority ${task.priority}">${task.priority}</span>` : ''}
                        ${task.due_date ? `<span class="task-due-date ${isOverdue ? 'overdue' : ''}">📅 ${dueDateFormatted}${isOverdue ? ' (Overdue)' : ''}</span>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-icon" id="delete-${task.id}" title="Delete task">🗑️</button>
                </div>
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
