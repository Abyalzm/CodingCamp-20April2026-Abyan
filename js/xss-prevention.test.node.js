/**
 * XSS Prevention Tests
 * Tests for Task 13: Add input sanitization and XSS prevention
 * 
 * Requirements: NFR-1, Security Considerations
 */

// Mock DOM environment
global.document = {
  body: {
    classList: {
      add: function() {},
      remove: function() {}
    }
  },
  getElementById: function(id) {
    return null;
  },
  querySelector: function(selector) {
    return null;
  },
  createElement: function(tag) {
    return {
      type: '',
      className: '',
      textContent: '',
      value: '',
      checked: false,
      dataset: {},
      style: {},
      classList: {
        add: function() {},
        remove: function() {},
        contains: function() { return false; }
      },
      setAttribute: function() {},
      appendChild: function() {},
      addEventListener: function() {}
    };
  },
  addEventListener: function() {}
};

global.window = {
  addEventListener: function() {},
  open: function() {}
};

global.localStorage = {
  getItem: function() { return null; },
  setItem: function() {},
  removeItem: function() {}
};

global.console = {
  log: function() {},
  error: function() {}
};

// Load the application code
const fs = require('fs');
const path = require('path');
const appCode = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
eval(appCode);

// Test suite
console.log('Running XSS Prevention Tests...\n');

let passedTests = 0;
let failedTests = 0;

function test(description, fn) {
  try {
    fn();
    console.log('✓ ' + description);
    passedTests++;
  } catch (error) {
    console.log('✗ ' + description);
    console.log('  Error: ' + error.message);
    failedTests++;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(message || 'Expected ' + expected + ' but got ' + actual);
  }
}

// ============================================================================
// Test 1: Utils.sanitizeInput() - HTML Escaping
// ============================================================================

console.log('Test Suite 1: Utils.sanitizeInput() - HTML Escaping\n');

test('Should escape < character', function() {
  const result = Utils.sanitizeInput('<script>');
  assert(result.includes('&lt;'), 'Should contain &lt;');
  assert(!result.includes('<'), 'Should not contain <');
});

test('Should escape > character', function() {
  const result = Utils.sanitizeInput('<script>');
  assert(result.includes('&gt;'), 'Should contain &gt;');
  assert(!result.includes('>'), 'Should not contain >');
});

test('Should escape & character', function() {
  const result = Utils.sanitizeInput('Tom & Jerry');
  assert(result.includes('&amp;'), 'Should contain &amp;');
});

test('Should escape " character', function() {
  const result = Utils.sanitizeInput('Say "hello"');
  assert(result.includes('&quot;'), 'Should contain &quot;');
  assert(!result.includes('"'), 'Should not contain "');
});

test('Should escape \' character', function() {
  const result = Utils.sanitizeInput("It's working");
  assert(result.includes('&#39;'), 'Should contain &#39;');
});

test('Should escape / character', function() {
  const result = Utils.sanitizeInput('</script>');
  assert(result.includes('&#x2F;'), 'Should contain &#x2F;');
});

test('Should escape XSS script tag', function() {
  const malicious = '<script>alert("xss")</script>';
  const result = Utils.sanitizeInput(malicious);
  assert(!result.includes('<script>'), 'Should not contain <script>');
  assert(!result.includes('</script>'), 'Should not contain </script>');
  assert(result.includes('&lt;script&gt;'), 'Should contain escaped script tag');
});

test('Should escape XSS img tag with onerror', function() {
  const malicious = '<img src=x onerror="alert(\'xss\')">';
  const result = Utils.sanitizeInput(malicious);
  assert(!result.includes('<img'), 'Should not contain <img');
  assert(result.includes('&lt;img'), 'Should contain escaped img tag');
});

test('Should escape XSS with event handlers', function() {
  const malicious = '<div onclick="alert(\'xss\')">Click me</div>';
  const result = Utils.sanitizeInput(malicious);
  assert(!result.includes('<div'), 'Should not contain <div');
  assert(!result.includes('onclick'), 'Should escape onclick handler');
});

test('Should handle empty string', function() {
  const result = Utils.sanitizeInput('');
  assertEqual(result, '', 'Should return empty string');
});

test('Should handle null input', function() {
  const result = Utils.sanitizeInput(null);
  assertEqual(result, '', 'Should return empty string for null');
});

