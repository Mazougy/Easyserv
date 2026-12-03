<?php

declare(strict_types=1);

use EasyServ\Config\Database;
use EasyServ\Config\Env;
use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Validate;
use EasyServ\Models\Services;
use EasyServ\Models\Users;
use EasyServ\Services\Catalog;

if (PHP_SAPI !== 'cli') {
    exit(1);
}

require dirname(__DIR__) . '/src/bootstrap.php';

if (Env::get('APP_ENV') !== 'development') {
    fwrite(STDERR, "The optional demo seed requires APP_ENV=development.\n");
    exit(1);
}

try {
    $password = Validate::password(['password' => rtrim((string) fgets(STDIN), "\r\n")]);
    $hash = password_hash($password, PASSWORD_DEFAULT);
    Database::transaction(static function () use ($hash): void {
        $db = Database::connection();
        $users = new Users($db);
        $services = new Services($db);
        $shared = ['name' => 'Demo', 'city' => 'Monastir Centre', 'phone' => null];
        $provider = $users->create($shared + ['prenom' => 'Provider', 'email' => 'provider@demo.easyserv.test'], $hash);
        $users->setProvider($provider, 'Example provider used to demonstrate the EasyServ workflow.');
        $users->create($shared + ['prenom' => 'Client', 'email' => 'client@demo.easyserv.test'], $hash);

        $offers = [
            ['Home Repair', 'Demo furniture repair', '40.00'],
            ['Education', 'Demo mathematics tutoring', '25.00'],
            ['Cleaning', 'Demo home cleaning', null],
        ];

        $schedule = array_map(static fn(string $day): array => [
            'day_name' => $day, 'start_time' => '09:00', 'end_time' => '17:00',
        ], Catalog::DAYS);
        foreach ($offers as [$category, $title, $price]) {
            $id = $services->create($provider, [
                'category' => $category, 'title' => $title, 'price' => $price,
                'description' => 'This example offer is for local development and demonstrations.',
                'city' => 'Monastir Centre', 'location_1' => null, 'location_2' => null, 'contact_phone' => null,
                'whatsapp_url' => null, 'facebook_url' => null, 'instagram_url' => null,
            ]);
            $services->replaceAvailability($id, $schedule);
        }
    });
    fwrite(STDOUT, "Development demo accounts and three services created.\n");
} catch (ApiException $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
} catch (Throwable) {
    fwrite(STDERR, "The demo data could not be created. Check the database configuration.\n");
    exit(1);
}
