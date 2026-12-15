<?php
require_once dirname(__DIR__) . '/models/User.php';
require_once dirname(__DIR__) . '/models/ArtisanRegistry.php';
require_once dirname(__DIR__) . '/utils/curp.php';
require_once dirname(__DIR__) . '/utils/jwt.php';
require_once dirname(__DIR__) . '/utils/response.php';

class AuthController {
    private static function registerClient($userModel, $name, $email, $password, $message = 'Usuario registrado exitosamente') {
        if ($userModel->emailExists($email)) {
            sendError('El correo ya está registrado.', 409);
        }
        try {
            if ($userModel->create([
                'name' => $name,
                'email' => $email,
                'password' => password_hash($password, PASSWORD_DEFAULT),
                'role' => 'cliente'
            ])) {
                sendResponse(['message' => $message, 'role' => 'cliente']);
            }
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                sendError('El correo ya está registrado.', 409);
            }
            error_log('No se pudo crear una cuenta de cliente: ' . $error->getMessage());
            sendError('No se pudo completar el registro.', 500);
        }
        sendError('Error al registrar el usuario', 500);
    }

    private static function issueToken($user) {
        try {
            $token = generateJWT([
                'id' => $user['id'],
                'email' => $user['email'],
                'role' => $user['role'],
                'name' => $user['name']
            ]);
        } catch (RuntimeException $error) {
            error_log('No se pudo firmar el token de autenticación: ' . $error->getMessage());
            sendError('El servicio de autenticación no está configurado.', 503);
        }
        unset($user['password']);
        sendResponse(['message' => 'Login exitoso', 'token' => $token, 'user' => $user]);
    }

    public static function login($email, $password) {
        global $pdo;
        if (empty($email) || empty($password)) {
            sendError('Email y contraseña son requeridos');
        }
        $userModel = new User($pdo);
        $user = $userModel->getByEmail($email);
        if (!$user || !password_verify($password, $user['password'])) {
            sendError('Credenciales incorrectas', 401);
        }
        self::issueToken($user);
    }

    public static function loginWithGoogle($credential) {
        global $pdo;
        $clientId = getenv('GOOGLE_CLIENT_ID');
        if (!$clientId) sendError('El inicio de sesión con Google no está configurado', 503);
        if (empty($credential)) sendError('Credencial de Google requerida');

        $url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($credential);
        $context = stream_context_create(['http' => ['ignore_errors' => true, 'timeout' => 5]]);
        $googleResponse = @file_get_contents($url, false, $context);
        $googleUser = $googleResponse ? json_decode($googleResponse, true) : null;
        if (!$googleUser || ($googleUser['aud'] ?? '') !== $clientId || ($googleUser['iss'] ?? '') !== 'https://accounts.google.com' || ($googleUser['email_verified'] ?? '') !== 'true') {
            sendError('La credencial de Google no es válida', 401);
        }

        $userModel = new User($pdo);
        $user = $userModel->getByGoogleSub($googleUser['sub']);
        if (!$user) $user = $userModel->getByEmail($googleUser['email']);
        if ($user) {
            if (empty($user['google_sub'])) $userModel->linkGoogleAccount($user['id'], $googleUser['sub']);
            $user['google_sub'] = $googleUser['sub'];
        } else {
            $userModel->create([
                'name' => $googleUser['name'] ?? $googleUser['email'],
                'email' => $googleUser['email'],
                'password' => null,
                'role' => 'cliente'
            ]);
            $user = $userModel->getByEmail($googleUser['email']);
            $userModel->linkGoogleAccount($user['id'], $googleUser['sub']);
            $user['google_sub'] = $googleUser['sub'];
        }
        self::issueToken($user);
    }

    public static function register($name, $email, $password, $isArtisan = false, $curp = '', $hasCurpConsent = false) {
        global $pdo;
        if (!is_string($name) || !is_string($email) || !is_string($password)) {
            sendError('Los datos del registro no son válidos.');
        }
        $name = trim((string) $name);
        $email = trim((string) $email);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 100 || empty($password)) {
            sendError('Ingresa un correo válido y una contraseña.');
        }
        if (strlen($password) < 6) {
            sendError('La contraseña debe tener al menos 6 caracteres.');
        }

        $userModel = new User($pdo);
        if ($name === '' || strlen($name) > 100) {
            sendError('Ingresa tu nombre completo.');
        }
        if (!$isArtisan) {
            self::registerClient($userModel, $name, $email, $password);
        }

        if ($hasCurpConsent !== true) {
            sendError('Debes aceptar el uso de la CURP para validar el registro.');
        }
        try {
            $fingerprint = curpFingerprint($curp);
        } catch (RuntimeException $error) {
            sendError('La configuración de validación de CURP no está disponible.', 503);
        }
        if ($fingerprint === null) {
            self::registerClient($userModel, $name, $email, $password, 'No se encontró una autorización para esa CURP. Tu cuenta se creó como cliente.');
        }

        $registry = new ArtisanRegistry($pdo);
        try {
            $pdo->beginTransaction();
            $authorizedArtisan = $registry->findAvailableByHash($fingerprint);
            if (!$authorizedArtisan) {
                $pdo->rollBack();
                self::registerClient($userModel, $name, $email, $password, 'No se encontró una autorización para esa CURP. Tu cuenta se creó como cliente.');
            }
            if ($userModel->emailExists($email)) {
                throw new InvalidArgumentException('El correo ya está registrado.');
            }

            if (!$userModel->create([
                'name' => $authorizedArtisan['full_name'],
                'email' => $email,
                'password' => password_hash($password, PASSWORD_DEFAULT),
                'role' => 'empleador'
            ])) {
                throw new RuntimeException('No se pudo crear la cuenta de artesano.');
            }
            $userId = (int) $pdo->lastInsertId();
            if (!$userId || !$registry->claim($authorizedArtisan['id'], $userId)) {
                throw new RuntimeException('No se pudo completar el registro de artesano.');
            }
            $pdo->commit();
            sendResponse(['message' => 'Cuenta de artesano creada.', 'role' => 'empleador']);
        } catch (InvalidArgumentException $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            sendError($error->getMessage(), 422);
        } catch (PDOException $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            if ($error->getCode() === '23000') {
                sendError('El correo ya está registrado.', 409);
            }
            error_log('No se pudo crear una cuenta de artesano: ' . $error->getMessage());
            sendError('No se pudo completar el registro.', 500);
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            error_log('No se pudo crear una cuenta de artesano: ' . $error->getMessage());
            sendError('No se pudo completar el registro.', 500);
        }
    }
}
?>