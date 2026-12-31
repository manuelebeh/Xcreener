/** Characterization tests: they pin what checkout and portal send to Stripe today. */
import Fastify from 'fastify';
import type Stripe from 'stripe';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.STRIPE_PRICE_TEAM_STARTER = 'price_starter';
  process.env.STRIPE_PRICE_TEAM_PRO = 'price_pro';
});

vi.mock('../plugins/auth', () => ({
  authenticateRequest: async (
    request: { headers: { authorization?: string }; authUser?: unknown },
    reply: { code: (status: number) => { send: (payload: unknown) => Promise<void> } }
  ) => {
    if (!request.headers.authorization) {
      await reply.code(401).send({ error: 'Unauthorized' });
      return;
    }
    request.authUser = { id: '', auth0Sub: 'auth0|caller', email: null };
  },
  upsertAuthUser: async () => ({ id: 'caller' }),
}));

import * as schema from '../db/schema';
import { registerBillingRoutes } from './billing';

type Role = 'admin' | 'editor' | 'viewer';

const WORKSPACE_ID = '11111111-1111-4111-8111-111111111111';
const CHECKOUT = `/v1/workspaces/${WORKSPACE_ID}/billing/checkout`;
const PORTAL = `/v1/workspaces/${WORKSPACE_ID}/billing/portal`;

/** The caller is the first member: the role check reads one row. */
let roles: Role[];
let subscription: { stripeCustomerId: string; status: string } | null;

const createCustomer = vi.fn();
const createCheckout = vi.fn();
const createPortal = vi.fn();
const stripe = {
  customers: { create: createCustomer },
  checkout: { sessions: { create: createCheckout } },
  billingPortal: { sessions: { create: createPortal } },
} as unknown as Stripe;

function rowsOf(table: unknown): unknown[] {
  if (table === schema.workspaceMembers) {
    return roles.map((role) => ({ role }));
  }
  if (table === schema.workspaces) {
    return [{ id: WORKSPACE_ID, name: 'Acme', plan: 'free' }];
  }
  return subscription ? [subscription] : [];
}

const db = {
  select: () => ({
    from: (table: unknown) => ({
      where: () =>
        Object.assign(Promise.resolve(rowsOf(table)), {
          limit: async (count: number) => rowsOf(table).slice(0, count),
        }),
    }),
  }),
};

async function post(url: string, payload: object = {}, client: Stripe | null = stripe) {
  const app = Fastify();
  app.decorate('db', db as never);
  await registerBillingRoutes(app, { db: db as never, stripe: client });
  return app.inject({ method: 'POST', url, payload, headers: { authorization: 'Bearer token' } });
}

beforeEach(() => {
  roles = ['admin'];
  subscription = null;
  createCustomer.mockReset().mockResolvedValue({ id: 'cus_new' });
  createCheckout.mockReset().mockResolvedValue({ url: 'https://stripe.test/checkout' });
  createPortal.mockReset().mockResolvedValue({ url: 'https://stripe.test/portal' });
});

describe.each([
  ['checkout', CHECKOUT],
  ['portal', PORTAL],
])('%s access', (_name, url) => {
  it.each(['editor', 'viewer'] as const)('refuses a %s', async (role) => {
    roles = [role];
    subscription = { stripeCustomerId: 'cus_1', status: 'active' };
    expect((await post(url)).statusCode).toBe(403);
    expect(createCheckout).not.toHaveBeenCalled();
    expect(createPortal).not.toHaveBeenCalled();
  });

  it('refuses someone outside the workspace', async () => {
    roles = [];
    expect((await post(url)).statusCode).toBe(403);
  });

  it('answers 503 when Stripe is not configured', async () => {
    expect((await post(url, {}, null)).statusCode).toBe(503);
  });
});

describe('checkout', () => {
  it('creates a customer and bills editors and admins, not viewers', async () => {
    roles = ['admin', 'editor', 'viewer', 'viewer'];

    const response = await post(CHECKOUT, { plan: 'team_pro' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ url: 'https://stripe.test/checkout' });
    expect(createCustomer).toHaveBeenCalledWith({
      name: 'Acme',
      metadata: { workspaceId: WORKSPACE_ID },
    });
    expect(createCheckout).toHaveBeenCalledWith({
      mode: 'subscription',
      customer: 'cus_new',
      line_items: [{ price: 'price_pro', quantity: 2 }],
      success_url: 'http://localhost:3000/settings?billing=success',
      cancel_url: 'http://localhost:3000/settings?billing=cancel',
      client_reference_id: undefined,
      metadata: { workspaceId: WORKSPACE_ID, plan: 'team_pro' },
      subscription_data: { metadata: { workspaceId: WORKSPACE_ID, plan: 'team_pro' } },
    });
  });

  it('defaults to the starter plan', async () => {
    await post(CHECKOUT);
    expect(createCheckout.mock.calls[0]?.[0].line_items).toEqual([
      { price: 'price_starter', quantity: 1 },
    ]);
  });

  it.each(['free', 'enterprise'])('refuses the %s plan', async (plan) => {
    expect((await post(CHECKOUT, { plan })).statusCode).toBe(400);
    expect(createCustomer).not.toHaveBeenCalled();
  });

  it('trims the referral and passes it to the session and the subscription', async () => {
    await post(CHECKOUT, { referral: ' partner ' });
    const session = createCheckout.mock.calls[0]?.[0];
    expect(session.client_reference_id).toBe('partner');
    expect(session.metadata.referral).toBe('partner');
    expect(session.subscription_data.metadata.referral).toBe('partner');
  });

  it('reuses the customer, and still opens a checkout when a subscription is active', async () => {
    subscription = { stripeCustomerId: 'cus_1', status: 'active' };
    expect((await post(CHECKOUT)).statusCode).toBe(200);
    expect(createCustomer).not.toHaveBeenCalled();
    expect(createCheckout.mock.calls[0]?.[0].customer).toBe('cus_1');
  });

  it('answers 500 when Stripe returns no URL', async () => {
    createCheckout.mockResolvedValueOnce({ url: null });
    expect((await post(CHECKOUT)).statusCode).toBe(500);
  });
});

describe('portal', () => {
  it('opens the portal for the workspace customer', async () => {
    subscription = { stripeCustomerId: 'cus_1', status: 'active' };
    const response = await post(PORTAL);
    expect(response.json()).toEqual({ url: 'https://stripe.test/portal' });
    expect(createPortal).toHaveBeenCalledWith({
      customer: 'cus_1',
      return_url: 'http://localhost:3000/settings?billing=portal',
    });
  });

  it('answers 400 before the first checkout', async () => {
    expect((await post(PORTAL)).statusCode).toBe(400);
    expect(createPortal).not.toHaveBeenCalled();
  });
});
