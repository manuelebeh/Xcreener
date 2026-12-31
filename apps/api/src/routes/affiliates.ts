import { createHmac, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { env } from '../env';

interface RewardfulWebhookPayload {
  event: string;
}

function verifyRewardfulSignature(rawBody: string, signature: string | undefined): boolean {
  const secret = env.REWARDFUL_WEBHOOK_SECRET;
  if (!secret || !signature) {
    return env.NODE_ENV === 'development';
  }

  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function registerAffiliateRoutes(app: FastifyInstance) {
  app.post('/v1/webhooks/rewardful', async (request, reply) => {
    if (!(request.body instanceof Buffer)) {
      return reply.code(400).send({ error: 'Invalid webhook payload' });
    }
    const rawBody = request.body.toString('utf8');
    const signature = request.headers['x-rewardful-signature'] as string | undefined;

    if (!verifyRewardfulSignature(rawBody, signature)) {
      return reply.code(401).send({ error: 'Invalid webhook signature' });
    }

    let payload: RewardfulWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as RewardfulWebhookPayload;
    } catch {
      return reply.code(400).send({ error: 'Invalid JSON payload' });
    }

    request.log.info({ event: payload.event }, 'Rewardful webhook processed');
    return reply.send({ received: true });
  });
}
