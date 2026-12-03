<?php

declare(strict_types=1);

namespace EasyServ\Models;

use EasyServ\Helpers\Page;

final class Services extends Repository
{
    private const FROM = ' FROM services s JOIN users u ON u.id = s.user_id';
    private const PUBLISHED = "s.deleted_at IS NULL AND u.is_banned = 0 AND u.role = 'provider'";
    private const SUMMARY = "SELECT s.id, s.user_id, s.title, s.category, s.price, s.city, s.image_path,
        s.created_at, CONCAT_WS(' ', u.prenom, u.name) AS provider_name, u.profile_image AS provider_image";
    private const DETAILS = "SELECT s.*, CONCAT_WS(' ', u.prenom, u.name) AS provider_name,
        u.profile_image AS provider_image, u.city AS provider_city, u.bio AS provider_bio";

    public function browse(array $criteria, Page $page): array
    {
        $where = [self::PUBLISHED];
        $values = [];
        foreach (['title' => "s.title LIKE ? ESCAPE '!'", 'provider' => "CONCAT_WS(' ', u.prenom, u.name) LIKE ? ESCAPE '!'",
            'city' => 's.city = ?', 'min_price' => 's.price >= ?', 'max_price' => 's.price <= ?', 'provider_id' => 's.user_id = ?'] as $key => $condition) {
            if ($criteria[$key] !== null) {
                $where[] = $condition;
                $values[] = $criteria[$key];
            }
        }
        if ($criteria['categories'] !== []) {
            $where[] = 's.category IN (' . implode(', ', array_fill(0, count($criteria['categories']), '?')) . ')';
            array_push($values, ...$criteria['categories']);
        }

        return $this->list(self::FROM . ' WHERE ' . implode(' AND ', $where), $values, $page);
    }

    public function owned(int $owner, Page $page): array
    {
        return $this->list(self::FROM . ' WHERE s.user_id = ? AND s.deleted_at IS NULL', [$owner], $page);
    }

    public function publicItem(int $id): ?array
    {
        return $this->one(self::DETAILS . self::FROM . ' WHERE s.id = ? AND ' . self::PUBLISHED, [$id]);
    }

    public function ownerItem(int $id): ?array
    {
        return $this->one(self::DETAILS . self::FROM . ' WHERE s.id = ? AND s.deleted_at IS NULL', [$id]);
    }

    public function lock(int $id): ?array
    {
        return $this->one(
            'SELECT s.id, s.user_id, s.deleted_at, s.image_path, u.is_banned, u.role' . self::FROM . ' WHERE s.id = ? FOR UPDATE OF s',
            [$id]
        );
    }

    public function create(int $owner, array $fields): int
    {
        $this->run(
            'INSERT INTO services (user_id, title, description, category, price, city, location_1, location_2,
                contact_phone, whatsapp_url, facebook_url, instagram_url)
             VALUES (:user_id, :title, :description, :category, :price, :city, :location_1, :location_2,
                :contact_phone, :whatsapp_url, :facebook_url, :instagram_url)',
            $fields + ['user_id' => $owner]
        );
        return (int) $this->db->lastInsertId();
    }

    public function update(int $id, array $fields): void
    {
        $this->run(
            'UPDATE services SET title = :title, description = :description, category = :category,
                 price = :price, city = :city, location_1 = :location_1, location_2 = :location_2,
                 contact_phone = :contact_phone, whatsapp_url = :whatsapp_url, facebook_url = :facebook_url,
                 instagram_url = :instagram_url WHERE id = :id',
            $fields + ['id' => $id]
        );
    }

    public function hide(int $id): bool
    {
        return $this->run(
            'UPDATE services SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL',
            [$id]
        )->rowCount() === 1;
    }

    public function images(int $id): array
    {
        return $this->run(
            'SELECT id, image_path FROM service_images WHERE service_id = ? ORDER BY id',
            [$id]
        )->fetchAll();
    }

    public function addImage(int $id, string $path): void
    {
        $this->run('INSERT INTO service_images (service_id, image_path) VALUES (?, ?)', [$id, $path]);
    }

    public function removeImage(int $id, int $imageId): void
    {
        $this->run('DELETE FROM service_images WHERE service_id = ? AND id = ?', [$id, $imageId]);
    }

    public function setCover(int $id, ?string $path): void
    {
        $this->run('UPDATE services SET image_path = ? WHERE id = ?', [$path, $id]);
    }

    public function publicImage(string $path): bool
    {
        return $this->one(
            'SELECT s.id' . self::FROM . ' WHERE ' . self::PUBLISHED . '
             AND (s.image_path = ? OR EXISTS (SELECT 1 FROM service_images si WHERE si.service_id = s.id AND si.image_path = ?))
             LIMIT 1',
            [$path, $path]
        ) !== null;
    }

    public function availability(int $id): array
    {
        return $this->run(
            'SELECT id, day_name, start_time, end_time FROM service_availability
             WHERE service_id = ? ORDER BY day_name, start_time',
            [$id]
        )->fetchAll();
    }

    public function replaceAvailability(int $id, array $schedule): void
    {
        $this->run('DELETE FROM service_availability WHERE service_id = ?', [$id]);
        foreach ($schedule as $range) {
            $this->run(
                'INSERT INTO service_availability (service_id, day_name, start_time, end_time) VALUES (?, ?, ?, ?)',
                [$id, $range['day_name'], $range['start_time'], $range['end_time']]
            );
        }
    }

    public function isAvailable(int $id, string $day): bool
    {
        return $this->one('SELECT id FROM service_availability WHERE service_id = ? AND day_name = ? LIMIT 1', [$id, $day]) !== null;
    }

    public function catalog(): array
    {
        return [
            'available_categories' => $this->run('SELECT DISTINCT s.category' . self::FROM . ' WHERE ' . self::PUBLISHED . ' ORDER BY s.category')->fetchAll(\PDO::FETCH_COLUMN),
            'cities' => $this->run('SELECT DISTINCT s.city' . self::FROM . ' WHERE ' . self::PUBLISHED . ' ORDER BY s.city')->fetchAll(\PDO::FETCH_COLUMN),
        ];
    }

    private function list(string $from, array $values, Page $page): array
    {
        $items = $this->run(self::SUMMARY . $from . ' ORDER BY s.id DESC' . $page->limit(), $values)->fetchAll();
        $total = $this->run('SELECT COUNT(*)' . $from, $values)->fetchColumn();
        return $page->result($items, (int) $total);
    }
}
