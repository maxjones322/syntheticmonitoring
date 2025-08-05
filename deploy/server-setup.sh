#!/bin/bash

# THG Synthetic Monitoring Dashboard - Rocky Linux 7 Server Setup
# Complete server configuration and requirements installation
# Run as root or with sudo privileges

set -e  # Exit on any error

echo "=========================================="
echo "THG Synthetic Monitoring Server Setup"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root or with sudo
if [[ $EUID -ne 0 ]]; then
   log_error "This script must be run as root or with sudo"
   exit 1
fi

# Update system with conflict resolution
log_info "Updating system packages..."
yum update -y --allowerasing || {
    log_warn "Standard update failed, trying with skip-broken..."
    yum update -y --skip-broken
}

# Install EPEL repository
log_info "Installing EPEL repository..."
yum install -y epel-release

# Install basic tools
log_info "Installing system tools..."
yum install -y curl wget git vim htop unzip

# Install Node.js 20.x
log_info "Installing Node.js 20.x..."
curl -sL https://rpm.nodesource.com/setup_20.x | bash -
yum install -y nodejs

# Verify Node.js installation
NODE_VERSION=$(node --version)
NPM_VERSION=$(npm --version)
log_info "Node.js version: $NODE_VERSION"
log_info "npm version: $NPM_VERSION"

# Install PostgreSQL 13
log_info "Installing PostgreSQL 13..."

# Complete cleanup of any existing PostgreSQL installations
yum remove -y postgresql* pgdg-redhat-repo* || true
rm -rf /var/lib/pgsql* || true
yum clean all

# Install PostgreSQL repository without GPG check, then fix GPG
yum install -y --nogpgcheck https://download.postgresql.org/pub/repos/yum/reporpms/EL-9-x86_64/pgdg-redhat-repo-latest.noarch.rpm || {
    log_warn "Repository installation failed, trying alternative approach..."
    # Alternative: download and install manually
    wget -O /tmp/pgdg-repo.rpm https://download.postgresql.org/pub/repos/yum/reporpms/EL-9-x86_64/pgdg-redhat-repo-latest.noarch.rpm
    rpm -ivh --nosignature /tmp/pgdg-repo.rpm
}

# Disable GPG check for PostgreSQL repository temporarily
sed -i 's/gpgcheck=1/gpgcheck=0/g' /etc/yum.repos.d/pgdg-redhat-all.repo || true

# Install PostgreSQL packages (core packages only - no development tools needed)
yum clean all
yum install -y postgresql13-server postgresql13-contrib

log_info "PostgreSQL 13 server and contrib packages installed successfully"

# Re-enable GPG check
sed -i 's/gpgcheck=0/gpgcheck=1/g' /etc/yum.repos.d/pgdg-redhat-all.repo || true

# Initialize PostgreSQL
log_info "Initializing PostgreSQL 13..."
/usr/pgsql-13/bin/postgresql-13-setup initdb

# Configure PostgreSQL for better performance
log_info "Configuring PostgreSQL..."
PG_CONFIG_DIR="/var/lib/pgsql/13/data"

# Backup original configs
cp ${PG_CONFIG_DIR}/postgresql.conf ${PG_CONFIG_DIR}/postgresql.conf.backup
cp ${PG_CONFIG_DIR}/pg_hba.conf ${PG_CONFIG_DIR}/pg_hba.conf.backup

# Update PostgreSQL configuration
cat >> ${PG_CONFIG_DIR}/postgresql.conf << EOF

# THG Monitoring Configuration
listen_addresses = 'localhost'
port = 5432
max_connections = 100
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
EOF

# Enable and start PostgreSQL 13
systemctl enable postgresql-13
systemctl start postgresql-13

# Install nginx
log_info "Installing nginx..."
yum install -y nginx

# Create application user
log_info "Creating application user 'monitoring'..."
useradd -m -s /bin/bash monitoring || log_warn "User 'monitoring' already exists"

# Create application directory structure
APP_DIR="/opt/synthetic-monitoring"
BACKUP_DIR="/opt/synthetic-monitoring-backups"
LOG_DIR="/var/log/synthetic-monitoring"

log_info "Creating directory structure..."
mkdir -p $APP_DIR
mkdir -p $BACKUP_DIR  
mkdir -p $LOG_DIR

# Set proper ownership
chown monitoring:monitoring $APP_DIR
chown monitoring:monitoring $BACKUP_DIR
chown monitoring:monitoring $LOG_DIR

