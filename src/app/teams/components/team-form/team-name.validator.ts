import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, map, switchMap, take } from 'rxjs/operators';
import { TeamApiService } from '../../services/team-api.service';

/**
 * Async validator ensuring a team name is unique against existing teams.
 * Debounced so it doesn't fire a request on every keystroke.
 */
export function uniqueTeamNameValidator(api: TeamApiService, excludeId?: number): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value = (control.value ?? '').trim();
    if (!value) return of(null);

    return of(value).pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((name) => api.isNameTaken$(name, excludeId)),
      map((taken) => (taken ? { nameTaken: true } : null)),
      catchError(() => of(null)),
      take(1),
    );
  };
}
