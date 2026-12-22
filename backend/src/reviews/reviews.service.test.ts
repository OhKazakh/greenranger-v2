import { describe, expect, it, vi } from 'vitest';
import { ReviewsService } from './reviews.service';

const service = (verified: boolean, create = vi.fn().mockResolvedValue({})) =>
  new ReviewsService({
    location: { findUnique: vi.fn().mockResolvedValue({ id: 'l', verified }) },
    review: {
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      create,
    },
  } as never);

describe('reviews', () => {
  it('cannot be read or written for a point still waiting for review', async () => {
    await expect(service(false).getReviews('p')).rejects.toThrow('not found');
    await expect(
      service(false).createReview('p', 'u', { rating: 5 }),
    ).rejects.toThrow('not found');
  });

  it('answers a double submit with "already reviewed"', async () => {
    const create = vi.fn().mockRejectedValue({ code: 'P2002' });
    await expect(
      service(true, create).createReview('p', 'u', { rating: 5 }),
    ).rejects.toThrow('already reviewed');
  });
});
