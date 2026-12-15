<?php
/**
 * Middleware de Autenticación y Autorización
 */

require_once dirname(__DIR__) . '/utils/jwt.php';
require_once dirname(__DIR__) . '/utils/response.php';

function authenticate() {
    $token = getTokenFromHeader();
    if (!$token) {
        sendError('Token no proporcionado', 401);
    }
    try {
        $userData = validateJWT($token);
    } catch (RuntimeException $error) {
        error_log('No se pudo validar el token de autenticación: ' . $error->getMessage());
        sendError('El servicio de autenticación no está configurado.', 503);
    }
    if (!$userData) {
        sendError('Token inválido o expirado', 401);
    }
    global $pdo;
    $stmt = $pdo->prepare('SELECT name, email, role FROM users WHERE id = ?');
    $stmt->execute([$userData['id']]);
    $currentUser = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$currentUser) {
        sendError('La cuenta ya no está disponible.', 401);
    }
    return array_merge($userData, $currentUser);
}

function authorize($allowedRoles = []) {
    $userData = authenticate();
    if (!empty($allowedRoles) && !in_array($userData['role'], $allowedRoles)) {
        sendError('No tienes permisos para realizar esta acción', 403);
    }
    return $userData;
}

function requireAdmin() {
    return authorize(['admin']);
}

function requireAdminOrEntrepreneur() {
    return authorize(['admin', 'empleador']);
}

function requireAnyRole() {
    return authorize(['admin', 'empleador', 'cliente']);
}
?>