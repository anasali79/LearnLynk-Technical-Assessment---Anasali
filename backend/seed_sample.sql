-- Seed sample data for testing
-- Replace tenant_id and user ids with real values if needed

-- Insert a tenant-level lead
insert into leads (tenant_id, owner_id, name, email)
values (
  gen_random_uuid(),
  gen_random_uuid(),
  'Seed Lead',
  'seed@example.com'
)
returning id, tenant_id;

-- After you get application id from below, you can call the edge function to create tasks
-- Create an application linked to the lead (replace <lead_id> with output from above)
-- insert into applications (tenant_id, lead_id, program, status) values ('<tenant_id>','<lead_id>','Seed Program','pending') returning id;
