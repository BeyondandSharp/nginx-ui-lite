import gettext from '@/gettext'
import { normalizeLanguageCode } from '@/lib/helper/i18n'

// The store is also imported by unit tests without a browser environment.
const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
}
const persistStorage = typeof localStorage === 'undefined'
  ? memoryStorage
  : localStorage
const storageName = typeof window === 'undefined'
  ? 'main'
  : window.name || 'main'

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    language: '',
    theme: 'light',
    preference_theme: 'auto',
    node: {
      id: 0,
      name: 'Local',
    },
    server_name: '',
    route_path: '',
  }),
  getters: {
    is_remote(): boolean {
      return this.node.id !== 0
    },
  },
  actions: {
    set_language(lang: string) {
      // Every caller stores a catalog code; BCP-47 tags from persisted state,
      // the backend or another workspace pane are canonicalized first so the
      // catalog lookup and the X-Locale header never see zh-CN for zh_CN.
      const normalized = normalizeLanguageCode(lang)
      if (!normalized)
        return
      this.language = normalized
      gettext.current = normalized
    },
    set_theme(t: string) {
      this.theme = t
      document.body.setAttribute('class', t === 'dark'
        ? 'dark'
        : 'light')
    },
    set_preference_theme(t: string) {
      this.preference_theme = t
    },
    clear_node() {
      this.node.id = 0
      this.node.name = 'Local'
    },
  },
  persist: [
    {
      key: `LOCAL_${storageName}`,
      storage: persistStorage,
      pick: ['node', 'server_name', 'route_path'],
    },
    {
      storage: persistStorage,
      pick: ['language', 'theme', 'preference_theme'],
    },
  ],
})
