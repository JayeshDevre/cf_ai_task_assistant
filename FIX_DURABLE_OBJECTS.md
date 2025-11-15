# Fix: Durable Objects Binding Error

## The Error

```
Cannot create binding for class in script 'cf-ai-task-assistant' that does not exist.
```

## The Problem

The `wrangler.toml` had `script_name = "cf-ai-task-assistant"` which tells Wrangler to bind to a deployed worker script. But the worker doesn't exist in Cloudflare yet, so it fails.

## The Fix

Removed `script_name` from the Durable Objects binding. This allows:
- **Local dev**: Durable Objects work locally without needing deployment
- **Deploy**: Wrangler automatically sets the script_name when you deploy

## What Changed

**Before**:
```toml
[[durable_objects.bindings]]
name = "TASK_STATE"
class_name = "TaskState"
script_name = "cf-ai-task-assistant"  # ❌ This caused the error
```

**After**:
```toml
[[durable_objects.bindings]]
name = "TASK_STATE"
class_name = "TaskState"
# script_name removed - set automatically on deploy
```

## Now Try Again

1. **Start the worker**:
   ```bash
   cd worker
   npm run dev
   ```

2. **It should work now!** The Durable Objects will work locally.

3. **When you deploy**, Wrangler will automatically handle the script_name.

## If You Still Get Errors

If you get AI binding errors, you still need to:
1. Make sure you're logged in: `npx wrangler login`
2. Deploy once: `npm run deploy` (this creates the worker in Cloudflare)
3. Then local dev should work for both Durable Objects and AI

