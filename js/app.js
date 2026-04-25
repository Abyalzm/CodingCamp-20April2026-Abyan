// ============================================================================
// Utility Functions Module
// ============================================================================

const Utils = (function() {
  /**
   * Generates a unique ID using timestamp and random number
   * @returns {string} Unique identifier
   */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  }

  /**
   * Debounces a function to limit how often it can be called
   * @param {function} func - Function to debounce
   * @param {number} wait - Wait time in milliseconds
   * @returns {function} Debounced function
   */
  function debounce(func, wait) {
    let timeout;
    return function executedFunction() {
      const context = this;
      const args = arguments;
      const later = function() {
        timeout = null;
        func.apply(context, args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Validates and normalizes a URL
   * @param {string} url - URL to validate
   * @returns {string|null} Normalized URL with protocol, or null if invalid
   */
  function validateURL(url) {
    if (!url || typeof url !== 'string') {
      return null;
    }

    // Trim whitespace
    url = url.trim();
    
    if (url.length === 0) {
      return null;
    }

    // Block dangerous protocols (javascript:, data:, vbscript:, file:)
    const dangerousProtocols = /^(javascript|data|vbscript|file):/i;
    if (dangerousProtocols.test(url)) {
      console.error('Blocked dangerous URL protocol:', url);
      return null;
    }

    // Add https:// if no protocol is present
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    // Validate URL format using regex
    // This pattern checks for: protocol://domain.tld with optional path/query/fragment
    const urlPattern = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
    
    if (urlPattern.test(url)) {
      return url;
    }

    return null;
  }

  /**
   * Sanitizes user input by trimming and escaping HTML
   * @param {string} text - Text to sanitize
   * @returns {string} Sanitized text
   */
  function sanitizeInput(text) {
    if (!text || typeof text !== 'string') {
      return '';
    }

    // Trim whitespace
    text = text.trim();

    // Escape HTML special characters to prevent XSS
    const htmlEscapeMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;'
    };

    return text.replace(/[&<>"'\/]/g, function(char) {
      return htmlEscapeMap[char];
    });
  }

  return {
    generateId,
    debounce,
    validateURL,
    sanitizeInput
  };
})();

// ============================================================================
// Storage Manager Module
// ============================================================================

const StorageManager = (function() {
  // Storage key constants
  const KEYS = {
    TASKS: 'dashboard_tasks',
    QUICKLINKS: 'dashboard_quicklinks',
    SETTINGS: 'dashboard_settings'
  };

  // Debounced save functions to optimize rapid state changes
  const debouncedSaves = {};

  /**
   * Checks if Local Storage is available
   * @returns {boolean} True if Local Storage is available
   */
  function isAvailable() {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Saves data to Local Storage (immediate)
   * @param {string} key - Storage key
   * @param {*} data - Data to save (will be JSON stringified)
   * @returns {boolean} True if save was successful, false otherwise
   */
  function saveImmediate(key, data) {
    try {
      const jsonString = JSON.stringify(data);
      localStorage.setItem(key, jsonString);
      return true;
    } catch (e) {
      // Handle specific error types
      if (e.name === 'QuotaExceededError') {
        console.error('Storage quota exceeded:', e);
        // Notify UIController if available
        if (typeof UIController !== 'undefined' && UIController.showError) {
          UIController.showError('Storage full. Please delete some items to free up space.');
        }
      } else if (e.name === 'SecurityError') {
        console.error('Storage access denied (SecurityError):', e);
        // Notify UIController if available
        if (typeof UIController !== 'undefined' && UIController.showError) {
          UIController.showError('Storage access denied. You may be in private browsing mode.');
        }
      } else {
        console.error('Storage save error:', e);
        // Notify UIController if available
        if (typeof UIController !== 'undefined' && UIController.showError) {
          UIController.showError('Failed to save data. Changes may not persist.');
        }
      }
      // App continues functioning with in-memory state
      return false;
    }
  }

  /**
   * Saves data to Local Storage with debouncing (for rapid state changes)
   * @param {string} key - Storage key
   * @param {*} data - Data to save (will be JSON stringified)
   * @returns {boolean} True (debounced save initiated)
   */
  function save(key, data) {
    // Create debounced save function for this key if it doesn't exist
    if (!debouncedSaves[key]) {
      debouncedSaves[key] = Utils.debounce(function(k, d) {
        saveImmediate(k, d);
      }, 100); // 100ms debounce
    }
    
    // Call debounced save
    debouncedSaves[key](key, data);
    return true;
  }

  /**
   * Loads data from Local Storage
   * @param {string} key - Storage key
   * @returns {*|null} Parsed data or null if not found or error occurred
   */
  function load(key) {
    try {
      const jsonString = localStorage.getItem(key);
      
      if (jsonString === null) {
        return null;
      }

      // Try to parse JSON with error handling for corrupted data
      try {
        return JSON.parse(jsonString);
      } catch (parseError) {
        console.error('JSON parse error for key "' + key + '":', parseError);
        console.error('Corrupted data:', jsonString);
        
        // Notify UIController if available
        if (typeof UIController !== 'undefined' && UIController.showError) {
          UIController.showError('Corrupted data detected for ' + key + '. Using default values.');
        }
        
        return null;
      }
    } catch (e) {
      // Handle storage access errors
      if (e.name === 'SecurityError') {
        console.error('Storage access denied (SecurityError):', e);
        if (typeof UIController !== 'undefined' && UIController.showError) {
          UIController.showError('Storage access denied. Data will not persist.');
        }
      } else {
        console.error('Storage load error for key "' + key + '":', e);
        if (typeof UIController !== 'undefined' && UIController.showError) {
          UIController.showError('Failed to load data. Using default values.');
        }
      }
      return null;
    }
  }

  return {
    KEYS,
    save,
    saveImmediate,
    load,
    isAvailable
  };
})();

// ============================================================================
// State Manager Module
// ============================================================================

const StateManager = (function() {
  // Central state object
  let state = {
    tasks: [],
    quickLinks: [],
    settings: {
      userName: null,
      theme: 'light',
      timerDuration: 25
    },
    timer: {
      duration: 1500, // 25 minutes in seconds
      remaining: 1500,
      isRunning: false
    }
  };

  // Subscriber callbacks for state changes
  const subscribers = [];

  /**
   * Gets the current state
   * @returns {object} Current state object
   */
  function getState() {
    return state;
  }

  /**
   * Sets new state and notifies subscribers
   * @param {object} newState - New state object
   */
  function setState(newState) {
    state = newState;
    notifySubscribers();
  }

  /**
   * Subscribes a callback to state changes
   * @param {function} callback - Function to call when state changes
   */
  function subscribe(callback) {
    if (typeof callback === 'function') {
      subscribers.push(callback);
    }
  }

  /**
   * Notifies all subscribers of state changes
   */
  function notifySubscribers() {
    subscribers.forEach(function(callback) {
      try {
        callback(state);
      } catch (e) {
        console.error('Error in subscriber callback:', e);
      }
    });
  }

  // ========================================
  // Task Methods
  // ========================================

  /**
   * Gets all tasks
   * @returns {Array} Array of task objects
   */
  function getTasks() {
    return state.tasks;
  }

  /**
   * Adds a new task
   * @param {string} description - Task description
   * @returns {object|null} Created task object or null if validation fails
   */
  function addTask(description) {
    // Validate description
    if (!description || typeof description !== 'string') {
      console.error('Task description must be a non-empty string');
      return null;
    }

    const trimmedDescription = description.trim();

    if (trimmedDescription.length === 0) {
      console.error('Task description cannot be empty');
      return null;
    }

    if (trimmedDescription.length > 500) {
      console.error('Task description cannot exceed 500 characters');
      return null;
    }

    // Sanitize input to prevent XSS
    const sanitizedDescription = Utils.sanitizeInput(trimmedDescription);

    // Create new task
    const newTask = {
      id: Utils.generateId(),
      description: sanitizedDescription,
      completed: false,
      createdAt: Date.now()
    };

    // Add to state
    state.tasks.push(newTask);

    // Persist to storage
    StorageManager.save(StorageManager.KEYS.TASKS, state.tasks);

    // Notify subscribers
    notifySubscribers();

    return newTask;
  }

  /**
   * Updates an existing task
   * @param {string} id - Task ID
   * @param {object} updates - Object containing fields to update
   * @returns {object|null} Updated task object or null if not found
   */
  function updateTask(id, updates) {
    if (!id || !updates || typeof updates !== 'object') {
      console.error('Invalid task update parameters');
      return null;
    }

    // Find task by ID
    const taskIndex = state.tasks.findIndex(function(task) {
      return task.id === id;
    });

    if (taskIndex === -1) {
      console.error('Task not found with ID:', id);
      return null;
    }

    // Validate description if being updated
    if (updates.hasOwnProperty('description')) {
      if (typeof updates.description !== 'string') {
        console.error('Task description must be a string');
        return null;
      }

      const trimmedDescription = updates.description.trim();

      if (trimmedDescription.length === 0) {
        console.error('Task description cannot be empty');
        return null;
      }

      if (trimmedDescription.length > 500) {
        console.error('Task description cannot exceed 500 characters');
        return null;
      }

      // Sanitize input to prevent XSS
      updates.description = Utils.sanitizeInput(trimmedDescription);
    }

    // Update task (only allow updating description and completed status)
    const allowedFields = ['description', 'completed'];
    allowedFields.forEach(function(field) {
      if (updates.hasOwnProperty(field)) {
        state.tasks[taskIndex][field] = updates[field];
      }
    });

    // Persist to storage
    StorageManager.save(StorageManager.KEYS.TASKS, state.tasks);

    // Notify subscribers
    notifySubscribers();

    return state.tasks[taskIndex];
  }

  /**
   * Deletes a task
   * @param {string} id - Task ID
   * @returns {boolean} True if task was deleted, false otherwise
   */
  function deleteTask(id) {
    if (!id) {
      console.error('Task ID is required');
      return false;
    }

    // Find task index
    const taskIndex = state.tasks.findIndex(function(task) {
      return task.id === id;
    });

    if (taskIndex === -1) {
      console.error('Task not found with ID:', id);
      return false;
    }

    // Remove task
    state.tasks.splice(taskIndex, 1);

    // Persist to storage
    StorageManager.save(StorageManager.KEYS.TASKS, state.tasks);

    // Notify subscribers
    notifySubscribers();

    return true;
  }

  // ========================================
  // Quick Link Methods
  // ========================================

  /**
   * Gets all quick links
   * @returns {Array} Array of quick link objects
   */
  function getQuickLinks() {
    return state.quickLinks;
  }

  /**
   * Adds a new quick link
   * @param {string} name - Link display name
   * @param {string} url - Link URL
   * @returns {object|null} Created quick link object or null if validation fails
   */
  function addQuickLink(name, url) {
    // Validate name
    if (!name || typeof name !== 'string') {
      console.error('Quick link name must be a non-empty string');
      return null;
    }

    const trimmedName = name.trim();

    if (trimmedName.length === 0) {
      console.error('Quick link name cannot be empty');
      return null;
    }

    if (trimmedName.length > 50) {
      console.error('Quick link name cannot exceed 50 characters');
      return null;
    }

    // Sanitize name to prevent XSS
    const sanitizedName = Utils.sanitizeInput(trimmedName);

    // Validate URL
    const validatedURL = Utils.validateURL(url);
    if (!validatedURL) {
      console.error('Invalid URL format');
      return null;
    }

    // Create new quick link
    const newQuickLink = {
      id: Utils.generateId(),
      name: sanitizedName,
      url: validatedURL
    };

    // Add to state
    state.quickLinks.push(newQuickLink);

    // Persist to storage
    StorageManager.save(StorageManager.KEYS.QUICKLINKS, state.quickLinks);

    // Notify subscribers
    notifySubscribers();

    return newQuickLink;
  }

  /**
   * Deletes a quick link
   * @param {string} id - Quick link ID
   * @returns {boolean} True if quick link was deleted, false otherwise
   */
  function deleteQuickLink(id) {
    if (!id) {
      console.error('Quick link ID is required');
      return false;
    }

    // Find quick link index
    const linkIndex = state.quickLinks.findIndex(function(link) {
      return link.id === id;
    });

    if (linkIndex === -1) {
      console.error('Quick link not found with ID:', id);
      return false;
    }

    // Remove quick link
    state.quickLinks.splice(linkIndex, 1);

    // Persist to storage
    StorageManager.save(StorageManager.KEYS.QUICKLINKS, state.quickLinks);

    // Notify subscribers
    notifySubscribers();

    return true;
  }

  // ========================================
  // Settings Methods
  // ========================================

  /**
   * Gets current settings
   * @returns {object} Settings object
   */
  function getSettings() {
    return state.settings;
  }

  /**
   * Updates settings
   * @param {object} updates - Object containing settings fields to update
   * @returns {object|null} Updated settings object or null if validation fails
   */
  function updateSettings(updates) {
    if (!updates || typeof updates !== 'object') {
      console.error('Invalid settings update parameters');
      return null;
    }

    // Validate userName if being updated
    if (updates.hasOwnProperty('userName')) {
      if (updates.userName !== null && typeof updates.userName !== 'string') {
        console.error('User name must be a string or null');
        return null;
      }

      if (updates.userName !== null) {
        const trimmedName = updates.userName.trim();
        
        if (trimmedName.length > 50) {
          console.error('User name cannot exceed 50 characters');
          return null;
        }

        // Sanitize user name to prevent XSS
        updates.userName = trimmedName.length > 0 ? Utils.sanitizeInput(trimmedName) : null;
      }
    }

    // Validate theme if being updated
    if (updates.hasOwnProperty('theme')) {
      if (updates.theme !== 'light' && updates.theme !== 'dark') {
        console.error('Theme must be "light" or "dark"');
        return null;
      }
    }

    // Validate timerDuration if being updated
    if (updates.hasOwnProperty('timerDuration')) {
      const duration = updates.timerDuration;
      
      if (typeof duration !== 'number' || !Number.isInteger(duration)) {
        console.error('Timer duration must be an integer');
        return null;
      }

      if (duration < 1 || duration > 120) {
        console.error('Timer duration must be between 1 and 120 minutes');
        return null;
      }
    }

    // Update settings
    const allowedFields = ['userName', 'theme', 'timerDuration'];
    allowedFields.forEach(function(field) {
      if (updates.hasOwnProperty(field)) {
        state.settings[field] = updates[field];
      }
    });

    // Persist to storage
    StorageManager.save(StorageManager.KEYS.SETTINGS, state.settings);

    // Notify subscribers
    notifySubscribers();

    return state.settings;
  }

  // ========================================
  // Timer Methods
  // ========================================

  /**
   * Gets current timer state
   * @returns {object} Timer state object
   */
  function getTimerState() {
    return state.timer;
  }

  /**
   * Updates timer state
   * @param {object} updates - Object containing timer fields to update
   * @returns {object|null} Updated timer state or null if validation fails
   */
  function updateTimerState(updates) {
    if (!updates || typeof updates !== 'object') {
      console.error('Invalid timer state update parameters');
      return null;
    }

    // Update timer state (allow duration, remaining, isRunning)
    const allowedFields = ['duration', 'remaining', 'isRunning'];
    allowedFields.forEach(function(field) {
      if (updates.hasOwnProperty(field)) {
        state.timer[field] = updates[field];
      }
    });

    // Notify subscribers (timer state is typically not persisted to storage)
    notifySubscribers();

    return state.timer;
  }

  // Public API
  return {
    getState,
    setState,
    subscribe,
    getTasks,
    addTask,
    updateTask,
    deleteTask,
    getQuickLinks,
    addQuickLink,
    deleteQuickLink,
    getSettings,
    updateSettings,
    getTimerState,
    updateTimerState
  };
})();

// ============================================================================
// Greeting Component Module
// ============================================================================

const GreetingComponent = (function() {
  let container;
  let updateInterval;

  /**
   * Initializes the Greeting Component
   * @param {HTMLElement} containerElement - Container element for the greeting
   */
  function init(containerElement) {
    container = containerElement;
    
    // Start updating immediately
    update();
    
    // Set up interval to update every second
    updateInterval = setInterval(update, 1000);
  }

  /**
   * Formats time in HH:MM format
   * @param {Date} date - Date object to format
   * @returns {string} Time in HH:MM format
   */
  function formatTime(date) {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return hours + ':' + minutes;
  }

  /**
   * Formats date in "Day, Month Date" format
   * @param {Date} date - Date object to format
   * @returns {string} Date in "Day, Month Date" format
   */
  function formatDate(date) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    
    const dayName = days[date.getDay()];
    const monthName = months[date.getMonth()];
    const dayNumber = date.getDate();
    
    return dayName + ', ' + monthName + ' ' + dayNumber;
  }

  /**
   * Gets time-based greeting based on hour
   * @param {number} hour - Hour of the day (0-23)
   * @returns {string} Time-based greeting
   */
  function getTimeBasedGreeting(hour) {
    if (hour >= 5 && hour <= 11) {
      return 'Good Morning';
    } else if (hour >= 12 && hour <= 16) {
      return 'Good Afternoon';
    } else if (hour >= 17 && hour <= 20) {
      return 'Good Evening';
    } else {
      return 'Good Night';
    }
  }

  /**
   * Updates the greeting component with current time, date, and greeting
   */
  function update() {
    if (!container) {
      return;
    }

    const now = new Date();
    
    // Update time display
    const timeDisplay = container.querySelector('#time-display');
    if (timeDisplay) {
      timeDisplay.textContent = formatTime(now);
    }
    
    // Update date display
    const dateDisplay = container.querySelector('#date-display');
    if (dateDisplay) {
      dateDisplay.textContent = formatDate(now);
    }
    
    // Update greeting message
    const greetingMessage = container.querySelector('#greeting-message');
    if (greetingMessage) {
      const hour = now.getHours();
      const greeting = getTimeBasedGreeting(hour);
      
      // Get user name from settings
      const settings = StateManager.getSettings();
      const userName = settings.userName;
      
      // Include user name if set
      if (userName) {
        greetingMessage.textContent = greeting + ', ' + userName;
      } else {
        greetingMessage.textContent = greeting;
      }
    }
  }

  // Public API
  return {
    init,
    update
  };
})();


// ============================================================================
// Timer Component Module
// ============================================================================

const TimerComponent = (function() {
  let container;
  let countdownInterval;

  /**
   * Initializes the Timer Component
   * @param {HTMLElement} containerElement - Container element for the timer
   */
  function init(containerElement) {
    container = containerElement;
    
    // Load timer duration from Local Storage
    loadTimerDuration();
    
    // Bind control buttons
    bindControls();
    
    // Initial render
    render();
  }

  /**
   * Loads timer duration from Local Storage
   */
  function loadTimerDuration() {
    const settings = StorageManager.load(StorageManager.KEYS.SETTINGS);
    
    if (settings && typeof settings.timerDuration === 'number') {
      // Convert minutes to seconds and update timer state
      const durationInSeconds = settings.timerDuration * 60;
      StateManager.updateTimerState({
        duration: durationInSeconds,
        remaining: durationInSeconds
      });
    } else {
      // Default to 25 minutes
      const defaultDuration = 25 * 60;
      StateManager.updateTimerState({
        duration: defaultDuration,
        remaining: defaultDuration
      });
    }
  }

  /**
   * Binds event listeners to timer control buttons
   */
  function bindControls() {
    if (!container) {
      return;
    }

    const startButton = container.querySelector('#timer-start');
    const pauseButton = container.querySelector('#timer-pause');
    const resetButton = container.querySelector('#timer-reset');

    if (startButton) {
      startButton.addEventListener('click', start);
    }

    if (pauseButton) {
      pauseButton.addEventListener('click', pause);
    }

    if (resetButton) {
      resetButton.addEventListener('click', reset);
    }
  }

  /**
   * Formats seconds into MM:SS format
   * @param {number} seconds - Time in seconds
   * @returns {string} Time in MM:SS format
   */
  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return minutes.toString().padStart(2, '0') + ':' + remainingSeconds.toString().padStart(2, '0');
  }

  /**
   * Renders the timer display
   */
  function render() {
    if (!container) {
      return;
    }

    const timerDisplay = container.querySelector('#timer-display');
    if (timerDisplay) {
      const timerState = StateManager.getTimerState();
      timerDisplay.textContent = formatTime(timerState.remaining);
    }
  }

  /**
   * Starts the timer countdown
   */
  function start() {
    const timerState = StateManager.getTimerState();
    
    // Don't start if already running
    if (timerState.isRunning) {
      return;
    }

    // Update state to running
    StateManager.updateTimerState({ isRunning: true });

    // Create countdown interval
    countdownInterval = setInterval(function() {
      const currentState = StateManager.getTimerState();
      
      if (currentState.remaining > 0) {
        // Decrement remaining time
        StateManager.updateTimerState({
          remaining: currentState.remaining - 1
        });
        
        // Update display
        render();
      } else {
        // Timer reached 0, stop countdown
        stop();
      }
    }, 1000);
  }

  /**
   * Pauses the timer countdown
   */
  function pause() {
    const timerState = StateManager.getTimerState();
    
    // Only pause if running
    if (!timerState.isRunning) {
      return;
    }

    // Update state to not running
    StateManager.updateTimerState({ isRunning: false });

    // Clear interval
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
  }

  /**
   * Stops the timer (internal helper)
   */
  function stop() {
    // Update state to not running
    StateManager.updateTimerState({ isRunning: false });

    // Clear interval
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }

    // Update display
    render();
  }

  /**
   * Resets the timer to initial duration
   */
  function reset() {
    const timerState = StateManager.getTimerState();
    
    // Clear interval if running
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }

    // Reset remaining to duration
    StateManager.updateTimerState({
      remaining: timerState.duration,
      isRunning: false
    });

    // Update display
    render();
  }

  /**
   * Sets the timer duration
   * @param {number} minutes - Duration in minutes
   */
  function setDuration(minutes) {
    // Validate input
    if (typeof minutes !== 'number' || !Number.isInteger(minutes)) {
      console.error('Timer duration must be an integer');
      return;
    }

    if (minutes < 1 || minutes > 120) {
      console.error('Timer duration must be between 1 and 120 minutes');
      return;
    }

    // Convert to seconds
    const durationInSeconds = minutes * 60;

    // Update StateManager settings
    StateManager.updateSettings({ timerDuration: minutes });

    // Update timer state
    StateManager.updateTimerState({
      duration: durationInSeconds,
      remaining: durationInSeconds,
      isRunning: false
    });

    // Clear any running countdown
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }

    // Update display
    render();
  }

  // Public API
  return {
    init,
    start,
    pause,
    reset,
    render,
    setDuration
  };
})();


