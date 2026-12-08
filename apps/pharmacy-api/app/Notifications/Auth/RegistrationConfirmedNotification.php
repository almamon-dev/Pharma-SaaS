<?php

namespace App\Notifications\Auth;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class RegistrationConfirmedNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $businessName = '',
        private readonly ?string $planName = null,
        private readonly int $trialDays = 14,
        private readonly ?string $trialEndsAt = null,
        private readonly ?string $actionUrl = null,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $isTrialActive = ! empty($this->planName);

        $subject = $isTrialActive
            ? "Your {$this->trialDays}-Day Free Trial is Active ({$this->planName}) — PharmaCore"
            : 'Email Verified & Workspace Ready — PharmaCore';

        $targetUrl = $this->actionUrl ?: url($isTrialActive ? '/dashboard' : '/plans');

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.trial-activated', [
                'userName' => (string) $notifiable->name,
                'businessName' => $this->businessName,
                'planName' => $this->planName,
                'trialDays' => $this->trialDays,
                'trialEndsAt' => $this->trialEndsAt,
                'actionUrl' => $targetUrl,
                'isTrialActive' => $isTrialActive,
            ]);
    }
}
