import { Component } from '@angular/core';

/** Moldura do módulo Plano: abas no topo e a página escolhida embaixo. */
@Component({
    selector: 'app-plan-layout',
    standalone: false,
    styleUrl: './plan-layout.scss',
    templateUrl: './plan-layout.html',
})
export class PlanLayout {
    protected readonly tabs = [
        { label: 'Valores', path: '.', exact: true },
        { label: 'Acréscimos', path: 'surcharges', exact: false },
        { label: 'Isenções', path: 'exemptions', exact: false },
        { label: 'Quadras', path: 'venues', exact: false },
    ];
}
