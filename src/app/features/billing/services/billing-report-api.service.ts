import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { readBlobError } from '../../../core/http/blob-error';
import { DownloadedFile } from '../../../core/models/billing';
import { CollectionMessages, CollectionReport, DelinquencyReport } from '../../../core/models/billing-report';
import { GroupUrlService } from '../../../core/services/group-url.service';
import { fileNameOf } from '../../../core/util/download';

/** Cliente de /g/{slug}/billing/reports. Só gestor (o back confere). */
@Service()
export class BillingReportApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    /** Quem tem cobrança vencida e em aberto na data `asOf` (hoje, se vazia). */
    delinquency(asOf: string | null): Observable<DelinquencyReport> {
        return this.http.get<DelinquencyReport>(this.urls.url('billing/reports/delinquency'), {
            params: asOf ? { asOf } : {},
        });
    }

    exportDelinquency(asOf: string | null): Observable<DownloadedFile> {
        return this.http
            .get(this.urls.url('billing/reports/delinquency/export'), {
                params: asOf ? { asOf } : {},
                observe: 'response',
                responseType: 'blob',
            })
            .pipe(
                map((response) => ({
                    blob: response.body ?? new Blob(),
                    fileName: fileNameOf(response.headers.get('Content-Disposition'), 'inadimplencia.csv'),
                })),
                readBlobError(),
            );
    }

    /** Cobrado, pago e em aberto por mês, de `from` a `to` ("AAAA-MM"). */
    collection(from: string, to: string): Observable<CollectionReport> {
        return this.http.get<CollectionReport>(this.urls.url('billing/reports/collection'), {
            params: { from, to },
        });
    }

    /** Textos de cobrança individuais de todos os atrasados na data `asOf`. Não envia nada. */ // NOVO
    collectionMessages(asOf: string | null): Observable<CollectionMessages> { // NOVO
        const params: Record<string, string> = { scope: 'INDIVIDUAL', allOverdue: 'true' }; // NOVO
        if (asOf) { // NOVO
            params['asOf'] = asOf; // NOVO
        } // NOVO
        return this.http.get<CollectionMessages>(this.urls.url('billing/notifications/messages'), { params }); // NOVO
    } // NOVO
}
