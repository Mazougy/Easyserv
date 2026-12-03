<?php

declare(strict_types=1);

namespace EasyServ\Helpers;

final class Router
{
    private array $routes = [];

    public function add(string $method, string $path, callable $action): void
    {
        $this->routes[] = [$method, '#^' . $path . '$#D', $action];
    }

    public function dispatch(Request $request): void
    {
        $allowed = [];
        foreach ($this->routes as [$method, $pattern, $action]) {
            if (!preg_match($pattern, $request->path, $matches)) {
                continue;
            }
            if ($request->method === $method || ($request->method === 'HEAD' && $method === 'GET')) {
                $action($request, ...array_slice($matches, 1));
                return;
            }
            $allowed[] = $method;
        }

        if ($allowed !== []) {
            if (in_array('GET', $allowed, true)) {
                $allowed[] = 'HEAD';
            }
            $allowed[] = 'OPTIONS';
            throw new ApiException(405, 'This method is not allowed.', headers: ['Allow' => implode(', ', $allowed)]);
        }
        throw new ApiException(404, 'This endpoint was not found.');
    }
}
