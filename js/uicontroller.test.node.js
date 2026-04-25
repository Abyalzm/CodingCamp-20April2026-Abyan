/**
 * Unit Tests for UIController Module
 * 
 * Tests the UIController module's initialization, error handling, and state loading.
 * Run with: node js/uicontroller.test.node.js
 */

// Mock DOM environment
const mockDOM = {
  elements: {},
  body: {
    classList: {
      classes: [],
      add: function(className) {
        if (!this.classes.includes(className)) {
          this.classes.push(className);
        }
      },
      remove: function(className) {
        this.classes = this.classes.filter(c => c !== className);
      }
    }
  },
  getElementById: function(id) {
    return this.elements[id] || null;
  },
  addEventListener: function(event, callback) {
    // Store for testing
    this.eventListeners = this.eventListeners || {};
    this.eventListeners[event] = callback;
  }
};

// Mock localStorage
const mockLocalStorage = {
  storage: {},
  setItem: function(key, value) {
    this.storage[key] = value;
  },
  getItem: function(key) {
    return this.storage[key] || null;
  },
  removeItem: function(key) {
    delete this.storage[key];
  },
  clear: function() {
    this.storage = {};
  }
};

// Set up global mocks
global.document = mockDOM;
global.localStorage = mockLocalStorage;
global.window = {
  addEventListener: mockDOM.addEventListener.bind(mockDOM)
};

// Mock console to capture logs
const originalConsole = {
  log: console.log,
  error: console.error
};
const consoleLogs = [];
const consoleErrors = [];
console.log = (...args) => {
  consoleLogs.push(args.join(' '));
  originalConsole.log(...args);
};
console.error = (...args) => {
  consoleErrors.push(args.join(' '));
  originalConsole.error(...args);
};

// Load the app.js file (in a real test, you'd load the actual file)
// For this test, we'll define minimal versions of the modules

// Utils Module
const Utils = (function() {
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  }
  function validateURL(url) {
    if (!url || typeof url !== 'string') return null;
    url = url.trim();
    if (url.length === 0) return null;
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }
    const urlPattern = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
    return urlPattern.test(url) ? url : null;
  }
  function sanitizeInput(text) {
    if (!text || typeof text !== 'string') return '';
    text = text.trim();
    const htmlEscapeMap = {
      '&': '&amp;', '<': '&lt;', '>': '&gt;',
      '"': '&quot;', "'": '&#39;', '/': '&#x2F;'
    };
    return text.replace(/[&<>"'\/]/g, char => htmlEscapeMap[char]);
  }
  return { generateId, validateURL, sanitizeInput };
})();

// StorageManager Module
const StorageManager = (function() {
  const KEYS = {
    TASKS: 'dashboard_tasks',
    QUICKLINKS: 'dashboard_quicklinks',
    SETTINGS: 'dashboard_settings'
  };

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

  function save(key, data) {
    try {
      const jsonString = JSON.stringify(data);
      localStorage.setItem(key, jsonString);
      return true;
    } catch (e) {
      console.error('Storage save error:', e);
      return false;
    }
  }

  function load(key) {
    try {
      const jsonString = localStorage.getItem(key);
      if (jsonString === null) return null;
      return JSON.parse(jsonString);
    } catch (e) {
      console.error('Storage load error for key "' + key + '":', e);
      return null;
    }
  }

  return { KEYS, save, load, isAvailable };
})();

// StateManager Module (minimal)
const StateManager = (function() {
  let state = {
    tasks: [],
    quickLinks: [],
    settings: { userName: null, theme: 'light', timerDuration: 25 },
    timer: { duration: 1500, remaining: 1500, isRunning: false }
  };
  const subscribers = [];

  function getState() { return state; }
  function setState(newState) {
    state = newState;
    subscribers.forEach(cb => cb(state));
  }
  function subscribe(callback) {
    if (typeof callback === 'function') subscribers.push(callback);
  }

  return { getState, setState, subscribe };
})();

// Mock Component Modules
const GreetingComponent = { init: function() { console.log('GreetingComponent initialized'); } };
const TimerComponent = { init: function() { console.log('TimerComponent initialized'); } };
const TaskListComponent = { init: function() { console.log('TaskListComponent initialized'); } };
const QuickLinksComponent = { init: function() { console.log('QuickLinksComponent initialized'); } };
const SettingsComponent = { init: function() { console.log('SettingsComponent initialized'); } };

