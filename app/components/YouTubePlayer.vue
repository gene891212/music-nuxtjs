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
      class="youtube-player-wrapper relative w-full h-full overflow-hidden bg-band-b text-ink-secondary"
      :class="props.aspectRatio === '1:1' ? 'aspect-square' : 'aspect-video'"
    >
      <div :id="playerContainerId" class="w-full h-full" />
    </div>
    <template #fallback>
      <div
        class="relative w-full h-full overflow-hidden flex items-center justify-center bg-band-b text-ink-secondary"
        :class="props.aspectRatio === '1:1' ? 'aspect-square' : 'aspect-video'"
      >
        <div class="text-center text-xs font-mono">
          <div
            class="w-6 h-6 mx-auto mb-3 rounded-full border-2 border-rule border-t-accent animate-[spin_0.8s_linear_infinite]"
          />
          <p>載入播放器中…</p>
        </div>
      </div>
    </template>
  </ClientOnly>
</template>

<style scoped>
/* 確保 YouTube iframe 緊密貼合容器，避免黑邊滲出 */
.youtube-player-wrapper :deep(iframe) {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}
</style>
