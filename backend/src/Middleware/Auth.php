<?php

declare(strict_types=1);

namespace EasyServ\Middleware;

use EasyServ\Config\Env;
use EasyServ\Helpers\ApiException;
use EasyServ\Models\Users;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use LogicException;
use UnexpectedValueException;

final class Auth
{
    private const ISSUER = 'easyserv-api';

    public function __construct(private readonly Users $users) {}

    public static function token(int $id, int $version): string
    {
        $now = time();
        $ttl = max(60, (int) Env::get('JWT_TTL', '3600'));
        return JWT::encode([
            'iss' => self::ISSUER,
            'sub' => (string) $id,
            'ver' => $version,
            'iat' => $now,
            'exp' => $now + $ttl,
        ], self::secret(), 'HS256');
    }

    public function user(string ...$roles): array
    {
        $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (!preg_match('/^Bearer (\S+)$/iD', $authorization, $match) || strlen($match[1]) > 4096) {
            throw self::unauthorized('Sign in to continue.', 'authentication_required');
        }

        $key = new Key(self::secret(), 'HS256');
        try {
            $claims = JWT::decode($match[1], $key);
        } catch (ExpiredException) {
            throw self::unauthorized('Your session expired. Sign in again.', 'session_expired');
        } catch (UnexpectedValueException | LogicException) {
            throw self::unauthorized('Your session is invalid. Sign in again.', 'invalid_token');
        }

        if (($claims->iss ?? null) !== self::ISSUER
            || !is_string($claims->sub ?? null)
            || !ctype_digit($claims->sub)
            || !is_int($claims->ver ?? null)
            || !is_int($claims->exp ?? null)
        ) {
            throw self::unauthorized('Your session is invalid. Sign in again.', 'invalid_token');
        }

        $user = $this->users->session((int) $claims->sub);
        if ($user !== null && (bool) $user['is_banned']) {
            throw new ApiException(403, 'This account is banned.', 'account_banned');
        }
        if ($user === null || $claims->ver !== (int) $user['session_version']) {
            throw self::unauthorized('Your session is invalid. Sign in again.', 'invalid_token');
        }
        if ($roles !== [] && !in_array($user['role'], $roles, true)) {
            throw new ApiException(403, 'You do not have permission to use this feature.');
        }
        return $user;
    }

    private static function secret(): string
    {
        $secret = Env::require('JWT_SECRET');
        if (strlen($secret) < 32) {
            throw new LogicException('JWT_SECRET must be at least 32 bytes');
        }
        return $secret;
    }

    private static function unauthorized(string $message, string $code): ApiException
    {
        return new ApiException(401, $message, $code, ['WWW-Authenticate' => 'Bearer']);
    }
}
