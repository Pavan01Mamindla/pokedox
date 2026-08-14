import { FormControl } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { uniqueTeamNameValidator } from './team-name.validator';
import { TeamApiService } from '../../services/team-api.service';

describe('uniqueTeamNameValidator', () => {
  let apiSpy: jasmine.SpyObj<TeamApiService>;

  beforeEach(() => {
    apiSpy = jasmine.createSpyObj<TeamApiService>('TeamApiService', ['isNameTaken$']);
  });

  it('returns null immediately for an empty value without calling the API', async () => {
    const validator = uniqueTeamNameValidator(apiSpy);
    const result = await firstValueFrom(validator(new FormControl('')) as any);

    expect(result).toBeNull();
    expect(apiSpy.isNameTaken$).not.toHaveBeenCalled();
  });

  it('returns a nameTaken error when the API reports the name is in use', async () => {
    apiSpy.isNameTaken$.and.returnValue(of(true));
    const validator = uniqueTeamNameValidator(apiSpy);

    const result = await firstValueFrom(validator(new FormControl('Kanto Starters')) as any);

    expect(result).toEqual({ nameTaken: true });
    expect(apiSpy.isNameTaken$).toHaveBeenCalledWith('Kanto Starters', undefined);
  });

  it('returns null when the API reports the name is available', async () => {
    apiSpy.isNameTaken$.and.returnValue(of(false));
    const validator = uniqueTeamNameValidator(apiSpy);

    const result = await firstValueFrom(validator(new FormControl('Brand New Team')) as any);

    expect(result).toBeNull();
  });

  it('excludes the given team id from the uniqueness check (edit scenario)', async () => {
    apiSpy.isNameTaken$.and.returnValue(of(false));
    const validator = uniqueTeamNameValidator(apiSpy, 1);

    await firstValueFrom(validator(new FormControl('Kanto Starters')) as any);

    expect(apiSpy.isNameTaken$).toHaveBeenCalledWith('Kanto Starters', 1);
  });

  it('treats an API failure as valid (fails open) rather than blocking submission', async () => {
    apiSpy.isNameTaken$.and.returnValue(
      new Observable((subscriber) => subscriber.error(new Error('down'))),
    );
    const validator = uniqueTeamNameValidator(apiSpy);

    const result = await firstValueFrom(validator(new FormControl('Any Name')) as any);

    expect(result).toBeNull();
  });
});
