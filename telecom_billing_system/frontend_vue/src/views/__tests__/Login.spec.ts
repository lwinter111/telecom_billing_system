import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import Login from '../Login.vue'
import { createTestingPinia } from '@pinia/testing'

// 模拟 vue-router
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>()
  return {
    ...actual,
    useRouter: () => ({
      push: vi.fn(),
    }),
    useRoute: () => ({
      query: {},
    }),
  }
})

describe('Login.vue', () => {
  it('正确渲染基础结构和标题', () => {
    const wrapper = mount(Login, {
      global: {
        plugins: [createTestingPinia()],
        stubs: {
          'el-form': true,
          'el-form-item': true,
          'el-input': true,
          'el-button': true
        }
      }
    })

    // 检查是否包含核心标题
    expect(wrapper.text()).toContain('电信收费管理系统')
    expect(wrapper.text()).toContain('安全登录')
    expect(wrapper.text()).toContain('Control Deck')
    
    // 检查测试账号按钮是否渲染
    const demoButtons = wrapper.findAll('.demo-item')
    expect(demoButtons.length).toBe(3)
  })
})
