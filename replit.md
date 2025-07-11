# Journey Monitoring Dashboard

## Overview

This is a full-stack web application that provides real-time monitoring of e-commerce customer journey automation across multiple THG (The Hut Group) websites. The system tracks automated customer journey tests, displays performance metrics, and provides visual feedback through a comprehensive dashboard interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (January 11, 2025)

### Database Integration Completed
- Added PostgreSQL database with Neon serverless integration
- Implemented DatabaseStorage class replacing in-memory storage
- Created comprehensive database schema with proper relations
- Seeded database with 8 THG sites and realistic journey run data
- All API endpoints now use persistent database storage

### Journey History Timeline
- Created interactive 24-hour timeline with colored dots for each site
- Green dots show successful runs with speed on hover
- Orange dots show warning/slow runs with duration details
- Red dots show failed runs with error messages
- Proper navigation between Dashboard and Journey History tabs

### Circular Journey Progress
- Replaced linear progress bars with connected circular indicators
- Visual journey flow with connecting lines between stages
- Active stage highlighting with blue ring animation
- Color-coded status for each stage (green/orange/red)

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript and Vite for fast development
- **UI Library**: Comprehensive component library using Radix UI primitives with shadcn/ui styling
- **Styling**: Tailwind CSS with custom THG brand colors and dark theme design
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Storage**: In-memory storage implementation with interface for future database integration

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