test('Should handle undefined input', function() {
  const result = Utils.sanitizeInput(undefined);
  assertEqual(result, '', 'Should return empty string for undefined');
});

test('Should trim whitespace', function() {
  const result = Utils.sanitizeInput('  hello  ');
  assertEqual(result, 'hello', 'Should trim whitespace');
});

// ============================================================================
// Test 2: Utils.validateURL() - URL Validation and Dangerous Protocol Blocking
// ============================================================================

console.log('\nTest Suite 2: Utils.validateURL() - URL Validation\n');

test('Should accept valid HTTP URL', function() {
  const result = Utils.validateURL('http://example.com');
  assertEqual(result, 'http://example.com', 'Should accept HTTP URL');
});

test('Should accept valid HTTPS URL', function() {
  const result = Utils.validateURL('https://example.com');
  assertEqual(result, 'https://example.com', 'Should accept HTTPS URL');
});

test('Should add https:// to URL without protocol', function() {
  const result = Utils.validateURL('example.com');
  assertEqual(result, 'https://example.com', 'Should add https:// prefix');
});

test('Should block javascript: protocol', function() {
  const result = Utils.validateURL('javascript:alert("xss")');
  assertEqual(result, null, 'Should block javascript: protocol');
});

test('Should block data: protocol', function() {
  const result = Utils.validateURL('data:text/html,<script>alert("xss")</script>');
  assertEqual(result, null, 'Should block data: protocol');
});

test('Should block vbscript: protocol', function() {
  const result = Utils.validateURL('vbscript:msgbox("xss")');
  assertEqual(result, null, 'Should block vbscript: protocol');
});

test('Should block file: protocol', function() {
  const result = Utils.validateURL('file:///etc/passwd');
  assertEqual(result, null, 'Should block file: protocol');
});

test('Should block javascript: with mixed case', function() {
  const result = Utils.validateURL('JaVaScRiPt:alert("xss")');
  assertEqual(result, null, 'Should block javascript: with mixed case');
});

test('Should reject empty URL', function() {
  const result = Utils.validateURL('');
  assertEqual(result, null, 'Should reject empty URL');
});

test('Should reject null URL', function() {
  const result = Utils.validateURL(null);
  assertEqual(result, null, 'Should reject null URL');
});

test('Should reject invalid URL format', function() {
  const result = Utils.validateURL('not a url');
  assertEqual(result, null, 'Should reject invalid URL format');
});

test('Should accept URL with path', function() {
  const result = Utils.validateURL('https://example.com/path/to/page');
  assertEqual(result, 'https://example.com/path/to/page', 'Should accept URL with path');
});

test('Should accept URL with query parameters', function() {
  const result = Utils.validateURL('https://example.com?param=value');
  assertEqual(result, 'https://example.com?param=value', 'Should accept URL with query');
});

// ============================================================================
// Test 3: StateManager.addTask() - Task Description Sanitization
// ============================================================================

console.log('\nTest Suite 3: StateManager.addTask() - Task Sanitization\n');

test('Should sanitize task description with script tag', function() {
  const task = StateManager.addTask('<script>alert("xss")</script>');
  assert(task !== null, 'Should create task');
  assert(!task.description.includes('<script>'), 'Should not contain <script>');
  assert(task.description.includes('&lt;script&gt;'), 'Should contain escaped script tag');
});

test('Should sanitize task description with HTML entities', function() {
  const task = StateManager.addTask('Task with <b>bold</b> text');
  assert(task !== null, 'Should create task');
  assert(!task.description.includes('<b>'), 'Should not contain <b>');
  assert(task.description.includes('&lt;b&gt;'), 'Should contain escaped b tag');
});

test('Should sanitize task description with quotes', function() {
  const task = StateManager.addTask('Task with "quotes" and \'apostrophes\'');
  assert(task !== null, 'Should create task');
  assert(task.description.includes('&quot;'), 'Should contain &quot;');
  assert(task.description.includes('&#39;'), 'Should contain &#39;');
});

test('Should accept normal task description', function() {
  const task = StateManager.addTask('Normal task description');
  assert(task !== null, 'Should create task');
  assertEqual(task.description, 'Normal task description', 'Should preserve normal text');
});

