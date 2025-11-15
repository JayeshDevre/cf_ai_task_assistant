import { generateAIResponse, parseTaskFromText } from './ai-handler';
import type { WebSocketMessage, ChatMessage } from './types';

// Export TaskState for Durable Objects
export { TaskState } from './durable-objects/TaskState';

export interface Env {
  AI: any; // Cloudflare AI binding - instance from @cloudflare/ai
  TASK_STATE: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle WebSocket upgrade
    if (request.headers.get('Upgrade') === 'websocket') {
      return handleWebSocket(request, env);
    }

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // Health check
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Test AI endpoint
    if (url.pathname === '/test-ai') {
      return testAI(env);
    }

    // Root path - provide info about the service
    if (url.pathname === '/') {
      return new Response(JSON.stringify({
        service: 'CF AI Task Assistant',
        version: '1.0.0',
        endpoints: {
          websocket: 'Connect via WebSocket for chat and task management',
          health: '/health',
          api: {
            tasks: '/api/tasks?sessionId=<id>',
            messages: '/api/messages?sessionId=<id>'
          }
        },
        note: 'This worker handles WebSocket connections for real-time AI task assistance'
      }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // API routes
    if (url.pathname.startsWith('/api/')) {
      return handleAPI(request, env, url);
    }

    return new Response(JSON.stringify({ error: 'Not Found', path: url.pathname }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },
};

async function handleWebSocket(request: Request, env: Env): Promise<Response> {
  try {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Accept the WebSocket connection
    acceptWebSocket(server, request, env);

    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: {
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('WebSocket upgrade error:', error);
    return new Response(JSON.stringify({ 
      error: 'WebSocket upgrade failed', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

function acceptWebSocket(ws: WebSocket, request: Request, env: Env): void {
  try {
    // Accept the WebSocket connection first
    ws.accept();
    
    let sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    let taskStateStub: DurableObjectStub | null = null;
    
    ws.addEventListener('message', async (event) => {
    try {
      const message: WebSocketMessage = JSON.parse(event.data as string);

      // Get or create Durable Object for this session
      if (!taskStateStub && env.TASK_STATE) {
        try {
          const id = env.TASK_STATE.idFromName(sessionId);
          taskStateStub = env.TASK_STATE.get(id);
          
          // Initialize session
          await taskStateStub.fetch(new Request('http://localhost/init', {
            method: 'POST',
            body: JSON.stringify({ sessionId }),
          }));
        } catch (error) {
          console.error('Durable Object error:', error);
          // Continue without Durable Objects - use in-memory state
        }
      }

      // Handle different message types
      switch (message.type) {
        case 'chat':
        case 'voice':
          if (taskStateStub) {
            await handleChatMessage(ws, message, env, taskStateStub);
          } else {
            // Fallback: respond without state management
            try {
              if (!env.AI) {
                throw new Error('AI binding not available. Deploy the worker first: npm run deploy');
              }
              const response = await generateAIResponse(env.AI, message.content || '', []);
              ws.send(JSON.stringify({
                type: 'ai_response',
                content: response,
              }));
            } catch (error) {
              console.error('AI response error:', error);
              ws.send(JSON.stringify({
                type: 'ai_response',
                content: `Error: ${error instanceof Error ? error.message : 'AI service unavailable. Please deploy the worker first with: npm run deploy'}`,
              }));
            }
          }
          break;

        case 'create_task':
          if (message.content && taskStateStub) {
            const task = await parseTaskFromText(
              env.AI,
              message.content,
              await getMessages(taskStateStub)
            );
            
            if (task) {
              await taskStateStub.fetch(new Request('http://localhost/task', {
                method: 'POST',
                body: JSON.stringify({ task }),
              }));

              // Add AI response about task creation
              const aiResponse = await generateAIResponse(
                env.AI,
                `I've created a task: ${task.title}. Confirm or provide feedback.`,
                await getMessages(taskStateStub)
              );

              await addAIMessage(taskStateStub, aiResponse);

              ws.send(JSON.stringify({
                type: 'task_created',
                task,
              }));

              ws.send(JSON.stringify({
                type: 'ai_response',
                content: aiResponse,
              }));
            } else {
              const clarification = await generateAIResponse(
                env.AI,
                `The user wants to create a task but the description is unclear. Ask for clarification: "${message.content}"`,
                await getMessages(taskStateStub)
              );

              await addAIMessage(taskStateStub, clarification);

              ws.send(JSON.stringify({
                type: 'ai_response',
                content: clarification,
              }));
            }
          }
          break;

        case 'list_tasks':
          if (taskStateStub) {
            const tasks = await getTasks(taskStateStub);
            ws.send(JSON.stringify({
              type: 'tasks_list',
              tasks,
            }));
          } else {
            ws.send(JSON.stringify({
              type: 'tasks_list',
              tasks: [],
            }));
          }
          break;

        case 'update_task':
          if (message.task && taskStateStub) {
            await taskStateStub.fetch(new Request('http://localhost/task/update', {
              method: 'POST',
              body: JSON.stringify({
                taskId: message.task.id,
                updates: message.task,
              }),
            }));
          }
          break;
      }
    } catch (error) {
      console.error('WebSocket handler error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      }));
    }
  });

    ws.addEventListener('close', () => {
      console.log('WebSocket closed for session:', sessionId);
    });

    ws.addEventListener('error', (error) => {
      console.error('WebSocket error for session:', sessionId, error);
    });

    // Send welcome message
    try {
      ws.send(JSON.stringify({
        type: 'ai_response',
        content: 'Hello! I\'m your task automation assistant. I can help you create and manage workflows. Try saying "Create a task to prepare for a meeting" or ask me anything!',
      }));
    } catch (error) {
      console.error('Failed to send welcome message:', error);
    }
  } catch (error) {
    console.error('Error in acceptWebSocket:', error);
    try {
      ws.close(1011, 'Internal error');
    } catch (e) {
      // Ignore close errors
    }
  }
}

async function handleChatMessage(
  ws: WebSocket,
  message: WebSocketMessage,
  env: Env,
  taskStateStub: DurableObjectStub
) {
  if (!message.content) return;

  // Check if AI is available
  if (!env.AI) {
    console.error('AI binding is not available - worker needs to be deployed');
    ws.send(JSON.stringify({
      type: 'ai_response',
      content: '⚠️ AI service not available. The worker needs to be deployed to Cloudflare first.\n\nTo fix this:\n1. Stop the worker (Ctrl+C)\n2. Run: cd worker && npm run deploy\n3. Restart: npm run dev\n\nThis is required because Workers AI only works after deployment.',
    }));
    return;
  }

  console.log('Processing chat message with AI:', message.content.substring(0, 50));

  // Add user message to state
  await taskStateStub.fetch(new Request('http://localhost/message', {
    method: 'POST',
    body: JSON.stringify({ content: message.content }),
  }));

  // Check if user wants to create a task
  const taskKeywords = ['create', 'make', 'add', 'new task', 'task to', 'help me'];
  const wantsTask = taskKeywords.some(keyword => 
    message.content!.toLowerCase().includes(keyword)
  );

  if (wantsTask) {
    // Try to parse as task
    const task = await parseTaskFromText(
      env.AI,
      message.content!,
      await getMessages(taskStateStub)
    );

    if (task) {
      await taskStateStub.fetch(new Request('http://localhost/task', {
        method: 'POST',
        body: JSON.stringify({ task }),
      }));

      const response = await generateAIResponse(
        env.AI,
        `I've created the task "${task.title}" with ${task.steps.length} steps. Would you like me to explain any step or modify the task?`,
        await getMessages(taskStateStub)
      );

      await addAIMessage(taskStateStub, response);

      ws.send(JSON.stringify({
        type: 'task_created',
        task,
      }));

      ws.send(JSON.stringify({
        type: 'ai_response',
        content: response,
      }));
    } else {
      // Regular AI response
      const response = await generateAIResponse(
        env.AI,
        message.content!,
        await getMessages(taskStateStub)
      );

      await addAIMessage(taskStateStub, response);

      ws.send(JSON.stringify({
        type: 'ai_response',
        content: response,
      }));
    }
  } else {
    // Regular conversation
    try {
      const response = await generateAIResponse(
        env.AI,
        message.content!,
        await getMessages(taskStateStub)
      );

      await addAIMessage(taskStateStub, response);

      ws.send(JSON.stringify({
        type: 'ai_response',
        content: response,
      }));
    } catch (error) {
      console.error('AI generation error in handleChatMessage:', error);
      ws.send(JSON.stringify({
        type: 'ai_response',
        content: `Error: ${error instanceof Error ? error.message : 'Failed to generate response. AI service may not be available. Try deploying: npm run deploy'}`,
      }));
    }
  }
}

async function handleAPI(request: Request, env: Env, url: URL): Promise<Response> {
  const sessionId = url.searchParams.get('sessionId') || `session_${Date.now()}`;
  const id = env.TASK_STATE.idFromName(sessionId);
  const taskStateStub = env.TASK_STATE.get(id);

  if (url.pathname === '/api/tasks') {
    const tasks = await getTasks(taskStateStub);
    return new Response(JSON.stringify({ tasks }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (url.pathname === '/api/messages') {
    const messages = await getMessages(taskStateStub);
    return new Response(JSON.stringify({ messages }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return new Response('Not Found', { status: 404 });
}

// Helper functions
async function getMessages(taskStateStub: DurableObjectStub): Promise<ChatMessage[]> {
  const response = await taskStateStub.fetch(new Request('http://localhost/state'));
  const state = await response.json() as any;
  return state.messages || [];
}

async function getTasks(taskStateStub: DurableObjectStub) {
  const response = await taskStateStub.fetch(new Request('http://localhost/tasks', {
    method: 'POST',
  }));
  const data = await response.json() as any;
  return data.tasks || [];
}

async function addAIMessage(taskStateStub: DurableObjectStub, content: string) {
  await taskStateStub.fetch(new Request('http://localhost/ai-response', {
    method: 'POST',
    body: JSON.stringify({ content }),
  }));
}

async function testAI(env: Env): Promise<Response> {
  try {
    if (!env.AI) {
      return new Response(JSON.stringify({
        error: 'AI binding not available',
        message: 'Please deploy the worker first: npm run deploy',
        deployed: false,
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Test AI with a simple prompt
    const testResponse = await generateAIResponse(env.AI, 'Say hello in one sentence', []);
    
    return new Response(JSON.stringify({
      success: true,
      aiAvailable: true,
      testResponse: testResponse.substring(0, 100),
      message: 'AI is working!',
    }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: 'AI test failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      deployed: true,
      aiAvailable: false,
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

