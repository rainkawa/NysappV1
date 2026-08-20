import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const body = await req.json();
    const to = body?.to;
    if (!to || typeof to !== 'string' || !/^[^@]+@[^@]+\.[^@]+$/.test(to)) {
      return Response.json({ error: 'Geçerli bir e-posta adresi girin' }, { status: 400 });
    }
    await base44.asServiceRole.integrations.Core.SendEmail({
      to,
      subject: 'Threads - Test e-postası',
      body: '<p>Bu, yönetim panelinden gönderilen bir test e-postasıdır.</p><p>E-posta sunucusu çalışıyor.</p>',
    });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}