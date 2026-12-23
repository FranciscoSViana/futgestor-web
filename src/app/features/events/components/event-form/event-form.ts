import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder } from '@angular/forms';
import { EventDetail, EventInput, EventType } from '../../../../core/models/event';
import { isIsoDate, moneyInput, today } from '../../../../core/util/dates';
import { EVENT_TYPES } from '../../../../core/util/event-labels';
import { parseMoney } from '../../../../core/util/money';

/** Formulário de evento, usado para criar (lista) e editar (detalhe). */
@Component({
    selector: 'app-event-form',
    standalone: false,
    styleUrl: './event-form.scss',
    templateUrl: './event-form.html',
})
export class EventForm implements OnInit {
    private readonly formBuilder = inject(NonNullableFormBuilder);

    /** Evento a editar; sem ele, o formulário nasce vazio (cadastro). */
    readonly event = input<EventDetail | null>(null);
    readonly saving = input(false);
    readonly serverError = input<string | null>(null);
    readonly submitLabel = input('Salvar');

    readonly save = output<EventInput>();
    readonly cancel = output<void>();

    protected readonly types = EVENT_TYPES;
    protected readonly invalid = signal<string | null>(null);

    protected readonly form = this.formBuilder.group({
        type: 'BARBECUE' as EventType,
        title: '',
        date: today(),
        location: '',
        notes: '',
        cost: '',
    });

    ngOnInit(): void {
        const current = this.event();
        if (current) {
            this.form.reset({
                type: current.type,
                title: current.title,
                date: current.date,
                location: current.location ?? '',
                notes: current.notes ?? '',
                cost: current.totalCost > 0 ? moneyInput(current.totalCost) : '',
            });
        }
    }

    protected submit(): void {
        if (this.saving()) {
            return;
        }
        const value = this.form.getRawValue();
        const title = value.title.trim();
        const location = value.location.trim();
        const notes = value.notes.trim();
        const costText = value.cost.trim();
        const cost = costText === '' ? 0 : parseMoney(costText);

        if (title.length < 2 || title.length > 80) {
            this.invalid.set('Informe o título (de 2 a 80 caracteres).');
        } else if (!isIsoDate(value.date)) {
            this.invalid.set('Informe uma data válida.');
        } else if (cost === null) {
            this.invalid.set('Informe o custo com até 2 casas (ex.: 450,00) ou deixe em branco.');
        } else if (location.length > 120) {
            this.invalid.set('O local pode ter no máximo 120 caracteres.');
        } else if (notes.length > 500) {
            this.invalid.set('A observação pode ter no máximo 500 caracteres.');
        } else {
            this.invalid.set(null);
            this.save.emit({
                type: value.type,
                title,
                date: value.date,
                location: location === '' ? null : location,
                notes: notes === '' ? null : notes,
                totalCost: cost,
            });
        }
    }
}
