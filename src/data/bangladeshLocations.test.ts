import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BANGLADESH_DISTRICTS,
  findDistrictByValue,
  getDeliveryZoneForDistrict,
  getThanasForDistrict,
  searchDistricts,
  searchThanasInDistrict,
} from './bangladeshLocations.ts';

describe('Bangladesh 64 Districts & Thanas Dataset', () => {
  it('contains all 64 unique districts of Bangladesh with Brahmanbaria pinned first', () => {
    assert.equal(BANGLADESH_DISTRICTS.length, 64);
    assert.equal(BANGLADESH_DISTRICTS[0].id, 'brahmanbaria');
    const uniqueIds = new Set(BANGLADESH_DISTRICTS.map((d) => d.id));
    assert.equal(uniqueIds.size, 64);

    for (const d of BANGLADESH_DISTRICTS) {
      assert.ok(d.en.length > 0, `Missing EN name for ${d.id}`);
      assert.ok(d.bn.length > 0, `Missing BN name for ${d.id}`);
      assert.ok(d.thanas.length >= 3, `District ${d.en} should have thanas`);
    }
  });

  it('auto-detects brahmanbaria delivery zone (৳70) and outside zone (৳120)', () => {
    assert.equal(getDeliveryZoneForDistrict('Brahmanbaria'), 'brahmanbaria');
    assert.equal(getDeliveryZoneForDistrict('ব্রাহ্মণবাড়িয়া'), 'brahmanbaria');
    assert.equal(getDeliveryZoneForDistrict('brahmanbaria'), 'brahmanbaria');
    assert.equal(getDeliveryZoneForDistrict('Dhaka'), 'outside');
    assert.equal(getDeliveryZoneForDistrict('Sylhet'), 'outside');
    assert.equal(getDeliveryZoneForDistrict('সিলেট'), 'outside');
  });

  it('returns only thanas belonging to the selected district', () => {
    const bbariaThanas = getThanasForDistrict('Brahmanbaria');
    assert.equal(bbariaThanas.length, 9);
    assert.ok(bbariaThanas.some((t) => t.en === 'Ashuganj'));
    assert.ok(bbariaThanas.some((t) => t.en === 'Kasba'));
    assert.ok(!bbariaThanas.some((t) => t.en === 'Beanibazar'));

    const sylhetThanas = getThanasForDistrict('Sylhet');
    assert.ok(sylhetThanas.some((t) => t.en === 'Beanibazar'));
    assert.ok(!sylhetThanas.some((t) => t.en === 'Ashuganj'));
  });

  it('supports bilingual EN and BN search for districts and thanas', () => {
    const sylhetEn = searchDistricts('syl');
    assert.ok(sylhetEn.some((d) => d.id === 'sylhet'));
    assert.ok(sylhetEn.every((d) => d.en.toLowerCase().includes('syl') || d.division.toLowerCase().includes('syl')));

    const sylhetBn = searchDistricts('সিলেট');
    assert.ok(sylhetBn.some((d) => d.id === 'sylhet'));

    const thanaEn = searchThanasInDistrict('Sylhet', 'beani');
    assert.equal(thanaEn.length, 1);
    assert.equal(thanaEn[0].en, 'Beanibazar');

    const thanaBn = searchThanasInDistrict('Brahmanbaria', 'আশুগঞ্জ');
    assert.equal(thanaBn.length, 1);
    assert.equal(thanaBn[0].en, 'Ashuganj');

    assert.equal(findDistrictByValue('কুমিল্লা')?.id, 'cumilla');
  });
});
