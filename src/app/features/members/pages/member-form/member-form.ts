import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { problemMessage } from '../../../../core/http/problem-message';
import { Member, MemberInput, MemberPosition } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { POSITION_LABEL } from '../../member-labels';
import { MemberApiService } from '../../services/member-api.service';

@Component({
  selector: 'app-member-form',
  standalone: false,
  styleUrl: './member-form.scss',
  templateUrl: './member-form.html',
})
export class MemberForm {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly api = inject(MemberApiService);
  private readonly router = inject(Router);
  private readonly groupSession = inject(GroupSessionService);

  private readonly memberId = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly editing = this.memberId !== null;
  protected readonly positions: { value: MemberPosition; label: string }[] = [
    { value: 'OUTFIELD', label: POSITION_LABEL.OUTFIELD },
    { value: 'GOALKEEPER', label: POSITION_LABEL.GOALKEEPER },
  ];

  protected readonly form = this.formBuilder.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: ['', [Validators.maxLength(20)]],
    position: ['OUTFIELD' as MemberPosition],
    joinedOn: ['', this.editing ? [Validators.required] : []],
    notes: ['', [Validators.maxLength(500)]],
  });

  protected readonly loading = signal(this.editing);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    if (this.memberId) {
      this.api.get(this.memberId).subscribe({
        next: (member) => {
          this.fill(member);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.errorMessage.set(problemMessage(error, 'Não foi possível carregar o membro.'));
          this.loading.set(false);
        },
      });
    }
  }

  protected submit(): void {
    if (this.submitting() || this.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const request = this.memberId
      ? this.api.update(this.memberId, this.input())
      : this.api.register(this.input());
    request.subscribe({
      next: () => void this.router.navigate(this.listPath()),
      error: (error: unknown) => {
        this.errorMessage.set(problemMessage(error));
        this.submitting.set(false);
      },
    });
  }

  protected listPath(): string[] {
    return ['/g', this.groupSession.current()?.groupSlug ?? '', 'members'];
  }

  private input(): MemberInput {
    const value = this.form.getRawValue();
    return {
      fullName: value.fullName.trim(),
      phone: value.phone.trim() || null,
      position: value.position,
      joinedOn: value.joinedOn || null,
      notes: value.notes.trim() || null,
    };
  }

  private fill(member: Member): void {
    this.form.setValue({
      fullName: member.fullName,
      phone: member.phone ?? '',
      position: member.position,
      joinedOn: member.joinedOn,
      notes: member.notes ?? '',
    });
  }
}