// ============================================================================
// Task List Component Module
// ============================================================================

const TaskListComponent = (function() {
  let container;
  let taskForm;
  let taskInput;
  let taskList;

  /**
   * Initializes the Task List Component
   * @param {HTMLElement} containerElement - Container element for the task list
   */
  function init(containerElement) {
    container = containerElement;
    
    if (!container) {
      console.error('Task List container element not found');
      return;
    }

    // Get form and input elements
    taskForm = container.querySelector('#task-form');
    taskInput = container.querySelector('#task-input');
    taskList = container.querySelector('#task-list');

    if (!taskForm || !taskInput || !taskList) {
      console.error('Task List form elements not found');
      return;
    }

    // Bind form submit event
    taskForm.addEventListener('submit', handleFormSubmit);

    // Use event delegation for task actions
    taskList.addEventListener('click', handleTaskAction);

    // Initial render
    render();
  }

  /**
   * Handles form submission to add a new task
   * @param {Event} event - Form submit event
   */
  function handleFormSubmit(event) {
    event.preventDefault();

    const description = taskInput.value.trim();

    if (description.length === 0) {
      return;
    }

    // Add task via addTask method
    addTask(description);
  }

  /**
   * Handles task actions (toggle, edit, delete) via event delegation
   * @param {Event} event - Click event
   */
  function handleTaskAction(event) {
    const target = event.target;

    // Handle checkbox toggle
    if (target.classList.contains('task-checkbox')) {
      const taskId = target.dataset.taskId;
      if (taskId) {
        toggleTask(taskId);
      }
    }

    // Handle edit button
    if (target.classList.contains('task-edit')) {
      const taskId = target.dataset.taskId;
      if (taskId) {
        handleEditTask(taskId);
      }
    }

    // Handle delete button
    if (target.classList.contains('task-delete')) {
      const taskId = target.dataset.taskId;
      if (taskId) {
        deleteTask(taskId);
      }
    }
  }

  /**
   * Handles editing a task with prompt
   * @param {string} id - Task ID
   */
  function handleEditTask(id) {
    const tasks = StateManager.getTasks();
    const task = tasks.find(function(t) {
      return t.id === id;
    });

    if (!task) {
      return;
    }

    const newDescription = prompt('Edit task:', task.description);

    if (newDescription !== null && newDescription.trim().length > 0) {
      editTask(id, newDescription.trim());
    }
  }

  /**
   * Renders the task list
   */
  function render() {
    if (!taskList) {
      return;
    }

    const tasks = StateManager.getTasks();

    // Clear existing list
    taskList.innerHTML = '';

    // Handle empty state
    if (tasks.length === 0) {
      const emptyMessage = document.createElement('li');
      emptyMessage.textContent = 'No tasks yet. Add one above!';
      emptyMessage.style.textAlign = 'center';
      emptyMessage.style.color = 'var(--text-muted)';
      emptyMessage.style.padding = 'var(--spacing-lg)';
      emptyMessage.style.listStyle = 'none';
      taskList.appendChild(emptyMessage);
      return;
    }

    // Use DocumentFragment for optimized DOM updates
    const fragment = document.createDocumentFragment();

    // Render each task
    tasks.forEach(function(task) {
      const taskItem = createTaskElement(task);
      fragment.appendChild(taskItem);
    });

    // Append all tasks at once
    taskList.appendChild(fragment);
  }

  /**
   * Creates a task list item element
   * @param {object} task - Task object
   * @returns {HTMLElement} Task list item element
   */
  function createTaskElement(task) {
    const li = document.createElement('li');
    li.setAttribute('role', 'listitem');
    li.setAttribute('aria-label', 'Task: ' + task.description);
    
    // Add completed class if task is completed
    if (task.completed) {
      li.classList.add('completed');
      li.setAttribute('aria-label', 'Completed task: ' + task.description);
    }

    // Create checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.dataset.taskId = task.id;
    checkbox.setAttribute('aria-label', 'Mark task as ' + (task.completed ? 'incomplete' : 'complete'));

    // Create task text span
    const taskText = document.createElement('span');
    taskText.className = 'task-text';
    taskText.textContent = task.description;

    // Create actions container
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'task-actions';

    // Create edit button
    const editButton = document.createElement('button');
    editButton.className = 'task-edit';
    editButton.textContent = 'Edit';
    editButton.dataset.taskId = task.id;
    editButton.setAttribute('aria-label', 'Edit task: ' + task.description);

    // Create delete button
    const deleteButton = document.createElement('button');
    deleteButton.className = 'task-delete';
    deleteButton.textContent = 'Delete';
    deleteButton.dataset.taskId = task.id;
    deleteButton.setAttribute('aria-label', 'Delete task: ' + task.description);

    // Assemble the task item
    actionsDiv.appendChild(editButton);
    actionsDiv.appendChild(deleteButton);

    li.appendChild(checkbox);
    li.appendChild(taskText);
    li.appendChild(actionsDiv);

    return li;
  }

  /**
   * Adds a new task
   * @param {string} description - Task description
   */
  function addTask(description) {
    // Validate input
    if (!description || typeof description !== 'string') {
      return;
    }

    const trimmedDescription = description.trim();

    if (trimmedDescription.length === 0) {
      return;
    }

    if (trimmedDescription.length > 500) {
      console.error('Task description cannot exceed 500 characters');
      return;
    }

    // Add task via StateManager
    const newTask = StateManager.addTask(trimmedDescription);

    if (newTask) {
      // Clear input field
      if (taskInput) {
        taskInput.value = '';
      }

      // Render updated list
      render();
    }
  }

  /**
   * Edits an existing task
   * @param {string} id - Task ID
   * @param {string} newDescription - New task description
   */
  function editTask(id, newDescription) {
    // Validate input
    if (!id || !newDescription || typeof newDescription !== 'string') {
      return;
    }

    const trimmedDescription = newDescription.trim();

    if (trimmedDescription.length === 0) {
      return;
    }

    if (trimmedDescription.length > 500) {
      console.error('Task description cannot exceed 500 characters');
      return;
    }

    // Update task via StateManager
    const updatedTask = StateManager.updateTask(id, {
      description: trimmedDescription
    });

    if (updatedTask) {
      // Render updated list
      render();
    }
  }

  /**
   * Toggles task completion status
   * @param {string} id - Task ID
   */
  function toggleTask(id) {
    if (!id) {
      return;
    }

    const tasks = StateManager.getTasks();
    const task = tasks.find(function(t) {
      return t.id === id;
    });

    if (!task) {
      return;
    }

    // Toggle completed status
    const updatedTask = StateManager.updateTask(id, {
      completed: !task.completed
    });

    if (updatedTask) {
      // Render updated list
      render();
    }
  }

  /**
   * Deletes a task
   * @param {string} id - Task ID
   */
  function deleteTask(id) {
    if (!id) {
      return;
    }

    // Delete task via StateManager
    const success = StateManager.deleteTask(id);

    if (success) {
      // Render updated list
      render();
    }
  }

  // Public API
  return {
    init,
    render,
    addTask,
    editTask,
    toggleTask,
    deleteTask
  };
})();


