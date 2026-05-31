import { supabase } from './supabase';

// ─── TOPIC DETECTION ─────────────────────────────────────────────────────────
function detectTopics(messages: { role: string; content: string }[]): string {
  const text = messages.map(m => m.content).join(' ').toLowerCase();

  const topics: string[] = [];

  if (text.match(/work|job|office|boss|meeting|project|deadline/)) topics.push('work');
  if (text.match(/family|mom|dad|sister|brother|parents|children|kids/)) topics.push('family');
  if (text.match(/health|sick|tired|stress|anxiety|doctor|hospital/)) topics.push('health');
  if (text.match(/happy|excited|good news|celebrate|achievement/)) topics.push('positive');
  if (text.match(/sad|lonely|miss|difficult|hard|struggling/)) topics.push('emotional');
  if (text.match(/food|eat|restaurant|cooking|hungry/)) topics.push('food');
  if (text.match(/travel|trip|vacation|holiday|visit/)) topics.push('travel');
  if (text.match(/money|finance|pay|salary|expense/)) topics.push('finance');

  return topics.length > 0 ? topics.join(',') : 'general';
}

// ─── TONE DETECTION ──────────────────────────────────────────────────────────
function detectTone(messages: { role: string; content: string }[]): string {
  const userMessages = messages
    .filter(m => m.role === 'user')
    .map(m => m.content)
    .join(' ')
    .toLowerCase();

  if (userMessages.match(/stressed|anxious|worried|overwhelmed|tired/)) return 'stressed';
  if (userMessages.match(/happy|great|wonderful|excited|amazing|love/)) return 'happy';
  if (userMessages.match(/sad|lonely|miss|cry|difficult|hurt/)) return 'sad';
  if (userMessages.match(/angry|frustrated|annoyed|upset/)) return 'frustrated';
  return 'neutral';
}

// ─── SAVE CALL PATTERN ───────────────────────────────────────────────────────
export async function saveCallPattern(
  contactId: string,
  messages: { role: string; content: string }[],
  duration: number
): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const topics = detectTopics(messages);
    const tone = detectTone(messages);
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';

    // Save pattern
    await supabase.from('call_patterns').insert({
      user_id: user.id,
      contact_id: contactId,
      tone,
      topics,
      duration,
      time_of_day: timeOfDay,
    });

    // Get current call count first
    const { data: contactData } = await supabase
      .from('contacts')
      .select('call_count')
      .eq('id', contactId)
      .single();

    // Update contact with latest patterns
    await supabase
      .from('contacts')
      .update({
        call_count: (contactData?.call_count || 0) + 1,
        last_topics: topics,
        last_tone: tone,
        last_called_at: new Date().toISOString(),
        avg_duration: duration,
      })
      .eq('id', contactId);

  } catch (err) {
    console.log('[CallLearning] Save error:', err);
  }
}

// ─── GET LEARNED CONTEXT ─────────────────────────────────────────────────────
export async function getLearnedContext(contactId: string): Promise<string> {
  try {
    // Get last 5 call patterns
    const { data: patterns } = await supabase
      .from('call_patterns')
      .select('*')
      .eq('contact_id', contactId)
      .order('created_at', { ascending: false })
      .limit(5);

    if (!patterns || patterns.length === 0) return '';

    // Get contact info
    const { data: contact } = await supabase
      .from('contacts')
      .select('*')
      .eq('id', contactId)
      .single();

    if (!contact) return '';

    // Build learned context
    const callCount = contact.call_count || 0;
    const lastTone = patterns[0]?.tone || 'neutral';
    const commonTopics = patterns
      .map((p: any) => p.topics)
      .join(',')
      .split(',')
      .filter(Boolean);

    // Find most common topic
    const topicCount: Record<string, number> = {};
    commonTopics.forEach(t => {
      topicCount[t] = (topicCount[t] || 0) + 1;
    });
    const topTopic = Object.entries(topicCount)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'general';

    const avgDuration = Math.round(
      patterns.reduce((sum: number, p: any) => sum + (p.duration || 0), 0) / patterns.length
    );

    // Build context string for system prompt
    let context = `\nLearned context from ${callCount} previous call(s):`;

    if (callCount > 0) {
      context += `\n- Last call tone: ${lastTone}`;
      context += `\n- Most discussed topic: ${topTopic}`;
      context += `\n- Average call duration: ${avgDuration} seconds`;

      if (lastTone === 'stressed') {
        context += '\n- Note: User has been stressed recently. Be extra warm and supportive.';
      } else if (lastTone === 'happy') {
        context += '\n- Note: User has been in good spirits. Match their energy.';
      }

      if (topTopic === 'work') {
        context += '\n- Note: Work comes up often. Ask about it naturally.';
      } else if (topTopic === 'family') {
        context += '\n- Note: Family is important to them. Ask warmly about family.';
      }
    }

    return context;
  } catch (err) {
    console.log('[CallLearning] Get context error:', err);
    return '';
  }
}