import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { SidebarService } from '../../services/sidebar/sidebar.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    NavbarComponent,
    FooterComponent
  ],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent {

  sidebarOpen = true;
  isMobile = false;
  // estado del sidebar
  constructor(private sidebarService: SidebarService) {
    this.sidebarService.sidebarOpen$.subscribe(
      value => this.sidebarOpen = value
    );
    // estado de mobile
    this.checkMobile();
    window.addEventListener('resize', () => this.checkMobile());
  }
  // verifica si es mobile
  checkMobile() {
    this.isMobile = window.innerWidth < 768;
  }
}
