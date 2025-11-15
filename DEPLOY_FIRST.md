# Fix: Deploy Worker First

## The Problem

The error `A request to the Cloudflare API (/accounts/.../edge-preview) failed` means the worker script doesn't exist in Cloudflare yet. You need to deploy it first before using `--remote` mode.

## Solution: Deploy the Worker

### Step 1: Make Sure You're Logged In

```bash
cd worker
npx wrangler login
```

### Step 2: Deploy the Worker

```bash
cd worker
npm run deploy
```

This will:
- Upload your worker to Cloudflare
- Create the Durable Objects namespace
- Make the worker available in the cloud

**Note**: First deployment might take 1-2 minutes.

### Step 3: After Deployment, Use Local Dev Mode

Once deployed, you can use local dev mode (which will still use remote AI):

```bash
cd worker
npm run dev
```

The AI will work because it connects to Cloudflare's AI service even in local mode.

## Alternative: Use Local Dev Without Remote Flag

The `--remote` flag tries to run the entire worker on Cloudflare's edge. Since we only need AI (which works remotely anyway), we can use local dev mode:

```bash
cd worker
npm run dev
```

This runs the worker locally but AI calls go to Cloudflare's infrastructure automatically.

## If Deployment Fails

### Check 1: Account Permissions
Make sure your Cloudflare account has:
- Workers enabled
- Workers AI enabled
- Durable Objects enabled

### Check 2: Worker Name Conflict
If you get "worker name already exists":
- Change the name in `wrangler.toml`
- Or delete the existing worker from Cloudflare dashboard

### Check 3: Check Your Account
```bash
npx wrangler whoami
```
Should show your Cloudflare account email.

## Recommended Approach

1. **Deploy once** to set everything up:
   ```bash
   cd worker
   npm run deploy
   ```

2. **Then use local dev** for development:
   ```bash
   npm run dev
   ```

3. The AI will work because `@cloudflare/ai` automatically connects to Cloudflare's AI service, even in local mode.

## Why This Works

- Workers AI (`@cloudflare/ai`) connects to Cloudflare's infrastructure automatically
- You don't need `--remote` flag for AI to work
- Local dev mode is faster for development
- `--remote` is only needed if you want to test the entire worker on Cloudflare's edge

Try deploying first, then use regular `npm run dev`!

