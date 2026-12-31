import {
  type BillingStatusResponse,
  type CheckoutSessionResponse,
  isBillableRole,
  isSubscriptionOpen,
  type WorkspacePlan,
} from '@xcreener/team-core';
import { eq, sql } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { FastifyInstance } from 'fastify';
import Stripe from 'stripe';
import * as schema from '../db/schema';
import { env } from '../env';
import { allowOrReply } from '../lib/rate-limit';
import { authenticateRequest } from '../plugins/auth';
import { requireWorkspaceRole } from '../plugins/workspace-auth';
import { PAID_STATUSES } from '../services/seat-sync';

interface BillingRouteOptions {
  db: PostgresJsDatabase<typeof schema>;
  stripe?: Stripe | null;
}

type Database = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
type SubscriptionStatus = (typeof schema.subscriptionStatusEnum.enumValues)[number];

function getStripeClient(): Stripe | null {
  if (!env.STRIPE_SECRET_KEY) {
    return null;
  }
  // Checkout holds a database transaction while it calls Stripe, whose default is 80 seconds.
  return new Stripe(env.STRIPE_SECRET_KEY, { timeout: 10_000, maxNetworkRetries: 1 });
}

/** `billable` excludes viewers: it is the seat quantity billed in Stripe. */
async function countWorkspaceMembers(
  db: PostgresJsDatabase<typeof schema>,
  workspaceId: string
): Promise<{ total: number; billable: number }> {
  const rows = await db
    .select()
    .from(schema.workspaceMembers)
    .where(eq(schema.workspaceMembers.workspaceId, workspaceId));
  return { total: rows.length, billable: rows.filter((row) => isBillableRole(row.role)).length };
}

async function toBillingStatus(
  db: PostgresJsDatabase<typeof schema>,
  workspace: schema.Workspace
): Promise<BillingStatusResponse> {
  const members = await countWorkspaceMembers(db, workspace.id);
  const subRows = await db
    .select()
    .from(schema.workspaceSubscriptions)
    .where(eq(schema.workspaceSubscriptions.workspaceId, workspace.id))
    .limit(1);
  const sub = subRows[0];

  // Without a status the row only holds the customer of a checkout that was not paid.
  const seatCount = sub?.status ? sub.seatCount : members.billable;
  return {
    plan: workspace.plan,
    status: sub?.status ?? null,
    seatCount,
    memberCount: members.total,
    seatMismatch: sub?.status === 'active' && seatCount < members.billable,
    currentPeriodEnd: sub?.currentPeriodEnd?.toISOString() ?? null,
    stripeCustomerId: sub?.stripeCustomerId ?? null,
  };
}

async function updateWorkspacePlan(
  db: Database | Transaction,
  workspaceId: string,
  plan: WorkspacePlan,
  subscription: {
    stripeCustomerId: string;
    stripeSubscriptionId: string;
    status: SubscriptionStatus;
    seatCount: number;
    currentPeriodEnd: Date | null;
  }
): Promise<void> {
  await db
    .update(schema.workspaces)
    .set({ plan, updatedAt: new Date() })
    .where(eq(schema.workspaces.id, workspaceId));

  await db
    .insert(schema.workspaceSubscriptions)
    .values({
      workspaceId,
      stripeCustomerId: subscription.stripeCustomerId,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      status: subscription.status,
      seatCount: subscription.seatCount,
      currentPeriodEnd: subscription.currentPeriodEnd,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.workspaceSubscriptions.workspaceId,
      set: {
        stripeCustomerId: subscription.stripeCustomerId,
        stripeSubscriptionId: subscription.stripeSubscriptionId,
        status: subscription.status,
        seatCount: subscription.seatCount,
        currentPeriodEnd: subscription.currentPeriodEnd,
        updatedAt: new Date(),
      },
    });
}

function planFromPriceId(priceId: string): WorkspacePlan | null {
  if (priceId === env.STRIPE_PRICE_TEAM_STARTER) {
    return 'team_starter';
  }
  if (priceId === env.STRIPE_PRICE_TEAM_PRO) {
    return 'team_pro';
  }
  return null;
}

function subscriptionPeriodEnd(subscription: Stripe.Subscription): Date | null {
  const end = (subscription as Stripe.Subscription & { current_period_end?: number })
    .current_period_end;
  return end ? new Date(end * 1000) : null;
}

