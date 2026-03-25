// script.js - Gestión de grupos con subida de archivos por grupo
// Versión mejorada con manejo de errores y IDs reales de base de datos

let grupos = [];
let currentFileInputs = {};

const crearGruposBtn = document.getElementById('crearGruposBtn');
const numGruposInput = document.getElementById('numGrupos');
const gruposContainer = document.getElementById('gruposContainer');
const guardarConfiguracionBtn = document.getElementById('guardarConfiguracionBtn');

// ========== NOTIFICACIONES (TOAST) ==========
let toastContainer = document.getElementById('toast-container');
if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    document.body.appendChild(toastContainer);
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    let icon = '';
    switch (type) {
        case 'success': icon = '<i class="fas fa-check-circle"></i>'; break;
        case 'error': icon = '<i class="fas fa-exclamation-circle"></i>'; break;
        case 'info': icon = '<i class="fas fa-info-circle"></i>'; break;
        case 'warning': icon = '<i class="fas fa-exclamation-triangle"></i>'; break;
    }
    toast.innerHTML = `${icon} ${message}`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function mostrarNotificacion(mensaje, tipo = 'success') {
    showToast(mensaje, tipo);
}

// ========== MODAL DE CONFIRMACIÓN ==========
let confirmModal = document.getElementById('confirm-modal');
if (!confirmModal) {
    confirmModal = document.createElement('div');
    confirmModal.id = 'confirm-modal';
    confirmModal.className = 'confirm-modal';
    confirmModal.innerHTML = `
        <div class="confirm-modal-content">
            <div class="confirm-modal-icon"><i class="fas fa-exclamation-triangle"></i></div>
            <h3>¿Estás seguro?</h3>
            <p id="confirm-message">¿Quieres eliminar este archivo?</p>
            <div class="confirm-buttons">
                <button id="confirm-cancel" class="btn-cancel">Cancelar</button>
                <button id="confirm-ok" class="btn-confirm">Eliminar</button>
            </div>
        </div>
    `;
    document.body.appendChild(confirmModal);
}

function showConfirm(message, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    const messageEl = document.getElementById('confirm-message');
    const cancelBtn = document.getElementById('confirm-cancel');
    const okBtn = document.getElementById('confirm-ok');

    messageEl.textContent = message || '¿Quieres eliminar este archivo?';

    const handleConfirm = () => {
        modal.classList.remove('show');
        cancelBtn.removeEventListener('click', handleCancel);
        okBtn.removeEventListener('click', handleConfirm);
        if (onConfirm) onConfirm();
    };
    
    const handleCancel = () => {
        modal.classList.remove('show');
        cancelBtn.removeEventListener('click', handleCancel);
        okBtn.removeEventListener('click', handleConfirm);
    };

    cancelBtn.addEventListener('click', handleCancel);
    okBtn.addEventListener('click', handleConfirm);
    modal.classList.add('show');
}

function mostrarConfirmacion(mensaje, onConfirm) {
    showConfirm(mensaje, onConfirm);
}

// ========== GUARDAR CONFIGURACIÓN EN EL SERVIDOR ==========
async function guardarConfiguracionAsync() {
    // Actualizar horarios desde los inputs
    document.querySelectorAll('.grupo-card').forEach((card) => {
        const grupoId = parseInt(card.dataset.id);
        const startHour = parseInt(card.querySelector('.start-hour').value);
        const startMinute = parseInt(card.querySelector('.start-minute').value);
        const duration = parseInt(card.querySelector('.duration').value);
        const grupo = grupos.find(g => g.id === grupoId);
        if (grupo) {
            grupo.schedule = { startHour, startMinute, duration };
        }
    });

    const gruposParaGuardar = grupos.map(g => ({
        id: g.id > 0 ? g.id : undefined,  // Enviar ID solo si es positivo
        nombre: g.nombre,
        schedule: g.schedule
    }));
    
    try {
        const response = await fetch('save_groups.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ grupos: gruposParaGuardar })
        });
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success && result.newIds && Array.isArray(result.newIds)) {
            // Actualizar IDs de grupos con los nuevos IDs de la BD
            result.newIds.forEach((newId, idx) => {
                if (grupos[idx] && grupos[idx].id < 1) {
                    grupos[idx].id = parseInt(newId);
                }
            });
            console.log('✅ Configuración guardada. Nuevos IDs:', result.newIds);
            return true;
        } else {
            console.error('❌ Respuesta inválida:', result);
            mostrarNotificacion(result.message || 'Error al guardar', 'error');
            return false;
        }
    } catch (error) {
        console.error('❌ Error en guardarConfiguracionAsync:', error);
        mostrarNotificacion('Error de conexión: ' + error.message, 'error');
        return false;
    }
}

