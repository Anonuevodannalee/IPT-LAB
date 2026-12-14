// app.js
const readline = require('readline');
const taskManager = require('./taskManager');

// ---------- Set up readline ----------
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'task> '
});

// Helper to strip optional surrounding quotes
function stripQuotes(text) {
    return text.replace(/^["']|["']$/g, '').trim();
}

// ---------- Welcome message ----------
console.log('====================================================');
console.log('              Task Manager CLI (Extended)');
console.log('====================================================');
console.log('Commands:');
console.log('  add "description" [--due YYYY-MM-DD]  - Add a new task');
console.log('  list [all|pending|completed]          - Show tasks');
console.log('  edit <id> "new description"           - Edit a task');
console.log('  complete <id>                         - Mark task completed');
console.log('  delete <id>                           - Remove a task');
console.log('  clear                                 - Clear completed tasks');
console.log('  stats                                 - Show task statistics');
console.log('  exit                                  - Quit');
console.log('====================================================\n');

rl.prompt();

// ---------- Handle each line of input ----------
rl.on('line', async (line) => {
    const input = line.trim();
    if (!input) {
        rl.prompt();
        return;
    }

    const parts = input.split(' ');
    const command = parts[0].toLowerCase();

    try {
        switch (command) {
            case 'add': {
                const rawArgs = input.slice(3).trim();
                if (!rawArgs) {
                    console.log('Usage: add "description" [--due YYYY-MM-DD]');
                    break;
                }

                let description = rawArgs;
                let dueDate = null;

                const dueIndex = rawArgs.indexOf('--due');
                if (dueIndex !== -1) {
                    description = rawArgs.slice(0, dueIndex).trim();
                    dueDate = rawArgs.slice(dueIndex + 5).trim() || null;
                }

                description = stripQuotes(description);
                if (!description) {
                    console.log('Usage: add "description" [--due YYYY-MM-DD]');
                    break;
                }

                const task = await taskManager.addTask(description, dueDate);
                const dueLabel = task.dueDate ? ` (Due: ${task.dueDate})` : '';
                console.log(`Added task [${task.id}]: ${task.description}${dueLabel}`);
                break;
            }
            case 'list': {
                const filter = (parts[1] || 'all').toLowerCase();
                if (!['all', 'pending', 'completed'].includes(filter)) {
                    console.log('Usage: list [all|pending|completed]');
                    break;
                }

                const tasks = await taskManager.listTasks(filter);
                if (tasks.length === 0) {
                    console.log(`No ${filter === 'all' ? '' : filter + ' '}tasks found.`);
                    break;
                }

                const today = new Date().toISOString().split('T')[0];
                tasks.forEach(t => {
                    const status = t.completed ? '✅' : '⏳';
                    const created = new Date(t.createdAt).toLocaleDateString();
                    let dueInfo = '';
                    if (t.dueDate) {
                        const isOverdue = !t.completed && t.dueDate < today;
                        dueInfo = isOverdue
                            ? ` | Due: ${t.dueDate} ⚠️ OVERDUE`
                            : ` | Due: ${t.dueDate}`;
                    }
                    console.log(`${status} [${t.id}] ${t.description} (Created: ${created}${dueInfo})`);
                });
                break;
            }
            case 'edit': {
                const id = parseInt(parts[1], 10);
                if (isNaN(id)) {
                    console.log('Usage: edit <id> "new description"');
                    break;
                }
                const afterId = input.replace(/^edit\s+\d+\s*/i, '');
                const newDescription = stripQuotes(afterId);
                if (!newDescription) {
                    console.log('Usage: edit <id> "new description"');
                    break;
                }
                const task = await taskManager.editTask(id, newDescription);
                console.log(`Updated task [${task.id}]: ${task.description}`);
                break;
            }
            case 'complete': {
                const id = parseInt(parts[1], 10);
                if (isNaN(id)) {
                    console.log('Usage: complete <id>');
                    break;
                }
                const task = await taskManager.completeTask(id);
                console.log(`Completed task [${task.id}]: ${task.description}`);
                break;
            }
            case 'delete': {
                const id = parseInt(parts[1], 10);
                if (isNaN(id)) {
                    console.log('Usage: delete <id>');
                    break;
                }
                const removed = await taskManager.deleteTask(id);
                console.log(`Deleted task [${removed.id}]: ${removed.description}`);
                break;
            }
            case 'clear': {
                const count = await taskManager.clearCompleted();
                console.log(`Cleared ${count} completed task(s).`);
                break;
            }
            case 'stats': {
                const stats = await taskManager.getStats();
                console.log('--- Task Statistics ---');
                console.log(`Total tasks:     ${stats.total}`);
                console.log(`Completed tasks: ${stats.completed}`);
                console.log(`Pending tasks:   ${stats.pending}`);
                console.log(`Overdue tasks:   ${stats.overdue}`);
                break;
            }
            case 'exit':
                console.log('Goodbye!');
                rl.close();
                return;
            default:
                console.log('Unknown command. Try: add, list, edit, complete, delete, clear, stats, exit');
        }
    } catch (error) {
        console.error('Error:', error.message);
    }

    rl.prompt();
});

rl.on('close', () => {
    process.exit(0);
});
