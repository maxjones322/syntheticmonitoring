#!/bin/bash

# Deployment script for THG Monitoring Dashboard on Ubuntu/Nginx

echo "Deploying THG Monitoring Dashboard..."

# Set variables
APP_DIR="/var/www/syntheticmonitoring"
NGINX_SITE="thg-monitoring"

# Check if running with sudo
if [ "$EUID" -ne 0 ]; then
    echo "Please run this script with sudo"
    exit 1
fi

# Detect available PHP versions
echo "Detecting PHP version..."
if apt-cache search php8.2-fpm | grep -q php8.2-fpm; then
    PHP_VERSION="8.2"
elif apt-cache search php8.1-fpm | grep -q php8.1-fpm; then
    PHP_VERSION="8.1"
elif apt-cache search php8.0-fpm | grep -q php8.0-fpm; then
    PHP_VERSION="8.0"
else
    PHP_VERSION="7.4"
fi

echo "Using PHP version: $PHP_VERSION"

# Install required packages
echo "Installing PHP and Nginx..."
apt update
apt install -y nginx php${PHP_VERSION}-fpm php${PHP_VERSION}-pgsql php${PHP_VERSION}-mbstring php${PHP_VERSION}-xml php${PHP_VERSION}-curl postgresql-client

# Stop nginx temporarily
systemctl stop nginx

# Create nginx site configuration
echo "Creating nginx configuration..."
tee /etc/nginx/sites-available/$NGINX_SITE > /dev/null <<EOF
server {
    listen 80;
    server_name _;
    
    root $APP_DIR;
    index index.php;
    
    # Security headers
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header X-XSS-Protection "1; mode=block";
    add_header Referrer-Policy "strict-origin-when-cross-origin";
    
    # Main location block - handle all requests
    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }
    
    # Handle PHP files
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/var/run/php/php${PHP_VERSION}-fpm.sock;
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
        include fastcgi_params;
    }
    
    # Deny access to sensitive files
    location ~ /\. {
        deny all;
    }
    
    location ~ /(composer|package)\.json$ {
        deny all;
    }
    
    location ~ /database/ {
        deny all;
    }
    
    # Enable gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
}
EOF

# Remove default nginx site and enable our site
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/$NGINX_SITE /etc/nginx/sites-enabled/

# Set proper permissions
chown -R www-data:www-data $APP_DIR
chmod -R 755 $APP_DIR

# Test nginx configuration
nginx -t
if [ $? -ne 0 ]; then
    echo "Nginx configuration error! Please check the config."
    exit 1
fi

# Start services
systemctl start php${PHP_VERSION}-fpm
systemctl start nginx
systemctl enable php${PHP_VERSION}-fpm
systemctl enable nginx

# Display status
echo ""
echo "Deployment complete!"
echo ""
echo "Services status:"
systemctl status php${PHP_VERSION}-fpm --no-pager -l
systemctl status nginx --no-pager -l
echo ""
echo "Your application should now be accessible via your server's IP address"
echo ""
echo "Don't forget to:"
echo "1. Set up your database environment variables"
echo "2. Initialize the database: psql -h \$PGHOST -U \$PGUSER -d \$PGDATABASE -f $APP_DIR/database/schema.sql"
echo "3. Configure firewall to allow port 80 if needed"
EOF

chmod +x deploy.sh