export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: number;
}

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

export interface Workflow {
  id: string;
  name: string;
  tasks: Task[];
  createdAt: number;
}

export interface SessionState {
  sessionId: string;
  messages: ChatMessage[];
  tasks: Task[];
  workflows: Workflow[];
  createdAt: number;
  lastActivity: number;
}

export interface WebSocketMessage {
  type: 'chat' | 'voice' | 'create_task' | 'update_task' | 'list_tasks' | 'error' | 'ai_response' | 'task_created' | 'tasks_list';
  content?: string;
  task?: Task;
  tasks?: Task[];
  error?: string;
  sessionId?: string;
}

