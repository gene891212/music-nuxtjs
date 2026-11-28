/// <reference types="youtube" />
import { ref } from 'vue'

// YouTube IFrame API 載入狀態
const isYouTubeAPIReady = ref(false)
const isYouTubeAPILoading = ref(false)

// 全域的 API 就緒 Promise
let apiReadyPromise: Promise<void> | null = null

/**
 * 載入 YouTube IFrame API
 * 確保只載入一次，並使用 Promise 追蹤載入狀態
 */
export function useYouTubeAPI() {
  const loadYouTubeAPI = (): Promise<void> => {
    if (isYouTubeAPIReady.value) {
      return Promise.resolve()
    }

    if (apiReadyPromise) {
      return apiReadyPromise
    }

    isYouTubeAPILoading.value = true

    apiReadyPromise = new Promise(resolve => {
      if (window.YT && window.YT.Player) {
        isYouTubeAPIReady.value = true
        isYouTubeAPILoading.value = false
        resolve()
        return
      }

      window.onYouTubeIframeAPIReady = () => {
        isYouTubeAPIReady.value = true
        isYouTubeAPILoading.value = false
        resolve()
      }

      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      const firstScriptTag = document.getElementsByTagName('script')[0]
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag)
      } else {
        document.head.appendChild(tag)
      }
    })

    return apiReadyPromise
  }

  return {
    loadYouTubeAPI,
    isYouTubeAPIReady,
    isYouTubeAPILoading,
  }
}

/**
 * YouTube Player Composable
 * 管理 YouTube Player 實例的生命週期與播放控制
 */
export function useYouTubePlayer() {
  const player = ref<YT.Player | null>(null)
  const playerState = ref<YT.PlayerState | null>(null)
  const duration = ref(0)
  const currentTime = ref(0)

  /**
   * 初始化 YouTube Player
   */
  const initPlayer = async (
    elementId: string,
    videoId: string,
    options?: {
      onReady?: (event: YT.PlayerEvent) => void
      onStateChange?: (event: YT.OnStateChangeEvent) => void
      onError?: (event: YT.OnErrorEvent) => void
    }
  ): Promise<YT.Player> => {
    const { loadYouTubeAPI } = useYouTubeAPI()

    await loadYouTubeAPI()

    return new Promise(resolve => {
      player.value = new YT.Player(elementId, {
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          showinfo: 0,
          fs: 1,
          enablejsapi: 1,
        },
        events: {
          onReady: (event: YT.PlayerEvent) => {
            duration.value = event.target.getDuration?.() ?? 0
            options?.onReady?.(event)
            resolve(event.target)
          },
          onStateChange: (event: YT.OnStateChangeEvent) => {
            playerState.value = event.data
            if (event.data === YT.PlayerState.PLAYING) {
              duration.value = event.target.getDuration?.() ?? duration.value
            }
            options?.onStateChange?.(event)
          },
          onError: options?.onError,
        },
      })
    })
  }

  /**
   * 播放影片
   */
  const play = () => {
    player.value?.playVideo?.()
  }

  /**
   * 暫停影片
   */
  const pause = () => {
    player.value?.pauseVideo?.()
  }

  /**
   * 停止影片
   */
  const stop = () => {
    player.value?.stopVideo?.()
  }

  /**
   * 設定音量 (0-100)
   */
  const setVolume = (volume: number) => {
    const clampedVolume = Math.max(0, Math.min(100, volume))
    player.value?.setVolume?.(clampedVolume)
  }

  /**
   * 取得音量
   */
  const getVolume = (): number => {
    return player.value?.getVolume?.() ?? 0
  }

  /**
   * 設定靜音
   */
  const mute = () => {
    player.value?.mute?.()
  }

  /**
   * 取消靜音
   */
  const unMute = () => {
    player.value?.unMute?.()
  }

  /**
   * 取得靜音狀態
   */
  const getMuted = (): boolean => {
    return player.value?.isMuted?.() ?? false
  }

  /**
   * 設定播放倍速
   */
  const setPlaybackRate = (rate: number) => {
    player.value?.setPlaybackRate?.(rate)
  }

  /**
   * 取得播放倍速
   */
  const getPlaybackRate = (): number => {
    return player.value?.getPlaybackRate?.() ?? 1
  }

  /**
   * 跳轉到指定時間 (秒)
   */
  const seekTo = (seconds: number) => {
    player.value?.seekTo?.(seconds, true)
  }

  /**
   * 載入新影片
   */
  const loadVideoById = (videoId: string) => {
    player.value?.loadVideoById?.(videoId)
  }

  /**
   * 取得當前播放時間 (秒)
   */
  const getCurrentTime = (): number => {
    return player.value?.getCurrentTime?.() ?? 0
  }

  /**
   * 取得影片總長度 (秒)
   */
  const getDuration = (): number => {
    return player.value?.getDuration?.() ?? 0
  }

  /**
   * 取得播放狀態
   */
  const getPlayerState = (): YT.PlayerState | undefined => {
    return player.value?.getPlayerState?.()
  }

  /**
   * 銷毀 Player
   */
  const destroy = () => {
    player.value?.destroy?.()
    player.value = null
    playerState.value = null
    duration.value = 0
    currentTime.value = 0
  }

  return {
    player,
    playerState,
    duration,
    currentTime,
    initPlayer,
    play,
    pause,
    stop,
    setVolume,
    getVolume,
    mute,
    unMute,
    getMuted,
    setPlaybackRate,
    getPlaybackRate,
    seekTo,
    loadVideoById,
    getCurrentTime,
    getDuration,
    getPlayerState,
    destroy,
  }
}
