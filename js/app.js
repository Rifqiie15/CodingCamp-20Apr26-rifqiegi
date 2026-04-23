// To-Do List Life Dashboard Application

// Storage Manager - Centralized Local Storage interface
const StorageManager = {
    get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.error(`Failed to get item "${key}" from storage:`, error);
            return null;
        }
    },

    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error(`Failed to set item "${key}" in storage:`, error);
            if (error.name === 'QuotaExceededError') {
                alert('Storage quota exceeded. Please delete some items.');
            }
        }
    },

    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch (error) {
            console.error(`Failed to remove item "${key}" from storage:`, error);
        }
    },

    clear() {
        try {
            localStorage.clear();
        } catch (error) {
            console.error('Failed to clear storage:', error);
        }
    }
};

// Time Display Component
const TimeDisplay = {
    timeElement: null,
    dateElement: null,
    intervalId: null,

    init() {
        this.timeElement = document.getElementById('time-display');
        this.dateElement = document.getElementById('date-display');
        this.updateTime();
        this.startAutoUpdate();
    },

    updateTime() {
        const now = new Date();
        this.timeElement.textContent = this.formatTime(now);
        this.dateElement.textContent = this.formatDate(now);
    },

    formatTime(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    },

    formatDate(date) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    },

    startAutoUpdate() {
        this.intervalId = setInterval(() => this.updateTime(), 1000);
    }
};

// Greeting Component
const GreetingComponent = {
    greetingElement: null,

    init() {
        this.greetingElement = document.getElementById('greeting');
        this.updateGreeting();
        // Update greeting every minute to catch time period changes
        setInterval(() => this.updateGreeting(), 60000);
    },

    updateGreeting() {
        const hour = new Date().getHours();
        const greetingText = this.getGreetingText(hour);
        const userName = this.getUserName();
        
        if (userName) {
            this.greetingElement.textContent = `${greetingText}, ${userName}`;
        } else {
            this.greetingElement.textContent = greetingText;
        }
    },

    getGreetingText(hour) {
        if (hour >= 5 && hour < 12) {
            return 'Good morning';
        } else if (hour >= 12 && hour < 17) {
            return 'Good afternoon';
        } else if (hour >= 17 && hour < 21) {
            return 'Good evening';
        } else {
            return 'Good night';
        }
    },

    getUserName() {
        return StorageManager.get('userName') || '';
    }
};

// Focus Timer Component
const FocusTimer = {
    state: {
        duration: 25 * 60,
        remaining: 25 * 60,
        isRunning: false,
        intervalId: null
    },

    displayElement: null,
    startButton: null,
    stopButton: null,
    resetButton: null,

    init() {
        this.displayElement = document.getElementById('timer-display');
        this.startButton = document.getElementById('timer-start');
        this.stopButton = document.getElementById('timer-stop');
        this.resetButton = document.getElementById('timer-reset');

        // Load saved duration
        const savedDuration = StorageManager.get('pomodoroDuration') || 25;
        this.state.duration = savedDuration * 60;
        this.state.remaining = this.state.duration;

        this.updateDisplay();
        this.attachEventListeners();
    },

    attachEventListeners() {
        this.startButton.addEventListener('click', () => this.start());
        this.stopButton.addEventListener('click', () => this.stop());
        this.resetButton.addEventListener('click', () => this.reset());
    },

    start() {
        if (this.state.isRunning) return;

        this.state.isRunning = true;
        this.state.intervalId = setInterval(() => this.tick(), 1000);
    },

    stop() {
        if (!this.state.isRunning) return;

        clearInterval(this.state.intervalId);
        this.state.isRunning = false;
    },

    reset() {
        this.stop();
        const savedDuration = StorageManager.get('pomodoroDuration') || 25;
        this.state.duration = savedDuration * 60;
        this.state.remaining = this.state.duration;
        this.updateDisplay();
    },

    tick() {
        this.state.remaining--;
        this.updateDisplay();

        if (this.state.remaining <= 0) {
            this.stop();
            this.onComplete();
        }
    },

    updateDisplay() {
        this.displayElement.textContent = this.formatTime(this.state.remaining);
    },

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    },

    onComplete() {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Focus Timer Complete!');
        } else {
            alert('Focus Timer Complete!');
        }
        this.reset();
    }
};