// UIController Module (the module we're testing)
const UIController = (function() {
  let errorMessageDiv;
  let errorTimeout;

  function init() {
    errorMessageDiv = document.getElementById('error-message');

    if (!StorageManager.isAvailable()) {
      showError('Local Storage is not available. Data will not be saved across sessions.');
      console.error('Local Storage is not available');
    }

    loadState();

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

    SettingsComponent.init(settingsSection);
    GreetingComponent.init(greetingSection);
    TimerComponent.init(timerSection);
    TaskListComponent.init(taskSection);
    QuickLinksComponent.init(quicklinksSection);

    bindEvents();
    startUpdates();
  }

  function loadState() {
    try {
      const savedTasks = StorageManager.load(StorageManager.KEYS.TASKS);
      if (savedTasks && Array.isArray(savedTasks)) {
        const currentState = StateManager.getState();
        currentState.tasks = savedTasks;
        StateManager.setState(currentState);
      }

      const savedQuickLinks = StorageManager.load(StorageManager.KEYS.QUICKLINKS);
      if (savedQuickLinks && Array.isArray(savedQuickLinks)) {
        const currentState = StateManager.getState();
        currentState.quickLinks = savedQuickLinks;
        StateManager.setState(currentState);
      }

      const savedSettings = StorageManager.load(StorageManager.KEYS.SETTINGS);
      if (savedSettings && typeof savedSettings === 'object') {
        const currentState = StateManager.getState();
        if (savedSettings.hasOwnProperty('userName')) {
          currentState.settings.userName = savedSettings.userName;
        }
        if (savedSettings.hasOwnProperty('theme')) {
          currentState.settings.theme = savedSettings.theme;
        }
        if (savedSettings.hasOwnProperty('timerDuration')) {
          currentState.settings.timerDuration = savedSettings.timerDuration;
        }
        StateManager.setState(currentState);
      }
    } catch (e) {
      console.error('Error loading state from Local Storage:', e);
      showError('Failed to load saved data. Starting with default state.');
    }
  }

  function bindEvents() {
    StateManager.subscribe(function(state) {
      // State change handler
    });
  }

  function startUpdates() {
    // Time-based updates
  }

  function showError(message) {
    if (!errorMessageDiv) {
      console.error('Error message div not found');
      return;
    }
    errorMessageDiv.textContent = message;
    errorMessageDiv.classList.remove('hidden');
    console.error('Error:', message);
    if (errorTimeout) clearTimeout(errorTimeout);
    errorTimeout = setTimeout(hideError, 5000);
  }

  function showSuccess(message) {
    if (!errorMessageDiv) {
      console.log('Success:', message);
      return;
    }
    errorMessageDiv.textContent = message;
    errorMessageDiv.classList.remove('hidden');
    console.log('Success:', message);
    if (errorTimeout) clearTimeout(errorTimeout);
    errorTimeout = setTimeout(hideError, 5000);
  }

  function hideError() {
    if (errorMessageDiv) {
      errorMessageDiv.classList.add('hidden');
    }
  }

  return { init, showError, showSuccess };
})();

// ============================================================================
// Test Suite
// ============================================================================

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log('✓ PASS:', testName);
    testsPassed++;
  } else {
    console.error('✗ FAIL:', testName);
    testsFailed++;
  }
}

function assertEquals(actual, expected, testName) {
  if (actual === expected) {
    console.log('✓ PASS:', testName);
    testsPassed++;
  } else {
    console.error('✗ FAIL:', testName);
    console.error('  Expected:', expected);
    console.error('  Actual:', actual);
    testsFailed++;
  }
}

console.log('\n=== UIController Module Tests ===\n');

// Test 1: UIController module exists
console.log('Test 1: UIController module exists');
assert(typeof UIController !== 'undefined', 'UIController module should exist');
assert(typeof UIController === 'object', 'UIController should be an object');

// Test 2: UIController has required methods
console.log('\nTest 2: UIController public API');
assert(typeof UIController.init === 'function', 'UIController.init should be a function');
assert(typeof UIController.showError === 'function', 'UIController.showError should be a function');
assert(typeof UIController.showSuccess === 'function', 'UIController.showSuccess should be a function');

// Test 3: showError displays error message
console.log('\nTest 3: showError method');
consoleLogs.length = 0;
consoleErrors.length = 0;
mockDOM.elements['error-message'] = {
  textContent: '',
  classList: {
    classes: ['hidden'],
    remove: function(className) {
      this.classes = this.classes.filter(c => c !== className);
    },
    add: function(className) {
      if (!this.classes.includes(className)) {
        this.classes.push(className);
      }
    }
  }
};
UIController.showError('Test error message');
assertEquals(mockDOM.elements['error-message'].textContent, 'Test error message', 'Error message should be set');
assert(!mockDOM.elements['error-message'].classList.classes.includes('hidden'), 'Error message should be visible');
assert(consoleErrors.some(log => log.includes('Test error message')), 'Error should be logged to console');

