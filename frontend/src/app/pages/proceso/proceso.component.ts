import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProcesoService } from '../../services/procesos/proceso.service';
import Swal from 'sweetalert2';

type Proceso = {
  _id: string;
  nombre: string;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
};

@Component({
  selector: 'app-proceso',
  imports: [CommonModule, FormsModule],
  templateUrl: './proceso.component.html',
  styleUrl: './proceso.component.css',
})
export class ProcesoComponent implements OnInit {
  procesos: Proceso[] = [];
  cargando = false;
  error = '';
  pageSizes = [5, 10, 20];
  pageSize = 5;
  pageSizeOpen = false;

  // Modal crear proceso
  mostrarModalCrear = false;
  nuevoProceso = { nombre: '' };
  guardandoProceso = false;
  errorCreacion = '';

  // Modal editar proceso
  mostrarModalEditar = false;
  procesoEditar = { _id: '', nombre: '' };
  guardandoEdicion = false;
  errorEdicion = '';
  procesoSeleccionado: Proceso | null = null;

  // Filtro de búsqueda
  terminoBusqueda = '';
  procesosFiltrados: Proceso[] = [];

  // Paginación
  paginaActual = 1;

  constructor(private procesoService: ProcesoService) {}

  ngOnInit(): void {
    this.obtenerProcesos();
  }

  obtenerProcesos(): void {
    this.cargando = true;
    this.error = '';

    this.procesoService.obtenerProcesos().subscribe({
      next: (res) => {
        console.log('Respuesta completa del backend:', res);
        const procesosBrutos = (res as any)?.body ?? [];
        this.procesos = procesosBrutos.map((p: any) => ({
          ...p,
          estado: !!p.estado,
        }));
        this.procesosFiltrados = [...this.procesos]; // Inicializar procesos filtrados
        console.log('Procesos cargados:', this.procesos);
        console.log('Total de procesos:', this.procesos.length);
      },
      error: (err) => {
        this.error = 'No se pudieron cargar los procesos';
        console.error('Error al obtener procesos', err);
      },
      complete: () => {
        this.cargando = false;
        console.log('Carga completada');
      },
    });
  }

  togglePageSizeOpen(): void {
    this.pageSizeOpen = !this.pageSizeOpen;
  }

  setPageSize(size: number): void {
    this.pageSize = size;
    this.pageSizeOpen = false;
    this.paginaActual = 1; // Resetear a la primera página
  }

  // Getters para paginación
  get totalPaginas(): number {
    return Math.ceil(this.procesosFiltrados.length / this.pageSize);
  }

  get procesosPaginados(): Proceso[] {
    const inicio = (this.paginaActual - 1) * this.pageSize;
    const fin = inicio + this.pageSize;
    return this.procesosFiltrados.slice(inicio, fin);
  }

  get rangoInicio(): number {
    if (this.procesosFiltrados.length === 0) return 0;
    return (this.paginaActual - 1) * this.pageSize + 1;
  }

  get rangoFin(): number {
    const fin = this.paginaActual * this.pageSize;
    return Math.min(fin, this.procesosFiltrados.length);
  }

  // Métodos de navegación
  irPrimeraPagina(): void {
    this.paginaActual = 1;
  }

  irPaginaAnterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
    }
  }

  irPaginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
    }
  }

  irUltimaPagina(): void {
    this.paginaActual = this.totalPaginas;
  }

  abrirModalCrear(): void {
    this.mostrarModalCrear = true;
    this.nuevoProceso = { nombre: '' };
    this.errorCreacion = '';
  }

  cerrarModalCrear(): void {
    this.mostrarModalCrear = false;
    this.nuevoProceso = { nombre: '' };
    this.errorCreacion = '';
  }

  crearProceso(): void {
    if (!this.nuevoProceso.nombre.trim()) {
      return;
    }

    this.guardandoProceso = true;
    this.errorCreacion = '';

    this.procesoService.crearProceso(this.nuevoProceso).subscribe({
      next: (res) => {
        console.log('Proceso creado:', res);
        this.cerrarModalCrear();
        Swal.fire('Éxito', 'El proceso se ha creado correctamente.', 'success');
        this.obtenerProcesos(); // Refrescar la lista
      },
      error: (err) => {
        console.error('Error al crear proceso:', err);
        this.errorCreacion = 'No se pudo crear el proceso. Intente nuevamente.';
        this.guardandoProceso = false;
      },
      complete: () => {
        this.guardandoProceso = false;
      },
    });
  }

  abrirModalEditar(proceso: Proceso): void {
    this.mostrarModalEditar = true;
    this.procesoSeleccionado = proceso;
    this.procesoEditar = { _id: proceso._id, nombre: proceso.nombre };
    this.errorEdicion = '';
  }

  cerrarModalEditar(): void {
    this.mostrarModalEditar = false;
    this.procesoEditar = { _id: '', nombre: '' };
    this.errorEdicion = '';
    this.procesoSeleccionado = null;
  }

  editarProceso(): void {
    if (!this.procesoEditar.nombre.trim() || !this.procesoEditar._id) {
      return;
    }

    this.guardandoEdicion = true;
    this.errorEdicion = '';

    this.procesoService
      .editarProceso(this.procesoEditar._id, {
        nombre: this.procesoEditar.nombre,
      })
      .subscribe({
        next: (res) => {
          console.log('Proceso editado:', res);
          this.cerrarModalEditar();
          Swal.fire('Éxito', 'Proceso modificado exitosamente.', 'success');
          this.obtenerProcesos(); // Refrescar la lista
        },
        error: (err) => {
          console.error('Error al editar proceso:', err);
          this.errorEdicion =
            'No se pudo editar el proceso. Intente nuevamente.';
          this.guardandoEdicion = false;
        },
        complete: () => {
          this.guardandoEdicion = false;
        },
      });
  }

  confirmarEliminar(proceso: Proceso): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: `¿Deseas eliminar el proceso "${proceso.nombre}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'No, cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.eliminarProceso(proceso._id);
      }
    });
  }

  eliminarProceso(id: string): void {
    this.procesoService.eliminarProceso(id).subscribe({
      next: (res) => {
        console.log('Proceso eliminado:', res);
        Swal.fire(
          'Eliminado',
          'El proceso ha sido eliminado correctamente.',
          'success'
        );
        this.obtenerProcesos(); // Refrescar la lista
      },
      error: (err) => {
        console.error('Error al eliminar proceso:', err);
        Swal.fire(
          'Error',
          'No se pudo eliminar el proceso. Intente nuevamente.',
          'error'
        );
      },
    });
  }

  filtrarProcesos(): void {
    const termino = this.terminoBusqueda.toLowerCase().trim();

    if (!termino) {
      this.procesosFiltrados = [...this.procesos];
    } else {
      this.procesosFiltrados = this.procesos.filter((proceso) => {
        const nombre = proceso.nombre.toLowerCase();
        // Formato completo con fecha y hora: dd/MM/yyyy HH:mm
        const fechaHora = proceso.createdAt
          ? new Date(proceso.createdAt).toLocaleString('es-ES', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '';

        return nombre.includes(termino) || fechaHora.includes(termino);
      });
    }

    // Resetear a la primera página después de filtrar
    this.paginaActual = 1;
  }
}
