/**
 * Types generated from the backend's OpenAPI document (`npm run gen:api`, backend running).
 * Import DTO shapes from here when writing new services instead of hand-typing them:
 *
 *   import type { Schemas } from '@/types/api';
 *   type Person = Schemas['PersonDto'];
 */
import type { components } from './api.generated';

export type Schemas = components['schemas'];

/**
 * The OpenAPI document marks every response field optional (no `@Schema(requiredMode)` on the
 * DTOs), although the backend always sends the ones a client relies on. `Ensure` re-requires
 * those keys: `Ensure<Schemas['ClientDto'], 'id' | 'name'>`. Intersect with `{ status: 'A' | 'B' }`
 * to narrow a free-form `string` to the enum the UI switches on.
 */
export type Ensure<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

/**
 * Generated DTOs mark every field optional (springdoc does not emit `required`). The helper makes
 * the fields the backend always sends mandatory and lets callers narrow string enums.
 */
export type Require<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
