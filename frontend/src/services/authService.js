import api from './api'

export const authService = {
  async register(credentials, options = {}) {
    const response = await api.post('/auth/register', credentials, options)
    return response.data
  },
  async login(credentials, options = {}) {
    const response = await api.post('/auth/login', credentials, options)
    return response.data
  },
  async logout(options = {}) {
    const response = await api.post('/auth/logout', undefined, options)
    return response.data
  },
  async getProfile(options = {}) {
    const response = await api.get('/auth/profile', options)
    return response.data
  },
  async updateProfile(changes, options = {}) {
    const response = await api.put('/auth/profile', changes, options)
    return response.data
  },
  async changePassword(passwords, options = {}) {
    const response = await api.put('/auth/password', passwords, options)
    return response.data
  },
}
