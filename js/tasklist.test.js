/**
 * Unit Tests for Task List Component
 * Tests the TaskListComponent module functionality
 */

describe('TaskListComponent', function() {
  let container;
  let taskForm;
  let taskInput;
  let taskList;

  beforeEach(function() {
    // Create test DOM structure
    container = document.createElement('section');
    container.id = 'task-section';
    container.innerHTML = `
      <h2>Tasks</h2>
      <form id="task-form">
        <input type="text" id="task-input" placeholder="Add a new task..." maxlength="500">
        <button type="submit">Add</button>
      </form>
      <ul id="task-list"></ul>
    `;
    document.body.appendChild(container);

    taskForm = container.querySelector('#task-form');
    taskInput = container.querySelector('#task-input');
    taskList = container.querySelector('#task-list');

    // Clear StateManager tasks
    const state = StateManager.getState();
    state.tasks = [];
    StateManager.setState(state);

    // Clear localStorage
    localStorage.clear();
  });

  afterEach(function() {
    // Clean up DOM
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    
    // Clear localStorage
    localStorage.clear();
  });

  describe('init', function() {
    it('should initialize the component with container element', function() {
      TaskListComponent.init(container);
      
      // Verify initial render
      expect(taskList.children.length).toBeGreaterThan(0);
    });

    it('should load tasks from Local Storage on init', function() {
      // Save tasks to localStorage
      const testTasks = [
        { id: '1', description: 'Test task 1', completed: false, createdAt: Date.now() },
        { id: '2', description: 'Test task 2', completed: true, createdAt: Date.now() }
      ];
      StorageManager.save(StorageManager.KEYS.TASKS, testTasks);

      // Initialize component
      TaskListComponent.init(container);

      // Verify tasks were loaded
      const loadedTasks = StateManager.getTasks();
      expect(loadedTasks.length).toBe(2);
      expect(loadedTasks[0].description).toBe('Test task 1');
      expect(loadedTasks[1].description).toBe('Test task 2');
    });

    it('should display empty state message when no tasks exist', function() {
      TaskListComponent.init(container);

      // Verify empty state message
      expect(taskList.children.length).toBe(1);
      expect(taskList.children[0].textContent).toContain('No tasks yet');
    });
  });

  describe('addTask', function() {
    beforeEach(function() {
      TaskListComponent.init(container);
    });

    it('should add a new task with valid description', function() {
      TaskListComponent.addTask('New test task');

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(1);
      expect(tasks[0].description).toBe('New test task');
      expect(tasks[0].completed).toBe(false);
    });

    it('should persist task to Local Storage', function() {
      TaskListComponent.addTask('Persistent task');

      const savedTasks = StorageManager.load(StorageManager.KEYS.TASKS);
      expect(savedTasks.length).toBe(1);
      expect(savedTasks[0].description).toBe('Persistent task');
    });

    it('should render the new task in the list', function() {
      TaskListComponent.addTask('Rendered task');

      // Should have 1 task item (no empty message)
      expect(taskList.children.length).toBe(1);
      expect(taskList.children[0].querySelector('.task-text').textContent).toBe('Rendered task');
    });

    it('should clear input field after adding task', function() {
      taskInput.value = 'Task to clear';
      TaskListComponent.addTask('Task to clear');

      expect(taskInput.value).toBe('');
    });

    it('should not add task with empty description', function() {
      TaskListComponent.addTask('');

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(0);
    });

    it('should not add task with whitespace-only description', function() {
      TaskListComponent.addTask('   ');

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(0);
    });

    it('should trim whitespace from task description', function() {
      TaskListComponent.addTask('  Trimmed task  ');

      const tasks = StateManager.getTasks();
      expect(tasks[0].description).toBe('Trimmed task');
    });
  });

  describe('editTask', function() {
    let taskId;

    beforeEach(function() {
      TaskListComponent.init(container);
      TaskListComponent.addTask('Original task');
      const tasks = StateManager.getTasks();
      taskId = tasks[0].id;
    });

    it('should update task description', function() {
      TaskListComponent.editTask(taskId, 'Updated task');

      const tasks = StateManager.getTasks();
      expect(tasks[0].description).toBe('Updated task');
    });

    it('should persist updated task to Local Storage', function() {
      TaskListComponent.editTask(taskId, 'Updated persistent task');

      const savedTasks = StorageManager.load(StorageManager.KEYS.TASKS);
      expect(savedTasks[0].description).toBe('Updated persistent task');
    });

    it('should render updated task', function() {
      TaskListComponent.editTask(taskId, 'Updated rendered task');

      expect(taskList.children[0].querySelector('.task-text').textContent).toBe('Updated rendered task');
    });

    it('should not update with empty description', function() {
      TaskListComponent.editTask(taskId, '');

      const tasks = StateManager.getTasks();
      expect(tasks[0].description).toBe('Original task');
    });

    it('should trim whitespace from new description', function() {
      TaskListComponent.editTask(taskId, '  Trimmed update  ');

      const tasks = StateManager.getTasks();
      expect(tasks[0].description).toBe('Trimmed update');
    });
  });

  describe('toggleTask', function() {
    let taskId;

    beforeEach(function() {
      TaskListComponent.init(container);
      TaskListComponent.addTask('Task to toggle');
      const tasks = StateManager.getTasks();
      taskId = tasks[0].id;
    });

    it('should toggle task completion status from false to true', function() {
      TaskListComponent.toggleTask(taskId);

      const tasks = StateManager.getTasks();
      expect(tasks[0].completed).toBe(true);
    });

    it('should toggle task completion status from true to false', function() {
      TaskListComponent.toggleTask(taskId);
      TaskListComponent.toggleTask(taskId);

      const tasks = StateManager.getTasks();
      expect(tasks[0].completed).toBe(false);
    });

    it('should persist completion status to Local Storage', function() {
      TaskListComponent.toggleTask(taskId);

      const savedTasks = StorageManager.load(StorageManager.KEYS.TASKS);
      expect(savedTasks[0].completed).toBe(true);
    });

    it('should apply completed class to task element', function() {
      TaskListComponent.toggleTask(taskId);

      expect(taskList.children[0].classList.contains('completed')).toBe(true);
    });

    it('should remove completed class when toggled back', function() {
      TaskListComponent.toggleTask(taskId);
      TaskListComponent.toggleTask(taskId);

      expect(taskList.children[0].classList.contains('completed')).toBe(false);
    });
  });

  describe('deleteTask', function() {
    let taskId;

    beforeEach(function() {
      TaskListComponent.init(container);
      TaskListComponent.addTask('Task to delete');
      const tasks = StateManager.getTasks();
      taskId = tasks[0].id;
    });

    it('should remove task from StateManager', function() {
      TaskListComponent.deleteTask(taskId);

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(0);
    });

    it('should remove task from Local Storage', function() {
      TaskListComponent.deleteTask(taskId);

      const savedTasks = StorageManager.load(StorageManager.KEYS.TASKS);
      expect(savedTasks.length).toBe(0);
    });

    it('should remove task from display', function() {
      TaskListComponent.deleteTask(taskId);

      // Should show empty state message
      expect(taskList.children.length).toBe(1);
      expect(taskList.children[0].textContent).toContain('No tasks yet');
    });
  });

  describe('render', function() {
    beforeEach(function() {
      TaskListComponent.init(container);
    });

    it('should render multiple tasks', function() {
      TaskListComponent.addTask('Task 1');
      TaskListComponent.addTask('Task 2');
      TaskListComponent.addTask('Task 3');

      expect(taskList.children.length).toBe(3);
    });

    it('should render task with checkbox', function() {
      TaskListComponent.addTask('Task with checkbox');

      const checkbox = taskList.children[0].querySelector('.task-checkbox');
      expect(checkbox).toBeTruthy();
      expect(checkbox.type).toBe('checkbox');
    });

    it('should render task with edit button', function() {
      TaskListComponent.addTask('Task with edit');

      const editButton = taskList.children[0].querySelector('.task-edit');
      expect(editButton).toBeTruthy();
      expect(editButton.textContent).toBe('Edit');
    });

    it('should render task with delete button', function() {
      TaskListComponent.addTask('Task with delete');

      const deleteButton = taskList.children[0].querySelector('.task-delete');
      expect(deleteButton).toBeTruthy();
      expect(deleteButton.textContent).toBe('Delete');
    });

    it('should check checkbox for completed tasks', function() {
      TaskListComponent.addTask('Completed task');
      const tasks = StateManager.getTasks();
      TaskListComponent.toggleTask(tasks[0].id);

      const checkbox = taskList.children[0].querySelector('.task-checkbox');
      expect(checkbox.checked).toBe(true);
    });

    it('should apply visual distinction to completed tasks', function() {
      TaskListComponent.addTask('Completed task');
      const tasks = StateManager.getTasks();
      TaskListComponent.toggleTask(tasks[0].id);

      const taskItem = taskList.children[0];
      expect(taskItem.classList.contains('completed')).toBe(true);
    });
  });

  describe('event delegation', function() {
    let taskId;

    beforeEach(function() {
      TaskListComponent.init(container);
      TaskListComponent.addTask('Event test task');
      const tasks = StateManager.getTasks();
      taskId = tasks[0].id;
    });

    it('should toggle task when checkbox is clicked', function() {
      const checkbox = taskList.querySelector('.task-checkbox');
      checkbox.click();

      const tasks = StateManager.getTasks();
      expect(tasks[0].completed).toBe(true);
    });

    it('should delete task when delete button is clicked', function() {
      const deleteButton = taskList.querySelector('.task-delete');
      deleteButton.click();

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(0);
    });
  });

  describe('form submission', function() {
    beforeEach(function() {
      TaskListComponent.init(container);
    });

    it('should add task on form submit', function() {
      taskInput.value = 'Form submitted task';
      
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
      taskForm.dispatchEvent(submitEvent);

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(1);
      expect(tasks[0].description).toBe('Form submitted task');
    });

    it('should prevent default form submission', function() {
      taskInput.value = 'Test task';
      
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
      const preventDefaultSpy = spyOn(submitEvent, 'preventDefault');
      
      taskForm.dispatchEvent(submitEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it('should not add task if input is empty', function() {
      taskInput.value = '';
      
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
      taskForm.dispatchEvent(submitEvent);

      const tasks = StateManager.getTasks();
      expect(tasks.length).toBe(0);
    });
  });
});
