<?php

declare(strict_types=1);

namespace EasyServ\Models;

use EasyServ\Helpers\Page;

final class Admin extends Repository
{
    private const TABLES = [
        'users' => [
            'u.id, u.name, u.prenom, u.email, u.city, u.phone, u.bio, u.role, u.profile_image, u.is_banned, u.created_at',
            'FROM users u',
            " WHERE (CONCAT_WS(' ', u.prenom, u.name) LIKE ? ESCAPE '!' OR CONCAT_WS(' ', u.name, u.prenom) LIKE ? ESCAPE '!' OR u.email LIKE ? ESCAPE '!')",
            'u.id',
            3,
        ],
        'services' => [
            "s.*, CONCAT_WS(' ', u.prenom, u.name) AS provider_name, u.is_banned AS provider_banned",
            'FROM services s JOIN users u ON u.id = s.user_id',
            " WHERE (s.title LIKE ? ESCAPE '!' OR s.category LIKE ? ESCAPE '!' OR CONCAT_WS(' ', u.prenom, u.name) LIKE ? ESCAPE '!')",
            's.id',
            3,
        ],
        'bookings' => [
            "b.id, b.service_id, b.client_id, b.provider_id, b.booking_date, b.status, b.created_at, s.title AS service_title,
             CONCAT_WS(' ', c.prenom, c.name) AS client_name, c.email AS client_email,
             CONCAT_WS(' ', p.prenom, p.name) AS provider_name, p.email AS provider_email",
            'FROM bookings b JOIN services s ON s.id = b.service_id JOIN users c ON c.id = b.client_id JOIN users p ON p.id = b.provider_id',
            '',
            'b.id',
            0,
        ],
        'reviews' => [
            "r.*, s.title AS service_title, CONCAT_WS(' ', c.prenom, c.name) AS client_name,
             CONCAT_WS(' ', p.prenom, p.name) AS provider_name",
            'FROM reviews r JOIN services s ON s.id = r.service_id JOIN users c ON c.id = r.client_id JOIN users p ON p.id = r.provider_id',
            '',
            'r.id',
            0,
        ],
    ];

    public function totals(): array
    {
        return $this->one(
            'SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM services) AS services,
                    (SELECT COUNT(*) FROM bookings) AS bookings, (SELECT COUNT(*) FROM reviews) AS reviews'
        );
    }

    public function records(string $type, ?string $search, Page $page): array
    {
        [$fields, $table, $filter, $id, $parameters] = self::TABLES[$type];
        $from = $table . ($search === null ? '' : $filter);
        $values = array_fill(0, $search === null ? 0 : $parameters, $search);
        $items = $this->run("SELECT {$fields} {$from} ORDER BY {$id} DESC" . $page->limit(), $values)->fetchAll();
        $total = $this->run("SELECT COUNT(*) {$from}", $values)->fetchColumn();
        return $page->result($items, (int) $total);
    }

    public function record(string $type, int $recordId): ?array
    {
        [$fields, $table, , $id] = self::TABLES[$type];
        return $this->one("SELECT {$fields} {$table} WHERE {$id} = ?", [$recordId]);
    }

    public function setBan(int $id, bool $banned): void
    {
        $this->run(
            "UPDATE users SET is_banned = ?, session_version = session_version + 1
             WHERE id = ? AND role <> 'admin' AND is_banned <> ?",
            [(int) $banned, $id, (int) $banned]
        );
    }
}
