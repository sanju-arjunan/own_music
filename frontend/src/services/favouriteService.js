import api from './api'

export const favouriteService = {
  async getFavourites(options = {}) {
    const response = await api.get('/favourites', options)
    return response.data
  },
  async addFavourite(songId, options = {}) {
    const response = await api.post(`/favourites/${songId}`, undefined, options)
    return response.data
  },
  async removeFavourite(songId, options = {}) {
    const response = await api.delete(`/favourites/${songId}`, options)
    return response.data
  },
}
