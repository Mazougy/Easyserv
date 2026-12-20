<?php

declare(strict_types=1);

use EasyServ\Config\Database;
use EasyServ\Config\Env;
use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Validate;
use EasyServ\Models\Users;

if (PHP_SAPI !== 'cli') {
    exit(1);
}

require dirname(__DIR__) . '/src/bootstrap.php';

// Creates the first administrator from ADMIN_EMAIL and ADMIN_PASSWORD when no administrator exists yet.
// Remove ADMIN_PASSWORD from the environment after the first sign-in.
$email = Env::get('ADMIN_EMAIL');
$password = Env::get('ADMIN_PASSWORD');
if ($email === '' || $password === '') {
    exit(0);
}

try {
    $db = Database::connection();
    if ((int) $db->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn() > 0) {
        fwrite(STDOUT, "An administrator already exists.\n");
        exit(0);
    }

    $input = [
        'email' => $email,
        'prenom' => Env::get('ADMIN_FIRST_NAME', 'Admin'),
        'name' => Env::get('ADMIN_LAST_NAME', 'EasyServ'),
        'password' => $password,
    ];
    $users = new Users($db);
    $users->create([
        'email' => Validate::email($input),
        'prenom' => Validate::personName($input, 'prenom', 'First name'),
        'name' => Validate::personName($input, 'name', 'Last name'),
        'phone' => null,
        'city' => null,
    ], password_hash(Validate::password($input), PASSWORD_DEFAULT), 'admin');
    fwrite(STDOUT, "Administrator created. Remove ADMIN_PASSWORD from the environment.\n");
} catch (ApiException $error) {
    fwrite(STDERR, 'Could not create the administrator: ' . $error->getMessage() . PHP_EOL);
    exit(1);
} catch (Throwable) {
    fwrite(STDERR, "Could not create the administrator. Check the database configuration.\n");
    exit(1);
}
