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
use EasyServ\Models\Reviews;
use EasyServ\Models\Services;
use EasyServ\Services\Catalog;
use EasyServ\Services\Uploads;
use Throwable;

final class ServiceController
{
    private const MAX_IMAGES = 6;

    public function __construct(
        private readonly Services $services,
        private readonly Reviews $reviews,
        private readonly Auth $auth,
    ) {}

    public function catalog(): void
    {
        $data = $this->services->catalog();
        Response::success($data + [
            'categories' => array_values(array_unique([...Catalog::CATEGORIES, ...$data['available_categories']])),
            'city_suggestions' => Catalog::CITIES,
            'governorates' => Catalog::GOVERNORATES,
        ]);
    }

    public function browse(Request $request): void
    {
        $query = $request->query;
        $min = Validate::price($query, 'min_price', 'Minimum price');
        $max = Validate::price($query, 'max_price', 'Maximum price');
        if ($min !== null && $max !== null && (float) $min > (float) $max) {
            throw new ApiException(422, 'Maximum price must be at least the minimum price.');
        }
        $title = Validate::text($query, 'title', 'Service title', 150);
        $provider = Validate::text($query, 'provider', 'Provider name', 100);
        $category = Validate::text($query, 'category', 'Category', 80);
        Response::success($this->services->browse([
            'title' => $title === null ? null : Validate::contains($title),
            'provider' => $provider === null ? null : Validate::contains($provider),
            'city' => Validate::text($query, 'city', 'City', 100),
            'categories' => $category === null ? [] : Catalog::relatedCategories($category),
            'min_price' => $min,
            'max_price' => $max,
            'provider_id' => isset($query['provider_id']) ? Validate::id($query['provider_id'], 'Provider') : null,
        ], Page::from($query)));
    }

    public function detail(Request $request, string $serviceId): void
    {
        $id = Validate::id($serviceId);
        $service = $this->services->publicItem($id);
        if ($service === null) {
            throw new ApiException(404, 'This service is unavailable.');
        }
        Response::success($this->withDetails($service) + [
            'today' => date('Y-m-d'),
            'reputation' => $this->reviews->reputation((int) $service['user_id']),
            'service_rating' => $this->reviews->serviceRating($id),
        ]);
    }

    public function serviceReviews(Request $request, string $serviceId): void
    {
        $id = Validate::id($serviceId);
        if ($this->services->publicItem($id) === null) {
            throw new ApiException(404, 'This service is unavailable.');
        }
        Response::success($this->reviews->forService($id, Page::from($request->query, 8)));
    }

    public function mine(Request $request): void
    {
        $owner = (int) $this->auth->user('provider')['id'];
        Response::success($this->services->owned($owner, Page::from($request->query)));
    }

    public function editDetails(Request $request, string $serviceId): void
    {
        $owner = (int) $this->auth->user('provider')['id'];
        $service = $this->requireOwned($this->services->ownerItem(Validate::id($serviceId)), $owner);
        Response::success($this->withDetails($service));
    }

    public function create(Request $request): void
    {
        $this->save($request, null);
    }

    public function update(Request $request, string $serviceId): void
    {
        $this->save($request, Validate::id($serviceId));
    }

    public function remove(Request $request, string $serviceId): void
    {
        $owner = (int) $this->auth->user('provider')['id'];
        $id = Validate::id($serviceId);
        Database::transaction(function () use ($id, $owner): void {
            $service = $this->services->lock($id);
            if ($service === null) {
                throw new ApiException(404, 'This service is unavailable.');
            }
            if ((int) $service['user_id'] !== $owner) {
                throw new ApiException(403, 'You can change only your own services.');
            }
            $this->services->hide($id);
        });
        Response::success(message: 'Service removed from the marketplace.');
    }

