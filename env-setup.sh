#!/bin/bash

# Environment setup script for THG Monitoring Dashboard
# This helps you set up database environment variables

echo "THG Monitoring Dashboard - Environment Setup"
echo "=============================================="
echo ""

# Function to read user input with default value
read_with_default() {
    local prompt="$1"
    local default="$2"
    local var_name="$3"
    
    echo -n "$prompt [$default]: "
    read input
    if [ -z "$input" ]; then
        input="$default"
    fi
    eval "$var_name='$input'"
}

# Get database configuration
echo "Database Configuration:"
echo "-----------------------"

read_with_default "PostgreSQL Host" "localhost" "PGHOST"
read_with_default "PostgreSQL Port" "5432" "PGPORT"  
read_with_default "Database Name" "monitoring" "PGDATABASE"
read_with_default "Username" "postgres" "PGUSER"

echo -n "Password: "
read -s PGPASSWORD
echo ""
echo ""

# Create environment file
ENV_FILE="/var/www/syntheticmonitoring/.env"
echo "Creating environment file at $ENV_FILE"

sudo tee $ENV_FILE > /dev/null <<EOF
# Database Configuration
PGHOST=$PGHOST
PGPORT=$PGPORT
PGDATABASE=$PGDATABASE
PGUSER=$PGUSER
PGPASSWORD=$PGPASSWORD
EOF

sudo chown www-data:www-data $ENV_FILE
sudo chmod 600 $ENV_FILE

echo "Environment file created!"
echo ""

# Test database connection
echo "Testing database connection..."
if command -v psql &> /dev/null; then
    export PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD
    psql -h $PGHOST -U $PGUSER -d $PGDATABASE -c "SELECT version();" 2>/dev/null
    if [ $? -eq 0 ]; then
        echo "✓ Database connection successful!"
        echo ""
        
        # Check if schema exists
        TABLE_COUNT=$(psql -h $PGHOST -U $PGUSER -d $PGDATABASE -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')
        
        if [ "$TABLE_COUNT" -gt 0 ]; then
            echo "✓ Database schema already exists ($TABLE_COUNT tables found)"
        else
            echo "⚠ Database schema not found. Run this to initialize:"
            echo "psql -h $PGHOST -U $PGUSER -d $PGDATABASE -f /var/www/syntheticmonitoring/database/schema.sql"
        fi
    else
        echo "✗ Database connection failed. Please check your credentials."
    fi
else
    echo "psql not found. Install with: sudo apt install postgresql-client"
fi

echo ""
echo "Setup complete! You can now access your application."
echo ""

# Update PHP environment loading
PHP_ENV_FILE="/var/www/syntheticmonitoring/load_env.php"
sudo tee $PHP_ENV_FILE > /dev/null <<'EOF'
<?php
// Load environment variables from .env file
$envFile = __DIR__ . '/.env';
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) {
            continue; // Skip comments
        }
        list($name, $value) = explode('=', $line, 2);
        $_ENV[trim($name)] = trim($value);
        putenv(trim($name) . '=' . trim($value));
    }
}
?>
EOF

# Update index.php to load environment
sudo sed -i '2i require_once __DIR__ . "/load_env.php";' /var/www/syntheticmonitoring/index.php

echo "Environment loading configured in PHP!"