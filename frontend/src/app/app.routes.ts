import { Routes } from '@angular/router';
import { authGuard } from './guard/auth.guard';
import { AdminComponent } from './layouts/admin/admin.component';
import { OperarioComponent } from './layouts/operario/operario/operario.component';
import { roleGuard } from './guard/role.guard';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),

    },
    {
        path: 'login',
        loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
    },
    {
        path: 'operario',
        component: OperarioComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['operario'] },
        children: [
            {
                path: 'dashboard',
                loadComponent: () => import('./pages/panel-operario/panel-operario.component').then(m => m.PanelOperarioComponent)
            }
        ]
    },
    {
        path: 'admin',
        component: AdminComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['admin'] },
        children: [
            {
                path: 'usuarios',
                loadComponent: () => import('./pages/usuarios/usuarios.component').then(m => m.UsuariosComponent),
            },
            {
                path: 'proceso',
                loadComponent: () => import('./pages/proceso/proceso.component').then(m => m.ProcesoComponent),
            },
            {
                path: 'inyectoras',
                loadComponent: () => import('./pages/inyectoras/inyectoras.component').then(m => m.InyectorasComponent),
            },
            {
                path: 'defectos-canales',
                loadComponent: () => import('./pages/defectos-canales/defectos-canales.component').then(m => m.DefectosCanalesComponent),
            },
            {
                path: 'dashboard',
                loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
            },
            {
                path: 'control-hidratacion',
                loadComponent: () => import('./pages/control-hidratacion/control-hidratacion.component').then(m => m.ControlHidratacionComponent),
            },
            {
                path: 'retencion-despresado',
                loadComponent: () => import('./pages/retencion-despresado/retencion-despresado.component').then(m => m.RetencionDespresadoComponent),
            },
            {
                path: 'retencion-entero',
                loadComponent: () => import('./pages/retencion-entero/retencion-entero.component').then(m => m.RetencionEnteroComponent),
            }
        ]
    }
];
