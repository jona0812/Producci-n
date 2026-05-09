import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'  // Disponible en toda la app sin necesidad de importarlo en providers
})
export class SidebarService {
  // BehaviorSubject: guarda el valor actual y emite el último valor a nuevos suscriptores
  private sidebarOpenSource = new BehaviorSubject<boolean>(true); // true = abierto por defecto en desktop
  private isMobileSource = new BehaviorSubject<boolean>(false);

  // Observables públicos (solo lectura)
  sidebarOpen$: Observable<boolean> = this.sidebarOpenSource.asObservable();
  isMobile$: Observable<boolean> = this.isMobileSource.asObservable();

  constructor() {
    // Detectar si es móvil al iniciar
    this.checkIfMobile();
    // Escuchar cambios de tamaño de ventana
    window.addEventListener('resize', () => this.checkIfMobile());
  }

  private checkIfMobile(): void {
    const mobile = window.innerWidth < 1024; // mismo breakpoint 'lg' que usas
    this.isMobileSource.next(mobile);
  }

  // Métodos para cambiar el estado
  toggle(): void {
    this.sidebarOpenSource.next(!this.sidebarOpenSource.value);
  }

  open(): void {
    this.sidebarOpenSource.next(true);
  }

  close(): void {
    this.sidebarOpenSource.next(false);
  }

  // Métodos para obtener el valor actual (si necesitas sincrónico)
  get isOpen(): boolean {
    return this.sidebarOpenSource.value;
  }

  get isMobileNow(): boolean {
    return this.isMobileSource.value;
  }
}