// Task Manager Component
const TaskManager = {
    tasks: [],
    taskListElement: null,
    taskInputElement: null,
    taskAddButton: null,

    init() {
        this.taskListElement = document.getElementById('task-list');
        this.taskInputElement = document.getElementById('task-input');
        this.taskAddButton = document.getElementById('task-add');

        this.loadTasks();
        this.renderTasks();
        this.attachEventListeners();
    },

    attachEventListeners() {
        this.taskAddButton.addEventListener('click', () => this.handleAddTask());
        this.taskInputElement.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleAddTask();
            }
        });

        // Event delegation for task list
        this.taskListElement.addEventListener('click', (e) => {
            const taskItem = e.target.closest('.task-item');
            if (!taskItem) return;

            const taskId = taskItem.dataset.id;

            if (e.target.classList.contains('task-checkbox')) {
                this.toggleComplete(taskId);
            } else if (e.target.classList.contains('task-delete')) {
                this.deleteTask(taskId);
            }
        });
    },

    handleAddTask() {
        const text = this.taskInputElement.value;
        if (this.createTask(text)) {
            this.taskInputElement.value = '';
        }
    },

    loadTasks() {
        this.tasks = StorageManager.get('tasks') || [];
    },

    saveTasks() {
        StorageManager.set('tasks', this.tasks);
    },

    createTask(text) {
        if (!text || text.trim() === '') {
            return null;
        }

        const task = {
            id: this.generateUniqueId(),
            text: text.trim(),
            completed: false,
            createdAt: Date.now()
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();

        return task;
    },

    toggleComplete(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return false;

        task.completed = !task.completed;
        this.saveTasks();
        this.renderTasks();

        return true;
    },

    deleteTask(id) {
        const initialLength = this.tasks.length;
        this.tasks = this.tasks.filter(t => t.id !== id);

        if (this.tasks.length === initialLength) {
            return false;
        }

        this.saveTasks();
        this.renderTasks();

        return true;
    },

    renderTasks() {
        this.taskListElement.innerHTML = '';

        this.tasks.forEach(task => {
            const taskElement = this.renderTask(task);
            this.taskListElement.appendChild(taskElement);
        });
    },

    renderTask(task) {
        const li = document.createElement('li');
        li.className = `task-item${task.completed ? ' completed' : ''}`;
        li.dataset.id = task.id;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'task-checkbox';
        checkbox.checked = task.completed;

        const textSpan = document.createElement('span');
        textSpan.className = 'task-text';
        textSpan.textContent = task.text;

        const deleteButton = document.createElement('button');
        deleteButton.className = 'task-delete';
        deleteButton.textContent = '×';
        deleteButton.setAttribute('aria-label', 'Delete task');

        li.appendChild(checkbox);
        li.appendChild(textSpan);
        li.appendChild(deleteButton);

        return li;
    },

    generateUniqueId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
};

