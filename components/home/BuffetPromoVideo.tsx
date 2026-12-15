import React, { useEffect, useRef } from 'react'
import { View, StyleSheet } from 'react-native'
import { spacing } from '../../constants/theme'

// Served from public/. Rename the files when replacing the video so browsers don't show a cached one.
const VIDEO_SRC = '/assets/video/buffet-promo-2026-12.mp4'
const POSTER_SRC = '/assets/video/buffet-promo-2026-12.jpg'
const MAX_WIDTH = 960

const LABEL =
  'Shadab Restaurant & Grill promotions. Breakfast buffet Monday to Thursday, 7:00 AM to 1:00 PM. ' +
  'Brunch buffet Friday, Saturday and Sunday, 10:00 AM to 3:00 PM. Grand dinner buffet every day, 6:30 PM to 12:00 AM. ' +
  'Catering for any event. Buy 1, get 1 free on any breakfast item, 7:00 AM to 3:00 PM, takeout only. Open 24 hours, seven days a week.'

/** Silent looping promo video at the top of the home page (web only). */
export function BuffetPromoVideo() {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    // React doesn't write the `muted` attribute, and browsers only autoplay muted video.
    video.muted = true
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    // Blocked autoplay (e.g. iOS Low Power Mode) leaves the poster and controls.
    video.play().catch(() => {})
  }, [])

  return (
    <View style={styles.section}>
      <video
        ref={ref}
        src={VIDEO_SRC}
        poster={POSTER_SRC}
        muted
        loop
        playsInline
        controls
        preload="metadata"
        aria-label={LABEL}
        style={{ width: '100%', maxWidth: MAX_WIDTH, aspectRatio: '16 / 9', display: 'block' }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
})
