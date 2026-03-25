// carrusel.js - Versión con grupos y horarios personalizados
class CarruselMultimedia {
    constructor() {
        this.archivos = [];
        this.indiceActual = 0;
        this.intervalo = null;
        this.intervaloActualizacion = null;
        this.autoPlay = true;
        this.intervaloTiempo = 10000; // 10 segundos
        this.videoEnReproduccion = false;

        // Propiedades para grupos
        this.grupos = [];
        this.grupoActivoIndex = -1;
        this.intervaloHora = null;

        this.init();
    }

    async init() {
        this.track = document.getElementById('carruselTrack');
        this.modal = document.getElementById('modal');
        this.modalContent = document.getElementById('modalContent');
        this.modalClose = document.querySelector('.modal-close');
        this.grupoIndicador = document.getElementById('grupo-indicador'); // opcional

        await this.cargarArchivos();
        this.configurarEventos();
        this.iniciarVerificacionPeriodica();
        this.iniciarVerificacionHora(); // para cambiar grupo según horario
    }

    async cargarArchivos() {
        try {
            const response = await fetch('get_files.php');
            const result = await response.json();

            if (result.success) {
                if (result.grupos) {
                    // Configuración de grupos existente
                    this.grupos = result.grupos;
                    // Asegurar que cada grupo tenga un array 'files'
                    this.grupos.forEach(grupo => {
                        if (!grupo.files) grupo.files = [];
                    });
                    this.actualizarGrupoActivo();
                } else if (result.files && result.files.length > 0) {
                    // Modo simple: crear un único grupo con todos los archivos
                    this.grupos = [{
                        id: 0,
                        nombre: 'Grupo 1',
                        schedule: { startHour: 0, startMinute: 0, duration: 24 },
                        files: result.files
                    }];
                    this.actualizarGrupoActivo();
                } else {
                    this.grupos = [];
                    this.mostrarSinArchivos();
                    this.detenerAutoPlay();
                    if (this.grupoIndicador) this.grupoIndicador.style.display = 'none';
                }
            } else {
                this.mostrarError();
            }
        } catch (error) {
            console.error('Error al cargar archivos:', error);
            this.mostrarError();
        }
    }

    actualizarGrupoActivo() {
        if (this.grupos.length === 0) {
            if (this.archivos.length !== 0) {
                this.archivos = [];
                this.renderizarCarrusel();
                this.detenerAutoPlay();
                if (this.grupoIndicador) this.grupoIndicador.style.display = 'none';
            }
            return;
        }

        const ahora = new Date();
        const horaActual = ahora.getHours() + ahora.getMinutes() / 60;

        let nuevoIndice = -1;
        // Buscar el grupo cuyo horario contenga la hora actual
        for (let i = 0; i < this.grupos.length; i++) {
            const grupo = this.grupos[i];
            const schedule = grupo.schedule || { startHour: 0, startMinute: 0, duration: 2 };
            const start = schedule.startHour + (schedule.startMinute / 60);
            const end = start + (schedule.duration || 2);
            if (horaActual >= start && horaActual < end) {
                nuevoIndice = i;
                break;
            }
        }

        if (nuevoIndice !== -1 && this.grupoActivoIndex !== nuevoIndice) {
            this.grupoActivoIndex = nuevoIndice;
            this.archivos = this.grupos[nuevoIndice].files || [];
            this.indiceActual = 0;
            this.renderizarCarrusel();
            this.reiniciarAutoPlay();

            // Mostrar el nombre del grupo en el indicador
            if (this.grupoIndicador) {
                const grupoNombre = this.grupos[nuevoIndice].nombre || `Grupo ${nuevoIndice+1}`;
                this.grupoIndicador.innerHTML = `<i class="fas fa-layer-group"></i> ${grupoNombre}`;
                this.grupoIndicador.style.display = 'block';
            }
        } else if (nuevoIndice === -1 && this.grupoActivoIndex !== -1) {
            // No hay grupo activo en este horario
            this.grupoActivoIndex = -1;
            this.archivos = [];
            this.renderizarCarrusel();
            this.detenerAutoPlay();
            if (this.grupoIndicador) this.grupoIndicador.style.display = 'none';
        }
    }

    renderizarCarrusel() {
        this.track.innerHTML = '';

        if (this.archivos.length === 0) {
            this.mostrarSinArchivos();
            return;
        }

        this.archivos.forEach((archivo, index) => {
            const item = document.createElement('div');
            item.className = 'carrusel-item';
            item.dataset.index = index;
            item.dataset.type = archivo.type;

            const ruta = 'uploads/' + archivo.fileName;

            if (archivo.type === 'video') {
                const video = document.createElement('video');
                video.src = ruta;
                video.controls = true;
                video.muted = true;
                video.loop = false;
                video.preload = 'auto';
                video.style.width = '100%';
                video.style.height = '100%';
                video.style.objectFit = 'contain';

                video.addEventListener('play', () => {
                    this.videoEnReproduccion = true;
                    this.detenerAutoPlay();
                });
                video.addEventListener('pause', () => {
                    this.videoEnReproduccion = false;
                });
                video.addEventListener('ended', () => {
                    this.videoEnReproduccion = false;
                    this.siguiente();
                });

                item.appendChild(video);
            } else {
                const img = document.createElement('img');
                img.src = ruta;
                img.alt = archivo.originalName || 'Imagen';
                img.loading = 'lazy';
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'contain';

                img.addEventListener('click', () => this.abrirModal(archivo));
                item.appendChild(img);
            }

            this.track.appendChild(item);
        });

        this.indiceActual = 0;
        this.actualizarPosicion();
        this.videoEnReproduccion = false;
        this.reproducirVideoActual();
    }

