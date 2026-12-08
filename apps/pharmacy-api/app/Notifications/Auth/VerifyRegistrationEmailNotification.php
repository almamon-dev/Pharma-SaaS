<?php

namespace App\Notifications\Auth;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;

class VerifyRegistrationEmailNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $businessName = '',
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
        $expireMinutes = (int) Config::get('auth.verification.expire', 60);

        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            Carbon::now()->addMinutes($expireMinutes),
            [
                'id' => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
            ]
        );

        return (new MailMessage)
            ->subject('Verify Your Email — PharmaCore Pharmacy Workspace')
            ->view('emails.verify-registration', [
                'userName' => (string) $notifiable->name,
                'businessName' => $this->businessName,
                'verificationUrl' => $verificationUrl,
                'expireMinutes' => $expireMinutes,
            ]);
    }
}
