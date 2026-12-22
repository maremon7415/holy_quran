/** Opening things from a guide. Light: imports no guide data, so any screen can use it. */
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { mapWebPath } from '@/features/native/web-links'

type Href = Parameters<typeof router.push>[0]

/** A link written for the website (`/learn/wudu`, `/dua/x`): its app screen, or the web page when there is none. */
export function openWebPath(href: string) {
  const path = mapWebPath(href)
  if (path) router.push(path as Href)
  else WebBrowser.openBrowserAsync(`https://noorquran.io${href}`).catch(() => {})
}

export const openArticle = (kind: 'guide' | 'prophet', slug: string, at?: string) =>
  router.push({ pathname: kind === 'guide' ? '/guide/[slug]' : '/guide/prophets/[slug]', params: at ? { slug, at } : { slug } })

export const LEARN_RUNS = ['learn-salah', 'learn-wudu'] as const

/** Step-by-step mode: a guide slug, or one of the lessons in LEARN_RUNS. */
export const openSteps = (of: string, at?: string) => router.push({ pathname: '/guide/steps', params: at ? { of, at } : { of } })
