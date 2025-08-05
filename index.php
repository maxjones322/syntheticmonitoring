<?php
session_start();

// Database configuration - Use local database for now
$host = 'localhost';
$port = '5432';
$dbname = 'monitoring';
$username = 'postgres';
$password = '';

// Mock database connection for now - will show sample data
$pdo = null;
try {
    $pdo = new PDO("pgsql:host=$host;port=$port;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    // Database not available - will use mock data
    $pdo = null;
}

// Router
$request_uri = $_SERVER['REQUEST_URI'] ?? '/';
$request_method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Mock data functions
function getMockSites() {
    return [
        ['id' => 1, 'name' => 'Lookfantastic', 'slug' => 'lookfantastic', 'url' => 'https://www.lookfantastic.com', 'status' => 'operational', 'lastCheck' => '2 mins ago'],
        ['id' => 2, 'name' => 'MyProtein', 'slug' => 'myprotein', 'url' => 'https://www.myprotein.com', 'status' => 'operational', 'lastCheck' => '1 min ago'],
        ['id' => 3, 'name' => 'Coggles', 'slug' => 'coggles', 'url' => 'https://www.coggles.com', 'status' => 'warning', 'lastCheck' => '3 mins ago'],
        ['id' => 4, 'name' => 'Myvitamins', 'slug' => 'myvitamins', 'url' => 'https://www.myvitamins.com', 'status' => 'operational', 'lastCheck' => '1 min ago'],
        ['id' => 5, 'name' => 'All Beauty', 'slug' => 'allbeauty', 'url' => 'https://www.allbeauty.com', 'status' => 'operational', 'lastCheck' => '2 mins ago'],
        ['id' => 6, 'name' => 'Cult Beauty', 'slug' => 'cultbeauty', 'url' => 'https://www.cultbeauty.com', 'status' => 'operational', 'lastCheck' => '1 min ago'],
        ['id' => 7, 'name' => 'Dermstore', 'slug' => 'dermstore', 'url' => 'https://www.dermstore.com', 'status' => 'operational', 'lastCheck' => '4 mins ago'],
        ['id' => 8, 'name' => 'Speedo', 'slug' => 'speedo', 'url' => 'https://www.speedo.com', 'status' => 'operational', 'lastCheck' => '2 mins ago']
    ];
}

function getMockMetrics() {
    return [
        'id' => 1,
        'successRate' => 94.2,
        'avgJourneyTime' => 12.4,
        'totalRuns' => 1247,
        'activeIncidents' => 3
    ];
}

function getMockJourneyEvents() {
    return [
        ['id' => '1', 'siteName' => 'Lookfantastic', 'status' => 'success', 'timestamp' => date('Y-m-d H:i:s', strtotime('-2 minutes')), 'stage' => 'Checkout Complete'],
        ['id' => '2', 'siteName' => 'MyProtein', 'status' => 'success', 'timestamp' => date('Y-m-d H:i:s', strtotime('-5 minutes')), 'stage' => 'Add to Basket'],
        ['id' => '3', 'siteName' => 'Coggles', 'status' => 'warning', 'timestamp' => date('Y-m-d H:i:s', strtotime('-8 minutes')), 'stage' => 'Product Page'],
    ];
}

// API Routes
if (strpos($request_uri, '/api/') === 0) {
    header('Content-Type: application/json');
    
    switch ($request_uri) {
        case '/api/sites':
            if ($request_method === 'GET') {
                echo json_encode(getMockSites());
            }
            break;
            
        case '/api/metrics':
            if ($request_method === 'GET') {
                echo json_encode(getMockMetrics());
            }
            break;
            
        case '/api/journey-events':
            if ($request_method === 'GET') {
                echo json_encode(getMockJourneyEvents());
            }
            break;
            
        case '/api/teams':
            if ($request_method === 'GET') {
                echo json_encode([]);
            } elseif ($request_method === 'POST') {
                echo json_encode(['id' => 1, 'name' => 'New Team', 'status' => 'created']);
            }
            break;
            
        case '/api/incidents':
            if ($request_method === 'GET') {
                echo json_encode([]);
            }
            break;
            
        default:
            http_response_code(404);
            echo json_encode(['error' => 'Not found']);
    }
    exit;
}

// Serve static files or main app
if ($request_uri === '/' || strpos($request_uri, '/dashboard') === 0 || strpos($request_uri, '/settings') === 0 || strpos($request_uri, '/incidents') === 0) {
    ?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>THG Journey Monitoring Dashboard</title>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        border: "hsl(214.3 31.8% 91.4%)",
                        background: "hsl(0 0% 100%)",
                        foreground: "hsl(222.2 84% 4.9%)",
                        primary: {
                            DEFAULT: "hsl(222.2 47.4% 11.2%)",
                            foreground: "hsl(210 40% 98%)",
                        }
                    }
                }
            }
        }
    </script>
    <style>
        :root {
            --background: 0 0% 100%;
            --foreground: 222.2 84% 4.9%;
            --card: 0 0% 100%;
            --card-foreground: 222.2 84% 4.9%;
            --border: 214.3 31.8% 91.4%;
            --primary: 222.2 47.4% 11.2%;
            --primary-foreground: 210 40% 98%;
        }
        
        .dark {
            --background: 222.2 84% 4.9%;
            --foreground: 210 40% 98%;
            --card: 222.2 84% 4.9%;
            --card-foreground: 210 40% 98%;
            --border: 217.2 32.6% 17.5%;
            --primary: 210 40% 98%;
            --primary-foreground: 222.2 47.4% 11.2%;
        }
        
        body {
            background-color: hsl(var(--background));
            color: hsl(var(--foreground));
        }
    </style>
