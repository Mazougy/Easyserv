<?php

declare(strict_types=1);

use Dotenv\Dotenv;
use EasyServ\Config\Env;

require_once dirname(__DIR__) . '/vendor/autoload.php';

Dotenv::createImmutable(dirname(__DIR__, 2))->safeLoad();

if (!date_default_timezone_set(Env::get('APP_TIMEZONE', 'Africa/Tunis'))) {
    throw new RuntimeException('Invalid application time zone');
}