// ============================================================================
// Test 4: StateManager.updateTask() - Task Update Sanitization
// ============================================================================

console.log('\nTest Suite 4: StateManager.updateTask() - Update Sanitization\n');

test('Should sanitize updated task description', function() {
  const task = StateManager.addTask('Original task');
  const updated = StateManager.updateTask(task.id, {
    description: '<img src=x onerror="alert(\'xss\')">'
  });
  assert(updated !== null, 'Should update task');
  assert(!updated.description.includes('<img'), 'Should not contain <img');
  assert(updated.description.includes('&lt;img'), 'Should contain escaped img tag');
});

// ============================================================================
// Test 5: StateManager.addQuickLink() - Quick Link Name Sanitization
// ============================================================================

console.log('\nTest Suite 5: StateManager.addQuickLink() - Quick Link Sanitization\n');

test('Should sanitize quick link name with script tag', function() {
  const link = StateManager.addQuickLink('<script>alert("xss")</script>', 'https://example.com');
  assert(link !== null, 'Should create quick link');
  assert(!link.name.includes('<script>'), 'Should not contain <script>');
  assert(link.name.includes('&lt;script&gt;'), 'Should contain escaped script tag');
});

test('Should sanitize quick link name with HTML', function() {
  const link = StateManager.addQuickLink('<b>Bold Link</b>', 'https://example.com');
  assert(link !== null, 'Should create quick link');
  assert(!link.name.includes('<b>'), 'Should not contain <b>');
  assert(link.name.includes('&lt;b&gt;'), 'Should contain escaped b tag');
});

test('Should block javascript: URL in quick link', function() {
  const link = StateManager.addQuickLink('Malicious Link', 'javascript:alert("xss")');
  assertEqual(link, null, 'Should reject javascript: URL');
});

test('Should block data: URL in quick link', function() {
  const link = StateManager.addQuickLink('Malicious Link', 'data:text/html,<script>alert("xss")</script>');
  assertEqual(link, null, 'Should reject data: URL');
});

test('Should accept valid quick link', function() {
  const link = StateManager.addQuickLink('Google', 'https://google.com');
  assert(link !== null, 'Should create quick link');
  assertEqual(link.name, 'Google', 'Should preserve normal name');
  assertEqual(link.url, 'https://google.com', 'Should preserve valid URL');
});

// ============================================================================
// Test 6: StateManager.updateSettings() - User Name Sanitization
// ============================================================================

console.log('\nTest Suite 6: StateManager.updateSettings() - User Name Sanitization\n');

test('Should sanitize user name with script tag', function() {
  const settings = StateManager.updateSettings({
    userName: '<script>alert("xss")</script>'
  });
  assert(settings !== null, 'Should update settings');
  assert(!settings.userName.includes('<script>'), 'Should not contain <script>');
  assert(settings.userName.includes('&lt;script&gt;'), 'Should contain escaped script tag');
});

test('Should sanitize user name with HTML', function() {
  const settings = StateManager.updateSettings({
    userName: '<b>John</b>'
  });
  assert(settings !== null, 'Should update settings');
  assert(!settings.userName.includes('<b>'), 'Should not contain <b>');
  assert(settings.userName.includes('&lt;b&gt;'), 'Should contain escaped b tag');
});

test('Should accept normal user name', function() {
  const settings = StateManager.updateSettings({
    userName: 'John Doe'
  });
  assert(settings !== null, 'Should update settings');
  assertEqual(settings.userName, 'John Doe', 'Should preserve normal name');
});

test('Should handle null user name', function() {
  const settings = StateManager.updateSettings({
    userName: null
  });
  assert(settings !== null, 'Should update settings');
  assertEqual(settings.userName, null, 'Should accept null user name');
});

// ============================================================================
// Test Results Summary
// ============================================================================

console.log('\n' + '='.repeat(60));
console.log('Test Results Summary');
console.log('='.repeat(60));
console.log('Passed: ' + passedTests);
console.log('Failed: ' + failedTests);
console.log('Total:  ' + (passedTests + failedTests));
console.log('='.repeat(60));

if (failedTests === 0) {
  console.log('\n✓ All XSS prevention tests passed!');
  process.exit(0);
} else {
  console.log('\n✗ Some tests failed. Please review the implementation.');
  process.exit(1);
}
