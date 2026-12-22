import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MainLayout } from './main-layout/main-layout';

const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Início - FutGestor',
        loadChildren: () =>
          import('../features/dashboard/dashboard-module').then((m) => m.DashboardModule),
      },
      {
        path: 'members', // NOVO
        title: 'Membros - FutGestor',
        loadChildren: () =>
          import('../features/members/members-module').then((m) => m.MembersModule),
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class LayoutsRoutingModule { }
