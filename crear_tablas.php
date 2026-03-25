<?php
require_once 'config.php';

try {
    // Tabla grupos
    $pdo->exec("CREATE TABLE IF NOT EXISTS grupos (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nombre VARCHAR(100) NOT NULL,
        schedule_start_hour INT DEFAULT 0,
        schedule_start_minute INT DEFAULT 0,
        schedule_duration INT DEFAULT 2
    )");
    
    // Tabla archivos
    $pdo->exec("CREATE TABLE IF NOT EXISTS archivos (
        id VARCHAR(50) PRIMARY KEY,
        grupo_id INT NOT NULL,
        originalName VARCHAR(255),
        fileName VARCHAR(255),
        filePath VARCHAR(255),
        fileType VARCHAR(50),
        fileSize BIGINT,
        uploadDate DATETIME,
        type VARCHAR(50),
        FOREIGN KEY (grupo_id) REFERENCES grupos(id)
    )");
    
    echo "✅ Tablas creadas correctamente";
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage();
}
?>