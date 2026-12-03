<?php

declare(strict_types=1);

use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Request;
use EasyServ\Helpers\Response;
use EasyServ\Middleware\Cors;
use EasyServ\Routes;

try {
    require dirname(__DIR__, 2) . '/src/bootstrap.php';
} catch (Throwable $error) {
    error_log('EasyServ bootstrap failed (' . get_class($error) . ')');
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo '{"success":false,"message":"EasyServ could not start.","data":null}';
    return;
}

try {
    Cors::apply();
    $request = Request::fromGlobals();
    if ($request->method === 'OPTIONS') {
        http_response_code(204);
        return;
    }
    Routes::build()->dispatch($request);
} catch (ApiException $error) {
    Response::error($error);
} catch (Throwable $error) {
    error_log(sprintf('EasyServ API failure: %s at %s:%d', get_class($error), basename($error->getFile()), $error->getLine()));
    Response::error(new ApiException(500, 'EasyServ could not complete this request. Please try again.'));
}
