<?php

declare(strict_types=1);

namespace EasyServ\Models;

use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Page;
use PDOException;

final class Reviews extends Repository
{
    private const VALID = " FROM reviews r JOIN bookings b ON b.id = r.booking_id
        WHERE b.status = 'completed' AND r.deleted_at IS NULL";

    public function forService(int $id, Page $page): array
    {
        $where = " FROM reviews r JOIN bookings b ON b.id = r.booking_id JOIN users c ON c.id = r.client_id
            WHERE r.service_id = ? AND b.status = 'completed' AND r.deleted_at IS NULL";
        $items = $this->run(
            "SELECT r.id, r.rating, r.comment, r.created_at, CONCAT_WS(' ', c.prenom, c.name) AS reviewer" .
            $where . ' ORDER BY r.id DESC' . $page->limit(),
            [$id]
        )->fetchAll();
        $total = $this->run('SELECT COUNT(*)' . $where, [$id])->fetchColumn();
        return $page->result($items, (int) $total);
    }

    public function reputation(int $id): array
    {
        return $this->rating('r.provider_id', $id);
    }

    public function serviceRating(int $id): array
    {
        return $this->rating('r.service_id', $id);
    }

    public function create(array $booking, int $rating, string $comment): int
    {
        try {
            $this->run(
                'INSERT INTO reviews (booking_id, service_id, client_id, provider_id, rating, comment) VALUES (?, ?, ?, ?, ?, ?)',
                [$booking['id'], $booking['service_id'], $booking['client_id'], $booking['provider_id'], $rating, $comment]
            );
        } catch (PDOException $error) {
            if (($error->errorInfo[1] ?? null) === 1062) {
                throw new ApiException(409, 'This booking already has a review.');
            }
            throw $error;
        }
        return (int) $this->db->lastInsertId();
    }

    public function hide(int $id): bool
    {
        return $this->run(
            'UPDATE reviews SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL',
            [$id]
        )->rowCount() === 1;
    }

    private function rating(string $column, int $id): array
    {
        $record = $this->one('SELECT ROUND(AVG(r.rating), 2) AS average, COUNT(*) AS count' . self::VALID . " AND {$column} = ?", [$id]);
        return [
            'average' => $record['average'] === null ? null : (float) $record['average'],
            'count' => (int) $record['count'],
        ];
    }
}