function isKnownStatus(status: string): status is SubscriptionStatus {
  return (schema.subscriptionStatusEnum.enumValues as readonly string[]).includes(status);
}

function isPaidStatus(status: string | null | undefined): boolean {
  return Boolean(status && isKnownStatus(status) && PAID_STATUSES.has(status));
}

/** Writes plan and subscription from a Stripe subscription. The plan is paid only while the status allows it. */
async function syncWorkspaceSubscription(
  tx: Transaction,
  workspaceId: string,
  subscription: Stripe.Subscription,
  fallbackPlan?: WorkspacePlan
): Promise<void> {
  // Stripe types the status as open-ended; the DB enum only holds the known values.
  const status = subscription.status;
  if (!isKnownStatus(status)) {
    return;
  }
  const priceId = subscription.items.data[0]?.price.id ?? '';
  const paidPlan = planFromPriceId(priceId) ?? fallbackPlan;
  if (!paidPlan) {
    return;
  }
  const customerId =
    typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
  await updateWorkspacePlan(tx, workspaceId, PAID_STATUSES.has(status) ? paidPlan : 'free', {
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
    status,
    seatCount: subscription.items.data[0]?.quantity ?? 1,
    currentPeriodEnd: subscriptionPeriodEnd(subscription),
  });
}

/**
 * Runs `apply` in one transaction unless a newer Stripe event already updated this workspace.
 * Stripe does not guarantee delivery order, and retries a failed event for days.
 *
 * While the stored subscription is open, events about another one are ignored, except a completed
 * checkout: the customer just paid for it. It is adopted even if it arrives late, because
 * `subscription` is its current state in Stripe. Once the stored one has ended, any other can
 * take its place, so an update that arrives before its checkout event is not lost.
 */
async function applyStripeEvent(
  db: Database,
  workspaceId: string,
  event: Stripe.Event,
  subscription: Stripe.Subscription,
  apply: (tx: Transaction) => Promise<void>
): Promise<void> {
  const eventCreated = new Date(event.created * 1000);
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        lastEventCreated: schema.workspaceSubscriptions.lastEventCreated,
        stripeSubscriptionId: schema.workspaceSubscriptions.stripeSubscriptionId,
        status: schema.workspaceSubscriptions.status,
      })
      .from(schema.workspaceSubscriptions)
      .where(eq(schema.workspaceSubscriptions.workspaceId, workspaceId))
      .limit(1)
      .for('update');
    const lastEventCreated = current?.lastEventCreated;
    const isLate = Boolean(lastEventCreated && eventCreated < lastEventCreated);
    const isOther =
      Boolean(current?.stripeSubscriptionId) && current?.stripeSubscriptionId !== subscription.id;
    if (isOther && event.type === 'checkout.session.completed') {
      const losesPaidPlan = isPaidStatus(current?.status) && !isPaidStatus(subscription.status);
      if (losesPaidPlan || !isSubscriptionOpen(subscription.status)) {
        return;
      }
    } else if (isLate || (isOther && isSubscriptionOpen(current?.status))) {
      return;
    }
    await apply(tx);
    await tx
      .update(schema.workspaceSubscriptions)
      .set({ lastEventCreated: isLate ? lastEventCreated : eventCreated })
      .where(eq(schema.workspaceSubscriptions.workspaceId, workspaceId));
  });
}

/** Stored before the first payment, so every checkout of a workspace shares one Stripe customer. */
async function ensureStripeCustomer(
  tx: Transaction,
  stripe: Stripe,
  workspace: schema.Workspace
): Promise<string> {
  const [stored] = await tx
    .select()
    .from(schema.workspaceSubscriptions)
    .where(eq(schema.workspaceSubscriptions.workspaceId, workspace.id))
    .limit(1);
  if (stored?.stripeCustomerId) {
    return stored.stripeCustomerId;
  }
  const customer = await stripe.customers.create({
    name: workspace.name,
    metadata: { workspaceId: workspace.id },
  });
  await tx
    .insert(schema.workspaceSubscriptions)
    .values({ workspaceId: workspace.id, stripeCustomerId: customer.id })
    .onConflictDoUpdate({
      target: schema.workspaceSubscriptions.workspaceId,
      set: { stripeCustomerId: customer.id, updatedAt: new Date() },
    });
  return customer.id;
}

