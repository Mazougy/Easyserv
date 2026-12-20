<?php

declare(strict_types=1);

use EasyServ\Config\Database;

if (PHP_SAPI !== 'cli') {
    exit(1);
}

require dirname(__DIR__) . '/src/bootstrap.php';

// Creates the tables on an empty database. It never touches a database that already has them.
try {
    $db = Database::connection();
    $found = $db->query("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'users'")->fetchColumn();
    if ((int) $found > 0) {
        fwrite(STDOUT, "Schema already installed.\n");
        exit(0);
    }

    $sql = file_get_contents(dirname(__DIR__) . '/database/schema.sql');
    if ($sql === false) {
        throw new RuntimeException('schema.sql is missing');
    }
    $sql = preg_replace('/^\s*--.*$/m', '', $sql);
    $count = 0;
    foreach (preg_split('/;\s*(?:\R|$)/', $sql) as $statement) {
        if (trim($statement) !== '') {
            $db->exec($statement);
            $count++;
        }
    }
    fwrite(STDOUT, "Schema installed ({$count} statements).\n");
} catch (Throwable $error) {
    fwrite(STDERR, 'Could not install the schema: ' . get_class($error) . ': ' . $error->getMessage() . PHP_EOL);
    exit(1);
}
