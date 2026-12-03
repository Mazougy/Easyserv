<?php

declare(strict_types=1);

namespace EasyServ;

use EasyServ\Config\Database;
use EasyServ\Controllers\AccountController;
use EasyServ\Controllers\AdminController;
use EasyServ\Controllers\BookingController;
use EasyServ\Controllers\ServiceController;
use EasyServ\Controllers\UploadController;
use EasyServ\Helpers\Response;
use EasyServ\Helpers\Router;
use EasyServ\Middleware\Auth;
use EasyServ\Models\Admin;
use EasyServ\Models\Bookings;
use EasyServ\Models\Reviews;
use EasyServ\Models\Services;
use EasyServ\Models\Users;

final class Routes
{
    public static function build(): Router
    {
        $db = Database::connection();
        $users = new Users($db);
        $auth = new Auth($users);
        $services = new Services($db);
        $reviews = new Reviews($db);
        $account = new AccountController($users, $auth, $reviews);
        $market = new ServiceController($services, $reviews, $auth);
        $booking = new BookingController(new Bookings($db), $services, $reviews, $auth);
        $admin = new AdminController(new Admin($db), $services, $reviews, $auth);
        $uploads = new UploadController($users, $services);

        $routes = new Router();
        $id = '([1-9][0-9]*)';
        $routes->add('GET', '/api/health', static fn() => Response::success(['database' => 'connected']));
        $routes->add('POST', '/api/auth/register', $account->register(...));
        $routes->add('POST', '/api/auth/login', $account->login(...));
        $routes->add('POST', '/api/auth/logout', $account->logout(...));
        $routes->add('GET', '/api/auth/me', $account->me(...));
        $routes->add('GET', '/api/profile', $account->profile(...));
        $routes->add('PUT', '/api/profile', $account->update(...));
        $routes->add('POST', '/api/profile/photo', $account->photo(...));
        $routes->add('POST', '/api/profile/become-provider', $account->becomeProvider(...));

        $routes->add('GET', '/api/catalog', $market->catalog(...));
        $routes->add('GET', '/api/services', $market->browse(...));
        $routes->add('GET', "/api/services/{$id}", $market->detail(...));
        $routes->add('GET', "/api/services/{$id}/reviews", $market->serviceReviews(...));
        $routes->add('GET', "/api/providers/{$id}", $account->publicProvider(...));
        $routes->add('GET', '/api/provider/services', $market->mine(...));
        $routes->add('POST', '/api/provider/services', $market->create(...));
        $routes->add('GET', "/api/provider/services/{$id}", $market->editDetails(...));
        $routes->add('PUT', "/api/provider/services/{$id}", $market->update(...));
        $routes->add('DELETE', "/api/provider/services/{$id}", $market->remove(...));

        $routes->add('GET', '/api/bookings', $booking->list(...));
        $routes->add('POST', '/api/bookings', $booking->create(...));
        $routes->add('GET', "/api/bookings/{$id}", $booking->detail(...));
        $routes->add('PATCH', "/api/bookings/{$id}/status", $booking->status(...));
        $routes->add('POST', "/api/bookings/{$id}/review", $booking->review(...));
        $routes->add('GET', '/api/notifications', $booking->notifications(...));
        $routes->add('PUT', "/api/notifications/{$id}", $booking->acknowledge(...));

        $types = '(users|services|bookings|reviews)';
        $routes->add('GET', '/api/admin/dashboard', $admin->dashboard(...));
        $routes->add('GET', "/api/admin/{$types}", $admin->records(...));
        $routes->add('GET', "/api/admin/{$types}/{$id}", $admin->detail(...));
        $routes->add('PATCH', "/api/admin/users/{$id}/ban", $admin->ban(...));
        $routes->add('DELETE', "/api/admin/(services|reviews)/{$id}", $admin->remove(...));
        $routes->add('GET', '/uploads/((?:profiles|services)/[^/]+)', $uploads->show(...));

        return $routes;
    }
}