// ============================================================================
// Quick Links Component Module
// ============================================================================

const QuickLinksComponent = (function() {
  let container;
  let linkForm;
  let nameInput;
  let urlInput;
  let linksContainer;

  /**
   * Initializes the Quick Links Component
   * @param {HTMLElement} containerElement - Container element for quick links
   */
  function init(containerElement) {
    container = containerElement;
    
    if (!container) {
      console.error('Quick Links container element not found');
      return;
    }

    // Get form and input elements
    linkForm = container.querySelector('#quicklink-form');
    nameInput = container.querySelector('#link-name-input');
    urlInput = container.querySelector('#link-url-input');
    linksContainer = container.querySelector('#quicklinks-container');

    if (!linkForm || !nameInput || !urlInput || !linksContainer) {
      console.error('Quick Links form elements not found');
      return;
    }

    // Bind form submit event
    linkForm.addEventListener('submit', handleFormSubmit);

    // Use event delegation for link actions
    linksContainer.addEventListener('click', handleLinkAction);

    // Initial render
    render();
  }

  /**
   * Handles form submission to add a new quick link
   * @param {Event} event - Form submit event
   */
  function handleFormSubmit(event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();

    if (name.length === 0 || url.length === 0) {
      return;
    }

    // Add link via addLink method
    addLink(name, url);
  }

  /**
   * Handles link actions (open, delete) via event delegation
   * @param {Event} event - Click event
   */
  function handleLinkAction(event) {
    const target = event.target;

    // Handle link button click
    if (target.classList.contains('quicklink-button')) {
      const url = target.dataset.url;
      if (url) {
        openLink(url);
      }
    }

    // Handle delete button click
    if (target.classList.contains('quicklink-delete')) {
      const linkId = target.dataset.linkId;
      if (linkId) {
        deleteLink(linkId);
      }
    }
  }

  /**
   * Renders the quick links
   */
  function render() {
    if (!linksContainer) {
      return;
    }

    const quickLinks = StateManager.getQuickLinks();

    // Clear existing links
    linksContainer.innerHTML = '';

    // Handle empty state
    if (quickLinks.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.textContent = 'No quick links yet. Add one above!';
      emptyMessage.style.textAlign = 'center';
      emptyMessage.style.color = 'var(--text-muted)';
      emptyMessage.style.padding = 'var(--spacing-lg)';
      linksContainer.appendChild(emptyMessage);
      return;
    }

    // Use DocumentFragment for optimized DOM updates
    const fragment = document.createDocumentFragment();

    // Render each quick link
    quickLinks.forEach(function(link) {
      const linkElement = createLinkElement(link);
      fragment.appendChild(linkElement);
    });

    // Append all links at once
    linksContainer.appendChild(fragment);
  }

  /**
   * Creates a quick link element
   * @param {object} link - Quick link object
   * @returns {HTMLElement} Quick link element
   */
  function createLinkElement(link) {
    const linkWrapper = document.createElement('div');
    linkWrapper.className = 'quicklink-item';
    linkWrapper.setAttribute('role', 'group');
    linkWrapper.setAttribute('aria-label', 'Quick link: ' + link.name);

    // Create link button
    const linkButton = document.createElement('button');
    linkButton.className = 'quicklink-button';
    linkButton.textContent = link.name;
    linkButton.dataset.url = link.url;
    linkButton.setAttribute('aria-label', 'Open ' + link.name + ' in new tab');

    // Create delete button
    const deleteButton = document.createElement('button');
    deleteButton.className = 'quicklink-delete';
    deleteButton.textContent = '×';
    deleteButton.dataset.linkId = link.id;
    deleteButton.setAttribute('aria-label', 'Delete ' + link.name);

    // Assemble the link item
    linkWrapper.appendChild(linkButton);
    linkWrapper.appendChild(deleteButton);

    return linkWrapper;
  }

  /**
   * Adds a new quick link
   * @param {string} name - Link display name
   * @param {string} url - Link URL
   */
  function addLink(name, url) {
    // Validate inputs
    if (!name || typeof name !== 'string') {
      console.error('Quick link name must be a non-empty string');
      return;
    }

    if (!url || typeof url !== 'string') {
      console.error('Quick link URL must be a non-empty string');
      return;
    }

    const trimmedName = name.trim();
    const trimmedUrl = url.trim();

    if (trimmedName.length === 0) {
      console.error('Quick link name cannot be empty');
      return;
    }

    if (trimmedName.length > 50) {
      console.error('Quick link name cannot exceed 50 characters');
      return;
    }

    if (trimmedUrl.length === 0) {
      console.error('Quick link URL cannot be empty');
      return;
    }

    // Validate URL format using Utils
    const validatedURL = Utils.validateURL(trimmedUrl);
    if (!validatedURL) {
      console.error('Invalid URL format');
      return;
    }

    // Add quick link via StateManager
    const newLink = StateManager.addQuickLink(trimmedName, validatedURL);

    if (newLink) {
      // Clear input fields
      if (nameInput) {
        nameInput.value = '';
      }
      if (urlInput) {
        urlInput.value = '';
      }

      // Render updated list
      render();
    }
  }

  /**
   * Deletes a quick link
   * @param {string} id - Quick link ID
   */
  function deleteLink(id) {
    if (!id) {
      console.error('Quick link ID is required');
      return;
    }

    // Delete quick link via StateManager
    const success = StateManager.deleteQuickLink(id);

    if (success) {
      // Render updated list
      render();
    }
  }

  /**
   * Opens a quick link URL in a new tab
   * @param {string} url - URL to open
   */
  function openLink(url) {
    if (!url || typeof url !== 'string') {
      console.error('Invalid URL');
      return;
    }

    // Open URL in new tab
    window.open(url, '_blank');
  }

  // Public API
  return {
    init,
    render,
    addLink,
    deleteLink,
    openLink
  };
})();


