#!/bin/bash

# Quick Installation Script for THG Synthetic Monitoring Dashboard
# Downloads and runs the full installation

echo "=========================================="
echo "THG Synthetic Monitoring - Quick Install"
echo "=========================================="

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   echo "Error: This script must be run as root or with sudo"
   exit 1
fi

# Create temporary directory
TMP_DIR="/tmp/thg-monitoring-install"
mkdir -p $TMP_DIR
cd $TMP_DIR

# Download installation script
echo "Downloading installation script..."
curl -o rocky7-install.sh https://raw.githubusercontent.com/YOUR_REPO/main/deploy/rocky7-install.sh

# Make executable and run
chmod +x rocky7-install.sh
./rocky7-install.sh

echo ""
echo "=========================================="
echo "Basic installation complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Set up your application repository:"
echo "   sudo su - monitoring"
echo "   cd /opt/synthetic-monitoring"
echo "   git clone YOUR_REPO_URL ."
echo ""
echo "2. Configure environment:"
echo "   cp .env.example .env"
echo "   nano .env"
echo ""
echo "3. Deploy application:"
echo "   npm ci --production"
echo "   npm run db:push"
echo "   sudo systemctl start synthetic-monitoring"
echo ""
echo "4. Optional - Set up SSL:"
echo "   sudo ./deploy/ssl-setup.sh"
echo ""
echo "Application will be available at http://YOUR_SERVER_IP"
echo "=========================================="