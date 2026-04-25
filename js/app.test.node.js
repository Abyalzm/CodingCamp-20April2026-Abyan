// ============================================================================
// Node.js Test Runner for Utility Functions and Storage Manager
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

// Load the app.js module
const fs = require('fs');
const path = require('path');
const appCode = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
eval(appCode);

// Load and run tests
const testCode = fs.readFileSync(path.join(__dirname, 'app.test.js'), 'utf8');
eval(testCode);
