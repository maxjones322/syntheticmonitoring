#!/bin/bash

# Quick development server script
# Run this for a simple PHP development server

echo "Starting THG Monitoring Dashboard..."

# Check if PHP is installed
if ! command -v php &> /dev/null; then
    echo "PHP is not installed. Please install PHP first:"
    echo "sudo apt update && sudo apt install php8.1 php8.1-cli php8.1-pgsql"
    exit 1
fi

# Check for required PHP extensions
php -m | grep -q pgsql
if [ $? -ne 0 ]; then
    echo "PostgreSQL PHP extension not found. Installing..."
    sudo apt install php8.1-pgsql
fi

# Set default environment variables if not set
export PGHOST=${PGHOST:-localhost}
export PGPORT=${PGPORT:-5432}
export PGDATABASE=${PGDATABASE:-monitoring}
export PGUSER=${PGUSER:-postgres}

if [ -z "$PGPASSWORD" ]; then
    echo "Warning: PGPASSWORD not set. You may need to set database credentials."
fi

# Display current settings
echo "Database settings:"
echo "  Host: $PGHOST"
echo "  Port: $PGPORT"
echo "  Database: $PGDATABASE"
echo "  User: $PGUSER"
echo ""

# Check if database schema exists
if command -v psql &> /dev/null; then
    echo "Testing database connection..."
    psql -h $PGHOST -U $PGUSER -d $PGDATABASE -c "SELECT COUNT(*) FROM sites;" 2>/dev/null
    if [ $? -ne 0 ]; then
        echo "Database not initialized. Run this to set up:"
        echo "psql -h $PGHOST -U $PGUSER -d $PGDATABASE -f database/schema.sql"
        echo ""
    fi
fi

# Start PHP development server
echo "Starting PHP development server on http://localhost:8000"
echo "Press Ctrl+C to stop"
echo ""

php -S localhost:8000