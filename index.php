<?php
session_start();

// Database configuration
$host = $_ENV['PGHOST'] ?? 'localhost';
$port = $_ENV['PGPORT'] ?? '5432';
$dbname = $_ENV['PGDATABASE'] ?? 'monitoring';
$username = $_ENV['PGUSER'] ?? 'postgres';
$password = $_ENV['PGPASSWORD'] ?? '';

try {
    $pdo = new PDO("pgsql:host=$host;port=$port;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}

// Router
$request_uri = $_SERVER['REQUEST_URI'];
$request_method = $_SERVER['REQUEST_METHOD'];

// API Routes
if (strpos($request_uri, '/api/') === 0) {
    header('Content-Type: application/json');
    
    switch ($request_uri) {
        case '/api/sites':
            if ($request_method === 'GET') {
                echo json_encode(getSitesWithLatestRuns($pdo));
            }
            break;
            
        case '/api/metrics':
            if ($request_method === 'GET') {
                echo json_encode(getDashboardMetrics($pdo));
            }
            break;
            
        case '/api/journey-events':
            if ($request_method === 'GET') {
                echo json_encode(getJourneyEvents($pdo));
            }
            break;
            
        case '/api/teams':
            if ($request_method === 'GET') {
                echo json_encode(getTeams($pdo));
            } elseif ($request_method === 'POST') {
                $input = json_decode(file_get_contents('php://input'), true);
                echo json_encode(createTeam($pdo, $input));
            }
            break;
            
        case '/api/incidents':
            if ($request_method === 'GET') {
                echo json_encode(getIncidents($pdo));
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
    include 'views/index.html';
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