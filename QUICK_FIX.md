# Quick Fix - Getting It Working

## ⚠️ IMPORTANT: Workers AI Requires Remote Mode

**Workers AI does NOT work in local mode.** You must use `--remote` flag.

## Step-by-Step Fix

### 1. Make Sure You're Logged Into Cloudflare

```bash
cd worker
npx wrangler login
```

This will open a browser to authenticate with Cloudflare.

### 2. Restart Worker with Remote Mode

Stop your current worker (Ctrl+C) and restart:

```bash
cd worker
npm run dev
```

This now uses `wrangler dev --remote` which connects to Cloudflare's infrastructure.

### 3. Start Frontend

In a new terminal:

```bash
cd pages
npm run dev
```

### 4. Test in Browser

1. Open `http://localhost:3000`
2. Open browser console (F12)
3. Check for "WebSocket connected"
4. Try sending a message

## If Still Not Working

### Check 1: Are you logged in?
```bash
cd worker
npx wrangler whoami
```
Should show your Cloudflare account email.

### Check 2: Check Worker Logs
Look at the terminal where worker is running. You should see:
- No errors about AI binding
- WebSocket connection logs when you connect from browser

### Check 3: Test WebSocket Manually

Open browser console and run:

```javascript
const ws = new WebSocket('ws://localhost:8787');
ws.onopen = () => console.log('✅ Connected!');
ws.onerror = (e) => console.error('❌ Error:', e);
ws.onmessage = (e) => console.log('📨 Received:', JSON.parse(e.data));
```

### Check 4: Check Browser Console Errors

Open browser DevTools → Console tab
- Look for red error messages
- Share any errors you see

## Common Error Messages

### "AI binding not found" or "env.AI is undefined"
**Fix**: Use `npm run dev` (which now uses `--remote`)

### "WebSocket connection failed"
**Fix**: 
- Make sure worker is running
- Check if port 8787 is accessible
- Try: `curl http://localhost:8787/health`

### "Failed to generate AI response"
**Fix**: 
- Make sure you're logged in: `npx wrangler login`
- Use remote mode: `npm run dev` (already fixed)
- Check Cloudflare account has Workers AI enabled

## Still Having Issues?

Please share:
1. **Error message** from browser console
2. **Error message** from worker terminal
3. **What happens** when you try to send a message

