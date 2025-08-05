#!/bin/bash

# THG Synthetic Monitoring Dashboard - Rocky Linux 7 Installation Script
# Run as root or with sudo privileges

set -e  # Exit on any error

echo "=========================================="
echo "THG Synthetic Monitoring Dashboard Setup"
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

# Update system
log_info "Updating system packages..."
yum update -y

# Install EPEL repository
log_info "Installing EPEL repository..."
yum install -y epel-release

# Install basic tools
log_info "Installing basic tools..."
yum install -y curl wget git vim htop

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
yum install -y https://download.postgresql.org/pub/repos/yum/reporpms/EL-7-x86_64/pgdg-redhat-repo-latest.noarch.rpm
yum install -y postgresql13-server postgresql13-contrib

# Initialize PostgreSQL
log_info "Initializing PostgreSQL..."
/usr/pgsql-13/bin/postgresql-13-setup initdb

# Enable and start PostgreSQL
systemctl enable postgresql-13
systemctl start postgresql-13

# Install PM2 globally
log_info "Installing PM2 process manager..."
npm install -g pm2

# Install nginx for reverse proxy
log_info "Installing nginx..."
yum install -y nginx

# Create application user
log_info "Creating application user 'monitoring'..."
useradd -m -s /bin/bash monitoring || log_warn "User 'monitoring' already exists"

# Create application directory
APP_DIR="/opt/synthetic-monitoring"
log_info "Creating application directory: $APP_DIR"
mkdir -p $APP_DIR
chown monitoring:monitoring $APP_DIR

# Create PostgreSQL database and user
log_info "Setting up PostgreSQL database..."
sudo -u postgres psql << EOF
CREATE DATABASE synthetic_monitoring;
CREATE USER monitoring_user WITH PASSWORD 'secure_password_123';
ALTER USER monitoring_user CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE synthetic_monitoring TO monitoring_user;
\q
EOF

# Configure PostgreSQL authentication
log_info "Configuring PostgreSQL authentication..."
PG_VERSION="13"
PG_CONFIG_DIR="/var/lib/pgsql/${PG_VERSION}/data"

# Backup original pg_hba.conf
cp ${PG_CONFIG_DIR}/pg_hba.conf ${PG_CONFIG_DIR}/pg_hba.conf.backup

# Add local connection for monitoring_user
cat >> ${PG_CONFIG_DIR}/pg_hba.conf << EOF

# Allow monitoring_user local connections
local   synthetic_monitoring    monitoring_user                     md5
host    synthetic_monitoring    monitoring_user     127.0.0.1/32    md5
host    synthetic_monitoring    monitoring_user     ::1/128         md5
EOF

# Restart PostgreSQL to apply changes
systemctl restart postgresql-13

# Create systemd service file
log_info "Creating systemd service..."
cat > /etc/systemd/system/synthetic-monitoring.service << EOF
[Unit]
Description=THG Synthetic Monitoring Dashboard
After=network.target postgresql-13.service

[Service]
Type=simple
User=monitoring
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=PORT=5000
Environment=DATABASE_URL=postgresql://monitoring_user:secure_password_123@localhost:5432/synthetic_monitoring
ExecStart=/usr/bin/node server/index.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Configure nginx reverse proxy
log_info "Configuring nginx reverse proxy..."
cat > /etc/nginx/conf.d/synthetic-monitoring.conf << EOF
server {
    listen 80;
    server_name _;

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
    }
}
EOF

# Enable and start nginx
systemctl enable nginx
systemctl start nginx

# Open firewall ports
log_info "Configuring firewall..."
if systemctl is-active --quiet firewalld; then
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    firewall-cmd --reload
    log_info "Firewall configured for HTTP/HTTPS"
else
    log_warn "Firewalld not running, please configure iptables manually if needed"
fi

# Create deployment script
log_info "Creating deployment script..."
cat > $APP_DIR/deploy.sh << 'EOF'
#!/bin/bash

# THG Synthetic Monitoring - Deployment Script
# Run as monitoring user

APP_DIR="/opt/synthetic-monitoring"
REPO_URL="YOUR_GIT_REPO_URL_HERE"

cd $APP_DIR

echo "Pulling latest code..."
if [ -d ".git" ]; then
    git pull origin main
else
    echo "Cloning repository..."
    git clone $REPO_URL .
fi

echo "Installing dependencies..."
npm ci --production

echo "Building application..."
npm run build

echo "Running database migrations..."
npm run db:push

echo "Restarting application..."
sudo systemctl restart synthetic-monitoring

echo "Deployment complete!"
EOF

chmod +x $APP_DIR/deploy.sh
chown monitoring:monitoring $APP_DIR/deploy.sh

# Create environment template
log_info "Creating environment template..."
cat > $APP_DIR/.env.example << EOF
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://monitoring_user:secure_password_123@localhost:5432/synthetic_monitoring

# Optional: Add external API keys for integrations
# TEAMS_WEBHOOK_URL=
# VICTOROPS_API_KEY=
# SERVICEDESK_API_URL=
EOF

chown monitoring:monitoring $APP_DIR/.env.example

# Enable systemd service
systemctl daemon-reload
systemctl enable synthetic-monitoring

log_info "=========================================="
log_info "Installation complete!"
log_info "=========================================="
log_info ""
log_info "Next steps:"
log_info "1. Switch to monitoring user: sudo su - monitoring"
log_info "2. Navigate to app directory: cd $APP_DIR"
log_info "3. Edit deploy.sh with your Git repository URL"
log_info "4. Run deployment: ./deploy.sh"
log_info "5. Copy .env.example to .env and configure as needed"
log_info ""
log_info "Service management:"
log_info "- Start: sudo systemctl start synthetic-monitoring"
log_info "- Stop: sudo systemctl stop synthetic-monitoring"
log_info "- Status: sudo systemctl status synthetic-monitoring"
log_info "- Logs: sudo journalctl -u synthetic-monitoring -f"
log_info ""
log_info "Database connection:"
log_info "- Host: localhost"
log_info "- Port: 5432"
log_info "- Database: synthetic_monitoring"
log_info "- User: monitoring_user"
log_info "- Password: secure_password_123"
log_info ""
log_info "Application will be available at: http://YOUR_SERVER_IP"
log_info "=========================================="