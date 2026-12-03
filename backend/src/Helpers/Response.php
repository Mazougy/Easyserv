<?php

declare(strict_types=1);

namespace EasyServ\Helpers;

final class Response
{
    public static function success(mixed $data = null, string $message = 'OK', int $status = 200): void
    {
        self::json(['success' => true, 'message' => $message, 'data' => $data], $status);
    }

    public static function error(ApiException $error): void
    {
        foreach ($error->headers as $name => $value) {
            header($name . ': ' . $value);
        }

        $body = ['success' => false, 'message' => $error->getMessage(), 'data' => null];
        if ($error->errorCode !== null) {
            $body['code'] = $error->errorCode;
        }
        self::json($body, $error->status);
    }

    private static function json(array $body, int $status): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }
}
