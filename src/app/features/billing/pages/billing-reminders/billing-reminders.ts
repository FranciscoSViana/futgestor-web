import { Component, computed, inject, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import {
    DEFAULT_GROUP_TEMPLATE,
    DEFAULT_INDIVIDUAL_TEMPLATE,
    NotificationSettings,
} from '../../../../core/models/billing-notification';
import {
    GROUP_FIELDS,
    INDIVIDUAL_FIELDS,
    TemplateField,
    describeOffsets,
    parseOffsets,
    previewMessage,
    templateError,
    toDisplay,
    toStored,
} from '../../../../core/util/reminder-settings';
import { BillingNotificationApiService } from '../../services/billing-notification-api.service';

/** Configuração dos lembretes: quais mensagens existem, em que dias valem e o texto de cada uma. Só gestor. */
@Component({
    selector: 'app-billing-reminders',
    standalone: false,
    styleUrl: './billing-reminders.scss',
    templateUrl: './billing-reminders.html',
})
export class BillingRemindersPage {
    private readonly api = inject(BillingNotificationApiService);

    protected readonly groupFields = GROUP_FIELDS;
    protected readonly individualFields = INDIVIDUAL_FIELDS;

    protected readonly loading = signal(true);
    protected readonly saving = signal(false);
    protected readonly error = signal<string | null>(null);
    protected readonly saved = signal(false);

    protected readonly loaded = signal<NotificationSettings | null>(null);
    protected readonly groupEnabled = signal(true);
    protected readonly individualEnabled = signal(false);
    protected readonly offsetsText = signal('');
    /** Textos como o gestor vê: já preenchidos, com [Nome], [Valor]... no lugar dos campos. */
    protected readonly groupText = signal(toDisplay(DEFAULT_GROUP_TEMPLATE, GROUP_FIELDS));
    protected readonly individualText = signal(toDisplay(DEFAULT_INDIVIDUAL_TEMPLATE, INDIVIDUAL_FIELDS));

    protected readonly offsets = computed(() => parseOffsets(this.offsetsText()));
    protected readonly offsetsSummary = computed(() => {
        const offsets = this.offsets();
        return offsets === null ? '' : describeOffsets(offsets);
    });
    protected readonly groupError = computed(() => templateError(this.groupText(), GROUP_FIELDS, true));
    protected readonly individualError = computed(() =>
        templateError(this.individualText(), INDIVIDUAL_FIELDS, false),
    );
    protected readonly canSave = computed(
        () =>
            this.loaded() !== null &&
            !this.saving() &&
            this.offsets() !== null &&
            this.groupError() === null &&
            this.individualError() === null,
    );

    protected readonly groupPreview = computed(() => previewMessage(this.groupText(), GROUP_FIELDS));
    protected readonly individualPreview = computed(() => previewMessage(this.individualText(), INDIVIDUAL_FIELDS));

    constructor() {
        this.load();
    }

    protected load(): void {
        this.loading.set(true);
        this.error.set(null);
        this.api.settings().subscribe({
            next: (settings) => {
                this.apply(settings);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar as configurações.'));
                this.loading.set(false);
            },
        });
    }

    private apply(settings: NotificationSettings): void {
        this.loaded.set(settings);
        this.groupEnabled.set(settings.groupMessageEnabled);
        this.individualEnabled.set(settings.individualMessageEnabled);
        this.offsetsText.set(settings.reminderOffsets.join(', '));
        this.groupText.set(toDisplay(settings.groupTemplate ?? DEFAULT_GROUP_TEMPLATE, GROUP_FIELDS));
        this.individualText.set(
            toDisplay(settings.individualTemplate ?? DEFAULT_INDIVIDUAL_TEMPLATE, INDIVIDUAL_FIELDS),
        );
    }

    protected text(event: Event): string {
        return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    }

    protected edited(): void {
        this.saved.set(false);
    }

    /** Encaixa [Campo] na posição do cursor (ou no fim, se o campo nunca recebeu o cursor). */
    protected insert(area: HTMLTextAreaElement, field: TemplateField, target: 'group' | 'individual'): void {
        const tag = `[${field.label}]`;
        const start = area.selectionStart ?? area.value.length;
        const end = area.selectionEnd ?? start;
        const value = area.value.slice(0, start) + tag + area.value.slice(end);
        (target === 'group' ? this.groupText : this.individualText).set(value);
        area.value = value;
        const cursor = start + tag.length;
        area.focus();
        area.setSelectionRange(cursor, cursor);
        this.edited();
    }

    protected restoreGroup(): void {
        this.groupText.set(toDisplay(DEFAULT_GROUP_TEMPLATE, GROUP_FIELDS));
        this.edited();
    }

    protected restoreIndividual(): void {
        this.individualText.set(toDisplay(DEFAULT_INDIVIDUAL_TEMPLATE, INDIVIDUAL_FIELDS));
        this.edited();
    }

    /** Texto igual ao sugerido (ou vazio) vai como null: o grupo continua acompanhando o texto padrão do app. */
    private toStoredOrNull(display: string, fields: readonly TemplateField[], standard: string): string | null {
        const stored = toStored(display.trim(), fields);
        return stored === '' || stored === standard ? null : stored;
    }

    protected save(): void {
        const base = this.loaded();
        const offsets = this.offsets();
        if (!this.canSave() || base === null || offsets === null) {
            return;
        }
        this.saving.set(true);
        this.error.set(null);
        this.saved.set(false);
        this.api
            .update({
                groupMessageEnabled: this.groupEnabled(),
                individualMessageEnabled: this.individualEnabled(),
                // E-mail e SMS ainda não têm tela: o valor atual é preservado.
                emailEnabled: base.emailEnabled,
                smsEnabled: base.smsEnabled,
                reminderOffsets: offsets,
                groupTemplate: this.toStoredOrNull(this.groupText(), GROUP_FIELDS, DEFAULT_GROUP_TEMPLATE),
                individualTemplate: this.toStoredOrNull(
                    this.individualText(),
                    INDIVIDUAL_FIELDS,
                    DEFAULT_INDIVIDUAL_TEMPLATE,
                ),
            })
            .subscribe({
                next: (settings) => {
                    this.apply(settings);
                    this.saving.set(false);
                    this.saved.set(true);
                },
                error: (error: unknown) => {
                    this.error.set(problemMessage(error, 'Não foi possível salvar.'));
                    this.saving.set(false);
                },
            });
    }
}
