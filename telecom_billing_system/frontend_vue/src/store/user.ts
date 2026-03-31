import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '../types'
import SecureLS from 'secure-ls'

// 延迟初始化以兼容测试环境和服务器渲染环境
let ls: SecureLS | null = null
function getLS(): SecureLS {
  if (!ls) {
    ls = new SecureLS({ isCompression: false })
  }
  return ls
}

export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  const token = ref('')

  function loginSuccess(userInfo: User, authToken: string) {
    user.value = userInfo
    token.value = authToken
  }

  function setUser(userInfo: User | null) {
    user.value = userInfo
  }

  function logout() {
    user.value = null
    token.value = ''
  }

  return { user, token, loginSuccess, setUser, logout }
}, {
  persist: {
    storage: {
      getItem: (key) => getLS().get(key),
      setItem: (key, value) => getLS().set(key, value),
    },
  },
})
