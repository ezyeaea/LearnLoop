import { useEffect, useState, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { apiRequest, setToken } from '../src/config/api';

function averageScore(subs) {
  const scored = subs.filter((s) => s.score !== null && s.score !== undefined);
  if (!scored.length) return '-';
  return Math.round(scored.reduce((acc, s) => acc + Number(s.score), 0) / scored.length) + '%';
}

export default function HomeScreen() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [stats, setStats] = useState([]);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('id');
  const [courseStatus, setCourseStatus] = useState('');

  const [teacherCourses, setTeacherCourses] = useState([]);
  const [closedAssignments, setClosedAssignments] = useState([]);
  const [teacherStatus, setTeacherStatus] = useState('');

  const [adminStats, setAdminStats] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('learnloop_user');
        if (raw) setUser(JSON.parse(raw));
      } finally {
        setLoadingUser(false);
      }
    })();
  }, []);

  function switchMode(nextMode) {
    setMode(nextMode);
    setAuthError('');
    if (nextMode === 'register' && role === 'admin') {
      setRole('student');
    }
  }

  async function handleAuth() {
    setAuthError('');
    const cleanUser = username.trim();
    if (!cleanUser) {
      setAuthError('Нэвтрэх нэр эсвэл и-мэйлээ бичнэ үү');
      return;
    }
    if (!password) {
      setAuthError('Нууц үгээ бичнэ үү');
      return;
    }

    if (mode === 'register') {
      const cleanEmail = email.trim();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setAuthError('И-мэйл хаяг буруу байна');
        return;
      }
      if (!/^[A-Za-z0-9_.-]{3,50}$/.test(cleanUser)) {
        setAuthError('Нэр 3-50 тэмдэгттэй, латин үсэг, тоо, _ . - байна');
        return;
      }
      if (password.length < 8) {
        setAuthError('Нууц үг хамгийн багадаа 8 тэмдэгттэй байна');
        return;
      }
      if (password !== confirm) {
        setAuthError('Нууц үг таарахгүй байна');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await apiRequest('/api/register', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            username: cleanUser,
            password,
            role,
          }),
        });
      }

      const data = await apiRequest('/api/login', {
        method: 'POST',
        body: JSON.stringify({
          username: cleanUser,
          password,
          role,
        }),
      });

      if (data?.token) await setToken(data.token);
      const loggedUser = data?.user || data;
      await AsyncStorage.setItem('learnloop_user', JSON.stringify(loggedUser));
      setUser(loggedUser);
      setPassword('');
      setConfirm('');
    } catch (err) {
      setAuthError(err.message || 'Нэвтрэх/бүртгүүлэхэд алдаа гарлаа');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await setToken(null);
    await AsyncStorage.removeItem('learnloop_user');
    setUser(null);
  }

  const loadStudent = useCallback(async () => {
    if (!user) return;
    try {
      const subs = await apiRequest(`/api/submissions?student=${user.id}`);
      const mine = new Set((subs || []).map((s) => s.id));
      const allComments = await apiRequest('/api/comments');
      const comments = (allComments || []).filter((c) => mine.has(c.submission_id));
      setStats([
        { label: 'Миний илгээлт', value: (subs || []).length, accent: true },
        { label: 'Дундаж оноо', value: averageScore(subs || []) },
        { label: 'Оноо хүлээж байна', value: (subs || []).filter((s) => s.score === null).length },
        { label: 'Багшийн сэтгэгдэл', value: comments.length },
      ]);
    } catch (_) {}

    setCourseStatus('Ачааллаж байна...');
    setCourses([]);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (sort) params.set('sort', sort);
      const list = await apiRequest(`/api/courses/mine?${params.toString()}`);
      const safeList = Array.isArray(list) ? list : [];
      setCourses(safeList);
      setCourseStatus(
        safeList.length === 0
          ? 'Хичээл олдсонгүй. Анги тодорхойгүй эсвэл хичээл оноогоогүй бол админд хандана уу'
          : ''
      );
    } catch (err) {
      setCourseStatus(`Мэдээлэл ачааллаж чадсангүй. (${err.message})`);
    }
  }, [user, search, sort]);

  const loadTeacher = useCallback(async () => {
    setTeacherStatus('Ачааллаж байна...');
    try {
      const overview = await apiRequest('/api/teachers/overview');
      setTeacherCourses(overview?.courses || []);
      setClosedAssignments(overview?.closed || []);
      setTeacherStatus(
        !overview?.closed || overview.closed.length === 0
          ? 'Хугацаа дууссан даалгавар алга'
          : ''
      );
    } catch (err) {
      setTeacherStatus(`Мэдээлэл ачааллаж чадсангүй. (${err.message})`);
    }
  }, []);

  const loadAdmin = useCallback(async () => {
    try {
      const [allCourses, teachers, users, assignments] = await Promise.all([
        apiRequest('/api/courses').catch(() => []),
        apiRequest('/api/teachers').catch(() => []),
        apiRequest('/api/users').catch(() => []),
        apiRequest('/api/assignments').catch(() => []),
      ]);
      setAdminStats([
        { label: 'Хичээл', value: (allCourses || []).length, accent: true },
        { label: 'Багш', value: (teachers || []).length },
        { label: 'Оюутан', value: (users || []).filter((u) => u.role === 'student').length },
        { label: 'Даалгавар', value: (assignments || []).length },
      ]);
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'student') loadStudent();
    else if (user.role === 'teacher') loadTeacher();
    else loadAdmin();
  }, [user, loadStudent, loadTeacher, loadAdmin]);

  if (loadingUser) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!user) {
    const availableRoles =
      mode === 'register'
        ? [
            ['student', 'Оюутан'],
            ['teacher', 'Багш'],
          ]
        : [
            ['student', 'Оюутан'],
            ['teacher', 'Багш'],
            ['admin', 'Админ'],
          ];

    return (
      <ScrollView contentContainerStyle={styles.guestContainer}>
        <Text style={styles.badge}>Даалгавар · Сэтгэгдэл · Үнэлгээ</Text>
        <Text style={styles.heroTitle}>Learn Loop</Text>

        <View style={styles.card}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
              onPress={() => switchMode('login')}
            >
              <Text style={mode === 'login' ? styles.tabTextActive : styles.tabText}>Нэвтрэх</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, mode === 'register' && styles.tabBtnActive]}
              onPress={() => switchMode('register')}
            >
              <Text style={mode === 'register' ? styles.tabTextActive : styles.tabText}>
                Бүртгүүлэх
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.fieldLabel}>Үүрэг</Text>
          <View style={styles.sortRow}>
            {availableRoles.map(([key, label]) => (
              <TouchableOpacity
                key={key}
                style={[styles.chip, role === key && styles.chipActive]}
                onPress={() => setRole(key)}
              >
                <Text style={role === key ? styles.chipTextActive : styles.chipText}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {mode === 'register' && (
            <TextInput
              style={styles.input}
              placeholder="И-мэйл хаяг (name@example.com)"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder={mode === 'register' ? 'Нэвтрэх нэр' : 'Нэвтрэх нэр эсвэл и-мэйл'}
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />

          <TextInput
            style={styles.input}
            placeholder="Нууц үг"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {mode === 'register' && (
            <TextInput
              style={styles.input}
              placeholder="Нууц үг давтах"
              secureTextEntry
              value={confirm}
              onChangeText={setConfirm}
            />
          )}

          {authError ? <Text style={styles.error}>{authError}</Text> : null}

          <TouchableOpacity style={styles.button} onPress={handleAuth} disabled={submitting}>
            <Text style={styles.buttonText}>
              {submitting
                ? 'Түр хүлээнэ үү...'
                : mode === 'register'
                ? 'Бүртгүүлэх'
                : 'Нэвтрэх'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.welcome}>Сайн уу, {user.username}!</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Гарах</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.navRow}>
        <TouchableOpacity style={styles.navBtn} onPress={() => router.push('/assignments')}>
          <Text style={styles.navBtnText}>Даалгавар</Text>
        </TouchableOpacity>
        {user.role === 'admin' ? (
          <TouchableOpacity style={styles.navBtn} onPress={() => router.push('/admin')}>
            <Text style={styles.navBtnText}>Удирдлага</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.navBtn} onPress={() => router.push('/questions')}>
            <Text style={styles.navBtnText}>Асуултууд</Text>
          </TouchableOpacity>
        )}
      </View>

      {user.role === 'student' && (
        <View>
          <View style={styles.statsRow}>
            {stats.map((s) => (
              <View key={s.label} style={[styles.statCard, s.accent && styles.accentCard]}>
                <Text style={styles.statLabel}>{s.label}</Text>
                <Text style={styles.statValue}>{String(s.value)}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Миний хичээлүүд</Text>
          <TextInput
            style={styles.input}
            placeholder="Хичээл хайх..."
            value={search}
            onChangeText={setSearch}
          />
          <View style={styles.sortRow}>
            {[
              ['id', 'Эрэмбэ: анхны'],
              ['name', 'Нэрээр'],
              ['credit', 'Кредитээр'],
            ].map(([key, label]) => (
              <TouchableOpacity
                key={key}
                style={[styles.chip, sort === key && styles.chipActive]}
                onPress={() => setSort(key)}
              >
                <Text style={sort === key ? styles.chipTextActive : styles.chipText}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {courseStatus ? <Text style={styles.meta}>{courseStatus}</Text> : null}

          {courses.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={styles.card}
              onPress={() => router.push(`/course/${c.id}`)}
            >
              <Text style={styles.cardTitle}>{c.name}</Text>
              {c.teacher ? <Text style={styles.text}>Багш: {c.teacher}</Text> : null}
              <Text style={styles.text}>Кредит: {c.credit}</Text>
              {c.classes ? <Text style={styles.meta}>Анги: {c.classes}</Text> : null}
              <Text style={styles.badge}>Хичээл рүү орох →</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {user.role === 'teacher' && (
        <View>
          <Text style={styles.sectionTitle}>Өөрийн хичээлүүд ({teacherCourses.length})</Text>
          {teacherCourses.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={styles.card}
              onPress={() => router.push(`/course/${c.id}`)}
            >
              <Text style={styles.cardTitle}>{c.name}</Text>
              <Text style={styles.meta}>
                {c.credit} кр{c.classes ? ` · ${c.classes}` : ''}
              </Text>
              <Text style={styles.badge}>Хичээл рүү орох →</Text>
            </TouchableOpacity>
          ))}

          <Text style={styles.sectionTitle}>Хугацаа дууссан даалгаварууд</Text>
          {teacherStatus ? <Text style={styles.meta}>{teacherStatus}</Text> : null}
          {closedAssignments.map((a) => (
            <View key={a.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {a.course} · {a.title}
              </Text>
              <Text style={styles.meta}>
                {a.week}-р долоо хоног · Эхлэх: {a.start_date || '-'} · Дуусах: {a.due_date}
              </Text>
              <Text style={styles.text}>
                Илгээлт: {a.submitted} · Оноо өгөөгүй: {a.ungraded}
              </Text>
            </View>
          ))}
        </View>
      )}

      {user.role === 'admin' && (
        <View>
          <View style={styles.statsRow}>
            {adminStats.map((s) => (
              <View key={s.label} style={[styles.statCard, s.accent && styles.accentCard]}>
                <Text style={styles.statLabel}>{s.label}</Text>
                <Text style={styles.statValue}>{String(s.value)}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.card} onPress={() => router.push('/admin')}>
            <Text style={styles.cardTitle}>Хичээл хуваарилах →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.card} onPress={() => router.push('/assignments')}>
            <Text style={styles.cardTitle}>Бүх даалгавар →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.card} onPress={() => router.push('/questions')}>
            <Text style={styles.cardTitle}>Бүх асуулт →</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  guestContainer: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#f8fafc' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navRow: { flexDirection: 'row', gap: 8 },
  navBtn: {
    flex: 1,
    backgroundColor: '#e0e7ff',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  navBtnText: { color: '#3730a3', fontWeight: '600', fontSize: 14 },
  badge: { fontSize: 12, fontWeight: '600', color: '#4f46e5' },
  heroTitle: { fontSize: 32, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  welcome: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#e2e8f0' },
  logoutText: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#0f172a', marginTop: 12, marginBottom: 8 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  accentCard: { borderColor: '#4f46e5', backgroundColor: '#eef2ff' },
  statLabel: { fontSize: 12, color: '#64748b' },
  statValue: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#0f172a' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#334155' },
  tabTextActive: { fontSize: 14, fontWeight: '600', color: '#ffffff' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#4f46e5',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  error: { color: '#dc2626', fontSize: 13, marginBottom: 6 },
  sortRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#0f172a' },
  chipText: { fontSize: 13, color: '#0f172a' },
  chipTextActive: { fontSize: 13, color: '#ffffff', fontWeight: '600' },
  card: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
    gap: 4,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  text: { fontSize: 14, color: '#334155' },
  meta: { fontSize: 13, color: '#64748b' },
});