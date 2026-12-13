import React from 'react'
import { View, StyleSheet, useWindowDimensions } from 'react-native'
import { Image } from 'expo-image'
import { spacing } from '../../constants/theme'

const POSTER_IMAGE = require('../../assets/flyers/brunch-dinner-buffet.jpg')
const POSTER_ASPECT = 1774 / 887
const MAX_WIDTH = 960

/** Buffet flyer: brunch Fri–Sun 10 AM–3 PM, dinner daily 6:30 PM–12 AM, open 24 hours. */
export function OperationalUpdatePoster() {
  const { width } = useWindowDimensions()
  const imageWidth = Math.min(width - spacing.md * 2, MAX_WIDTH)

  return (
    <View style={styles.section}>
      <Image
        source={POSTER_IMAGE}
        style={{ width: imageWidth, height: imageWidth / POSTER_ASPECT }}
        contentFit="contain"
        accessibilityLabel="The Grand Buffet Experience at Shadab Restaurant & Grill. Brunch buffet every Friday, Saturday and Sunday, 10:00 AM to 3:00 PM. Dinner buffet 7 days a week, 6:30 PM to 12:00 AM midnight. Open 24 hours as usual."
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
})
