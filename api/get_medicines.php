<?php
/**
 * Get Medicines API Endpoint
 * GET /api/get_medicines.php
 * Query params: token, type (all|alerts)
 */

header('Content-Type: application/json');
$origin = $_SERVER['HTTP_ORIGIN'] ?? 'http://localhost';
if (strpos($origin, 'localhost') !== false) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit();
}

require_once __DIR__ . '/../models/Medicine.php';
require_once __DIR__ . '/../models/User.php';

// Get token from query or header
$token = $_GET['token'] ?? null;
$type = $_GET['type'] ?? 'alerts'; // 'all' or 'alerts'

$headers = getallheaders();
if (!$token && isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
}

if (!$token) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Token is required']);
    exit();
}

// Get user from token
$user = new User();
$user_data = $user->getUserByToken($token);

if (!$user_data) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Invalid or expired token']);
    exit();
}

try {
    $medicine = new Medicine();
    
    if ($type === 'all') {
        $result = $medicine->getUserMedicines($user_data['id']);
    } else {
        $result = $medicine->getExpiryAlerts($user_data['id']);
    }

    http_response_code(200);
    echo json_encode($result);
} catch (Exception $e) {
    error_log("Get medicines endpoint error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Server error']);
}
