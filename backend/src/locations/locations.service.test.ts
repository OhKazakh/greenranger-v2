import { describe, expect, it, vi } from 'vitest';
import { LocationsService } from './locations.service';

describe('suggested point slug', () => {
  it('never starts with "seoul-", the prefix of the built-in Seoul points', async () => {
    const create = vi.fn().mockResolvedValue({});
    const service = new LocationsService({ location: { create } } as never);

    await service.suggest({
      name: 'Seoul glass bin',
      address: '1 Example-ro',
      description: 'Glass bottles only',
      materials: ['glass'],
      lat: 37.5,
      lng: 127,
    });

    expect(create.mock.calls[0][0].data.slug).toMatch(/^p-seoul-glass-bin-\d+$/);
  });
});
