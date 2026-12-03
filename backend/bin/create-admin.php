<?php

declare(strict_types=1);

use EasyServ\Config\Database;
use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Validate;
use EasyServ\Models\Users;

if (PHP_SAPI !== 'cli') {
    exit(1);
}

require dirname(__DIR__) . '/src/bootstrap.php';

if ($argc !== 4) {
    fwrite(STDERR, "Usage: php bin/create-admin.php EMAIL FIRST_NAME LAST_NAME (read password from stdin)\n");
    exit(1);
}

try {
    $input = ['email' => $argv[1], 'prenom' => $argv[2], 'name' => $argv[3]];
    $password = Validate::password(['password' => rtrim((string) fgets(STDIN), "\r\n")]);
    $users = new Users(Database::connection());
    $users->create([
        'email' => Validate::email($input),
        'prenom' => Validate::text($input, 'prenom', 'First name', 50, true),
        'name' => Validate::text($input, 'name', 'Last name', 50, true),
        'phone' => null,
        'city' => null,
    ], password_hash($password, PASSWORD_DEFAULT), 'admin');
    fwrite(STDOUT, "Administrator created. Sign in through EasyServ.\n");
} catch (ApiException $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
} catch (Throwable) {
    fwrite(STDERR, "Could not create the administrator. Check the database configuration.\n");
    exit(1);
}
