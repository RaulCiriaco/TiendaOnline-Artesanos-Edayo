<?php
require_once dirname(__DIR__) . '/controllers/ArtisanRegistryController.php';

$userData = authorize(['admin', 'registro_artesanos']);

switch ($method) {
    case 'GET':
        if ($id) sendError('Ruta no encontrada', 404);
        ArtisanRegistryController::getAll();
        break;
    case 'POST':
        if ($id) sendError('Ruta no encontrada', 404);
        ArtisanRegistryController::create($input, $userData['id']);
        break;
    case 'DELETE':
        if (!$id) sendError('ID requerido');
        ArtisanRegistryController::delete($id);
        break;
    default:
        sendError('Método no permitido', 405);
        break;
}
?>
