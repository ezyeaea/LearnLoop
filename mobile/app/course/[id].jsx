import { useEffect, useState, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiRequest } from '../../src/config/api';

const WEEKS = Array.from({ length: 16 }, (_, i) => i + 1);

export default function CourseDetailScreen() {
  const params = useLocalSearchParams();
  const id = params?.id ?? params?.courseId ?? '';
  const router = useRouter();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourseData = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [allCourses, courseLessons, courseAssignments] = await Promise.all([
        apiRequest('/api/courses').catch(() => []),
        apiRequest(`/api/lessons?course=${id}`).catch(() => []),
        apiRequest(`/api/assignments?course=${id}`).catch(() => []),
      ]);

      const found = Array.isArray(allCourses)
        ? allCourses.find((c) => String(c.id) === String(id))
        : null;
      setCourse(found || { id, name: `Хичээл #${id}` });
      setLessons(Array.isArray(courseLessons) ? courseLessons : []);
      setAssignments(Array.isArray(courseAssignments) ? courseAssignments : []);
    } catch (err) {
      setError(err.message || 'Хичээлийн мэдээлэл татахад алдаа гарлаа');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourseData();
  }, [loadCourseData]);

  const filteredLessons =
    selectedWeek === 0
      ? lessons
      : lessons.filter((l) => Number(l.week ?? l.week_number) === Number(selectedWeek));

  const filteredAssignments =
    selectedWeek === 0
      ? assignments
      : assignments.filter((a) => Number(a.week ?? a.week_number) === Number(selectedWeek));

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topActions}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Буцах</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionChip} onPress={() => router.push('/assignments')}>
          <Text style={styles.actionChipText}>Даалгавар илгээх →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.headerCard}>
        <Text style={styles.title}>{course?.name || `Хичээл #${id}`}</Text>
        {course?.teacher ? <Text style={styles.meta}>Багш: {course.teacher}</Text> : null}
        {course?.credit !== undefined ? (
          <Text style={styles.meta}>Кредит: {course.credit}</Text>
        ) : null}
        {course?.classes ? <Text style={styles.meta}>Анги: {course.classes}</Text> : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.sectionTitle}>16 долоо хоног</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.weekScroll}>
        <View style={styles.weekRow}>
          <TouchableOpacity
            style={[styles.chip, selectedWeek === 0 && styles.chipActive]}
            onPress={() => setSelectedWeek(0)}
          >
            <Text style={selectedWeek === 0 ? styles.chipTextActive : styles.chipText}>
              Бүгд (1–16)
            </Text>
          </TouchableOpacity>

          {WEEKS.map((w) => (
            <TouchableOpacity
              key={w}
              style={[styles.chip, selectedWeek === w && styles.chipActive]}
              onPress={() => setSelectedWeek(w)}
            >
              <Text style={selectedWeek === w ? styles.chipTextActive : styles.chipText}>
                {w}-р долоо хоног
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.sectionTitle}>
        Хичээлийн сэдэв / материал ({filteredLessons.length})
      </Text>
      {filteredLessons.length === 0 ? (
        <Text style={styles.meta}>Энэ хэсэгт бүртгэгдсэн хичээл алга.</Text>
      ) : (
        filteredLessons.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.badge}>
              {item.week || item.week_number ? `${item.week || item.week_number}-р долоо хоног` : 'Хичээл'}
            </Text>
            <Text style={styles.cardTitle}>{item.title || item.name || `Сэдэв #${item.id}`}</Text>
            {item.content ? <Text style={styles.text}>{item.content}</Text> : null}
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Даалгаварууд ({filteredAssignments.length})</Text>
      {filteredAssignments.length === 0 ? (
        <Text style={styles.meta}>Энэ хэсэгт даалгавар алга.</Text>
      ) : (
        filteredAssignments.map((a) => (
          <TouchableOpacity
            key={a.id}
            style={styles.card}
            onPress={() => router.push('/assignments')}
          >
            <Text style={styles.badge}>
              {a.week || a.week_number ? `${a.week || a.week_number}-р долоо хоног` : 'Даалгавар'}
              {a.due_date ? ` · Дуусах: ${a.due_date}` : ''}
            </Text>
            <Text style={styles.cardTitle}>{a.title}</Text>
            {a.description ? <Text style={styles.text}>{a.description}</Text> : null}
            <Text style={styles.linkText}>Илгээх / харах →</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#e2e8f0' },
  backText: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  actionChip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#e0e7ff' },
  actionChipText: { fontSize: 13, fontWeight: '600', color: '#3730a3' },
  headerCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#0f172a', marginTop: 8 },
  weekScroll: { marginVertical: 4 },
  weekRow: { flexDirection: 'row', gap: 8, paddingRight: 16 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: '#e2e8f0' },
  chipActive: { backgroundColor: '#4f46e5' },
  chipText: { fontSize: 13, color: '#0f172a' },
  chipTextActive: { fontSize: 13, color: '#ffffff', fontWeight: '600' },
  card: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  badge: { fontSize: 12, fontWeight: '600', color: '#4f46e5' },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  text: { fontSize: 14, color: '#334155' },
  meta: { fontSize: 13, color: '#64748b' },
  linkText: { fontSize: 13, fontWeight: '600', color: '#4f46e5', marginTop: 4 },
  error: { fontSize: 13, color: '#dc2626' },
});