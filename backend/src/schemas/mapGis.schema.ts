import { z } from 'zod';

export const mapAnalyticsQuerySchema = z.object({
  query: z.object({
    electionId: z.string().uuid().optional().or(z.literal('')),
    level: z.enum(['india', 'state', 'pc', 'ac', 'booth']).optional().default('india'),
    stateName: z.string().optional(),
    pcName: z.string().optional(),
    acName: z.string().optional(),
    boothId: z.string().uuid().optional().or(z.literal('')),
    metric: z
      .enum(['winning_party', 'vote_share', 'turnout', 'margin', 'total_votes', 'nota_votes', 'leading_party', 'custom_metric'])
      .optional()
      .default('winning_party'),
  }),
});

export const mapSearchQuerySchema = z.object({
  query: z.object({
    q: z.string().trim().min(1, 'Search query is required'),
  }),
});
