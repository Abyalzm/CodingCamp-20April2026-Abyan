/**
 * Node.js Test for Settings Component (Task 11)
 * Tests the SettingsComponent module functionality
 */

// Mock DOM and browser APIs
global.document = {
  body: {
    classList: {
      classes: ['theme-light'],
      add: function(className) {
        if (!this.classes.includes(className)) {
          this.classes.push(className);
        }
      },
      remove: function(...classNames) {
        classNames.forEach(className => {
          const index = this.classes.indexOf(className);
          if (index > -1) {
            this.classes.splice(index, 1);
          }
        });
      },
      contains: function(className) {
        return this.classes.includes(className);
      }
    }
  },
  getElementById: function(id) {
    return null; // Mock implementation
  },
  querySelector: function(selector) {
    return null; // Mock implementation
  },
  createElement: function(tag) {
    return {
      type: '',
      id: '',
      className: '',
      textContent: '',
      value: '',
      style: {},
      dataset: {},
      addEventListener: function() {},
      appendChild: function() {},
      setAttribute: function() {}
    };
  },
  addEventListener: function() {}
};

global.window = {
  open: function() {}
};

global.localStorage = {
  storage: {},
  setItem: function(key, value) {
    this.storage[key] = value;
  },
  getItem: function(key) {
    return this.storage[key] || null;
  },
  removeItem: function(key) {
    delete this.storage[key];
  }
};

global.setInterval = function() { return 1; };
global.clearInterval = function() {};

// Load the app.js file
const fs = require('fs');
const path = require('path');
const appCode = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
eval(appCode);

// Test Suite
console.log('=== Settings Component Tests (Task 11) ===\n');

let testsPassed = 0;
let testsFailed = 0;

