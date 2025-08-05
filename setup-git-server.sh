#!/bin/bash

# Script to run on Rocky Linux server to set up git integration

echo "Setting up git on Rocky Linux server..."

# Install git if not present
dnf install -y git

# Navigate to application directory
cd /var/www/syntheticmonitoring

# Initialize git repository
git init

# Set git configuration
git config --global user.name "THG Server"
git config --global user.email "server@thg.com"

# Add GitHub repository (replace with your actual repo URL)
echo "Enter your GitHub repository URL (e.g., https://github.com/username/thg-monitoring.git):"
read REPO_URL

git remote add origin $REPO_URL

# Pull initial code
git pull origin main

# Set up post-receive hook for automatic updates
mkdir -p .git/hooks
tee .git/hooks/post-receive > /dev/null <<EOF
#!/bin/bash
cd /var/www/syntheticmonitoring
git --git-dir=.git --work-tree=. checkout -f
systemctl reload nginx
systemctl reload php-fpm
echo "Deployment complete: \$(date)"
EOF

chmod +x .git/hooks/post-receive

echo ""
echo "Git setup complete!"
echo ""
echo "To generate SSH keys for GitHub Actions:"
echo "ssh-keygen -t rsa -b 4096 -f ~/.ssh/github_deploy"
echo "cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys"
echo "cat ~/.ssh/github_deploy  # Copy this to GitHub secrets as SSH_PRIVATE_KEY"