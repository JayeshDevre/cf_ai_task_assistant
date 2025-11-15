import type { ChatMessage, Task, TaskStep } from './types';

export interface AIResponse {
  response: string;
  task?: Task;
  needsClarification: boolean;
}

/**
 * System prompt for task automation assistant
 */
const SYSTEM_PROMPT = `You are an intelligent task automation assistant. Your role is to help users create, manage, and execute workflows through natural language.

Your capabilities:
1. Parse user intent from natural language descriptions
2. Create structured task workflows with clear steps
3. Provide guidance on task execution
4. Answer questions about tasks and workflows
5. Help refine and improve task definitions

When a user describes a task:
- Identify the main objective
- Break it down into logical, sequential steps
- Create a clear, actionable workflow
- Ask clarifying questions if the task is ambiguous

Always respond in a helpful, concise manner. When creating tasks, structure them as JSON with:
- title: A clear, descriptive title
- description: A brief explanation of what the task accomplishes
- steps: An array of step objects, each with:
  - description: What needs to be done in this step
  - order: The sequence number (starting from 1)

If the user's request is unclear or incomplete, ask specific clarifying questions before creating the task.`;

/**
 * Generate AI response using Llama 3.3 on Workers AI
 */
export async function generateAIResponse(
  ai: any, // Cloudflare AI binding instance
  userMessage: string,
  conversationHistory: ChatMessage[]
): Promise<string> {
  try {
    // Build conversation context
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory.slice(-10).map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      })),
      { role: 'user', content: userMessage },
    ];

    // Use Llama 3.3 - fallback to 8B if 70B is not available
    const model = '@cf/meta/llama-3.1-8b-instruct' as any;
    
    const response = await ai.run(model, {
      messages: messages as any,
      max_tokens: 1024,
      temperature: 0.7,
    });

    // Extract text from response - handle various response formats
    if (response && typeof response === 'object') {
      // Try common response fields
      if ('response' in response && typeof response.response === 'string') {
        return response.response;
      }
      if ('description' in response && typeof response.description === 'string') {
        return response.description;
      }
      if ('text' in response && typeof response.text === 'string') {
        return response.text;
      }
      if ('content' in response && typeof response.content === 'string') {
        return response.content;
      }
      // If response has a single string value, return it
      const values = Object.values(response);
      if (values.length === 1 && typeof values[0] === 'string') {
        return values[0];
      }
    }
    
    // If response is already a string, return it
    if (typeof response === 'string') {
      return response;
    }

    // Fallback: stringify the response
    return JSON.stringify(response);
  } catch (error) {
    console.error('AI generation error:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    
    // Provide helpful error message
    if (error instanceof Error) {
      if (error.message.includes('binding') || error.message.includes('AI')) {
        throw new Error('AI binding not available. Please deploy the worker first: npm run deploy');
      }
    }
    
    throw new Error(`Failed to generate AI response: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Parse task from natural language using AI
 */
export async function parseTaskFromText(
  ai: any, // Cloudflare AI binding instance
  userMessage: string,
  conversationHistory: ChatMessage[]
): Promise<Task | null> {
  try {
    const taskPrompt = `${SYSTEM_PROMPT}

The user wants to create a task. Parse their request and extract:
1. Task title
2. Task description
3. Sequential steps to complete the task

Respond with ONLY a JSON object in this exact format:
{
  "title": "Task title here",
  "description": "Task description here",
  "steps": [
    {"description": "Step 1 description", "order": 1},
    {"description": "Step 2 description", "order": 2}
  ]
}

If the request is too vague or unclear, respond with: {"error": "Please provide more details about the task"}

User request: ${userMessage}`;

    const messages = [
      ...conversationHistory.slice(-5).map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      })),
      { role: 'user', content: taskPrompt },
    ];

    const model = '@cf/meta/llama-3.1-8b-instruct' as any;
    const response = await ai.run(model, {
      messages: messages as any,
      max_tokens: 512,
      temperature: 0.5,
    });

    let responseText = '';
    if (response && typeof response === 'object') {
      if ('response' in response) {
        responseText = String(response.response);
      } else if ('description' in response) {
        responseText = String(response.description);
      } else {
        responseText = JSON.stringify(response);
      }
    } else if (typeof response === 'string') {
      responseText = response;
    }

    // Try to extract JSON from response - handle code blocks and extra text
    // Remove markdown code blocks if present
    responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try to find JSON object (handle nested objects)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.error) {
          return null;
        }
        
        // Validate that we have at least a title or steps
        if (!parsed.title && (!parsed.steps || parsed.steps.length === 0)) {
          return null;
        }
        
        // Create task object
        const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const steps: TaskStep[] = (parsed.steps || []).map((step: any, index: number) => ({
          id: `step_${taskId}_${index + 1}`,
          description: step.description || String(step),
          status: 'pending',
          order: step.order || index + 1,
        }));

        return {
          id: taskId,
          title: parsed.title || 'Untitled Task',
          description: parsed.description || '',
          steps,
          status: 'pending',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      } catch (e) {
        console.error('Failed to parse task JSON:', e);
        console.error('Response text:', responseText);
      }
    }

    return null;
  } catch (error) {
    console.error('Task parsing error:', error);
    return null;
  }
}

/**
 * Generate helpful response about tasks
 */
export async function generateTaskGuidance(
  ai: any, // Cloudflare AI binding instance
  question: string,
  tasks: Task[]
): Promise<string> {
  const context = tasks.length > 0
    ? `Current tasks:\n${tasks.map(t => `- ${t.title} (${t.status})`).join('\n')}`
    : 'No tasks currently.';

  const prompt = `${SYSTEM_PROMPT}

${context}

User question: ${question}

Provide a helpful response about the tasks or help with task management.`;

  const response = await ai.run('@cf/meta/llama-3.1-8b-instruct' as any, {
    messages: [{ role: 'user', content: prompt }] as any,
    max_tokens: 512,
    temperature: 0.7,
  });

  if (response && typeof response === 'object') {
    if ('response' in response) {
      return String(response.response);
    }
    if ('description' in response) {
      return String(response.description);
    }
  }

  return typeof response === 'string' ? response : JSON.stringify(response);
}