function test(name, fn) {
  try {
    fn();
    console.log('✓ PASS:', name);
    testsPassed++;
  } catch (error) {
    console.log('✗ FAIL:', name);
    console.log('  Error:', error.message);
    testsFailed++;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

// Test 11.1: Theme Toggle Functionality
console.log('--- Subtask 11.1: Theme Toggle Functionality ---');

test('SettingsComponent module exists', () => {
  assert(typeof SettingsComponent !== 'undefined', 'SettingsComponent should be defined');
  assert(typeof SettingsComponent.init === 'function', 'SettingsComponent.init should be a function');
  assert(typeof SettingsComponent.toggleTheme === 'function', 'SettingsComponent.toggleTheme should be a function');
  assert(typeof SettingsComponent.applyTheme === 'function', 'SettingsComponent.applyTheme should be a function');
});

test('applyTheme adds correct CSS class', () => {
  // Reset body classes
  document.body.classList.classes = [];
  
  SettingsComponent.applyTheme('light');
  assert(document.body.classList.contains('theme-light'), 'Body should have theme-light class');
  assert(!document.body.classList.contains('theme-dark'), 'Body should not have theme-dark class');
  
  SettingsComponent.applyTheme('dark');
  assert(document.body.classList.contains('theme-dark'), 'Body should have theme-dark class');
  assert(!document.body.classList.contains('theme-light'), 'Body should not have theme-light class');
});

test('toggleTheme switches between themes', () => {
  // Set initial theme to light
  StateManager.updateSettings({ theme: 'light' });
  document.body.classList.classes = ['theme-light'];
  
  SettingsComponent.toggleTheme();
  const settings = StateManager.getSettings();
  assert(settings.theme === 'dark', 'Theme should be dark after toggle');
  
  SettingsComponent.toggleTheme();
  const settings2 = StateManager.getSettings();
  assert(settings2.theme === 'light', 'Theme should be light after second toggle');
});

test('theme persists to Local Storage', () => {
  StateManager.updateSettings({ theme: 'dark' });
  const saved = localStorage.getItem('dashboard_settings');
  assert(saved !== null, 'Settings should be saved to localStorage');
  const parsed = JSON.parse(saved);
  assert(parsed.theme === 'dark', 'Saved theme should be dark');
});

// Test 11.2: User Name Customization
console.log('\n--- Subtask 11.2: User Name Customization ---');

test('setUserName updates StateManager', () => {
  SettingsComponent.setUserName('John Doe');
  const settings = StateManager.getSettings();
  assert(settings.userName === 'John Doe', 'User name should be set to John Doe');
});

test('setUserName validates input', () => {
  // Test empty string
  SettingsComponent.setUserName('   ');
  const settings1 = StateManager.getSettings();
  assert(settings1.userName === 'John Doe', 'Empty string should not update user name');
  
  // Test max length (51 characters)
  const longName = 'a'.repeat(51);
  SettingsComponent.setUserName(longName);
  const settings2 = StateManager.getSettings();
  assert(settings2.userName === 'John Doe', 'Name exceeding 50 chars should not update');
  
  // Test valid name
  SettingsComponent.setUserName('Jane Smith');
  const settings3 = StateManager.getSettings();
  assert(settings3.userName === 'Jane Smith', 'Valid name should update');
});

test('clearUserName sets userName to null', () => {
  SettingsComponent.setUserName('Test User');
  assert(StateManager.getSettings().userName === 'Test User', 'User name should be set');
  
  SettingsComponent.clearUserName();
  assert(StateManager.getSettings().userName === null, 'User name should be null after clear');
});

test('user name persists to Local Storage', () => {
  SettingsComponent.setUserName('Alice');
  const saved = localStorage.getItem('dashboard_settings');
  assert(saved !== null, 'Settings should be saved to localStorage');
  const parsed = JSON.parse(saved);
  assert(parsed.userName === 'Alice', 'Saved user name should be Alice');
});

// Test 11.3: Timer Duration Configuration
console.log('\n--- Subtask 11.3: Timer Duration Configuration ---');

test('timer duration updates StateManager', () => {
  StateManager.updateSettings({ timerDuration: 30 });
  const settings = StateManager.getSettings();
  assert(settings.timerDuration === 30, 'Timer duration should be 30');
});

test('timer duration validates range', () => {
  // Test valid range
  const result1 = StateManager.updateSettings({ timerDuration: 1 });
  assert(result1 !== null, 'Duration of 1 should be valid');
  assert(result1.timerDuration === 1, 'Duration should be 1');
  
  const result2 = StateManager.updateSettings({ timerDuration: 120 });
  assert(result2 !== null, 'Duration of 120 should be valid');
  assert(result2.timerDuration === 120, 'Duration should be 120');
  
  // Test invalid range
  const result3 = StateManager.updateSettings({ timerDuration: 0 });
  assert(result3 === null, 'Duration of 0 should be invalid');
  
  const result4 = StateManager.updateSettings({ timerDuration: 121 });
  assert(result4 === null, 'Duration of 121 should be invalid');
  
  // Verify duration didn't change
  const settings = StateManager.getSettings();
  assert(settings.timerDuration === 120, 'Duration should still be 120');
});

test('timer duration persists to Local Storage', () => {
  StateManager.updateSettings({ timerDuration: 45 });
  const saved = localStorage.getItem('dashboard_settings');
  assert(saved !== null, 'Settings should be saved to localStorage');
  const parsed = JSON.parse(saved);
  assert(parsed.timerDuration === 45, 'Saved timer duration should be 45');
});

test('timer duration must be integer', () => {
  const result1 = StateManager.updateSettings({ timerDuration: 25.5 });
  assert(result1 === null, 'Decimal duration should be invalid');
  
  const result2 = StateManager.updateSettings({ timerDuration: 'abc' });
  assert(result2 === null, 'String duration should be invalid');
});

// Test Integration
console.log('\n--- Integration Tests ---');

test('settings load from Local Storage on init', () => {
  // Set up localStorage with settings
  localStorage.setItem('dashboard_settings', JSON.stringify({
    userName: 'Test User',
    theme: 'dark',
    timerDuration: 50
  }));
  
  // Clear current state
  const state = StateManager.getState();
  state.settings = {
    userName: null,
    theme: 'light',
    timerDuration: 25
  };
  StateManager.setState(state);
  
  // Simulate loading settings (this would happen in SettingsComponent.init)
  const savedSettings = StorageManager.load(StorageManager.KEYS.SETTINGS);
  if (savedSettings) {
    StateManager.updateSettings(savedSettings);
  }
  
  const settings = StateManager.getSettings();
  assert(settings.userName === 'Test User', 'User name should be loaded');
  assert(settings.theme === 'dark', 'Theme should be loaded');
  assert(settings.timerDuration === 50, 'Timer duration should be loaded');
});

test('default settings when no localStorage data', () => {
  // Clear localStorage
  localStorage.removeItem('dashboard_settings');
  
  // Reset state to defaults
  const state = StateManager.getState();
  state.settings = {
    userName: null,
    theme: 'light',
    timerDuration: 25
  };
  StateManager.setState(state);
  
  const settings = StateManager.getSettings();
  assert(settings.userName === null, 'Default user name should be null');
  assert(settings.theme === 'light', 'Default theme should be light');
  assert(settings.timerDuration === 25, 'Default timer duration should be 25');
});

// Summary
console.log('\n=== Test Summary ===');
console.log('Total Tests:', testsPassed + testsFailed);
console.log('Passed:', testsPassed);
console.log('Failed:', testsFailed);

if (testsFailed === 0) {
  console.log('\n✓ All tests passed!');
  process.exit(0);
} else {
  console.log('\n✗ Some tests failed!');
  process.exit(1);
}
