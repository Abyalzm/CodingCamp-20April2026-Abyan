/**
 * Quick Links Component Unit Tests
 * Tests for Task 9: Quick Links Component
 */

// Mock DOM and browser APIs
global.document = {
  getElementById: function(id) {
    return null;
  },
  querySelector: function(selector) {
    return null;
  },
  createElement: function(tag) {
    return {
      className: '',
      textContent: '',
      dataset: {},
      style: {},
      appendChild: function() {},
      addEventListener: function() {},
      setAttribute: function() {}
    };
  },
  addEventListener: function() {}
};

global.window = {
  open: function(url, target) {
    console.log('Opening URL:', url, 'in', target);
    return true;
  }
};

global.localStorage = {
  data: {},
  setItem: function(key, value) {
    this.data[key] = value;
  },
  getItem: function(key) {
    return this.data[key] || null;
  },
  removeItem: function(key) {
    delete this.data[key];
  },
  clear: function() {
    this.data = {};
  }
};

global.console = {
  log: function() {},
  error: function() {},
  warn: function() {}
};

// Load the app.js file
const fs = require('fs');
const appCode = fs.readFileSync('./js/app.js', 'utf8');
eval(appCode);

// Test suite
let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log('✓', message);
    testsPassed++;
  } else {
    console.error('✗', message);
    testsFailed++;
  }
}

function assertEquals(actual, expected, message) {
  if (actual === expected) {
    console.log('✓', message);
    testsPassed++;
  } else {
    console.error('✗', message);
    console.error('  Expected:', expected);
    console.error('  Actual:', actual);
    testsFailed++;
  }
}

console.log('\n=== Quick Links Component Tests ===\n');

// Test 1: StateManager has quick link methods
console.log('Test 1: StateManager has quick link methods');
assert(typeof StateManager.getQuickLinks === 'function', 'getQuickLinks method exists');
assert(typeof StateManager.addQuickLink === 'function', 'addQuickLink method exists');
assert(typeof StateManager.deleteQuickLink === 'function', 'deleteQuickLink method exists');

// Test 2: Add quick link with valid inputs
console.log('\nTest 2: Add quick link with valid inputs');
const initialCount = StateManager.getQuickLinks().length;
const newLink = StateManager.addQuickLink('Google', 'https://www.google.com');
assert(newLink !== null, 'addQuickLink returns link object');
assert(newLink.name === 'Google', 'Link name is correct');
assert(newLink.url === 'https://www.google.com', 'Link URL is correct');
assert(typeof newLink.id === 'string', 'Link has ID');
assertEquals(StateManager.getQuickLinks().length, initialCount + 1, 'Link count increased by 1');

// Test 3: URL auto-prefix with https://
console.log('\nTest 3: URL auto-prefix with https://');
const linkWithoutProtocol = StateManager.addQuickLink('GitHub', 'github.com');
assert(linkWithoutProtocol !== null, 'Link created without protocol');
assert(linkWithoutProtocol.url.startsWith('https://'), 'URL has https:// prefix');
assertEquals(linkWithoutProtocol.url, 'https://github.com', 'URL is correctly prefixed');

// Test 4: Validate empty name
console.log('\nTest 4: Validate empty name');
const beforeCount = StateManager.getQuickLinks().length;
const emptyNameLink = StateManager.addQuickLink('', 'https://example.com');
assert(emptyNameLink === null, 'Empty name rejected');
assertEquals(StateManager.getQuickLinks().length, beforeCount, 'Link count unchanged');

// Test 5: Validate empty URL
console.log('\nTest 5: Validate empty URL');
const beforeCount2 = StateManager.getQuickLinks().length;
const emptyUrlLink = StateManager.addQuickLink('Test', '');
assert(emptyUrlLink === null, 'Empty URL rejected');
assertEquals(StateManager.getQuickLinks().length, beforeCount2, 'Link count unchanged');

// Test 6: Validate whitespace-only name
console.log('\nTest 6: Validate whitespace-only name');
const beforeCount3 = StateManager.getQuickLinks().length;
const whitespaceNameLink = StateManager.addQuickLink('   ', 'https://example.com');
assert(whitespaceNameLink === null, 'Whitespace-only name rejected');
assertEquals(StateManager.getQuickLinks().length, beforeCount3, 'Link count unchanged');

// Test 7: Validate invalid URL
console.log('\nTest 7: Validate invalid URL');
const beforeCount4 = StateManager.getQuickLinks().length;
const invalidUrlLink = StateManager.addQuickLink('Invalid', 'not a url');
assert(invalidUrlLink === null, 'Invalid URL rejected');
assertEquals(StateManager.getQuickLinks().length, beforeCount4, 'Link count unchanged');

