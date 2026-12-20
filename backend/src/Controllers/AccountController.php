<?php

declare(strict_types=1);

namespace EasyServ\Controllers;

use EasyServ\Config\Database;
use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Request;
use EasyServ\Helpers\Response;
use EasyServ\Helpers\Validate;
use EasyServ\Middleware\Auth;
use EasyServ\Models\Reviews;
use EasyServ\Models\Users;
use EasyServ\Services\Uploads;
use Throwable;

final class AccountController
{
    private const PLACEHOLDER_HASH = '$2y$12$4vx2jE3ds0dopO8ZTG9lk.L0ySW8cYJEHjPBzsH9iO6.1KzQq3QJO';

    public function __construct(
        private readonly Users $users,
        private readonly Auth $auth,
        private readonly Reviews $reviews,
    ) {}

    public function register(Request $request): void
    {
        $body = $request->json();
        $fields = self::identityFields($body);
        $id = $this->users->create($fields, password_hash(Validate::password($body), PASSWORD_DEFAULT));
        Response::success($this->users->account($id), 'Account created. You can sign in now.', 201);
    }

    public function login(Request $request): void
    {
        $body = $request->json();
        $email = Validate::email($body);
        $password = $body['password'] ?? null;
        if (!is_string($password) || $password === '' || strlen($password) > 72 || str_contains($password, "\0")) {
            throw new ApiException(422, 'Enter your password.');
        }

        $record = $this->users->credentials($email);
        // Verify against a throwaway hash for unknown emails so response time does not reveal which accounts exist.
        $hash = $record['password_hash'] ?? self::PLACEHOLDER_HASH;
        if (!password_verify($password, $hash) || $record === null) {
            throw new ApiException(401, 'The email or password is incorrect.', 'invalid_credentials');
        }
        if ((bool) $record['is_banned']) {
            throw new ApiException(403, 'This account is banned.', 'account_banned');
        }

        $id = (int) $record['id'];
        Response::success([
            'token' => Auth::token($id, (int) $record['session_version']),
            'user' => $this->users->account($id),
        ], 'Signed in.');
    }

    public function logout(): void
    {
        $user = $this->auth->user();
        $this->users->revokeSessions((int) $user['id'], (int) $user['session_version']);
        Response::success(message: 'Signed out.');
    }

    public function me(): void
    {
        Response::success($this->users->account((int) $this->auth->user()['id']));
    }

    public function profile(): void
    {
        $user = $this->auth->user('client', 'provider');
        Response::success($this->profileData((int) $user['id']));
    }

    public function update(Request $request): void
    {
        $id = (int) $this->auth->user('client', 'provider')['id'];
        $body = $request->json();
        $this->users->update($id, self::identityFields($body) + ['bio' => Validate::text($body, 'bio', 'Bio', 1200)]);
        Response::success($this->profileData($id), 'Profile updated.');
    }

    public function becomeProvider(Request $request): void
    {
        $user = $this->auth->user('client', 'provider');
        $id = (int) $user['id'];
        if ($user['role'] === 'client') {
            $bio = Validate::text($request->json(), 'bio', 'Provider bio', 1200, true);
            $this->users->setProvider($id, $bio);
        }
        Response::success($this->profileData($id), 'Your provider profile is ready.');
    }

    public function photo(Request $request): void
    {
        $id = (int) $this->auth->user('client', 'provider')['id'];
        $path = Uploads::store($request->file('photo'), 'profiles');

        try {
            $previous = Database::transaction(function () use ($id, $path): ?string {
                $previous = $this->users->lockPhoto($id);
                $this->users->setPhoto($id, $path);
                return $previous;
            });
        } catch (Throwable $error) {
            Uploads::remove($path);
            throw $error;
        }

        if ($previous !== null) {
            Uploads::remove($previous);
        }
        Response::success($this->profileData($id), 'Profile photo updated.');
    }

    public function publicProvider(Request $request, string $providerId): void
    {
        $id = Validate::id($providerId);
        $provider = $this->users->publicProvider($id);
        if ($provider === null) {
            throw new ApiException(404, 'This provider is unavailable.');
        }
        $provider['reputation'] = $this->reviews->reputation($id);
        Response::success($provider);
    }

    private function profileData(int $id): array
    {
        $user = $this->users->account($id);
        if ($user['role'] === 'provider') {
            $user['reputation'] = $this->reviews->reputation($id);
        }
        return $user;
    }

    private static function identityFields(array $body): array
    {
        return [
            'name' => Validate::text($body, 'name', 'Last name', 50, true),
            'prenom' => Validate::text($body, 'prenom', 'First name', 50, true),
            'email' => Validate::email($body),
            'phone' => Validate::phone($body),
            'city' => Validate::text($body, 'city', 'City', 100),
        ];
    }
}
