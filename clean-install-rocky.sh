#!/bin/bash

# Complete clean installation script for Rocky Linux
# WARNING: This removes all existing PHP, Nginx, and PostgreSQL installations

echo "Starting CLEAN installation for THG Monitoring Dashboard..."
echo "WARNING: This will remove all existing PHP, Nginx, and PostgreSQL!"
echo ""

# Set variables
APP_DIR="/var/www/syntheticmonitoring"
NGINX_SITE="thg-monitoring"

# Check if running with sudo
if [ "$EUID" -ne 0 ]; then
    echo "Please run this script with sudo"
    exit 1
fi

echo "Step 1: Removing existing installations..."
# Stop all services first
systemctl stop nginx php-fpm postgresql httpd apache2 2>/dev/null || true

# Remove all PHP, Nginx, and PostgreSQL packages
dnf remove -y nginx* php* postgresql* httpd* apache2* 2>/dev/null || true

# Clean up configuration directories
rm -rf /etc/nginx
rm -rf /etc/php*
rm -rf /var/lib/pgsql
rm -rf /usr/share/nginx
rm -rf /var/log/nginx
rm -rf /var/log/php*
rm -rf /etc/httpd

# Clean package cache
dnf clean all

echo "Step 2: Installing fresh packages..."
# Enable EPEL repository
dnf install -y epel-release

# Install latest versions
dnf install -y nginx php php-fpm php-pgsql php-mbstring php-xml php-curl php-json postgresql postgresql-server

# Initialize PostgreSQL (if you want local DB)
postgresql-setup --initdb 2>/dev/null || true

echo "Step 3: Creating fresh configurations..."

# Create mime.types file first
tee /etc/nginx/mime.types > /dev/null <<EOF
types {
    text/html                             html htm shtml;
    text/css                              css;
    text/xml                              xml;
    image/gif                             gif;
    image/jpeg                            jpeg jpg;
    image/png                             png;
    image/svg+xml                         svg svgz;
    image/x-icon                          ico;
    application/javascript                js;
    application/json                      json;
    application/pdf                       pdf;
    application/zip                       zip;
    text/plain                            txt;
    font/woff                             woff;
    font/woff2                            woff2;
    application/font-woff                 woff;
    application/font-woff2                woff2;
}
EOF

# Create nginx main configuration
tee /etc/nginx/nginx.conf > /dev/null <<EOF
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    log_format main '\$remote_addr - \$remote_user [\$time_local] "\$request" '
                    '\$status \$body_bytes_sent "\$http_referer" '
                    '"\$http_user_agent" "\$http_x_forwarded_for"';

    access_log /var/log/nginx/access.log main;

    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;

    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    include /etc/nginx/conf.d/*.conf;
}
EOF

# Create application-specific nginx configuration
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
    add_header Content-Security-Policy "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com https://cdn.tailwindcss.com; img-src 'self' data: https:; font-src 'self' https:;";
    
    # Main location block
    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }
    
    # PHP processing
    location ~ \.php$ {
        fastcgi_pass 127.0.0.1:9000;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
        include fastcgi_params;
    }
    
    # Security - deny sensitive files
    location ~ /\. {
        deny all;
    }
    
    location ~ /(composer|package)\.json$ {
        deny all;
    }
    
    location ~ /database/ {
        deny all;
    }
    
    # Static files caching
    location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Configure PHP-FPM
tee /etc/php-fpm.d/www.conf > /dev/null <<EOF
[www]
user = nginx
group = nginx
listen = 127.0.0.1:9000
listen.owner = nginx
listen.group = nginx
listen.mode = 0660
pm = dynamic
pm.max_children = 50
pm.start_servers = 5
pm.min_spare_servers = 5
pm.max_spare_servers = 35
pm.process_idle_timeout = 10s
pm.max_requests = 500
EOF

echo "Step 4: Setting up application directory..."
# Create and set up application directory
mkdir -p $APP_DIR
chown -R nginx:nginx $APP_DIR
chmod -R 755 $APP_DIR

# Create PHP info file for testing
tee $APP_DIR/info.php > /dev/null <<EOF
<?php
phpinfo();
// Database test
echo "<h2>Database Test</h2>";
try {
    \$host = \$_ENV['PGHOST'] ?? 'localhost';
    \$port = \$_ENV['PGPORT'] ?? '5432';
    \$dbname = \$_ENV['PGDATABASE'] ?? 'monitoring';
    \$username = \$_ENV['PGUSER'] ?? 'postgres';
    \$password = \$_ENV['PGPASSWORD'] ?? '';
    
    \$pdo = new PDO("pgsql:host=\$host;port=\$port;dbname=\$dbname", \$username, \$password);
    echo "<p style='color:green'>Database connection: SUCCESS</p>";
} catch(PDOException \$e) {
    echo "<p style='color:red'>Database connection: FAILED - " . \$e->getMessage() . "</p>";
}
?>
EOF

echo "Step 5: Configuring system settings..."
# Configure SELinux
if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" != "Disabled" ]; then
    echo "Configuring SELinux..."
    setsebool -P httpd_can_network_connect 1
    setsebool -P httpd_execmem 1
    semanage fcontext -a -t httpd_exec_t "$APP_DIR(/.*)?" 2>/dev/null || true
    restorecon -R $APP_DIR
fi

# Create log directories
mkdir -p /var/log/nginx /var/log/php-fpm
chown nginx:nginx /var/log/nginx /var/log/php-fpm

echo "Step 6: Testing configuration..."
# Test nginx configuration
nginx -t
if [ $? -ne 0 ]; then
    echo "ERROR: Nginx configuration test failed!"
    exit 1
fi

echo "Step 7: Starting services..."
# Start and enable all services
systemctl start php-fpm
systemctl start nginx
systemctl enable php-fpm
systemctl enable nginx

# Start PostgreSQL if you want local database
systemctl start postgresql
systemctl enable postgresql

# Configure firewall
if systemctl is-active --quiet firewalld; then
    echo "Configuring firewall..."
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    firewall-cmd --reload
fi

echo ""
echo "=========================================="
echo "CLEAN INSTALLATION COMPLETE!"
echo "=========================================="
echo ""
echo "Services installed and running:"
systemctl status nginx --no-pager -l | head -3
systemctl status php-fpm --no-pager -l | head -3
systemctl status postgresql --no-pager -l | head -3
echo ""
echo "Test URLs:"
echo "- PHP Info: http://your-server-ip/info.php"
echo "- Application: http://your-server-ip"
echo ""
echo "Next steps:"
echo "1. Copy your application files to $APP_DIR"
echo "2. Set database environment variables"
echo "3. Initialize database schema"
echo ""
echo "Application directory: $APP_DIR"
echo "Nginx config: /etc/nginx/conf.d/$NGINX_SITE.conf"
echo "PHP-FPM config: /etc/php-fpm.d/www.conf"