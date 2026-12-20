<?php

declare(strict_types=1);

namespace EasyServ\Services;

use EasyServ\Helpers\ApiException;
use RuntimeException;

final class Uploads
{
    private const MAX_BYTES = 4 * 1024 * 1024;
    private const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

    public static function store(?array $file, string $directory): string
    {
        $status = $file['error'] ?? UPLOAD_ERR_NO_FILE;
        if ($status === UPLOAD_ERR_INI_SIZE || $status === UPLOAD_ERR_FORM_SIZE) {
            throw new ApiException(413, 'Each photo must be 4 MB or smaller.');
        }
        if ($status !== UPLOAD_ERR_OK || !is_string($file['tmp_name']) || !is_uploaded_file($file['tmp_name'])) {
            throw new ApiException(422, 'Choose a photo and try uploading it again.');
        }

        $temporary = $file['tmp_name'];
        $size = filesize($temporary);
        if ($size === false || $size === 0 || $size > self::MAX_BYTES) {
            throw new ApiException(413, 'Each photo must be 4 MB or smaller.');
        }

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($temporary);
        $dimensions = @getimagesize($temporary);
        if (!isset(self::TYPES[$mime]) || $dimensions === false || $dimensions['mime'] !== $mime) {
            throw new ApiException(422, 'Use a valid JPG, PNG, or WebP photo.');
        }
        if ($dimensions[0] < 1 || $dimensions[1] < 1 || $dimensions[0] * $dimensions[1] > 32_000_000) {
            throw new ApiException(422, 'Photos must be 32 megapixels or smaller.');
        }

        $path = $directory . '/' . bin2hex(random_bytes(24)) . '.' . self::TYPES[$mime];
        $destination = self::diskPath($path);
        if (!move_uploaded_file($temporary, $destination)) {
            throw new RuntimeException('Could not save uploaded image');
        }
        return $path;
    }

    public static function remove(string $path): void
    {
        if (self::validPath($path) && is_file(self::diskPath($path)) && !@unlink(self::diskPath($path))) {
            error_log('EasyServ could not remove an unused upload.');
        }
    }

    public static function validPath(string $path): bool
    {
        return preg_match('#^(profiles|services)/[0-9a-f]{48}\.(jpg|png|webp)$#D', $path) === 1;
    }

    public static function send(string $path, bool $head): void
    {
        $file = self::diskPath($path);
        if (!is_file($file) || !is_readable($file)) {
            throw new ApiException(404, 'This image is unavailable.');
        }
        $extension = pathinfo($path, PATHINFO_EXTENSION);
        header('Content-Type: ' . array_search($extension, self::TYPES, true));
        header('Content-Length: ' . filesize($file));
        // File names are random, so browsers can safely keep a copy for a day instead of downloading it again.
        header('Cache-Control: public, max-age=86400');
        if (!$head) {
            readfile($file);
        }
    }

    private static function diskPath(string $path): string
    {
        return dirname(__DIR__, 2) . '/uploads/' . $path;
    }
}
