import { OrganizationRole, SystemRole } from './userRole.enum.js';
import {
  SYSTEM_ROLE_PERMISSIONS,
  can,
  isAtLeast,
  isOrganizationRole,
  isSystemRole,
} from './userRole.js';

describe('user roles', () => {
  describe('isAtLeast', () => {
    it('orders organization roles MEMBER < LEAD < MANAGER', () => {
      expect(isAtLeast(OrganizationRole.MEMBER, OrganizationRole.MEMBER)).toBe(true);
      expect(isAtLeast(OrganizationRole.MEMBER, OrganizationRole.LEAD)).toBe(false);
      expect(isAtLeast(OrganizationRole.LEAD, OrganizationRole.MEMBER)).toBe(true);
      expect(isAtLeast(OrganizationRole.LEAD, OrganizationRole.MANAGER)).toBe(false);
      expect(isAtLeast(OrganizationRole.MANAGER, OrganizationRole.LEAD)).toBe(true);
    });

    it('orders system roles USER < ADMIN', () => {
      expect(isAtLeast(SystemRole.USER, SystemRole.USER)).toBe(true);
      expect(isAtLeast(SystemRole.USER, SystemRole.ADMIN)).toBe(false);
      expect(isAtLeast(SystemRole.ADMIN, SystemRole.USER)).toBe(true);
    });
  });

  describe('isOrganizationRole / isSystemRole', () => {
    it('accepts the values the enums declare', () => {
      for (const role of Object.values(OrganizationRole)) {
        expect(isOrganizationRole(role)).toBe(true);
      }
      for (const role of Object.values(SystemRole)) {
        expect(isSystemRole(role)).toBe(true);
      }
    });

    it('rejects values outside its dimension', () => {
      expect(isOrganizationRole(SystemRole.ADMIN)).toBe(false);
      expect(isOrganizationRole('GUEST')).toBe(false);
      expect(isSystemRole(OrganizationRole.MANAGER)).toBe(false);
      expect(isSystemRole('')).toBe(false);
      expect(isOrganizationRole(42)).toBe(false);
      expect(isSystemRole('toString')).toBe(false);
    });
  });

  describe('can', () => {
    it('grants user management to ADMIN and read to USER', () => {
      expect(can(SystemRole.ADMIN, 'user:create')).toBe(true);
      expect(can(SystemRole.ADMIN, 'user:delete')).toBe(true);
      expect(can(SystemRole.USER, 'user:read')).toBe(true);
      expect(can(SystemRole.USER, 'user:create')).toBe(false);
      expect(can(SystemRole.USER, 'user:delete')).toBe(false);
    });

    it('declares a permission list for every system role', () => {
      for (const role of Object.values(SystemRole)) {
        expect(Object.hasOwn(SYSTEM_ROLE_PERMISSIONS, role)).toBe(true);
      }
    });
  });

  it('declares the same values as the contract enums', () => {
    expect(Object.values(OrganizationRole)).toEqual(['MEMBER', 'LEAD', 'MANAGER']);
    expect(Object.values(SystemRole)).toEqual(['USER', 'ADMIN']);
  });
});
