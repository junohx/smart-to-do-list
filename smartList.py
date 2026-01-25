from flask import Flask, request, jsonify, send_from_directory, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import json
import os
from datetime import datetime

app = Flask(__name__, static_folder='static')
app.secret_key = os.urandom(24)  # Change this to a secure random key in production
CORS(app, supports_credentials=True)

USERS_FILE = 'users.json'
TASKS_FILE = 'tasks.json'
CHECKLISTS_FILE = 'checklists.json'

def load_users():
    """Load users from JSON file"""
    if os.path.exists(USERS_FILE):
        try:
            with open(USERS_FILE, 'r') as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return {}
    return {}

def save_users(users):
    """Save users to JSON file"""
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f, indent=2)

def load_tasks():
    """Load tasks from JSON file"""
    if os.path.exists(TASKS_FILE):
        try:
            with open(TASKS_FILE, 'r') as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return {}
    return {}

def save_tasks(tasks):
    """Save tasks to JSON file"""
    with open(TASKS_FILE, 'w') as f:
        json.dump(tasks, f, indent=2)

def get_user_tasks(user_id):
    """Get tasks for a specific user"""
    tasks = load_tasks()
    return tasks.get(str(user_id), [])

def save_user_tasks(user_id, user_tasks):
    """Save tasks for a specific user"""
    tasks = load_tasks()
    tasks[str(user_id)] = user_tasks
    save_tasks(tasks)

def get_next_id(tasks):
    """Get the next available task ID"""
    if not tasks:
        return 1
    return max(task.get('id', 0) for task in tasks) + 1

def load_checklists():
    """Load checklists from JSON file"""
    if os.path.exists(CHECKLISTS_FILE):
        try:
            with open(CHECKLISTS_FILE, 'r') as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return {}
    return {}

def save_checklists(checklists):
    """Save checklists to JSON file"""
    with open(CHECKLISTS_FILE, 'w') as f:
        json.dump(checklists, f, indent=2)

def get_user_checklist(user_id):
    """Get checklist items for a specific user"""
    checklists = load_checklists()
    return checklists.get(str(user_id), [])

def save_user_checklist(user_id, checklist_items):
    """Save checklist items for a specific user"""
    checklists = load_checklists()
    checklists[str(user_id)] = checklist_items
    save_checklists(checklists)

def get_next_checklist_id(items):
    """Get the next available checklist item ID"""
    if not items:
        return 1
    return max(item.get('id', 0) for item in items) + 1

def require_auth():
    """Check if user is authenticated"""
    if 'user_id' not in session:
        return jsonify({'error': 'Authentication required'}), 401
    return None

@app.route('/')
def index():
    """Serve the main HTML page"""
    return send_from_directory('static', 'index.html')

@app.route('/login')
def login_page():
    """Serve the login page"""
    return send_from_directory('static', 'login.html')

