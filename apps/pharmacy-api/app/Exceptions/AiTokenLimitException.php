<?php

namespace App\Exceptions;

use RuntimeException;

class AiTokenLimitException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $limitType = 'quota'
    ) {
        parent::__construct($message);
    }
}

