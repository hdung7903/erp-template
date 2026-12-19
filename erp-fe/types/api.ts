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
 * Generated DTOs mark every field optional (springdoc does not emit `required`). The helper makes
 * the fields the backend always sends mandatory and lets callers narrow string enums.
 */
export type Require<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
