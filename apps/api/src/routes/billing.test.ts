/** Checkout, portal and webhook against a fake Stripe and an in-memory workspace. */
import Fastify from 'fastify';
import Stripe from 'stripe';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.STRIPE_PRICE_TEAM_STARTER = 'price_starter';
  process.env.STRIPE_PRICE_TEAM_PRO = 'price_pro';
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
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

vi.mock('../services/redis', () => ({
  checkRateLimit: async () => ({ allowed, retryAfterSec: 30 }),
}));

import * as schema from '../db/schema';
import { registerStripeRawBodyParser } from '../plugins/stripe-webhook';
import { registerBillingRoutes } from './billing';

type Role = 'admin' | 'editor' | 'viewer';

const WORKSPACE_ID = '11111111-1111-4111-8111-111111111111';
const CHECKOUT = `/v1/workspaces/${WORKSPACE_ID}/billing/checkout`;
const PORTAL = `/v1/workspaces/${WORKSPACE_ID}/billing/portal`;

let lockIsFree: boolean;
let allowed: boolean;

/** The caller is the first member: the role check reads one row. */
let roles: Role[];
let plan: string;
let subscription: {
  stripeCustomerId: string;
  stripeSubscriptionId?: string;
  status?: string;
  lastEventCreated?: Date;
} | null;

const createCustomer = vi.fn();
const createCheckout = vi.fn();
const createPortal = vi.fn();
const retrieveSubscription = vi.fn();
const listSubscriptions = vi.fn();
const listCheckouts = vi.fn();
const expireCheckout = vi.fn();
const stripe = {
  customers: { create: createCustomer },
  checkout: { sessions: { create: createCheckout, list: listCheckouts, expire: expireCheckout } },
  billingPortal: { sessions: { create: createPortal } },
  subscriptions: { retrieve: retrieveSubscription, list: listSubscriptions },
  webhooks: Stripe.webhooks,
} as unknown as Stripe;

function rowsOf(table: unknown): unknown[] {
  if (table === schema.workspaceMembers) {
    return roles.map((role) => ({ role }));
  }
  if (table === schema.workspaces) {
    return [{ id: WORKSPACE_ID, name: 'Acme', plan }];
  }
  return subscription ? [subscription] : [];
}

