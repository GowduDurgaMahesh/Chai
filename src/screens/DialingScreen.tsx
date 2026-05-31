import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, SafeAreaView, Animated, StatusBar,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { PERSONAS } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import { useRingtone } from '../hooks/useRingtone';

type DialingRouteProp = RouteProp<RootStackParamList, 'Dialing'>;
type DialingNav = NativeStackNavigationProp<RootStackParamList, 'Dialing'>;

export default function DialingScreen() {
  const navigation = useNavigation<DialingNav>();
  const route = useRoute<DialingRouteProp>();
  const { personaKey, situation, moodKey, callType, contactId, voiceId, contactName } = route.params;
  const persona = PERSONAS[personaKey];
  const avatarColor = getAvatarColor(contactName || persona.name);
  const T = useTheme();
  const { playRingtone, stopRingtone } = useRingtone();

  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    playRingtone();

    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();

    const ripple = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 2000, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );

    const r1 = ripple(ring1, 0);
    const r2 = ripple(ring2, 650);
    const r3 = ripple(ring3, 1300);
    r1.start(); r2.start(); r3.start();

    const timer = setTimeout(async () => {
      await stopRingtone();
      navigation.replace('InCall', {
        personaKey,
        situation,
        moodKey,
        callType,
        contactId,
        voiceId,
        contactName,
      });
    }, 4000);

    return () => {
      clearTimeout(timer);
      stopRingtone();
      r1.stop(); r2.stop(); r3.stop();
    };
  }, []);

  const handleDecline = async () => {
    await stopRingtone();
    navigation.goBack();
  };

  const handleAnswer = async () => {
    await stopRingtone();
    navigation.replace('InCall', {
      personaKey,
      situation,
      moodKey,
      callType,
      contactId,
      voiceId,
      contactName,
    });
  };

  const rippleStyle = (anim: Animated.Value) => ({
    position: 'absolute' as const,
    width: 140, height: 140, borderRadius: 70,
    borderWidth: 1,
    borderColor: avatarColor,
    opacity: anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.6, 0] }),
    transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] }) }],
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.incomingBg }]}>
      <StatusBar barStyle="light-content" backgroundColor={T.incomingBg} />

      {/* Top info */}
      <Animated.View style={[styles.topSection, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
        <Text style={styles.callingLabel}>Calling...</Text>
        <Text style={styles.callerName}>{contactName || persona.name}</Text>
        <Text style={styles.callerSub}>{persona.label} • {situation.label}</Text>
      </Animated.View>

      {/* Avatar with ripples */}
      <View style={styles.avatarSection}>
        <Animated.View style={rippleStyle(ring3)} />
        <Animated.View style={rippleStyle(ring2)} />
        <Animated.View style={rippleStyle(ring1)} />
        <Animated.View style={[styles.avatarOuter, { borderColor: avatarColor }]}>
          <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
            <Text style={styles.avatarInitial}>
              {(contactName || persona.name).charAt(0).toUpperCase()}
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Action buttons */}
      <Animated.View style={[styles.bottomSection, { opacity: fadeIn }]}>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionBtnCircle}>
              <Text style={styles.actionBtnIcon}>💬</Text>
            </View>
            <Text style={styles.actionBtnLabel}>Message</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionBtnCircle}>
              <Text style={styles.actionBtnIcon}>⏰</Text>
            </View>
            <Text style={styles.actionBtnLabel}>Reminder</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.callActionRow}>
          <View style={styles.callActionItem}>
            <TouchableOpacity
              style={[styles.callActionBtn, { backgroundColor: T.endRed }]}
              onPress={handleDecline}
            >
              <Text style={styles.callActionIcon}>📵</Text>
            </TouchableOpacity>
            <Text style={styles.callActionLabel}>Decline</Text>
          </View>

          <View style={styles.callActionItem}>
            <TouchableOpacity
              style={[styles.callActionBtn, { backgroundColor: T.answerGreen }]}
              onPress={handleAnswer}
            >
              <Text style={styles.callActionIcon}>📞</Text>
            </TouchableOpacity>
            <Text style={styles.callActionLabel}>Answer</Text>
          </View>
        </View>

        <Text style={styles.swipeHint}>Swipe up to answer</Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  topSection: { alignItems: 'center', paddingTop: 48, gap: 6 },
  callingLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 15, letterSpacing: 0.3 },
  callerName: { color: '#FFFFFF', fontSize: 42, fontWeight: '300', letterSpacing: -0.5 },
  callerSub: { color: 'rgba(255,255,255,0.6)', fontSize: 15, textAlign: 'center', paddingHorizontal: 32 },
  avatarSection: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarOuter: { width: 148, height: 148, borderRadius: 74, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 140, height: 140, borderRadius: 70, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#FFFFFF', fontSize: 64, fontWeight: '300' },
  bottomSection: { width: '100%', paddingBottom: 48, paddingHorizontal: 32, gap: 32 },
  actionRow: { flexDirection: 'row', justifyContent: 'center', gap: 48 },
  actionBtn: { alignItems: 'center', gap: 8 },
  actionBtnCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  actionBtnIcon: { fontSize: 24 },
  actionBtnLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  callActionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  callActionItem: { alignItems: 'center', gap: 10 },
  callActionBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', elevation: 8 },
  callActionIcon: { fontSize: 30 },
  callActionLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  swipeHint: { color: 'rgba(255,255,255,0.4)', fontSize: 13, textAlign: 'center' },
});