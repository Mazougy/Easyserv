<?php

declare(strict_types=1);

namespace EasyServ\Middleware;

use EasyServ\Config\Env;
use EasyServ\Helpers\ApiException;

final class Cors
{
    public static function apply(): void
    {
        header('Vary: Origin');
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: no-referrer');

        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if ($origin === '') {
            return;
        }

        $allowed = array_map('trim', explode(',', Env::get('CORS_ORIGINS')));
        if (!in_array($origin, $allowed, true)) {
            throw new ApiException(403, 'This origin is not allowed.');
        }

        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Methods: GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization');
        header('Access-Control-Max-Age: 600');
    }
}
