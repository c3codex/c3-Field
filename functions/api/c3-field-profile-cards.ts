// Superseded transport. Public Profile Cards resolve directly through the
// bounded registered anonymous reader. Do not forward any privileged key.
export const onRequest: PagesFunction = async () => new Response(
  JSON.stringify({ standing: 'DNR', reason: 'use_registered_public_receiver' }),
  { status: 410, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } },
)
