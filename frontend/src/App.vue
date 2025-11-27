<template>
  <div class="container">
    <h1>🔧 Нагрузочное тестирование API</h1>
    
    <div class="form-group">
      <label for="requestsCount">Количество запросов:</label>
      <input
        id="requestsCount"
        v-model.number="requestsCount"
        type="number"
        min="1"
        :disabled="isRunning"
        placeholder="Например: 100"
      />
    </div>

    <div class="form-group">
      <label for="delayMs">Задержка между запросами (мс):</label>
      <input
        id="delayMs"
        v-model.number="delayMs"
        type="number"
        min="0"
        :disabled="isRunning"
        placeholder="Например: 10"
      />
    </div>

    <div class="form-group">
      <label for="limit">Limit для запроса:</label>
      <input
        id="limit"
        v-model.number="limit"
        type="number"
        min="1"
        max="1000"
        :disabled="isRunning"
        placeholder="Например: 10"
      />
    </div>

    <button @click="startLoadTest" :disabled="isRunning || !requestsCount">
      {{ isRunning ? 'Тестирование...' : '🚀 Старт нагрузочного теста' }}
    </button>

    <div v-if="isRunning || stats.total > 0" class="stats">
      <div class="stat-card">
        <div class="stat-value">{{ stats.sent }}</div>
        <div class="stat-label">Отправлено</div>
      </div>
      <div class="stat-card success">
        <div class="stat-value">{{ stats.success }}</div>
        <div class="stat-label">Успешно</div>
      </div>
      <div class="stat-card error">
        <div class="stat-value">{{ stats.errors }}</div>
        <div class="stat-label">Ошибок</div>
      </div>
      <div class="stat-card time">
        <div class="stat-value">{{ formatTime(stats.elapsedTime) }}</div>
        <div class="stat-label">Время выполнения</div>
      </div>
    </div>

    <div v-if="stats.total > 0" class="progress-bar">
      <div
        class="progress-fill"
        :style="{ width: `${(stats.sent / stats.total) * 100}%` }"
      ></div>
    </div>

    <div v-if="logs.length > 0" class="logs">
      <div
        v-for="(log, index) in logs"
        :key="index"
        :class="['log-entry', log.type]"
      >
        [{{ log.time }}] {{ log.message }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import axios from 'axios'

// Use relative path in production (via nginx proxy), or env variable for dev
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:3000')

const requestsCount = ref(100)
const delayMs = ref(10)
const limit = ref(10)
const isRunning = ref(false)

const stats = reactive({
  total: 0,
  sent: 0,
  success: 0,
  errors: 0,
  elapsedTime: 0,
})

const logs = ref([])
let startTime = null
let timerInterval = null

const addLog = (message, type = 'info') => {
  const time = new Date().toLocaleTimeString()
  logs.value.unshift({ time, message, type })
  if (logs.value.length > 100) {
    logs.value = logs.value.slice(0, 100)
  }
}

const formatTime = (ms) => {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

const makeRequest = async () => {
  try {
    const response = await axios.get(`${API_URL}/items`, {
      params: {
        limit: limit.value,
        offset: 0,
      },
      timeout: 10000,
    })
    return { success: true, data: response.data }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

const startLoadTest = async () => {
  // Reset stats
  stats.total = requestsCount.value
  stats.sent = 0
  stats.success = 0
  stats.errors = 0
  stats.elapsedTime = 0
  logs.value = []
  isRunning.value = true
  startTime = Date.now()

  addLog(`Начало нагрузочного теста: ${stats.total} запросов, задержка ${delayMs.value}ms`, 'info')

  // Start timer
  timerInterval = setInterval(() => {
    stats.elapsedTime = Date.now() - startTime
  }, 100)

  // Execute requests
  const requests = []
  for (let i = 0; i < stats.total; i++) {
    if (delayMs.value > 0 && i > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs.value))
    }

    const requestPromise = makeRequest().then(result => {
      stats.sent++
      if (result.success) {
        stats.success++
        if (stats.sent % 10 === 0) {
          addLog(`Запрос ${stats.sent}: успешно`, 'success')
        }
      } else {
        stats.errors++
        addLog(`Запрос ${stats.sent}: ошибка - ${result.error}`, 'error')
      }
    })

    requests.push(requestPromise)
  }

  // Wait for all requests to complete
  await Promise.all(requests)

  // Stop timer
  if (timerInterval) {
    clearInterval(timerInterval)
  }

  const totalTime = Date.now() - startTime
  stats.elapsedTime = totalTime

  addLog(
    `Тестирование завершено! Успешно: ${stats.success}, Ошибок: ${stats.errors}, Время: ${formatTime(totalTime)}`,
    stats.errors === 0 ? 'success' : 'info'
  )

  isRunning.value = false
}
</script>

