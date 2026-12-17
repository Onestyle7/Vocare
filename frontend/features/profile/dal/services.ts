import { err, Result } from 'neverthrow';
import { RequestInit } from 'next/dist/server/web/spec-extension/request';
import { z } from 'zod';

import { UserProfile } from '@/lib/types/profile';
import { BaseAppError } from '@/lib/types/result';

import { CreateProfileCommand, profileApiClient, UpdateProfileCommand } from './api';

export type ProfileDomainError = BaseAppError<
  | 'Unauthorized'
  | 'ProfileNotFound'
  | 'ValidationFailed'
  | 'CvImportFailed'
  | 'CVImportLimitReached'
>;

const profileReadSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  education: z.array(z.object({})).nullish(),
  workExperience: z.array(z.object({})).nullish(),
  skills: z.array(z.string()).nullish(),
  softSkills: z.array(z.string()).nullish(),
  certificates: z.array(z.object({})).nullish(),
  languages: z.array(z.object({})).nullish(),
});

export async function getUserProfileService(
  requestOptions?: RequestInit
): Promise<Result<UserProfile, ProfileDomainError>> {
  const result = await profileApiClient.get<UserProfile>('/GetCurrentUserProfile', requestOptions);

  if (result.isOk() && !profileReadSchema.safeParse(result.value.data).success) {
    return err({ type: 'GenericApiError', message: 'Nie udało się odczytać profilu.' });
  }
  return result
    .map((response) => response.data)
    .mapErr((error): ProfileDomainError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby wyświetlić profil',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          if (error.details?.errorCode !== 'USER_PROFILE_NOT_FOUND') {
            return {
              type: 'GenericApiError',
              message: 'Nie udało się odczytać profilu.',
              details: error.details,
            };
          }
          return {
            type: 'ProfileNotFound',
            message: 'Profil użytkownika nie został znaleziony',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Błąd pobierania profilu',
            details: error.details,
          };
        }
      }
    });
}

export async function createUserProfileService(
  command: CreateProfileCommand
): Promise<Result<UserProfile, ProfileDomainError>> {
  const result = await profileApiClient.post<UserProfile>('/CreateCurrentUserProfile', command);

  return result
    .map((response) => response.data)
    .mapErr((error): ProfileDomainError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby utworzyć profil',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Błąd tworzenia profilu',
            details: error.details,
          };
        }
      }
    });
}

export async function updateUserProfileService(
  command: UpdateProfileCommand
): Promise<Result<{ message: string }, ProfileDomainError>> {
  const result = await profileApiClient.put<{ message: string }>(
    '/UpdateCurrentUserProfile',
    command
  );

  return result
    .map((response) => response.data)
    .mapErr((error): ProfileDomainError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby zaktualizować profil',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'ProfileNotFound',
            message: 'Profil użytkownika nie został znaleziony',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Błąd aktualizacji profilu',
            details: error.details,
          };
        }
      }
    });
}

export async function clearUserProfileService(): Promise<
  Result<{ message: string }, ProfileDomainError>
> {
  const result = await profileApiClient.put<{ message: string }>('/ClearCurrentUserProfile');

  return result
    .map((response) => response.data)
    .mapErr((error): ProfileDomainError => {
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby usunąć profil',
            details: error.details,
          };
        }
        case 'NotFoundError': {
          return {
            type: 'ProfileNotFound',
            message: 'Profil użytkownika nie został znaleziony',
            details: error.details,
          };
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Błąd usuwania profilu',
            details: error.details,
          };
        }
      }
    });
}

export async function importProfileFromCvService(
  formData: FormData
): Promise<Result<UserProfile, ProfileDomainError>> {
  const result = await profileApiClient.post<UserProfile>('/import-cv', formData);

  return result
    .map((response) => response.data)
    .mapErr((error): ProfileDomainError => {
      if (error.details?.errorCode === 'CV_PARSING_FAILED') {
        return {
          type: 'CvImportFailed',
          message:
            typeof error.details.detail === 'string' &&
            error.details.detail.includes('Failed to extract text')
              ? 'Nie udało się odczytać tekstu. Wybierz PDF z zaznaczalnym tekstem lub wpisz dane ręcznie.'
              : 'Nie udało się przetworzyć CV. Spróbuj ponownie lub wpisz dane ręcznie.',
          details: error.details,
        };
      }
      switch (error.type) {
        case 'UnauthorizedError': {
          return {
            type: 'Unauthorized',
            message: 'Zaloguj się, aby zaimportować CV',
            details: error.details,
          };
        }
        case 'BadRequestError': {
          return {
            type: 'CvImportFailed',
            message: 'Wystąpił błąd parsowania pliku CV',
            details: error.details,
          };
        }
        case 'UnprocessableEntityError': {
          const errorCode = error.details?.errorCode;
          if (errorCode === 'CV_IMPORT_LIMIT_REACHED') {
            return {
              type: 'CVImportLimitReached',
              message: 'Osiągnięto limit importów cv dla twojego planu',
              details: error.details,
            };
          }
        }
        default: {
          return {
            type: 'GenericApiError',
            message: 'Import jest chwilowo niedostępny. Spróbuj ponownie lub wpisz dane ręcznie.',
            details: error.details,
          };
        }
      }
    });
}
