<?php

declare(strict_types=1);

namespace EasyServ\Helpers;

use DateTimeImmutable;
use EasyServ\Services\Catalog;

final class Validate
{
    public static function text(array $input, string $key, string $label, int $max, bool $required = false): ?string
    {
        $value = $input[$key] ?? null;
        if ($value !== null && !is_string($value)) {
            throw new ApiException(422, "{$label} must be text.");
        }
        $value = trim($value ?? '');
        if ($value === '') {
            if ($required) {
                throw new ApiException(422, "{$label} is required.");
            }
            return null;
        }
        if (mb_strlen($value) > $max || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', $value)) {
            throw new ApiException(422, "{$label} must contain up to {$max} characters.");
        }
        return $value;
    }

    public static function personName(array $input, string $key, string $label): string
    {
        $value = (string) self::text($input, $key, $label, 50, true);
        if (mb_strlen($value) < 2 || !preg_match("/^\p{L}[\p{L}\p{M} '.-]*$/u", $value)) {
            throw new ApiException(422, "{$label} must contain at least 2 letters, with no digits or symbols.");
        }
        return $value;
    }

    public static function tunisianPhone(array $input, string $key = 'phone', string $label = 'Phone'): string
    {
        $value = (string) self::text($input, $key, $label, 30, true);
        $digits = preg_replace('/\D/', '', $value);
        if (preg_match('/^(?:00)?216(\d{8})$/', $digits, $match)) {
            $digits = $match[1];
        }
        if (!preg_match('/^[2-579]\d{7}$/D', $digits) || !preg_match('/^(?:(?:\+|00)?216)?[\d ().-]+$/D', $value)) {
            throw new ApiException(422, "{$label} must be a Tunisian number: 8 digits starting with 2, 3, 4, 5, 7 or 9, with an optional +216.");
        }
        return sprintf('+216 %s %s %s', substr($digits, 0, 2), substr($digits, 2, 3), substr($digits, 5, 3));
    }

    public static function governorate(array $input, string $key = 'city', string $label = 'City'): string
    {
        $value = (string) self::text($input, $key, $label, 100, true);
        if (!in_array($value, Catalog::GOVERNORATES, true)) {
            throw new ApiException(422, "Choose a {$label} from the list of Tunisian governorates.");
        }
        return $value;
    }

    public static function email(array $input): string
    {
        $email = strtolower(self::text($input, 'email', 'Email', 254, true));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !str_contains(substr($email, (int) strrpos($email, '@') + 1), '.')) {
            throw new ApiException(422, 'Enter a valid email address.');
        }
        return $email;
    }

    public static function password(array $input): string
    {
        $password = $input['password'] ?? null;
        if (!is_string($password) || strlen($password) < 8 || strlen($password) > 72 || str_contains($password, "\0")) {
            throw new ApiException(422, 'Use a password between 8 and 72 bytes.');
        }
        return $password;
    }

    public static function phone(array $input, string $key = 'phone'): ?string
    {
        $phone = self::text($input, $key, 'Phone', 30);
        if ($phone !== null && (!preg_match('/^\+?[\d ().-]+$/D', $phone) || strlen(preg_replace('/\D/', '', $phone)) < 6)) {
            throw new ApiException(422, 'Enter a valid phone number.');
        }
        return $phone;
    }

    public static function url(array $input, string $key, string $label): ?string
    {
        $url = self::text($input, $key, $label, 400);
        if ($url !== null && (!filter_var($url, FILTER_VALIDATE_URL) || !in_array(strtolower(parse_url($url, PHP_URL_SCHEME) ?? ''), ['http', 'https'], true))) {
            throw new ApiException(422, "{$label} must be an http or https address.");
        }
        return $url;
    }

    public static function price(array $input, string $key, string $label): ?string
    {
        $value = $input[$key] ?? null;
        if ($value === null || $value === '') {
            return null;
        }
        if ((!is_string($value) && !is_int($value) && !is_float($value)) || !preg_match('/^\d{1,8}(?:\.\d{1,2})?$/D', (string) $value)) {
            throw new ApiException(422, "{$label} must be a positive amount or zero, with up to two decimal places.");
        }
        return (string) $value;
    }

    public static function id(mixed $id, string $label = 'ID'): int
    {
        return self::integer($id, $label, 1, 4_294_967_295);
    }

    public static function integer(mixed $input, string $label, int $min, int $max): int
    {
        if ((!is_int($input) && !is_string($input)) || !preg_match('/^\d+$/D', (string) $input)
            || (int) $input < $min || (int) $input > $max
        ) {
            throw new ApiException(422, "{$label} must be a whole number between {$min} and {$max}.");
        }
        return (int) $input;
    }

    public static function boolean(array $input, string $key, string $label): bool
    {
        if (!isset($input[$key]) || !is_bool($input[$key])) {
            throw new ApiException(422, "{$label} must be true or false.");
        }
        return $input[$key];
    }

    public static function date(array $input, string $key): DateTimeImmutable
    {
        $value = $input[$key] ?? null;
        $date = is_string($value) && preg_match('/^[1-9]\d{3}-\d{2}-\d{2}$/D', $value)
            ? DateTimeImmutable::createFromFormat('!Y-m-d', $value)
            : false;
        if ($date === false || $date->format('Y-m-d') !== $value) {
            throw new ApiException(422, 'Choose a valid booking date.');
        }
        return $date;
    }

    public static function contains(string $value): string
    {
        return '%' . strtr($value, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
    }
}
