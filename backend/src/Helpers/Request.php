<?php

declare(strict_types=1);

namespace EasyServ\Helpers;

use JsonException;
use RequestParseBodyException;

final class Request
{
    private array $fields = [];
    private array $files = [];
    private bool $parsedForm = false;

    public function __construct(
        public readonly string $method,
        public readonly string $path,
        public readonly array $query,
        private readonly string $contentType,
    ) {}

    public static function fromGlobals(): self
    {
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        return new self(
            $_SERVER['REQUEST_METHOD'] ?? 'GET',
            rtrim(is_string($path) ? $path : '/', '/') ?: '/',
            $_GET,
            strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]))
        );
    }

    public function json(): array
    {
        if ($this->contentType !== 'application/json') {
            throw new ApiException(415, 'Send the request as application/json.');
        }

        $maxBytes = 100_000;
        $raw = file_get_contents('php://input', length: $maxBytes + 1);
        if (strlen($raw) > $maxBytes) {
            throw new ApiException(413, 'The request is too large.');
        }
        return self::decodeObject($raw);
    }

    public function payload(): array
    {
        if ($this->contentType !== 'multipart/form-data') {
            return $this->json();
        }

        $this->parseForm();
        $payload = $this->fields['payload'] ?? null;
        if (!is_string($payload) || strlen($payload) > 100_000) {
            throw new ApiException(422, 'Provide the service fields as a JSON object in payload.');
        }
        return self::decodeObject($payload);
    }

    public function file(string $key): ?array
    {
        if ($this->contentType !== 'multipart/form-data') {
            throw new ApiException(415, 'Send the image as multipart/form-data.');
        }
        $this->parseForm();
        $file = $this->files[$key] ?? null;
        if ($file !== null && !is_int($file['error'] ?? null)) {
            throw new ApiException(422, 'Upload a single profile photo.');
        }
        return $file;
    }

    public function files(string $key): array
    {
        if ($this->contentType !== 'multipart/form-data') {
            return [];
        }
        $this->parseForm();
        $input = $this->files[$key] ?? null;
        if ($input === null) {
            return [];
        }

        if (!is_array($input['error'] ?? null)) {
            throw new ApiException(422, 'Send service photos in the images array.');
        }

        $files = [];
        foreach ($input['error'] as $index => $error) {
            if (!is_int($error)) {
                throw new ApiException(422, 'Invalid service photo upload.');
            }
            if ($error !== UPLOAD_ERR_NO_FILE) {
                $files[] = ['error' => $error, 'tmp_name' => $input['tmp_name'][$index] ?? ''];
            }
        }
        return $files;
    }

    private function parseForm(): void
    {
        if ($this->parsedForm) {
            return;
        }
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 26 * 1024 * 1024) {
            throw new ApiException(413, 'The upload is too large.');
        }

        try {
            [$this->fields, $this->files] = $this->method === 'POST'
                ? [$_POST, $_FILES]
                : request_parse_body();
        } catch (RequestParseBodyException) {
            throw new ApiException(422, 'The multipart upload could not be read.');
        }
        $this->parsedForm = true;
    }

    private static function decodeObject(string $raw): array
    {
        try {
            $data = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            throw new ApiException(400, 'The request contains invalid JSON.');
        }
        if (!is_array($data) || !str_starts_with(ltrim($raw), '{')) {
            throw new ApiException(400, 'Send a JSON object.');
        }
        return $data;
    }
}
