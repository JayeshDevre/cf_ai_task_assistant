# CF AI Task Assistant

An AI-powered task automation assistant built on Cloudflare Workers AI, featuring natural language task creation, workflow management, and both chat and voice input capabilities.

## 🚀 Features

- **AI-Powered Task Creation**: Describe tasks in natural language, and the AI creates structured workflows
- **Workflow Management**: View, track, and manage multi-step tasks
- **Dual Input Methods**: 
  - **Chat Interface**: Type your requests and tasks
  - **Voice Input**: Speak your tasks using Web Speech API
- **Conversation Memory**: AI remembers context within sessions using Durable Objects
- **Real-time Communication**: WebSocket-based real-time updates
- **Modern UI**: Clean, responsive interface built with vanilla TypeScript

## 🏗️ Architecture

### Components

1. **LLM Integration (Workers AI)**
   - Uses Llama 3.1 8B Instruct model via Cloudflare Workers AI
   - Handles task parsing, workflow generation, and natural language understanding
   - Processes both chat and transcribed voice input

2. **Workflow Coordination (Durable Objects)**
   - Manages user sessions and conversation history
   - Stores task definitions, workflow steps, and execution state
   - Handles multi-turn conversations for complex task creation

3. **User Input (Cloudflare Pages)**
   - Chat interface with text input
   - Voice input using Web Speech API (SpeechRecognition)
   - WebSocket connection to Worker for real-time communication

4. **Memory/State Management**
   - Durable Objects store conversation history, user preferences, and task templates
   - Session-based state per user connection
   - Automatic cleanup of old messages (keeps last 50 messages)

## 📁 Project Structure

```
cf_ai_task_assistant/
├── worker/                    # Cloudflare Worker
│   ├── src/
│   │   ├── index.ts          # Main Worker entry point
│   │   ├── ai-handler.ts     # LLM integration with Workers AI
│   │   ├── durable-objects/
│   │   │   └── TaskState.ts  # Durable Object for state management
│   │   └── types.ts          # TypeScript type definitions
│   ├── wrangler.toml         # Cloudflare configuration
│   └── package.json
├── pages/                     # Frontend (Cloudflare Pages)
│   ├── src/
│   │   ├── index.html        # Main page
│   │   ├── app.ts            # Frontend application logic
│   │   ├── components/
│   │   │   ├── ChatInterface.ts  # Chat UI component
│   │   │   ├── VoiceInput.ts     # Voice input component
│   │   │   └── TaskList.ts       # Task display component
│   │   └── styles.css        # Styling
│   ├── vite.config.ts
│   └── package.json
├── README.md                  # This file
├── PROMPTS.md                 # AI prompts documentation
├── LICENSE                    # MIT License
└── .gitignore
```

## 🛠️ Prerequisites

- **Node.js** 18+ and npm
- **Cloudflare Account** with Workers AI enabled
- **Wrangler CLI** (installed via npm)
- **Modern Browser** with Web Speech API support (Chrome, Edge, Safari)

## 📦 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/JayeshDevre/cf_ai_task_assistant.git
cd cf_ai_task_assistant
```

### 2. Install Dependencies

#### Worker Dependencies

```bash
cd worker
npm install
```

#### Frontend Dependencies

```bash
cd ../pages
npm install
```

### 3. Configure Cloudflare

1. **Login to Cloudflare**

```bash
cd worker
npx wrangler login
```

2. **Configure Workers AI**

The `wrangler.toml` file already includes the AI binding. Ensure your Cloudflare account has Workers AI enabled.

3. **Deploy Durable Objects Migration**

```bash
npx wrangler deploy
```

This will create the Durable Objects namespace and deploy the worker.

## 🚀 Running Locally

### Development Mode

#### 1. Start the Worker

```bash
cd worker
npm run dev
```

The worker will start on `http://localhost:8787` (or the port shown in the terminal).

#### 2. Start the Frontend

In a new terminal:

```bash
cd pages
npm run dev
```

The frontend will start on `http://localhost:3000` (or the port shown in the terminal).

#### 3. Configure Frontend Connection

If your worker is running on a different port, update the `WORKER_URL` in `pages/src/app.ts`:

```typescript
const WORKER_URL = 'ws://localhost:8787';
```

Or set it via environment variable:

```bash
VITE_WORKER_URL=ws://localhost:8787 npm run dev
```

### Production Build

#### Build Frontend

```bash
cd pages
npm run build
```

The built files will be in `pages/dist/`.

## 🌐 Deployment

### Deploy Worker

```bash
cd worker
npx wrangler deploy
```

### Deploy Frontend to Cloudflare Pages

1. **Via Wrangler**:

```bash
cd pages
npx wrangler pages deploy dist
```