</head>
<body class="dark bg-slate-900 text-white">
    <div id="root"></div>
    <script type="text/babel">
        const { useState, useEffect } = React;

        function App() {
            return (
                <div className="min-h-screen bg-slate-900 text-white p-6">
                    <div className="container mx-auto">
                        <h1 className="text-4xl font-bold mb-8">THG Journey Monitoring Dashboard</h1>
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                                <h3 className="text-xl font-semibold mb-4">Lookfantastic</h3>
                                <div className="text-green-400 text-lg">✓ Operational</div>
                                <p className="text-slate-400 mt-2">Last check: 2 mins ago</p>
                            </div>
                            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                                <h3 className="text-xl font-semibold mb-4">MyProtein</h3>
                                <div className="text-green-400 text-lg">✓ Operational</div>
                                <p className="text-slate-400 mt-2">Last check: 1 min ago</p>
                            </div>
                            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                                <h3 className="text-xl font-semibold mb-4">Coggles</h3>
                                <div className="text-yellow-400 text-lg">⚠ Warning</div>
                                <p className="text-slate-400 mt-2">Slow response times</p>
                            </div>
                        </div>
                        
                        <div className="mt-8 bg-slate-800 rounded-lg p-6 border border-slate-700">
                            <h2 className="text-2xl font-semibold mb-4">System Status</h2>
                            <div className="grid gap-4 md:grid-cols-4">
                                <div className="text-center">
                                    <div className="text-3xl font-bold text-green-400">94.2%</div>
                                    <div className="text-slate-400">Success Rate</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-3xl font-bold text-blue-400">12.4s</div>
                                    <div className="text-slate-400">Avg Journey Time</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-3xl font-bold text-purple-400">1,247</div>
                                    <div className="text-slate-400">Total Runs</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-3xl font-bold text-red-400">3</div>
                                    <div className="text-slate-400">Active Incidents</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        ReactDOM.render(<App />, document.getElementById('root'));
    </script>
</body>
</html>
    <?php
    exit;
}

// 404 for other routes
http_response_code(404);
echo "404 Not Found";

// Database Functions
function getSitesWithLatestRuns($pdo) {
    $stmt = $pdo->query("
        SELECT s.*, 
               jr.id as latest_run_id, jr.status as latest_status, 
               jr.start_time, jr.end_time, jr.total_time, jr.screenshot_path
        FROM sites s
        LEFT JOIN LATERAL (
            SELECT * FROM journey_runs 
            WHERE site_id = s.id 
            ORDER BY start_time DESC 
            LIMIT 1
        ) jr ON true
        ORDER BY s.name
    ");
    
    $sites = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $site = [
            'id' => (int)$row['id'],
            'name' => $row['name'],
            'slug' => $row['slug'],
            'url' => $row['url'],
            'isActive' => (bool)$row['is_active']
        ];
        
        if ($row['latest_run_id']) {
            $site['latestRun'] = [
                'id' => (int)$row['latest_run_id'],
                'status' => $row['latest_status'],
                'startTime' => $row['start_time'],
                'endTime' => $row['end_time'],
                'totalTime' => (float)$row['total_time'],
                'screenshotPath' => $row['screenshot_path'],
                'steps' => getJourneyStepsByRunId($pdo, $row['latest_run_id'])
            ];
        }
        
        $sites[] = $site;
    }
    
    return $sites;
}

function getJourneyStepsByRunId($pdo, $runId) {
    $stmt = $pdo->prepare("
        SELECT js.*, jst.name as stage_name 
        FROM journey_steps js
        JOIN journey_stages jst ON js.stage_id = jst.id
        WHERE js.run_id = ?
        ORDER BY js.step_order
    ");
    $stmt->execute([$runId]);
    
    $steps = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $steps[] = [
            'id' => (int)$row['id'],
            'runId' => (int)$row['run_id'],
            'stageId' => (int)$row['stage_id'],
            'stageName' => $row['stage_name'],
            'status' => $row['status'],
            'stepOrder' => (int)$row['step_order'],
            'startTime' => $row['start_time'],
            'endTime' => $row['end_time'],
            'duration' => (float)$row['duration'],
            'screenshotPath' => $row['screenshot_path'],
            'errorMessage' => $row['error_message']
        ];
    }
    
    return $steps;
}

function getDashboardMetrics($pdo) {
    $stmt = $pdo->query("SELECT * FROM dashboard_metrics ORDER BY id DESC LIMIT 1");
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$row) {
        return [
            'id' => 1,
            'successRate' => 94.2,
            'avgJourneyTime' => 12.4,
            'totalRuns' => 156,
            'activeIncidents' => 2,
            'lastUpdated' => date('c')
        ];
    }
    
    return [
        'id' => (int)$row['id'],
        'successRate' => (float)$row['success_rate'],
        'avgJourneyTime' => (float)$row['avg_journey_time'],
        'totalRuns' => (int)$row['total_runs'],
        'activeIncidents' => (int)$row['active_incidents'],
        'lastUpdated' => $row['last_updated']
    ];
}

