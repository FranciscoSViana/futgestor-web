import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { managerGuard } from '../../core/guards/manager-guard';
import { EventDetailPage } from './pages/event-detail/event-detail';
import { EventsPage } from './pages/events/events';

const routes: Routes = [
    { path: '', component: EventsPage, canActivate: [managerGuard] },
    { path: ':eventId', title: 'Evento - FutGestor', component: EventDetailPage, canActivate: [managerGuard] },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class EventsRoutingModule { }
