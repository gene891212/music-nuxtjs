<script setup lang="ts">
/// <reference types="youtube" />
import { ref, onMounted, onBeforeUnmount, watch, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    videoId?: string
    autoplay?: boolean
    aspectRatio?: '16:9' | '1:1'
  }>(),
  {
    videoId: undefined,
    autoplay: false,
    aspectRatio: '16:9',
  }
)

const emit = defineEmits<{
  ready: [player: YT.Player]
  stateChange: [state: YT.PlayerState]
  error: [event: YT.OnErrorEvent]
}>()

const {
  player,
  initPlayer,
  play,
  pause,
  seekTo,
  setVolume,
  getVolume,
  mute,
  unMute,
  getMuted,
  setPlaybackRate,
  getPlaybackRate,
  getCurrentTime,
  getDuration,
  getPlayerState,
  loadVideoById,
  destroy,
} = useYouTubePlayer()

const uid = useId()
const playerContainerId = `youtube-player-${uid}`
const isReady = ref(false)
let isMounted = false
let isInitializing = false

const mountPlayer = async (videoId: string) => {
  if (!videoId || isInitializing || !isMounted) return
  isInitializing = true
  try {
    await initPlayer(playerContainerId, videoId, {
      onReady: (event: YT.PlayerEvent) => {
        if (!isMounted) return
        isReady.value = true
        emit('ready', event.target)
        if (props.autoplay) {
          play()
        }
      },
      onStateChange: (event: YT.OnStateChangeEvent) => {
        if (!isMounted) return
        emit('stateChange', event.data)
      },
      onError: (event: YT.OnErrorEvent) => {
        console.error('YouTube Player Error:', event)
        emit('error', event)
      },
    })
  } catch (error) {
    console.error('Failed to initialize YouTube player:', error)
  } finally {
    isInitializing = false
  }
}

onMounted(() => {
  isMounted = true
  if (props.videoId) {
    mountPlayer(props.videoId)
  }
})

onBeforeUnmount(() => {
  isMounted = false
  isReady.value = false
  destroy()
})

watch(
  () => props.videoId,
  newVideoId => {
    if (!newVideoId) return
    if (isReady.value) {
      loadVideoById(newVideoId)
    } else if (isMounted) {
      mountPlayer(newVideoId)
    }
  }
)

defineExpose({
  player,
  isReady,
  play,
  pause,
  seekTo,
  setVolume,
  getVolume,
  mute,
  unMute,
  getMuted,
  setPlaybackRate,
  getPlaybackRate,
  getCurrentTime,
  getDuration,
  getPlayerState,
})
</script>

<template>
  <ClientOnly>
    <div
      class="youtube-player-wrapper w-full h-full"
      :class="props.aspectRatio === '1:1' ? 'is-square' : 'is-wide'"
    >
      <div :id="playerContainerId" class="youtube-iframe-host w-full h-full" />
    </div>
    <template #fallback>
      <div
        class="youtube-player-fallback w-full h-full flex items-center justify-center"
        :class="props.aspectRatio === '1:1' ? 'is-square' : 'is-wide'"
      >
        <div class="text-center text-xs font-mono tracking-wider">
          <div class="fallback-spinner mx-auto mb-3" />
          <p>載入播放器中...</p>
        </div>
      </div>
    </template>
  </ClientOnly>
</template>

<style scoped>
.youtube-player-wrapper,
.youtube-player-fallback {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--band-b, light-dark(#f1f1ec, #13161b));
  color: var(--ink-secondary, light-dark(#565b65, #a4acb8));
}

.youtube-player-wrapper.is-wide,
.youtube-player-fallback.is-wide {
  aspect-ratio: 16 / 9;
}

.youtube-player-wrapper.is-square,
.youtube-player-fallback.is-square {
  aspect-ratio: 1 / 1;
}

.youtube-iframe-host {
  width: 100%;
  height: 100%;
}

/* 確保 YouTube iframe 緊密貼合容器，避免黑邊滲出 */
.youtube-player-wrapper :deep(iframe) {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

.fallback-spinner {
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  border: 2px solid var(--rule, rgba(20, 21, 24, 0.14));
  border-top-color: var(--accent, #1f4e8c);
  animation: yt-spin 0.8s linear infinite;
}

@keyframes yt-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
