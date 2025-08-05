-- Database schema for THG Monitoring Dashboard

-- Sites table
CREATE TABLE IF NOT EXISTS sites (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    url VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Journey stages table
CREATE TABLE IF NOT EXISTS journey_stages (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    stage_order INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Journey runs table
CREATE TABLE IF NOT EXISTS journey_runs (
    id SERIAL PRIMARY KEY,
    site_id INTEGER REFERENCES sites(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'failed', 'warning')),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    total_time DECIMAL(8,3),
    screenshot_path TEXT,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Journey steps table
CREATE TABLE IF NOT EXISTS journey_steps (
    id SERIAL PRIMARY KEY,
    run_id INTEGER REFERENCES journey_runs(id) ON DELETE CASCADE,
    stage_id INTEGER REFERENCES journey_stages(id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'failed', 'warning', 'skipped')),
    step_order INTEGER NOT NULL,
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    duration DECIMAL(8,3),
    screenshot_path TEXT,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Dashboard metrics table
CREATE TABLE IF NOT EXISTS dashboard_metrics (
    id SERIAL PRIMARY KEY,
    success_rate DECIMAL(5,2) NOT NULL,
    avg_journey_time DECIMAL(8,3) NOT NULL,
    total_runs INTEGER NOT NULL,
    active_incidents INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN ('teams', 'victorops', 'servicedesk', 'webhook')),
    webhook_url TEXT,
    api_key TEXT,
    channel_id VARCHAR(255),
    email_list TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Team memberships table
CREATE TABLE IF NOT EXISTS team_memberships (
    id SERIAL PRIMARY KEY,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    user_email VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'member')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Alert rules table
CREATE TABLE IF NOT EXISTS alert_rules (
    id SERIAL PRIMARY KEY,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    condition_type VARCHAR(50) NOT NULL,
    threshold_value DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Incidents table
CREATE TABLE IF NOT EXISTS incidents (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('open', 'investigating', 'resolved', 'closed')),
    site_id INTEGER REFERENCES sites(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Insert sample data
INSERT INTO sites (name, slug, url) VALUES
    ('Lookfantastic', 'lookfantastic', 'https://www.lookfantastic.com'),
    ('Myprotein', 'myprotein', 'https://www.myprotein.com'),
    ('Coggles', 'coggles', 'https://www.coggles.com'),
    ('Myvitamins', 'myvitamins', 'https://www.myvitamins.com'),
    ('All Beauty', 'allbeauty', 'https://www.allbeauty.com'),
    ('Cult Beauty', 'cultbeauty', 'https://www.cultbeauty.com'),
    ('Dermstore', 'dermstore', 'https://www.dermstore.com'),
    ('Speedo', 'speedo', 'https://www.speedo.com')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO journey_stages (name, description, stage_order) VALUES
    ('Homepage Load', 'Initial page load and responsiveness check', 1),
    ('Product Page', 'Navigate to product page and load product details', 2),
    ('Add to Basket', 'Add product to shopping basket', 3),
    ('View Basket', 'View basket contents and verify items', 4),
    ('Guest Checkout', 'Proceed to checkout as guest user', 5),
    ('Checkout Complete', 'Complete checkout process', 6)
ON CONFLICT DO NOTHING;

-- Insert sample dashboard metrics
INSERT INTO dashboard_metrics (success_rate, avg_journey_time, total_runs, active_incidents) 
VALUES (94.2, 12.4, 156, 2)
ON CONFLICT DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_journey_runs_site_id ON journey_runs(site_id);
CREATE INDEX IF NOT EXISTS idx_journey_runs_start_time ON journey_runs(start_time);
CREATE INDEX IF NOT EXISTS idx_journey_steps_run_id ON journey_steps(run_id);
CREATE INDEX IF NOT EXISTS idx_journey_steps_stage_id ON journey_steps(stage_id);
CREATE INDEX IF NOT EXISTS idx_team_memberships_team_id ON team_memberships(team_id);
CREATE INDEX IF NOT EXISTS idx_alert_rules_team_id ON alert_rules(team_id);
CREATE INDEX IF NOT EXISTS idx_incidents_site_id ON incidents(site_id);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);