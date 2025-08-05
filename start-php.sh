#!/bin/bash

# Start PHP server for THG Monitoring Dashboard
echo "Starting THG Monitoring Dashboard (PHP)..."

# Kill any existing PHP servers
pkill -f "php -S" 2>/dev/null || true

# Start PHP server
php -S 0.0.0.0:5000 index.php &
PHP_PID=$!

echo "PHP server started on port 5000 (PID: $PHP_PID)"
echo "Dashboard available at: http://localhost:5000"

# Keep the script running so workflow doesn't exit
wait $PHP_PID