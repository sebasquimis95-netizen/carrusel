<?php
// conexion.php - Prueba de conexión a MySQL (XAMPP)

$host = 'localhost';
$user = 'root';
$password = '';
$database = 'carrusel';   // Cambia este nombre si tu base de datos se llama diferente

echo "<h2>🔌 Prueba de conexión a MySQL</h2>";

// ---------- 1. Conexión con MySQLi ----------
$conexion = mysqli_connect($host, $user, $password, $database);

if (!$conexion) {
    die("<strong style='color:red'>❌ Error MySQLi:</strong> " . mysqli_connect_error());
}
echo "<p style='color:green'>✅ Conexión exitosa con MySQLi</p>";

// ---------- 2. Conexión con PDO ----------
try {
    $pdo = new PDO("mysql:host=$host;dbname=$database;charset=utf8mb4", $user, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p style='color:green'>✅ Conexión exitosa con PDO</p>";
} catch (PDOException $e) {
    echo "<p style='color:orange'>⚠️ Error PDO: " . $e->getMessage() . "</p>";
}

// Mostrar versión del servidor
$version = mysqli_get_server_info($conexion);
echo "<p>📌 Servidor MySQL versión: $version</p>";

// ---------- 3. Listar tablas (usando la conexión activa) ----------
echo "<h3>📋 Tablas en la base de datos '$database':</h3>";

$resultado = mysqli_query($conexion, "SHOW TABLES");
if ($resultado) {
    $tablas = [];
    while ($fila = mysqli_fetch_row($resultado)) {
        $tablas[] = $fila[0];
    }
    if (count($tablas) > 0) {
        echo "<ul>";
        foreach ($tablas as $tabla) {
            echo "<li>🔹 $tabla</li>";
        }
        echo "</ul>";
    } else {
        echo "<p>⚠️ No hay tablas en esta base de datos.</p>";
    }
    mysqli_free_result($resultado);
} else {
    echo "<p style='color:red'>❌ Error al listar tablas: " . mysqli_error($conexion) . "</p>";
}

// ---------- 4. Mostrar estructura de la tabla 'grupos' (si existe) ----------
if (in_array('grupos', $tablas ?? [])) {
    echo "<h3>📊 Estructura de la tabla 'grupos':</h3>";
    $estructura = mysqli_query($conexion, "DESCRIBE grupos");
    if ($estructura) {
        echo "<table border='1' cellpadding='5' cellspacing='0' style='border-collapse:collapse'>";
        echo "<tr><th>Campo</th><th>Tipo</th><th>Nulo</th><th>Clave</th><th>Default</th><th>Extra</th></tr>";
        while ($columna = mysqli_fetch_assoc($estructura)) {
            echo "<tr>";
            echo "<td>{$columna['Field']}</td>";
            echo "<td>{$columna['Type']}</td>";
            echo "<td>{$columna['Null']}</td>";
            echo "<td>{$columna['Key']}</td>";
            echo "<td>{$columna['Default']}</td>";
            echo "<td>{$columna['Extra']}</td>";
            echo "</tr>";
        }
        echo "</table>";
        mysqli_free_result($estructura);
    }
}

// Mostrar algunas filas de la tabla 'grupos' (si tiene datos)
if (in_array('grupos', $tablas ?? [])) {
    $datos = mysqli_query($conexion, "SELECT * FROM grupos LIMIT 5");
    if ($datos && mysqli_num_rows($datos) > 0) {
        echo "<h3>📈 Datos de la tabla 'grupos' (primeras 5 filas):</h3>";
        echo "<table border='1' cellpadding='5' cellspacing='0' style='border-collapse:collapse'>";
        // Obtener nombres de columnas
        $campos = [];
        while ($info = mysqli_fetch_field($datos)) {
            $campos[] = $info->name;
        }
        echo "<tr><th>" . implode("</th><th>", $campos) . "</th></tr>";
        // Volver al inicio para recorrer los datos
        mysqli_data_seek($datos, 0);
        while ($fila = mysqli_fetch_assoc($datos)) {
            echo "<tr>";
            foreach ($campos as $campo) {
                echo "<td>" . htmlspecialchars($fila[$campo] ?? '') . "</td>";
            }
            echo "</tr>";
        }
        echo "</table>";
        mysqli_free_result($datos);
    } else {
        echo "<p>ℹ️ La tabla 'grupos' está vacía.</p>";
    }
}

// ---------- 5. Cerrar conexión (opcional) ----------
mysqli_close($conexion);
?>