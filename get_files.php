<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
require_once 'config.php';

try {
    $sql = "SELECT g.*, a.id as archivo_id, a.originalName, a.fileName, a.filePath, a.fileType, a.fileSize, a.uploadDate, a.type
            FROM grupos g
            LEFT JOIN archivos a ON g.id = a.grupo_id
            ORDER BY g.id ASC, a.uploadDate ASC";
    $stmt = $pdo->query($sql);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $grupos = [];
    foreach ($rows as $row) {
        $grupoId = $row['id'];
        if (!isset($grupos[$grupoId])) {
            $grupos[$grupoId] = [
                'id' => (int)$row['id'],
                'nombre' => $row['nombre'],
                'schedule' => [
                    'startHour' => (int)$row['schedule_start_hour'],
                    'startMinute' => (int)$row['schedule_start_minute'],
                    'duration' => (int)$row['schedule_duration']
                ],
                'files' => []
            ];
        }
        if ($row['archivo_id']) {
            $grupos[$grupoId]['files'][] = [
                'id' => $row['archivo_id'],
                'originalName' => $row['originalName'],
                'fileName' => $row['fileName'],
                'filePath' => $row['filePath'],
                'type' => $row['type'],
                'fileSize' => (int)$row['fileSize'],
                'uploadDate' => $row['uploadDate']
            ];
        }
    }

    echo json_encode(['success' => true, 'grupos' => array_values($grupos)]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>