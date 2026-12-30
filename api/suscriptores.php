<?php
/**
 * Cantidad de suscriptores del canal de YouTube de Siezzzta Stream.
 * Lee la página pública del canal (sin API key) y cachea el resultado 30 minutos.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=1800');

$channel   = 'https://www.youtube.com/@siezzztastream';
$cacheFile = __DIR__ . '/.cache-suscriptores.json';
$cacheTtl  = 1800; // 30 minutos
$ua        = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

/** Devuelve la respuesta JSON y termina. */
function respond(int $subs, string $source): void
{
    echo json_encode(
        ['subscribers' => $subs, 'source' => $source, 'updated' => gmdate('c')],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

/** Convierte "1,2 mil" / "1.2K" / "463" a entero. */
function parseCount(string $num, string $suffix): int
{
    $suffix = strtolower(trim($suffix));
    if ($suffix === 'mil' || $suffix === 'k') {
        return (int) round((float) str_replace(',', '.', $num) * 1000);
    }
    if ($suffix === 'm') {
        return (int) round((float) str_replace(',', '.', $num) * 1000000);
    }
    return (int) preg_replace('/\D/', '', $num);
}

/** Lee la caché. */
function readCache(string $file): ?array
{
    if (!is_file($file)) return null;
    $data = json_decode((string) @file_get_contents($file), true);
    return is_array($data) ? $data : null;
}

// 1) Caché vigente
$cache = readCache($cacheFile);
if ($cache !== null && isset($cache['subscribers'], $cache['ts'])
    && (time() - (int) $cache['ts']) < $cacheTtl && (int) $cache['subscribers'] > 0) {
    respond((int) $cache['subscribers'], 'cache');
}

// 2) Descarga de la página del canal
$html = false;
if (function_exists('curl_init')) {
    $ch = curl_init($channel);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_USERAGENT      => $ua,
        CURLOPT_HTTPHEADER     => ['Accept-Language: es-AR,es;q=0.9,en;q=0.8'],
    ]);
    $html = curl_exec($ch);
    curl_close($ch);
}
if (!$html && ini_get('allow_url_fopen')) {
    $ctx = stream_context_create(['http' => [
        'timeout' => 15,
        'header'  => "User-Agent: {$ua}\r\nAccept-Language: es-AR,es;q=0.9,en;q=0.8\r\n",
    ]]);
    $html = @file_get_contents($channel, false, $ctx);
}

// 3) Parseo del número
$subs = null;
if ($html) {
    $patterns = [
        '/"accessibilityLabel"\s*:\s*"([\d.,]+)\s*(mil|K|M)?\s*(?:de\s+)?(?:suscriptores|subscribers)/i',
        '/([\d.,]+)\s*(mil|K|M)?\s*(?:de\s+)?(?:suscriptores|subscribers)/i',
    ];
    foreach ($patterns as $re) {
        if (preg_match($re, $html, $m)) {
            $subs = parseCount($m[1], $m[2] ?? '');
            if ($subs > 0) break;
        }
    }
}

if ($subs !== null && $subs > 0) {
    @file_put_contents($cacheFile, json_encode(['subscribers' => $subs, 'ts' => time()]));
    respond($subs, 'live');
}

// 4) Sin conexión o sin parseo: usar caché vieja si existe
if ($cache !== null && isset($cache['subscribers']) && (int) $cache['subscribers'] > 0) {
    respond((int) $cache['subscribers'], 'stale');
}

http_response_code(502);
respond(0, 'error');
