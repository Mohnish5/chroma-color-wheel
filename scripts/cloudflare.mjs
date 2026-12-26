const tools = /^\/tools(?:\/(?:image|contrast|vision|distribution|preview|theory))?\/?$/

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if ((request.method === 'GET' || request.method === 'HEAD') && tools.test(url.pathname)) {
      const response = await env.ASSETS.fetch(new Request(new URL('/', url), request))
      const headers = new Headers(response.headers)
      headers.set('Cache-Control', 'no-cache')
      return new Response(response.body, { status: response.status, headers })
    }
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  },
}
