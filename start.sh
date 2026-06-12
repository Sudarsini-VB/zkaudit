#!/usr/bin/env bash
set -e

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║       ZKAudit — Privacy-Preserving DeFi Audit   ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# Check Node
if ! command -v node &>/dev/null; then
  echo "❌ Node.js not found. Please install Node.js 18+ from https://nodejs.org"
  exit 1
fi
NODE_VER=$(node -v | cut -d. -f1 | tr -d 'v')
if [ "$NODE_VER" -lt 16 ]; then
  echo "❌ Node.js 16+ required. Found: $(node -v)"
  exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install backend
echo ""
echo "📦 Installing backend dependencies..."
cd backend && npm install --silent
cd ..

# Install frontend
echo "📦 Installing frontend dependencies..."
cd frontend && npm install --silent
cd ..

echo ""
echo "🚀 Starting services..."
echo ""

# Start backend in background
cd backend
node src/index.js &
BACKEND_PID=$!
cd ..

sleep 1

# Start frontend
cd frontend
echo "🌐 Starting frontend on http://localhost:3000"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:4000"
echo "  API Docs:  http://localhost:4000/api/health"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Press Ctrl+C to stop both services."
echo ""

# Cleanup on exit
trap "kill $BACKEND_PID 2>/dev/null; echo ''; echo 'Services stopped.'" EXIT

npm run dev
