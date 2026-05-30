import { z } from 'zod';

// ==========================================
// REUSABLE STANDALONE REGEX CONSTANTS
// ==========================================

/**
 * Regex for Full Name: Supports English, Vietnamese accented characters, spaces, and single quotes.
 */
export const FULL_NAME_REGEX = /^[a-zA-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯưẠ-ỹ\s']+$/;

/**
 * Regex for Email: Validates standard RFC 5322 email format.
 */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Regex for Vietnamese Phone Number:
 * Supports formats starting with 0 or +84 followed by standard prefixes (3, 5, 7, 8, 9) and 8 digits.
 */
export const PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;


// ==========================================
// REUSABLE ZOD SCHEMAS
// ==========================================

/**
 * Zod schema for Full Name validation.
 */
export const fullNameSchema = z
  .string()
  .min(1, 'Họ và tên không được để trống')
  .max(100, 'Họ và tên không được vượt quá 100 ký tự')
  .regex(FULL_NAME_REGEX, 'Họ và tên chỉ chứa chữ cái, khoảng trắng và dấu nháy đơn');

/**
 * Zod schema for Email validation.
 */
export const emailSchema = z
  .string()
  .min(1, 'Email không được để trống')
  .email('Email không đúng định dạng')
  .regex(EMAIL_REGEX, 'Email không đúng định dạng');

/**
 * Zod schema for Required Phone Number validation.
 */
export const phoneSchema = z
  .string()
  .min(1, 'Số điện thoại không được để trống')
  .regex(PHONE_REGEX, 'Số điện thoại không đúng định dạng (VD: 0987654321 hoặc +84987654321)');

/**
 * Zod schema for Optional Phone Number.
 * - Empty string / null / undefined → valid (field is optional)
 * - Non-empty string → must match Vietnamese phone format
 */
export const optionalPhoneSchema = z
  .union([z.literal(''), z.string().regex(PHONE_REGEX, 'Số điện thoại không đúng định dạng (VD: 0987654321 hoặc +84987654321)')])
  .optional()
  .nullable()
  .transform((val) => val ?? '');

/**
 * Zod schema for Optional CCCD (12 digits).
 * - Empty string / null / undefined → valid
 * - Non-empty → must be exactly 12 digits
 */
export const optionalCccdSchema = z
  .union([z.literal(''), z.string().regex(/^[0-9]{12}$/, 'Số CCCD phải gồm đúng 12 chữ số')])
  .optional()
  .nullable()
  .transform((val) => val ?? '');
