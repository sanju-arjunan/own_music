import api from './api'

export const recentlyPlayedService = {
  async getRecentlyPlayed(options = {}) {
    const response = await api.get('/recently-played', options)
    return response.data
  },
  async recordPlay(songId, options = {}) {
    const response = await api.post(`/recently-played/${songId}`, undefined, options)
    return response.data
  },
}
