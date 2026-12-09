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
import { useRouter } from 'expo-router';
import { apiRequest } from '../src/config/api';

export default function QuestionsScreen() {
  const router = useRouter();
  const [questions, setQuestions] = useState([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/api/questions');
      setQuestions(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(err.message || 'Асуултуудыг татахад алдаа гарлаа');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  async function handleAsk() {
    setErrorMsg('');
    setStatusMsg('');
    if (!title.trim() && !body.trim()) {
      setErrorMsg('Асуултын гарчиг эсвэл агуулгыг бичнэ үү.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim() || body.trim().slice(0, 60),
          content: body.trim() || title.trim(),
          question: body.trim() || title.trim(),
        }),
      });
      setTitle('');
      setBody('');
      setStatusMsg('Асуулт амжилттай илгээгдлээ.');
      await loadQuestions();
    } catch (err) {
      setErrorMsg(err.message || 'Асуулт илгээхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  }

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

      <Text style={styles.title}>Асуулт, хариулт</Text>

      {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}
      {statusMsg ? <Text style={styles.success}>{statusMsg}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Шинэ асуулт асуух</Text>
        <TextInput
          style={styles.input}
          placeholder="Асуултын гарчиг"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Дэлгэрэнгүй асуултаа бичнэ үү..."
          multiline
          value={body}
          onChangeText={setBody}
        />
        <TouchableOpacity style={styles.button} onPress={handleAsk} disabled={submitting}>
          <Text style={styles.buttonText}>
            {submitting ? 'Илгээж байна...' : 'Асуулт илгээх'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Асуултууд ({questions.length})</Text>
      {questions.length === 0 ? (
        <Text style={styles.meta}>Бүртгэгдсэн асуулт алга.</Text>
      ) : (
        questions.map((q) => (
          <View key={q.id} style={styles.card}>
            <Text style={styles.cardTitle}>{q.title || `Асуулт #${q.id}`}</Text>
            {q.content || q.question ? (
              <Text style={styles.text}>{q.content || q.question}</Text>
            ) : null}
            {q.answer || q.reply ? (
              <Text style={styles.answer}>Хариулт: {q.answer || q.reply}</Text>
            ) : (
              <Text style={styles.meta}>Хариулт хүлээгдэж буй</Text>
            )}
          </View>
        ))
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
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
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
  answer: { fontSize: 14, color: '#1e3a8a', fontWeight: '500', marginTop: 4 },
  meta: { fontSize: 13, color: '#64748b' },
  error: { fontSize: 13, color: '#dc2626' },
  success: { fontSize: 13, color: '#15803d' },
});