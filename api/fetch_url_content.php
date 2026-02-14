<?php
/**
 * Fetch URL Content
 * POST { url }
 * Returns: { success, title, text }
 */
header('Content-Type: application/json');
$origin = $_SERVER['HTTP_ORIGIN'] ?? 'http://localhost';
if (strpos($origin, 'localhost') !== false) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit();
}

$input = json_decode(file_get_contents('php://input'), true);
if (!$input || empty($input['url'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'URL is required']);
    exit();
}

$url = $input['url'];
// basic validation
if (!preg_match('#^https?://#i', $url)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid URL scheme']);
    exit();
}

// fetch via cURL
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_MAXREDIRS, 5);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);
curl_setopt($ch, CURLOPT_USERAGENT, 'EcoVitalBot/1.0 (+https://example.com)');
$body = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err = curl_error($ch);
curl_close($ch);

if ($body === false || $httpCode >= 400) {
    http_response_code(502);
    echo json_encode(['success' => false, 'error' => 'Failed to fetch URL: ' . ($err ?: 'HTTP ' . $httpCode)]);
    exit();
}

// parse title and visible text
libxml_use_internal_errors(true);
$dom = new DOMDocument();
$loaded = $dom->loadHTML($body);
$title = '';
if ($loaded) {
    $titles = $dom->getElementsByTagName('title');
    if ($titles->length > 0) $title = trim($titles->item(0)->textContent);

    // get visible text from body
    $bodyEl = null;
    $bodies = $dom->getElementsByTagName('body');
    if ($bodies->length > 0) $bodyEl = $bodies->item(0);
    $text = '';
    if ($bodyEl) {
        $xpath = new DOMXPath($dom);
        // remove script and style
        foreach ($xpath->query('//script|//style|//noscript') as $n) {
            $n->parentNode->removeChild($n);
        }
        $text = $bodyEl->textContent;
        // normalize whitespace
        $text = preg_replace('/\s+/', ' ', $text);
        $text = trim($text);
        // limit size
        if (strlen($text) > 20000) $text = substr($text,0,20000);
    }
} else {
    $text = strip_tags($body);
    $text = preg_replace('/\s+/', ' ', $text);
    $text = trim($text);
    if (strlen($text) > 20000) $text = substr($text,0,20000);
}

echo json_encode(['success' => true, 'title' => $title, 'text' => $text]);
