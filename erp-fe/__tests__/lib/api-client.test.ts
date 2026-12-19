import { describe, expect, it } from 'vitest';
import { isJsonContentType } from '@/lib/api-client';

describe('isJsonContentType', () => {
  it('accepts plain and charset-qualified JSON', () => {
    expect(isJsonContentType('application/json')).toBe(true);
    expect(isJsonContentType('application/json; charset=UTF-8')).toBe(true);
  });

  it('accepts vendor +json types (Spring Boot actuator)', () => {
    expect(isJsonContentType('application/vnd.spring-boot.actuator.v3+json')).toBe(true);
    expect(isJsonContentType('application/problem+json')).toBe(true);
  });

  it('rejects non-JSON and missing types', () => {
    expect(isJsonContentType(null)).toBe(false);
    expect(isJsonContentType('text/plain')).toBe(false);
    expect(isJsonContentType('application/octet-stream')).toBe(false);
  });
});