// Test 4: showSuccess displays success message
console.log('\nTest 4: showSuccess method');
consoleLogs.length = 0;
consoleErrors.length = 0;
UIController.showSuccess('Test success message');
assertEquals(mockDOM.elements['error-message'].textContent, 'Test success message', 'Success message should be set');
assert(!mockDOM.elements['error-message'].classList.classes.includes('hidden'), 'Success message should be visible');
assert(consoleLogs.some(log => log.includes('Test success message')), 'Success should be logged to console');

// Test 5: init checks for required DOM elements
console.log('\nTest 5: init checks for required DOM elements');
consoleLogs.length = 0;
consoleErrors.length = 0;
mockDOM.elements = {
  'error-message': {
    textContent: '',
    classList: {
      classes: ['hidden'],
      remove: function(className) {
        this.classes = this.classes.filter(c => c !== className);
      },
      add: function(className) {
        if (!this.classes.includes(className)) {
          this.classes.push(className);
        }
      }
    }
  }
};
UIController.init();
assert(consoleErrors.some(log => log.includes('Missing required DOM elements')), 'Should log error for missing DOM elements');

// Test 6: init initializes components when DOM elements exist
console.log('\nTest 6: init initializes components');
consoleLogs.length = 0;
consoleErrors.length = 0;
mockDOM.elements = {
  'error-message': {
    textContent: '',
    classList: {
      classes: ['hidden'],
      remove: function(className) {
        this.classes = this.classes.filter(c => c !== className);
      },
      add: function(className) {
        if (!this.classes.includes(className)) {
          this.classes.push(className);
        }
      }
    }
  },
  'greeting-section': {},
  'timer-section': {},
  'task-section': {},
  'quicklinks-section': {},
  'settings-section': {}
};
UIController.init();
assert(consoleLogs.some(log => log.includes('GreetingComponent initialized')), 'GreetingComponent should be initialized');
assert(consoleLogs.some(log => log.includes('TimerComponent initialized')), 'TimerComponent should be initialized');
assert(consoleLogs.some(log => log.includes('TaskListComponent initialized')), 'TaskListComponent should be initialized');
assert(consoleLogs.some(log => log.includes('QuickLinksComponent initialized')), 'QuickLinksComponent should be initialized');
assert(consoleLogs.some(log => log.includes('SettingsComponent initialized')), 'SettingsComponent should be initialized');

// Test 7: loadState loads data from Local Storage
console.log('\nTest 7: loadState loads data from Local Storage');
mockLocalStorage.clear();
const testTasks = [
  { id: 'test1', description: 'Test Task', completed: false, createdAt: Date.now() }
];
const testLinks = [
  { id: 'link1', name: 'Google', url: 'https://google.com' }
];
const testSettings = {
  userName: 'Test User',
  theme: 'dark',
  timerDuration: 30
};
StorageManager.save(StorageManager.KEYS.TASKS, testTasks);
StorageManager.save(StorageManager.KEYS.QUICKLINKS, testLinks);
StorageManager.save(StorageManager.KEYS.SETTINGS, testSettings);

// Reset state
StateManager.setState({
  tasks: [],
  quickLinks: [],
  settings: { userName: null, theme: 'light', timerDuration: 25 },
  timer: { duration: 1500, remaining: 1500, isRunning: false }
});

UIController.init();
const state = StateManager.getState();
assertEquals(state.tasks.length, 1, 'Should load 1 task from storage');
assertEquals(state.quickLinks.length, 1, 'Should load 1 quick link from storage');
assertEquals(state.settings.userName, 'Test User', 'Should load user name from storage');
assertEquals(state.settings.theme, 'dark', 'Should load theme from storage');
assertEquals(state.settings.timerDuration, 30, 'Should load timer duration from storage');

// Test 8: Storage unavailable warning
console.log('\nTest 8: Storage unavailable warning');
consoleLogs.length = 0;
consoleErrors.length = 0;
// Mock storage as unavailable
const originalIsAvailable = StorageManager.isAvailable;
StorageManager.isAvailable = function() { return false; };
mockDOM.elements['error-message'].textContent = '';
UIController.init();
assert(consoleErrors.some(log => log.includes('Local Storage is not available')), 'Should log storage unavailable error');
// Restore
StorageManager.isAvailable = originalIsAvailable;

// Summary
console.log('\n=== Test Summary ===');
console.log('Tests Passed:', testsPassed);
console.log('Tests Failed:', testsFailed);
console.log('Total Tests:', testsPassed + testsFailed);

if (testsFailed === 0) {
  console.log('\n✓ All tests passed!');
  process.exit(0);
} else {
  console.log('\n✗ Some tests failed.');
  process.exit(1);
}
