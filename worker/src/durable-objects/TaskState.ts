import type { ChatMessage, Task, SessionState, WebSocketMessage } from '../types';

export class TaskState {
  private state: SessionState;
  private ctx: DurableObjectState;
  private env: any;

  constructor(ctx: DurableObjectState, env: any) {
    this.ctx = ctx;
    this.env = env;
    this.state = {
      sessionId: '',
      messages: [],
      tasks: [],
      workflows: [],
      createdAt: Date.now(),
      lastActivity: Date.now(),
    };
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'GET' && path === '/state') {
      return new Response(JSON.stringify(this.state), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (request.method === 'POST') {
      const body = await request.json() as any;

      if (path === '/init') {
        this.state.sessionId = body.sessionId || `session_${Date.now()}`;
        this.state.createdAt = Date.now();
        this.state.lastActivity = Date.now();
        return new Response(JSON.stringify({ sessionId: this.state.sessionId }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/message') {
        const message: ChatMessage = {
          role: 'user',
          content: body.content,
          timestamp: Date.now(),
        };
        this.state.messages.push(message);
        this.state.lastActivity = Date.now();
        
        // Keep only last 50 messages
        if (this.state.messages.length > 50) {
          this.state.messages = this.state.messages.slice(-50);
        }

        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/ai-response') {
        const message: ChatMessage = {
          role: 'assistant',
          content: body.content,
          timestamp: Date.now(),
        };
        this.state.messages.push(message);
        this.state.lastActivity = Date.now();
        
        // Keep only last 50 messages
        if (this.state.messages.length > 50) {
          this.state.messages = this.state.messages.slice(-50);
        }

        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/task') {
        const task: Task = body.task;
        this.state.tasks.push(task);
        this.state.lastActivity = Date.now();
        return new Response(JSON.stringify({ success: true, taskId: task.id }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/task/update') {
        const { taskId, updates } = body as { taskId: string; updates: Partial<Task> };
        const taskIndex = this.state.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
          this.state.tasks[taskIndex] = {
            ...this.state.tasks[taskIndex],
            ...updates,
            updatedAt: Date.now(),
          };
          this.state.lastActivity = Date.now();
          return new Response(JSON.stringify({ success: true, task: this.state.tasks[taskIndex] }), {
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ success: false, error: 'Task not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/tasks') {
        return new Response(JSON.stringify({ tasks: this.state.tasks }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/reset') {
        this.state.messages = [];
        this.state.tasks = [];
        this.state.workflows = [];
        this.state.lastActivity = Date.now();
        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response('Not Found', { status: 404 });
  }

  // WebSocket methods
  async handleWebSocket(ws: WebSocket, sessionId: string) {
    // Initialize session if needed
    if (!this.state.sessionId) {
      this.state.sessionId = sessionId;
      this.state.createdAt = Date.now();
    }
    this.state.lastActivity = Date.now();

    ws.addEventListener('message', async (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data as string);
        await this.handleWebSocketMessage(ws, message);
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          error: 'Failed to process message',
        }));
      }
    });

    ws.addEventListener('close', () => {
      // Cleanup if needed
      console.log('WebSocket closed for session:', sessionId);
    });
  }

  private async handleWebSocketMessage(ws: WebSocket, message: WebSocketMessage) {
    switch (message.type) {
      case 'chat':
      case 'voice':
        if (message.content) {
          const chatMessage: ChatMessage = {
            role: 'user',
            content: message.content,
            timestamp: Date.now(),
          };
          this.state.messages.push(chatMessage);
          this.state.lastActivity = Date.now();
          
          // Keep only last 50 messages
          if (this.state.messages.length > 50) {
            this.state.messages = this.state.messages.slice(-50);
          }
        }
        break;

      case 'create_task':
        if (message.task) {
          this.state.tasks.push(message.task);
          this.state.lastActivity = Date.now();
          ws.send(JSON.stringify({
            type: 'task_created',
            task: message.task,
          }));
        }
        break;

      case 'update_task':
        if (message.task) {
          const taskIndex = this.state.tasks.findIndex(t => t.id === message.task!.id);
          if (taskIndex !== -1) {
            this.state.tasks[taskIndex] = {
              ...this.state.tasks[taskIndex],
              ...message.task,
              updatedAt: Date.now(),
            };
            this.state.lastActivity = Date.now();
          }
        }
        break;

      case 'list_tasks':
        ws.send(JSON.stringify({
          type: 'tasks_list',
          tasks: this.state.tasks,
        }));
        break;
    }
  }

  // Getters
  getMessages(): ChatMessage[] {
    return this.state.messages;
  }

  getTasks(): Task[] {
    return this.state.tasks;
  }

  getSessionId(): string {
    return this.state.sessionId;
  }
}

