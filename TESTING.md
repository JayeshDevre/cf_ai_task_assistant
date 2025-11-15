# Testing Guide - CF AI Task Assistant

## Quick Start Testing

### Step 1: Start the Worker

```bash
cd worker
npm install  # If not already done
npm run dev
```

You should see:
```
[wrangler:info] Ready on http://localhost:8787
```

### Step 2: Test Worker Endpoints

Open a new terminal and test:

```bash
# Test root endpoint
curl http://localhost:8787/

# Test health endpoint
curl http://localhost:8787/health
```

Expected responses:
- Root: JSON with service information
- Health: `{"status":"ok"}`

### Step 3: Start the Frontend

In a new terminal:

```bash
cd pages
npm install  # If not already done
npm run dev
```

You should see:
```
VITE v5.x.x  ready in xxx ms
➜  Local:   http://localhost:3000/
```

### Step 4: Open Browser

1. Open `http://localhost:3000` in your browser
2. You should see:
   - Connection status indicator (top-right)
   - Chat interface
   - Task list sidebar (empty initially)
   - Input field and microphone button

### Step 5: Test WebSocket Connection

1. Open browser console (F12 or Cmd+Option+I)
2. Look for: `WebSocket connected`
3. Connection status should show: `● Connected` (green)

If you see connection errors, check:
- Worker is running on port 8787
- No firewall blocking WebSocket connections
- Browser console for specific error messages

## Feature Testing

### Test 1: Basic Chat

1. Type a message in the input field: `"Hello, how are you?"`
2. Press Enter or click Send
3. You should see:
   - Your message appears on the right (user message)
   - AI response appears on the left (assistant message)
   - Response should be conversational and helpful

### Test 2: Task Creation via Chat

1. Type: `"Create a task to prepare for a job interview"`
2. Press Enter
3. You should see:
   - Your message appears
   - AI processes and creates a task
   - Task appears in the sidebar with:
     - Title: "Prepare for Job Interview" (or similar)
     - Description
     - List of steps
   - AI confirms task creation in chat

### Test 3: Voice Input

1. Click the microphone button (🎤)
2. Grant microphone permission if prompted
3. Speak: `"Create a task to organize my workspace"`
4. You should see:
   - Microphone button turns red (recording)
   - Status shows "Listening..."
   - After speaking, status shows what was heard
   - Your spoken text appears in chat
   - Task is created (same as text input)

**Note**: Voice input works in:
- ✅ Chrome/Edge (Chromium)
- ✅ Safari
- ❌ Firefox (not supported)

### Test 4: Task List

1. Create multiple tasks using different requests:
   - `"Create a task to plan a vacation"`
   - `"Help me organize a birthday party"`
   - `"I need to prepare for an exam"`
2. Check the sidebar:
   - All tasks should appear
   - Each task shows:
     - Title
     - Description
     - Number of steps
     - Status (pending)
     - Creation time

### Test 5: Conversation Memory

1. Send: `"My name is John"`
2. Send: `"What's my name?"`
3. AI should remember: `"Your name is John"`

This tests that Durable Objects are storing conversation history.

### Test 6: Task Details

1. Create a task: `"Create a task to write a blog post"`
2. Check the task in sidebar:
   - Should show multiple steps
   - Steps should be sequential
   - Each step should be clear and actionable

## Advanced Testing

### Test WebSocket Directly

Using browser console:

```javascript
const ws = new WebSocket('ws://localhost:8787');

ws.onopen = () => {
  console.log('Connected!');
  ws.send(JSON.stringify({
    type: 'chat',
    content: 'Hello from console!'
  }));
};

ws.onmessage = (event) => {
  console.log('Received:', JSON.parse(event.data));
};
```

### Test API Endpoints

```bash
# Get tasks (replace sessionId with actual session ID)
curl "http://localhost:8787/api/tasks?sessionId=test123"

# Get messages
curl "http://localhost:8787/api/messages?sessionId=test123"
```

### Check Worker Logs

In the worker terminal, you should see:
- WebSocket connection logs
- AI request logs
- Any errors or warnings

## Troubleshooting Tests

### Issue: WebSocket Not Connecting

**Symptoms**: Connection status shows "Disconnected"

**Solutions**:
1. Check worker is running: `curl http://localhost:8787/health`
2. Check browser console for errors
3. Verify WebSocket URL in `pages/app.ts`
4. Try refreshing the page

### Issue: AI Not Responding

**Symptoms**: Messages sent but no AI response

**Solutions**:
1. Check worker logs for AI errors
2. Verify Workers AI is enabled in Cloudflare account
3. Check if AI binding is configured: `wrangler.toml`
4. Look for rate limiting errors in logs

### Issue: Tasks Not Appearing

**Symptoms**: AI says task created but sidebar is empty

**Solutions**:
1. Check browser console for errors
2. Verify WebSocket messages are being received
3. Check if `task_created` message type is handled
4. Refresh page and check if tasks persist (Durable Objects)

### Issue: Voice Input Not Working

**Symptoms**: Microphone button doesn't respond

**Solutions**:
1. Check browser compatibility (Chrome/Edge/Safari)
2. Grant microphone permissions
3. Check browser console for errors
4. Verify Web Speech API is supported

## Expected Behavior Summary

✅ **Working Correctly**:
- WebSocket connects automatically
- Chat messages send and receive
- AI generates helpful responses
- Tasks are created from natural language
- Tasks appear in sidebar
- Voice input transcribes speech
- Conversation history is maintained
- Connection status updates correctly

❌ **Not Working**:
- 404 errors on root endpoint (should return service info)
- WebSocket connection fails
- AI responses are empty or errors
- Tasks don't appear in sidebar
- Voice input doesn't start

## Performance Checks

1. **Response Time**: AI responses should appear within 2-5 seconds
2. **Task Creation**: Tasks should be created within 3-7 seconds
3. **WebSocket**: Messages should be instant (< 100ms)
4. **UI Updates**: Should be smooth, no lag

## Next Steps After Testing

If everything works:
1. ✅ Deploy to Cloudflare
2. ✅ Update frontend with production worker URL
3. ✅ Test in production environment
4. ✅ Share the deployed link

If issues found:
1. Check error messages in console/logs
2. Verify all dependencies are installed
3. Check Cloudflare account settings
4. Review the troubleshooting section above