// ========== LÓGICA DE GRUPOS Y ARCHIVOS ==========
document.addEventListener('DOMContentLoaded', cargarConfiguracion);

crearGruposBtn.addEventListener('click', () => {
    const cantidad = parseInt(numGruposInput.value) || 1;
    if (cantidad < 1) {
        mostrarNotificacion('Ingresa un número válido', 'warning');
        return;
    }
    generarGrupos(cantidad);
});

async function generarGrupos(cantidad) {
    grupos = [];
    for (let i = 0; i < cantidad; i++) {
        grupos.push({
            id: -(i + 1),  // ID temporal negativo
            nombre: `Grupo ${i+1}`,
            schedule: {
                startHour: 9 + i * 2,
                startMinute: 0,
                duration: 2
            },
            files: []
        });
    }
    renderizarGrupos();
    
    // Guardar inmediatamente y actualizar IDs
    mostrarNotificacion('Guardando grupos...', 'info');
    const ok = await guardarConfiguracionAsync();
    
    if (ok) {
        // Recargar desde el servidor para obtener IDs y datos reales
        await cargarConfiguracion();
        mostrarNotificacion('Grupos creados y guardados correctamente', 'success');
    } else {
        mostrarNotificacion('Error al guardar grupos. Intenta nuevamente.', 'error');
    }
}

function renderizarGrupos() {
    gruposContainer.innerHTML = '';
    grupos.forEach((grupo) => {
        const grupoDiv = document.createElement('div');
        grupoDiv.className = 'grupo-card';
        grupoDiv.dataset.id = grupo.id;

        const header = document.createElement('div');
        header.className = 'grupo-header';
        header.innerHTML = `
            <h3><i class="fas fa-layer-group"></i> ${grupo.nombre}</h3>
            <div class="grupo-actions">
                <div class="schedule-controls">
                    <label>Inicio:</label>
                    <input type="number" class="start-hour" value="${grupo.schedule.startHour}" min="0" max="23" step="1">
                    <span>:</span>
                    <input type="number" class="start-minute" value="${grupo.schedule.startMinute}" min="0" max="59" step="1">
                    <label>Duración (h):</label>
                    <input type="number" class="duration" value="${grupo.schedule.duration}" min="1" max="12" step="1">
                </div>
                <button class="eliminar-grupo-btn" data-id="${grupo.id}"><i class="fas fa-trash-alt"></i> Eliminar grupo</button>
            </div>
        `;
        grupoDiv.appendChild(header);

        const uploadDiv = document.createElement('div');
        uploadDiv.className = 'upload-grupo';
        const fileInputId = `fileInput_${grupo.id}`;
        uploadDiv.innerHTML = `
            <input type="file" id="${fileInputId}" accept="image/*,video/*" style="display:none">
            <button class="select-file-grupo" data-id="${grupo.id}"><i class="fas fa-folder-open"></i> Seleccionar archivo</button>
            <button class="upload-file-grupo" data-id="${grupo.id}"><i class="fas fa-upload"></i> Subir a este grupo</button>
            <span class="file-name-grupo-${grupo.id}">Ningún archivo seleccionado</span>
        `;
        grupoDiv.appendChild(uploadDiv);

        const archivosContainer = document.createElement('div');
        archivosContainer.className = 'archivos-grupo';
        grupo.files.forEach(archivo => {
            archivosContainer.appendChild(crearMiniaturaArchivo(archivo, grupo.id));
        });
        grupoDiv.appendChild(archivosContainer);

        gruposContainer.appendChild(grupoDiv);
    });

    // ========== EVENTOS DE SELECCIÓN DE ARCHIVO ==========
    document.querySelectorAll('.select-file-grupo').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const grupoId = parseInt(btn.dataset.id);
            const input = document.getElementById(`fileInput_${grupoId}`);
            input.click();
            input.onchange = () => {
                const file = input.files[0];
                if (file) {
                    const nameSpan = document.querySelector(`.file-name-grupo-${grupoId}`);
                    if (nameSpan) nameSpan.textContent = file.name;
                    currentFileInputs[grupoId] = file;
                }
            };
        });
    });

    // ========== EVENTOS DE SUBIDA DE ARCHIVO ==========
