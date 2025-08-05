#!/bin/bash

# Script to populate the production database with seed data
# Run this on your Rocky Linux server

echo "=========================================="
echo "Populating THG Monitoring Database"
echo "=========================================="

# Switch to the application directory
cd /opt/synthetic-monitoring

# Set production environment
export NODE_ENV=production
export DATABASE_URL="postgresql://monitoring_user:MonitoringSecure2024!@localhost:5432/synthetic_monitoring"

echo "🗄️  Pushing database schema..."
npm run db:push

echo "🌱 Seeding database with THG site data..."
node -r tsx/cjs server/seed.ts

echo ""
echo "✅ Database populated successfully!"
echo ""
echo "📊 Your database now contains:"
echo "   • 8 THG ecommerce sites (Lookfantastic, Myprotein, Coggles, etc.)"
echo "   • 96 journey runs (12 per site over 24 hours)"
echo "   • Realistic performance data with some failures and warnings"
echo "   • 3 sample incidents (resolved, open, investigating)"
echo "   • Dashboard metrics"
echo ""
echo "🌐 View your dashboard at: http://$(hostname -I | awk '{print $1}')"
echo "=========================================="