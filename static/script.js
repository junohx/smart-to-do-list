const API_URL = 'http://localhost:5000/api';
const AUTH_URL = `${API_URL}/auth`;
const TASKS_URL = `${API_URL}/tasks`;
const CHECKLIST_URL = `${API_URL}/checklist`;

let currentStatusFilter = 'all';
let currentPriorityFilter = 'all';
let tasks = [];
let checklistItems = [];
let currentUser = null;

// DOM Elements
const taskForm = document.getElementById('taskForm');
const tasksList = document.getElementById('tasksList');
const filterButtons = document.querySelectorAll('.filter-btn');
const logoutBtn = document.getElementById('logoutBtn');
const usernameDisplay = document.getElementById('usernameDisplay');
const themeSelect = document.getElementById('themeSelect');
const checklistForm = document.getElementById('checklistForm');
const checklistItemsContainer = document.getElementById('checklistItems');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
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
            loadChecklist();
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
    
    if (checklistForm) {
        checklistForm.addEventListener('submit', handleAddChecklistItem);
    }
    
    if (themeSelect) {
        themeSelect.addEventListener('change', handleThemeChange);
    }
    
    // Icon picker functionality
    const iconPickerBtn = document.getElementById('iconPickerBtn');
    const iconPicker = document.getElementById('iconPicker');
    const iconOptions = document.querySelectorAll('.icon-option');
    const selectedIcon = document.getElementById('selectedIcon');
    const iconInput = document.getElementById('iconInput');
    
    if (iconPickerBtn && iconPicker) {
        iconPickerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            iconPicker.classList.toggle('hidden');
        });
        
        iconOptions.forEach(option => {
            option.addEventListener('click', () => {
                const icon = option.dataset.icon;
                selectedIcon.textContent = icon;
                iconInput.value = icon;
                iconPicker.classList.add('hidden');
            });
        });
        
        // Close icon picker when clicking outside
        document.addEventListener('click', (e) => {
            if (!iconPickerBtn.contains(e.target) && !iconPicker.contains(e.target)) {
                iconPicker.classList.add('hidden');
            }
        });
    }
    
    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const filterType = e.target.dataset.filterType;
            const filterValue = e.target.dataset.filter;
            
            // Remove active class from buttons of the same type
            document.querySelectorAll(`[data-filter-type="${filterType}"]`).forEach(b => {
                b.classList.remove('active');
            });
            
            // Add active class to clicked button
            e.target.classList.add('active');
            
            // Update the appropriate filter
            if (filterType === 'status') {
                currentStatusFilter = filterValue;
            } else if (filterType === 'priority') {
                currentPriorityFilter = filterValue;
            }
            
            renderTasks();
        });
    });
}

function initTheme() {
    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'purple';
    applyTheme(savedTheme);
    if (themeSelect) {
        themeSelect.value = savedTheme;
    }
}

function handleThemeChange(e) {
    const theme = e.target.value;
    applyTheme(theme);
    localStorage.setItem('theme', theme);
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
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
        icon: formData.get('icon') || '📝',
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
            // Reset icon to default
            const selectedIcon = document.getElementById('selectedIcon');
            const iconInput = document.getElementById('iconInput');
            if (selectedIcon && iconInput) {
                selectedIcon.textContent = '📝';
                iconInput.value = '📝';
            }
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
    
    // Apply status filter
    if (currentStatusFilter === 'active') {
        filteredTasks = filteredTasks.filter(t => !t.completed);
    } else if (currentStatusFilter === 'completed') {
        filteredTasks = filteredTasks.filter(t => t.completed);
    }
    
    // Apply priority filter
    if (currentPriorityFilter !== 'all') {
        filteredTasks = filteredTasks.filter(t => t.priority === currentPriorityFilter);
    }
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '<p class="empty-message">No tasks found matching your filters. Try adjusting your filter options!</p>';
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
    const taskIcon = task.icon || '📝';
    
    return `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-header">
                <input 
                    type="checkbox" 
                    id="checkbox-${task.id}" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                >
                <span class="task-icon">${taskIcon}</span>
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

// Checklist Functions
async function loadChecklist() {
    try {
        const response = await fetch(CHECKLIST_URL, {
            credentials: 'include'
        });
        
        if (response.status === 401) {
            return;
        }
        
        checklistItems = await response.json();
        renderChecklist();
    } catch (error) {
        console.error('Error loading checklist:', error);
    }
}

async function handleAddChecklistItem(e) {
    e.preventDefault();
    
    const input = document.getElementById('checklistInput');
    const text = input.value.trim();
    
    if (!text) return;
    
    try {
        const response = await fetch(CHECKLIST_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ text })
        });
        
        if (response.ok) {
            const newItem = await response.json();
            checklistItems.push(newItem);
            renderChecklist();
            input.value = '';
        } else {
            alert('Error adding checklist item');
        }
    } catch (error) {
        console.error('Error adding checklist item:', error);
        alert('Error adding checklist item');
    }
}

async function toggleChecklistItem(itemId) {
    const item = checklistItems.find(i => i.id === itemId);
    if (!item) return;
    
    try {
        const response = await fetch(`${CHECKLIST_URL}/${itemId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ checked: !item.checked })
        });
        
        if (response.ok) {
            item.checked = !item.checked;
            renderChecklist();
        } else {
            alert('Error updating checklist item');
        }
    } catch (error) {
        console.error('Error updating checklist item:', error);
        alert('Error updating checklist item');
    }
}

async function deleteChecklistItem(itemId) {
    try {
        const response = await fetch(`${CHECKLIST_URL}/${itemId}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (response.ok) {
            checklistItems = checklistItems.filter(i => i.id !== itemId);
            renderChecklist();
        } else {
            alert('Error deleting checklist item');
        }
    } catch (error) {
        console.error('Error deleting checklist item:', error);
        alert('Error deleting checklist item');
    }
}

function renderChecklist() {
    if (checklistItems.length === 0) {
        checklistItemsContainer.innerHTML = '<p class="empty-message">No checklist items yet. Add one above!</p>';
        return;
    }
    
    checklistItemsContainer.innerHTML = checklistItems.map(item => createChecklistItemHTML(item)).join('');
    
    // Attach event listeners
    checklistItems.forEach(item => {
        const checkbox = document.getElementById(`checklist-checkbox-${item.id}`);
        const deleteBtn = document.getElementById(`checklist-delete-${item.id}`);
        
        if (checkbox) {
            checkbox.addEventListener('change', () => toggleChecklistItem(item.id));
        }
        
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => deleteChecklistItem(item.id));
        }
    });
}

function createChecklistItemHTML(item) {
    return `
        <div class="checklist-item ${item.checked ? 'checked' : ''}">
            <input 
                type="checkbox" 
                id="checklist-checkbox-${item.id}" 
                class="checklist-checkbox" 
                ${item.checked ? 'checked' : ''}
            >
            <label for="checklist-checkbox-${item.id}" class="checklist-label">${escapeHtml(item.text)}</label>
            <button class="checklist-delete-btn" id="checklist-delete-${item.id}" title="Delete item">×</button>
        </div>
    `;
}
