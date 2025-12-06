// @ts-nocheck
import { serve } from 'std/server';
import { createClient } from '@supabase/supabase-js';

const VALID_TYPES = ['call', 'email', 'review'];

serve(async (req) => {
  try {
    if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

    const body = await req.json().catch(() => null);
    if (!body) return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });

    const { application_id, task_type, due_at } = body;
    if (!application_id || !task_type || !due_at) {
      return new Response(JSON.stringify({ error: 'application_id, task_type and due_at are required' }), { status: 400 });
    }
    if (!VALID_TYPES.includes(task_type)) {
      return new Response(JSON.stringify({ error: 'Invalid task_type' }), { status: 400 });
    }

    const due = new Date(due_at);
    if (Number.isNaN(due.getTime())) return new Response(JSON.stringify({ error: 'Invalid due_at' }), { status: 400 });
    if (due <= new Date()) return new Response(JSON.stringify({ error: 'due_at must be in the future' }), { status: 400 });

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: 'Server misconfiguration' }), { status: 500 });
    }

    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

    const appRes = await sb.from('applications').select('tenant_id').eq('id', application_id).maybeSingle();
    if (appRes.error) {
      console.error('Error fetching application', appRes.error);
      return new Response(JSON.stringify({ error: 'Failed to fetch application' }), { status: 500 });
    }
    if (!appRes.data) {
      return new Response(JSON.stringify({ error: 'application_id not found' }), { status: 400 });
    }

    const tenant_id = appRes.data.tenant_id;
    const payload: any = {
      tenant_id,
      application_id,
      type: task_type,
      due_at: due.toISOString()
    };
    if (body.title) payload.title = body.title;

    const insert = await sb.from('tasks').insert(payload).select('id').single();

    if (insert.error) {
      console.error('Insert error', insert.error);
      const msg = insert.error.message || 'DB insert failed';
      return new Response(JSON.stringify({ error: msg }), { status: 400 });
    }

    return new Response(JSON.stringify({ success: true, task_id: insert.data.id }), { status: 200 });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
});
