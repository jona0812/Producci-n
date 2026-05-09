import { Component, OnInit } from '@angular/core';
import { UsuarioService } from '../../services/usuarios/usuario.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

interface usuarios{
  _id?: string,
  cedula: string | number | null,
  nombre: string | null,
  clave: string,
  isAdmin: boolean,
  createdAt: string
}
@Component({
  selector: 'app-usuarios',
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.css'
})
export class UsuariosComponent implements OnInit {

allColaboradores : usuarios[] = [];

  usuariosFiltrados: usuarios[] = [];
  usuariosPaginados: usuarios[] = [];
  paginaActual: number = 1;
  pageSize: number = 10;
  pageSizes: number[] = [5, 10, 30];
  pageSizeOpen: boolean = false;
  totalPaginas: number = 0;
  terminoBusqueda: string = '';
  rangoInicio: number = 0;
  rangoFin: number = 0;
  modalAbierto: boolean = false;
  modoModal: 'crear' | 'editar' = 'crear';
  usuarioSeleccionado: usuarios | null = null;
  passwordVisible: boolean = false;
  guardandoUsuario: boolean = false;
  tipoUsuarioDropdownAbierto: boolean = false;

  nuevoUsuario = {
    nombre: '',
    cedula: '',
    clave: '',
    tipoDeUsuario: 'operario'
  };

  constructor(private usuariosService: UsuarioService) {
  }

  private onCrearFormularioUsuario() {
    return {
      nombre: '',
      cedula: '',
      clave: '',
      tipoDeUsuario: 'operario'
    };
  }

  private resetNuevoUsuario(): void {
    this.nuevoUsuario = this.onCrearFormularioUsuario();
  }

  ngOnInit(): void {
    this.onCargarUsuarios();
  }

  onCargarUsuarios(): void {
    this.usuariosService.obtenerUsuarios().subscribe(data => {
      console.log(data.body);
      this.allColaboradores = data.body;
      this.onFiltrarYPaginar();
    });
  }

  onFiltrarYPaginar(): void {
    const termino = this.normalizarTexto(this.terminoBusqueda);

    if (termino) {
      this.usuariosFiltrados = this.allColaboradores.filter((u) => {
        const nombre = this.normalizarTexto(u.nombre);
        const cedula = this.normalizarTexto(u.cedula);

        return nombre.includes(termino) || cedula.includes(termino);
      });
    } else {
      this.usuariosFiltrados = [...this.allColaboradores];
    }
    this.actualizarVistaPaginada();
  }

  private normalizarTexto(valor: unknown): string {
    if (valor === null || valor === undefined) {
      return '';
    }

    return String(valor).toLowerCase().trim();
  }

  private calcularPaginacion(): void {
    this.totalPaginas = Math.ceil(this.usuariosFiltrados.length / this.pageSize) || 1;
    if (this.paginaActual > this.totalPaginas) {
      this.paginaActual = this.totalPaginas;
    }
    const inicio = (this.paginaActual - 1) * this.pageSize;
    this.rangoInicio = this.usuariosFiltrados.length > 0 ? inicio + 1 : 0;
    this.rangoFin = Math.min(inicio + this.pageSize, this.usuariosFiltrados.length);
  }

  private obtenerPagina(): void {
    const inicio = (this.paginaActual - 1) * this.pageSize;
    this.usuariosPaginados = this.usuariosFiltrados.slice(inicio, inicio + this.pageSize);
  }

  irPrimeraPagina(): void {
    this.paginaActual = 1;
    this.actualizarVistaPaginada();
  }

  irPaginaAnterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
      this.actualizarVistaPaginada();
    }
  }

  irPaginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
      this.actualizarVistaPaginada();
    }
  }

  irUltimaPagina(): void {
    this.paginaActual = this.totalPaginas;
    this.actualizarVistaPaginada();
  }

  togglePageSizeOpen(): void {
    this.pageSizeOpen = !this.pageSizeOpen;
  }

  setPageSize(size: number): void {
    this.pageSize = size;
    this.paginaActual = 1;
    this.pageSizeOpen = false;
    this.onFiltrarYPaginar();
  }

  private actualizarVistaPaginada(): void {
    this.calcularPaginacion();
    this.obtenerPagina();
  }


  onAbrirModalCrear(): void {
    this.modoModal = 'crear';
    this.usuarioSeleccionado = null;
    this.resetNuevoUsuario();
    this.passwordVisible = false;
    this.tipoUsuarioDropdownAbierto = false;
    this.modalAbierto = true;
  }

  onAbrirModalEditar(usuario: usuarios): void {
    this.modoModal = 'editar';
    this.usuarioSeleccionado = usuario;
    this.nuevoUsuario = {
      nombre: usuario.nombre ? String(usuario.nombre) : '',
      cedula: usuario.cedula ? String(usuario.cedula) : '',
      clave: '',
      tipoDeUsuario: usuario.isAdmin ? 'admin' : 'operario'
    };
    this.passwordVisible = false;
    this.tipoUsuarioDropdownAbierto = false;
    this.modalAbierto = true;
  }

  onCerrarModal(): void {
    if (this.guardandoUsuario) {
      return;
    }

    this.modalAbierto = false;
    this.usuarioSeleccionado = null;
    this.resetNuevoUsuario();
    this.passwordVisible = false;
    this.tipoUsuarioDropdownAbierto = false;
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  toggleTipoUsuarioDropdown(): void {
    this.tipoUsuarioDropdownAbierto = !this.tipoUsuarioDropdownAbierto;
  }

  seleccionarTipoUsuario(tipo: 'operario' | 'admin'): void {
    this.nuevoUsuario.tipoDeUsuario = tipo;
    this.onTipoUsuarioChange(tipo);
    this.tipoUsuarioDropdownAbierto = false;
  }

  onTipoUsuarioChange(tipo: string): void {
    if (tipo !== 'admin') {
      this.nuevoUsuario.clave = '';
      this.passwordVisible = false;
    }
  }

  onGuardarUsuario(): void {
    if (this.guardandoUsuario) {
      return;
    }

    const nombre = this.nuevoUsuario.nombre.trim();
    const cedula = this.nuevoUsuario.cedula.trim();
    const clave = this.nuevoUsuario.clave.trim();
    const esAdmin = this.nuevoUsuario.tipoDeUsuario === 'admin';

    if (this.modoModal === 'crear' && esAdmin && !clave) {
      Swal.fire({
        icon: 'warning',
        title: 'Clave requerida',
        text: 'Para crear un Administrador debes ingresar una clave.'
      });
      return;
    }

    const payload = {
      nombre,
      cedula: Number(cedula),
      isAdmin: esAdmin
    };

    this.guardandoUsuario = true;

    const request$ = this.modoModal === 'editar'
      ? this.usuariosService.actualizarUsuario(this.usuarioSeleccionado?._id || '', payload)
      : this.usuariosService.registrarUsuario({ ...payload, clave });

    request$.subscribe({
      next: () => {
        this.guardandoUsuario = false;
        this.onCerrarModal();
        this.onCargarUsuarios();
        Swal.fire({
          icon: 'success',
          title: this.modoModal === 'editar' ? 'Usuario actualizado' : 'Usuario registrado',
          text: this.modoModal === 'editar'
            ? 'Los cambios se guardaron correctamente.'
            : 'El usuario se registró correctamente.'
        });
      },
    });
  }


}
