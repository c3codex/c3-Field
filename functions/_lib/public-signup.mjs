/** Compatibility route for previously published Welcome links. */
export function publicSignupRedirect(request) {
  const url = new URL(request.url)
  if (url.hostname !== "my.c3field.online" || url.pathname.replace(/\/$/, "") !== "/connect" || !["GET", "HEAD"].includes(request.method)) return null
  const target = new URL("https://c3field.online/connect")
  target.search = url.search
  return new Response(null, {status:307, headers:{location:target.href,"cache-control":"no-store"}})
}
