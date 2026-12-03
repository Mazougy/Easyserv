<?php

declare(strict_types=1);

namespace EasyServ\Config;

use PDO;
use Pdo\Mysql;
use Throwable;

final class Database
{
    private static ?PDO $connection = null;

    public static function connection(): PDO
    {
        return self::$connection ??= new PDO(
            sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
                Env::get('DB_HOST', '127.0.0.1'),
                Env::get('DB_PORT', '3306'),
                Env::get('DB_NAME', 'easyserv')
            ),
            Env::get('DB_USER', 'easyserv'),
            Env::require('DB_PASSWORD'),
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                Mysql::ATTR_INIT_COMMAND => "SET SESSION time_zone = '+00:00', SESSION transaction_isolation = 'READ-COMMITTED'",
            ]
        );
    }

    public static function transaction(callable $operation): mixed
    {
        $db = self::connection();
        $db->beginTransaction();

        try {
            $result = $operation();
            $db->commit();
            return $result;
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $error;
        }
    }
}
