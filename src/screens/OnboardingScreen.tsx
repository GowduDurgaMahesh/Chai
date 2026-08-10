import React, { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Dimensions, Animated, FlatList, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, rw, rh, rs } from '../constants/responsive';

const { width: SW, height: SH } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: '🎙️',
    bg: '#EAF5EE',
    accent: '#16A34A',
    label: 'VOICE AI',
    title: 'Real Conversations,\nReal Feelings',
    body: 'Talk to AI that sounds and feels like the people you know and love.',
  },
  {
    id: '2',
    icon: '🔊',
    bg: '#EBF1FB',
    accent: '#3B82F6',
    label: 'CLONE',
    title: 'Their Voice.\nTheir Warmth.',
    body: 'Upload a voice sample and hear them speak to you again.',
  },
  {
    id: '3',
    icon: '🧠',
    bg: '#FEF3C7',
    accent: '#D97706',
    label: 'LEARN',
    title: 'Learns How\nYou Connect',
    body: 'Every conversation teaches Chai to feel more real and personal.',
  },
  {
    id: '4',
    icon: '🎛️',
    bg: '#F3F0FF',
    accent: '#7C3AED',
    label: 'CONTROL',
    title: 'You Set\nthe Scene',
    body: 'Choose mood, situation, and who calls you.',
  },
];

export default function OnboardingScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const finishOnboarding = async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
      setCurrentIndex(currentIndex + 1);
    } else {
      finishOnboarding();
    }
  };

  const slide = SLIDES[currentIndex];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: SLIDES[currentIndex].bg }]} edges={['top', 'bottom']}>
      {/* Skip */}
      <TouchableOpacity
        style={styles.skipBtn}
        onPress={finishOnboarding}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={[styles.skipText, { color: slide.accent }]}>Skip</Text>
      </TouchableOpacity>

      {/* Slides */}
      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onMomentumScrollEnd={e => {
          const index = Math.round(e.nativeEvent.contentOffset.x / SW);
          setCurrentIndex(index);
        }}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SW, backgroundColor: item.bg }]}>
            {/* Top area */}
            <View style={[styles.topArea, { backgroundColor: item.bg }]}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.85)' }]}>
                <Text style={styles.iconEmoji}>{item.icon}</Text>
              </View>
            </View>

            {/* Bottom sheet */}
            <View style={[styles.sheet, { backgroundColor: T.bg }]}>
              <Text style={[styles.labelText, { color: item.accent }]}>{item.label}</Text>
              <Text style={[styles.titleText, { color: T.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.bodyText, { color: T.textSecondary }]}>{item.body}</Text>
            </View>
          </View>
        )}
      />

      {/* Bottom controls */}
      <View style={[styles.bottomControls, { backgroundColor: T.bg }]}>
        {/* Dots */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => {
            const dotWidth = scrollX.interpolate({
              inputRange: [(i - 1) * SW, i * SW, (i + 1) * SW],
              outputRange: [rs(6), rs(20), rs(6)],
              extrapolate: 'clamp',
            });
            const opacity = scrollX.interpolate({
              inputRange: [(i - 1) * SW, i * SW, (i + 1) * SW],
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={i}
                style={[styles.dot, {
                  width: dotWidth,
                  opacity,
                  backgroundColor: slide.accent,
                }]}
              />
            );
          })}
        </View>

        {/* CTA */}
        <TouchableOpacity
          style={[styles.ctaBtn, { backgroundColor: slide.accent }]}
          onPress={handleNext}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaBtnText}>
            {currentIndex === SLIDES.length - 1 ? 'Get Started 🚀' : 'Continue →'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skipBtn: {
    position: 'absolute',
    top: rs(56),
    right: SPACING.xl,
    zIndex: 10,
    padding: SPACING.sm,
  },
  skipText: {
    fontSize: FONT.md,
    fontWeight: '500',
  },
  slide: {
    flex: 1,
  },
  topArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: SH * 0.38,
  },
  iconCircle: {
    width: rw(130),
    height: rw(130),
    borderRadius: rw(65),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  iconEmoji: {
    fontSize: rw(56),
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.sm,
    minHeight: SH * 0.28,
  },
  labelText: {
    fontSize: FONT.xs,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
  },
  titleText: {
    fontSize: FONT.xxxl,
    fontWeight: '300',
    lineHeight: rh(38),
    marginBottom: SPACING.md,
    letterSpacing: -0.4,
  },
  bodyText: {
    fontSize: FONT.md,
    lineHeight: rh(24),
  },
  bottomControls: {
    paddingHorizontal: SPACING.xxl,
    paddingBottom: Platform.OS === 'android' ? SPACING.xl : SPACING.lg,
    paddingTop: SPACING.lg,
    gap: SPACING.lg,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: rs(6),
  },
  dot: {
    height: rs(5),
    borderRadius: rs(3),
  },
  ctaBtn: {
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  ctaBtnText: {
    color: '#FFFFFF',
    fontSize: FONT.md,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});