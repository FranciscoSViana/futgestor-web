import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Exemptions } from './pages/exemptions/exemptions';
import { PlanLayout } from './pages/plan-layout/plan-layout';
import { PlanOverview } from './pages/plan-overview/plan-overview';
import { Surcharges } from './pages/surcharges/surcharges';
import { Venues } from './pages/venues/venues';

const routes: Routes = [
    {
        path: '',
        component: PlanLayout,
        children: [
            { path: '', pathMatch: 'full', component: PlanOverview },
            { path: 'surcharges', title: 'Acréscimos - FutGestor', component: Surcharges },
            { path: 'exemptions', title: 'Isenções - FutGestor', component: Exemptions },
            { path: 'venues', title: 'Quadras - FutGestor', component: Venues },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class PlanRoutingModule { }