/**
 * Closes the customer's unpaid checkout pages, then asks Stripe for an open subscription. The
 * order matters: a page left open could still be paid after the check. Closing one also ends the
 * `incomplete` subscription of a declined card, which only that page could pay. Stripe is asked rather than the database
 * because a webhook can be late or lost.
 */
async function hasSubscriptionAfterClosingCheckouts(
  stripe: Stripe,
  customerId: string
): Promise<boolean> {
  const pages = await stripe.checkout.sessions.list({
    customer: customerId,
    status: 'open',
    limit: 100,
  });
  for (const page of pages.data) {
    try {
      await stripe.checkout.sessions.expire(page.id);
    } catch (error) {
      // Stripe refuses to expire a page that was paid in the meantime.
      if (error instanceof Stripe.errors.StripeInvalidRequestError) {
        return true;
      }
      throw error;
    }
  }
  const subscriptions = await stripe.subscriptions.list({ customer: customerId, limit: 100 });
  return subscriptions.data.some(({ status }) =>
    status === 'incomplete' ? pages.data.length === 0 : isSubscriptionOpen(status)
  );
}

export async function registerBillingRoutes(app: FastifyInstance, options: BillingRouteOptions) {
  const stripe = options.stripe === undefined ? getStripeClient() : options.stripe;

  app.get(
    '/v1/workspaces/:id/billing',
    { preHandler: [authenticateRequest, requireWorkspaceRole('admin')] },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(403).send({ error: 'Forbidden' });
      }

      const rows = await options.db
        .select()
        .from(schema.workspaces)
        .where(eq(schema.workspaces.id, workspaceId))
        .limit(1);
      const workspace = rows[0];
      if (!workspace) {
        return reply.code(404).send({ error: 'Workspace not found' });
      }

      return reply.send(await toBillingStatus(options.db, workspace));
    }
  );

  app.post(
    '/v1/workspaces/:id/billing/checkout',
    { preHandler: [authenticateRequest, requireWorkspaceRole('admin')] },
    async (request, reply) => {
      if (!stripe) {
        return reply.code(503).send({ error: 'Stripe not configured' });
      }

      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(403).send({ error: 'Forbidden' });
      }

      const body = request.body as { plan?: WorkspacePlan; referral?: string };
      const plan = body.plan ?? 'team_starter';
      if (plan !== 'team_starter' && plan !== 'team_pro') {
        return reply.code(400).send({ error: 'Invalid plan' });
      }

      const priceId =
        plan === 'team_starter' ? env.STRIPE_PRICE_TEAM_STARTER : env.STRIPE_PRICE_TEAM_PRO;
      if (!priceId) {
        return reply.code(503).send({ error: 'Stripe price not configured' });
      }

      if (!(await allowOrReply(reply, 'checkout', workspaceId, 10, 60))) {
        return;
      }

      const workspaceRows = await options.db
        .select()
        .from(schema.workspaces)
        .where(eq(schema.workspaces.id, workspaceId))
        .limit(1);
      const workspace = workspaceRows[0];
      if (!workspace) {
        return reply.code(404).send({ error: 'Workspace not found' });
      }

      const members = await countWorkspaceMembers(options.db, workspaceId);
      const referral = typeof body.referral === 'string' ? body.referral.trim() : '';

      const session = await options.db.transaction(async (tx) => {
        // One checkout at a time per workspace. The others are refused instead of waiting, which
        // would hold a database connection each. A row lock could deadlock with the webhook.
        const [lock] = await tx.execute<{ locked: boolean }>(
          sql`select pg_try_advisory_xact_lock(hashtextextended(${workspaceId}, 0)) as locked`
        );
        if (!lock?.locked) {
          return 'busy';
        }
        const customerId = await ensureStripeCustomer(tx, stripe, workspace);
        if (await hasSubscriptionAfterClosingCheckouts(stripe, customerId)) {
          return 'subscribed';
        }
        return stripe.checkout.sessions.create({
          mode: 'subscription',
          customer: customerId,
          line_items: [{ price: priceId, quantity: Math.max(1, members.billable) }],
          success_url: `${env.WEB_PUBLIC_URL}/settings?billing=success`,
          cancel_url: `${env.WEB_PUBLIC_URL}/settings?billing=cancel`,
          client_reference_id: referral || undefined,
          metadata: { workspaceId, plan, ...(referral ? { referral } : {}) },
          subscription_data: {
            metadata: { workspaceId, plan, ...(referral ? { referral } : {}) },
          },
        });
      });
      if (session === 'busy') {
        return reply
          .header('Retry-After', '5')
          .code(429)
          .send({ error: 'A checkout page is already opening. Try again in a few seconds.' });
      }
      if (session === 'subscribed') {
        return reply
          .code(409)
          .send({ error: 'This workspace already has a subscription. Manage it in billing.' });
      }

      if (!session.url) {
        return reply.code(500).send({ error: 'Failed to create checkout session' });
      }

      const response: CheckoutSessionResponse = { url: session.url };
      return reply.send(response);
    }
  );

  app.post(
    '/v1/workspaces/:id/billing/portal',
    { preHandler: [authenticateRequest, requireWorkspaceRole('admin')] },
    async (request, reply) => {
      if (!stripe) {
        return reply.code(503).send({ error: 'Stripe not configured' });
      }

      const workspaceId = request.workspaceId;
      if (!workspaceId) {
        return reply.code(403).send({ error: 'Forbidden' });
      }

      const subRows = await options.db
        .select()
        .from(schema.workspaceSubscriptions)
        .where(eq(schema.workspaceSubscriptions.workspaceId, workspaceId))
        .limit(1);
      const customerId = subRows[0]?.stripeCustomerId;
      if (!customerId) {
        return reply.code(400).send({ error: 'No Stripe customer for this workspace' });
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${env.WEB_PUBLIC_URL}/settings?billing=portal`,
      });

      if (!session.url) {
        return reply.code(500).send({ error: 'Failed to create billing portal session' });
      }

      const response: CheckoutSessionResponse = { url: session.url };
      return reply.send(response);
    }
  );

  app.post('/v1/billing/webhook', async (request, reply) => {
    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
      return reply.code(503).send({ error: 'Stripe webhook not configured' });
    }

    const signature = request.headers['stripe-signature'];
    if (!signature || typeof signature !== 'string') {
      return reply.code(400).send({ error: 'Missing stripe-signature header' });
    }

    const rawBody = request.body;
    if (!(rawBody instanceof Buffer)) {
      return reply.code(400).send({ error: 'Invalid webhook payload' });
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch {
      return reply.code(400).send({ error: 'Invalid webhook signature' });
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const workspaceId = session.metadata?.workspaceId;
        const plan = session.metadata?.plan as WorkspacePlan | undefined;
        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id;
        const customerId =
          typeof session.customer === 'string' ? session.customer : session.customer?.id;

        if (workspaceId && plan && subscriptionId && customerId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          await applyStripeEvent(options.db, workspaceId, event, subscription, (tx) =>
            syncWorkspaceSubscription(tx, workspaceId, subscription, plan)
          );
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const workspaceId = subscription.metadata?.workspaceId;
        if (!workspaceId) {
          break;
        }

        if (event.type === 'customer.subscription.deleted') {
          await applyStripeEvent(options.db, workspaceId, event, subscription, async (tx) => {
            await tx
              .update(schema.workspaces)
              .set({ plan: 'free', updatedAt: new Date() })
              .where(eq(schema.workspaces.id, workspaceId));
            await tx
              .update(schema.workspaceSubscriptions)
              .set({ status: 'canceled', updatedAt: new Date() })
              .where(eq(schema.workspaceSubscriptions.workspaceId, workspaceId));
          });
          break;
        }

        await applyStripeEvent(options.db, workspaceId, event, subscription, (tx) =>
          syncWorkspaceSubscription(tx, workspaceId, subscription)
        );
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const invoiceSubscription = (
          invoice as Stripe.Invoice & { subscription?: string | Stripe.Subscription | null }
        ).subscription;
        const subscriptionId =
          typeof invoiceSubscription === 'string' ? invoiceSubscription : invoiceSubscription?.id;
        if (!subscriptionId) {
          break;
        }
        // Re-fetched, so the status is current (past_due, unpaid, canceled...), not assumed.
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const workspaceId = subscription.metadata?.workspaceId;
        if (workspaceId) {
          await applyStripeEvent(options.db, workspaceId, event, subscription, (tx) =>
            syncWorkspaceSubscription(tx, workspaceId, subscription)
          );
        }
        break;
      }
    }

    return reply.send({ received: true });
  });
}

export { getStripeClient, toBillingStatus, updateWorkspacePlan };
