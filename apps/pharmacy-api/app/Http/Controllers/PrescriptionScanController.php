<?php

namespace App\Http\Controllers;

use App\Exceptions\AiTokenLimitException;
use App\Services\AiTokenService;
use App\Services\PrescriptionScanService;
use App\Support\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PrescriptionScanController extends Controller
{
    public function __construct(
        private readonly PrescriptionScanService $scanService,
        private readonly AiTokenService $aiTokenService
    ) {}

    public function scan(Request $request, TenantContext $tenantContext): JsonResponse
    {
        $validated = $request->validate([
            'document' => [
                'required',
                'file',
                'mimes:pdf,jpg,jpeg,png,webp',
                'max:10240', // 10 MB
            ],
            'force_ai' => ['nullable', 'boolean'],
        ]);

        $tenant = $tenantContext->tenant();
        $forceAi = (bool) ($validated['force_ai'] ?? false);
        $ext = strtolower((string) $validated['document']->getClientOriginalExtension());
        $willUseAi = $forceAi || $ext !== 'pdf';

        if ($tenant && $willUseAi) {
            try {
                $this->aiTokenService->assertCanUse($tenant);
            } catch (AiTokenLimitException $e) {
                return response()->json([
                    'ok' => false,
                    'ai_limit_exceeded' => true,
                    'limit_type' => $e->limitType,
                    'message' => $e->getMessage(),
                ], 429);
            }
        }

        $result = $this->scanService->scan(
            $validated['document'],
            $tenantContext->branchId(),
            $forceAi
        );

        if ($tenant && ($result['engine'] ?? null) === 'gemini_ai') {
            $usage = $result['ai_usage'] ?? [];
            $this->aiTokenService->recordUsage(
                tenant: $tenant,
                user: $request->user(),
                feature: 'prescription_scan',
                provider: 'gemini',
                model: $usage['model'] ?? null,
                promptTokens: (int) ($usage['prompt_tokens'] ?? 0),
                completionTokens: (int) ($usage['completion_tokens'] ?? 0),
                totalTokens: (int) ($usage['total_tokens'] ?? 0),
            );
        }

        if ($tenant) {
            $result['ai_quota'] = $this->aiTokenService->getUsageSummary($tenant);
        }

        return response()->json($result);
    }
}