// Quick Links Manager Component
const QuickLinksManager = {
    links: [],
    linksContainer: null,
    linkNameInput: null,
    linkUrlInput: null,
    linkAddButton: null,

    init() {
        this.linksContainer = document.getElementById('links-container');
        this.linkNameInput = document.getElementById('link-name');
        this.linkUrlInput = document.getElementById('link-url');
        this.linkAddButton = document.getElementById('link-add');

        this.loadLinks();
        this.renderLinks();
        this.attachEventListeners();
    },

    attachEventListeners() {
        this.linkAddButton.addEventListener('click', () => this.handleAddLink());

        // Event delegation for links
        this.linksContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('link-delete')) {
                e.preventDefault();
                const linkId = e.target.closest('.link-item').dataset.id;
                this.deleteLink(linkId);
            }
        });
    },

    handleAddLink() {
        const name = this.linkNameInput.value;
        const url = this.linkUrlInput.value;

        if (this.addLink(name, url)) {
            this.linkNameInput.value = '';
            this.linkUrlInput.value = '';
        }
    },

    loadLinks() {
        this.links = StorageManager.get('quickLinks') || [];
    },

    saveLinks() {
        StorageManager.set('quickLinks', this.links);
    },

    addLink(name, url) {
        if (!name || name.trim() === '') {
            return null;
        }

        if (!this.isValidURL(url)) {
            alert('Please enter a valid URL');
            return null;
        }

        const link = {
            id: this.generateUniqueId(),
            name: name.trim(),
            url: url
        };

        this.links.push(link);
        this.saveLinks();
        this.renderLinks();

        return link;
    },

    deleteLink(id) {
        const initialLength = this.links.length;
        this.links = this.links.filter(l => l.id !== id);

        if (this.links.length === initialLength) {
            return false;
        }

        this.saveLinks();
        this.renderLinks();

        return true;
    },

    renderLinks() {
        this.linksContainer.innerHTML = '';

        this.links.forEach(link => {
            const linkElement = this.renderLink(link);
            this.linksContainer.appendChild(linkElement);
        });
    },

    renderLink(link) {
        const wrapper = document.createElement('div');
        wrapper.className = 'link-item';
        wrapper.dataset.id = link.id;

        const anchor = document.createElement('a');
        anchor.href = link.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.textContent = link.name;
        anchor.style.textDecoration = 'none';
        anchor.style.color = 'inherit';

        const deleteButton = document.createElement('button');
        deleteButton.className = 'link-delete';
        deleteButton.textContent = '×';
        deleteButton.setAttribute('aria-label', 'Delete link');

        wrapper.appendChild(anchor);
        wrapper.appendChild(deleteButton);

        return wrapper;
    },

    isValidURL(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    },

    generateUniqueId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
};

// Theme Manager Component
const ThemeManager = {
    currentTheme: 'light',
    toggleButton: null,

    init() {
        this.toggleButton = document.getElementById('theme-toggle');
        this.loadTheme();
        this.attachEventListeners();
    },

    attachEventListeners() {
        this.toggleButton.addEventListener('click', () => this.toggleTheme());
    },

    loadTheme() {
        this.currentTheme = StorageManager.get('theme') || 'light';
        this.applyTheme(this.currentTheme);
    },

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(this.currentTheme);
        StorageManager.set('theme', this.currentTheme);
    },

    applyTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            this.toggleButton.textContent = 'Toggle Light Mode';
        } else {
            document.body.classList.remove('dark-theme');
            this.toggleButton.textContent = 'Toggle Dark Mode';
        }
    }
};

// Settings Manager Component
const SettingsManager = {
    userNameInput: null,
    pomodoroDurationInput: null,

    init() {
        this.userNameInput = document.getElementById('user-name');
        this.pomodoroDurationInput = document.getElementById('pomodoro-duration');

        this.loadSettings();
        this.attachEventListeners();
    },

    attachEventListeners() {
        this.userNameInput.addEventListener('change', () => {
            this.setUserName(this.userNameInput.value);
        });

        this.pomodoroDurationInput.addEventListener('change', () => {
            const duration = parseInt(this.pomodoroDurationInput.value, 10);
            if (this.setPomodoroDuration(duration)) {
                FocusTimer.reset();
            }
        });
    },

    loadSettings() {
        const userName = this.getUserName();
        if (userName) {
            this.userNameInput.value = userName;
        }

        const duration = this.getPomodoroDuration();
        this.pomodoroDurationInput.value = duration;
    },

    setUserName(name) {
        StorageManager.set('userName', name.trim());
        GreetingComponent.updateGreeting();
    },

    getUserName() {
        return StorageManager.get('userName') || '';
    },

    setPomodoroDuration(minutes) {
        if (!this.validateDuration(minutes)) {
            alert('Duration must be between 1 and 120 minutes');
            this.pomodoroDurationInput.value = this.getPomodoroDuration();
            return false;
        }

        StorageManager.set('pomodoroDuration', minutes);
        return true;
    },

    getPomodoroDuration() {
        return StorageManager.get('pomodoroDuration') || 25;
    },

    validateDuration(minutes) {
        return minutes >= 1 && minutes <= 120;
    }
};

// Application Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    // Initialize all components
    TimeDisplay.init();
    GreetingComponent.init();
    FocusTimer.init();
    TaskManager.init();
    QuickLinksManager.init();
    ThemeManager.init();
    SettingsManager.init();

    console.log('Life Dashboard initialized successfully');
});
