<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data || !isset($data['id'])) {
        echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
        exit;
    }
    
    $fileId = $data['id'];

    try {
        // Obtener información del archivo antes de eliminarlo
        $stmt = $pdo->prepare("SELECT filePath FROM archivos WHERE id = :id");
        $stmt->execute([':id' => $fileId]);
        $archivo = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($archivo) {
            // Eliminar archivo físico si existe
            if (file_exists($archivo['filePath'])) {
                unlink($archivo['filePath']);
            }
            // Eliminar registro de la BD
            $stmt = $pdo->prepare("DELETE FROM archivos WHERE id = :id");
            $stmt->execute([':id' => $fileId]);

            echo json_encode(['success' => true, 'message' => 'Archivo eliminado']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Archivo no encontrado']);
        }
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
}
?>