// ============================================================================
// Settings Component Module
// ============================================================================

const SettingsComponent = (function() {
  let container;
  let themeToggleButton;
  let nameSettingsDiv;
  let timerSettingsDiv;

  /**
   * Initializes the Settings Component
   * @param {HTMLElement} containerElement - Container element for settings
   */
  function init(containerElement) {
    container = containerElement;
    
    if (!container) {
      console.error('Settings container element not found');
      return;
    }

    // Get theme toggle button
    themeToggleButton = container.querySelector('#theme-toggle');
    nameSettingsDiv = container.querySelector('#name-settings');
    timerSettingsDiv = container.querySelector('#timer-settings');

    if (!themeToggleButton || !nameSettingsDiv || !timerSettingsDiv) {
      console.error('Settings elements not found');
      return;
    }

    // Apply theme immediately on page load (settings already loaded by UIController)
    const settings = StateManager.getSettings();
    applyTheme(settings.theme);

    // Bind theme toggle button
    themeToggleButton.addEventListener('click', toggleTheme);

    // Create and bind user name settings UI
    createUserNameUI();

    // Create and bind timer duration settings UI
    createTimerDurationUI();
  }

  /**
   * Creates user name settings UI
   */
  function createUserNameUI() {
    if (!nameSettingsDiv) {
      return;
    }

    // Clear existing content
    nameSettingsDiv.innerHTML = '';

    // Create input field
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.id = 'user-name-input';
    nameInput.placeholder = 'Your name';
    nameInput.maxLength = 50;
    nameInput.setAttribute('aria-label', 'Enter your name');
    nameInput.style.padding = 'var(--spacing-sm) var(--spacing-md)';
    nameInput.style.border = '2px solid var(--border)';
    nameInput.style.borderRadius = 'var(--radius-md)';
    nameInput.style.backgroundColor = 'var(--bg-primary)';
    nameInput.style.color = 'var(--text-primary)';
    nameInput.style.fontSize = 'var(--font-size-base)';

    // Load current user name
    const settings = StateManager.getSettings();
    if (settings.userName) {
      nameInput.value = settings.userName;
    }

    // Create save button
    const saveButton = document.createElement('button');
    saveButton.textContent = 'Save Name';
    saveButton.setAttribute('aria-label', 'Save user name');
    saveButton.style.padding = 'var(--spacing-sm) var(--spacing-md)';
    saveButton.style.backgroundColor = 'var(--accent)';
    saveButton.style.color = 'white';
    saveButton.style.border = 'none';
    saveButton.style.borderRadius = 'var(--radius-md)';
    saveButton.style.cursor = 'pointer';
    saveButton.style.fontSize = 'var(--font-size-base)';
    saveButton.style.fontWeight = '500';

    // Create clear button
    const clearButton = document.createElement('button');
    clearButton.textContent = 'Clear';
    clearButton.setAttribute('aria-label', 'Clear user name');
    clearButton.style.padding = 'var(--spacing-sm) var(--spacing-md)';
    clearButton.style.backgroundColor = 'var(--bg-tertiary)';
    clearButton.style.color = 'var(--text-primary)';
    clearButton.style.border = '1px solid var(--border)';
    clearButton.style.borderRadius = 'var(--radius-md)';
    clearButton.style.cursor = 'pointer';
    clearButton.style.fontSize = 'var(--font-size-base)';

    // Bind events
    saveButton.addEventListener('click', function() {
      const name = nameInput.value.trim();
      if (name.length > 0) {
        setUserName(name);
      }
    });

    clearButton.addEventListener('click', function() {
      clearUserName();
      nameInput.value = '';
      nameInput.focus();
    });

    // Allow Enter key to save
    nameInput.addEventListener('keypress', function(event) {
      if (event.key === 'Enter') {
        const name = nameInput.value.trim();
        if (name.length > 0) {
          setUserName(name);
        }
      }
    });

    // Append elements
    nameSettingsDiv.appendChild(nameInput);
    nameSettingsDiv.appendChild(saveButton);
    nameSettingsDiv.appendChild(clearButton);
  }

  /**
   * Creates timer duration settings UI
   */
  function createTimerDurationUI() {
    if (!timerSettingsDiv) {
      return;
    }

    // Clear existing content
    timerSettingsDiv.innerHTML = '';

    // Create label
    const label = document.createElement('label');
    label.textContent = 'Timer (min): ';
    label.htmlFor = 'timer-duration-input';
    label.style.color = 'var(--text-primary)';
    label.style.fontSize = 'var(--font-size-base)';
    label.style.fontWeight = '500';

    // Create input field
    const durationInput = document.createElement('input');
    durationInput.type = 'number';
    durationInput.id = 'timer-duration-input';
    durationInput.min = 1;
    durationInput.max = 120;
    durationInput.placeholder = '25';
    durationInput.setAttribute('aria-label', 'Timer duration in minutes');
    durationInput.style.width = '80px';
    durationInput.style.padding = 'var(--spacing-sm) var(--spacing-md)';
    durationInput.style.border = '2px solid var(--border)';
    durationInput.style.borderRadius = 'var(--radius-md)';
    durationInput.style.backgroundColor = 'var(--bg-primary)';
    durationInput.style.color = 'var(--text-primary)';
    durationInput.style.fontSize = 'var(--font-size-base)';

    // Load current timer duration
    const settings = StateManager.getSettings();
    durationInput.value = settings.timerDuration;

    // Bind change event
    durationInput.addEventListener('change', function() {
      const duration = parseInt(durationInput.value, 10);
      
      // Validate range
      if (isNaN(duration) || duration < 1 || duration > 120) {
        console.error('Timer duration must be between 1 and 120 minutes');
        // Reset to current value
        durationInput.value = StateManager.getSettings().timerDuration;
        return;
      }

      // Update settings
      const updatedSettings = StateManager.updateSettings({ timerDuration: duration });
      
      if (updatedSettings) {
        // Trigger TimerComponent update
        TimerComponent.setDuration(duration);
      }
    });

    // Allow Enter key to apply changes
    durationInput.addEventListener('keypress', function(event) {
      if (event.key === 'Enter') {
        durationInput.blur(); // Trigger change event
      }
    });

    // Append elements
    label.appendChild(durationInput);
    timerSettingsDiv.appendChild(label);
  }

  /**
   * Toggles between light and dark theme
   */
  function toggleTheme() {
    const settings = StateManager.getSettings();
    const currentTheme = settings.theme;
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    // Update settings
    StateManager.updateSettings({ theme: newTheme });
    
    // Apply theme
    applyTheme(newTheme);
  }

  /**
   * Applies the specified theme
   * @param {string} theme - Theme to apply ('light' or 'dark')
   */
  function applyTheme(theme) {
    if (theme !== 'light' && theme !== 'dark') {
      console.error('Invalid theme:', theme);
      return;
    }

    // Remove both theme classes
    document.body.classList.remove('theme-light', 'theme-dark');
    
    // Add the selected theme class
    document.body.classList.add('theme-' + theme);
  }

  /**
   * Sets the user name
   * @param {string} name - User name to set
   */
  function setUserName(name) {
    if (!name || typeof name !== 'string') {
      console.error('User name must be a non-empty string');
      return;
    }

    const trimmedName = name.trim();

    if (trimmedName.length === 0) {
      console.error('User name cannot be empty');
      return;
    }

    if (trimmedName.length > 50) {
      console.error('User name cannot exceed 50 characters');
      return;
    }

    // Update settings
    const updatedSettings = StateManager.updateSettings({ userName: trimmedName });
    
    if (updatedSettings) {
      // Trigger GreetingComponent update
      GreetingComponent.update();
    }
  }

  /**
   * Clears the user name
   */
  function clearUserName() {
    // Update settings with null user name
    const updatedSettings = StateManager.updateSettings({ userName: null });
    
    if (updatedSettings) {
      // Trigger GreetingComponent update
      GreetingComponent.update();
    }
  }

  // Public API
  return {
    init,
    toggleTheme,
    applyTheme,
    setUserName,
    clearUserName
  };
})();