    private function save(Request $request, ?int $id): void
    {
        $owner = (int) $this->auth->user('provider')['id'];
        $fields = $request->payload();
        $serviceFields = self::serviceFields($fields);
        $schedule = Catalog::availability($fields['availability'] ?? []);
        $files = $request->files('images');
        $remove = $fields['remove_image_ids'] ?? [];
        if (!is_array($remove) || !array_is_list($remove) || count($remove) > self::MAX_IMAGES) {
            throw new ApiException(422, 'Provide a list of photos to remove.');
        }
        $removeIds = array_unique(array_map(fn(mixed $imageId): int => Validate::id($imageId, 'Photo'), $remove));
        if (count($files) > self::MAX_IMAGES) {
            throw new ApiException(422, 'A service can have up to six photos.');
        }

        $newPaths = [];
        try {
            [$savedId, $removedPaths] = Database::transaction(function () use ($id, $owner, $serviceFields, $schedule, $files, $removeIds, &$newPaths): array {
                $old = $id === null ? null : $this->requireOwned($this->services->lock($id), $owner);
                $existing = $id === null ? [] : array_column($this->services->images($id), 'image_path', 'id');
                if (array_diff($removeIds, array_keys($existing)) !== []) {
                    throw new ApiException(422, 'One of the selected photos does not belong to this service.');
                }
                $removed = array_intersect_key($existing, array_flip($removeIds));
                $retained = array_diff_key($existing, $removed);
                if (count($retained) + count($files) > self::MAX_IMAGES) {
                    throw new ApiException(422, 'A service can have up to six photos.');
                }

                foreach ($files as $file) {
                    $newPaths[] = Uploads::store($file, 'services');
                }
                $savedId = $id ?? $this->services->create($owner, $serviceFields);
                if ($id !== null) {
                    $this->services->update($savedId, $serviceFields);
                }
                foreach ($removeIds as $imageId) {
                    $this->services->removeImage($savedId, $imageId);
                }
                foreach ($newPaths as $path) {
                    $this->services->addImage($savedId, $path);
                }

                $paths = [...array_values($retained), ...$newPaths];
                $cover = $paths[0] ?? ($existing === [] ? ($old['image_path'] ?? null) : null);
                $this->services->setCover($savedId, $cover);
                $this->services->replaceAvailability($savedId, $schedule);
                return [$savedId, $removed];
            });
        } catch (Throwable $error) {
            foreach ($newPaths as $path) {
                Uploads::remove($path);
            }
            throw $error;
        }

        foreach ($removedPaths as $path) {
            Uploads::remove($path);
        }
        Response::success(
            $this->withDetails($this->services->ownerItem($savedId) ?? ['id' => $savedId]),
            $id === null ? 'Service published.' : 'Service updated.',
            $id === null ? 201 : 200
        );
    }

    private function withDetails(array $service): array
    {
        $id = (int) $service['id'];
        return $service + ['images' => $this->services->images($id), 'availability' => $this->services->availability($id)];
    }

    private function requireOwned(?array $service, int $owner): array
    {
        if ($service === null || $service['deleted_at'] !== null) {
            throw new ApiException(404, 'This service is unavailable.');
        }
        if ((int) $service['user_id'] !== $owner) {
            throw new ApiException(403, 'You can change only your own services.');
        }
        return $service;
    }

    private static function serviceFields(array $body): array
    {
        return [
            'title' => Validate::text($body, 'title', 'Service title', 150, true),
            'description' => Validate::text($body, 'description', 'Description', 5000, true),
            'category' => Validate::text($body, 'category', 'Category', 80, true),
            'price' => Validate::price($body, 'price', 'Price'),
            'city' => Validate::text($body, 'city', 'City', 100, true),
            'location_1' => Validate::text($body, 'location_1', 'Location 1', 200),
            'location_2' => Validate::text($body, 'location_2', 'Location 2', 200),
            'contact_phone' => Validate::phone($body, 'contact_phone'),
            'whatsapp_url' => Validate::url($body, 'whatsapp_url', 'WhatsApp link'),
            'facebook_url' => Validate::url($body, 'facebook_url', 'Facebook link'),
            'instagram_url' => Validate::url($body, 'instagram_url', 'Instagram link'),
        ];
    }
}