2. **Via Cloudflare Dashboard**:
   - Go to Cloudflare Dashboard → Pages
   - Create a new project
   - Connect your GitHub repository
   - Set build command: `npm run build`
   - Set build output directory: `dist`

### Environment Variables

For production, ensure your Worker URL is set correctly. If deploying both worker and pages to Cloudflare:

- Worker will be available at: `https://cf-ai-task-assistant.<your-subdomain>.workers.dev`
- Update frontend to use: `wss://cf-ai-task-assistant.<your-subdomain>.workers.dev`

## 💻 Usage

### Creating Tasks

1. **Via Chat**: Type a message like:
   - "Create a task to prepare for a meeting"
   - "Help me plan a vacation"
   - "I need to organize my workspace"

2. **Via Voice**: Click the microphone button and speak your task request.

### Managing Tasks

- View all tasks in the sidebar
- Tasks are automatically created when you describe them
- Each task includes:
  - Title and description
  - Sequential steps
  - Status (pending, in-progress, completed)

### Example Interactions

```
You: "Create a task to prepare for a job interview"
AI: "I've created the task 'Prepare for Job Interview' with 5 steps. Would you like me to explain any step?"

You: "What tasks do I have?"
AI: "You currently have 3 tasks: [lists tasks]"
```

## 🔧 Configuration

### Worker Configuration (`worker/wrangler.toml`)

```toml
name = "cf-ai-task-assistant"
main = "src/index.ts"
compatibility_date = "2024-01-01"

[ai]
binding = "AI"

[[durable_objects.bindings]]
name = "TASK_STATE"
class_name = "TaskState"
script_name = "cf-ai-task-assistant"
```

### AI Model

The default model is `@cf/meta/llama-3.1-8b-instruct`. To use a different model, update `worker/src/ai-handler.ts`:

```typescript
const model = '@cf/meta/llama-3.3-70b-instruct'; // or your preferred model
```

## 🧪 Testing

See [TESTING.md](TESTING.md) for comprehensive testing instructions.

### Quick Test

1. **Start Worker**: `cd worker && npm run dev`
2. **Start Frontend**: `cd pages && npm run dev` (in another terminal)
3. **Open Browser**: `http://localhost:3000`
4. **Test Chat**: Type "Create a task to prepare for a meeting"
5. **Test Voice**: Click microphone button and speak a task request

### Test Worker Endpoints

```bash
# Test root endpoint
curl http://localhost:8787/

# Test health
curl http://localhost:8787/health
```

### Test WebSocket Connection

1. Open browser console (F12)
2. Check for "WebSocket connected" message
3. Connection status indicator shows in top-right corner

### Test Voice Input

1. Click the microphone button
2. Grant browser permissions if prompted
3. Speak your task request
4. Check that transcription appears in chat

## 📝 API Endpoints

### WebSocket

- **URL**: `ws://localhost:8787` (development) or your deployed worker URL
- **Message Types**:
  - `chat`: Text message
  - `voice`: Voice transcription
  - `create_task`: Explicit task creation
  - `list_tasks`: Request task list
  - `update_task`: Update task status

### HTTP Endpoints

- `GET /health`: Health check
- `GET /api/tasks?sessionId=<id>`: Get tasks for session
- `GET /api/messages?sessionId=<id>`: Get messages for session

## 🐛 Troubleshooting

### WebSocket Connection Issues

- Ensure the worker is running and accessible
- Check browser console for connection errors
- Verify CORS settings if accessing from different origin

### Voice Input Not Working

- Ensure browser supports Web Speech API (Chrome, Edge, Safari)
- Grant microphone permissions when prompted
- Check browser console for errors

### AI Responses Not Appearing

- Verify Workers AI is enabled in your Cloudflare account
- Check worker logs: `npx wrangler tail`
- Ensure AI binding is configured in `wrangler.toml`

### Durable Objects Not Persisting

- Ensure Durable Objects migration is deployed
- Check that `wrangler.toml` includes Durable Objects configuration
- Verify namespace is created: `npx wrangler durable-objects namespace list`

## 📚 Additional Resources

- [Cloudflare Workers AI Documentation](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects Documentation](https://developers.cloudflare.com/workers/learning/using-durable-objects/)
- [Cloudflare Pages Documentation](https://developers.cloudflare.com/pages/)
- [Web Speech API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**Jayesh Devre**
- GitHub: [@JayeshDevre](https://github.com/JayeshDevre)
- Repository: [cf_ai_task_assistant](https://github.com/JayeshDevre/cf_ai_task_assistant)

## 🙏 Acknowledgments

- Cloudflare for Workers AI and infrastructure
- Meta for Llama models
- Web Speech API for voice input capabilities

---

**Note**: This project was built as part of a Cloudflare AI assignment. All AI prompts used in development are documented in [PROMPTS.md](PROMPTS.md).

