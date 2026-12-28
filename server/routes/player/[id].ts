// Song pages used to live at /player/<id>; keep old links and search results working
export default defineEventHandler(event => {
  if (event.method !== 'GET' && event.method !== 'HEAD') {
    throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' })
  }

  const id = getRouterParam(event, 'id') ?? ''
  if (!/^[1-9]\d*$/.test(id)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found', data: { kind: 'song' } })
  }

  return sendRedirect(event, `/songs/${id}${getRequestURL(event).search}`, 301)
})
