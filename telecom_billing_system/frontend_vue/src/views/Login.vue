<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, User } from '@element-plus/icons-vue'
import request from '../utils/request'
import { useUserStore } from '../store/user'
import type { AuthPayload } from '../types'
import { showError, showSuccess } from '../utils/feedback'

type FeatureCard = {
  key: string
  tag: string
  title: string
}

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref()
const sceneRef = ref<HTMLElement | null>(null)
const loading = ref(false)
const activeCard = ref(0)
const pointerX = ref(0.48)
const pointerY = ref(0.52)
const form = reactive({ username: '', password: '' })

const cards: FeatureCard[] = [
  { key: 'billing', tag: '01', title: '账单联动' },
  { key: 'payment', tag: '02', title: '缴费刷新' },
  { key: 'service', tag: '03', title: '运营概览' },
]
const visibleCards = computed(() =>
  cards.map((card, index) => ({
    ...card,
    order: (index - activeCard.value + cards.length) % cards.length,
  })),
)

const cursorHaloStyle = computed(() => ({
  left: `${pointerX.value * 100}%`,
  top: `${pointerY.value * 100}%`,
}))
const redirectTarget = computed(() => {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

let timer: number | null = null

function onHeroMove(event: MouseEvent) {
  const scene = sceneRef.value
  if (!scene) return
  const rect = scene.getBoundingClientRect()
  pointerX.value = Math.min(0.97, Math.max(0.03, (event.clientX - rect.left) / rect.width))
  pointerY.value = Math.min(0.94, Math.max(0.06, (event.clientY - rect.top) / rect.height))
}

function onHeroLeave() {
  pointerX.value = 0.48
  pointerY.value = 0.52
}

function getCardStyle(order: number) {
  if (order === 0) {
    return {
      transform: 'translate3d(0, 0, 0) rotate(-4deg) scale(1)',
      opacity: '1',
      zIndex: '3',
    }
  }
  if (order === 1) {
    return {
      transform: 'translate3d(28px, 24px, 0) rotate(2deg) scale(0.95)',
      opacity: '0.72',
      zIndex: '2',
    }
  }
  return {
    transform: 'translate3d(54px, 46px, 0) rotate(6deg) scale(0.89)',
    opacity: '0.46',
    zIndex: '1',
  }
}

function nextCard() {
  activeCard.value = (activeCard.value + 1) % cards.length
}

function startRotation() {
  stopRotation()
  timer = window.setInterval(nextCard, 2600)
}

function stopRotation() {
  if (timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
}

async function handleLogin() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    const res = await request.post<AuthPayload>('/api/auth/login', {
      username: form.username,
      password: form.password,
    })
    const payload = res.data
    if (payload?.token && payload.user) {
      userStore.loginSuccess(payload.user, payload.token)
      showSuccess('登录成功，正在进入系统')
      router.push(redirectTarget.value)
      return
    }
    showError(res.message || '登录失败')
  } finally {
    loading.value = false
  }
}

function fillDemo(username: string, password: string) {
  form.username = username
  form.password = password
}

onMounted(startRotation)
onBeforeUnmount(stopRotation)
</script>

<template>
  <div class="login-page">
    <div ref="sceneRef" class="login-scene" @mousemove="onHeroMove" @mouseleave="onHeroLeave">
      <div class="scene-halo-layer">
        <span class="cursor-halo" :style="cursorHaloStyle"></span>
      </div>

      <section class="hero-panel">
        <div class="particle-field"></div>

        <div class="hero-badge breathe-pill">Telecom Pulse</div>
        <h1 class="hero-title">电信收费管理系统</h1>

        <div class="stack-wrap" @mouseenter="stopRotation" @mouseleave="startRotation">
          <article
            v-for="card in visibleCards"
            :key="card.key"
            class="feature-card"
            :style="getCardStyle(card.order)"
          >
            <div class="card-inner breathe-card">
              <span class="feature-tag">{{ card.tag }}</span>
              <h2>{{ card.title }}</h2>
            </div>
          </article>
        </div>

        <div class="stack-dots">
          <button
            v-for="(card, index) in cards"
            :key="card.key"
            type="button"
            class="stack-dot holo-btn"
            :class="{ active: index === activeCard }"
            @click="activeCard = index"
          ></button>
        </div>
      </section>

      <section class="login-panel">
        <div class="login-shell breathe-shell">
          <div class="login-head">
            <p class="eyebrow">安全登录</p>
            <h2 class="deck-title">Control Deck</h2>
          </div>

          <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="login-form" @submit.prevent>
            <el-form-item label="用户名" prop="username">
              <el-input
                v-model="form.username"
                placeholder="输入用户名"
                :prefix-icon="User"
                size="large"
                autocomplete="username"
              />
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input
                v-model="form.password"
                type="password"
                placeholder="输入密码"
                :prefix-icon="Lock"
                size="large"
                show-password
                autocomplete="current-password"
                @keyup.enter="handleLogin"
              />
            </el-form-item>
            <el-button class="submit-btn holo-btn breathe-btn" type="primary" size="large" :loading="loading" @click="handleLogin">
              登录
            </el-button>
          </el-form>

          <div class="demo-section">
            <div class="demo-title">
              <span>测试账号</span>
              <small>点击填充</small>
            </div>
            <div class="demo-list">
              <button class="demo-item holo-btn breathe-btn" type="button" @click="fillDemo('admin', 'admin123')">
                <span>管理员</span>
                <strong>admin / admin123</strong>
              </button>
              <button class="demo-item holo-btn breathe-btn" type="button" @click="fillDemo('sales1', 'sales123')">
                <span>业务员</span>
                <strong>sales1 / sales123</strong>
              </button>
              <button class="demo-item holo-btn breathe-btn" type="button" @click="fillDemo('user2', '123456')">
                <span>普通用户</span>
                <strong>user2 / 123456</strong>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(circle at 16% 6%, rgba(103, 152, 255, 0.16), rgba(103, 152, 255, 0) 26%),
    radial-gradient(circle at 84% 12%, rgba(255, 173, 80, 0.12), rgba(255, 173, 80, 0) 24%),
    linear-gradient(180deg, #ffffff 0%, #fbfcff 100%);
}

.login-scene {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(400px, 1fr);
  gap: 20px;
  padding: 24px;
}

.scene-halo-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.hero-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
  padding: 10px 24px 10px 36px;
}

