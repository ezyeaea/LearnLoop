import { useEffect, useState, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { apiRequest } from '../src/config/api';

export default function AdminScreen() {
  const router = useRouter();
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [cList, aList, qList] = await Promise.all([
        apiRequest('/api/courses').catch(() => []),
        apiRequest('/api/assignments').catch(() => []),
        apiRequest('/api/questions').catch(() => []),
      ]);
      setCourses(Array.isArray(cList) ? cList : []);
      setAssignments(Array.isArray(aList) ? aList : []);
      setQuestions(Array.isArray(qList) ? qList : []);
    } catch (err) {
      setErrorMsg(err.message || 'Админы мэдээлэл татахад алдаа гарлаа');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>← Буцах</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Админ удирдлага</Text>
      {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

      <Text style={styles.sectionTitle}>Хичээлүүд ({courses.length})</Text>
      {courses.map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.cardTitle}>{c.name}</Text>
          <Text style={styles.meta}>
            {c.credit ? `${c.credit} кр` : ''}
            {c.teacher ? ` · Багш: ${c.teacher}` : ''}
            {c.classes ? ` · Анги: ${c.classes}` : ''}
          </Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Бүх даалгавар ({assignments.length})</Text>
      {assignments.map((a) => (
        <View key={a.id} style={styles.card}>
          <Text style={styles.cardTitle}>{a.title}</Text>
          <Text style={styles.meta}>
            {a.course ? `${a.course} · ` : ''}
            {a.week ? `${a.week}-р долоо хоног` : ''}
          </Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Бүх асуулт ({questions.length})</Text>
      {questions.map((q) => (
        <View key={q.id} style={styles.card}>
          <Text style={styles.cardTitle}>{q.title || `Асуулт #${q.id}`}</Text>
          {q.content || q.question ? (
            <Text style={styles.text}>{q.content || q.question}</Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  backText: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#0f172a', marginTop: 8 },
  card: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  text: { fontSize: 14, color: '#334155' },
  meta: { fontSize: 13, color: '#64748b' },
  error: { fontSize: 13, color: '#dc2626' },
});