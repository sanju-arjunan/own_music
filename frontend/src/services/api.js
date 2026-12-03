import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()

const api = axios.create({
  baseURL: (configuredApiUrl || 'http://localhost:5000/api').replace(/\/+$/, ''),
  timeout: 20000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

export const getApiErrorMessage = (error) => {
  if (axios.isAxiosError(error)) {
    const responseMessage = error.response?.data?.message
    if (typeof responseMessage === 'string' && responseMessage.trim()) {
      return responseMessage
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The request timed out. Please try again.'
    }

    if (error.code === 'ERR_CANCELED') {
      return 'The request was canceled.'
    }

    if (error.request) {
      return 'Cannot reach the API. Check that the backend is running.'
    }
  }

  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}

export const isRequestCanceled = (error) =>
  axios.isCancel(error) || error?.code === 'ERR_CANCELED'

export const reportUploadProgress = (event, onProgress) => {
  if (event.total && typeof onProgress === 'function') {
    const progress = Math.round((event.loaded * 100) / event.total)
    onProgress(Math.min(100, Math.max(0, progress)))
  }
}

export default api
