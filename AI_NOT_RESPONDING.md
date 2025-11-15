# Fix: Chat Not Responding

## Most Likely Cause: AI Binding Not Available

The AI binding (`env.AI`) is **not available in local dev mode** until you deploy the worker to Cloudflare.

## Quick Fix

### Option 1: Deploy the Worker (Recommended)

```bash
cd worker
npx wrangler login  # If not already logged in
npm run deploy
```

This will:
- Upload your worker to Cloudflare
- Enable the AI binding
- Make AI work in both local dev and production

**After deployment**, restart your dev server:
```bash
npm run dev
```

### Option 2: Check Worker Terminal

Look at the terminal where `npm run dev` is running. You should see error messages like:
- `AI binding not available`
- `Failed to generate AI response`
- Any errors when you send a message

## How to Verify

### 1. Check Worker Logs

When you send a message, check the worker terminal. You should see:
- ✅ Message received logs
- ✅ AI processing logs
- ❌ Error messages (if AI isn't working)

### 2. Check Browser Console

Look for:
- `WebSocket connected` ✅
- `WebSocket error` ❌
- Any error messages about AI

### 3. Test Message Flow

1. Send a message: "Hello"
2. Check worker terminal - do you see the message?
3. Check worker terminal - any errors?
4. Check browser - any error response?

## Expected Behavior

### ✅ Working:
- Message sent → Worker receives it
- Worker processes → Calls AI
- AI responds → Message sent back
- Browser receives → Shows in chat

### ❌ Not Working (AI):
- Message sent → Worker receives it ✅
- Worker processes → **AI call fails** ❌
- Error message shown → "AI service not available"

## Solution

**Deploy the worker** - this is required for AI to work:

```bash
cd worker
npm run deploy
```

Then restart dev and try again!

