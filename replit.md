# Journey Monitoring Dashboard

## Overview

This is a full-stack web application that provides real-time monitoring of e-commerce customer journey automation across multiple THG (The Hut Group) websites. The system tracks automated customer journey tests, displays performance metrics, and provides visual feedback through a comprehensive dashboard interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (January 14, 2025)

### Complete PHP Conversion
- Converted entire application from TypeScript/Node.js to PHP
- Rebuilt backend with native PHP and PostgreSQL integration
- Created vanilla JavaScript frontend with React CDN and Tailwind CSS
- Implemented proper routing with .htaccess and mod_rewrite
- Maintained all original functionality including dashboard, settings, and incidents

### PHP Architecture Implementation
- Single-file routing system in index.php
- RESTful API endpoints for all data operations
- PostgreSQL database integration with PDO
- Session management for user state
- Comprehensive security headers and input validation

### Frontend Modernization
- React components loaded via CDN for faster deployment
- Tailwind CSS for responsive styling with proper dark theme
- Real-time data fetching with automatic refresh
- Modal dialogs and form handling
- Progressive enhancement approach

### Rocky Linux Deployment
- Successfully deployed to Rocky Linux server with nginx and PHP-FPM
- Fixed PostgreSQL authentication and database setup
- Resolved dark theme styling issues
- Created GitHub Actions workflow for automatic deployment
- Set up continuous integration with git-based updates

### Complete Node.js Removal (August 5, 2025)
- Successfully removed all Node.js/TypeScript server components and dependencies
- Converted Replit development environment to pure PHP architecture
- Eliminated client/, server/, shared/, node_modules directories completely
- Removed all TypeScript configuration files (tsconfig.json, vite.config.ts, etc.)
- Created start.sh script to launch PHP built-in server on port 5000
- Embedded React frontend directly in index.php for single-file deployment
- Maintained all dashboard functionality with simplified architecture
- PHP server successfully running with all API endpoints operational
- Mock data system providing realistic monitoring data (94.2% success rate, 1247 runs, 3 incidents)

## System Architecture

### Frontend Architecture
- **Framework**: React 18 via CDN with Babel transpilation
- **UI Library**: Custom components built with Tailwind CSS utility classes
- **Styling**: Tailwind CSS with custom THG brand colors and responsive design
- **State Management**: React hooks for local state and API data management
- **Routing**: Client-side routing with History API and server-side fallbacks

### Backend Architecture
- **Runtime**: PHP 8.0+ with Apache/Nginx web server
- **Language**: PHP with modern features and best practices
- **Database**: PostgreSQL with PDO for secure database operations
- **Storage**: Direct database operations with prepared statements for security

### Data Storage Solutions
- **Database**: PostgreSQL with Neon Database serverless integration (ACTIVE)
- **ORM**: Drizzle ORM with schema-first approach and automatic migrations
- **Schema**: Comprehensive data model including sites, journey runs, steps, stages, and metrics
- **Storage Implementation**: DatabaseStorage class replacing MemStorage for persistent data
- **Seeded Data**: 8 THG ecommerce sites with 30+ sample journey runs over 24 hours
- **Sessions**: PostgreSQL session store for user sessions

## Key Components

### Database Schema
- **Sites**: E-commerce websites being monitored (LookFantastic, MyProtein, Coggles, Dermstore)
- **Journey Stages**: Predefined customer journey steps (homepage load, product page, add to basket, checkout, etc.)
- **Journey Runs**: Individual test executions with status tracking and performance metrics
- **Journey Steps**: Detailed step-by-step execution data with screenshots and timing
- **Dashboard Metrics**: Aggregated performance data and success rates

### Frontend Components
- **Dashboard**: Main interface showing site status cards, metrics, and timeline
- **Site Cards**: Individual site monitoring status with real-time updates
- **Metrics Cards**: Key performance indicators (success rate, incidents, response times)
- **Journey Timeline**: Real-time event feed showing recent test activities
- **Performance Breakdown**: Stage-by-stage performance analysis
- **Screenshot Modal**: Visual debugging with automated test screenshots

### API Structure
- `GET /api/sites` - Retrieve all monitored sites with latest run status
- `GET /api/metrics` - Dashboard performance metrics and KPIs
- `GET /api/journey-events` - Timeline events for recent activities
- `GET /api/stages` - Available journey stages configuration
- `GET /api/journey-runs` - Historical run data with filtering options

## Data Flow

1. **Journey Automation**: External Playwright scripts execute customer journey tests
2. **Data Collection**: Test results, screenshots, and performance metrics are stored
3. **Real-time Updates**: Dashboard automatically refreshes data every 30-60 seconds
4. **Status Processing**: System aggregates individual step results into overall site health
5. **Visual Feedback**: UI updates with color-coded status indicators and trend analysis

## External Dependencies

### Core Dependencies
- **Database**: Neon Database (@neondatabase/serverless) for PostgreSQL hosting
- **UI Components**: Extensive Radix UI component library for accessible interfaces
- **Development**: Vite with React plugin and TypeScript support
- **Styling**: Tailwind CSS with PostCSS for utility-first styling
- **Data Fetching**: TanStack Query for efficient API state management

### Development Tools
- **Build System**: Vite for fast bundling and hot module replacement
- **Type Checking**: TypeScript with strict configuration
- **Database Migrations**: Drizzle Kit for schema management
- **Code Quality**: ESBuild for production builds

## Deployment Strategy

### Development
- Local development server using Vite dev server
- Hot module replacement for instant feedback
- TypeScript compilation checking without emission
- Database schema push using Drizzle Kit

### Production
- **Frontend**: Vite build process generating optimized static assets
- **Backend**: ESBuild compilation to single JavaScript bundle
- **Database**: Automatic migrations on deployment
- **Environment**: Node.js production server with Express.js

### Build Process
1. Frontend assets built with Vite to `dist/public`
2. Backend TypeScript compiled with ESBuild to `dist/index.js`
3. Database schema synchronized using `drizzle-kit push`
4. Production server serves both API and static files

The application follows a modern full-stack architecture with strong typing throughout, real-time data capabilities, and a focus on monitoring and observability for e-commerce customer journey automation.