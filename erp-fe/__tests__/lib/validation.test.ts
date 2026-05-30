/**
 * Vitest unit tests cho lib/validation.ts
 *
 * Test các Zod schema và Regex constants dùng trong form validation.
 * Không cần DOM/React — thuần logic test.
 */
import { describe, it, expect } from 'vitest';
import {
  FULL_NAME_REGEX,
  EMAIL_REGEX,
  PHONE_REGEX,
  fullNameSchema,
  emailSchema,
  phoneSchema,
  optionalPhoneSchema,
  optionalCccdSchema,
} from '@/lib/validation';

// ═══════════════════════════════════════════════════════════════════
//  REGEX CONSTANTS
// ═══════════════════════════════════════════════════════════════════

describe('FULL_NAME_REGEX', () => {
  const valid = [
    'Nguyen Van A',
    'Nguyễn Văn An',
    'Đặng Thị Mỹ Linh',
    'Trần Thị Bình',
    "O'Brien",
    'Nguyễn',
    'John Smith',
    'Hoàng Việt Anh',
  ];

  const invalid = [
    'Nguyen123',        // có số
    'Nguyen@Van',       // có @
    'Test!Name',        // có !
    '   ',              // chỉ khoảng trắng (regex vẫn pass nhưng Zod @NotBlank sẽ bắt)
  ];

  it.each(valid)('"%s" → match', (name) => {
    expect(FULL_NAME_REGEX.test(name)).toBe(true);
  });

  it.each(invalid)('"%s" → không match', (name) => {
    expect(FULL_NAME_REGEX.test(name.trim())).toBe(false);
  });
});

describe('EMAIL_REGEX', () => {
  const valid = [
    'user@example.com',
    'an.nguyen@company.vn',
    'user+tag@domain.co.uk',
    'admin@erp.local',
  ];

  const invalid = [
    'notanemail',
    'user@',
    '@domain.com',
    'user @domain.com',  // có khoảng trắng
    '',
  ];

  it.each(valid)('"%s" → match', (email) => {
    expect(EMAIL_REGEX.test(email)).toBe(true);
  });

  it.each(invalid)('"%s" → không match', (email) => {
    expect(EMAIL_REGEX.test(email)).toBe(false);
  });
});

