import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage } from '../../../../core/http/problem-message';
import { Charge, MemberStatement } from '../../../../core/models/billing';
import { EventSummary } from '../../../../core/models/event';
import { Member } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { formatDate, today } from '../../../../core/util/dates';
import { eventTypeLabel } from '../../../../core/util/event-labels';
import { formatMoney, formatMonth } from '../../../../core/util/money';
import { currentMonth } from '../../../../core/util/validators';
import { BillingApiService } from '../../../billing/services/billing-api.service';
import { EventApiService } from '../../../events/services/event-api.service';
import { MemberApiService } from '../../../members/services/member-api.service';

type Load = 'loading' | 'ready' | 'error';

/**
 * Início. Gestor: resumo do mês, quem está em aberto e próximos eventos.
 * Membro: o próprio saldo e as cobranças em aberto.
 */
@Component({
  selector: 'app-dashboard-home',
  standalone: false,
  styleUrl: './dashboard-home.scss',
  templateUrl: './dashboard-home.html',
})
export class DashboardHome {
  private readonly billing = inject(BillingApiService);
  private readonly membersApi = inject(MemberApiService);
  private readonly eventsApi = inject(EventApiService);
  private readonly session = inject(GroupSessionService);

  protected readonly isManager = this.session.isManager;
  protected readonly money = formatMoney;
  protected readonly date = formatDate;
  protected readonly typeLabel = eventTypeLabel;
  protected readonly monthLabel = formatMonth(currentMonth());
  protected readonly slug = computed(() => this.session.current()?.groupSlug ?? '');

  protected readonly firstName = computed(() => (this.session.current()?.fullName ?? '').trim().split(/\s+/)[0] ?? '');
  protected readonly todayLabel = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  protected readonly state = signal<Load>('loading');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly notLinked = signal(false);

  // gestor
  protected readonly charges = signal<Charge[]>([]);
  protected readonly members = signal<Member[]>([]);
  protected readonly events = signal<EventSummary[]>([]);
  protected readonly eventsFailed = signal(false);
  // membro
  protected readonly statement = signal<MemberStatement | null>(null);

  private readonly names = computed(() => new Map(this.members().map((member) => [member.id, member.fullName])));
  protected readonly activeMembers = computed(() => this.members().filter((member) => member.status === 'ACTIVE').length);

  protected readonly totals = computed(() => {
    const live = this.charges().filter((charge) => charge.status !== 'CANCELLED');
    const sum = (pick: (charge: Charge) => number) => live.reduce((acc, charge) => acc + pick(charge), 0);
    return { total: sum((c) => c.total), paid: sum((c) => c.paidAmount), outstanding: sum((c) => c.outstanding) };
  });

  /** Percentual recebido do que foi cobrado no mês (0 a 100). */
  protected readonly percentPaid = computed(() => {
    const { total, paid } = this.totals();
    return total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  });

  /** Cobranças ainda não quitadas, as mais antigas primeiro. */
  protected readonly pending = computed(() =>
    this.charges()
      .filter((charge) => (charge.status === 'OPEN' || charge.status === 'PARTIALLY_PAID') && charge.outstanding > 0)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  );
  protected readonly pendingTop = computed(() => this.pending().slice(0, 5));

  protected readonly upcoming = computed(() =>
    this.events()
      .filter((event) => event.date >= today())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3),
  );

  protected readonly myPending = computed(() =>
    (this.statement()?.charges ?? []).filter(
      (charge) => charge.outstanding > 0 && charge.status !== 'CANCELLED' && charge.status !== 'PAID',
    ),
  );

  constructor() {
    if (this.isManager()) {
      this.loadManager();
    } else {
      this.loadMember();
    }
  }

  protected nameOf(memberId: string): string {
    return this.names().get(memberId) ?? 'Membro';
  }

  protected overdue(charge: { dueDate: string }): boolean {
    return charge.dueDate < today();
  }

  protected reload(): void {
    this.state.set('loading');
    this.errorMessage.set(null);
    if (this.isManager()) {
      this.loadManager();
    } else {
      this.loadMember();
    }
  }

  private loadManager(): void {
    this.membersApi.list().subscribe({ next: (members) => this.members.set(members), error: () => undefined });
    this.eventsApi.list().subscribe({
      next: (events) => {
        this.events.set(events);
        this.eventsFailed.set(false);
      },
      error: () => this.eventsFailed.set(true),
    });
    this.billing.listCharges(currentMonth()).subscribe({
      next: (charges) => {
        this.charges.set(charges);
        this.state.set('ready');
      },
      error: (error: unknown) => this.fail(error, 'Não foi possível carregar o resumo do mês.'),
    });
  }

  private loadMember(): void {
    this.billing.myStatement().subscribe({
      next: (statement) => {
        this.statement.set(statement);
        this.notLinked.set(false);
        this.state.set('ready');
      },
      error: (error: unknown) => {
        const code = error instanceof HttpErrorResponse ? (error.error as { code?: string } | null)?.code : null;
        if (code === 'MEMBER_NOT_LINKED') {
          this.notLinked.set(true);
          this.state.set('ready');
        } else {
          this.fail(error, 'Não foi possível carregar o seu saldo.');
        }
      },
    });
  }

  private fail(error: unknown, fallback: string): void {
    this.errorMessage.set(problemMessage(error, fallback));
    this.state.set('error');
  }
}
