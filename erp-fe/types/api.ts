/**
 * Types generated from the backend's OpenAPI document (`npm run gen:api`, backend running).
 * Import DTO shapes from here when writing new services instead of hand-typing them:
 *
 *   import type { Schemas } from '@/types/api';
 *   type Person = Schemas['PersonDto'];
 */
import type { components } from './api.generated';

export type Schemas = components['schemas'];