document.querySelectorAll('.upload-file-grupo').forEach(btn => {
    btn.addEventListener('click', async (e) => {
        let grupoId = parseInt(btn.dataset.id);
        let file = currentFileInputs[grupoId];

        // Si el grupo tiene ID negativo (temporal), guardar configuración primero
        if (grupoId <= 0) {
            mostrarNotificacion("Guardando configuración para obtener ID del grupo...", "info");
            const ok = await guardarConfiguracionAsync();
            if (!ok) {
                mostrarNotificacion("Error al guardar configuración. No se puede subir el archivo.", "error");
                return;
            }
            
            // Recargar desde servidor para obtener IDs reales
            await cargarConfiguracion();
            
            // Encontrar el grupo guardado y obtener su nuevo ID
            const grupoNombre = grupos.find(g => g.id === parseInt(btn.dataset.id))?.nombre;
            let nuevoGrupo = grupoNombre ? grupos.find(g => g.nombre === grupoNombre) : null;
            
            if (nuevoGrupo && nuevoGrupo.id > 0) {
                grupoId = nuevoGrupo.id;
                currentFileInputs[grupoId] = file;
                const nameSpan = document.querySelector(`.file-name-grupo-${grupoId}`);
                if (nameSpan && file) nameSpan.textContent = file.name;
            } else {
                mostrarNotificacion("No se pudo identificar el grupo después de guardar", "error");
                return;
            }
        }

        if (!file) {
            mostrarNotificacion("Selecciona un archivo primero", "error");
            return;
        }
        
        if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
            mostrarNotificacion("Solo se permiten imágenes o videos", "error");
            return;
        }

        // ✅ CORRECCIÓN: Asegurar que grupoId sea un número válido
        const grupoIdNumero = Number.isInteger(grupoId) ? grupoId : parseInt(grupoId);
        
        if (!Number.isFinite(grupoIdNumero) || grupoIdNumero <= 0) {
            console.error('❌ ID de grupo inválido:', grupoIdNumero);
            mostrarNotificacion("Error: ID de grupo inválido", "error");
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('grupo', grupoIdNumero);  // ✅ Enviar como número

        try {
            mostrarNotificacion("Subiendo archivo...", "info");
            const response = await fetch('upload.php', { 
                method: 'POST', 
                body: formData 
            });
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            
            const result = await response.json();
            
            if (result.success) {
                const grupo = grupos.find(g => g.id === grupoIdNumero);
                if (grupo) {
                    grupo.files.push(result.file);
                }
                renderizarArchivosDeGrupo(grupoIdNumero);
                await guardarConfiguracionAsync();
                mostrarNotificacion("Archivo subido y guardado correctamente", "success");
                
                // Limpiar selección
                currentFileInputs[grupoIdNumero] = null;
                const input = document.getElementById(`fileInput_${grupoIdNumero}`);
                if (input) input.value = '';
                const nameSpan = document.querySelector(`.file-name-grupo-${grupoIdNumero}`);
                if (nameSpan) nameSpan.textContent = "Ningún archivo seleccionado";
            } else {
                mostrarNotificacion("Error: " + (result.message || 'Error desconocido'), "error");
            }
        } catch (error) {
            console.error('❌ Error en upload:', error);
            mostrarNotificacion("Error de conexión: " + error.message, "error");
        }
    });
});

    // ========== EVENTOS PARA ELIMINAR GRUPO ==========
    document.querySelectorAll('.eliminar-grupo-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const grupoId = parseInt(btn.dataset.id);
            const grupo = grupos.find(g => g.id === grupoId);
            if (!grupo) return;
            
            mostrarConfirmacion(
                `¿Eliminar el grupo "${grupo.nombre}"? Se perderán todos los archivos asociados.`,
                async () => {
                    grupos = grupos.filter(g => g.id !== grupoId);
                    renderizarGrupos();
                    
                    const ok = await guardarConfiguracionAsync();
                    if (ok) {
                        mostrarNotificacion(`Grupo eliminado correctamente`, "success");
                    } else {
                        mostrarNotificacion(`Grupo eliminado pero error al guardar configuración`, "error");
                    }
                }
            );
        });
    });
}

