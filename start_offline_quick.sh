#!/bin/bash

# i-Drill Offline Dashboard - Linux/macOS

echo "🚀 i-Drill Offline Dashboard"
echo ""

# Create .env if missing
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file..."
    cat > .env << 'EOF'
POSTGRES_DB=drilling_db
POSTGRES_USER=drill_user
POSTGRES_PASSWORD=drill_password
SECRET_KEY=dev-secret-key-1234567890123456789012
DEFAULT_ADMIN_PASSWORD=admin123456
EOF
fi

echo "✅ Starting services..."
docker compose -f docker-compose.offline.yml up -d

echo ""
echo "⏳ Waiting for services to be ready..."
sleep 8

echo ""
echo "✅ Dashboard is ready!"
echo ""
echo "📱 Open in browser:"
echo "   http://localhost:3001"
echo ""
echo "📚 API Documentation:"
echo "   http://localhost:8001/docs"
echo ""
echo "⏸️  To stop:"
echo "   docker compose -f docker-compose.offline.yml down"
echo ""
echo "📊 View logs:"
echo "   docker compose -f docker-compose.offline.yml logs -f"
echo ""
