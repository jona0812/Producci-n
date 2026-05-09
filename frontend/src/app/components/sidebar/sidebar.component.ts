import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarService } from '../../services/sidebar/sidebar.service'; // ajusta la ruta si es diferente
import { Subscription } from 'rxjs';
import { RouterOutlet,RouterLink } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit, OnDestroy {
  sidebarOpen = true;
  isMobile = false;

  private subscription = new Subscription();

  constructor(private sidebarService: SidebarService) {}

  ngOnInit(): void {
    this.subscription.add(
      this.sidebarService.sidebarOpen$.subscribe(open => {
        console.log('Sidebar recibido:', open); // ← Línea clave para depurar
        this.sidebarOpen = open;
      })
    );

    this.subscription.add(
      this.sidebarService.isMobile$.subscribe(mobile => {
        this.isMobile = mobile;
      })
    );

    // tu código de localStorage...
  }
  // función para cerrar sesión
  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    document.body.style.overflow = '';
  }

    // Cerrar sesión
  onLogout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('usuario');
    window.location.href = '/login';
  }
}