@app.route('/register')
def register_page():
    """Serve the register page"""
    return send_from_directory('static', 'register.html')

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400
    
    if len(username) < 3:
        return jsonify({'error': 'Username must be at least 3 characters'}), 400
    
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400
    
    users = load_users()
    
    if username in users:
        return jsonify({'error': 'Username already exists'}), 400
    
    users[username] = {
        'password_hash': generate_password_hash(password),
        'created_at': datetime.now().isoformat()
    }
    save_users(users)
    
    # Auto-login after registration
    session['user_id'] = username
    return jsonify({'message': 'Registration successful', 'username': username}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Login a user"""
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400
    
    users = load_users()
    
    if username not in users:
        return jsonify({'error': 'Invalid username or password'}), 401
    
    if not check_password_hash(users[username]['password_hash'], password):
        return jsonify({'error': 'Invalid username or password'}), 401
    
    session['user_id'] = username
    return jsonify({'message': 'Login successful', 'username': username}), 200

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """Logout the current user"""
    session.pop('user_id', None)
    return jsonify({'message': 'Logout successful'}), 200

@app.route('/api/auth/status', methods=['GET'])
def auth_status():
    """Check authentication status"""
    if 'user_id' in session:
        return jsonify({'authenticated': True, 'username': session['user_id']}), 200
    return jsonify({'authenticated': False}), 200

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    """Get all tasks for the current user"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    user_tasks = get_user_tasks(session['user_id'])
    return jsonify(user_tasks)

@app.route('/api/tasks', methods=['POST'])
def add_task():
    """Add a new task"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    data = request.json
    user_tasks = get_user_tasks(session['user_id'])
    
    new_task = {
        'id': get_next_id(user_tasks),
        'title': data.get('title', ''),
        'description': data.get('description', ''),
        'icon': data.get('icon', '📝'),
        'completed': False,
        'due_date': data.get('due_date', ''),
        'priority': data.get('priority', 'medium'),
        'created_at': datetime.now().isoformat()
    }
    
    user_tasks.append(new_task)
    save_user_tasks(session['user_id'], user_tasks)
    return jsonify(new_task), 201

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    """Update a task (mark as complete/incomplete, update fields)"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    data = request.json
    user_tasks = get_user_tasks(session['user_id'])
    
    for task in user_tasks:
        if task['id'] == task_id:
            if 'completed' in data:
                task['completed'] = data['completed']
            if 'title' in data:
                task['title'] = data['title']
            if 'description' in data:
                task['description'] = data['description']
            if 'due_date' in data:
                task['due_date'] = data['due_date']
            if 'priority' in data:
                task['priority'] = data['priority']
            if 'icon' in data:
                task['icon'] = data['icon']
            task['updated_at'] = datetime.now().isoformat()
            save_user_tasks(session['user_id'], user_tasks)
            return jsonify(task)
    
    return jsonify({'error': 'Task not found'}), 404

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    """Delete a task"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    user_tasks = get_user_tasks(session['user_id'])
    user_tasks = [task for task in user_tasks if task['id'] != task_id]
    save_user_tasks(session['user_id'], user_tasks)
    return jsonify({'message': 'Task deleted'}), 200

# Checklist endpoints
@app.route('/api/checklist', methods=['GET'])
def get_checklist():
    """Get all checklist items for the current user"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    checklist_items = get_user_checklist(session['user_id'])
    return jsonify(checklist_items)

@app.route('/api/checklist', methods=['POST'])
def add_checklist_item():
    """Add a new checklist item"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    data = request.json
    checklist_items = get_user_checklist(session['user_id'])
    
    new_item = {
        'id': get_next_checklist_id(checklist_items),
        'text': data.get('text', ''),
        'checked': False,
        'created_at': datetime.now().isoformat()
    }
    
    checklist_items.append(new_item)
    save_user_checklist(session['user_id'], checklist_items)
    return jsonify(new_item), 201

@app.route('/api/checklist/<int:item_id>', methods=['PUT'])
def update_checklist_item(item_id):
    """Update a checklist item (toggle checked status or update text)"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    data = request.json
    checklist_items = get_user_checklist(session['user_id'])
    
    for item in checklist_items:
        if item['id'] == item_id:
            if 'checked' in data:
                item['checked'] = data['checked']
            if 'text' in data:
                item['text'] = data['text']
            item['updated_at'] = datetime.now().isoformat()
            save_user_checklist(session['user_id'], checklist_items)
            return jsonify(item)
    
    return jsonify({'error': 'Checklist item not found'}), 404

@app.route('/api/checklist/<int:item_id>', methods=['DELETE'])
def delete_checklist_item(item_id):
    """Delete a checklist item"""
    auth_error = require_auth()
    if auth_error:
        return auth_error
    
    checklist_items = get_user_checklist(session['user_id'])
    checklist_items = [item for item in checklist_items if item['id'] != item_id]
    save_user_checklist(session['user_id'], checklist_items)
    return jsonify({'message': 'Checklist item deleted'}), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
