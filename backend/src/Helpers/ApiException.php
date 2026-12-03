<?php

declare(strict_types=1);

namespace EasyServ\Helpers;

use RuntimeException;

final class ApiException extends RuntimeException
{
    public function __construct(
        public readonly int $status,
        string $message,
        public readonly ?string $errorCode = null,
        public readonly array $headers = [],
    ) {
        parent::__construct($message);
    }
}
