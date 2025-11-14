# AI Prompts Documentation

This document contains all AI prompts used in the development and operation of the CF AI Task Assistant application.

## System Prompts

### Main System Prompt

**Location**: `worker/src/ai-handler.ts` - `SYSTEM_PROMPT` constant

**Purpose**: Defines the AI assistant's role, capabilities, and behavior

**Prompt**:
```
You are an intelligent task automation assistant. Your role is to help users create, manage, and execute workflows through natural language.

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

If the user's request is unclear or incomplete, ask specific clarifying questions before creating the task.
```

**Usage**: Used as the system message in all AI conversations to establish the assistant's personality and capabilities.

## Task Parsing Prompt

**Location**: `worker/src/ai-handler.ts` - `parseTaskFromText()` function

**Purpose**: Extract structured task information from natural language

**Prompt Template**:
```
{SYSTEM_PROMPT}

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

User request: {userMessage}
```

**Prompt Engineering Notes**:
- Explicit JSON format requirement ensures structured output
- Error handling built into prompt for ambiguous requests
- Includes conversation history for context (last 5 messages)
- Uses lower temperature (0.5) for more consistent parsing

## Task Creation Confirmation Prompt

**Location**: `worker/src/index.ts` - `handleChatMessage()` function

**Purpose**: Generate friendly confirmation message after task creation

**Prompt Template**:
```
I've created a task: {taskTitle}. Confirm or provide feedback.
```

**Usage**: Sent to AI after successful task parsing to generate a natural confirmation message.

## Clarification Request Prompt

**Location**: `worker/src/index.ts` - `handleChatMessage()` function

**Purpose**: Request clarification when task description is unclear

**Prompt Template**:
```
The user wants to create a task but the description is unclear. Ask for clarification: "{userMessage}"
```

**Usage**: When task parsing fails, this prompt helps the AI generate helpful clarification questions.

## Task Guidance Prompt

**Location**: `worker/src/ai-handler.ts` - `generateTaskGuidance()` function

**Purpose**: Provide helpful responses about existing tasks

**Prompt Template**:
```
{SYSTEM_PROMPT}

Current tasks:
{taskList}

User question: {question}

Provide a helpful response about the tasks or help with task management.
```

**Context Variables**:
- `taskList`: Formatted list of current tasks with their status
- `question`: User's question about tasks

## Development Prompts

### Initial Project Setup

**Prompt Used**:
```
Create a Cloudflare Workers AI application with the following requirements:
1. Use Llama 3.3 on Workers AI for LLM
2. Implement Durable Objects for state management
3. Support both chat and voice input
4. Create a task automation assistant that can parse natural language and create structured workflows
5. Include WebSocket support for real-time communication
6. Build a modern frontend with TypeScript
```

### Code Generation Prompts

**For AI Handler**:
```
Create a TypeScript module that:
- Integrates with Cloudflare Workers AI using @cloudflare/ai
- Implements a function to generate AI responses using Llama 3.1 8B Instruct
- Parses natural language task descriptions into structured JSON
- Handles conversation history and context
- Includes error handling and fallback mechanisms
```

**For Durable Object**:
```
Create a Durable Object class that:
- Manages session state including messages, tasks, and workflows
- Provides HTTP endpoints for state management
- Handles WebSocket connections for real-time updates
- Implements automatic cleanup of old messages (keep last 50)
- Stores conversation history and task definitions
```

**For Frontend Components**:
```
Create TypeScript components for:
- Chat interface with message display and input
- Voice input using Web Speech API
- Task list display with status indicators
- WebSocket connection management with reconnection logic
- Modern, responsive UI with CSS styling
```

## Prompt Engineering Decisions

### Temperature Settings

1. **General Conversations**: `temperature: 0.7`
   - Balanced creativity and consistency
   - Used in `generateAIResponse()`

2. **Task Parsing**: `temperature: 0.5`
   - Lower temperature for more structured, consistent JSON output
   - Used in `parseTaskFromText()`

3. **Task Guidance**: `temperature: 0.7`
   - Standard conversational temperature
   - Used in `generateTaskGuidance()`

### Token Limits

- **General Responses**: `max_tokens: 1024`
  - Allows for detailed, multi-paragraph responses
  - Sufficient for explanations and guidance

- **Task Parsing**: `max_tokens: 512`
  - Focused on structured JSON output
  - Prevents overly verbose responses

### Context Management

- **Conversation History**: Last 10 messages for general chat
- **Task Parsing**: Last 5 messages for focused context
- **Message Limit**: Maximum 50 messages per session (auto-cleanup)

## Model Selection

**Primary Model**: `@cf/meta/llama-3.1-8b-instruct`

**Reasoning**:
- Good balance of performance and speed
- Strong instruction-following capabilities
- Available on Cloudflare Workers AI
- Sufficient for task parsing and conversation

**Alternative Models** (if available):
- `@cf/meta/llama-3.3-70b-instruct` - Higher quality, slower
- `@cf/meta/llama-3.1-70b-instruct` - Alternative high-quality option

## Error Handling Prompts

### AI Generation Failure

When AI generation fails, the system uses:
```
Failed to generate AI response: {error}
```

### Task Parsing Failure

When task parsing fails, the system prompts:
```
The user wants to create a task but the description is unclear. Ask for clarification: "{userMessage}"
```

## Future Prompt Improvements

1. **Few-shot Examples**: Add example task descriptions and their parsed outputs
2. **Domain-specific Prompts**: Create specialized prompts for different task types
3. **Multi-language Support**: Extend prompts to support multiple languages
4. **Personality Customization**: Allow users to customize assistant personality
5. **Context-aware Prompts**: Dynamically adjust prompts based on user's task history

## Prompt Versioning

- **v1.0** (Current): Initial implementation with basic task parsing and conversation
- Future versions will be documented here as prompts evolve

---

**Note**: All prompts are designed to work with Llama 3.1 8B Instruct model. Adjustments may be needed for different models or use cases.

