import { HttpErrorResponse } from '@angular/common/http';
import { catchError, from, Observable, switchMap, throwError } from 'rxjs';

/**
 * Em downloads (responseType 'blob') o corpo do erro também chega como Blob. Reabre o JSON do problema
 * para que `problemMessage` consiga ler a mensagem do back.
 */
export function readBlobError<T>() {
    return (source: Observable<T>): Observable<T> =>
        source.pipe(
            catchError((error: unknown) => {
                if (!(error instanceof HttpErrorResponse) || !(error.error instanceof Blob)) {
                    return throwError(() => error);
                }
                return from(error.error.text()).pipe(
                    switchMap((text) => {
                        let body: unknown = null;
                        try {
                            body = JSON.parse(text);
                        } catch {
                            body = null;
                        }
                        return throwError(
                            () =>
                                new HttpErrorResponse({
                                    error: body,
                                    status: error.status,
                                    statusText: error.statusText,
                                    headers: error.headers,
                                    url: error.url ?? undefined,
                                }),
                        );
                    }),
                );
            }),
        );
}
