import api from './api'

export const songService = {
  async getSongs(options = {}) {
    const response = await api.get('/songs', options)
    return response.data
  },
  async getMusicDiscovery(options = {}) {
    const response = await api.get('/songs/discovery', options)
    return response.data
  },
  async searchSongs({ q, genre }, options = {}) {
    const response = await api.get('/songs/search', {
      ...options,
      params: {
        ...options.params,
        q: q?.trim() || undefined,
        genre: genre?.trim() || undefined,
      },
    })
    return response.data
  },
  async getGenres(options = {}) {
    const response = await api.get('/songs/genres', options)
    return response.data
  },
  async getSong(id, options = {}) {
    const response = await api.get(`/songs/${id}`, options)
    return response.data
  },
}
