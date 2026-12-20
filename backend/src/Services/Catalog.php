<?php

declare(strict_types=1);

namespace EasyServ\Services;

use EasyServ\Helpers\ApiException;

final class Catalog
{
    public const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    public const CATEGORIES = [
        'Home Repair', 'Education', 'Cleaning', 'Transportation', 'Beauty', 'Mechanical Repair',
        'Plumbing', 'Electricity', 'House Cleaning', 'Moving Service', 'Painting', 'Carpentry',
        'Air Conditioning', 'Computer Repair', 'Phone Repair', 'Graphic Design', 'Web Development',
        'Photography', 'Private Lessons', 'Translation', 'Event Decoration', 'Delivery Service',
        'Handyman', 'Beauty Care', 'Gardening',
    ];
    public const GOVERNORATES = [
        'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
        'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Médenine', 'Monastir', 'Nabeul',
        'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
    ];
    public const CITIES = ['Monastir Centre', 'Skanes', 'Ksar Hellal', 'Moknine', 'Sahline', 'Jemmal', 'Sousse', 'Tunis'];

    private const GROUPS = [
        'Home Repair' => ['Plumbing', 'Electricity', 'Painting', 'Carpentry', 'Air Conditioning', 'Handyman'],
        'Education' => ['Private Lessons'],
        'Cleaning' => ['House Cleaning'],
        'Transportation' => ['Moving Service', 'Delivery Service'],
        'Beauty' => ['Beauty Care'],
    ];

    public static function relatedCategories(string $category): array
    {
        foreach (self::GROUPS as $group => $specialties) {
            if (strcasecmp($category, $group) === 0) {
                return [$group, ...$specialties];
            }
        }
        return [$category];
    }

    public static function availability(mixed $value): array
    {
        if (!is_array($value) || !array_is_list($value) || count($value) > 28) {
            throw new ApiException(422, 'Provide up to 28 weekly availability ranges.');
        }

        $ranges = [];
        foreach ($value as $range) {
            $day = $range['day_name'] ?? null;
            $start = $range['start_time'] ?? null;
            $end = $range['end_time'] ?? null;
            if (!in_array($day, self::DAYS, true) || !self::isTime($start) || !self::isTime($end) || $start >= $end) {
                throw new ApiException(422, 'Each availability range needs a weekday and an end time after its start time.');
            }

            foreach ($ranges as $existing) {
                if ($existing['day_name'] === $day && $start < $existing['end_time'] && $end > $existing['start_time']) {
                    throw new ApiException(422, 'Availability ranges on the same day cannot overlap.');
                }
            }
            $ranges[] = ['day_name' => $day, 'start_time' => $start, 'end_time' => $end];
        }
        return $ranges;
    }

    private static function isTime(mixed $value): bool
    {
        return is_string($value) && preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D', $value) === 1;
    }
}
