<?php
require_once dirname(__DIR__) . '/models/ArtisanRegistry.php';
require_once dirname(__DIR__) . '/utils/curp.php';
require_once dirname(__DIR__) . '/utils/response.php';

class ArtisanRegistryController {
    public static function getAll() {
        global $pdo;
        try {
            sendResponse((new ArtisanRegistry($pdo))->getAll());
        } catch (PDOException $error) {
            error_log('No se pudo cargar el padrón de artesanos: ' . $error->getMessage());
            sendError('No se pudo cargar el padrón.', 500);
        }
    }

    public static function create($data, $userId) {
        global $pdo;
        if (!is_array($data) || !is_string($data['full_name'] ?? null)) {
            sendError('Ingresa un nombre completo.');
        }
        $fullName = trim($data['full_name']);
        $curp = $data['curp'] ?? '';
        if ($fullName === '' || strlen($fullName) > 100) {
            sendError('Ingresa un nombre completo de hasta 100 caracteres.');
        }

        try {
            $fingerprint = curpFingerprint($curp);
        } catch (RuntimeException $error) {
            sendError('La configuración de validación de CURP no está disponible.', 503);
        }
        if ($fingerprint === null) {
            sendError('La CURP debe tener 18 caracteres y un formato válido.');
        }

        try {
            (new ArtisanRegistry($pdo))->create($fullName, $fingerprint, $userId);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                sendError('Esta CURP ya está registrada.', 409);
            }
            error_log('No se pudo registrar una CURP autorizada: ' . $error->getMessage());
            sendError('No se pudo registrar la autorización.', 500);
        }

        sendResponse(['message' => 'Artesano agregado al padrón.'], 201);
    }

    public static function delete($id) {
        global $pdo;
        if (!ctype_digit((string) $id)) {
            sendError('El identificador no es válido.');
        }
        if (!(new ArtisanRegistry($pdo))->deleteUnclaimed($id)) {
            sendError('No se puede quitar el registro o ya fue utilizado.', 409);
        }
        sendResponse(['message' => 'Registro eliminado.']);
    }
}
?>
