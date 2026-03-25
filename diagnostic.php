<?php
// diagnostic.php - Verificar configuración y permisos

echo "<h2>Diagnóstico de Upload</h2>";

echo "<h3>1. Verificar directorio uploads/</h3>";
if (is_dir('uploads')) {
    echo "✓ Directorio existe<br>";
    
    if (is_writable('uploads')) {
        echo "✓ Directorio tiene permisos de escritura<br>";
    } else {
        echo "✗ <strong>ERROR: Directorio NO tiene permisos de escritura</strong><br>";
        echo "   Debes cambiar permisos a 777<br>";
    }
} else {
    echo "✗ <strong>ERROR: Directorio no existe</strong><br>";
}

echo "<h3>2. Configuración de PHP</h3>";
echo "upload_max_filesize: " . ini_get('upload_max_filesize') . "<br>";
echo "post_max_size: " . ini_get('post_max_size') . "<br>";
echo "memory_limit: " . ini_get('memory_limit') . "<br>";
echo "max_execution_time: " . ini_get('max_execution_time') . "s<br>";

echo "<h3>3. Verificar archivo uploads_data.json</h3>";
if (file_exists('uploads_data.json')) {
    echo "✓ Archivo existe<br>";
    if (is_writable('uploads_data.json')) {
        echo "✓ Archivo tiene permisos de escritura<br>";
    } else {
        echo "✗ <strong>ERROR: Archivo NO tiene permisos de escritura</strong><br>";
    }
} else {
    echo "✗ Archivo no existe (se creará al primer upload)<br>";
}

echo "<h3>4. Directorio temporal</h3>";
echo "sys_get_temp_dir: " . sys_get_temp_dir() . "<br>";
if (is_writable(sys_get_temp_dir())) {
    echo "✓ Directorio temporal tiene permisos de escritura<br>";
} else {
    echo "✗ <strong>ERROR: Directorio temporal NO tiene permisos</strong><br>";
}

echo "<h3>5. Extensiones habilitadas</h3>";
echo "file_uploads: " . (ini_get('file_uploads') ? 'Habilitado ✓' : 'Deshabilitado ✗') . "<br>";

?>