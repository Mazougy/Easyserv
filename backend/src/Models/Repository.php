<?php

declare(strict_types=1);

namespace EasyServ\Models;

use PDO;
use PDOStatement;

abstract class Repository
{
    public function __construct(protected readonly PDO $db) {}

    protected function run(string $sql, array $parameters = []): PDOStatement
    {
        $statement = $this->db->prepare($sql);
        $statement->execute($parameters);
        return $statement;
    }

    protected function one(string $sql, array $parameters = []): ?array
    {
        return $this->run($sql, $parameters)->fetch() ?: null;
    }
}
