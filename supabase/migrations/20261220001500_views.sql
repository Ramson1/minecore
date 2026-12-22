-- 20261220001500_views.sql
-- Reporting views. All security_invoker so RLS on the underlying tables
-- applies to the calling user. Source: docs/ARCHITECTURE.md section 6.

create view public.v_customer_summary
with (security_invoker = true) as
select
  p.id as customer_id,
  p.admin_id,
  p.full_name,
  p.email,
  p.status,
  p.created_at,
  w.available_balance_usd,
  w.pending_balance_usd,
  w.lifetime_deposits_usd,
  w.lifetime_earnings_usd,
  coalesce(c.active_contracts, 0) as active_contracts,
  coalesce(c.total_invested_usd, 0) as total_invested_usd,
  greatest(coalesce(p.last_seen_at, p.created_at), p.created_at) as last_activity_at
from public.profiles p
join public.wallets w on w.customer_id = p.id
left join lateral (
  select
    count(*) filter (where mc.status = 'active') as active_contracts,
    sum(mc.total_price_usd) as total_invested_usd
  from public.mining_contracts mc
  where mc.customer_id = p.id
) c on true
where p.role = 'customer';

create view public.v_contract_performance
with (security_invoker = true) as
select
  mc.id,
  mc.contract_number,
  mc.customer_id,
  mc.admin_id,
  mc.machine_id,
  mc.hashrate_ths,
  mc.status,
  mc.start_at,
  mc.end_at,
  mc.estimated_daily_output_usd,
  coalesce(sum(ma.net_output_usd), 0) as accrued_net_usd,
  coalesce(sum(ma.gross_output_usd), 0) as accrued_gross_usd,
  coalesce(avg(ma.uptime_ratio), 1) as avg_uptime_ratio
from public.mining_contracts mc
left join public.mining_accruals ma on ma.contract_id = mc.id
group by mc.id;

create view public.v_admin_finance_daily
with (security_invoker = true) as
select
  admin_id,
  date_trunc('day', created_at)::date as day,
  sum(case when entry_type = 'deposit' then amount_usd else 0 end) as deposits_usd,
  sum(case when entry_type = 'withdrawal' then -amount_usd else 0 end) as withdrawals_usd,
  sum(case when entry_type = 'contract_purchase' then -amount_usd else 0 end) as contract_sales_usd,
  sum(case when entry_type = 'mining_earning' then amount_usd else 0 end) as earnings_usd
from public.ledger_entries
group by admin_id, date_trunc('day', created_at);

revoke all on public.v_customer_summary, public.v_contract_performance,
  public.v_admin_finance_daily from anon, authenticated;
grant select on public.v_customer_summary, public.v_contract_performance,
  public.v_admin_finance_daily to authenticated, service_role;
