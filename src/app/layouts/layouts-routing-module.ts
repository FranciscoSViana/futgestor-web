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
      {
        path: 'plan', // NOVO
        title: 'Plano - FutGestor',
        loadChildren: () => import('../features/plan/plan-module').then((m) => m.PlanModule),
      },
      {
        path: 'billing', // NOVO
        title: 'Cobranças - FutGestor',
        loadChildren: () => import('../features/billing/billing-module').then((m) => m.BillingModule),
      },
      {
        path: 'events', // NOVO
        title: 'Eventos - FutGestor', // NOVO
        loadChildren: () => import('../features/events/events-module').then((m) => m.EventsModule), // NOVO
      }, // NOVO
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class LayoutsRoutingModule { }
