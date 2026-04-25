# Task 13: XSS Prevention - Quick Verification Guide

## Quick Start

1. **Open the test page**:
   ```
   Open verify-task13.html in your browser
   ```

2. **Run automated tests**:
   - Click "Run All Tests" button
   - Verify all 19 tests pass (green checkmarks)
   - Check summary shows: 19 passed, 0 failed

3. **Manual testing in main app**:
   ```
   Open index.html in your browser
   ```

## Manual Test Cases

### Test 1: Task Description XSS Prevention
1. In the task input field, enter:
   ```
   <script>alert('xss')</script>
   ```
2. Click "Add" button
3. **Expected**: Task appears with escaped HTML: `&lt;script&gt;alert('xss')&lt;/script&gt;`
4. **Expected**: No alert popup appears
5. **Expected**: Text is displayed as plain text, not executed

### Test 2: Quick Link Name XSS Prevention
1. In the quick link name field, enter:
   ```
   <img src=x onerror="alert('xss')">
   ```
2. In the URL field, enter: `https://example.com`
3. Click "Add" button
4. **Expected**: Link name appears with escaped HTML
5. **Expected**: No alert popup appears
6. **Expected**: Link button shows escaped text

### Test 3: Quick Link URL - JavaScript Protocol Blocking
1. In the quick link name field, enter: `Malicious Link`
2. In the URL field, enter:
   ```
   javascript:alert('xss')
   ```
3. Click "Add" button
4. **Expected**: Link is NOT created
5. **Expected**: Console shows error: "Blocked dangerous URL protocol"
6. **Expected**: Console shows error: "Invalid URL format"

### Test 4: Quick Link URL - Data URI Blocking
1. In the quick link name field, enter: `Data Attack`
2. In the URL field, enter:
   ```
   data:text/html,<script>alert('xss')</script>
   ```
3. Click "Add" button
4. **Expected**: Link is NOT created
5. **Expected**: Console shows error: "Blocked dangerous URL protocol"

### Test 5: User Name XSS Prevention
1. Click on the user name input field in settings
2. Enter:
   ```
   <b>Bold Name</b>
   ```
3. Click "Save Name" button
4. **Expected**: Greeting shows escaped HTML: `Good Morning, &lt;b&gt;Bold Name&lt;/b&gt;`
5. **Expected**: Text is displayed as plain text, not bold

### Test 6: Task Edit XSS Prevention
1. Add a normal task: `Normal Task`
2. Click "Edit" button on the task
3. In the prompt, enter:
   ```
   <script>alert('edit xss')</script>
   ```
4. Click OK
5. **Expected**: Task description shows escaped HTML
6. **Expected**: No alert popup appears

## Expected Console Output

When testing dangerous URLs, you should see:
```
Blocked dangerous URL protocol: javascript:alert('xss')
Invalid URL format
Quick link URL must be a non-empty string
```

## What to Look For

### ✅ PASS Indicators
- No alert popups appear
- HTML tags are displayed as plain text
- Escaped HTML entities visible (e.g., `&lt;`, `&gt;`)
- Dangerous URLs are rejected
- Console shows appropriate error messages
- Application continues to function normally

### ❌ FAIL Indicators
- Alert popup appears (XSS executed!)
- HTML is rendered (bold text, images, etc.)
- JavaScript protocol URLs are accepted
- No console errors for dangerous inputs
- Application crashes or behaves unexpectedly

## Browser Console Verification

Open browser DevTools (F12) and check:

1. **No JavaScript errors** during normal operation
2. **Security errors logged** when dangerous inputs are attempted
3. **No XSS warnings** from browser security features

## Test Coverage Summary

| Category | Test Cases | Status |
|----------|-----------|--------|
| HTML Escaping | 4 | ✅ |
| URL Validation | 6 | ✅ |
| Task Sanitization | 3 | ✅ |
| Quick Link Sanitization | 3 | ✅ |
| Settings Sanitization | 3 | ✅ |
| **Total** | **19** | **✅** |

## Common Issues

### Issue: Tests fail in verify-task13.html
**Solution**: Ensure `js/app.js` is loaded correctly. Check browser console for errors.

### Issue: Manual tests show HTML rendering
**Solution**: This indicates XSS vulnerability. Verify:
1. `Utils.sanitizeInput()` is being called
2. `textContent` is used instead of `innerHTML`
3. Browser cache is cleared

### Issue: Dangerous URLs are accepted
**Solution**: Verify `Utils.validateURL()` includes dangerous protocol blocking code.

## Security Checklist

- [ ] All automated tests pass (19/19)
- [ ] Script tag injection blocked
- [ ] Event handler injection blocked
- [ ] JavaScript protocol blocked
- [ ] Data URI protocol blocked
- [ ] VBScript protocol blocked
- [ ] File protocol blocked
- [ ] HTML tags are escaped
- [ ] User name is sanitized
- [ ] Task descriptions are sanitized
- [ ] Quick link names are sanitized
- [ ] Quick link URLs are validated
- [ ] Normal inputs work correctly
- [ ] No console errors for valid inputs
- [ ] Application remains functional

## Quick Verification Command

If all checkboxes above are checked, Task 13 is successfully completed! ✅

## Need Help?

If any tests fail:
1. Check `TASK13_COMPLETION_SUMMARY.md` for implementation details
2. Review `js/app.js` for sanitization code
3. Verify browser console for error messages
4. Ensure you're testing with the latest code (clear cache)

## Success Criteria

✅ **Task 13 is complete when**:
- All 19 automated tests pass
- All 6 manual test cases pass
- No XSS vulnerabilities detected
- Application functions normally with valid inputs
- Dangerous inputs are properly blocked and logged
