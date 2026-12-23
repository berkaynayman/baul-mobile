import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
      Modal,
      Pressable,
      ScrollView,
      StyleSheet,
      Text,
      View,
} from 'react-native';

interface Props {
  label: string;
  value: Date;
  onChange: (next: Date) => void;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const QUICK_ADJUSTMENTS = [
  { label: '-1h', minutes: -60 },
  { label: '-15m', minutes: -15 },
  { label: '+15m', minutes: 15 },
  { label: '+1h', minutes: 60 },
  { label: '+1d', minutes: 60 * 24 },
];
const QUICK_MINUTES = [0, 15, 30, 45];

export function formatDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

export function DateTimeField({ label, value, onChange }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(value);

  const openPicker = () => {
    setDraft(new Date(value.getTime()));
    setModalOpen(true);
  };

  const adjustQuick = (minutes: number) => {
    onChange(new Date(value.getTime() + minutes * 60_000));
  };

  const shiftMonth = (delta: number) => {
    const targetYear = draft.getFullYear();
    const targetMonth = draft.getMonth() + delta;
    const maxDay = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(draft.getDate(), maxDay);
    setDraft(
      new Date(
        targetYear,
        targetMonth,
        clampedDay,
        draft.getHours(),
        draft.getMinutes(),
        0,
        0
      )
    );
  };

  const selectDay = (day: number) => {
    setDraft(
      new Date(
        draft.getFullYear(),
        draft.getMonth(),
        day,
        draft.getHours(),
        draft.getMinutes(),
        0,
        0
      )
    );
  };

  const adjustHours = (delta: number) => {
    const nextHour = (draft.getHours() + delta + 24) % 24;
    const next = new Date(draft.getTime());
    next.setHours(nextHour);
    setDraft(next);
  };

  const adjustMinutes = (delta: number) => {
    const nextMinute = (draft.getMinutes() + delta + 60) % 60;
    const next = new Date(draft.getTime());
    next.setMinutes(nextMinute);
    setDraft(next);
  };

  const setMinuteExact = (minute: number) => {
    const next = new Date(draft.getTime());
    next.setMinutes(minute);
    setDraft(next);
  };

  const year = draft.getFullYear();
  const month = draft.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7; // Monday-first
  const monthLabel = draft.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      <Pressable style={styles.valueBox} onPress={openPicker}>
        <Text style={styles.valueText}>{formatDateTime(value)}</Text>
        <Ionicons name="calendar-outline" size={18} color="#4b5563" />
      </Pressable>

      <View style={styles.buttonRow}>
        {QUICK_ADJUSTMENTS.map((item) => (
          <Pressable
            key={item.label}
            style={styles.chip}
            onPress={() => adjustQuick(item.minutes)}
          >
            <Text style={styles.chipText}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select {label.replace(' *', '')}</Text>
                <Pressable onPress={() => setModalOpen(false)}>
                  <Ionicons name="close" size={22} color="#374151" />
                </Pressable>
              </View>

              {/* Month Navigation */}
              <View style={styles.monthRow}>
                <Pressable style={styles.iconBtn} onPress={() => shiftMonth(-1)}>
                  <Ionicons name="chevron-back" size={20} color="#111827" />
                </Pressable>
                <Text style={styles.monthText}>{monthLabel}</Text>
                <Pressable style={styles.iconBtn} onPress={() => shiftMonth(1)}>
                  <Ionicons name="chevron-forward" size={20} color="#111827" />
                </Pressable>
              </View>

              {/* Weekday Headers */}
              <View style={styles.grid}>
                {WEEKDAYS.map((wd) => (
                  <View key={wd} style={styles.cell}>
                    <Text style={styles.weekdayText}>{wd}</Text>
                  </View>
                ))}

                {/* Calendar Days */}
                {calendarCells.map((day, idx) => {
                  if (day === null) {
                    return <View key={`blank-${idx}`} style={styles.cell} />;
                  }
                  const isSelected = day === draft.getDate();
                  return (
                    <View key={`day-${day}`} style={styles.cell}>
                      <Pressable
                        style={[styles.dayBtn, isSelected && styles.dayBtnSelected]}
                        onPress={() => selectDay(day)}
                      >
                        <Text
                          style={[styles.dayText, isSelected && styles.dayTextSelected]}
                        >
                          {day}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>

              {/* Time Controls */}
              <View style={styles.timeSection}>
                <Text style={styles.timeLabel}>Time (24-hour)</Text>
                <View style={styles.timeRow}>
                  <View style={styles.stepper}>
                    <Pressable style={styles.stepBtn} onPress={() => adjustHours(-1)}>
                      <Text style={styles.stepBtnText}>-</Text>
                    </Pressable>
                    <Text style={styles.timeDigit}>{pad2(draft.getHours())}</Text>
                    <Pressable style={styles.stepBtn} onPress={() => adjustHours(1)}>
                      <Text style={styles.stepBtnText}>+</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.colon}>:</Text>

                  <View style={styles.stepper}>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinutes(-5)}>
                      <Text style={styles.stepBtnText}>-5</Text>
                    </Pressable>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinutes(-1)}>
                      <Text style={styles.stepBtnText}>-</Text>
                    </Pressable>
                    <Text style={styles.timeDigit}>{pad2(draft.getMinutes())}</Text>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinutes(1)}>
                      <Text style={styles.stepBtnText}>+</Text>
                    </Pressable>
                    <Pressable style={styles.stepBtn} onPress={() => adjustMinutes(5)}>
                      <Text style={styles.stepBtnText}>+5</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.quickMinRow}>
                  {QUICK_MINUTES.map((m) => (
                    <Pressable
                      key={m}
                      style={[
                        styles.quickMinChip,
                        draft.getMinutes() === m && styles.quickMinChipActive,
                      ]}
                      onPress={() => setMinuteExact(m)}
                    >
                      <Text
                        style={[
                          styles.quickMinText,
                          draft.getMinutes() === m && styles.quickMinTextActive,
                        ]}
                      >
                        :{pad2(m)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Modal Actions */}
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.cancelBtn}
                  onPress={() => setModalOpen(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={styles.confirmBtn}
                  onPress={() => {
                    onChange(draft);
                    setModalOpen(false);
                  }}
                >
                  <Text style={styles.confirmBtnText}>Apply</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  valueBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  valueText: { fontSize: 15, fontWeight: '600', color: '#111827' },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#1f2937' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconBtn: { padding: 6, borderRadius: 8, backgroundColor: '#f3f4f6' },
  monthText: { fontSize: 15, fontWeight: '700', color: '#111827' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  cell: { width: '14.28%', alignItems: 'center', paddingVertical: 4 },
  weekdayText: { fontSize: 12, fontWeight: '600', color: '#6b7280' },
  dayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayBtnSelected: { backgroundColor: '#111827' },
  dayText: { fontSize: 14, color: '#111827', fontWeight: '500' },
  dayTextSelected: { color: '#fff', fontWeight: '700' },
  timeSection: {
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
    paddingTop: 12,
    marginBottom: 16,
  },
  timeLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  stepBtnText: { fontSize: 13, fontWeight: '700', color: '#111827' },
  timeDigit: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    minWidth: 30,
    textAlign: 'center',
  },
  colon: { fontSize: 20, fontWeight: '700', color: '#111827' },
  quickMinRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  quickMinChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
  },
  quickMinChipActive: { backgroundColor: '#111827' },
  quickMinText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  quickMinTextActive: { color: '#fff' },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  confirmBtn: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  confirmBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
