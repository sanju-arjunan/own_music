import api from './api'

export const playlistService = {
  async getPlaylists(options = {}) {
    const response = await api.get('/playlists', options)
    return response.data
  },
  async getPlaylist(id, options = {}) {
    const response = await api.get(`/playlists/${id}`, options)
    return response.data
  },
  async createPlaylist(playlist, options = {}) {
    const response = await api.post('/playlists', playlist, options)
    return response.data
  },
  async updatePlaylist(id, changes, options = {}) {
    const response = await api.put(`/playlists/${id}`, changes, options)
    return response.data
  },
  async deletePlaylist(id, options = {}) {
    const response = await api.delete(`/playlists/${id}`, options)
    return response.data
  },
  async addSong(id, songId, options = {}) {
    const response = await api.post(`/playlists/${id}/songs`, { songId }, options)
    return response.data
  },
  async removeSong(id, songId, options = {}) {
    const response = await api.delete(`/playlists/${id}/songs/${songId}`, options)
    return response.data
  },
}
