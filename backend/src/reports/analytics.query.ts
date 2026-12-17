export interface AnalyticsTotals {
  total: string;
  months: { month: string; amount: string }[];
  categories: { id: number; name: string; amount: string; percent: number }[];
  subscriptions: { id: number; name: string; amount: string }[];
}

export const analyticsQuery = `
  WITH bounds AS (
    SELECT CAST(:monthStart AS date) AS selected
  ),
  paid AS (
    SELECT p.paid_on, p.amount, s.id AS subscription_id, sv.name AS service_name,
           c.id AS category_id, c.name AS category_name
    FROM payments p
    JOIN subscriptions s ON s.id = p.subscription_id
    JOIN services sv ON sv.id = s.service_id
    JOIN categories c ON c.id = sv.category_id
    CROSS JOIN bounds b
    WHERE s.user_id = :userId AND p.currency = :currency
      AND p.paid_on >= b.selected - interval '5 months'
      AND p.paid_on < b.selected + interval '1 month'
  ),
  buckets AS (
    SELECT generate_series(selected - interval '5 months', selected, interval '1 month') AS month_start
    FROM bounds
  ),
  monthly AS (
    SELECT b.month_start, coalesce(sum(p.amount), 0) AS amount
    FROM buckets b
    LEFT JOIN paid p ON p.paid_on >= b.month_start AND p.paid_on < b.month_start + interval '1 month'
    GROUP BY b.month_start
  ),
  selected_payments AS (
    SELECT p.* FROM paid p CROSS JOIN bounds b WHERE p.paid_on >= b.selected
  ),
  total AS (
    SELECT coalesce(sum(amount), 0) AS amount FROM selected_payments
  ),
  category_totals AS (
    SELECT category_id AS id, category_name AS name, sum(amount) AS amount
    FROM selected_payments GROUP BY category_id, category_name
  ),
  top_subscriptions AS (
    SELECT subscription_id AS id, service_name AS name, sum(amount) AS amount
    FROM selected_payments GROUP BY subscription_id, service_name
    ORDER BY sum(amount) DESC, subscription_id LIMIT 5
  )
  SELECT t.amount::text AS total,
    (SELECT jsonb_agg(jsonb_build_object('month', to_char(m.month_start, 'YYYY-MM'), 'amount', m.amount::text)
                     ORDER BY m.month_start) FROM monthly m) AS months,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'amount', c.amount::text,
                      'percent', round(c.amount * 100 / nullif(t.amount, 0), 1))
                      ORDER BY c.amount DESC, c.id) FROM category_totals c), '[]'::jsonb) AS categories,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'amount', s.amount::text)
                      ORDER BY s.amount DESC, s.id) FROM top_subscriptions s), '[]'::jsonb) AS subscriptions
  FROM total t
`;
