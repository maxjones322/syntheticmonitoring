# THG Journey Monitoring Dashboard - PHP Version

A comprehensive synthetic monitoring dashboard for THG's ecommerce websites, now built with PHP and vanilla JavaScript.

## Features

- **Real-time Monitoring**: Track customer journey tests across 8 THG websites
- **Performance Metrics**: Success rates, average journey times, and incident tracking
- **Team Management**: Configure alert integrations for different teams
- **Incident Tracking**: Monitor and manage operational incidents
- **Multi-platform Alerts**: Support for Microsoft Teams, VictorOps, Service Desk Plus, and generic webhooks

## Tech Stack

- **Backend**: PHP 8.0+ with PostgreSQL
- **Frontend**: Vanilla JavaScript with React (CDN), Tailwind CSS
- **Database**: PostgreSQL with comprehensive schema
- **Deployment**: Apache/Nginx with mod_rewrite

## Installation

### Quick Start (Development Server)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd monitoring-dashboard
   ```

2. **Set up database credentials**
   ```bash
   export PGHOST=your-database-host
   export PGPORT=5432
   export PGDATABASE=monitoring
   export PGUSER=your-username
   export PGPASSWORD=your-password
   ```

3. **Run the development server**
   ```bash
   chmod +x run-dev.sh
   ./run-dev.sh
   ```
   
   This will start the PHP server at `http://localhost:8000`

### Full Apache Setup

1. **Run the setup script**
   ```bash
   chmod +x setup.sh
   sudo ./setup.sh
   ```

2. **Initialize the database**
   ```bash
   psql -h $PGHOST -U $PGUSER -d $PGDATABASE -f database/schema.sql
   ```

3. **Access the application**
   Visit `http://thg-monitoring.local` in your browser

### Docker Setup

1. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```
   
   This includes both PHP/Apache and PostgreSQL containers.
   Access at `http://localhost:8080`

### Manual Installation

1. **Install PHP and extensions**
   ```bash
   sudo apt update
   sudo apt install php8.1 php8.1-cli php8.1-pgsql php8.1-mbstring
   ```

2. **Install dependencies**
   ```bash
   composer install
   ```

3. **Set up environment variables and database**
   ```bash
   export PGHOST=your-database-host
   # ... other variables
   psql -h $PGHOST -U $PGUSER -d $PGDATABASE -f database/schema.sql
   ```

4. **Start PHP server**
   ```bash
   php -S localhost:8000
   ```

## API Endpoints

- `GET /api/sites` - Get all monitored sites with latest run status
- `GET /api/metrics` - Get dashboard performance metrics
- `GET /api/journey-events` - Get recent journey events timeline
- `GET /api/teams` - Get configured teams
- `POST /api/teams` - Create new team
- `GET /api/incidents` - Get recent incidents

## Database Schema

The application uses PostgreSQL with the following main tables:

- **sites**: Monitored ecommerce websites
- **journey_runs**: Individual test executions
- **journey_steps**: Detailed step-by-step data
- **journey_stages**: Predefined customer journey steps
- **teams**: Alert configuration teams
- **incidents**: Operational incidents
- **dashboard_metrics**: Aggregated performance data

## Features

### Dashboard
- Real-time site status cards
- Performance metrics overview
- Journey timeline with recent events
- Auto-refresh every 30 seconds

### Settings
- Team management with CRUD operations
- Alert integration configuration
- Support for multiple notification platforms

### Incidents
- Incident tracking and management
- Severity and status classification
- Site-specific incident attribution

## Security

- Input validation and sanitization
- SQL injection prevention with prepared statements
- CSRF protection through session management
- Security headers via .htaccess
- Content Security Policy implementation

## Performance

- Database indexing for optimal query performance
- HTTP compression and caching headers
- Efficient API design with minimal data transfer
- Client-side state management for responsive UI

## Monitoring Sites

The dashboard monitors these THG ecommerce websites:
1. Lookfantastic
2. Myprotein
3. Coggles
4. Myvitamins
5. All Beauty
6. Cult Beauty
7. Dermstore
8. Speedo

## Journey Stages

Each customer journey test includes:
1. Homepage Load
2. Product Page Navigation
3. Add to Basket
4. View Basket
5. Guest Checkout
6. Checkout Complete

## Contributing

1. Follow PSR-12 coding standards for PHP
2. Use meaningful commit messages
3. Test all changes thoroughly
4. Update documentation as needed

## License

Proprietary - THG Internal Use Only