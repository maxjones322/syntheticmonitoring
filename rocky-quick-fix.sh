#!/bin/bash

# Quick fix for Rocky Linux PHP-FPM and nginx setup
echo "Quick fix for Rocky Linux..."

# Install missing packages if needed
echo "Installing required packages..."
dnf install -y nginx php php-fpm php-pgsql php-mbstring php-xml php-curl postgresql

# Configure PHP-FPM for nginx
echo "Configuring PHP-FPM..."
PHP_FPM_CONF="/etc/php-fpm.d/www.conf"
cp $PHP_FPM_CONF $PHP_FPM_CONF.backup

sed -i 's/user = apache/user = nginx/' $PHP_FPM_CONF
sed -i 's/group = apache/group = nginx/' $PHP_FPM_CONF
sed -i 's/listen.owner = apache/listen.owner = nginx/' $PHP_FPM_CONF
sed -i 's/listen.group = apache/listen.group = nginx/' $PHP_FPM_CONF

# Fix nginx configuration
NGINX_CONFIG="/etc/nginx/conf.d/thg-monitoring.conf"
if [ ! -f "$NGINX_CONFIG" ]; then
    # Create basic nginx configuration
    tee $NGINX_CONFIG > /dev/null <<EOF
server {
    listen 80;
    server_name _;
    
    root /var/www/syntheticmonitoring;
    index index.php;
    
    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }
    
    location ~ \.php$ {
        fastcgi_pass 127.0.0.1:9000;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
        include fastcgi_params;
    }
    
    location ~ /\. {
        deny all;
    }
}
EOF
fi

# Set permissions
chown -R nginx:nginx /var/www/syntheticmonitoring
chmod -R 755 /var/www/syntheticmonitoring

# Configure SELinux if enabled
if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" != "Disabled" ]; then
    echo "Configuring SELinux..."
    setsebool -P httpd_can_network_connect 1 2>/dev/null || true
    setsebool -P httpd_execmem 1 2>/dev/null || true
fi

# Test nginx configuration
nginx -t
if [ $? -ne 0 ]; then
    echo "Nginx configuration has errors!"
    exit 1
fi

# Start services
systemctl start php-fpm
systemctl start nginx
systemctl enable php-fpm
systemctl enable nginx

# Configure firewall
if systemctl is-active --quiet firewalld; then
    echo "Opening port 80 in firewall..."
    firewall-cmd --permanent --add-service=http
    firewall-cmd --reload
fi

echo ""
echo "Quick fix complete!"
echo ""
echo "Services status:"
systemctl status php-fpm --no-pager -l | head -3
systemctl status nginx --no-pager -l | head -3

echo ""
echo "Test your application: http://your-server-ip"