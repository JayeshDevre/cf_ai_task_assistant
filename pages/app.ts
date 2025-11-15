import './styles.css';
import { ChatInterface } from './components/ChatInterface';
import { VoiceInput } from './components/VoiceInput';
import { TaskList } from './components/TaskList';

// Get Worker URL from environment or use default
const WORKER_URL = (import.meta.env as any).VITE_WORKER_URL || 'ws://localhost:8787';

class App {
  private ws: WebSocket | null = null;
  private chatInterface: ChatInterface;
  private voiceInput: VoiceInput;
  private taskList: TaskList;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor() {
    this.chatInterface = new ChatInterface(
      document.getElementById('messages-container')!,
      document.getElementById('message-input')! as HTMLInputElement,
      document.getElementById('send-btn')!
    );

    this.voiceInput = new VoiceInput(
      document.getElementById('voice-btn')!,
      document.getElementById('voice-status')!
    );

    this.taskList = new TaskList(
      document.getElementById('task-list-container')!
    );

    this.connect();
    this.setupEventListeners();
    this.updateConnectionStatus(false);
  }

  private connect() {
    try {
      // Convert HTTP URL to WebSocket URL if needed
      let wsUrl = WORKER_URL;
      if (wsUrl.startsWith('http://')) {
        wsUrl = wsUrl.replace(/^http/, 'ws');
      } else if (wsUrl.startsWith('https://')) {
        wsUrl = wsUrl.replace(/^https/, 'wss');
      } else if (!wsUrl.startsWith('ws://') && !wsUrl.startsWith('wss://')) {
        // If no protocol, assume ws://
        wsUrl = `ws://${wsUrl}`;
      }
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        this.updateConnectionStatus(true);
        this.chatInterface.addSystemMessage('Connected to AI assistant!');
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Failed to parse message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.updateConnectionStatus(false);
      };

      this.ws.onclose = () => {
        console.log('WebSocket closed');
        this.updateConnectionStatus(false);
        this.attemptReconnect();
      };
    } catch (error) {
      console.error('Failed to connect:', error);
      this.updateConnectionStatus(false);
      this.attemptReconnect();
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
      console.log(`Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts})`);
      setTimeout(() => this.connect(), delay);
    } else {
      this.chatInterface.addSystemMessage('Connection lost. Please refresh the page.');
    }
  }

  private handleMessage(message: any) {
    switch (message.type) {
      case 'ai_response':
        this.chatInterface.addMessage('assistant', message.content);
        break;

      case 'task_created':
        this.taskList.addTask(message.task);
        this.chatInterface.addTaskMessage(message.task);
        break;

      case 'tasks_list':
        this.taskList.setTasks(message.tasks || []);
        break;

      case 'error':
        this.chatInterface.addSystemMessage(`Error: ${message.error}`);
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  }

  private setupEventListeners() {
    // Send button
    document.getElementById('send-btn')!.addEventListener('click', () => {
      this.sendMessage();
    });

    // Enter key in input
    document.getElementById('message-input')!.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // Voice input
    this.voiceInput.onTranscript = (transcript) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.sendVoiceMessage(transcript);
      }
    };
  }

  private sendMessage() {
    const input = document.getElementById('message-input')! as HTMLInputElement;
    const text = input.value.trim();

    if (!text || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    this.chatInterface.addMessage('user', text);
    input.value = '';

    // Check if it's a task creation request
    const taskKeywords = ['create', 'make', 'add', 'new task', 'task to', 'help me'];
    const isTaskRequest = taskKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );

    this.ws.send(JSON.stringify({
      type: isTaskRequest ? 'create_task' : 'chat',
      content: text,
    }));
  }

  private sendVoiceMessage(transcript: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    this.chatInterface.addMessage('user', transcript);

    const taskKeywords = ['create', 'make', 'add', 'new task', 'task to'];
    const isTaskRequest = taskKeywords.some(keyword => 
      transcript.toLowerCase().includes(keyword)
    );

    this.ws.send(JSON.stringify({
      type: isTaskRequest ? 'create_task' : 'voice',
      content: transcript,
    }));
  }

  private updateConnectionStatus(connected: boolean) {
    let statusEl = document.getElementById('connection-status');
    if (!statusEl) {
      statusEl = document.createElement('div');
      statusEl.id = 'connection-status';
      statusEl.className = 'connection-status';
      document.body.appendChild(statusEl);
    }

    statusEl.className = `connection-status ${connected ? 'connected' : 'disconnected'}`;
    statusEl.textContent = connected ? '● Connected' : '● Disconnected';
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}

