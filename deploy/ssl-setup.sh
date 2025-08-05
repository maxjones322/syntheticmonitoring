#!/bin/bash

# SSL/TLS Setup Script for THG Synthetic Monitoring Dashboard
# Run as root after basic installation

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   log_error "This script must be run as root"
   exit 1
fi

# Get domain name from user
read -p "Enter your domain name (e.g., monitoring.yourdomain.com): " DOMAIN_NAME

if [ -z "$DOMAIN_NAME" ]; then
    log_error "Domain name is required"
    exit 1
fi

# Install certbot
log_info "Installing certbot for Let's Encrypt SSL certificates..."
yum install -y certbot python2-certbot-nginx

# Update nginx configuration for SSL
log_info "Updating nginx configuration for domain: $DOMAIN_NAME"
cat > /etc/nginx/conf.d/synthetic-monitoring.conf << EOF
server {
    listen 80;
    server_name $DOMAIN_NAME;
    
    # Redirect HTTP to HTTPS
    return 301 https://\$server_name\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name $DOMAIN_NAME;

    # SSL configuration will be added by certbot
    
    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Timeout settings
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
EOF

# Test nginx configuration
log_info "Testing nginx configuration..."
nginx -t

# Restart nginx
systemctl restart nginx

# Obtain SSL certificate
log_info "Obtaining SSL certificate from Let's Encrypt..."
certbot --nginx -d $DOMAIN_NAME --non-interactive --agree-tos --email admin@$DOMAIN_NAME

# Set up automatic renewal
log_info "Setting up automatic SSL certificate renewal..."
(crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | crontab -

# Update firewall for HTTPS
log_info "Updating firewall for HTTPS..."
if systemctl is-active --quiet firewalld; then
    firewall-cmd --permanent --add-service=https
    firewall-cmd --reload
fi

log_info "=========================================="
log_info "SSL Setup Complete!"
log_info "=========================================="
log_info "Your application is now available at:"
log_info "https://$DOMAIN_NAME"
log_info ""
log_info "SSL certificate will auto-renew via cron job"
log_info "Check renewal: certbot renew --dry-run"
log_info "=========================================="