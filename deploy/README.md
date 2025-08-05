# THG Synthetic Monitoring Dashboard - Rocky Linux 7 Deployment

This directory contains deployment scripts and configuration for running the THG Synthetic Monitoring Dashboard on Rocky Linux 7.

## Quick Start

### 1. Initial Server Setup (Run as root)

```bash
# Download and run the installation script
wget https://raw.githubusercontent.com/YOUR_REPO/deploy/rocky7-install.sh
chmod +x rocky7-install.sh
sudo ./rocky7-install.sh
```

### 2. Application Deployment (Run as monitoring user)

```bash
# Switch to monitoring user
sudo su - monitoring

# Navigate to app directory
cd /opt/synthetic-monitoring

# Edit deploy script with your repository URL
nano deploy.sh

# Run deployment
./deploy.sh
```

## What Gets Installed

### System Components
- **Node.js 20.x** - Runtime environment
- **PostgreSQL 13** - Database server
- **nginx** - Reverse proxy and web server
- **PM2** - Process manager (available but systemd is used)
- **Git** - Version control for deployments

### Application Setup
- **Service User**: `monitoring` (non-privileged)
- **App Directory**: `/opt/synthetic-monitoring`
- **Database**: `synthetic_monitoring` with user `monitoring_user`
- **Service**: `synthetic-monitoring` (systemd service)
- **Web Access**: Port 80 (nginx proxy to app on port 5000)

## Directory Structure

```
/opt/synthetic-monitoring/
├── server/                 # Backend application
├── client/                 # Frontend application
├── shared/                 # Shared types and schemas
├── deploy.sh              # Application deployment script
├── .env                   # Environment configuration
├── package.json           # Node.js dependencies
└── node_modules/          # Installed packages

/opt/synthetic-monitoring-backups/
└── backup_YYYYMMDD_HHMMSS.tar.gz  # Automatic backups
```

## Service Management

```bash
# Start the service
sudo systemctl start synthetic-monitoring

# Stop the service
sudo systemctl stop synthetic-monitoring

# Restart the service
sudo systemctl restart synthetic-monitoring

# Check service status
sudo systemctl status synthetic-monitoring

# View logs
sudo journalctl -u synthetic-monitoring -f

# Enable auto-start on boot
sudo systemctl enable synthetic-monitoring
```

## Database Management

```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Connect to application database
sudo -u postgres psql -d synthetic_monitoring

# Backup database
sudo -u postgres pg_dump synthetic_monitoring > backup.sql

# Restore database
sudo -u postgres psql synthetic_monitoring < backup.sql
```

## Configuration Files

### Environment Variables (.env)
```bash
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://monitoring_user:secure_password_123@localhost:5432/synthetic_monitoring
```

### Nginx Configuration
- **Config File**: `/etc/nginx/conf.d/synthetic-monitoring.conf`
- **Proxy**: Port 80 → Port 5000
- **Logs**: `/var/log/nginx/`

### Systemd Service
- **Service File**: `/etc/systemd/system/synthetic-monitoring.service`
- **User**: monitoring
- **Working Directory**: /opt/synthetic-monitoring

## Monitoring and Maintenance

### Log Locations
- **Application Logs**: `sudo journalctl -u synthetic-monitoring`
- **Nginx Logs**: `/var/log/nginx/access.log` and `/var/log/nginx/error.log`
- **PostgreSQL Logs**: `/var/lib/pgsql/13/data/log/`

### Health Checks
```bash
# Check if application is responding
curl http://localhost:5000/api/metrics

# Check database connectivity
sudo -u monitoring psql $DATABASE_URL -c "SELECT 1;"

# Check nginx status
sudo systemctl status nginx
```

### Performance Monitoring
```bash
# Check resource usage
htop

# Monitor database connections
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"

# Check disk space
df -h
```

## Troubleshooting

### Application Won't Start
1. Check logs: `sudo journalctl -u synthetic-monitoring -f`
2. Verify database connection: `sudo -u monitoring psql $DATABASE_URL`
3. Check file permissions: `ls -la /opt/synthetic-monitoring`
4. Verify Node.js installation: `node --version`

### Database Issues
1. Check PostgreSQL status: `sudo systemctl status postgresql-13`
2. Verify database exists: `sudo -u postgres psql -l`
3. Test connection: `sudo -u postgres psql synthetic_monitoring`

### Web Access Issues
1. Check nginx status: `sudo systemctl status nginx`
2. Verify nginx config: `sudo nginx -t`
3. Check firewall: `sudo firewall-cmd --list-all`
4. Test direct app access: `curl http://localhost:5000`

## Security Considerations

### Default Security Measures
- Application runs as non-privileged `monitoring` user
- Database user has limited privileges
- Firewall configured for HTTP/HTTPS only
- nginx proxy adds security headers

### Recommended Hardening
1. **Change default database password**
2. **Enable SSL/TLS with Let's Encrypt**
3. **Configure fail2ban for brute force protection**
4. **Set up log rotation**
5. **Enable automatic security updates**

### SSL Setup (Optional)
```bash
# Install certbot
sudo yum install -y certbot python2-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## Backup Strategy

### Automatic Backups
- Application code backed up before each deployment
- Backups stored in `/opt/synthetic-monitoring-backups/`

### Manual Backup
```bash
# Full application backup
sudo tar -czf /tmp/app-backup-$(date +%Y%m%d).tar.gz -C /opt synthetic-monitoring

# Database backup
sudo -u postgres pg_dump synthetic_monitoring > /tmp/database-backup-$(date +%Y%m%d).sql
```

## Updates and Maintenance

### Regular Updates
```bash
# Update system packages
sudo yum update -y

# Update Node.js dependencies (in app directory)
npm audit fix

# Update application (run deployment script)
./deploy.sh
```

### Scheduled Maintenance
Consider setting up cron jobs for:
- Log rotation
- Database maintenance
- Security updates
- Application health checks

## Support

For issues with deployment or configuration:
1. Check the troubleshooting section above
2. Review application logs
3. Verify all prerequisites are installed
4. Test each component individually

Remember to customize the configuration files and security settings for your specific environment and requirements.