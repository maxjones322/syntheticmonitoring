#!/bin/bash

# THG Monitoring Dashboard - PHP Setup Script
# This script sets up the PHP environment on Linux

echo "Setting up THG Monitoring Dashboard..."

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   echo "Please don't run this script as root"
   exit 1
fi

# Update package lists
echo "Updating package lists..."
sudo apt update

# Install PHP and required extensions
echo "Installing PHP and extensions..."
sudo apt install -y php8.1 php8.1-cli php8.1-pgsql php8.1-mbstring php8.1-xml php8.1-curl

# Install Apache web server
echo "Installing Apache web server..."
sudo apt install -y apache2

# Enable Apache modules
echo "Enabling Apache modules..."
sudo a2enmod rewrite
sudo a2enmod headers

# Install PostgreSQL client
echo "Installing PostgreSQL client..."
sudo apt install -y postgresql-client

# Install Composer (PHP package manager)
echo "Installing Composer..."
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer

# Create Apache virtual host configuration
echo "Creating Apache virtual host..."
sudo tee /etc/apache2/sites-available/thg-monitoring.conf > /dev/null <<EOF
<VirtualHost *:80>
    ServerName thg-monitoring.local
    DocumentRoot /var/www/thg-monitoring
    
    <Directory /var/www/thg-monitoring>
        AllowOverride All
        Require all granted
    </Directory>
    
    ErrorLog \${APACHE_LOG_DIR}/thg-monitoring_error.log
    CustomLog \${APACHE_LOG_DIR}/thg-monitoring_access.log combined
</VirtualHost>
EOF

# Enable the site
sudo a2ensite thg-monitoring.conf

# Create web directory
sudo mkdir -p /var/www/thg-monitoring

# Copy application files
echo "Setting up application files..."
sudo cp -r . /var/www/thg-monitoring/

# Set proper permissions
sudo chown -R www-data:www-data /var/www/thg-monitoring
sudo chmod -R 755 /var/www/thg-monitoring

# Install PHP dependencies
cd /var/www/thg-monitoring
sudo -u www-data composer install

# Restart Apache
echo "Restarting Apache..."
sudo systemctl restart apache2

# Add hosts entry
echo "Adding hosts entry..."
echo "127.0.0.1 thg-monitoring.local" | sudo tee -a /etc/hosts

echo ""
echo "Setup complete!"
echo ""
echo "To access your application:"
echo "1. Make sure your PostgreSQL database is running"
echo "2. Set your database environment variables:"
echo "   export PGHOST=your-database-host"
echo "   export PGPORT=5432"
echo "   export PGDATABASE=monitoring"
echo "   export PGUSER=your-username"
echo "   export PGPASSWORD=your-password"
echo ""
echo "3. Initialize the database:"
echo "   psql -h \$PGHOST -U \$PGUSER -d \$PGDATABASE -f database/schema.sql"
echo ""
echo "4. Open your browser and go to: http://thg-monitoring.local"
echo ""
echo "Alternative - Quick development server:"
echo "   cd /var/www/thg-monitoring"
echo "   php -S localhost:8000"
echo "   Then visit: http://localhost:8000"
EOF

chmod +x setup.sh