<?php
function curpFingerprint($curp) {
    if (!is_string($curp)) {
        return null;
    }
    $normalized = strtoupper(trim($curp));
    if (!preg_match('/^[A-Z]{4}[0-9]{6}[HM][A-Z]{5}[A-Z0-9][0-9]$/', $normalized)) {
        return null;
    }

    $key = getenv('CURP_HASH_KEY');
    if ($key === false || strlen($key) < 32) {
        throw new RuntimeException('CURP_HASH_KEY debe configurarse con al menos 32 caracteres.');
    }

    return hash_hmac('sha256', $normalized, $key);
}
?>
