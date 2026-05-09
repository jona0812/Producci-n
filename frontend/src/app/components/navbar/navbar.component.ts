// src/app/components/navbar/navbar.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarService } from '../../services/sidebar/sidebar.service';
import { Subscription } from 'rxjs';
import { Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule
  ],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {

  sidebarOpen = true;
  isMobile = false;

  nombreUsuario: string = '';

  private subscription = new Subscription();

  constructor(
    private sidebarService: SidebarService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {

    // estado del sidebar
    this.subscription.add(
      this.sidebarService.sidebarOpen$.subscribe(open => {
        this.sidebarOpen = open;
      })
    );
    // estado de mobile
    this.subscription.add(
      this.sidebarService.isMobile$.subscribe(mobile => {
        this.isMobile = mobile;
      })
    );

    // detectar cambio de ruta y actualizar título
    this.subscription.add(
      this.router.events
        .pipe(filter(event => event instanceof NavigationEnd))
        .subscribe(() => {
          let currentRoute = this.route.firstChild;

          while (currentRoute?.firstChild) {
            currentRoute = currentRoute.firstChild;
          }
        })
    );
    // obtener nombre del usuario desde localStorage
    const usuarioStr = localStorage.getItem('usuario');
    if (usuarioStr) {
      const usuarioObj = JSON.parse(usuarioStr);
      this.nombreUsuario = usuarioObj.nombre || 'Usuario';
    }
  }
  // función para alternar el estado del sidebar
  onToggleSidebar(): void {
    this.sidebarService.toggle();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
