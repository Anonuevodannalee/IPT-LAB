// taskManager.js
const fs = require('fs').promises;
const path = require('path');

// The JSON file where tasks will be stored
const TASKS_FILE = path.join(__dirname, 'tasks.json');

// ---------- Internal helpers ----------
async function loadTasks() {
    try {
        const data = await fs.readFile(TASKS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}

async function saveTasks(tasks) {
    await fs.writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

function isValidDueDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
    const date = new Date(dateStr + 'T00:00:00Z');
    return !isNaN(date.getTime()) && date.toISOString().startsWith(dateStr);
}


// ---------- Public API ----------
/**
 * Task 4: Adds a new task with an auto-incremented id and optional dueDate (YYYY-MM-DD).
 */
async function addTask(description, dueDate = null) {
    if (!description || !description.trim()) {
        throw new Error('Description cannot be empty.');
    }
    if (dueDate !== null && !isValidDueDate(dueDate)) {
        throw new Error('Invalid due date format. Use YYYY-MM-DD (e.g., 2026-12-15).');
    }

    const tasks = await loadTasks();
    const nextId = tasks.length > 0
        ? Math.max(...tasks.map(t => t.id)) + 1
        : 1;

    const task = {
        id: nextId,
        description: description.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
        dueDate: dueDate || null
    };

    tasks.push(task);
    await saveTasks(tasks);
    return task;
}

/**
 * Task 1: Returns all tasks, optionally filtered by 'all', 'completed', or 'pending'.
 */
async function listTasks(filter = 'all') {
    const tasks = await loadTasks();
    if (filter === 'completed') return tasks.filter(t => t.completed);
    if (filter === 'pending')   return tasks.filter(t => !t.completed);
    return tasks;
}

/**
 * Marks a task as completed.
 */
async function completeTask(id) {
    const tasks = await loadTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) throw new Error(`Task with id ${id} not found.`);
    task.completed = true;
    await saveTasks(tasks);
    return task;
}

/**
 * Deletes a task by id.
 */
async function deleteTask(id) {
    const tasks = await loadTasks();
    const index = tasks.findIndex(t => t.id === id);
    if (index === -1) throw new Error(`Task with id ${id} not found.`);
    const [removed] = tasks.splice(index, 1);
    await saveTasks(tasks);
    return removed;
}

/**
 * Task 2: Updates a task's description.
 */
async function editTask(id, newDescription) {
    if (!newDescription || !newDescription.trim()) {
        throw new Error('New description cannot be empty.');
    }
    const tasks = await loadTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) throw new Error(`Task with id ${id} not found.`);
    task.description = newDescription.trim();
    await saveTasks(tasks);
    return task;
}

/**
 * Task 3: Deletes all completed tasks and returns the count removed.
 */
async function clearCompleted() {
    const tasks = await loadTasks();
    const remaining = tasks.filter(t => !t.completed);
    const removedCount = tasks.length - remaining.length;
    await saveTasks(remaining);
    return removedCount;
}

/**
 * Task 5: Returns task statistics (total, completed, pending, overdue).
 */
async function getStats() {
    const tasks = await loadTasks();
    const today = new Date().toISOString().split('T')[0];

    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.filter(t => !t.completed).length;
    const overdue = tasks.filter(t => !t.completed && t.dueDate && t.dueDate < today).length;

    return { total, completed, pending, overdue };
}

module.exports = {
    addTask,
    listTasks,
    completeTask,
    deleteTask,
    editTask,
    clearCompleted,
    getStats
};
