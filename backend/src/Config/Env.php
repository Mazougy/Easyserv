<?php

declare(strict_types=1);

namespace EasyServ\Config;

use RuntimeException;

final class Env
{
    public static function get(string $name, string $default = ''): string
    {
        $value = getenv($name);
        return $value !== false ? $value : ($_ENV[$name] ?? $default);
    }

    public static function require(string $name): string
    {
        $value = self::get($name);
        if ($value === '') {
            throw new RuntimeException("Missing application configuration: {$name}");
        }

        return $value;
    }
}
