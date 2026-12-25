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

  it('averages ratings and reports null when there are none', async () => {
    const withRows = (rows: { rating: number }[]) =>
      new ReviewsService({
        location: {
          findUnique: vi.fn().mockResolvedValue({ id: 'l', verified: true }),
        },
        review: { findMany: vi.fn().mockResolvedValue(rows) },
      } as never);
    expect(
      await withRows([{ rating: 5 }, { rating: 2 }]).getReviews('p'),
    ).toMatchObject({
      avgRating: 3.5,
      count: 2,
    });
    expect(await withRows([]).getReviews('p')).toMatchObject({
      avgRating: null,
      count: 0,
    });
  });

  it("deletes only the caller's own review and 404s when there is none", async () => {
    const del = vi.fn().mockResolvedValue({});
    const make = (found: unknown) =>
      new ReviewsService({
        location: { findUnique: vi.fn().mockResolvedValue({ id: 'l' }) },
        review: { findUnique: vi.fn().mockResolvedValue(found), delete: del },
      } as never);
    await expect(make(null).deleteReview('p', 'u')).rejects.toThrow(
      'Review not found',
    );
    expect(del).not.toHaveBeenCalled();
    await expect(make({ id: 'r' }).deleteReview('p', 'u')).resolves.toEqual({
      success: true,
    });
    expect(del).toHaveBeenCalledWith({
      where: { userId_locationId: { userId: 'u', locationId: 'l' } },
    });
  });
});
