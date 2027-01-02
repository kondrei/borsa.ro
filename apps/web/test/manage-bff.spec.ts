import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { PATCH as patchArticleStatus } from '@/app/api/manage/articles/[id]/status/route';
import {
  DELETE as deleteBusiness,
  GET as getBusinessById,
} from '@/app/api/manage/businesses/[id]/route';
import { GET as listBusinesses, POST as createBusiness } from '@/app/api/manage/businesses/route';
import { GET as listEvents, POST as createEvent } from '@/app/api/manage/events/route';
import { GET as listPlaces, POST as createPlace } from '@/app/api/manage/places/route';

describe('Chapter 7 Management BFF Route Handlers', () => {
  it('rejects cross-origin POST /api/manage/businesses with 403 CSRF problem', async () => {
    const request = new NextRequest('http://localhost:3000/api/manage/businesses', {
      method: 'POST',
      headers: {
        origin: 'https://evil.example.com',
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    const response = await createBusiness(request);
    expect(response.status).toBe(403);
    expect(response.headers.get('content-type')).toContain('application/problem+json');
  });

  it('rejects invalid status query param on GET /api/manage/businesses with 400', async () => {
    const request = new NextRequest(
      'http://localhost:3000/api/manage/businesses?status=invalid_status',
      { method: 'GET' },
    );

    const response = await listBusinesses(request);
    expect(response.status).toBe(400);
  });

  it('rejects non-integer ID on GET /api/manage/businesses/[id] with 400', async () => {
    const request = new NextRequest('http://localhost:3000/api/manage/businesses/not-an-id', {
      method: 'GET',
    });

    const response = await getBusinessById(request, {
      params: Promise.resolve({ id: 'not-an-id' }),
    });
    expect(response.status).toBe(400);
  });

  it('rejects cross-origin DELETE /api/manage/businesses/[id] with 403', async () => {
    const request = new NextRequest('http://localhost:3000/api/manage/businesses/10', {
      method: 'DELETE',
      headers: { origin: 'https://attacker.test' },
    });

    const response = await deleteBusiness(request, {
      params: Promise.resolve({ id: '10' }),
    });
    expect(response.status).toBe(403);
  });

  it('rejects invalid category on GET /api/manage/places and cross-origin POST', async () => {
    const badListReq = new NextRequest(
      'http://localhost:3000/api/manage/places?category=nonexistent',
      { method: 'GET' },
    );
    expect((await listPlaces(badListReq)).status).toBe(400);

    const csrfReq = new NextRequest('http://localhost:3000/api/manage/places', {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect((await createPlace(csrfReq)).status).toBe(403);
  });

  it('rejects invalid ID on PATCH /api/manage/articles/[id]/status with 400', async () => {
    const request = new NextRequest('http://localhost:3000/api/manage/articles/0/status', {
      method: 'PATCH',
      headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'published' }),
    });

    const response = await patchArticleStatus(request, {
      params: Promise.resolve({ id: '0' }),
    });
    expect(response.status).toBe(400);
  });

  it('rejects inverted date range on GET /api/manage/events and cross-origin POST', async () => {
    const badRange = new NextRequest(
      'http://localhost:3000/api/manage/events?from=2026-08-10T00:00:00.000Z&to=2026-08-01T00:00:00.000Z',
      { method: 'GET' },
    );
    expect((await listEvents(badRange)).status).toBe(400);

    const csrfReq = new NextRequest('http://localhost:3000/api/manage/events', {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect((await createEvent(csrfReq)).status).toBe(403);
  });
});
