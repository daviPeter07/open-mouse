import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'open-mouse',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'mouse/:id',
    title: 'Configurar mouse · open-mouse',
    loadComponent: () => import('./features/config/config-page').then((m) => m.ConfigPage),
  },
  { path: '**', redirectTo: '' },
];
