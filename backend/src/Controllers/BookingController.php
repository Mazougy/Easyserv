<?php

declare(strict_types=1);

namespace EasyServ\Controllers;

use EasyServ\Config\Database;
use EasyServ\Helpers\ApiException;
use EasyServ\Helpers\Page;
use EasyServ\Helpers\Request;
use EasyServ\Helpers\Response;
use EasyServ\Helpers\Validate;
use EasyServ\Middleware\Auth;
use EasyServ\Models\Bookings;
use EasyServ\Models\Reviews;
use EasyServ\Models\Services;

final class BookingController
{
    private const TRANSITIONS = ['pending' => ['accepted', 'rejected'], 'accepted' => ['completed']];

    public function __construct(
        private readonly Bookings $bookings,
        private readonly Services $services,
        private readonly Reviews $reviews,
        private readonly Auth $auth,
    ) {}

    public function list(Request $request): void
    {
        $user = $this->auth->user('client', 'provider');
        $view = $request->query['view'] ?? 'sent';
        if ($view !== 'sent' && $view !== 'received') {
            throw new ApiException(422, 'Choose sent or received bookings.');
        }
        if ($view === 'received' && $user['role'] !== 'provider') {
            throw new ApiException(403, 'Only providers receive booking requests.');
        }
        $result = $this->bookings->list((int) $user['id'], $view, Page::from($request->query));
        Response::success($result + ['today' => date('Y-m-d')]);
    }

    public function detail(Request $request, string $bookingId): void
    {
        $userId = (int) $this->auth->user('client', 'provider')['id'];
        $booking = $this->bookings->find(Validate::id($bookingId));
        if ($booking === null || !in_array($userId, [(int) $booking['client_id'], (int) $booking['provider_id']], true)) {
            throw new ApiException(404, 'This booking is unavailable.');
        }
        Response::success($booking + ['today' => date('Y-m-d')]);
    }

    public function create(Request $request): void
    {
        $client = (int) $this->auth->user('client', 'provider')['id'];
        $body = $request->json();
        $id = Validate::id($body['service_id'] ?? null, 'Service');
        $date = Validate::date($body, 'booking_date');
        $bookingDate = $date->format('Y-m-d');
        if ($bookingDate < date('Y-m-d')) {
            throw new ApiException(422, 'Choose today or a future date.');
        }

        $bookingId = Database::transaction(function () use ($client, $id, $date, $bookingDate): int {
            $service = $this->services->lock($id);
            if ($service === null || $service['deleted_at'] !== null || (bool) $service['is_banned'] || $service['role'] !== 'provider') {
                throw new ApiException(404, 'This service is unavailable.');
            }
            $provider = (int) $service['user_id'];
            if ($provider === $client) {
                throw new ApiException(403, 'You cannot book your own service.');
            }
            if (!$this->services->isAvailable($id, $date->format('l'))) {
                throw new ApiException(422, 'The provider is unavailable on that weekday.');
            }
            if ($this->bookings->exists($id, $client, $bookingDate)) {
                throw new ApiException(409, 'You already requested this service for that date.');
            }
            return $this->bookings->create($id, $client, $provider, $bookingDate);
        });
        Response::success($this->bookings->find($bookingId), 'Booking request sent.', 201);
    }

    public function status(Request $request, string $bookingId): void
    {
        $provider = (int) $this->auth->user('provider')['id'];
        $id = Validate::id($bookingId);
        $status = $request->json()['status'] ?? null;
        if (!in_array($status, ['accepted', 'rejected', 'completed'], true)) {
            throw new ApiException(422, 'Choose accepted, rejected, or completed.');
        }

        Database::transaction(function () use ($id, $provider, $status): void {
            $booking = $this->bookings->lock($id);
            if ($booking === null || (int) $booking['provider_id'] !== $provider) {
                throw new ApiException(404, 'This booking is unavailable.');
            }
            $current = $booking['status'];
            if ($current === $status) {
                return;
            }
            if (!in_array($status, self::TRANSITIONS[$current] ?? [], true)) {
                throw new ApiException(409, 'This booking cannot move to that status.');
            }
            if ($status === 'completed' && $booking['booking_date'] > date('Y-m-d')) {
                throw new ApiException(422, 'You can mark the booking complete on or after its booking date.');
            }
            $this->bookings->changeStatus($id, $status);
        });
        Response::success($this->bookings->find($id), 'Booking status updated.');
    }

    public function review(Request $request, string $bookingId): void
    {
        $client = (int) $this->auth->user('client', 'provider')['id'];
        $booking = $this->bookings->find(Validate::id($bookingId));
        if ($booking === null || (int) $booking['client_id'] !== $client) {
            throw new ApiException(404, 'This booking is unavailable.');
        }
        if ($booking['status'] !== 'completed') {
            throw new ApiException(409, 'You can review a booking after the provider marks it complete.');
        }
        if ($booking['review_id'] !== null) {
            throw new ApiException(409, 'This booking already has a review.');
        }
        $body = $request->json();
        $rating = Validate::integer($body['rating'] ?? null, 'Rating', 1, 5);
        $comment = Validate::text($body, 'comment', 'Comment', 2000, true);
        Response::success(['id' => $this->reviews->create($booking, $rating, $comment)], 'Review submitted.', 201);
    }

    public function notifications(): void
    {
        $id = (int) $this->auth->user('client', 'provider')['id'];
        Response::success($this->bookings->notifications($id));
    }

    public function acknowledge(Request $request, string $bookingId): void
    {
        $id = (int) $this->auth->user('client', 'provider')['id'];
        $status = $request->json()['status'] ?? null;
        if (!in_array($status, ['pending', 'accepted', 'rejected', 'completed'], true)) {
            throw new ApiException(422, 'Choose a valid booking status.');
        }
        $bookingId = Validate::id($bookingId);
        $booking = $this->bookings->find($bookingId);
        $ownerKey = $status === 'pending' ? 'provider_id' : 'client_id';
        if ($booking === null || (int) $booking[$ownerKey] !== $id) {
            throw new ApiException(404, 'This booking update is unavailable.');
        }
        $this->bookings->acknowledge($bookingId, $id, $status);
        Response::success(message: 'Booking update read.');
    }
}
