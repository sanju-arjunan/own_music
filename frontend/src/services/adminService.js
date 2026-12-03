import api, { reportUploadProgress } from './api'

export const adminService = {
  async getStats(options = {}) {
    const response = await api.get('/admin/stats', options)
    return response.data
  },
  async getUsers(page = 1, q = '', options = {}) {
    const response = await api.get('/admin/users', {
      ...options,
      params: {
        ...options.params,
        page,
        q: q?.trim() || undefined,
      },
    })
    return response.data
  },
  async createAdminUser(account, options = {}) {
    const response = await api.post('/admin/users', account, options)
    return response.data
  },
  async updateUserRole(id, role, options = {}) {
    const response = await api.patch(`/admin/users/${id}/role`, { role }, options)
    return response.data
  },
  async deleteUser(id, options = {}) {
    const response = await api.delete(`/admin/users/${id}`, options)
    return response.data
  },
  async uploadSong(formData, onUploadProgress, options = {}) {
    const response = await api.post('/songs', formData, {
      ...options,
      timeout: options.timeout ?? 180000,
      onUploadProgress: (event) => {
        reportUploadProgress(event, onUploadProgress)
      },
    })
    return response.data
  },
  async getSongs(options = {}) {
    const response = await api.get('/songs', options)
    return response.data
  },
  async updateSong(id, formData, onUploadProgress, options = {}) {
    const response = await api.put(`/songs/${id}`, formData, {
      ...options,
      timeout: options.timeout ?? 180000,
      onUploadProgress: (event) => {
        reportUploadProgress(event, onUploadProgress)
      },
    })
    return response.data
  },
  async deleteSong(id, options = {}) {
    const response = await api.delete(`/songs/${id}`, options)
    return response.data
  },
}
