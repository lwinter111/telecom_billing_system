import axios from 'axios'
import type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL, REQUEST_TIMEOUT } from '../config/env'
import router from '../router'
import { buildLoginRedirectRoute, LOGIN_ROUTE_NAME } from '../router/guards'
import { useUserStore } from '../store/user'
import type { ApiResponse } from '../types'
import { showError } from './feedback'

type ErrorResponse = {
  message?: string
  error?: string
}

const request: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
})

request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

function getErrorMessage(error: AxiosError<ErrorResponse>) {
  if (!error.response) {
    return '请求超时或网络异常，请稍后重试'
  }

  return error.response.data?.message || error.response.data?.error || `请求失败 (${error.response.status})`
}

export function extractErrorMessage(error: unknown) {
  return getErrorMessage(error as AxiosError<ErrorResponse>)
}

function redirectToLogin() {
  const userStore = useUserStore()
  userStore.logout()
  router.replace(buildLoginRedirectRoute(router.currentRoute.value.fullPath))
}

request.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ErrorResponse>) => {
    if (error.response?.status === 401 && router.currentRoute.value.name !== LOGIN_ROUTE_NAME) {
      redirectToLogin()
    }

    showError(getErrorMessage(error))
    return Promise.reject(error)
  },
)

const http = {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return request.get<ApiResponse<T>>(url, config).then((response) => response.data)
  },
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return request.post<ApiResponse<T>>(url, data, config).then((response) => response.data)
  },
  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return request.put<ApiResponse<T>>(url, data, config).then((response) => response.data)
  },
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return request.delete<ApiResponse<T>>(url, config).then((response) => response.data)
  },
}

export default http
