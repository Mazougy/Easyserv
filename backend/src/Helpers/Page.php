<?php

declare(strict_types=1);

namespace EasyServ\Helpers;

final class Page
{
    public function __construct(
        public readonly int $number,
        public readonly int $size,
    ) {}

    public static function from(array $query, int $defaultSize = 12): self
    {
        return new self(
            Validate::integer($query['page'] ?? 1, 'Page', 1, 1_000_000),
            Validate::integer($query['per_page'] ?? $defaultSize, 'Page size', 1, 50)
        );
    }

    public function limit(): string
    {
        return ' LIMIT ' . $this->size . ' OFFSET ' . (($this->number - 1) * $this->size);
    }

    public function result(array $items, int $total): array
    {
        return [
            'items' => $items,
            'page' => $this->number,
            'per_page' => $this->size,
            'total' => $total,
        ];
    }
}
