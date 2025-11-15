# Debugging Guide

## What's Not Working?

Please tell me specifically:
1. **Frontend won't start?** - Error when running `npm run dev`?
2. **WebSocket won't connect?** - Browser console shows connection errors?
3. **AI not responding?** - Messages sent but no AI reply?
4. **Tasks not appearing?** - AI says task created but sidebar empty?
5. **Voice input not working?** - Microphone button doesn't respond?

## Quick Diagnostic Steps

### 1. Check Worker is Running
```bash
curl http://localhost:8787/health
# Should return: {"status":"ok"}
```

### 2. Check Frontend Build
```bash
cd pages
npm run build
# Should complete without errors
```

### 3. Check Browser Console
- Open browser DevTools (F12)
- Go to Console tab
- Look for red error messages
- Share any errors you see

### 4. Check Network Tab
- Open browser DevTools (F12)
- Go to Network tab
- Filter by "WS" (WebSocket)
- Try connecting and see if WebSocket connection appears
- Check if it shows "101 Switching Protocols" or an error

### 5. Check Worker Logs
Look at the terminal where worker is running (`npm run dev` in worker directory)
- Are there any error messages?
- Do you see WebSocket connection logs?

## Common Issues & Fixes

### Issue: "WebSocket connection failed"
**Fix**: 
- Make sure worker is running on port 8787
- Check if port 8787 is blocked by firewall
- Try: `curl http://localhost:8787/health` to verify worker is accessible

### Issue: "AI binding not found" or "AI is not defined"
**Fix**:
- You need to deploy to Cloudflare or use `wrangler dev --remote`
- Local development requires Cloudflare account setup
- Run: `cd worker && npx wrangler login`
- Then: `npx wrangler dev --remote` (uses Cloudflare's AI)

### Issue: "Cannot find module" errors
**Fix**:
```bash
cd worker && npm install
cd ../pages && npm install
```

### Issue: Frontend shows blank page
**Fix**:
- Check browser console for errors
- Verify `index.html` exists in `pages/` directory
- Check if Vite is serving files correctly

### Issue: "CORS error" in browser
**Fix**:
- Worker should handle CORS (already configured)
- Check if worker is actually running
- Verify WebSocket upgrade is working

## Test WebSocket Manually

Open browser console and run:

```javascript
const ws = new WebSocket('ws://localhost:8787');
ws.onopen = () => console.log('✅ Connected!');
ws.onerror = (e) => console.error('❌ Error:', e);
ws.onmessage = (e) => console.log('📨 Message:', JSON.parse(e.data));
ws.onclose = () => console.log('🔌 Closed');

// Send a test message
setTimeout(() => {
  ws.send(JSON.stringify({ type: 'chat', content: 'test' }));
}, 1000);
```

If this works, WebSocket is fine. If not, there's a connection issue.

## Get Detailed Error Information

Please share:
1. **Browser console errors** (copy/paste)
2. **Worker terminal output** (any errors shown)
3. **What you tried** (which step failed)
4. **Expected vs Actual** (what should happen vs what happened)

