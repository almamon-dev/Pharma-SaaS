<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{{ $isTrialActive ? '14-Day Free Trial Active' : 'Email Verified' }} — PharmaCore</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F5F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F5F5;padding:36px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:6px;">
                    <tr>
                        <td style="padding:32px;">
                            <!-- Logo Inside Card -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px;padding-bottom:18px;border-bottom:1px solid #E5E7EB;">
                                <tr>
                                    <td valign="middle">
                                        <table role="presentation" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <td style="width:28px;height:28px;background-color:#111827;border-radius:4px;text-align:center;vertical-align:middle;font-size:17px;font-weight:700;color:#FFFFFF;line-height:28px;">
                                                    +
                                                </td>
                                                <td style="padding-left:10px;font-size:16px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
                                                    PharmaCore
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td align="right" valign="middle" style="font-size:11px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:0.6px;">
                                        {{ $isTrialActive ? "{$trialDays}-Day Free Trial Active" : 'Email Verified' }}
                                    </td>
                                </tr>
                            </table>

                            <!-- Heading & Intro -->
                            <h1 style="margin:0 0 10px;font-size:18px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
                                Welcome, {{ $userName }}
                            </h1>

                            @if($isTrialActive)
                                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4B5563;">
                                    Your email is verified and your {{ $trialDays }}-day free trial is now active. Below are your workspace details:
                                </p>
                            @else
                                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4B5563;">
                                    Your email address has been verified and your pharmacy workspace is confirmed. Select a plan to start your 14-day free trial.
                                </p>
                            @endif

                            <!-- Key : Value Details -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;background-color:#FAFAFA;border:1px solid #E5E7EB;border-radius:4px;">
                                <tr>
                                    <td style="padding:14px 16px;">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.7;">
                                            <tr>
                                                <td style="color:#6B7280;padding:3px 0;width:130px;">Account</td>
                                                <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $userName }}</td>
                                            </tr>
                                            <tr>
                                                <td style="color:#6B7280;padding:3px 0;">Workspace</td>
                                                <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $businessName !== '' ? $businessName : 'Pharmacy Workspace' }}</td>
                                            </tr>
                                            @if($isTrialActive)
                                                <tr>
                                                    <td style="color:#6B7280;padding:3px 0;">Plan</td>
                                                    <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $planName }}</td>
                                                </tr>
                                                <tr>
                                                    <td style="color:#6B7280;padding:3px 0;">Trial Period</td>
                                                    <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $trialDays }} Days Free (&#2547;0)</td>
                                                </tr>
                                                @if(!empty($trialEndsAt))
                                                    <tr>
                                                        <td style="color:#6B7280;padding:3px 0;">Valid Until</td>
                                                        <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $trialEndsAt }}</td>
                                                    </tr>
                                                @endif
                                            @else
                                                <tr>
                                                    <td style="color:#6B7280;padding:3px 0;">Status</td>
                                                    <td style="color:#111827;font-weight:600;padding:3px 0;">: Email Verified</td>
                                                </tr>
                                            @endif
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- CTA Button (rounded-4px) -->
                            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                                <tr>
                                    <td align="center" style="background-color:#111827;border-radius:4px;">
                                        <a href="{{ $actionUrl }}" target="_blank" style="display:inline-block;padding:11px 24px;font-size:13px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:4px;">
                                            {{ $isTrialActive ? 'Open Pharmacy Dashboard' : 'Activate 14-Day Free Trial' }}
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Footer -->
                            <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #E5E7EB;font-size:11px;line-height:1.5;color:#9CA3AF;">
                                Need help setting up branches, inventory, or POS counters? Reply to this email anytime. &copy; {{ date('Y') }} PharmaCore.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
