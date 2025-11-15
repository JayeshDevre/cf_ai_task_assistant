#!/bin/bash
echo "Testing CF AI Task Assistant Worker..."
echo ""

echo "1. Testing root endpoint..."
curl -s http://localhost:8787/ | jq '.' || curl -s http://localhost:8787/
echo ""

echo "2. Testing health endpoint..."
curl -s http://localhost:8787/health
echo ""

echo "3. Testing WebSocket connection (requires node)..."
node -e "
const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:8787');

ws.on('open', () => {
  console.log('✅ WebSocket connected!');
  ws.send(JSON.stringify({ type: 'chat', content: 'Test message' }));
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  console.log('✅ Received:', msg.type);
  if (msg.type === 'ai_response') {
    console.log('   Response:', msg.content.substring(0, 50) + '...');
  }
  setTimeout(() => process.exit(0), 1000);
});

ws.on('error', (error) => {
  console.log('❌ WebSocket error:', error.message);
  process.exit(1);
});

setTimeout(() => {
  console.log('❌ Timeout waiting for response');
  process.exit(1);
}, 5000);
" 2>/dev/null || echo "⚠️  WebSocket test requires 'ws' package: npm install -g ws"

echo ""
echo "Done!"