function renderizarArchivosDeGrupo(grupoId) {
    const grupoCard = document.querySelector(`.grupo-card[data-id='${grupoId}']`);
    if (!grupoCard) return;
    
    const archivosContainer = grupoCard.querySelector('.archivos-grupo');
    if (!archivosContainer) return;
    
    archivosContainer.innerHTML = '';
    const grupo = grupos.find(g => g.id === grupoId);
    if (grupo && grupo.files) {
        grupo.files.forEach(archivo => {
            archivosContainer.appendChild(crearMiniaturaArchivo(archivo, grupoId));
        });
    }
}

function crearMiniaturaArchivo(archivo, grupoId) {
    const div = document.createElement('div');
    div.className = 'archivo-miniatura';
    div.dataset.id = archivo.id;

    let ruta = archivo.filePath;
    if (ruta.includes('xampp')) ruta = 'uploads/' + archivo.fileName;
    ruta = ruta.replace(/\\/g, '/');

    if (archivo.type === 'video') {
        const video = document.createElement('video');
        video.controls = true;
        video.src = ruta;
        video.style.width = '100%';
        video.style.height = '100px';
        video.style.objectFit = 'cover';
        div.appendChild(video);
    } else {
        const img = document.createElement('img');
        img.src = ruta;
        img.alt = archivo.originalName;
        div.appendChild(img);
    }

    const nombre = document.createElement('div');
    nombre.className = 'nombre';
    nombre.textContent = archivo.originalName.length > 15 
        ? archivo.originalName.substring(0, 12) + '...' 
        : archivo.originalName;
    div.appendChild(nombre);

    const eliminarBtn = document.createElement('button');
    eliminarBtn.className = 'eliminar-archivo';
    eliminarBtn.innerHTML = '<i class="fas fa-times"></i>';
    eliminarBtn.addEventListener('click', async () => {
        mostrarConfirmacion("¿Eliminar este archivo? La acción no se puede deshacer.", async () => {
            try {
                const response = await fetch('delete_file.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: archivo.id })
                });
                
                if (!response.ok) {
                    throw new Error(`Error HTTP: ${response.status}`);
                }
                
                const result = await response.json();
                if (result.success) {
                    const grupo = grupos.find(g => g.id === grupoId);
                    if (grupo) {
                        grupo.files = grupo.files.filter(f => f.id !== archivo.id);
                    }
                    renderizarArchivosDeGrupo(grupoId);
                    await guardarConfiguracionAsync();
                    mostrarNotificacion("Archivo eliminado correctamente", "success");
                } else {
                    mostrarNotificacion("Error al eliminar: " + (result.message || 'Error desconocido'), "error");
                }
            } catch (error) {
                console.error('❌ Error en delete:', error);
                mostrarNotificacion("Error de conexión: " + error.message, "error");
            }
        });
    });
    div.appendChild(eliminarBtn);
    return div;
}

// ========== BOTÓN GUARDAR CONFIGURACIÓN ==========
guardarConfiguracionBtn.addEventListener('click', async () => {
    mostrarNotificacion("Guardando configuración...", "info");
    const ok = await guardarConfiguracionAsync();
    if (ok) {
        mostrarNotificacion("Configuración guardada correctamente", "success");
        renderizarGrupos();
    } else {
        mostrarNotificacion("Error al guardar configuración", "error");
    }
});