.particle-field {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.cursor-halo {
  position: absolute;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background:
    radial-gradient(circle, rgba(255, 255, 255, 0.96) 0 24%, rgba(155, 168, 255, 0.2) 28%, rgba(155, 168, 255, 0.1) 36%, rgba(155, 168, 255, 0) 68%),
    radial-gradient(circle, rgba(255, 138, 97, 0.16) 0 14%, rgba(255, 138, 97, 0) 58%);
  border: 1px solid rgba(149, 160, 255, 0.18);
  box-shadow:
    0 0 34px rgba(92, 122, 255, 0.14),
    0 0 88px rgba(255, 132, 92, 0.08);
  transform: translate(-50%, -50%);
  animation: haloFloat 3.6s ease-in-out infinite;
  transition:
    left 0.18s ease-out,
    top 0.18s ease-out;
}

.hero-badge {
  position: relative;
  z-index: 1;
  display: inline-flex;
  width: fit-content;
  align-items: center;
  padding: 0 16px;
  height: 34px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(120, 135, 255, 0.16);
  color: #4f68ff;
  font: 700 10px/1 'Trebuchet MS', 'Aptos', sans-serif;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  backdrop-filter: blur(12px);
}

.hero-title {
  position: relative;
  z-index: 1;
  max-width: 620px;
  margin: 18px 0 8px;
  font: 700 clamp(32px, 4.2vw, 56px) / 0.92 'STZhongsong', 'STKaiti', 'KaiTi', 'Georgia', serif;
  letter-spacing: 0.06em;
  background: linear-gradient(92deg, #11141a, #4f68ff, #ff7a55, #11141a);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: titleFlow 7.6s linear infinite;
}

.stack-wrap {
  position: relative;
  z-index: 1;
  width: min(560px, 100%);
  height: 250px;
  margin-top: 20px;
}

.feature-card {
  position: absolute;
  inset: 0 auto auto 0;
  width: min(470px, 100%);
  min-height: 150px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(132, 143, 175, 0.14);
  box-shadow: 0 24px 46px rgba(92, 100, 129, 0.12);
  transition:
    transform 0.85s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.6s ease;
  backdrop-filter: blur(12px);
}

.login-panel {
  min-width: 0;
}

.card-inner {
  height: 100%;
  padding: 22px 24px;
  border-radius: inherit;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.94), rgba(247, 249, 255, 0.72));
}

.feature-tag {
  display: inline-flex;
  color: #5a66ff;
  font: 700 10px/1 'Trebuchet MS', sans-serif;
  letter-spacing: 0.22em;
}

.feature-card h2 {
  margin: 20px 0 0;
  color: #141821;
  font: 700 28px/1 'STZhongsong', 'STKaiti', 'KaiTi', serif;
  letter-spacing: 0.05em;
}

