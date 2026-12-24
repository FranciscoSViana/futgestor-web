import { inject, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppConfigService } from './core/config/app-config.service';
import { authGuard } from './core/guards/auth-guard';
import { groupGuard } from './core/guards/group-guard';
import { homeGuard } from './core/guards/home-guard'; // NOVO

const defaultGroupPath = (): string => `/g/${inject(AppConfigService).defaultGroupSlug}`;

const routes: Routes = [
  // NOVO: a raiz decide o destino (login, seletor de grupo ou o grupo único).
  { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] }, // NOVO
  {
    path: '', // /login, /convite, /grupos e /sem-acesso
    loadChildren: () => import('./features/auth/auth-module').then((m) => m.AuthModule),
  },
  {
    // Guards do pai rodam antes dos do filho: primeiro a sessão, depois o vínculo com o grupo.
    path: 'g/:slug',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        canActivate: [groupGuard],
        loadChildren: () => import('./layouts/layouts-module').then((m) => m.LayoutsModule),
      },
    ],
  },
  { path: '**', redirectTo: defaultGroupPath },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule { }
