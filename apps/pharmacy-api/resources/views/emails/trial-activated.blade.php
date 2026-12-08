<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{{ $isTrialActive ? 'Your Free Trial is Active' : 'Email Verified & Workspace Ready' }} — PharmaCore</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F8F6;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F8F6;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #DCE8E1;border-radius:12px;overflow:hidden;">
                    <!-- Header -->
                    <tr>
                        <td style="background-color:#0E5F3F;padding:24px 32px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">
                                        + PharmaCore
                                    </td>
                                    <td align="right" style="font-size:11px;font-weight:700;color:#D1FAE5;text-transform:uppercase;letter-spacing:0.8px;">
                                        {{ $isTrialActive ? 'Trial Activated' : 'Email Confirmed' }}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding:32px;">
                            <div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#EAF5F0;color:#0E5F3F;font-size:11px;font-weight:700;margin-bottom:14px;">
                                &#10003; {{ $isTrialActive ? "{$trialDays}-Day Free Trial Active" : 'Email Verified' }}
                            </div>

                            <h1 style="margin:0 0 12px;font-size:20px;font-weight:800;color:#0F172A;">
                                Welcome aboard, {{ $userName }}!
                            </h1>

                            @if($isTrialActive)
                                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                                    Your email is verified and your <strong>{{ $trialDays }}-day free trial</strong> on the <strong>{{ $planName }}</strong> plan is now active. You have full access to your pharmacy workspace.
                                </p>

                                <!-- Active Trial Summary Card -->
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;background-color:#F4F8F6;border:1px solid #DCE8E1;border-radius:10px;">
                                    <tr>
                                        <td style="padding:16px 18px;">
                                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.7;">
                                                <tr>
                                                    <td style="color:#64748B;padding:3px 0;">Workspace</td>
                                                    <td align="right" style="font-weight:700;color:#0F172A;padding:3px 0;">{{ $businessName !== '' ? $businessName : 'Pharmacy Workspace' }}</td>
                                                </tr>
                                                <tr>
                                                    <td style="color:#64748B;padding:3px 0;">Active Trial Plan</td>
                                                    <td align="right" style="font-weight:700;color:#0E5F3F;padding:3px 0;">{{ $planName }}</td>
                                                </tr>
                                                <tr>
                                                    <td style="color:#64748B;padding:3px 0;">Trial Duration</td>
                                                    <td align="right" style="font-weight:700;color:#0F172A;padding:3px 0;">{{ $trialDays }} Days Free (&#2547;0)</td>
                                                </tr>
                                                @if(!empty($trialEndsAt))
                                                <tr>
                                                    <td style="color:#64748B;padding:3px 0;">Trial Ends On</td>
                                                    <td align="right" style="font-weight:700;color:#0F172A;padding:3px 0;">{{ $trialEndsAt }}</td>
                                                </tr>
                                                @endif
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            @else
                                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                                    Your email address has been verified and
                                    <strong>{{ $businessName !== '' ? $businessName : 'your pharmacy workspace' }}</strong>
                                    is confirmed. Choose any plan below to activate your <strong>14-day free trial</strong> immediately.
                                </p>
                            @endif

                            <!-- CTA Button -->
                            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 20px;">
                                <tr>
                                    <td align="center" style="background-color:#0E5F3F;border-radius:8px;">
                                        <a href="{{ $actionUrl }}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">
                                            {{ $isTrialActive ? 'Open Pharmacy Dashboard →' : 'Activate 14-Day Free Trial →' }}
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0;font-size:12px;line-height:1.6;color:#64748B;">
                                Need help setting up branches, inventory, or POS counters? Reply to this email or reach out from your workspace support menu.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:18px 32px;background-color:#F8FAF9;border-top:1px solid #E2EBE6;font-size:12px;color:#64748B;text-align:center;">
                            &copy; {{ date('Y') }} PharmaCore SaaS · Smart Pharmacy Management
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

