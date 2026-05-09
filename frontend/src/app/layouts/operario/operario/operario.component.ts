import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-operario',
  imports: [RouterOutlet],
  templateUrl: './operario.component.html',
  styleUrl: './operario.component.css'
})
export class OperarioComponent implements OnInit {
  nombreUsuario: string = 'Operario';

  ngOnInit(): void {
    this.obtenerNombreUsuario();
  }

  obtenerNombreUsuario(): void {
    const usuarioString = localStorage.getItem('usuario');
    if (usuarioString) {
      try {
        const usuario = JSON.parse(usuarioString);
        this.nombreUsuario = usuario.nombre || 'Operario';
      } catch (error) {
        console.error('Error al parsear usuario desde localStorage', error);
        this.nombreUsuario = 'Operario';
      }
    }
  }

  // Cerrar sesión
  onLogout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('usuario');
    window.location.href = '/login';
  }
}
