<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
if (!isset($input['grupos'])) {
    echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
    exit;
}

try {
    $pdo->beginTransaction();

    // Obtener IDs existentes
    $stmt = $pdo->query("SELECT id FROM grupos");
    $existingIds = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    $newIds = [];
    $updateStmt = $pdo->prepare("UPDATE grupos SET nombre = :nombre, schedule_start_hour = :start_hour, schedule_start_minute = :start_minute, schedule_duration = :duration WHERE id = :id");
    $insertStmt = $pdo->prepare("INSERT INTO grupos (nombre, schedule_start_hour, schedule_start_minute, schedule_duration) VALUES (:nombre, :start_hour, :start_minute, :duration)");
    
    foreach ($input['grupos'] as $grupo) {
        if (isset($grupo['id']) && $grupo['id'] > 0 && in_array($grupo['id'], $existingIds)) {
            // Actualizar grupo existente
            $updateStmt->execute([
                ':nombre' => $grupo['nombre'],
                ':start_hour' => $grupo['schedule']['startHour'],
                ':start_minute' => $grupo['schedule']['startMinute'],
                ':duration' => $grupo['schedule']['duration'],
                ':id' => $grupo['id']
            ]);
            $newIds[] = $grupo['id'];
        } else {
            // Insertar nuevo grupo
            $insertStmt->execute([
                ':nombre' => $grupo['nombre'],
                ':start_hour' => $grupo['schedule']['startHour'],
                ':start_minute' => $grupo['schedule']['startMinute'],
                ':duration' => $grupo['schedule']['duration']
            ]);
            $lastId = $pdo->lastInsertId();
            $newIds[] = (int)$lastId;
        }
    }
    
    // Eliminar grupos que ya no están en la lista
    $idsToDelete = array_diff($existingIds, $newIds);
    if (!empty($idsToDelete)) {
        // Crear placeholders correctamente para cada statement
        $placeholdersDelete = implode(',', array_fill(0, count($idsToDelete), '?'));
        
        // Primero: eliminar archivos del grupo
        $deleteFilesStmt = $pdo->prepare("DELETE FROM archivos WHERE grupo_id IN ($placeholdersDelete)");
        $deleteFilesStmt->execute(array_values($idsToDelete));
        
        // Segundo: eliminar el grupo
        $placeholdersGroup = implode(',', array_fill(0, count($idsToDelete), '?'));
        $deleteGroupStmt = $pdo->prepare("DELETE FROM grupos WHERE id IN ($placeholdersGroup)");
        $deleteGroupStmt->execute(array_values($idsToDelete));
    }
    
    $pdo->commit();
    
    // Retornar los IDs correctamente
    echo json_encode([
        'success' => true, 
        'message' => 'Configuración guardada',
        'newIds' => $newIds
    ]);
} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>