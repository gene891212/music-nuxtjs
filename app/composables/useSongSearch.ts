export const useSongSearch = () => {
  const searchQuery = useState<string>('otote-song-search', () => '')

  const clearSearch = () => {
    searchQuery.value = ''
  }

  return {
    searchQuery,
    clearSearch,
  }
}
