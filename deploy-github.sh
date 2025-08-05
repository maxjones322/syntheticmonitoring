#!/bin/bash

# Setup GitHub integration for automatic deployment
echo "Setting up GitHub integration for THG Monitoring Dashboard..."

# Initialize git repository if not already done
if [ ! -d ".git" ]; then
    echo "Initializing git repository..."
    git init
    git add .
    git commit -m "Initial commit - THG Monitoring Dashboard PHP conversion"
fi

# Add GitHub Actions directory
mkdir -p .github/workflows

echo ""
echo "GitHub Actions workflow created at .github/workflows/deploy.yml"
echo ""
echo "To complete the setup:"
echo ""
echo "1. Create a GitHub repository and push this code:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/thg-monitoring.git"
echo "   git branch -M main"
echo "   git push -u origin main"
echo ""
echo "2. In your GitHub repository settings, add these secrets:"
echo "   - SSH_PRIVATE_KEY: Your server's SSH private key"
echo "   - SSH_USER: root (or your SSH username)"
echo "   - SSH_HOST: your-server-ip"
echo "   - SERVER_URL: http://your-server-ip"
echo ""
echo "3. On your Rocky Linux server, set up git:"
echo "   cd /var/www/syntheticmonitoring"
echo "   git init"
echo "   git remote add origin https://github.com/YOUR_USERNAME/thg-monitoring.git"
echo "   git pull origin main"
echo ""
echo "4. Generate SSH key pair for GitHub Actions:"
echo "   ssh-keygen -t rsa -b 4096 -f ~/.ssh/github_deploy"
echo "   cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys"
echo "   cat ~/.ssh/github_deploy  # Copy this private key to GitHub secrets"
echo ""
echo "After setup, every push to main branch will automatically deploy to your server!"