// ========== CARGAR CONFIGURACIÓN EXISTENTE ==========
async function cargarConfiguracion() {
    try {
        const response = await fetch('get_files.php');
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const result = await response.json();
        
        console.log('📥 Respuesta completa de get_files.php:', result);
        
        if (result.success && result.grupos && Array.isArray(result.grupos)) {
            // ✅ Mapear correctamente cada grupo
            grupos = result.grupos.map((g, idx) => {
                const grupoMapeado = {
                    id: parseInt(g.id) || 0,
                    nombre: g.nombre || `Grupo ${idx + 1}`,
                    schedule: {
                        startHour: parseInt(g.schedule?.startHour) || 0,
                        startMinute: parseInt(g.schedule?.startMinute) || 0,
                        duration: parseInt(g.schedule?.duration) || 2
                    },
                    files: Array.isArray(g.files) ? g.files : []
                };
                console.log(`✅ Grupo ${idx}:`, grupoMapeado);
                return grupoMapeado;
            });
            
            console.log('✅ TOTAL de grupos cargados:', grupos.length);
            console.log('✅ Array grupos final:', grupos);
            
            renderizarGrupos();
            return true;
        } else {
            console.warn('⚠️ No se encontró configuración previa');
            generarGrupos(1);
            return false;
        }
    } catch (error) {
        console.error('❌ Error al cargar configuración:', error);
        generarGrupos(1);
        mostrarNotificacion("Error al cargar configuración, se creó un grupo por defecto", "warning");
        return false;
    }
}

// ========== EVENTOS DE SUBIDA DE ARCHIVO ==========
document.querySelectorAll('.upload-file-grupo').forEach(btn => {
    btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation(); // ✅ Evitar propagación
        
        let grupoId = parseInt(btn.dataset.id);
        let file = currentFileInputs[grupoId];

        console.log('📤 Intentando subir. Grupo ID:', grupoId, 'Archivo:', file?.name);

        // Si el grupo tiene ID negativo o 0 (temporal), guardar configuración primero
        if (!grupoId || grupoId <= 0) {
            mostrarNotificacion("Guardando configuración para obtener ID del grupo...", "info");
            const ok = await guardarConfiguracionAsync();
            if (!ok) {
                mostrarNotificacion("Error al guardar configuración. No se puede subir el archivo.", "error");
                return;
            }
            
            // Recargar desde servidor
            await cargarConfiguracion();
            
            // Encontrar el grupo guardado
            const grupoNombre = grupos.find(g => g.id === parseInt(btn.dataset.id))?.nombre;
            let nuevoGrupo = grupoNombre ? grupos.find(g => g.nombre === grupoNombre) : null;
            
            if (nuevoGrupo && nuevoGrupo.id > 0) {
                grupoId = nuevoGrupo.id;
                currentFileInputs[grupoId] = file;
                const nameSpan = document.querySelector(`.file-name-grupo-${grupoId}`);
                if (nameSpan && file) nameSpan.textContent = file.name;
            } else {
                mostrarNotificacion("No se pudo identificar el grupo después de guardar", "error");
                return;
            }
        }

        if (!file) {
            mostrarNotificacion("Selecciona un archivo primero", "error");
            return;
        }
        
        if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
            mostrarNotificacion("Solo se permiten imágenes o videos", "error");
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('grupo', grupoId);

        try {
            mostrarNotificacion("Subiendo archivo...", "info");
            const response = await fetch('upload.php', { 
                method: 'POST', 
                body: formData 
            });
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            
            const result = await response.json();
            
            if (result.success) {
                const grupo = grupos.find(g => g.id === grupoId);
                if (grupo) {
                    grupo.files.push(result.file);
                }
                renderizarArchivosDeGrupo(grupoId);
                await guardarConfiguracionAsync();
                mostrarNotificacion("Archivo subido correctamente", "success");
                
                // Limpiar selección
                currentFileInputs[grupoId] = null;
                const input = document.getElementById(`fileInput_${grupoId}`);
                if (input) input.value = '';
                const nameSpan = document.querySelector(`.file-name-grupo-${grupoId}`);
                if (nameSpan) nameSpan.textContent = "Ningún archivo seleccionado";
            } else {
                mostrarNotificacion("Error: " + (result.message || 'Error desconocido'), "error");
            }
        } catch (error) {
            console.error('❌ Error en upload:', error);
            mostrarNotificacion("Error de conexión: " + error.message, "error");
        }
    });
});