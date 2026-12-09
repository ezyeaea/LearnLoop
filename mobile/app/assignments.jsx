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
import { apiRequest } from '../src/config/api';

export default function AssignmentsScreen() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [comments, setComments] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [contentText, setContentText] = useState('');
  const [scoreInputs, setScoreInputs] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const rawUser = await AsyncStorage.getItem('learnloop_user');
      const parsedUser = rawUser ? JSON.parse(rawUser) : null;
      setUser(parsedUser);

      const [assignList, subList, commentList] = await Promise.all([
        apiRequest('/api/assignments').catch(() => []),
        parsedUser?.role === 'student'
          ? apiRequest(`/api/submissions?student=${parsedUser.id}`).catch(() => [])
          : apiRequest('/api/submissions').catch(() => []),
        apiRequest('/api/comments').catch(() => []),
      ]);

      const safeAssign = Array.isArray(assignList) ? assignList : [];
      setAssignments(safeAssign);
      setSubmissions(Array.isArray(subList) ? subList : []);
      setComments(Array.isArray(commentList) ? commentList : []);
      if (safeAssign.length > 0) {
        setSelectedAssignmentId((prev) => prev || String(safeAssign[0].id));
      }
    } catch (err) {
      setErrorMsg(err.message || 'Даалгаврын мэдээлэл татахад алдаа гарлаа');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit() {
    setErrorMsg('');
    setStatusMsg('');
    if (!selectedAssignmentId) {
      setErrorMsg('Даалгавар сонгоно уу.');
      return;
    }
    if (!contentText.trim()) {
      setErrorMsg('Илгээлтийн хариу эсвэл холбоосоо бичнэ үү.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/submissions', {
        method: 'POST',
        body: JSON.stringify({
          assignment_id: Number(selectedAssignmentId) || selectedAssignmentId,
          content: contentText.trim(),
        }),
      });
      setContentText('');
      setStatusMsg('Даалгавар амжилттай илгээгдлээ.');
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Илгээхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGradeAndComment(subId) {
    setErrorMsg('');
    setStatusMsg('');
    const rawScore = scoreInputs[subId];
    const commentText = (commentInputs[subId] || '').trim();
    try {
      if (rawScore !== undefined && String(rawScore).trim() !== '') {
        await apiRequest(`/api/submissions/${subId}`, {
          method: 'PATCH',
          body: JSON.stringify({ score: Number(rawScore) }),
        });
      }
      if (commentText) {
        await apiRequest('/api/comments', {
          method: 'POST',
          body: JSON.stringify({
            submission_id: subId,
            content: commentText,
          }),
        });
        setCommentInputs((prev) => ({ ...prev, [subId]: '' }));
      }
      setStatusMsg('Үнэлгээ / сэтгэгдэл хадгалагдлаа.');
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Хадгалахад алдаа гарлаа.');
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const canGrade = user?.role === 'teacher' || user?.role === 'admin';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>← Буцах</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Даалгавар ба илгээлт</Text>

      {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}
      {statusMsg ? <Text style={styles.success}>{statusMsg}</Text> : null}

      {user?.role === 'student' && assignments.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Даалгавар илгээх</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.weekScroll}>
            <View style={styles.row}>
              {assignments.map((a) => {
                const active = String(selectedAssignmentId) === String(a.id);
                return (
                  <TouchableOpacity
                    key={a.id}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setSelectedAssignmentId(String(a.id))}
                  >
                    <Text style={active ? styles.chipTextActive : styles.chipText}>
                      {a.title || `Даалгавар #${a.id}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Хариулт эсвэл тайлбараа бичнэ үү..."
            multiline
            value={contentText}
            onChangeText={setContentText}
          />

          <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={submitting}>
            <Text style={styles.buttonText}>
              {submitting ? 'Илгээж байна...' : 'Илгээх'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.sectionTitle}>Даалгаврууд ({assignments.length})</Text>
      {assignments.length === 0 ? (
        <Text style={styles.meta}>Бүртгэгдсэн даалгавар алга.</Text>
      ) : (
        assignments.map((a) => (
          <View key={a.id} style={styles.card}>
            <Text style={styles.badge}>
              {a.course ? `${a.course} · ` : ''}
              {a.week ? `${a.week}-р долоо хоног` : 'Даалгавар'}
            </Text>
            <Text style={styles.cardTitle}>{a.title}</Text>
            {a.description ? <Text style={styles.text}>{a.description}</Text> : null}
            {a.due_date ? <Text style={styles.meta}>Дуусах хугацаа: {a.due_date}</Text> : null}
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Илгээлтүүд ({submissions.length})</Text>
      {submissions.length === 0 ? (
        <Text style={styles.meta}>Илгээлт олдсонгүй.</Text>
      ) : (
        submissions.map((s) => {
          const subComments = comments.filter((c) => Number(c.submission_id) === Number(s.id));
          return (
            <View key={s.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {s.assignment_title || `Даалгавар #${s.assignment_id}`}
              </Text>
              {s.student_name ? <Text style={styles.meta}>Оюутан: {s.student_name}</Text> : null}
              {s.content ? <Text style={styles.text}>{s.content}</Text> : null}
              <Text style={styles.meta}>
                Оноо: {s.score !== null && s.score !== undefined ? `${s.score}` : 'Хүлээгдэж буй'}
              </Text>

              {subComments.map((c) => (
                <Text key={c.id} style={styles.commentItem}>
                  Сэтгэгдэл: {c.content || c.comment || c.text}
                </Text>
              ))}

              {canGrade && (
                <View style={styles.gradeBox}>
                  <TextInput
                    style={styles.input}
                    placeholder="Оноо (жишээ: 95)"
                    keyboardType="numeric"
                    value={scoreInputs[s.id] !== undefined ? String(scoreInputs[s.id]) : (s.score ?? '')}
                    onChangeText={(val) => setScoreInputs((prev) => ({ ...prev, [s.id]: val }))}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Багшийн сэтгэгдэл бичих..."
                    value={commentInputs[s.id] || ''}
                    onChangeText={(val) => setCommentInputs((prev) => ({ ...prev, [s.id]: val }))}
                  />
                  <TouchableOpacity style={styles.smallBtn} onPress={() => handleGradeAndComment(s.id)}>
                    <Text style={styles.buttonText}>Хадгалах</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })
      )}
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
  weekScroll: { marginVertical: 6 },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#4f46e5' },
  chipText: { fontSize: 13, color: '#0f172a' },
  chipTextActive: { fontSize: 13, color: '#ffffff', fontWeight: '600' },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#4f46e5',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  smallBtn: {
    backgroundColor: '#0f172a',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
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
  commentItem: { fontSize: 13, color: '#1e3a8a', marginTop: 2 },
  meta: { fontSize: 13, color: '#64748b' },
  gradeBox: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  error: { fontSize: 13, color: '#dc2626' },
  success: { fontSize: 13, color: '#15803d' },
});