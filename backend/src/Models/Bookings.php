<?php

declare(strict_types=1);

namespace EasyServ\Models;

use EasyServ\Helpers\Page;

final class Bookings extends Repository
{
    private const DETAILS = "SELECT b.id, b.service_id, b.client_id, b.provider_id, b.booking_date, b.status, b.created_at,
        s.title AS service_title, s.category, s.city, s.price, s.deleted_at AS service_deleted_at,
        c.is_banned AS client_banned, p.is_banned AS provider_banned,
        CONCAT_WS(' ', c.prenom, c.name) AS client_name, CONCAT_WS(' ', p.prenom, p.name) AS provider_name,
        r.id AS review_id, r.deleted_at AS review_deleted_at
        FROM bookings b JOIN services s ON s.id = b.service_id
        JOIN users c ON c.id = b.client_id JOIN users p ON p.id = b.provider_id
        LEFT JOIN reviews r ON r.booking_id = b.id";

    public function list(int $userId, string $view, Page $page): array
    {
        $where = $view === 'received' ? ' WHERE b.provider_id = ?' : ' WHERE b.client_id = ?';
        $items = $this->run(self::DETAILS . $where . ' ORDER BY b.id DESC' . $page->limit(), [$userId])->fetchAll();
        $total = $this->run('SELECT COUNT(*) FROM bookings b' . $where, [$userId])->fetchColumn();
        return $page->result($items, (int) $total);
    }

    public function find(int $id): ?array
    {
        return $this->one(self::DETAILS . ' WHERE b.id = ?', [$id]);
    }

    public function lock(int $id): ?array
    {
        return $this->one('SELECT id, service_id, client_id, provider_id, booking_date, status FROM bookings WHERE id = ? FOR UPDATE', [$id]);
    }

    public function exists(int $service, int $client, string $date): bool
    {
        return $this->one(
            "SELECT id FROM bookings WHERE service_id = ? AND client_id = ? AND booking_date = ? AND status <> 'rejected' LIMIT 1",
            [$service, $client, $date]
        ) !== null;
    }

    public function create(int $service, int $client, int $provider, string $date): int
    {
        $this->run(
            'INSERT INTO bookings (service_id, client_id, provider_id, booking_date) VALUES (?, ?, ?, ?)',
            [$service, $client, $provider, $date]
        );
        return (int) $this->db->lastInsertId();
    }

    public function changeStatus(int $id, string $status): void
    {
        $this->run(
            'UPDATE bookings SET status = ?, provider_notified = 1, client_notified = 0 WHERE id = ?',
            [$status, $id]
        );
    }

    public function notifications(int $id): array
    {
        return $this->run(
            "SELECT b.id, b.booking_date, b.status, s.title AS service_title,
                    IF(b.provider_id = ?, 'received', 'sent') AS view,
                    CONCAT_WS(' ', c.prenom, c.name) AS client_name,
                    CONCAT_WS(' ', p.prenom, p.name) AS provider_name
             FROM bookings b JOIN services s ON s.id = b.service_id
             JOIN users c ON c.id = b.client_id JOIN users p ON p.id = b.provider_id
             WHERE (b.provider_id = ? AND b.provider_notified = 0 AND b.status = 'pending')
                OR (b.client_id = ? AND b.client_notified = 0 AND b.status <> 'pending')
             ORDER BY b.id DESC LIMIT 5",
            [$id, $id, $id]
        )->fetchAll();
    }

    public function acknowledge(int $bookingId, int $userId, string $status): void
    {
        if ($status === 'pending') {
            $this->run('UPDATE bookings SET provider_notified = 1 WHERE id = ? AND provider_id = ? AND status = ?', [$bookingId, $userId, $status]);
            return;
        }
        $this->run('UPDATE bookings SET client_notified = 1 WHERE id = ? AND client_id = ? AND status = ?', [$bookingId, $userId, $status]);
    }
}
