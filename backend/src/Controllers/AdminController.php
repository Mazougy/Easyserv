<?php

declare(strict_types=1);

namespace EasyServ\Controllers;

use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Page;
use EasyServ\Helpers\Request;
use EasyServ\Helpers\Response;
use EasyServ\Helpers\Validate;
use EasyServ\Middleware\Auth;
use EasyServ\Models\Admin;
use EasyServ\Models\Reviews;
use EasyServ\Models\Services;

final class AdminController
{
    public function __construct(
        private readonly Admin $admin,
        private readonly Services $services,
        private readonly Reviews $reviews,
        private readonly Auth $auth,
    ) {}

    public function dashboard(): void
    {
        $this->auth->user('admin');
        Response::success($this->admin->totals());
    }

    public function records(Request $request, string $type): void
    {
        $this->auth->user('admin');
        $search = in_array($type, ['users', 'services'], true) ? Validate::text($request->query, 'search', 'Search', 150) : null;
        Response::success($this->admin->records($type, $search === null ? null : Validate::contains($search), Page::from($request->query, 15)));
    }

    public function detail(Request $request, string $type, string $recordId): void
    {
        $this->auth->user('admin');
        Response::success($this->requireRecord($type, Validate::id($recordId)));
    }

    public function ban(Request $request, string $userId): void
    {
        $this->auth->user('admin');
        $id = Validate::id($userId);
        $user = $this->requireRecord('users', $id);
        if ($user['role'] === 'admin') {
            throw new ApiException(403, 'Administrator accounts cannot be banned here.');
        }
        $banned = Validate::boolean($request->json(), 'is_banned', 'Account ban');
        $this->admin->setBan($id, $banned);
        Response::success($this->admin->record('users', $id), $banned ? 'Account banned.' : 'Account unbanned.');
    }

    public function remove(Request $request, string $type, string $recordId): void
    {
        $this->auth->user('admin');
        $id = Validate::id($recordId);
        $this->requireRecord($type, $id);
        if ($type === 'services') {
            $this->services->hide($id);
            Response::success(message: 'Service removed from the marketplace.');
            return;
        }
        $this->reviews->hide($id);
        Response::success(message: 'Review removed from public ratings.');
    }

    private function requireRecord(string $type, int $id): array
    {
        $record = $this->admin->record($type, $id);
        if ($record === null) {
            throw new ApiException(404, 'This record was not found.');
        }
        return $record;
    }
}
