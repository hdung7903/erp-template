/** validation module messages. `vi` is the source of truth; `en` must mirror its keys. */
export const validationVi = {
  'validation.fullNameRequired': 'Họ và tên không được để trống',
  'validation.fullNameMax': 'Họ và tên không được vượt quá 100 ký tự',
  'validation.fullNameChars': 'Họ và tên chỉ chứa chữ cái, khoảng trắng và dấu nháy đơn',
  'validation.emailRequired': 'Email không được để trống',
  'validation.emailInvalid': 'Email không đúng định dạng',
  'validation.phoneRequired': 'Số điện thoại không được để trống',
  'validation.phoneInvalid': 'Số điện thoại không đúng định dạng (VD: 0987654321 hoặc +84987654321)',
  'validation.cccd12': 'Số CCCD phải gồm đúng 12 chữ số',
} as const;

export const validationEn: Record<keyof typeof validationVi, string> = {
  'validation.fullNameRequired': 'Full name is required',
  'validation.fullNameMax': 'Full name must not exceed 100 characters',
  'validation.fullNameChars': 'Full name may only contain letters, spaces and apostrophes',
  'validation.emailRequired': 'Email is required',
  'validation.emailInvalid': 'Email format is invalid',
  'validation.phoneRequired': 'Phone number is required',
  'validation.phoneInvalid': 'Phone number format is invalid (e.g. 0987654321 or +84987654321)',
  'validation.cccd12': 'National ID (CCCD) must be exactly 12 digits',
};
