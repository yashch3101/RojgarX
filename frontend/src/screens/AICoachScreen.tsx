import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { askAiCoach, CoachChatTurn } from '../services/api';


const renderInlineTokens = (text: string) => {
  // Split by **bold** or `code`
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={i} style={styles.boldText}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <Text key={i} style={styles.inlineCode}>
          {` ${part.slice(1, -1)} `}
        </Text>
      );
    }
    return <Text key={i}>{part}</Text>;
  });
};

const FormattedCoachMessage: React.FC<{ content: string }> = ({ content }) => {
  const cleaned = content
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/^\|[-:\s|]+\|$/gm, '');

  const lines = cleaned.split('\n');

  return (
    <View style={{ gap: 6 }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <View key={idx} style={{ height: 4 }} />;

        if (/^#{1,3}\s+/.test(line)) {
          const title = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
          return (
            <Text key={idx} style={styles.sectionHeading}>
              {title}
            </Text>
          );
        }

        const numMatch = line.match(/^(\d+[\.\)])\s+(.*)$/);
        if (numMatch) {
          return (
            <View key={idx} style={styles.numberedRow}>
              <Text style={styles.numberBadge}>{numMatch[1]}</Text>
              <Text style={[styles.aiText, { flexShrink: 1 }]}>
                {renderInlineTokens(numMatch[2])}
              </Text>
            </View>
          );
        }

        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <View key={idx} style={styles.bulletRow}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={[styles.aiText, { flexShrink: 1 }]}>
                {renderInlineTokens(bulletMatch[1])}
              </Text>
            </View>
          );
        }

        return (
          <Text key={idx} style={styles.aiText}>
            {renderInlineTokens(line)}
          </Text>
        );
      })}
    </View>
  );
};

const QUICK_PROMPTS = [
  'Give me 5 React & JS interview questions',
  '30-day DSA & placement prep roadmap',
  'How to write a winning freelance proposal?',
  'Tips to improve my AI Interview score',
];

const AICoachScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<CoachChatTurn[]>([
    {
      role: 'assistant',
      content:
        'Hey! I am your RojgarX AI Coach. Ask me anything about coding interviews, skill roadmaps, resume tips, or freelance gigs!',
    },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  // 3D Gyroscopic Orb Animations
  const ring1Spin = useRef(new Animated.Value(0)).current;
  const ring2Spin = useRef(new Animated.Value(0)).current;
  const ring3Spin = useRef(new Animated.Value(0)).current;
  const corePulse = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const orbCollapseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardOpen(true);
      Animated.timing(orbCollapseAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardOpen(false);
      Animated.timing(orbCollapseAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [orbCollapseAnim]);

  const orbStageHeight = orbCollapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 165],
  });

  useEffect(() => {
    Animated.loop(
      Animated.timing(ring1Spin, {
        toValue: 1,
        duration: 7000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(ring2Spin, {
        toValue: 1,
        duration: 5200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(ring3Spin, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -8,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [ring1Spin, ring2Spin, ring3Spin, floatAnim]);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(corePulse, {
          toValue: thinking ? 1.18 : 1.07,
          duration: thinking ? 450 : 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(corePulse, {
          toValue: 0.96,
          duration: thinking ? 450 : 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [thinking, corePulse]);

  const spin1 = ring1Spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const spin2 = ring2Spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });
  const spin3 = ring3Spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || thinking) return;

    const nextHistory: CoachChatTurn[] = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    if (!customText) setInput('');
    setThinking(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const res = await askAiCoach(text, messages);
      setMessages([...nextHistory, { role: 'assistant', content: res.reply }]);
    } catch (err: any) {
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content:
            err?.response?.data?.detail ||
            'Network hiccup! Check your connection or Groq API key and try again.',
        },
      ]);
    } finally {
      setThinking(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>
            Rojgar<Text style={{ color: '#FF6B00' }}>X</Text> AI Coach
          </Text>
          <Text style={styles.headerSub}>
            {thinking ? 'Neural Core Thinking...' : '3D Career & Skill Mentor'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() =>
            setMessages([
              {
                role: 'assistant',
                content: 'Fresh session started! What skill or interview topic should we work on?',
              },
            ])
          }
        >
          <Ionicons name="refresh" size={18} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {/* 3D Holographic Orb Stage */}
      <Animated.View
        style={[
          styles.orbStage,
          {
            height: orbStageHeight,
            opacity: orbCollapseAnim,
            overflow: 'hidden',
            borderBottomWidth: keyboardOpen ? 0 : 1,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.orbCluster,
            { transform: [{ translateY: floatAnim }] },
          ]}
        >
          {/* Outer Aura Glow */}
          <Animated.View
            style={[
              styles.outerAura,
              { transform: [{ scale: corePulse }] },
            ]}
          />

          {/* 3D Tilted Orbital Ring 1 */}
          <Animated.View
            style={[
              styles.orbitRing1,
              {
                transform: [
                  { perspective: 700 },
                  { rotateX: '66deg' },
                  { rotateY: '18deg' },
                  { rotateZ: spin1 },
                ],
              },
            ]}
          >
            <View style={styles.orbitNodeOrange} />
          </Animated.View>

          {/* 3D Tilted Orbital Ring 2 */}
          <Animated.View
            style={[
              styles.orbitRing2,
              {
                transform: [
                  { perspective: 700 },
                  { rotateX: '64deg' },
                  { rotateY: '-28deg' },
                  { rotateZ: spin2 },
                ],
              },
            ]}
          >
            <View style={styles.orbitNodeCyan} />
          </Animated.View>

          {/* 3D Equatorial Ring 3 */}
          <Animated.View
            style={[
              styles.orbitRing3,
              {
                transform: [
                  { perspective: 700 },
                  { rotateX: '76deg' },
                  { rotateZ: spin3 },
                ],
              },
            ]}
          />

          {/* 3D Specular Core Sphere */}
          <Animated.View
            style={[
              styles.coreSphere,
              { transform: [{ scale: corePulse }] },
            ]}
          >
            <View style={styles.sphereHighlight} />
            <MaterialCommunityIcons
              name="robot-excited-outline"
              size={30}
              color="#FFFFFF"
            />
          </Animated.View>
        </Animated.View>
      </Animated.View>

      {/* Chat Messages Area */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <View
              key={idx}
              style={[
                styles.msgBubble,
                isUser ? styles.userBubble : styles.aiBubble,
              ]}
            >
              {!isUser && (
                <Text style={styles.aiBadgeLabel}>AI COACH</Text>
              )}
              {isUser ? (
                <Text style={styles.userText}>{msg.content}</Text>
              ) : (
                <FormattedCoachMessage content={msg.content} />
              )}
            </View>
          );
        })}

        {thinking && (
          <View style={[styles.msgBubble, styles.aiBubble, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
            <ActivityIndicator size="small" color="#FF6B00" />
            <Text style={styles.aiText}>Analyzing & crafting response...</Text>
          </View>
        )}
      </ScrollView>

      {/* Quick Prompt Chips */}
      {!keyboardOpen && (
        <View style={{ paddingVertical: 6 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {QUICK_PROMPTS.map((q) => (
              <TouchableOpacity
                key={q}
                style={styles.promptChip}
                onPress={() => handleSend(q)}
                activeOpacity={0.8}
              >
                <Text style={styles.promptChipText}>{q}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Bottom Input Box */}
      <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask AI Coach any career or tech question..."
          placeholderTextColor="#64748B"
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || thinking) && { opacity: 0.5 }]}
          onPress={() => handleSend()}
          disabled={!input.trim() || thinking}
        >
          <Ionicons name="send" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050B14' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  headerSub: { color: '#38BDF8', fontSize: 11, fontWeight: '600', marginTop: 1 },

  orbStage: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070E1D',
    borderBottomColor: '#1E293B',
  },
  orbCluster: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerAura: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: 'rgba(255, 107, 0, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  orbitRing1: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
    borderWidth: 2,
    borderColor: 'rgba(255, 107, 0, 0.75)',
    alignItems: 'center',
  },
  orbitNodeOrange: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#FF6B00',
    marginTop: -5,
  },
  orbitRing2: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 2,
    borderColor: 'rgba(56, 189, 248, 0.75)',
    alignItems: 'center',
  },
  orbitNodeCyan: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#38BDF8',
    marginTop: -5,
  },
  orbitRing3: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 73,
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: 'rgba(167, 139, 250, 0.55)',
  },
  coreSphere: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FF6B00',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 18,
    elevation: 14,
    borderWidth: 1.5,
    borderColor: '#FDBA74',
  },
  sphereHighlight: {
    position: 'absolute',
    top: 8,
    left: 12,
    width: 18,
    height: 10,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    transform: [{ rotate: '-25deg' }],
  },

  chatArea: { flex: 1, paddingTop: 12 },
  msgBubble: {
    maxWidth: '88%',
    borderRadius: 16,
    padding: 13,
    marginBottom: 12,
    overflow: 'hidden',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF6B00',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderBottomLeftRadius: 4,
  },
  aiBadgeLabel: {
    color: '#38BDF8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  userText: { color: '#FFFFFF', fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  aiText: { color: '#E2E8F0', fontSize: 13.5, lineHeight: 20 },

  sectionHeading: {
    color: '#FF6B00',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 2,
  },
  boldText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  inlineCode: {
    backgroundColor: '#1E293B',
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 12.5,
  },
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
    gap: 6,
  },
  numberBadge: {
    color: '#FF6B00',
    fontSize: 13.5,
    fontWeight: '800',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 10,
    gap: 7,
  },
  bulletDot: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },

  promptChip: {
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  promptChipText: { color: '#CBD5E1', fontSize: 11.5, fontWeight: '600' },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: '#090F1E',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 13.5,
    maxHeight: 100,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF6B00',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AICoachScreen;