    reproducirVideoActual() {
        const itemActual = this.track.children[this.indiceActual];
        if (itemActual) {
            const video = itemActual.querySelector('video');
            if (video) {
                video.currentTime = 0;
                video.play().catch(e => console.log('Error al reproducir video:', e));
            }
        }
    }

    // CORRECCIÓN: usar vw en lugar de % para desplazar el track correctamente
    actualizarPosicion() {
        this.track.style.transform = `translateX(-${this.indiceActual * 100}vw)`;
    }

    irAIndice(nuevoIndice) {
        if (this.archivos.length === 0) return;

        if (nuevoIndice < 0) nuevoIndice = this.archivos.length - 1;
        if (nuevoIndice >= this.archivos.length) nuevoIndice = 0;

        this.indiceActual = nuevoIndice;
        this.actualizarPosicion();

        this.reproducirVideoActual();

        if (!this.videoEnReproduccion) {
            this.reiniciarAutoPlay();
        }
    }

    siguiente() {
        this.irAIndice(this.indiceActual + 1);
    }

    anterior() {
        this.irAIndice(this.indiceActual - 1);
    }

    iniciarAutoPlay() {
        this.detenerAutoPlay();

        if (this.autoPlay && this.archivos.length > 1 && !this.videoEnReproduccion) {
            this.intervalo = setInterval(() => {
                this.siguiente();
            }, this.intervaloTiempo);
        }
    }

    detenerAutoPlay() {
        if (this.intervalo) {
            clearInterval(this.intervalo);
            this.intervalo = null;
        }
    }

    reiniciarAutoPlay() {
        setTimeout(() => {
            this.iniciarAutoPlay();
        }, 50);
    }

    reanudarAutoPlay() {
        if (this.autoPlay && !this.videoEnReproduccion && this.archivos.length > 1) {
            this.iniciarAutoPlay();
        }
    }

    iniciarVerificacionPeriodica() {
        if (this.intervaloActualizacion) clearInterval(this.intervaloActualizacion);
        this.intervaloActualizacion = setInterval(() => this.cargarArchivos(), 5000);
    }

    iniciarVerificacionHora() {
        if (this.intervaloHora) clearInterval(this.intervaloHora);
        this.intervaloHora = setInterval(() => {
            this.actualizarGrupoActivo();
        }, 30000); // cada 30 segundos
    }

    detenerTodo() {
        this.detenerAutoPlay();
        if (this.intervaloActualizacion) {
            clearInterval(this.intervaloActualizacion);
            this.intervaloActualizacion = null;
        }
        if (this.intervaloHora) {
            clearInterval(this.intervaloHora);
            this.intervaloHora = null;
        }
    }

    abrirModal(archivo) {
        if (!this.modal || !this.modalContent) return;
        this.detenerAutoPlay();
        this.modalContent.innerHTML = '';

        const ruta = 'uploads/' + archivo.fileName;

        if (archivo.type === 'video') {
            const video = document.createElement('video');
            video.src = ruta;
            video.controls = true;
            video.autoplay = true;
            video.style.maxWidth = '100%';
            video.style.maxHeight = '80vh';
            video.addEventListener('ended', () => {
                this.cerrarModal();
                this.siguiente();
            });
            this.modalContent.appendChild(video);
        } else {
            const img = document.createElement('img');
            img.src = ruta;
            img.alt = archivo.originalName || 'Imagen ampliada';
            img.style.maxWidth = '100%';
            img.style.maxHeight = '80vh';
            this.modalContent.appendChild(img);
        }

        this.modal.classList.add('show');
    }

    cerrarModal() {
        this.modal.classList.remove('show');
        this.modalContent.innerHTML = '';
        this.reanudarAutoPlay();
    }

    configurarEventos() {
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.anterior();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.siguiente();
            } else if (e.key === 'Escape' && this.modal.classList.contains('show')) {
                this.cerrarModal();
            }
        });

        if (this.modalClose) {
            this.modalClose.addEventListener('click', () => this.cerrarModal());
        }

        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) this.cerrarModal();
            });
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.detenerAutoPlay();
            } else {
                this.reanudarAutoPlay();
            }
        });

        let touchStartX = 0;
        this.track.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        this.track.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].screenX;
            const diff = touchEndX - touchStartX;
            if (Math.abs(diff) > 50) {
                diff < 0 ? this.siguiente() : this.anterior();
            }
        }, { passive: true });

        window.addEventListener('beforeunload', () => this.detenerTodo());
    }

    mostrarError() {
        this.track.innerHTML = '<div class="error"><i class="fas fa-exclamation-circle"></i> Error al cargar los archivos</div>';
    }

    mostrarSinArchivos() {
        this.track.innerHTML = `
            <div class="no-files">
                <i class="fas fa-images"></i>
                <p>No hay archivos para mostrar</p>
                <a href="index.html" style="color: #667eea; text-decoration: none; margin-top: 20px; display: inline-block; padding: 10px 20px; background: #667eea; color: white; border-radius: 5px;">
                    <i class="fas fa-upload"></i> Subir archivos
                </a>
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CarruselMultimedia();
});