// ============================================================================
// UI Controller Module
// ============================================================================

const UIController = (function() {
  let errorMessageDiv;
  let errorTimeout;

  /**
   * Main initialization function
   */
  function init() {
    // Get error message div
    errorMessageDiv = document.getElementById('error-message');

    // Check Local Storage availability
    if (!StorageManager.isAvailable()) {
      showError('Local Storage is not available. Data will not be saved across sessions.');
      console.error('Local Storage is not available');
    }

    // Load saved state from Local Storage
    loadState();

    // Ensure all DOM elements exist before component initialization
    const greetingSection = document.getElementById('greeting-section');
    const timerSection = document.getElementById('timer-section');
    const taskSection = document.getElementById('task-section');
    const quicklinksSection = document.getElementById('quicklinks-section');
    const settingsSection = document.getElementById('settings-section');

    if (!greetingSection || !timerSection || !taskSection || !quicklinksSection || !settingsSection) {
      showError('Required DOM elements not found. Application cannot initialize.');
      console.error('Missing required DOM elements');
      return;
    }

    // Initialize all components in order
    // Settings Component FIRST to apply theme before rendering
    SettingsComponent.init(settingsSection);
    
    // Initialize other components
    GreetingComponent.init(greetingSection);
    TimerComponent.init(timerSection);
    TaskListComponent.init(taskSection);
    QuickLinksComponent.init(quicklinksSection);

    // Bind global event listeners
    bindEvents();

    // Start time-based updates
    startUpdates();
  }

  /**
   * Loads saved state from Local Storage
   */
  function loadState() {
    try {
      // Load tasks with validation
      const savedTasks = StorageManager.load(StorageManager.KEYS.TASKS);
      if (savedTasks && Array.isArray(savedTasks)) {
        // Validate each task has required fields
        const validTasks = savedTasks.filter(function(task) {
          return task && 
                 typeof task === 'object' &&
                 typeof task.id === 'string' &&
                 typeof task.description === 'string' &&
                 typeof task.completed === 'boolean';
        });
        
        if (validTasks.length !== savedTasks.length) {
          console.warn('Some tasks were invalid and filtered out');
          showError('Some saved tasks were corrupted and removed.');
        }
        
        const currentState = StateManager.getState();
        currentState.tasks = validTasks;
        StateManager.setState(currentState);
      }

      // Load quick links with validation
      const savedQuickLinks = StorageManager.load(StorageManager.KEYS.QUICKLINKS);
      if (savedQuickLinks && Array.isArray(savedQuickLinks)) {
        // Validate each quick link has required fields
        const validQuickLinks = savedQuickLinks.filter(function(link) {
          return link && 
                 typeof link === 'object' &&
                 typeof link.id === 'string' &&
                 typeof link.name === 'string' &&
                 typeof link.url === 'string';
        });
        
        if (validQuickLinks.length !== savedQuickLinks.length) {
          console.warn('Some quick links were invalid and filtered out');
          showError('Some saved quick links were corrupted and removed.');
        }
        
        const currentState = StateManager.getState();
        currentState.quickLinks = validQuickLinks;
        StateManager.setState(currentState);
      }

      // Load settings with validation and defaults
      const savedSettings = StorageManager.load(StorageManager.KEYS.SETTINGS);
      if (savedSettings && typeof savedSettings === 'object') {
        const currentState = StateManager.getState();
        
        // Validate and merge userName
        if (savedSettings.hasOwnProperty('userName')) {
          if (savedSettings.userName === null || typeof savedSettings.userName === 'string') {
            currentState.settings.userName = savedSettings.userName;
          } else {
            console.warn('Invalid userName in saved settings, using default');
          }
        }
        
        // Validate and merge theme
        if (savedSettings.hasOwnProperty('theme')) {
          if (savedSettings.theme === 'light' || savedSettings.theme === 'dark') {
            currentState.settings.theme = savedSettings.theme;
          } else {
            console.warn('Invalid theme in saved settings, using default (light)');
          }
        }
        
        // Validate and merge timerDuration
        if (savedSettings.hasOwnProperty('timerDuration')) {
          const duration = savedSettings.timerDuration;
          if (typeof duration === 'number' && Number.isInteger(duration) && duration >= 1 && duration <= 120) {
            currentState.settings.timerDuration = duration;
          } else {
            console.warn('Invalid timerDuration in saved settings, using default (25)');
          }
        }
        
        StateManager.setState(currentState);
      }
    } catch (e) {
      console.error('Error loading state from Local Storage:', e);
      showError('Failed to load saved data. Starting with default state.');
      // App continues with default in-memory state
    }
  }

  /**
   * Binds global event listeners
   */
  function bindEvents() {
    // Subscribe to state changes for debugging (optional)
    StateManager.subscribe(function(state) {
      // Log state changes for debugging
      // console.log('State updated:', state);
    });

    // Handle storage errors globally
    window.addEventListener('error', function(event) {
      console.error('Global error:', event.error);
    });
  }

  /**
   * Starts time-based updates
   */
  function startUpdates() {
    // Greeting component already starts its own interval in init()
    // Timer component manages its own countdown interval
    // No additional intervals needed here
  }

  /**
   * Displays an error message to the user
   * @param {string} message - Error message to display
   */
  function showError(message) {
    if (!errorMessageDiv) {
      console.error('Error message div not found');
      return;
    }

    // Set error message text
    errorMessageDiv.textContent = message;

    // Show error message
    errorMessageDiv.classList.remove('hidden');
    errorMessageDiv.style.display = 'block';
    errorMessageDiv.style.padding = 'var(--spacing-md)';
    errorMessageDiv.style.marginTop = 'var(--spacing-md)';
    errorMessageDiv.style.backgroundColor = '#f44336';
    errorMessageDiv.style.color = 'white';
    errorMessageDiv.style.borderRadius = 'var(--radius-md)';
    errorMessageDiv.style.textAlign = 'center';
    errorMessageDiv.style.fontSize = 'var(--font-size-base)';

    // Log to console
    console.error('Error:', message);

    // Clear any existing timeout
    if (errorTimeout) {
      clearTimeout(errorTimeout);
    }

    // Auto-hide after 5 seconds
    errorTimeout = setTimeout(function() {
      hideError();
    }, 5000);
  }

  /**
   * Displays a success message to the user (optional)
   * @param {string} message - Success message to display
   */
  function showSuccess(message) {
    if (!errorMessageDiv) {
      console.log('Success:', message);
      return;
    }

    // Set success message text
    errorMessageDiv.textContent = message;

    // Show success message
    errorMessageDiv.classList.remove('hidden');
    errorMessageDiv.style.display = 'block';
    errorMessageDiv.style.padding = 'var(--spacing-md)';
    errorMessageDiv.style.marginTop = 'var(--spacing-md)';
    errorMessageDiv.style.backgroundColor = '#4caf50';
    errorMessageDiv.style.color = 'white';
    errorMessageDiv.style.borderRadius = 'var(--radius-md)';
    errorMessageDiv.style.textAlign = 'center';
    errorMessageDiv.style.fontSize = 'var(--font-size-base)';

    // Log to console
    console.log('Success:', message);

    // Clear any existing timeout
    if (errorTimeout) {
      clearTimeout(errorTimeout);
    }

    // Auto-hide after 5 seconds
    errorTimeout = setTimeout(function() {
      hideError();
    }, 5000);
  }

  /**
   * Hides the error/success message
   */
  function hideError() {
    if (errorMessageDiv) {
      errorMessageDiv.classList.add('hidden');
      errorMessageDiv.style.display = 'none';
    }
  }

  // Public API
  return {
    init,
    showError,
    showSuccess
  };
})();


// ============================================================================
// Application Initialization
// ============================================================================

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', UIController.init);
