# Diagnose AI Not Responding

## Quick Test

### 1. Test AI Endpoint

```bash
curl http://localhost:8787/test-ai
```

**If you see:**
- `"aiAvailable": false` or `"deployed": false` → **Worker not deployed**
- `"success": true` → **AI is working!**
- Error message → Check the error details

### 2. Check Worker Terminal

When you send a message, look for:
- ✅ `"Processing chat message with AI: ..."` → Message received, AI being called
- ❌ `"AI binding is not available"` → **Need to deploy**
- ❌ `"AI generation error"` → Check error details

### 3. Check Browser Console

Look for:
- `"WebSocket connected"` ✅
- Any error messages about AI
- What response you get (if any)

## Most Common Issue: Not Deployed

**The AI binding (`env.AI`) only works AFTER you deploy the worker.**

### Solution: Deploy the Worker

```bash
cd worker
npm run deploy
```

**After deployment:**
1. Restart dev: `npm run dev`
2. Test again: Send a message
3. AI should respond!

## If Already Deployed

### Check Deployment Status

```bash
cd worker
npx wrangler whoami  # Verify you're logged in
npx wrangler deployments list  # See deployment history
```

### Test AI Directly

```bash
curl http://localhost:8787/test-ai
```

If this fails, the deployment might not have worked.

## Debug Steps

1. **Check if worker is deployed:**
   ```bash
   curl https://cf-ai-task-assistant.<your-subdomain>.workers.dev/health
   ```

2. **Check AI binding:**
   ```bash
   curl http://localhost:8787/test-ai
   ```

3. **Check worker logs:**
   - Look at terminal where `npm run dev` is running
   - Send a message
   - See what errors appear

4. **Check browser console:**
   - Open DevTools (F12)
   - Send a message
   - See what WebSocket messages are received

## Expected Behavior

### ✅ Working:
- Send "Hello" → AI responds with greeting
- Send "Create a task..." → Task is created
- No errors in console/terminal

### ❌ Not Working:
- Send message → No response
- See error: "AI service not available"
- Worker terminal shows: "AI binding is not available"

## Quick Fix

**99% of the time, the issue is: Worker not deployed**

```bash
cd worker
npm run deploy
```

Then restart and test!

