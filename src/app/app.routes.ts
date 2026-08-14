import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'pokedex',
  },
  {
    path: 'pokedex',
    loadComponent: () =>
      import('./pokedex/pokedex-page/pokedex-page.component').then((m) => m.PokedexPage),
  },
  {
    path: 'teams',
    loadComponent: () =>
      import('./teams/teams-page/teams-page.component').then((m) => m.TeamsPage),
  },
  {
    path: '**',
    redirectTo: 'pokedex',
  },
];