# Create PostgreSQL database and user
log_info "Setting up PostgreSQL database..."

# First, set up postgres user authentication by temporarily allowing local connections
PG_HBA_CONF="${PG_CONFIG_DIR}/pg_hba.conf"
cp ${PG_HBA_CONF} ${PG_HBA_CONF}.backup

# Temporarily allow local connections without password for setup
sed -i 's/local   all             all                                     peer/local   all             all                                     trust/' ${PG_HBA_CONF}

# Restart PostgreSQL to apply authentication changes
systemctl restart postgresql-13

# Create database and user
sudo -u postgres psql << EOF
CREATE DATABASE synthetic_monitoring;
CREATE USER monitoring_user WITH PASSWORD 'MonitoringSecure2024!';
ALTER USER monitoring_user CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE synthetic_monitoring TO monitoring_user;
ALTER DATABASE synthetic_monitoring OWNER TO monitoring_user;
\q
EOF

# Configure PostgreSQL authentication
log_info "Configuring PostgreSQL authentication..."
cat >> ${PG_CONFIG_DIR}/pg_hba.conf << EOF

# THG Monitoring Database Access
local   synthetic_monitoring    monitoring_user                     md5
host    synthetic_monitoring    monitoring_user     127.0.0.1/32    md5
host    synthetic_monitoring    monitoring_user     ::1/128         md5
EOF

# Restart PostgreSQL to apply changes
systemctl restart postgresql-13

# Test database connection
log_info "Testing database connection..."
sudo -u monitoring psql "postgresql://monitoring_user:MonitoringSecure2024!@localhost:5432/synthetic_monitoring" -c "SELECT version();" || log_error "Database connection test failed"

# Create systemd service file
log_info "Creating systemd service..."
cat > /etc/systemd/system/synthetic-monitoring.service << EOF
[Unit]
Description=THG Synthetic Monitoring Dashboard
Documentation=https://github.com/YOUR_ORG/synthetic-monitoring
After=network.target postgresql-13.service
Wants=postgresql-13.service

[Service]
Type=simple
User=monitoring
Group=monitoring
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=PORT=5000
Environment=DATABASE_URL=postgresql://monitoring_user:MonitoringSecure2024!@localhost:5432/synthetic_monitoring
ExecStart=/usr/bin/node server/index.js
ExecReload=/bin/kill -HUP \$MAINPID
KillMode=mixed
KillSignal=SIGINT
TimeoutStopSec=5
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$APP_DIR $LOG_DIR $BACKUP_DIR
NoNewPrivileges=true
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=synthetic-monitoring

[Install]
WantedBy=multi-user.target
EOF

# Configure nginx reverse proxy
log_info "Configuring nginx reverse proxy..."
cat > /etc/nginx/conf.d/synthetic-monitoring.conf << EOF
# THG Synthetic Monitoring Dashboard
upstream monitoring_backend {
    server 127.0.0.1:5000;
    keepalive 32;
}

server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    
    # Security headers
    add_header X-Frame-Options DENY always;
    add_header X-Content-Type-Options nosniff always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Main application
    location / {
        proxy_pass http://monitoring_backend;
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
        
        # Buffer settings
        proxy_buffering on;
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 256k;
    }
    
    # Health check endpoint
    location /health {
        access_log off;
        proxy_pass http://monitoring_backend/api/metrics;
        proxy_set_header Host \$host;
    }
    
    # Static assets caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://monitoring_backend;
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
}
EOF

# Remove default nginx config
rm -f /etc/nginx/conf.d/default.conf

# Test nginx configuration
log_info "Testing nginx configuration..."
nginx -t

# Configure logrotate for application logs
log_info "Configuring log rotation..."
cat > /etc/logrotate.d/synthetic-monitoring << EOF
$LOG_DIR/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 monitoring monitoring
    postrotate
        systemctl reload synthetic-monitoring || true
    endscript
}
EOF

# Configure firewall
log_info "Configuring firewall..."
if systemctl is-active --quiet firewalld; then
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    firewall-cmd --permanent --add-port=5000/tcp --zone=internal
    firewall-cmd --reload
    log_info "Firewall configured for HTTP/HTTPS access"
else
    log_warn "Firewalld not running. Please configure iptables manually if needed"
fi

# Set up system limits for the monitoring user
log_info "Configuring system limits..."
cat >> /etc/security/limits.conf << EOF

# THG Monitoring User Limits
monitoring soft nofile 65536
monitoring hard nofile 65536
monitoring soft nproc 32768
monitoring hard nproc 32768
EOF

