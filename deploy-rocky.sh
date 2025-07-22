#!/bin/bash

# Deployment script for THG Monitoring Dashboard on Rocky Linux/RHEL/CentOS

echo "Deploying THG Monitoring Dashboard on Rocky Linux..."

# Set variables
APP_DIR="/var/www/syntheticmonitoring"
NGINX_SITE="thg-monitoring"

# Check if running with sudo
if [ "$EUID" -ne 0 ]; then
    echo "Please run this script with sudo"
    exit 1
fi

# Enable EPEL repository for additional packages
echo "Enabling EPEL repository..."
dnf install -y epel-release

# Install required packages
echo "Installing PHP and Nginx..."
dnf install -y nginx php php-fpm php-pgsql php-mbstring php-xml php-curl postgresql

# Detect PHP version
PHP_VERSION=$(php -v | head -1 | cut -d' ' -f2 | cut -d'.' -f1,2)
echo "Detected PHP version: $PHP_VERSION"

# Configure PHP-FPM
echo "Configuring PHP-FPM..."
PHP_FPM_CONF="/etc/php-fpm.d/www.conf"
sed -i 's/user = apache/user = nginx/' $PHP_FPM_CONF
sed -i 's/group = apache/group = nginx/' $PHP_FPM_CONF
sed -i 's/listen.owner = apache/listen.owner = nginx/' $PHP_FPM_CONF
sed -i 's/listen.group = apache/listen.group = nginx/' $PHP_FPM_CONF

# Stop services temporarily
systemctl stop nginx php-fpm 2>/dev/null || true

# Create nginx site configuration
echo "Creating nginx configuration..."
tee /etc/nginx/conf.d/$NGINX_SITE.conf > /dev/null <<EOF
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
        fastcgi_pass 127.0.0.1:9000;
        fastcgi_index index.php;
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

# Remove default nginx configuration if it exists
rm -f /etc/nginx/conf.d/default.conf

# Set proper permissions
chown -R nginx:nginx $APP_DIR
chmod -R 755 $APP_DIR

# Configure SELinux if enabled
if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" != "Disabled" ]; then
    echo "Configuring SELinux..."
    setsebool -P httpd_can_network_connect 1
    setsebool -P httpd_execmem 1
    semanage fcontext -a -t httpd_exec_t "$APP_DIR(/.*)?" 2>/dev/null || true
    restorecon -R $APP_DIR
fi

# Test nginx configuration
nginx -t
if [ $? -ne 0 ]; then
    echo "Nginx configuration error! Please check the config."
    exit 1
fi

# Start and enable services
systemctl start php-fpm
systemctl start nginx
systemctl enable php-fpm
systemctl enable nginx

# Configure firewall
if systemctl is-active --quiet firewalld; then
    echo "Configuring firewall..."
    firewall-cmd --permanent --add-service=http
    firewall-cmd --reload
fi

# Display status
echo ""
echo "Deployment complete!"
echo ""
echo "Services status:"
systemctl status php-fpm --no-pager -l
echo ""
systemctl status nginx --no-pager -l
echo ""
echo "Your application should now be accessible via your server's IP address"
echo ""
echo "Don't forget to:"
echo "1. Set up your database environment variables"
echo "2. Initialize the database: psql -h \$PGHOST -U \$PGUSER -d \$PGDATABASE -f $APP_DIR/database/schema.sql"
echo "3. If using a domain name, update server_name in /etc/nginx/conf.d/$NGINX_SITE.conf"