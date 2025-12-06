-- Row-level security policies for leads

alter table leads enable row level security;

create policy select_leads_for_users on leads for select using (
  (
    (current_setting('request.jwt.claims.role', true) = 'admin' and leads.tenant_id::text = current_setting('request.jwt.claims.tenant_id', true))
    or
    (current_setting('request.jwt.claims.role', true) = 'counselor' and leads.owner_id::text = current_setting('request.jwt.claims.user_id', true))
    or
    (
      current_setting('request.jwt.claims.role', true) = 'counselor'
      and exists (
        select 1 from user_teams ut
        join teams t on t.id = ut.team_id
        where ut.user_id::text = current_setting('request.jwt.claims.user_id', true)
          and t.id::text = leads.owner_id::text
          and t.tenant_id::text = current_setting('request.jwt.claims.tenant_id', true)
      )
    )
  )
);

create policy insert_leads_for_tenant on leads for insert with check (
  (
    current_setting('request.jwt.claims.tenant_id', true) is not null
    and leads.tenant_id::text = current_setting('request.jwt.claims.tenant_id', true)
    and current_setting('request.jwt.claims.role', true) in ('admin','counselor')
  )
);