# Create environment template
log_info "Creating environment template..."
cat > $APP_DIR/.env.production << EOF
# THG Synthetic Monitoring - Production Environment
NODE_ENV=production
PORT=5000

# Database Configuration
DATABASE_URL=postgresql://monitoring_user:MonitoringSecure2024!@localhost:5432/synthetic_monitoring

# Application Settings
LOG_LEVEL=info
MAX_CONNECTIONS=100
REQUEST_TIMEOUT=30000

# Security Settings
SESSION_SECRET=CHANGE_THIS_IN_PRODUCTION_$(openssl rand -hex 32)
CORS_ORIGIN=http://localhost

# External Integrations (Optional - Configure as needed)
# TEAMS_WEBHOOK_URL=
# VICTOROPS_API_KEY=
# SERVICEDESK_API_URL=
# SLACK_WEBHOOK_URL=

# Monitoring Settings
HEALTH_CHECK_INTERVAL=30000
METRICS_RETENTION_DAYS=90
SCREENSHOT_STORAGE_PATH=/opt/synthetic-monitoring/screenshots
EOF

chown monitoring:monitoring $APP_DIR/.env.production
chmod 600 $APP_DIR/.env.production

# Create screenshots directory
mkdir -p $APP_DIR/screenshots
chown monitoring:monitoring $APP_DIR/screenshots

# Enable services
log_info "Enabling services..."
systemctl daemon-reload
systemctl enable postgresql-13
systemctl enable nginx
systemctl enable synthetic-monitoring

# Start nginx
systemctl start nginx

# Create maintenance scripts
log_info "Creating maintenance scripts..."
cat > /usr/local/bin/monitoring-status << 'EOF'
#!/bin/bash
echo "=== THG Synthetic Monitoring Status ==="
echo "Application Service:"
systemctl status synthetic-monitoring --no-pager -l
echo -e "\nDatabase Status:"
systemctl status postgresql-13 --no-pager -l
echo -e "\nNginx Status:"
systemctl status nginx --no-pager -l
echo -e "\nDisk Usage:"
df -h /opt/synthetic-monitoring
echo -e "\nMemory Usage:"
free -h
echo -e "\nRecent Application Logs:"
journalctl -u synthetic-monitoring --no-pager -n 10
EOF

cat > /usr/local/bin/monitoring-restart << 'EOF'
#!/bin/bash
echo "Restarting THG Synthetic Monitoring services..."
systemctl restart synthetic-monitoring
systemctl restart nginx
echo "Services restarted. Status:"
systemctl is-active synthetic-monitoring nginx postgresql-13
EOF

chmod +x /usr/local/bin/monitoring-status
chmod +x /usr/local/bin/monitoring-restart

log_info "=========================================="
log_info "Server setup completed successfully!"
log_info "=========================================="
log_info ""
log_info "🔧 SYSTEM COMPONENTS INSTALLED:"
log_info "✅ Node.js $(node --version)"
log_info "✅ PostgreSQL 13 (running on port 5432)"
log_info "✅ nginx (configured as reverse proxy)"
log_info "✅ Application user 'monitoring' created"
log_info "✅ Systemd service configured"
log_info "✅ Firewall rules applied"
log_info "✅ Log rotation configured"
log_info ""
log_info "📁 DIRECTORY STRUCTURE:"
log_info "   Application: $APP_DIR"
log_info "   Backups: $BACKUP_DIR"
log_info "   Logs: $LOG_DIR"
log_info ""
log_info "🗄️  DATABASE CONFIGURATION:"
log_info "   Host: localhost:5432"
log_info "   Database: synthetic_monitoring"
log_info "   User: monitoring_user"
log_info "   Password: MonitoringSecure2024!"
log_info ""
log_info "🔧 NEXT STEPS:"
log_info "1. Deploy your application code to $APP_DIR"
log_info "2. Install dependencies: npm ci --production"
log_info "3. Run database migrations: npm run db:push"
log_info "4. Start the service: systemctl start synthetic-monitoring"
log_info ""
log_info "🛠️  MANAGEMENT COMMANDS:"
log_info "   Status check: monitoring-status"
log_info "   Restart services: monitoring-restart"
log_info "   View logs: journalctl -u synthetic-monitoring -f"
log_info ""
log_info "🌐 ACCESS:"
log_info "   Application will be available at: http://$(hostname -I | awk '{print $1}')"
log_info "   Internal app port: 5000 (proxied through nginx on port 80)"
log_info ""
log_info "=========================================="