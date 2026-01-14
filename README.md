# Smart To-Do List Application

Hi team! Here's the setup + rundown for the Smart To-Do list application. Currently has user authentication and task management features.

## Features

- 🔐 **User Authentication**: Secure login and registration system
- ✅ **Task Management**: Add, update, delete, and mark tasks as complete
- 📅 **Due Dates**: Set due dates with overdue indicators
- 🏷️ **Priority Labels**: Organize tasks with Low, Medium, and High priorities
- 🔍 **Filtering**: Filter tasks by All, Active, or Completed status
- 💾 **Persistent Storage**: User-specific task storage using JSON files
- 🎨 **Modern UI**: Professional, responsive design with smooth animations
- 🔒 **Session Management**: Secure session-based authentication

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

## Running the Application

1. Start the Flask server:
```bash
python smartList.py
```

2. Open your browser and navigate to:
```
http://localhost:5000
```

3. You'll be redirected to the login page. Create an account or sign in to get started!

## Usage

### Authentication
- **Register**: Click "Sign up" to create a new account (username must be at least 3 characters, password at least 6 characters)
- **Login**: Enter your username and password to access your tasks
- **Logout**: Click the logout button in the top right corner

### Task Management
- **Add Task**: Fill in the form with task details (title, description, due date, priority) and click "Add Task"
- **Mark Complete**: Check the checkbox next to a task to mark it as complete
- **Delete Task**: Click the trash icon on any task to delete it
- **Filter Tasks**: Use the filter buttons (All, Active, Completed) to view different task sets

## Data Storage

- **Users**: Stored in `users.json` with securely hashed passwords
- **Tasks**: Stored in `tasks.json` with user-specific task lists
- Both files are created automatically when needed

## Project Structure

```
smartList/
├── smartList.py          # Flask backend server with authentication
├── requirements.txt       # Python dependencies
├── users.json            # User storage (created automatically)
├── tasks.json            # Task storage (created automatically)
├── static/
│   ├── index.html        # Main application page
│   ├── login.html        # Login page
│   ├── register.html     # Registration page
│   ├── style.css         # Professional styling
│   ├── script.js         # Main application JavaScript
│   └── auth.js           # Authentication JavaScript
└── README.md             # This file
```

## Security Notes

- Passwords are hashed using Werkzeug's secure password hashing
- Sessions are used for authentication
- Each user's tasks are isolated and private
- For production use, change the `secret_key` in `smartList.py` to a secure random value

## Technology Stack

- **Backend**: Flask (Python)
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Authentication**: Flask sessions with Werkzeug password hashing
- **Storage**: JSON files
