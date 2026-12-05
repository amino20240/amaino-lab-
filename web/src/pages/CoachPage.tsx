import { useState } from 'react';
import { Bot, Mic, Send } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { askCoachAi, hasCloudAiAvailable } from '@/services/aiService';
import { useAppStore } from '@/stores/useAppStore';
import {
  calculateMuscleRecovery,
  calculateReadinessScore,
  todayISO,
} from '@/utils/calculations';

export function CoachPage() {
  const { t, lang } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const workouts = useAppStore((s) => s.workouts);
  const meals = useAppStore((s) => s.meals);
  const bodyLogs = useAppStore((s) => s.bodyLogs);
  const chat = useAppStore((s) => s.chat);
  const appendChatMessage = useAppStore((s) => s.appendChatMessage);
  const showToast = useAppStore((s) => s.showToast);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || sending) return;
    if (!textOverride) setInput('');

    appendChatMessage({ from: 'user', text: prompt });
    setSending(true);

    try {
      const recovery = calculateMuscleRecovery(workouts);
      const streak = new Set(workouts.map((w) => w.dateISO)).size;
      const waterCups = profile.waterDate === todayISO() ? profile.waterCups : 0;
      const readiness = calculateReadinessScore(recovery, streak, waterCups);
      const todayMeals = meals.filter((m) => m.dateISO === todayISO());
      const todayKcal = todayMeals.reduce((sum, m) => sum + m.cal, 0);
      const todayProtein = todayMeals.reduce((sum, m) => sum + m.protein, 0);

      const reply = await askCoachAi(prompt, {
        profile,
        workouts,
        meals,
        bodyLogs,
        readiness,
        todayKcal,
        todayProtein,
      });

      appendChatMessage({ from: 'bot', text: reply });
    } finally {
      setSending(false);
    }
  };

  const handleVoice = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (ev: { results: { [idx: number]: { [idx: number]: { transcript: string } } } }) => void; start: () => void } })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (ev: { results: { [idx: number]: { [idx: number]: { transcript: string } } } }) => void; start: () => void } })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast(t.coach.voiceUnsupported);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript;
      if (text) setInput(text);
    };
    rec.start();
  };

  const hasCloudKey = hasCloudAiAvailable(profile.geminiApiKey);

  return (
    <div className="card">
      <div className="card-title">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Bot size={18} color="var(--primary-bright)" />
          {t.coach.title}
        </span>
        <span className={`badge ${hasCloudKey ? 'ok' : ''}`}>
          {hasCloudKey ? t.coach.geminiReady : t.coach.offlineMode}
        </span>
      </div>

      <div className="chat-box">
        {chat.map((msg) => (
          <div key={msg.id} className={`msg ${msg.from === 'user' ? 'user' : 'bot'}`}>
            {msg.text}
          </div>
        ))}
      </div>

      <div className="chip-row">
        {[t.coach.preset1, t.coach.preset2, t.coach.preset3].map((preset) => (
          <button
            key={preset}
            type="button"
            className="chip"
            onClick={() => void sendMessage(preset)}
          >
            {preset}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <input
          className="input"
          placeholder={t.coach.inputPh}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void sendMessage();
          }}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleVoice}
          aria-label="Voice input"
        >
          <Mic size={16} />
        </button>
        <button
          type="button"
          className="btn"
          disabled={sending}
          onClick={() => void sendMessage()}
        >
          <Send size={15} />
          <span>{t.coach.send}</span>
        </button>
      </div>
    </div>
  );
}
