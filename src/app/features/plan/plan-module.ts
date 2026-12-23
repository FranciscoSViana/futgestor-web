import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { Exemptions } from './pages/exemptions/exemptions';
import { PlanLayout } from './pages/plan-layout/plan-layout';
import { PlanOverview } from './pages/plan-overview/plan-overview';
import { Surcharges } from './pages/surcharges/surcharges';
import { Venues } from './pages/venues/venues';
import { PlanRoutingModule } from './plan-routing-module';

@NgModule({
    declarations: [PlanLayout, PlanOverview, Surcharges, Exemptions, Venues],
    imports: [SharedModule, ReactiveFormsModule, PlanRoutingModule],
})
export class PlanModule { }
