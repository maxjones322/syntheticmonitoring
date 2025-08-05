#!/bin/bash

# Application Deployment Script
# Run as monitoring user from /opt/synthetic-monitoring

set -e

APP_DIR="/opt/synthetic-monitoring"
BACKUP_DIR="/opt/synthetic-monitoring-backups"
SERVICE_NAME="synthetic-monitoring"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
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

# Check if running as monitoring user
if [ "$USER" != "monitoring" ]; then
    log_error "This script must be run as the 'monitoring' user"
    exit 1
fi

cd $APP_DIR

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Create backup with timestamp
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_$TIMESTAMP.tar.gz"

log_info "Creating backup: $BACKUP_FILE"
tar -czf $BACKUP_FILE --exclude=node_modules --exclude=.git . || log_warn "Backup creation failed"

# Pull latest code
log_info "Pulling latest code from repository..."
if [ -d ".git" ]; then
    git fetch origin
    git reset --hard origin/main
else
    log_error "Not a git repository. Please clone your repository first."
    exit 1
fi

# Install/update dependencies
log_info "Installing dependencies..."
npm ci --production

# Build application
log_info "Building application..."
npm run build 2>/dev/null || log_warn "Build step not found or failed"

# Run database migrations
log_info "Running database migrations..."
if [ -f "package.json" ] && grep -q "db:push" package.json; then
    npm run db:push
else
    log_warn "Database migration script not found"
fi

# Restart application service
log_info "Restarting application service..."
sudo systemctl restart $SERVICE_NAME

# Wait for service to start
sleep 5

# Check service status
if sudo systemctl is-active --quiet $SERVICE_NAME; then
    log_info "✅ Application deployed successfully!"
    log_info "Service status: ACTIVE"
else
    log_error "❌ Service failed to start properly"
    log_info "Check logs with: sudo journalctl -u $SERVICE_NAME -f"
    exit 1
fi

# Health check
log_info "Performing health check..."
if curl -f -s http://localhost:5000/api/metrics > /dev/null; then
    log_info "✅ Health check passed - API responding"
else
    log_warn "⚠️  Health check failed - API not responding"
fi

# Show recent logs
log_info "Recent application logs:"
sudo journalctl -u $SERVICE_NAME --no-pager -n 10

log_info "🎉 Deployment completed successfully!"
log_info "Application is running at: http://$(hostname -I | awk '{print $1}'):80"