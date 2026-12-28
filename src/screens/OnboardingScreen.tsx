import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Dimensions, Animated, FlatList, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, rw, rh, rs } from '../constants/responsive';
import { DUR, EASE, usePressScale } from '../utils/animations';

const { width: SW, height: SH } = Dimensions.get('window');

// ─── Slide definitions ────────────────────────────────────────────────────────
interface Slide {
  id:     string;
  icon:   keyof typeof Ionicons.glyphMap;
  bg:     string;
  accent: string;
  label:  string;
  title:  string;
  body:   string;
}

const SLIDES: Slide[] = [
  {
    id:     '1',
    icon:   'mic-outline',
    bg:     '#EAF5EE',
    accent: '#16A34A',
    label:  'VOICE AI',
    title:  'Real Conversations,\nReal Feelings',
    body:   'Talk to AI with a natural, friendly voice that feels personal.',
  },
  {
    id:     '2',
    icon:   'radio-outline',
    bg:     '#EBF1FB',
    accent: '#3B82F6',
    label:  'AI VOICE',
    title:  'Built-In\nAI Voice',
    body:   'Calls use a built-in AI voice. You can preview your own voice in My Voice.',
  },
  {
    id:     '3',
    icon:   'bulb-outline',
    bg:     '#FEF3C7',
    accent: '#D97706',
    label:  'LEARN',
    title:  'Learns How\nYou Connect',
    body:   'Every conversation teaches Chai to feel more personal.',
  },
  {
    id:     '4',
    icon:   'options-outline',
    bg:     '#F3F0FF',
    accent: '#7C3AED',
    label:  'CONTROL',
    title:  'You Set\nthe Scene',
    body:   'Choose mood, situation, and who calls you.',
  },
];

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const navigation = useNavigation<any>();
  const T          = useTheme();

  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX     = useRef(new Animated.Value(0)).current;

  // Mount animations
  const iconAnim    = useRef(new Animated.Value(0)).current;
  const iconScale   = useRef(new Animated.Value(0.7)).current;
  const sheetAnim   = useRef(new Animated.Value(40)).current;
  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const ctaAnim     = useRef(new Animated.Value(0)).current;
  const ctaScale    = useRef(new Animated.Value(0.9)).current;
  const slideTextAnim = useRef(new Animated.Value(1)).current;

  const { scaleAnim: btnScale, onPressIn, onPressOut } = usePressScale(0.96);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(iconAnim,  { toValue: 1, duration: DUR.normal, easing: EASE.out, useNativeDriver: true }),
        Animated.spring(iconScale, { toValue: 1, tension: 80, friction: 6, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(sheetAnim,    { toValue: 0, duration: DUR.normal, easing: EASE.out, useNativeDriver: true }),
        Animated.timing(sheetOpacity, { toValue: 1, duration: DUR.normal, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(ctaAnim,  { toValue: 1, duration: DUR.fast, useNativeDriver: true }),
        Animated.spring(ctaScale, { toValue: 1, tension: 100, friction: 6, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const animateSlideText = () => {
    Animated.sequence([
      Animated.timing(slideTextAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.timing(slideTextAnim, { toValue: 1, duration: DUR.fast, useNativeDriver: true }),
    ]).start();
  };

  const finishOnboarding = async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      const next = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrentIndex(next);
      animateSlideText();
    } else {
      finishOnboarding();
    }
  };

  const slide = SLIDES[currentIndex];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: slide.bg }]}
      edges={['top', 'bottom']}
    >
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
          animateSlideText();
        }}
        scrollEventThrottle={16}
        renderItem={({ item }: { item: Slide }) => (
          <View style={[styles.slide, { width: SW, backgroundColor: item.bg }]}>
            {/* Icon area */}
            <Animated.View style={[
              styles.topArea,
              { backgroundColor: item.bg },
              { opacity: iconAnim, transform: [{ scale: iconScale }] },
            ]}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.85)', shadowColor: item.accent }]}>
                <Ionicons name={item.icon} size={rw(56)} color={item.accent} />
              </View>
            </Animated.View>

            {/* Content sheet */}
            <Animated.View style={[
              styles.sheet,
              { backgroundColor: T.bg },
              { opacity: sheetOpacity, transform: [{ translateY: sheetAnim }] },
            ]}>
              <Animated.View style={{ opacity: slideTextAnim }}>
                <Text style={[styles.labelText, { color: item.accent }]}>{item.label}</Text>
                <Text style={[styles.titleText, { color: T.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.bodyText,  { color: T.textSecondary }]}>{item.body}</Text>
              </Animated.View>
            </Animated.View>
          </View>
        )}
      />

      {/* Bottom controls */}
      <Animated.View style={[
        styles.bottomControls,
        { backgroundColor: T.bg },
        { opacity: ctaAnim, transform: [{ scale: ctaScale }] },
      ]}>
        {/* Dots */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => {
            const dotWidth = scrollX.interpolate({
              inputRange:  [(i - 1) * SW, i * SW, (i + 1) * SW],
              outputRange: [rs(6), rs(22), rs(6)],
              extrapolate: 'clamp',
            });
            const dotOpacity = scrollX.interpolate({
              inputRange:  [(i - 1) * SW, i * SW, (i + 1) * SW],
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={i}
                style={[styles.dot, {
                  width:           dotWidth,
                  opacity:         dotOpacity,
                  backgroundColor: slide.accent,
                }]}
              />
            );
          })}
        </View>

        {/* CTA */}
        <TouchableOpacity
          onPress={handleNext}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          activeOpacity={1}
        >
          <Animated.View style={[
            styles.ctaBtn,
            { backgroundColor: slide.accent },
            { transform: [{ scale: btnScale }] },
          ]}>
            <Text style={styles.ctaBtnText}>
              {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
            </Text>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  skipBtn: {
    position: 'absolute', top: rs(56), right: SPACING.xl,
    zIndex: 10, padding: SPACING.sm,
  },
  skipText: { fontSize: FONT.md, fontWeight: '500' },

  slide:   { flex: 1 },
  topArea: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    minHeight: SH * 0.38,
  },
  iconCircle: {
    width: rw(130), height: rw(130), borderRadius: rw(65),
    alignItems: 'center', justifyContent: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
  },

  sheet: {
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xxl, paddingTop: SPACING.xxl,
    paddingBottom: SPACING.sm, minHeight: SH * 0.28,
  },
  labelText: {
    fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1.4,
    marginBottom: SPACING.sm, textTransform: 'uppercase',
  },
  titleText: {
    fontSize: FONT.xxxl, fontWeight: '300',
    lineHeight: rh(38), marginBottom: SPACING.md, letterSpacing: -0.4,
  },
  bodyText: { fontSize: FONT.md, lineHeight: rh(24) },

  bottomControls: {
    paddingHorizontal: SPACING.xxl,
    paddingBottom: Platform.OS === 'android' ? SPACING.xl : SPACING.lg,
    paddingTop: SPACING.lg,
    gap: SPACING.lg,
  },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: rs(6) },
  dot:     { height: rs(5), borderRadius: rs(3) },
  ctaBtn: {
    height: TOUCH.lg, borderRadius: RADIUS.pill,
    alignItems: 'center', justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 8,
  },
  ctaBtnText: { color: '#FFFFFF', fontSize: FONT.md, fontWeight: '600', letterSpacing: 0.1 },
});