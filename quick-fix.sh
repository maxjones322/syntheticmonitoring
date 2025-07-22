#!/bin/bash

# Quick fix for PHP-FPM service issue
echo "Fixing PHP-FPM service..."

# Check what PHP versions are available
echo "Available PHP versions:"
apt list --installed | grep php | grep fpm

# Find the correct PHP-FPM service
if systemctl list-units --all | grep -q "php8.2-fpm"; then
    PHP_VERSION="8.2"
elif systemctl list-units --all | grep -q "php8.1-fpm"; then
    PHP_VERSION="8.1"
elif systemctl list-units --all | grep -q "php8.0-fpm"; then
    PHP_VERSION="8.0"
elif systemctl list-units --all | grep -q "php7.4-fpm"; then
    PHP_VERSION="7.4"
else
    echo "No PHP-FPM service found. Installing PHP..."
    apt update
    apt install -y php-fpm php-pgsql php-mbstring php-xml php-curl
    
    # Check again after installation
    if systemctl list-units --all | grep -q "php8"; then
        PHP_VERSION=$(systemctl list-units --all | grep "php8.*-fpm" | head -1 | sed 's/.*php\([0-9]\.[0-9]\).*/\1/')
    else
        PHP_VERSION="7.4"
    fi
fi

echo "Found PHP version: $PHP_VERSION"

# Update nginx configuration with correct PHP version
NGINX_CONFIG="/etc/nginx/sites-available/thg-monitoring"
if [ -f "$NGINX_CONFIG" ]; then
    echo "Updating nginx configuration..."
    sed -i "s/php[0-9]\.[0-9]/php${PHP_VERSION}/g" $NGINX_CONFIG
    
    # Test nginx configuration
    nginx -t
    if [ $? -eq 0 ]; then
        echo "Nginx configuration updated successfully"
    else
        echo "Nginx configuration error!"
        exit 1
    fi
fi

# Start the correct PHP-FPM service
echo "Starting PHP-FPM service..."
systemctl start php${PHP_VERSION}-fpm
systemctl enable php${PHP_VERSION}-fpm

# Restart nginx
systemctl restart nginx

# Check status
echo ""
echo "Service status:"
systemctl status php${PHP_VERSION}-fpm --no-pager -l
echo ""
systemctl status nginx --no-pager -l

echo ""
echo "Fix complete! Your application should now be working."
echo "Check your browser: http://your-server-ip"