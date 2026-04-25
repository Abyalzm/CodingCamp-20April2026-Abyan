// ============================================================================
// Node.js Test Runner for Timer Component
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
global.document = {
  body: {
    innerHTML: ''
  },
  getElementById(id) {
    // Simple mock that returns an element-like object
    return {
      id: id,
      textContent: '',
      querySelector(selector) {
        return {
          textContent: '',
          addEventListener() {}
        };
      },
      addEventListener() {}
    };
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

// Load and run tests
const testCode = fs.readFileSync(path.join(__dirname, 'timer.test.js'), 'utf8');
eval(testCode);