describe('PHONE_REGEX', () => {
  const valid = [
    '0987654321',   // 0 + đầu số 9
    '0312345678',   // 0 + đầu số 3
    '0578901234',   // 0 + đầu số 5
    '0712345678',   // 0 + đầu số 7
    '0812345678',   // 0 + đầu số 8
    '+84987654321', // +84 format
    '+84312345678',
  ];

  const invalid = [
    '123',               // quá ngắn
    '01234567890',       // đầu số 1 không hợp lệ
    '0987654',           // thiếu số
    '09876543210',       // thừa số
    '0987654abc',        // có chữ
    '',
    '+1234567890',       // không phải +84
  ];

  it.each(valid)('"%s" → match', (phone) => {
    expect(PHONE_REGEX.test(phone)).toBe(true);
  });

  it.each(invalid)('"%s" → không match', (phone) => {
    expect(PHONE_REGEX.test(phone)).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════════════════
//  ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════════════

describe('fullNameSchema', () => {
  it('tên tiếng Việt đầy đủ dấu → pass', () => {
    expect(fullNameSchema.safeParse('Đặng Thị Mỹ Linh').success).toBe(true);
  });

  it('tên tiếng Anh bình thường → pass', () => {
    expect(fullNameSchema.safeParse('John Smith').success).toBe(true);
  });

  it("tên có dấu nháy đơn (O'Brien) → pass", () => {
    expect(fullNameSchema.safeParse("O'Brien").success).toBe(true);
  });

  it('chuỗi rỗng → fail với message "không được để trống"', () => {
    const result = fullNameSchema.safeParse('');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Họ và tên không được để trống');
  });

  it('tên chứa số (Nguyen123) → fail', () => {
    const result = fullNameSchema.safeParse('Nguyen123');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain('chỉ chứa chữ cái');
  });

  it('tên quá 100 ký tự → fail', () => {
    const longName = 'A'.repeat(101);
    const result = fullNameSchema.safeParse(longName);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain('100 ký tự');
  });
});

describe('emailSchema', () => {
  it('email hợp lệ → pass', () => {
    expect(emailSchema.safeParse('user@example.com').success).toBe(true);
  });

  it('email subdomain → pass', () => {
    expect(emailSchema.safeParse('an@company.vn').success).toBe(true);
  });

  it('email rỗng → fail với message "không được để trống"', () => {
    const result = emailSchema.safeParse('');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Email không được để trống');
  });

  it('email không có @ → fail', () => {
    const result = emailSchema.safeParse('notanemail.com');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain('định dạng');
  });

  it('email không có domain → fail', () => {
    expect(emailSchema.safeParse('user@').success).toBe(false);
  });
});

describe('phoneSchema (required)', () => {
  it('SĐT hợp lệ 0xxx → pass', () => {
    expect(phoneSchema.safeParse('0987654321').success).toBe(true);
  });

  it('SĐT +84 → pass', () => {
    expect(phoneSchema.safeParse('+84987654321').success).toBe(true);
  });

  it('SĐT rỗng → fail (required schema)', () => {
    const result = phoneSchema.safeParse('');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Số điện thoại không được để trống');
  });

  it('SĐT sai format → fail với message hướng dẫn', () => {
    const result = phoneSchema.safeParse('123');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain('0987654321');
  });
});

describe('optionalPhoneSchema', () => {
  it('SĐT hợp lệ → pass', () => {
    expect(optionalPhoneSchema.safeParse('0987654321').success).toBe(true);
  });

  it('SĐT +84 → pass', () => {
    expect(optionalPhoneSchema.safeParse('+84312345678').success).toBe(true);
  });

  it('undefined → pass (optional)', () => {
    expect(optionalPhoneSchema.safeParse(undefined).success).toBe(true);
  });

  it('null → pass (optional)', () => {
    expect(optionalPhoneSchema.safeParse(null).success).toBe(true);
  });

  it('empty string → pass (optional)', () => {
    expect(optionalPhoneSchema.safeParse('').success).toBe(true);
  });

  it('SĐT sai format → fail', () => {
    const result = optionalPhoneSchema.safeParse('123');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain('định dạng');
  });

  it('SĐT đầu số cũ (01xxx) → fail', () => {
    expect(optionalPhoneSchema.safeParse('01234567890').success).toBe(false);
  });
});

describe('optionalCccdSchema', () => {
  it('CCCD 12 số hợp lệ → pass', () => {
    expect(optionalCccdSchema.safeParse('001234567890').success).toBe(true);
  });

  it('undefined → pass (optional)', () => {
    expect(optionalCccdSchema.safeParse(undefined).success).toBe(true);
  });

  it('null → pass (optional)', () => {
    expect(optionalCccdSchema.safeParse(null).success).toBe(true);
  });

  it('empty string → pass (optional)', () => {
    expect(optionalCccdSchema.safeParse('').success).toBe(true);
  });

  it('CCCD 5 số → fail với message đúng', () => {
    const result = optionalCccdSchema.safeParse('12345');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Số CCCD phải gồm đúng 12 chữ số');
  });

  it('CCCD 13 số (thừa) → fail', () => {
    expect(optionalCccdSchema.safeParse('0012345678901').success).toBe(false);
  });

  it('CCCD chứa chữ → fail', () => {
    expect(optionalCccdSchema.safeParse('ABC123456789').success).toBe(false);
  });

  it('CCCD chứa dấu gạch ngang → fail', () => {
    expect(optionalCccdSchema.safeParse('001-234-567890').success).toBe(false);
  });
});
