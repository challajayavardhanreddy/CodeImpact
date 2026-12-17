import axios from 'axios'
const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  withCredentials: true,
  timeout: 20000,
})
export async function api(path, method = 'get', data) {
  try {
    const response = await http({
      url: path,
      method,
      data,
      headers: method === 'get' ? {} : { 'X-CodeImpact': '1' },
    })
    return response.data.data
  } catch (err) {
    const status = err.response?.status
    if (status === 401 && !['/auth/login', '/auth/register', '/auth/me'].includes(path))
      window.dispatchEvent(new Event('expired'))
    throw Object.assign(
      new Error(
        err.response?.data?.error?.message ||
          'Cannot reach the API. Check your connection and server.',
      ),
      { status },
    )
  }
}
