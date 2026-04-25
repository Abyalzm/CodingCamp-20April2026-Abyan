// ============================================================================
// Node.js Test Runner for Task List Component
// ============================================================================

// Mock localStorage for Node.js environment
global.localStorage = {
  data: {},
  setItem(key, value) {
    this.data[key] = value;
  },
  getItem(key) {
    return this.data[key] || null;
  },
  removeItem(key) {
    delete this.data[key];
  },
  clear() {
    this.data = {};
  }
};

// Mock DOM for Node.js environment
class MockElement {
  constructor(tagName = 'div') {
    this.tagName = tagName;
    this.id = '';
    this.className = '';
    this.textContent = '';
    this.innerHTML = '';
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.checked = false;
    this.type = '';
    this.value = '';
    this.classList = {
      add: (className) => {
        if (!this.className.includes(className)) {
          this.className += (this.className ? ' ' : '') + className;
        }
      },
      remove: (className) => {
        this.className = this.className.replace(className, '').trim();
      },
      contains: (className) => {
        return this.className.includes(className);
      }
    };
    this._eventListeners = {};
  }

  querySelector(selector) {
    // Simple mock - return a new element
    const el = new MockElement();
    el.id = selector.replace('#', '').replace('.', '');
    return el;
  }

  querySelectorAll(selector) {
    return [];
  }

  addEventListener(event, handler) {
    if (!this._eventListeners[event]) {
      this._eventListeners[event] = [];
    }
    this._eventListeners[event].push(handler);
  }

  appendChild(child) {
    this.children.push(child);
  }

  removeChild(child) {
    const index = this.children.indexOf(child);
    if (index > -1) {
      this.children.splice(index, 1);
    }
  }
}

global.document = {
  body: new MockElement('body'),
  
  createElement(tagName) {
    return new MockElement(tagName);
  },
  
  getElementById(id) {
    const el = new MockElement();
    el.id = id;
    return el;
  },
  
  querySelector(selector) {
    return this.getElementById(selector.replace('#', ''));
  },
  
  addEventListener() {}
};

// Mock setInterval and clearInterval
global.setInterval = function(fn, delay) {
  return 1; // Return a mock interval ID
};

global.clearInterval = function(id) {
  // Do nothing
};

// Load the app.js module
const fs = require('fs');
const path = require('path');
const appCode = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
eval(appCode);

console.log('='.repeat(60));
console.log('Task List Component - Node.js Test Runner');
console.log('='.repeat(60));
console.log('');

// Run basic tests
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log('✓', name);
    passed++;
  } catch (error) {
    console.log('✗', name);
    console.log('  Error:', error.message);
    failed++;
  }
}

function expect(actual) {
  return {
    toBe(expected) {
      if (actual !== expected) {
        throw new Error(`Expected ${JSON.stringify(expected)} but got ${JSON.stringify(actual)}`);
      }
    },
    toBeTruthy() {
      if (!actual) {
        throw new Error(`Expected ${actual} to be truthy`);
      }
    },
    toBeGreaterThan(expected) {
      if (actual <= expected) {
        throw new Error(`Expected ${actual} to be greater than ${expected}`);
      }
    }
  };
}

// Test Suite
console.log('Component Structure Tests:');
console.log('-'.repeat(60));

test('TaskListComponent is defined', () => {
  expect(typeof TaskListComponent !== 'undefined').toBeTruthy();
});

test('TaskListComponent has init method', () => {
  expect(typeof TaskListComponent.init === 'function').toBeTruthy();
});

test('TaskListComponent has render method', () => {
  expect(typeof TaskListComponent.render === 'function').toBeTruthy();
});

test('TaskListComponent has addTask method', () => {
  expect(typeof TaskListComponent.addTask === 'function').toBeTruthy();
});

test('TaskListComponent has editTask method', () => {
  expect(typeof TaskListComponent.editTask === 'function').toBeTruthy();
});

test('TaskListComponent has toggleTask method', () => {
  expect(typeof TaskListComponent.toggleTask === 'function').toBeTruthy();
});

test('TaskListComponent has deleteTask method', () => {
  expect(typeof TaskListComponent.deleteTask === 'function').toBeTruthy();
});

console.log('');
console.log('Integration Tests:');
console.log('-'.repeat(60));

test('StateManager has task methods', () => {
  expect(typeof StateManager.getTasks === 'function').toBeTruthy();
  expect(typeof StateManager.addTask === 'function').toBeTruthy();
  expect(typeof StateManager.updateTask === 'function').toBeTruthy();
  expect(typeof StateManager.deleteTask === 'function').toBeTruthy();
});

test('Can add task via StateManager', () => {
  // Clear state
  const state = StateManager.getState();
  state.tasks = [];
  StateManager.setState(state);
  
  // Add task
  const task = StateManager.addTask('Test task');
  expect(task !== null).toBeTruthy();
  expect(task.description).toBe('Test task');
  
  // Verify in state
  const tasks = StateManager.getTasks();
  expect(tasks.length).toBe(1);
});

test('Can toggle task completion', () => {
  // Clear state
  const state = StateManager.getState();
  state.tasks = [];
  StateManager.setState(state);
  
  // Add task
  const task = StateManager.addTask('Toggle test');
  expect(task.completed).toBe(false);
  
  // Toggle
  const updated = StateManager.updateTask(task.id, { completed: true });
  expect(updated.completed).toBe(true);
});

test('Can delete task', () => {
  // Clear state
  const state = StateManager.getState();
  state.tasks = [];
  StateManager.setState(state);
  
  // Add task
  const task = StateManager.addTask('Delete test');
  expect(StateManager.getTasks().length).toBe(1);
  
  // Delete
  const success = StateManager.deleteTask(task.id);
  expect(success).toBeTruthy();
  expect(StateManager.getTasks().length).toBe(0);
});

test('Tasks persist to Local Storage', () => {
  // Clear storage
  localStorage.clear();
  
  // Clear state
  const state = StateManager.getState();
  state.tasks = [];
  StateManager.setState(state);
  
  // Add task
  StateManager.addTask('Persistent task');
  
  // Check storage
  const saved = StorageManager.load(StorageManager.KEYS.TASKS);
  expect(saved !== null).toBeTruthy();
  expect(saved.length).toBe(1);
  expect(saved[0].description).toBe('Persistent task');
});

console.log('');
console.log('='.repeat(60));
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('='.repeat(60));

if (failed > 0) {
  process.exit(1);
}