const db = {
  transaction: async (run: (tx: unknown) => Promise<unknown>) => run(db),
  execute: async () => [{ locked: lockIsFree }],
  select: () => ({
    from: (table: unknown) => ({
      where: () =>
        Object.assign(Promise.resolve(rowsOf(table)), {
          limit: (count: number) => {
            const rows = rowsOf(table).slice(0, count);
            return Object.assign(Promise.resolve(rows), { for: async () => rows });
          },
        }),
    }),
  }),
  update: (table: unknown) => ({
    set: (values: Record<string, unknown>) => ({
      where: async () => {
        if (table === schema.workspaces) {
          plan = (values.plan as string | undefined) ?? plan;
        } else if (subscription) {
          Object.assign(subscription, values);
        }
      },
    }),
  }),
  insert: () => ({
    values: (values: NonNullable<typeof subscription>) => ({
      onConflictDoUpdate: async () => {
        subscription = { ...subscription, ...values };
      },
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
  lockIsFree = true;
  allowed = true;
  plan = 'free';
  subscription = null;
  retrieveSubscription.mockReset();
  listSubscriptions.mockReset().mockResolvedValue({ data: [] });
  listCheckouts.mockReset().mockResolvedValue({ data: [] });
  expireCheckout.mockReset().mockResolvedValue({});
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

  it.each(['active', 'trialing', 'past_due', 'unpaid', 'paused', 'incomplete'])(
    'answers 409 while a subscription is %s',
    async (status) => {
      subscription = { stripeCustomerId: 'cus_1', status };
      listSubscriptions.mockResolvedValue({ data: [{ id: 'sub_1', status }] });
      expect((await post(CHECKOUT)).statusCode).toBe(409);
      expect(listSubscriptions).toHaveBeenCalledWith({ customer: 'cus_1', limit: 100 });
      expect(createCheckout).not.toHaveBeenCalled();
    }
  );

  it('answers 409 for a paid subscription whose webhook has not arrived yet', async () => {
    subscription = { stripeCustomerId: 'cus_1' };
    listSubscriptions.mockResolvedValue({ data: [{ id: 'sub_1', status: 'active' }] });
    expect((await post(CHECKOUT)).statusCode).toBe(409);
  });

  it('reopens checkout when Stripe has ended a subscription we still store as active', async () => {
    subscription = { stripeCustomerId: 'cus_1', stripeSubscriptionId: 'sub_1', status: 'active' };
    listSubscriptions.mockResolvedValue({ data: [{ id: 'sub_1', status: 'incomplete_expired' }] });
    expect((await post(CHECKOUT)).statusCode).toBe(200);
  });

  it('keeps one Stripe customer and closes the previous page when asked twice', async () => {
    await post(CHECKOUT);
    listCheckouts.mockResolvedValue({ data: [{ id: 'cs_first' }] });

    expect((await post(CHECKOUT)).statusCode).toBe(200);

    expect(createCustomer).toHaveBeenCalledTimes(1);
    expect(createCheckout.mock.calls.map(([session]) => session.customer)).toEqual([
      'cus_new',
      'cus_new',
    ]);
    expect(listCheckouts).toHaveBeenLastCalledWith({
      customer: 'cus_new',
      status: 'open',
      limit: 100,
    });
    expect(expireCheckout).toHaveBeenCalledWith('cs_first');
  });

  it.each([
    ['another request is opening a page', () => (lockIsFree = false)],
    ['the caller asks too often', () => (allowed = false)],
  ])('answers 429 without calling Stripe when %s', async (_name, arrange) => {
    arrange();
    expect((await post(CHECKOUT)).statusCode).toBe(429);
    expect(createCustomer).not.toHaveBeenCalled();
    expect(createCheckout).not.toHaveBeenCalled();
  });

  it('ignores the subscription of a page it just closed, even if Stripe still lists it', async () => {
    subscription = { stripeCustomerId: 'cus_1', status: 'incomplete' };
    listCheckouts.mockResolvedValue({ data: [{ id: 'cs_declined' }] });
    listSubscriptions.mockResolvedValue({ data: [{ id: 'sub_1', status: 'incomplete' }] });
    expect((await post(CHECKOUT)).statusCode).toBe(200);
  });

  it('closes the page of a declined card before looking for its subscription', async () => {
    subscription = { stripeCustomerId: 'cus_1', status: 'incomplete' };
    listCheckouts.mockResolvedValue({ data: [{ id: 'cs_declined' }] });
    // Stripe cancels the incomplete subscription when its page is closed.
    listSubscriptions.mockImplementation(async () => ({
      data: expireCheckout.mock.calls.length > 0 ? [] : [{ id: 'sub_1', status: 'incomplete' }],
    }));
    expect((await post(CHECKOUT)).statusCode).toBe(200);
  });

  it('answers 409 when the previous page is paid at that very moment', async () => {
    subscription = { stripeCustomerId: 'cus_1' };
    listCheckouts.mockResolvedValue({ data: [{ id: 'cs_paid' }] });
    expireCheckout.mockRejectedValue(
      new Stripe.errors.StripeInvalidRequestError({
        type: 'invalid_request_error',
        message: 'Only Checkout Sessions with a status in ["open"] can be expired.',
      })
    );
    expect((await post(CHECKOUT)).statusCode).toBe(409);
    expect(createCheckout).not.toHaveBeenCalled();
  });

  it('opens nothing when Stripe cannot be reached to close the previous page', async () => {
    subscription = { stripeCustomerId: 'cus_1' };
    listCheckouts.mockResolvedValue({ data: [{ id: 'cs_open' }] });
    expireCheckout.mockRejectedValue(new Error('network'));
    expect((await post(CHECKOUT)).statusCode).toBe(500);
    expect(createCheckout).not.toHaveBeenCalled();
  });

  it('reports the billable seats of a workspace that only opened a checkout', async () => {
    roles = ['admin', 'editor', 'viewer'];
    subscription = { stripeCustomerId: 'cus_1' };
    const app = Fastify();
    app.decorate('db', db as never);
    await registerBillingRoutes(app, { db: db as never, stripe });
    const response = await app.inject({
      url: `/v1/workspaces/${WORKSPACE_ID}/billing`,
      headers: { authorization: 'Bearer token' },
    });
    expect(response.json()).toMatchObject({ status: null, seatCount: 2, seatMismatch: false });
  });

  it.each(['canceled', 'incomplete_expired'])(
    'reuses the customer once the subscription is %s',
    async (status) => {
      subscription = { stripeCustomerId: 'cus_1', status };
      expect((await post(CHECKOUT)).statusCode).toBe(200);
      expect(createCustomer).not.toHaveBeenCalled();
      expect(createCheckout.mock.calls[0]?.[0].customer).toBe('cus_1');
    }
  );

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

describe('webhook with a replaced subscription', () => {
  const NOW = 1_800_000_000;

  function stripeSubscription(id: string, status: string) {
    return {
      id,
      object: 'subscription',
      status,
      customer: 'cus_1',
      metadata: { workspaceId: WORKSPACE_ID },
      items: { data: [{ price: { id: 'price_pro' }, quantity: 2 }] },
    };
  }

  async function sendEvent(type: string, object: object, created = NOW) {
    const app = Fastify();
    registerStripeRawBodyParser(app);
    await registerBillingRoutes(app, { db: db as never, stripe });
    const payload = JSON.stringify({
      id: 'evt_1',
      object: 'event',
      type,
      created,
      data: { object },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_test' });
    const response = await app.inject({
      method: 'POST',
      url: '/v1/billing/webhook',
      headers: { 'content-type': 'application/json', 'stripe-signature': signature },
      payload,
    });
    expect(response.statusCode).toBe(200);
  }

  beforeEach(() => {
    plan = 'team_pro';
    subscription = {
      stripeCustomerId: 'cus_1',
      stripeSubscriptionId: 'sub_new',
      status: 'active',
      lastEventCreated: new Date((NOW - 100) * 1000),
    };
  });

  it('keeps the plan when the old subscription is canceled or becomes unpaid', async () => {
    await sendEvent('customer.subscription.deleted', stripeSubscription('sub_old', 'canceled'));
    await sendEvent('customer.subscription.updated', stripeSubscription('sub_old', 'unpaid'));

    expect(plan).toBe('team_pro');
    expect(subscription).toMatchObject({ stripeSubscriptionId: 'sub_new', status: 'active' });
    // An ignored event must not hide a slightly older one about the current subscription.
    expect(subscription?.lastEventCreated).toEqual(new Date((NOW - 100) * 1000));
  });

  it('ignores a failed payment of the old subscription', async () => {
    retrieveSubscription.mockResolvedValue(stripeSubscription('sub_old', 'unpaid'));
    await sendEvent('invoice.payment_failed', { subscription: 'sub_old' });
    expect(plan).toBe('team_pro');
    expect(subscription).toMatchObject({ stripeSubscriptionId: 'sub_new', status: 'active' });
  });

  it('follows updates and failed payments of the current subscription', async () => {
    await sendEvent('customer.subscription.updated', stripeSubscription('sub_new', 'past_due'));
    expect(plan).toBe('team_pro');
    expect(subscription?.status).toBe('past_due');

    retrieveSubscription.mockResolvedValue(stripeSubscription('sub_new', 'unpaid'));
    await sendEvent('invoice.payment_failed', { subscription: 'sub_new' });
    expect(plan).toBe('free');
    expect(subscription?.status).toBe('unpaid');
  });

  it('drops the plan when the current subscription is canceled', async () => {
    await sendEvent('customer.subscription.deleted', stripeSubscription('sub_new', 'canceled'));
    expect(plan).toBe('free');
    expect(subscription?.status).toBe('canceled');
  });

  const completedCheckout = {
    metadata: { workspaceId: WORKSPACE_ID, plan: 'team_pro' },
    subscription: 'sub_next',
    customer: 'cus_1',
  };

  it.each(['canceled', 'active', 'incomplete'])(
    'adopts the subscription of a completed checkout over a stored %s one',
    async (status) => {
      plan = 'free';
      subscription = { ...subscription, stripeCustomerId: 'cus_1', status };
      retrieveSubscription.mockResolvedValue(stripeSubscription('sub_next', 'active'));
      await sendEvent('checkout.session.completed', completedCheckout);
      expect(plan).toBe('team_pro');
      expect(subscription).toMatchObject({ stripeSubscriptionId: 'sub_next', status: 'active' });
    }
  );

  it('adopts a paid checkout delivered after a later event ended the previous one', async () => {
    await sendEvent('customer.subscription.deleted', stripeSubscription('sub_new', 'canceled'));
    expect(plan).toBe('free');

    retrieveSubscription.mockResolvedValue(stripeSubscription('sub_next', 'active'));
    await sendEvent('checkout.session.completed', completedCheckout, NOW - 60);

    expect(plan).toBe('team_pro');
    // The clock does not go back.
    expect(subscription?.lastEventCreated).toEqual(new Date(NOW * 1000));
  });

  it.each(['canceled', 'unpaid'])(
    'does not replace a paid subscription with a late checkout that is now %s',
    async (status) => {
      retrieveSubscription.mockResolvedValue(stripeSubscription('sub_next', status));
      await sendEvent('checkout.session.completed', completedCheckout);
      expect(plan).toBe('team_pro');
      expect(subscription?.stripeSubscriptionId).toBe('sub_new');
    }
  );

  it('adopts a new subscription whose update arrives before its checkout event', async () => {
    plan = 'free';
    subscription = { ...subscription, stripeCustomerId: 'cus_1', status: 'canceled' };
    await sendEvent('customer.subscription.updated', stripeSubscription('sub_next', 'active'));
    expect(plan).toBe('team_pro');
  });
});
