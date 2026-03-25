<?php
set_time_limit(0);
error_reporting(E_ALL);
ini_set('display_errors', 1);
header('Content-Type: application/json; charset=utf-8');

require_once 'config.php';

$targetDirectory = "uploads/";
$allowedExtensions = ['mp4','webm','ogg','mov','avi','mkv','wmv',
                      'jpg','jpeg','png','gif','webp','bmp'];
$maxFileSize = 100 * 1024 * 1024;

if (!file_exists($targetDirectory)) {
    mkdir($targetDirectory, 0777, true);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    exit;
}

if (!isset($_FILES['file'])) {
    echo json_encode(['success' => false, 'message' => 'No se recibió archivo']);
    exit;
}

$file = $_FILES['file'];

if ($file['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(['success' => false, 'message' => 'Error en upload']);
    exit;
}

if ($file['size'] > $maxFileSize) {
    echo json_encode(['success' => false, 'message' => 'Archivo demasiado grande']);
    exit;
}

$extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
if (!in_array($extension, $allowedExtensions)) {
    echo json_encode(['success' => false, 'message' => 'Extensión no permitida']);
    exit;
}

$isVideo = in_array($extension, ['mp4','webm','ogg','mov','avi','mkv','wmv']);
$uniqueName = time() . '_' . uniqid() . '.' . $extension;
$targetFile = $targetDirectory . $uniqueName;

if (!move_uploaded_file($file['tmp_name'], $targetFile)) {
    echo json_encode(['success' => false, 'message' => 'Error al guardar archivo']);
    exit;
}

$fileInfo = [
    'id' => uniqid(),
    'originalName' => $file['name'],
    'fileName' => $uniqueName,
    'filePath' => $targetFile,
    'fileType' => $isVideo ? 'video' : 'image',
    'fileSize' => $file['size'],
    'uploadDate' => date('Y-m-d H:i:s'),
    'type' => $isVideo ? 'video' : 'image'
];

// ✅ CORRECCIÓN: Convertir explícitamente a INT
$grupoId = isset($_POST['grupo']) ? (int)$_POST['grupo'] : -1;

// Validar que grupoId sea un número válido
if ($grupoId <= 0) {
    echo json_encode(['success' => false, 'message' => 'ID de grupo inválido: ' . $grupoId]);
    exit;
}

// Verificar que el grupo existe
try {
    $stmt = $pdo->prepare("SELECT id FROM grupos WHERE id = :id");
    $stmt->execute([':id' => $grupoId]);
    $exists = $stmt->fetch();
    
    if (!$exists) {
        unlink($targetFile);
        echo json_encode(['success' => false, 'message' => 'Grupo con ID ' . $grupoId . ' no existe en la base de datos']);
        exit;
    }

    // Insertar archivo
    $stmt = $pdo->prepare("INSERT INTO archivos (id, grupo_id, originalName, fileName, filePath, fileType, fileSize, uploadDate, type)
                            VALUES (:id, :grupo_id, :originalName, :fileName, :filePath, :fileType, :fileSize, :uploadDate, :type)");
    $stmt->execute([
        ':id' => $fileInfo['id'],
        ':grupo_id' => $grupoId,
        ':originalName' => $fileInfo['originalName'],
        ':fileName' => $fileInfo['fileName'],
        ':filePath' => $fileInfo['filePath'],
        ':fileType' => $fileInfo['fileType'],
        ':fileSize' => $fileInfo['fileSize'],
        ':uploadDate' => $fileInfo['uploadDate'],
        ':type' => $fileInfo['type']
    ]);
    
    echo json_encode(['success' => true, 'message' => 'Archivo subido', 'file' => $fileInfo]);
} catch (Exception $e) {
    unlink($targetFile);
    echo json_encode(['success' => false, 'message' => 'Error en BD: ' . $e->getMessage()]);
}
?>