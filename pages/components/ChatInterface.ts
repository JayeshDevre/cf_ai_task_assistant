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

export class ChatInterface {
  private messagesContainer: HTMLElement;
  private input: HTMLInputElement;
  private sendButton: HTMLElement;

  constructor(
    messagesContainer: HTMLElement,
    input: HTMLInputElement,
    sendButton: HTMLElement
  ) {
    this.messagesContainer = messagesContainer;
    this.input = input;
    this.sendButton = sendButton;
  }

  addMessage(role: 'user' | 'assistant', content: string) {
    const messageEl = document.createElement('div');
    messageEl.className = `message ${role}`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = role === 'user' ? '👤' : '🤖';

    const contentEl = document.createElement('div');
    contentEl.className = 'message-content';
    contentEl.textContent = content;

    const timeEl = document.createElement('div');
    timeEl.className = 'message-time';
    timeEl.textContent = new Date().toLocaleTimeString();

    messageEl.appendChild(avatar);
    messageEl.appendChild(contentEl);
    contentEl.appendChild(timeEl);
    messageEl.appendChild(contentEl);

    this.messagesContainer.appendChild(messageEl);
    this.scrollToBottom();
  }

  addSystemMessage(content: string) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message assistant';
    messageEl.style.opacity = '0.7';

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = 'ℹ️';

    const contentEl = document.createElement('div');
    contentEl.className = 'message-content';
    contentEl.textContent = content;

    messageEl.appendChild(avatar);
    messageEl.appendChild(contentEl);

    this.messagesContainer.appendChild(messageEl);
    this.scrollToBottom();
  }

  addTaskMessage(task: Task) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message assistant';

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = '✅';

    const contentEl = document.createElement('div');
    contentEl.className = 'message-content';

    const taskEl = document.createElement('div');
    taskEl.className = 'task-created';

    const title = document.createElement('h4');
    title.textContent = `Task Created: ${task.title}`;
    taskEl.appendChild(title);

    if (task.description) {
      const desc = document.createElement('p');
      desc.textContent = task.description;
      taskEl.appendChild(desc);
    }

    if (task.steps && task.steps.length > 0) {
      const stepsTitle = document.createElement('strong');
      stepsTitle.textContent = 'Steps:';
      taskEl.appendChild(stepsTitle);

      const stepsList = document.createElement('ul');
      task.steps.forEach(step => {
        const stepItem = document.createElement('li');
        stepItem.textContent = step.description;
        stepsList.appendChild(stepItem);
      });
      taskEl.appendChild(stepsList);
    }

    contentEl.appendChild(taskEl);
    messageEl.appendChild(avatar);
    messageEl.appendChild(contentEl);

    this.messagesContainer.appendChild(messageEl);
    this.scrollToBottom();
  }

  private scrollToBottom() {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  clear() {
    this.messagesContainer.innerHTML = '';
  }
}

