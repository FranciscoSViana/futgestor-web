import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { catchError, map, Observable, of, throwError } from 'rxjs';
import {
    BillingMonth,
    BillingMonths,
    Charge,
    DownloadedFile,
    ExportFormat,
    GenerateResult,
    ImportOpeningBalancesResult,
    MemberStatement,
    MonthSettingInput,
    OpeningBalanceInput,
    PaymentInput,
    PaymentResult,
    RegenerateResult,
} from '../../../core/models/billing';
import { Member } from '../../../core/models/member';
import { GroupUrlService } from '../../../core/services/group-url.service';
import { readBlobError } from '../../../core/http/blob-error';
import { fileNameOf } from '../../../core/util/download';

/** Cliente de /g/{slug}/billing. Leitura de cobranças: qualquer membro; o resto: só gestor (o back confere). */
@Service()
export class BillingApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    listCharges(month: string): Observable<Charge[]> {
        return this.http.get<Charge[]>(this.urls.url(`billing/months/${month}/charges`));
    }

    /** Cadastro de membro ligado ao usuário logado; 404 MEMBER_NOT_LINKED se não houver. */
    myMember(): Observable<Member> {
        return this.http.get<Member>(this.urls.url('members/me'));
    }

    listMonths(): Observable<BillingMonths> {
        return this.http.get<BillingMonths>(this.urls.url('billing/months'));
    }

    generate(month: string): Observable<GenerateResult> {
        return this.http.post<GenerateResult>(this.urls.url(`billing/months/${month}/generate`), {});
    }

    regenerate(month: string, chargeDifference: boolean, adjustmentDueDate: string | null): Observable<RegenerateResult> {
        return this.http.post<RegenerateResult>(this.urls.url(`billing/months/${month}/regenerate`), {
            chargeDifference,
            adjustmentDueDate,
        });
    }

    closeMonth(month: string, reason: string | null): Observable<BillingMonth> {
        return this.http.post<BillingMonth>(this.urls.url(`billing/months/${month}/close`), { reason });
    }

    reopenMonth(month: string, reason: string): Observable<BillingMonth> {
        return this.http.post<BillingMonth>(this.urls.url(`billing/months/${month}/reopen`), { reason });
    }

    setMemberSetting(month: string, memberId: string, input: MonthSettingInput): Observable<void> {
        return this.http.put<void>(
            this.urls.url(`billing/months/${month}/members/${encodeURIComponent(memberId)}/setting`),
            input,
        );
    }

    updateDueDay(dueDay: number): Observable<void> {
        return this.http.put<void>(this.urls.url('billing/settings'), { dueDay });
    }

    recordPayment(input: PaymentInput): Observable<PaymentResult> {
        return this.http.post<PaymentResult>(this.urls.url('billing/payments'), input);
    }

    cancelCharge(chargeId: string): Observable<{ chargeId: string; status: string }> {
        return this.http.post<{ chargeId: string; status: string }>(
            this.urls.url(`billing/charges/${encodeURIComponent(chargeId)}/cancel`),
            {},
        );
    }

    statement(memberId: string): Observable<MemberStatement> {
        return this.http.get<MemberStatement>(this.urls.url(`billing/members/${encodeURIComponent(memberId)}/statement`));
    }

    /** Extrato do próprio membro; 404 MEMBER_NOT_LINKED se a conta não tem cadastro vinculado. */ // NOVO
    myStatement(): Observable<MemberStatement> { // NOVO
        return this.http.get<MemberStatement>(this.urls.url('billing/me/statement')); // NOVO
    } // NOVO

    reverseEntry(entryId: string, occurredOn: string | null, note: string | null): Observable<unknown> {
        return this.http.post(this.urls.url(`billing/ledger-entries/${encodeURIComponent(entryId)}/reversal`), {
            occurredOn,
            note,
        });
    }

    setOpeningBalance(input: OpeningBalanceInput): Observable<unknown> {
        return this.http.post(this.urls.url('billing/opening-balances'), input);
    }

    /** Exporta as cobranças do mês em CSV ou PDF (gestor). */ // NOVO
    exportMonth(month: string, format: ExportFormat): Observable<DownloadedFile> { // NOVO
        return this.download(`billing/months/${month}/export`, format, `cobrancas-${month}.${format}`); // NOVO
    } // NOVO

    /** Exporta o extrato de um membro em CSV ou PDF (gestor). */ // NOVO
    exportStatement(memberId: string, format: ExportFormat): Observable<DownloadedFile> { // NOVO
        return this.download( // NOVO
            `billing/members/${encodeURIComponent(memberId)}/statement/export`, // NOVO
            format, // NOVO
            `extrato.${format}`, // NOVO
        ); // NOVO
    } // NOVO

    /** Modelo de CSV com todos os membros, para preencher o saldo inicial. */ // NOVO
    openingBalanceTemplate(): Observable<DownloadedFile> { // NOVO
        return this.http // NOVO
            .get(this.urls.url('billing/opening-balances/template'), { observe: 'response', responseType: 'blob' }) // NOVO
            .pipe(map((response) => this.toFile(response, 'saldo-inicial-modelo.csv')), readBlobError()); // NOVO
    } // NOVO

    /** // NOVO
     * Valida (confirm = false) ou grava (confirm = true) o CSV de saldo inicial. O back responde 422 com a lista // NOVO
     * de erros por linha quando o arquivo é inválido; isso volta como resultado normal (`valid: false`). // NOVO
     */ // NOVO
    importOpeningBalances( // NOVO
        file: File, // NOVO
        cutoffDate: string, // NOVO
        confirm: boolean, // NOVO
        expectedSha256: string | null, // NOVO
    ): Observable<ImportOpeningBalancesResult> { // NOVO
        const body = new FormData(); // NOVO
        body.append('file', file); // NOVO
        body.append('cutoffDate', cutoffDate); // NOVO
        body.append('confirm', String(confirm)); // NOVO
        if (expectedSha256) { // NOVO
            body.append('expectedSha256', expectedSha256); // NOVO
        } // NOVO
        return this.http.post<ImportOpeningBalancesResult>(this.urls.url('billing/opening-balances/import'), body).pipe( // NOVO
            catchError((error: unknown) => { // NOVO
                const result = error instanceof HttpErrorResponse && error.status === 422 ? error.error : null; // NOVO
                return result && typeof (result as { valid?: unknown }).valid === 'boolean' // NOVO
                    ? of(result as ImportOpeningBalancesResult) // NOVO
                    : throwError(() => error); // NOVO
            }), // NOVO
        ); // NOVO
    } // NOVO

    private download(resource: string, format: ExportFormat, fallbackName: string): Observable<DownloadedFile> { // NOVO
        return this.http // NOVO
            .get(this.urls.url(resource), { params: { format }, observe: 'response', responseType: 'blob' }) // NOVO
            .pipe(map((response) => this.toFile(response, fallbackName)), readBlobError()); // NOVO
    } // NOVO

    private toFile(response: HttpResponse<Blob>, fallbackName: string): DownloadedFile { // NOVO
        return { // NOVO
            blob: response.body ?? new Blob(), // NOVO
            fileName: fileNameOf(response.headers.get('Content-Disposition'), fallbackName), // NOVO
        }; // NOVO
    } // NOVO
}