// Test 8: Validate name length limit (50 characters)
console.log('\nTest 8: Validate name length limit');
const longName = 'a'.repeat(51);
const longNameLink = StateManager.addQuickLink(longName, 'https://example.com');
assert(longNameLink === null, 'Name exceeding 50 characters rejected');

// Test 9: Delete quick link
console.log('\nTest 9: Delete quick link');
const links = StateManager.getQuickLinks();
if (links.length > 0) {
  const linkToDelete = links[0];
  const beforeDeleteCount = links.length;
  const deleteResult = StateManager.deleteQuickLink(linkToDelete.id);
  assert(deleteResult === true, 'deleteQuickLink returns true');
  assertEquals(StateManager.getQuickLinks().length, beforeDeleteCount - 1, 'Link count decreased by 1');
  
  // Verify link is actually deleted
  const remainingLinks = StateManager.getQuickLinks();
  const stillExists = remainingLinks.some(link => link.id === linkToDelete.id);
  assert(!stillExists, 'Deleted link no longer exists');
} else {
  console.log('  Skipped: No links to delete');
}

// Test 10: Delete non-existent link
console.log('\nTest 10: Delete non-existent link');
const beforeCount5 = StateManager.getQuickLinks().length;
const deleteResult = StateManager.deleteQuickLink('non-existent-id');
assert(deleteResult === false, 'deleteQuickLink returns false for non-existent ID');
assertEquals(StateManager.getQuickLinks().length, beforeCount5, 'Link count unchanged');

// Test 11: Persistence to Local Storage
console.log('\nTest 11: Persistence to Local Storage');
const currentLinks = StateManager.getQuickLinks();
const storedLinks = JSON.parse(localStorage.getItem('dashboard_quicklinks'));
assert(storedLinks !== null, 'Links stored in localStorage');
assertEquals(JSON.stringify(currentLinks), JSON.stringify(storedLinks), 'Stored links match state');

// Test 12: URL validation with various formats
console.log('\nTest 12: URL validation with various formats');
const validUrls = [
  'https://example.com',
  'http://example.com',
  'https://www.example.com',
  'https://example.com/path',
  'https://example.com/path?query=value',
  'example.com',
  'www.example.com'
];

validUrls.forEach(url => {
  const link = StateManager.addQuickLink('Test', url);
  assert(link !== null, `Valid URL accepted: ${url}`);
  if (link) {
    StateManager.deleteQuickLink(link.id); // Clean up
  }
});

// Test 13: Utils.validateURL function
console.log('\nTest 13: Utils.validateURL function');
assert(typeof Utils.validateURL === 'function', 'validateURL function exists');
assert(Utils.validateURL('example.com') === 'https://example.com', 'Auto-prefix works');
assert(Utils.validateURL('https://example.com') === 'https://example.com', 'Existing protocol preserved');
assert(Utils.validateURL('') === null, 'Empty URL returns null');
assert(Utils.validateURL('not a url') === null, 'Invalid URL returns null');

// Test 14: QuickLinksComponent exists
console.log('\nTest 14: QuickLinksComponent exists');
assert(typeof QuickLinksComponent === 'object', 'QuickLinksComponent is defined');
assert(typeof QuickLinksComponent.init === 'function', 'init method exists');
assert(typeof QuickLinksComponent.render === 'function', 'render method exists');
assert(typeof QuickLinksComponent.addLink === 'function', 'addLink method exists');
assert(typeof QuickLinksComponent.deleteLink === 'function', 'deleteLink method exists');
assert(typeof QuickLinksComponent.openLink === 'function', 'openLink method exists');

// Test 15: Multiple quick links
console.log('\nTest 15: Multiple quick links');
// Clear existing links
StateManager.getQuickLinks().forEach(link => StateManager.deleteQuickLink(link.id));

const link1 = StateManager.addQuickLink('Link 1', 'https://link1.com');
const link2 = StateManager.addQuickLink('Link 2', 'https://link2.com');
const link3 = StateManager.addQuickLink('Link 3', 'https://link3.com');

assertEquals(StateManager.getQuickLinks().length, 3, 'Three links added');
assert(link1.id !== link2.id, 'Links have unique IDs');
assert(link2.id !== link3.id, 'Links have unique IDs');

// Summary
console.log('\n=== Test Summary ===');
console.log(`Total tests: ${testsPassed + testsFailed}`);
console.log(`Passed: ${testsPassed}`);
console.log(`Failed: ${testsFailed}`);

if (testsFailed === 0) {
  console.log('\n✓ All tests passed!');
  process.exit(0);
} else {
  console.log('\n✗ Some tests failed');
  process.exit(1);
}
