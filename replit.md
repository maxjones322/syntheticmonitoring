# THG Synthetic Monitoring Dashboard

## Project Overview
A real-time synthetic monitoring dashboard for THG's ecommerce journey testing, providing comprehensive insights into site performance and operational health through advanced analytics, alerting, and multi-platform notification capabilities.

### Technology Stack
- **Frontend**: React with TypeScript, Tailwind CSS, shadcn/ui components
- **Backend**: Node.js with Express, TypeScript
- **Database**: PostgreSQL (Neon serverless for development)
- **Real-time**: WebSocket connections for live updates
- **Process Management**: PM2 for production deployment
- **Monitoring**: Journey testing with Playwright automation

### Key Features
- Real-time journey monitoring across multiple ecommerce sites
- Performance metrics and success rate tracking
- Multi-stage journey progress visualization
- Screenshot capture for failed stages
- Alert management with team notifications
- Incident tracking and resolution workflows
- Dark theme with THG corporate branding

## Project Architecture

### Frontend Structure
- **Layout Component**: Main application wrapper with sidebar navigation
- **Dashboard**: Primary view with metrics cards, site status overview, and timeline
- **Journey Components**: Progress tracking, timeline visualization, performance breakdowns
- **UI Components**: Custom shadcn/ui components with THG theming

### Backend Structure
- **API Routes**: RESTful endpoints for sites, metrics, journey events, incidents
- **Storage Layer**: Database abstraction with PostgreSQL integration
- **Real-time Updates**: Auto-refreshing queries with 30-60 second intervals

### Database Schema
- **Sites**: Monitored ecommerce websites with metadata
- **Journey Runs**: Individual test executions with status and timing
- **Journey Steps**: Detailed stage-by-stage execution results
- **Dashboard Metrics**: Aggregated performance statistics
- **Incidents**: Issue tracking and resolution management
- **Teams/Alerts**: Notification and team management

## Development Setup

### Local Development
- Uses Vite for fast development server with HMR
- PostgreSQL database with Drizzle ORM
- TanStack Query for efficient data fetching
- TypeScript for type safety across frontend and backend

### Build Process
- Frontend: Vite builds optimized production bundle
- Backend: esbuild creates Node.js production bundle
- Database: Drizzle push for schema migrations

## Deployment Configuration

### Rocky Linux 7 Production Setup
- **Service User**: `monitoring` (non-privileged)
- **Application Directory**: `/opt/synthetic-monitoring`
- **Database**: PostgreSQL 13 with dedicated user
- **Web Server**: nginx reverse proxy (port 80 → 5000)
- **Process Management**: systemd service
- **SSL**: Optional Let's Encrypt integration

### Deployment Scripts Created
- `deploy/server-setup.sh`: Complete server requirements and configuration (single file)
- `deploy/ssl-setup.sh`: SSL/TLS configuration with Let's Encrypt  
- `deploy/README.md`: Comprehensive deployment documentation

## Recent Changes

### 2025-01-05: Application Debugging and Deployment Setup
- ✅ Fixed TypeScript errors preventing application rendering
- ✅ Added proper type definitions for API responses
- ✅ Fixed Progress component to accept `indicatorClassName` prop
- ✅ Verified all UI components exist and import correctly
- ✅ Confirmed API endpoints respond with correct data structure
- ✅ Created comprehensive Rocky Linux 7 deployment scripts
- ✅ Added SSL setup, service management, and maintenance documentation

### Application Status
- **Frontend**: Fully functional with dark theme and THG branding
- **Backend**: API endpoints serving mock data for development
- **Database**: Schema defined and ready for production data
- **Deployment**: Complete automation scripts for Rocky Linux 7

## User Preferences
- Prefers comprehensive automation scripts over manual setup steps
- Needs production-ready deployment for Rocky Linux 7 environment
- Values detailed documentation and troubleshooting guides
- Requires secure configuration with proper user privileges
- Prefers single-file server setup (no separate app deployment script - will use git directly)

## Next Steps
1. Customize deployment scripts with actual repository URL
2. Configure production environment variables
3. Set up real journey testing automation (Playwright)
4. Integrate with external alerting systems (Teams, VictorOps, etc.)
5. Implement data collection from actual monitoring infrastructure