.stack-dots {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.stack-dot {
  width: 34px;
  height: 6px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: rgba(116, 126, 148, 0.2);
  cursor: pointer;
  transition: all 0.25s ease;
}

.stack-dot.active {
  background: linear-gradient(90deg, #4f7cff, #ff7b55);
  box-shadow: 0 0 18px rgba(79, 124, 255, 0.22);
}

.login-panel {
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-shell {
  width: 100%;
  max-width: 408px;
  max-height: calc(100vh - 48px);
  padding: 20px 20px 16px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(126, 137, 168, 0.14);
  box-shadow: 0 24px 48px rgba(93, 101, 129, 0.12);
  backdrop-filter: blur(14px);
  overflow: auto;
}

.login-head {
  margin-bottom: 14px;
}

.eyebrow {
  margin: 0 0 8px;
  color: #5362ff;
  font: 700 10px/1 'Trebuchet MS', sans-serif;
  letter-spacing: 0.22em;
  text-transform: uppercase;
}

.deck-title {
  margin: 0;
  font: 700 26px/1 'STZhongsong', 'STKaiti', 'KaiTi', serif;
  letter-spacing: 0.12em;
  background: linear-gradient(90deg, #13151b, #4f68ff, #ff7a55, #13151b);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: titleFlow 7s linear infinite;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 10px;
}

.login-form :deep(.el-form-item__label) {
  padding-bottom: 5px;
  color: #1b1f28;
  font: 700 12px/1.2 'Trebuchet MS', sans-serif;
  letter-spacing: 0.06em;
}

.login-form :deep(.el-input__wrapper) {
  min-height: 46px;
  border-radius: 16px;
  background: rgba(247, 249, 255, 0.96);
  box-shadow: inset 0 0 0 1px rgba(124, 136, 170, 0.14);
}

.login-form :deep(.el-input__inner) {
  font: 600 14px/1.2 'Trebuchet MS', 'Aptos', sans-serif;
}

.submit-btn {
  width: 100%;
  height: 46px;
  margin-top: 4px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(90deg, #11141a, #151922);
  color: #fff;
  font: 700 14px/1 'Trebuchet MS', sans-serif;
  letter-spacing: 0.14em;
}

.demo-section {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid rgba(118, 130, 159, 0.14);
}

.demo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  color: #191d26;
  font: 700 12px/1.2 'Trebuchet MS', sans-serif;
  letter-spacing: 0.05em;
}

.demo-title small {
  color: #77808f;
  font: 600 10px/1.2 'Trebuchet MS', sans-serif;
  letter-spacing: 0.08em;
}

.demo-list {
  display: grid;
  gap: 8px;
  margin-top: 8px;
}

.demo-item {
  padding: 9px 12px;
  border: 1px solid rgba(122, 136, 170, 0.12);
  border-radius: 16px;
  background: rgba(252, 253, 255, 0.92);
  color: #111318;
  text-align: left;
  cursor: pointer;
}

.demo-item span {
  display: block;
  color: #6f7784;
  font: 700 10px/1 'Trebuchet MS', sans-serif;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.demo-item strong {
  display: block;
  margin-top: 4px;
  font: 700 12px/1.3 'Trebuchet MS', sans-serif;
}

.holo-btn {
  position: relative;
  overflow: hidden;
  transition:
    transform 0.28s ease,
    box-shadow 0.28s ease;
}

.holo-btn::before {
  content: '';
  position: absolute;
  inset: -2px;
  background: linear-gradient(120deg, transparent 22%, rgba(255, 255, 255, 0.84) 34%, transparent 46%);
  transform: translateX(-150%);
  transition: transform 0.75s ease;
  pointer-events: none;
}

.holo-btn:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 28px rgba(88, 101, 141, 0.16);
}

.holo-btn:hover::before {
  transform: translateX(150%);
}

.breathe-shell {
  animation: shellFloat 4.8s ease-in-out infinite;
}

.breathe-card {
  animation: cardFloat 4.2s ease-in-out infinite;
}

.breathe-btn,
.breathe-pill,
.stack-dot {
  animation: softBreath 3.6s ease-in-out infinite;
}

@keyframes haloFloat {
  0% {
    transform: translate(-50%, -50%) scale(0.92);
    opacity: 0.72;
  }
  50% {
    transform: translate(-50%, -50%) scale(1.06);
    opacity: 0.98;
  }
  100% {
    transform: translate(-50%, -50%) scale(0.92);
    opacity: 0.72;
  }
}

@keyframes shellFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}

@keyframes cardFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

@keyframes softBreath {
  0%,
  100% {
    transform: translateY(0);
    box-shadow: 0 0 0 rgba(94, 108, 151, 0);
  }
  50% {
    transform: translateY(-3px);
    box-shadow: 0 14px 26px rgba(94, 108, 151, 0.1);
  }
}

@keyframes titleFlow {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 220% 50%;
  }
}

@media (max-width: 1180px) {
  .login-scene {
    grid-template-columns: 1fr;
  }

  .hero-title {
    font-size: 44px;
  }

  .stack-wrap {
    width: min(440px, 100%);
  }
}

@media (max-width: 720px) {
  .login-scene {
    padding: 14px;
    gap: 16px;
  }

  .hero-panel {
    padding: 6px 2px 0;
  }

  .hero-title {
    font-size: 34px;
  }

  .stack-wrap {
    height: 214px;
  }

  .feature-card {
    width: min(320px, 100%);
    min-height: 132px;
  }

  .feature-card h2 {
    font-size: 22px;
  }

  .login-shell {
    padding: 16px 14px 14px;
    border-radius: 22px;
  }

  .deck-title {
    font-size: 22px;
  }
}
</style>
