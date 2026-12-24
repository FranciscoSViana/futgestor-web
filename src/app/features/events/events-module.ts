import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { EventForm } from './components/event-form/event-form';
import { EventsRoutingModule } from './events-routing-module';
import { EventAgendaPage } from './pages/event-agenda/event-agenda'; // NOVO
import { EventDetailPage } from './pages/event-detail/event-detail';
import { EventsPage } from './pages/events/events';

@NgModule({
    declarations: [EventsPage, EventDetailPage, EventForm, EventAgendaPage],
    imports: [SharedModule, ReactiveFormsModule, EventsRoutingModule],
})
export class EventsModule { }
