import { Component, computed, inject, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import { GroupRole, Member, MemberStatus, MemberStatusAction } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { POSITION_LABEL, STATUS_LABEL } from '../../member-labels';
import { MemberApiService } from '../../services/member-api.service';

type StatusFilter = MemberStatus | 'ALL';

interface StatusOption {
  action: MemberStatusAction;
  label: string;
  confirm: boolean;
}

const OPTIONS_BY_STATUS: Record<MemberStatus, StatusOption[]> = {
  ACTIVE: [
    { action: 'PUT_ON_LEAVE', label: 'Licença', confirm: false },
    { action: 'DEACTIVATE', label: 'Inativar', confirm: true },
  ],
  ON_LEAVE: [
    { action: 'RETURN_FROM_LEAVE', label: 'Voltar da licença', confirm: false },
    { action: 'DEACTIVATE', label: 'Inativar', confirm: true },
  ],
  INACTIVE: [{ action: 'REACTIVATE', label: 'Reativar', confirm: false }],
};

const normalize = (text: string): string =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

@Component({
  selector: 'app-members-list',
  standalone: false,
  styleUrl: './members-list.scss',
  templateUrl: './members-list.html',
})
export class MembersList {
  private readonly api = inject(MemberApiService);

  protected readonly isManager = inject(GroupSessionService).isManager;
  protected readonly positionLabel = POSITION_LABEL;
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly filters: { value: StatusFilter; label: string }[] = [
    { value: 'ACTIVE', label: 'Ativos' },
    { value: 'ON_LEAVE', label: 'Em licença' },
    { value: 'INACTIVE', label: 'Inativos' },
    { value: 'ALL', label: 'Todos' },
  ];

  protected readonly members = signal<Member[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly statusFilter = signal<StatusFilter>('ACTIVE');
  protected readonly search = signal('');
  protected readonly pending = signal<{ id: string; action: MemberStatusAction } | null>(null);
  protected readonly busyId = signal<string | null>(null);

  protected readonly linkPendingId = signal<string | null>(null); // NOVO
  protected readonly linkedNotice = signal<string | null>(null); // NOVO

  protected readonly roles = signal<Map<string, GroupRole>>(new Map()); // NOVO
  protected readonly rolePendingId = signal<string | null>(null); // NOVO

  /** Ids de quem autorizou ser cobrado pelo WhatsApp. */ // NOVO
  protected readonly consents = signal<Set<string>>(new Set()); // NOVO

  protected readonly counts = computed(() => {
    const all = this.members();
    return {
      ALL: all.length,
      ACTIVE: all.filter((member) => member.status === 'ACTIVE').length,
      ON_LEAVE: all.filter((member) => member.status === 'ON_LEAVE').length,
      INACTIVE: all.filter((member) => member.status === 'INACTIVE').length,
    } satisfies Record<StatusFilter, number>;
  });

  protected readonly visible = computed(() => {
    const filter = this.statusFilter();
    const term = normalize(this.search().trim());
    return this.members()
      .filter((member) => filter === 'ALL' || member.status === filter)
      .filter((member) => term === '' || normalize(member.fullName).includes(term))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'pt-BR'));
  });

  constructor() {
    this.load();
    if (this.isManager()) { // NOVO
      this.loadRoles(); // NOVO
      this.loadConsents(); // NOVO
    } // NOVO
  }

  /** O papel de cada pessoa com conta. Se falhar, a lista segue sem os botões de papel. */ // NOVO
  private loadRoles(): void { // NOVO
    this.api.roles().subscribe({ // NOVO
      next: (list) => this.roles.set(new Map(list.map((item) => [item.memberId, item.role]))), // NOVO
      error: () => this.roles.set(new Map()), // NOVO
    }); // NOVO
  } // NOVO

  /** Quem autorizou cobrança pelo WhatsApp. Se falhar, a caixa aparece desmarcada. */ // NOVO
  private loadConsents(): void { // NOVO
    this.api.collectionConsents().subscribe({ // NOVO
      next: (list) => this.consents.set(new Set(list.filter((item) => item.whatsapp).map((item) => item.memberId))), // NOVO
      error: () => this.consents.set(new Set()), // NOVO
    }); // NOVO
  } // NOVO

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api.list().subscribe({
      next: (members) => {
        this.members.set(members);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(problemMessage(error, 'Não foi possível carregar os membros.'));
        this.loading.set(false);
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected optionsFor(member: Member): StatusOption[] {
    return OPTIONS_BY_STATUS[member.status];
  }

  protected isPending(member: Member, option: StatusOption): boolean {
    const pending = this.pending();
    return pending?.id === member.id && pending.action === option.action;
  }

  /** Ações destrutivas pedem uma segunda confirmação na própria tela. */
  protected request(member: Member, option: StatusOption): void {
    this.actionError.set(null);
    if (option.confirm && !this.isPending(member, option)) {
      this.pending.set({ id: member.id, action: option.action });
      return;
    }
    this.apply(member, option.action);
  }

  /** Vincular a própria conta não tem "desfazer" na tela: pede uma segunda confirmação. */ // NOVO
  protected requestLinkMe(member: Member): void { // NOVO
    this.actionError.set(null); // NOVO
    this.linkedNotice.set(null); // NOVO
    if (this.linkPendingId() !== member.id) { // NOVO
      this.linkPendingId.set(member.id); // NOVO
      return; // NOVO
    } // NOVO
    this.linkPendingId.set(null); // NOVO
    this.busyId.set(member.id); // NOVO
    this.api.linkMyAccount(member.id).subscribe({ // NOVO
      next: (updated) => { // NOVO
        this.members.update((list) => list.map((item) => (item.id === updated.id ? updated : item))); // NOVO
        this.linkedNotice.set(`Sua conta agora está vinculada ao cadastro de ${updated.fullName}.`); // NOVO
        this.busyId.set(null); // NOVO
      }, // NOVO
      error: (error: unknown) => { // NOVO
        this.actionError.set(problemMessage(error, 'Não foi possível vincular sua conta.')); // NOVO
        this.busyId.set(null); // NOVO
      }, // NOVO
    }); // NOVO
  } // NOVO

  protected cancelLinkMe(): void { // NOVO
    this.linkPendingId.set(null); // NOVO
  } // NOVO

  protected roleOf(member: Member): GroupRole | null { // NOVO
    return this.roles().get(member.id) ?? null; // NOVO
  } // NOVO

  /** Mudar papel pede uma segunda confirmação, porque muda quem administra o grupo. */ // NOVO
  protected requestRoleChange(member: Member): void { // NOVO
    const current = this.roleOf(member); // NOVO
    if (current === null) { // NOVO
      return; // NOVO
    } // NOVO
    this.actionError.set(null); // NOVO
    if (this.rolePendingId() !== member.id) { // NOVO
      this.rolePendingId.set(member.id); // NOVO
      return; // NOVO
    } // NOVO
    this.rolePendingId.set(null); // NOVO
    this.busyId.set(member.id); // NOVO
    const next: GroupRole = current === 'MANAGER' ? 'MEMBER' : 'MANAGER'; // NOVO
    this.api.changeRole(member.id, next).subscribe({ // NOVO
      next: (updated) => { // NOVO
        this.roles.update((map) => new Map(map).set(updated.memberId, updated.role)); // NOVO
        this.busyId.set(null); // NOVO
      }, // NOVO
      error: (error: unknown) => { // NOVO
        this.actionError.set(problemMessage(error, 'Não foi possível mudar o papel.')); // NOVO
        this.busyId.set(null); // NOVO
      }, // NOVO
    }); // NOVO
  } // NOVO

  protected hasConsent(member: Member): boolean { // NOVO
    return this.consents().has(member.id); // NOVO
  } // NOVO

  /** Marca ou desmarca a autorização. Se o back recusar, a caixa volta ao estado anterior. */ // NOVO
  protected toggleConsent(member: Member, input: HTMLInputElement): void { // NOVO
    this.actionError.set(null); // NOVO
    this.busyId.set(member.id); // NOVO
    this.api.setCollectionConsent(member.id, input.checked).subscribe({ // NOVO
      next: (saved) => { // NOVO
        this.consents.update((set) => { // NOVO
          const next = new Set(set); // NOVO
          if (saved.whatsapp) { // NOVO
            next.add(saved.memberId); // NOVO
          } else { // NOVO
            next.delete(saved.memberId); // NOVO
          } // NOVO
          return next; // NOVO
        }); // NOVO
        this.busyId.set(null); // NOVO
      }, // NOVO
      error: (error: unknown) => { // NOVO
        input.checked = this.hasConsent(member); // NOVO
        this.actionError.set(problemMessage(error, 'Não foi possível salvar a autorização.')); // NOVO
        this.busyId.set(null); // NOVO
      }, // NOVO
    }); // NOVO
  } // NOVO

  protected cancelRoleChange(): void { // NOVO
    this.rolePendingId.set(null); // NOVO
  } // NOVO

  protected cancelPending(): void {
    this.pending.set(null);
  }

  private apply(member: Member, action: MemberStatusAction): void {
    this.pending.set(null);
    this.busyId.set(member.id);
    this.api.changeStatus(member.id, action).subscribe({
      next: (updated) => {
        this.members.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.busyId.set(null);
      },
      error: (error: unknown) => {
        this.actionError.set(problemMessage(error));
        this.busyId.set(null);
      },
    });
  }
}
