// Task type definition (shared with worker)
export interface Task {
  id: string;
  title: string;
  description: string;
  steps: TaskStep[];
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  createdAt: number;
  updatedAt: number;
}

export interface TaskStep {
  id: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed';
  order: number;
}

export class TaskList {
  private container: HTMLElement;
  private tasks: Task[] = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.render();
  }

  setTasks(tasks: Task[]) {
    this.tasks = tasks;
    this.render();
  }

  addTask(task: Task) {
    this.tasks.push(task);
    this.render();
  }

  updateTask(taskId: string, updates: Partial<Task>) {
    const taskIndex = this.tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      this.tasks[taskIndex] = {
        ...this.tasks[taskIndex],
        ...updates,
        updatedAt: Date.now(),
      };
      this.render();
    }
  }

  private render() {
    this.container.innerHTML = '';

    const title = document.createElement('h2');
    title.textContent = 'Tasks';
    this.container.appendChild(title);

    if (this.tasks.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = 'No tasks yet. Create one by chatting with the assistant!';
      empty.style.color = '#999';
      empty.style.fontStyle = 'italic';
      empty.style.marginTop = '1rem';
      this.container.appendChild(empty);
      return;
    }

    this.tasks.forEach(task => {
      const taskEl = this.createTaskElement(task);
      this.container.appendChild(taskEl);
    });
  }

  private createTaskElement(task: Task): HTMLElement {
    const taskEl = document.createElement('div');
    taskEl.className = 'task-item';

    const title = document.createElement('h3');
    title.textContent = task.title;
    taskEl.appendChild(title);

    if (task.description) {
      const desc = document.createElement('p');
      desc.textContent = task.description;
      taskEl.appendChild(desc);
    }

    if (task.steps && task.steps.length > 0) {
      const stepsInfo = document.createElement('p');
      const completedSteps = task.steps.filter(s => s.status === 'completed').length;
      stepsInfo.textContent = `Steps: ${completedSteps}/${task.steps.length} completed`;
      stepsInfo.style.fontSize = '0.85rem';
      stepsInfo.style.color = '#666';
      taskEl.appendChild(stepsInfo);
    }

    const status = document.createElement('span');
    status.className = `task-status ${task.status}`;
    status.textContent = task.status.replace('-', ' ').toUpperCase();
    taskEl.appendChild(status);

    const time = document.createElement('p');
    time.style.fontSize = '0.75rem';
    time.style.color = '#999';
    time.style.marginTop = '0.5rem';
    time.textContent = new Date(task.createdAt).toLocaleString();
    taskEl.appendChild(time);

    return taskEl;
  }
}

