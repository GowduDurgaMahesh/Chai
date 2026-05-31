import React, { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, Dimensions,
  FlatList, Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../constants/theme';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    emoji: '☕',
    title: 'Welcome to Chai',
    subtitle: 'Your personal AI calling companion',
    description: 'Experience realistic phone calls with AI that sounds and feels like real people.',
    bg: '#1A1F36',
    accent: '#4285F4',
  },
  {
    id: '2',
    emoji: '🎙️',
    title: 'Real Human Voice',
    subtitle: 'Upload. Clone. Call.',
    description: 'Upload a 30-second voice sample of anyone. Chai clones it and calls you in their actual voice.',
    bg: '#1A2E1A',
    accent: '#00C853',
  },
  {
    id: '3',
    emoji: '🧠',
    title: 'Gets Better Every Call',
    subtitle: 'AI that actually learns',
    description: 'Chai remembers your patterns and improves with every call. No conversation is saved — only growth.',
    bg: '#2E1A1A',
    accent: '#FF6D00',
  },
  {
    id: '4',
    emoji: '🎛️',
    title: 'You\'re in Control',
    subtitle: 'Set the mood. Set the scene.',
    description: 'Choose who calls, why they\'re calling, their mood, and how the conversation flows.',
    bg: '#1A1A2E',
    accent: '#9C27B0',
  },
];

export default function OnboardingScreen() {
  const navigation = useNavigation();
  const T = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      handleGetStarted();
    }
  };

  const handleSkip = async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    navigation.reset({ index: 0, routes: [{ name: 'Login' as never }] });
  };

  const handleGetStarted = async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    navigation.reset({ index: 0, routes: [{ name: 'Login' as never }] });
  };

  const renderSlide = ({ item }: { item: typeof SLIDES[0] }) => (
    <View style={[styles.slide, { width, backgroundColor: item.bg }]}>
      {/* Emoji */}
      <View style={[styles.emojiContainer, { backgroundColor: item.accent + '22', borderColor: item.accent + '44' }]}>
        <Text style={styles.emoji}>{item.emoji}</Text>
      </View>

      {/* Text */}
      <View style={styles.textSection}>
        <Text style={[styles.subtitle, { color: item.accent }]}>{item.subtitle}</Text>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    </View>
  );

  const renderDots = () => (
    <View style={styles.dotsRow}>
      {SLIDES.map((_, index) => {
        const inputRange = [
          (index - 1) * width,
          index * width,
          (index + 1) * width,
        ];
        const dotWidth = scrollX.interpolate({
          inputRange,
          outputRange: [8, 24, 8],
          extrapolate: 'clamp',
        });
        const opacity = scrollX.interpolate({
          inputRange,
          outputRange: [0.3, 1, 0.3],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              {
                width: dotWidth,
                opacity,
                backgroundColor: SLIDES[currentIndex].accent,
              },
            ]}
          />
        );
      })}
    </View>
  );

  const isLast = currentIndex === SLIDES.length - 1;
  const currentSlide = SLIDES[currentIndex];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentSlide.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor={currentSlide.bg} />

      {/* Skip button */}
      {!isLast && (
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={[styles.skipText, { color: currentSlide.accent }]}>Skip</Text>
        </TouchableOpacity>
      )}

      {/* Slides */}
      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderSlide}
        keyExtractor={item => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
        scrollEventThrottle={16}
      />

      {/* Bottom section */}
      <View style={styles.bottomSection}>
        {renderDots()}

        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: currentSlide.accent }]}
          onPress={handleNext}
          activeOpacity={0.85}
        >
          <Text style={styles.nextBtnText}>
            {isLast ? 'Get Started 🚀' : 'Next →'}
          </Text>
        </TouchableOpacity>

        {isLast && (
          <TouchableOpacity style={styles.loginBtn} onPress={handleSkip}>
            <Text style={[styles.loginBtnText, { color: currentSlide.accent }]}>
              Already have an account? Sign In
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  skipBtn: { position: 'absolute', top: 56, right: 24, zIndex: 10 },
  skipText: { fontSize: 15, fontWeight: '500' },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 32 },
  emojiContainer: { width: 140, height: 140, borderRadius: 70, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  emoji: { fontSize: 72 },
  textSection: { alignItems: 'center', gap: 12 },
  subtitle: { fontSize: 13, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: '#FFFFFF', fontSize: 32, fontWeight: '300', textAlign: 'center', letterSpacing: -0.5 },
  description: { color: 'rgba(255,255,255,0.6)', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  bottomSection: { paddingHorizontal: 24, paddingBottom: 48, gap: 24, alignItems: 'center' },
  dotsRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 8, borderRadius: 4 },
  nextBtn: { width: '100%', borderRadius: 28, paddingVertical: 16, alignItems: 'center', elevation: 4 },
  nextBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  loginBtn: { paddingVertical: 8 },
  loginBtnText: { fontSize: 14, fontWeight: '500' },
});