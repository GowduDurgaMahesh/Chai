import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, TextInput,
  ActivityIndicator, Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase } from '../services/supabase';

export default function EditProfileScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const toastAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setName(user.user_metadata?.full_name || '');
      setEmail(user.email || '');
      setAge(user.user_metadata?.age || '');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      await supabase.auth.updateUser({
        data: { full_name: name.trim(), age },
      });
      setLoading(false);
      setShowToast(true);
      Animated.sequence([
        Animated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start(() => setShowToast(false));
    } catch (err) {
      setLoading(false);
    }
  };

  const initials = name
    .split(' ').filter(Boolean)
    .map(w => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';

  const avatarColor = getAvatarColor(name || 'U');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSave} style={styles.saveBtn} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color={T.answerGreen} />
          ) : (
            <Text style={[styles.saveBtnText, { color: T.answerGreen }]}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: avatarColor, shadowColor: avatarColor }]}>
            <Text style={styles.avatarText}>{initials}</Text>
            <View style={[styles.cameraBadge, { backgroundColor: T.answerGreen, borderColor: T.bg }]}>
              <Text style={styles.cameraIcon}>📷</Text>
            </View>
          </View>
          <TouchableOpacity>
            <Text style={[styles.changePhotoText, { color: T.blue }]}>Change photo</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
            <Text style={[styles.inputLabel, { color: T.textMuted }]}>Full name</Text>
            <TextInput
              style={[styles.input, { color: T.textPrimary }]}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={T.textMuted}
            />
          </View>

          <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
            <Text style={[styles.inputLabel, { color: T.textMuted }]}>Age</Text>
            <TextInput
              style={[styles.input, { color: T.textPrimary }]}
              value={age}
              onChangeText={setAge}
              placeholder="Your age"
              placeholderTextColor={T.textMuted}
              keyboardType="number-pad"
            />
          </View>

          <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
            <Text style={[styles.inputLabel, { color: T.textMuted }]}>Email address</Text>
            <Text style={[styles.input, { color: T.textMuted }]}>{email}</Text>
          </View>
          <Text style={[styles.helperText, { color: T.textMuted }]}>
            Email address cannot be changed
          </Text>
        </View>

        <TouchableOpacity
          style={styles.changePasswordBtn}
          onPress={() => navigation.navigate('ForgotPassword')}
        >
          <Text style={[styles.changePasswordText, { color: T.blue }]}>Change password →</Text>
        </TouchableOpacity>

      </ScrollView>

      {showToast && (
        <Animated.View style={[
          styles.toast,
          {
            backgroundColor: T.textPrimary,
            opacity: toastAnim,
            transform: [{
              translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }),
            }],
          },
        ]}>
          <Text style={[styles.toastText, { color: T.bg }]}>Profile updated successfully</Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40 },
  backIcon: { fontSize: 22 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  saveBtn: { width: 40, alignItems: 'flex-end' },
  saveBtnText: { fontSize: 15, fontWeight: '600' },
  scrollContent: { padding: 20, paddingBottom: 80 },
  avatarSection: { alignItems: 'center', marginBottom: 32 },
  avatar: {
    width: 96, height: 96, borderRadius: 48,
    alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 12,
  },
  avatarText: { color: '#FFF', fontSize: 32, fontWeight: '700' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2.5,
  },
  cameraIcon: { fontSize: 12 },
  changePhotoText: { fontSize: 14, fontWeight: '500', marginTop: 12 },
  form: { gap: 12 },
  inputBox: { borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 16, paddingTop: 9, paddingBottom: 9 },
  inputLabel: { fontSize: 11, fontWeight: '500', marginBottom: 2 },
  input: { fontSize: 15.5, paddingVertical: 4 },
  helperText: { fontSize: 12, marginTop: -4, marginLeft: 2 },
  changePasswordBtn: { marginTop: 24 },
  changePasswordText: { fontSize: 15, fontWeight: '500' },
  toast: {
    position: 'absolute', bottom: 40, left: 20, right: 20,
    borderRadius: 12, paddingVertical: 14, alignItems: 'center', elevation: 6,
  },
  toastText: { fontSize: 14, fontWeight: '500' },
});