<?php

declare(strict_types=1);

namespace EasyServ\Models;

use EasyServ\Helpers\ApiException;
use PDOException;

final class Users extends Repository
{
    private const ACCOUNT = 'id, name, prenom, email, phone, city, bio, role, profile_image, created_at';

    public function account(int $id): ?array
    {
        return $this->one('SELECT ' . self::ACCOUNT . ' FROM users WHERE id = ?', [$id]);
    }

    public function credentials(string $email): ?array
    {
        return $this->one(
            'SELECT id, password_hash, is_banned, session_version FROM users WHERE email = ?',
            [$email]
        );
    }

    public function session(int $id): ?array
    {
        return $this->one('SELECT id, role, is_banned, session_version FROM users WHERE id = ?', [$id]);
    }

    public function create(array $fields, string $hash, string $role = 'client'): int
    {
        $this->save(
            'INSERT INTO users (name, prenom, email, phone, city, password_hash, role)
             VALUES (:name, :prenom, :email, :phone, :city, :password_hash, :role)',
            $fields + ['password_hash' => $hash, 'role' => $role]
        );
        return (int) $this->db->lastInsertId();
    }

    public function update(int $id, array $fields): void
    {
        $this->save(
            'UPDATE users SET name = :name, prenom = :prenom, email = :email, phone = :phone,
                city = :city, bio = :bio WHERE id = :id',
            $fields + ['id' => $id]
        );
    }

    public function setProvider(int $id, string $bio): void
    {
        $this->run(
            "UPDATE users SET role = 'provider', bio = ? WHERE id = ? AND role = 'client'",
            [$bio, $id]
        );
    }

    public function lockPhoto(int $id): ?string
    {
        return $this->one('SELECT profile_image FROM users WHERE id = ? FOR UPDATE', [$id])['profile_image'] ?? null;
    }

    public function setPhoto(int $id, string $path): void
    {
        $this->run('UPDATE users SET profile_image = ? WHERE id = ?', [$path, $id]);
    }

    public function photoIsCurrent(string $path): bool
    {
        return $this->one('SELECT id FROM users WHERE profile_image = ?', [$path]) !== null;
    }

    public function revokeSessions(int $id, int $version): void
    {
        $this->run('UPDATE users SET session_version = session_version + 1 WHERE id = ? AND session_version = ?', [$id, $version]);
    }

    public function publicProvider(int $id): ?array
    {
        return $this->one(
            "SELECT id, name, prenom, city, bio, profile_image, created_at FROM users
             WHERE id = ? AND role = 'provider' AND is_banned = 0",
            [$id]
        );
    }

    private function save(string $sql, array $values): void
    {
        try {
            $this->run($sql, $values);
        } catch (PDOException $error) {
            if (($error->errorInfo[1] ?? null) === 1062) {
                throw new ApiException(409, 'An account already uses that email address.');
            }
            throw $error;
        }
    }
}
