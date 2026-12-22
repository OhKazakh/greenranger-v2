import { describe, expect, it, vi } from 'vitest';
import { LocationsController } from './locations.controller';

describe('suggest limit', () => {
  it('stops one account after 10 suggestions a day, not the others', () => {
    const suggest = vi.fn();
    const controller = new LocationsController({ suggest } as never);
    const send = (id: string) =>
      controller.suggest({} as never, { user: { id } } as never);

    for (let i = 0; i < 10; i++) send('a');
    expect(() => send('a')).toThrow('Too many attempts');
    send('b');
    expect(suggest).toHaveBeenCalledTimes(11);
  });
});
