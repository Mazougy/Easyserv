<?php

declare(strict_types=1);

namespace EasyServ\Controllers;

use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Request;
use EasyServ\Models\Services;
use EasyServ\Models\Users;
use EasyServ\Services\Uploads;

final class UploadController
{
    public function __construct(private readonly Users $users, private readonly Services $services) {}

    public function show(Request $request, string $path): void
    {
        if (!Uploads::validPath($path)) {
            throw new ApiException(404, 'This image is unavailable.');
        }

        $visible = str_starts_with($path, 'profiles/')
            ? $this->users->photoIsCurrent($path)
            : $this->services->publicImage($path);
        if (!$visible) {
            throw new ApiException(404, 'This image is unavailable.');
        }

        Uploads::send($path, $request->method === 'HEAD');
    }
}