function getJourneyEvents($pdo) {
    $stmt = $pdo->query("
        SELECT s.name as site_name, s.slug as site_slug, 
               jr.status, jr.start_time, jr.total_time
        FROM journey_runs jr
        JOIN sites s ON jr.site_id = s.id
        ORDER BY jr.start_time DESC
        LIMIT 20
    ");
    
    $events = [];
    $eventId = 1;
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $events[] = [
            'id' => (string)$eventId++,
            'siteName' => $row['site_name'],
            'siteSlug' => $row['site_slug'],
            'status' => $row['status'],
            'title' => ucfirst($row['status']) . ' Journey Completed',
            'description' => 'Customer journey test completed in ' . $row['total_time'] . 's',
            'timestamp' => $row['start_time'],
            'stages' => [
                ['name' => 'Homepage', 'status' => $row['status']],
                ['name' => 'Product Page', 'status' => $row['status']],
                ['name' => 'Add to Basket', 'status' => $row['status']],
                ['name' => 'Checkout', 'status' => $row['status']]
            ]
        ];
    }
    
    return $events;
}

function getTeams($pdo) {
    $stmt = $pdo->query("SELECT * FROM teams ORDER BY name");
    $teams = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $teams[] = [
            'id' => (int)$row['id'],
            'name' => $row['name'],
            'description' => $row['description'],
            'alertType' => $row['alert_type'],
            'webhookUrl' => $row['webhook_url'],
            'apiKey' => $row['api_key'],
            'channelId' => $row['channel_id'],
            'emailList' => $row['email_list'],
            'createdAt' => $row['created_at'],
            'updatedAt' => $row['updated_at']
        ];
    }
    return $teams;
}

function createTeam($pdo, $data) {
    $stmt = $pdo->prepare("
        INSERT INTO teams (name, description, alert_type, webhook_url, api_key, channel_id, email_list, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        RETURNING *
    ");
    
    $stmt->execute([
        $data['name'],
        $data['description'] ?? '',
        $data['alertType'],
        $data['webhookUrl'] ?? '',
        $data['apiKey'] ?? '',
        $data['channelId'] ?? '',
        $data['emailList'] ?? ''
    ]);
    
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    return [
        'id' => (int)$row['id'],
        'name' => $row['name'],
        'description' => $row['description'],
        'alertType' => $row['alert_type'],
        'webhookUrl' => $row['webhook_url'],
        'apiKey' => $row['api_key'],
        'channelId' => $row['channel_id'],
        'emailList' => $row['email_list'],
        'createdAt' => $row['created_at'],
        'updatedAt' => $row['updated_at']
    ];
}

function getIncidents($pdo) {
    $stmt = $pdo->query("
        SELECT i.*, s.name as site_name 
        FROM incidents i
        LEFT JOIN sites s ON i.site_id = s.id
        ORDER BY i.created_at DESC
        LIMIT 50
    ");
    
    $incidents = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $incidents[] = [
            'id' => (int)$row['id'],
            'title' => $row['title'],
            'description' => $row['description'],
            'severity' => $row['severity'],
            'status' => $row['status'],
            'siteId' => $row['site_id'] ? (int)$row['site_id'] : null,
            'siteName' => $row['site_name'],
            'createdAt' => $row['created_at'],
            'updatedAt' => $row['updated_at'],
            'resolvedAt' => $row['resolved_at']
        ];
    }
    
    return $incidents;
}
?>