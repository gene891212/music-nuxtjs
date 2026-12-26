export const useSongSearch = () => {
  // Start from /songs?q= so the header, which renders before the page, already shows the search
  const searchQuery = useState<string>('otote-song-search', () => {
    const { path, query } = useRoute()
    return path === '/songs' && typeof query.q === 'string' ? query.q : ''
  })

  const clearSearch = () => {
    searchQuery.value = ''
  }

  return {
    searchQuery,
    clearSearch,
  }
}
